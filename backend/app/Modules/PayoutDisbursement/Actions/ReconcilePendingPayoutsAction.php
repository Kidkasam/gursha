<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Actions;

use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\PayoutDisbursement\Events\PayoutDisbursedEvent;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class ReconcilePendingPayoutsAction
{
    public function __construct(
        protected WalletBalanceInterface $walletBalance
    ) {}

    /**
     * Scan in-flight processing payouts, verify status with gateway, and resolve/refund.
     *
     * @param int $minutes Age threshold in minutes to consider a payout stuck in processing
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
            'refunded'  => 0,
            'pending'   => 0,
        ];

        foreach ($stuckRequests as $request) {
            try {
                $status = $this->queryGatewayStatus($request);

                if ($status === 'completed') {
                    $request->update([
                        'status'       => WithdrawalStatus::COMPLETED,
                        'processed_at' => now(),
                    ]);

                    PayoutDisbursedEvent::dispatch($request);
                    $stats['completed']++;
                    Log::info("Reconciliation: Payout #{$request->id} [{$request->reference}] marked COMPLETED.");
                } elseif ($status === 'failed') {
                    $this->refundFailedPayout($request, 'Reconciliation: Gateway confirmed transaction failed or was cancelled.');
                    $stats['refunded']++;
                    Log::warning("Reconciliation: Payout #{$request->id} [{$request->reference}] REJECTED and refunded.");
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

        // 1. Chapa Inquiry (CBE Birr transfers)
        if ($request->method === PayoutMethod::CBE_BIRR) {
            $secretKey = config('services.chapa.secret_key');
            if (empty($secretKey)) {
                return 'pending';
            }

            $response = Http::timeout(15)
                ->withToken($secretKey)
                ->get("https://api.chapa.co/v1/transfers/verify/{$request->reference}");

            if ($response->successful()) {
                $status = strtolower((string) $response->json('data.status'));
                if (in_array($status, ['success', 'completed', 'paid', 'successful'], true)) {
                    return 'completed';
                }
                if (in_array($status, ['failed', 'rejected', 'reversed', 'cancelled'], true)) {
                    return 'failed';
                }
            }
        }

        // 2. SantimPay Inquiry (Telebirr transfers)
        if ($request->method === PayoutMethod::TELEBIRR) {
            $token = config('services.santimpay.token');
            if (empty($token)) {
                return 'pending';
            }

            $response = Http::timeout(15)
                ->withToken($token)
                ->post('https://services.santimpay.com/api/v1/gateway/query-transaction', [
                    'merchantId'   => config('services.santimpay.merchant_id'),
                    'txnReference' => $request->reference,
                ]);

            if ($response->successful()) {
                $status = strtolower((string) ($response->json('status') ?? $response->json('data.status')));
                if (in_array($status, ['success', 'completed', 'paid'], true)) {
                    return 'completed';
                }
                if (in_array($status, ['failed', 'rejected', 'cancelled'], true)) {
                    return 'failed';
                }
            }
        }

        return 'pending';
    }

    protected function refundFailedPayout(WithdrawalRequest $request, string $reason): void
    {
        DB::transaction(function () use ($request, $reason): void {
            $request->update([
                'status'         => WithdrawalStatus::REJECTED,
                'failure_reason' => $reason,
                'processed_at'   => now(),
            ]);

            $refundReference = 'REF-' . $request->reference;
            $amount = Money::fromETB((float) $request->amount);
            $this->walletBalance->credit($request->user_id, $amount, $refundReference);
        });
    }
}
