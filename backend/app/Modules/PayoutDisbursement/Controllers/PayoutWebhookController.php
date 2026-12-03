<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Modules\PayoutDisbursement\Events\PayoutDisbursedEvent;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PayoutWebhookController extends Controller
{
    public function handle(
        string $gateway,
        Request $request,
        WalletBalanceInterface $walletBalance
    ): JsonResponse {
        Log::info("Incoming Payout Webhook [{$gateway}]: ".$request->getContent());

        // 1. Source IP Whitelist validation
        if (! $this->validateSourceIp($request)) {
            Log::warning("Forbidden Webhook source IP [{$request->ip()}] for gateway [{$gateway}]");

            return response()->json(['message' => 'Forbidden webhook source IP address.'], 403);
        }

        // 2. Replay Attack Window validation
        if (! $this->validateReplayWindow($request)) {
            Log::warning("Expired or out-of-bounds webhook timestamp for gateway [{$gateway}]");

            return response()->json(['message' => 'Webhook timestamp expired or out of permitted replay window.'], 400);
        }

        // 3. Signature validation
        if (! $this->validateSignature($gateway, $request)) {
            Log::warning("Unauthorized Webhook signature for [{$gateway}]");

            return response()->json(['message' => 'Invalid webhook signature.'], 401);
        }

        $payload = $request->all();
        $reference = $payload['reference'] ?? $payload['txnReference'] ?? $payload['data']['reference'] ?? null;

        if (! $reference) {
            return response()->json(['message' => 'Missing transaction reference in webhook payload.'], 400);
        }

        $withdrawal = WithdrawalRequest::where('reference', $reference)->first();

        if (! $withdrawal) {
            Log::warning("Webhook received for unknown withdrawal reference [{$reference}]");

            return response()->json(['message' => 'Withdrawal record not found.'], 404);
        }

        // If already finalized, acknowledge idempotently
        if ($withdrawal->status === WithdrawalStatus::COMPLETED || $withdrawal->status === WithdrawalStatus::REJECTED) {
            return response()->json(['message' => 'Webhook already processed.'], 200);
        }

        $statusStr = strtolower((string) ($payload['status'] ?? $payload['event'] ?? ''));

        if (in_array($statusStr, ['success', 'completed', 'paid', 'successful'], true)) {
            $withdrawal->update([
                'status' => WithdrawalStatus::COMPLETED,
                'gateway_reference' => $payload['gateway_reference'] ?? $payload['transaction_id'] ?? $withdrawal->gateway_reference,
                'processed_at' => now(),
            ]);

            PayoutDisbursedEvent::dispatch($withdrawal);

            return response()->json(['message' => 'Payout marked as COMPLETED.'], 200);
        }

        if (in_array($statusStr, ['failed', 'rejected', 'reversed', 'cancelled'], true)) {
            DB::transaction(function () use ($withdrawal, $payload, $walletBalance): void {
                $reason = $payload['failure_reason'] ?? $payload['message'] ?? 'Gateway reported transaction failure.';

                $withdrawal->update([
                    'status' => WithdrawalStatus::REJECTED,
                    'failure_reason' => $reason,
                    'processed_at' => now(),
                ]);

                // Auto-refund held funds back to viewer wallet
                $refundReference = 'REF-'.$withdrawal->reference;
                $amount = Money::fromETB((float) $withdrawal->amount);
                $walletBalance->credit($withdrawal->user_id, $amount, $refundReference);
            });

            return response()->json(['message' => 'Payout marked as REJECTED and refunded.'], 200);
        }

        return response()->json(['message' => 'Webhook received with pending/unhandled status.'], 200);
    }

    private function validateSignature(string $gateway, Request $request): bool
    {
        if ($gateway === 'chapa') {
            $secret = config('services.chapa.webhook_secret');
            if (empty($secret) && app()->environment('local', 'testing')) {
                return true;
            }
            if (empty($secret)) {
                return false;
            }

            $signature = $request->header('x-chapa-signature') ?? $request->header('chapa-signature');
            if (empty($signature)) {
                return false;
            }

            $expected = hash_hmac('sha256', (string) $request->getContent(), $secret);

            return hash_equals($expected, (string) $signature);
        }

        if ($gateway === 'santimpay') {
            $secret = config('services.santimpay.token') ?? config('services.santimpay.private_key');
            if (empty($secret) && app()->environment('local', 'testing')) {
                return true;
            }
            if (empty($secret)) {
                return false;
            }

            $signature = $request->header('signed-token') ?? $request->header('x-santimpay-signature');
            if (empty($signature)) {
                return false;
            }

            $expected = hash_hmac('sha256', (string) $request->getContent(), $secret);

            return hash_equals($expected, (string) $signature);
        }

        return true;
    }

    protected function validateSourceIp(Request $request): bool
    {
        if (app()->environment('local', 'testing')) {
            return true;
        }

        $allowedIps = config('services.webhooks.allowed_ips', []);
        if (empty($allowedIps)) {
            return true;
        }

        return in_array($request->ip(), $allowedIps, true);
    }

    protected function validateReplayWindow(Request $request): bool
    {
        $timestamp = $request->header('X-Chapa-Signature-Timestamp')
            ?? $request->header('X-Webhook-Timestamp')
            ?? $request->input('timestamp')
            ?? $request->input('created_at');

        if (! $timestamp) {
            return true; // No explicit timestamp header supplied
        }

        $unixTime = is_numeric($timestamp) ? (int) $timestamp : strtotime((string) $timestamp);
        if (! $unixTime) {
            return true;
        }

        $window = (int) config('services.webhooks.replay_window_seconds', 300);

        return abs(now()->timestamp - $unixTime) <= $window;
    }
}
