<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PayoutDisbursement\Actions\RefundRejectedWithdrawalAction;
use App\Modules\PayoutDisbursement\Events\PayoutDisbursedEvent;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\PaymentWebhookVerifier;
use App\Shared\Support\LifecycleNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PayoutWebhookController extends Controller
{
    public function handle(
        string $gateway,
        Request $request,
        RefundRejectedWithdrawalAction $refundAction,
        PaymentWebhookVerifier $verifier
    ): JsonResponse {
        Log::info("Incoming Payout Webhook [{$gateway}]", [
            'bytes' => strlen((string) $request->getContent()),
        ]);

        if (! $verifier->isAllowedGateway($gateway)) {
            Log::warning("Rejected unsupported payout webhook gateway [{$gateway}]");

            return response()->json(['message' => 'Unsupported payment gateway.'], 404);
        }

        // 1. Source IP Whitelist validation
        if (! $verifier->validateSourceIp($request)) {
            Log::warning("Forbidden Webhook source IP [{$request->ip()}] for gateway [{$gateway}]");

            return response()->json(['message' => 'Forbidden webhook source IP address.'], 403);
        }

        // 2. Signature validation (authenticate body before checking replay window)
        if (! $verifier->validateSignature($gateway, $request)) {
            Log::warning("Unauthorized Webhook signature for [{$gateway}]");

            return response()->json(['message' => 'Invalid webhook signature.'], 401);
        }

        // 3. Replay Attack Window validation
        if (! $verifier->validateReplayWindow($request)) {
            Log::warning("Expired or out-of-bounds webhook timestamp for gateway [{$gateway}]");

            return response()->json(['message' => 'Webhook timestamp expired or out of permitted replay window.'], 400);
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

        $statusStr = strtolower((string) ($payload['status'] ?? $payload['event'] ?? ''));

        if (in_array($statusStr, ['success', 'completed', 'paid', 'successful'], true)) {
            $completed = DB::transaction(function () use ($withdrawal, $payload): ?WithdrawalRequest {
                $locked = WithdrawalRequest::query()
                    ->with('user')
                    ->where('id', $withdrawal->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($locked->status === WithdrawalStatus::COMPLETED || $locked->status === WithdrawalStatus::REJECTED) {
                    return null;
                }

                $locked->update([
                    'status' => WithdrawalStatus::COMPLETED,
                    'gateway_reference' => $payload['gateway_reference'] ?? $payload['transaction_id'] ?? $locked->gateway_reference,
                    'processed_at' => now(),
                ]);

                $locked->loadMissing('user');

                DB::afterCommit(static function () use ($locked): void {
                    PayoutDisbursedEvent::dispatch($locked);
                    $methodValue = $locked->method instanceof \BackedEnum ? $locked->method->value : (string) $locked->method;
                    LifecycleNotifier::notifyIfEmailVerified(
                        $locked->user,
                        PlatformEventNotification::payoutCompleted(
                            (string) $locked->reference,
                            number_format((float) $locked->amount, 2),
                            strtoupper($methodValue)
                        )
                    );
                });

                return $locked;
            });

            if (! $completed) {
                return response()->json(['message' => 'Webhook already processed.'], 200);
            }

            return response()->json(['message' => 'Payout marked as COMPLETED.'], 200);
        }

        if (in_array($statusStr, ['failed', 'rejected', 'reversed', 'cancelled'], true)) {
            $reason = (string) ($payload['failure_reason'] ?? $payload['message'] ?? 'Gateway reported transaction failure.');
            $refunded = $refundAction->execute($withdrawal->id, $reason);

            if (! $refunded) {
                return response()->json(['message' => 'Webhook already processed.'], 200);
            }

            return response()->json(['message' => 'Payout marked as REJECTED and refunded.'], 200);
        }

        if ($withdrawal->status === WithdrawalStatus::COMPLETED || $withdrawal->status === WithdrawalStatus::REJECTED) {
            return response()->json(['message' => 'Webhook already processed.'], 200);
        }

        return response()->json(['message' => 'Webhook received with pending/unhandled status.'], 200);
    }
}
