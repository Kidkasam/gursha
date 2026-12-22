<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Modules\PayoutDisbursement\Support\PayoutOutcomeRecorder;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class ReconcilePendingPayoutsAction
{
    public function __construct(
        protected RefundRejectedWithdrawalAction $refundAction
    ) {}

    /**
     * Scan in-flight processing payouts, verify status with gateway, and resolve/refund.
     *
     * @param  int  $minutes  Age threshold in minutes to consider a payout stuck in processing
     * @return array Summary statistics of reconciliation run
     */
    public function execute(int $minutes = 15): array
    {
        $cutoff = now()->subMinutes($minutes);

        $stuckRequests = WithdrawalRequest::query()
            ->where('status', WithdrawalStatus::PROCESSING)
            ->where('updated_at', '<', $cutoff)
            ->limit(50)
            ->get();

        $stats = [
            'evaluated' => $stuckRequests->count(),
            'completed' => 0,
            'refunded' => 0,
            'pending' => 0,
        ];

        foreach ($stuckRequests as $request) {
            try {
                $status = $this->queryGatewayStatus($request);

                if ($status === 'completed') {
                    $completed = DB::transaction(function () use ($request): bool {
                        $locked = WithdrawalRequest::query()
                            ->where('id', $request->id)
                            ->lockForUpdate()
                            ->first();

                        if (! $locked || $locked->status !== WithdrawalStatus::PROCESSING) {
                            return false;
                        }

                        $locked->update([
                            'status' => WithdrawalStatus::COMPLETED,
                            'processed_at' => now(),
                        ]);

                        DB::afterCommit(fn () => PayoutOutcomeRecorder::notifyDisbursed($locked));

                        return true;
                    });

                    if ($completed) {
                        $stats['completed']++;
                        Log::info("Reconciliation: Payout #{$request->id} [{$request->reference}] marked COMPLETED.");
                    }
                } elseif ($status === 'failed') {
                    $refunded = $this->refundAction->execute(
                        $request->id,
                        'Reconciliation: Gateway confirmed transaction failed or was cancelled.'
                    );

                    if ($refunded) {
                        $stats['refunded']++;
                        Log::warning("Reconciliation: Payout #{$request->id} [{$request->reference}] REJECTED and refunded.");
                    }
                } else {
                    $stats['pending']++;
                }
            } catch (Throwable $e) {
                Log::error("Reconciliation error on payout #{$request->id}: " . $e->getMessage());
                $stats['pending']++;
            }
        }

        return $stats;
    }

    /**
     * Query gateway directly for transaction status.
     * Returns: 'completed' | 'failed' | 'pending'
     */
    protected function queryGatewayStatus(WithdrawalRequest $request): string
    {
        if (app()->environment('local', 'testing')) {
            return 'pending';
        }

        if ($request->method === PayoutMethod::CBE_BIRR) {
            return $this->queryChapaStatus($request);
        }

        if ($request->method === PayoutMethod::TELEBIRR) {
            $useChapaFallback = empty(config('services.santimpay.token'))
                && ! empty(config('services.chapa.secret_key'));

            return $useChapaFallback
                ? $this->queryChapaStatus($request)
                : $this->querySantimPayStatus($request);
        }

        return 'pending';
    }

    private function queryChapaStatus(WithdrawalRequest $request): string
    {
        $secretKey = (string) config('services.chapa.secret_key', '');
        if ($secretKey === '') {
            return 'pending';
        }

        $baseUrl = rtrim((string) config('services.chapa.base_url', 'https://api.chapa.co/v1'), '/');
        $response = Http::timeout(15)
            ->withToken($secretKey)
            ->get("{$baseUrl}/transfers/verify/{$request->reference}");

        if (! $response->successful()) {
            return 'pending';
        }

        $status = strtolower((string) $response->json('data.status'));

        if (in_array($status, ['success', 'completed', 'paid', 'successful'], true)) {
            return 'completed';
        }

        if (in_array($status, ['failed', 'rejected', 'reversed', 'cancelled'], true)) {
            return 'failed';
        }

        return 'pending';
    }

    private function querySantimPayStatus(WithdrawalRequest $request): string
    {
        $token = (string) config('services.santimpay.token', '');
        if ($token === '') {
            return 'pending';
        }

        $baseUrl = rtrim((string) config('services.santimpay.base_url', 'https://services.santimpay.com/api/v1'), '/');
        $response = Http::timeout(15)
            ->withToken($token)
            ->post("{$baseUrl}/gateway/query-transaction", [
                'merchantId' => config('services.santimpay.merchant_id'),
                'txnReference' => $request->reference,
            ]);

        if (! $response->successful()) {
            return 'pending';
        }

        $status = strtolower((string) ($response->json('status') ?? $response->json('data.status')));

        if (in_array($status, ['success', 'completed', 'paid'], true)) {
            return 'completed';
        }

        if (in_array($status, ['failed', 'rejected', 'cancelled'], true)) {
            return 'failed';
        }

        return 'pending';
    }
}
