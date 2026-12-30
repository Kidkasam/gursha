<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Services\PaymentWebhookVerifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CampaignDepositWebhookController extends Controller
{
    /**
     * Handle incoming payment status webhook callbacks from payment gateways.
     */
    public function handle(
        string $gateway,
        Request $request,
        FinalizeCampaignDepositAction $finalizer,
        PaymentWebhookVerifier $verifier
    ): JsonResponse {
        Log::info("Incoming Campaign Deposit Webhook [{$gateway}]", [
            'bytes' => strlen((string) $request->getContent()),
        ]);

        if (! $verifier->isAllowedGateway($gateway)) {
            Log::warning("Rejected unsupported campaign deposit webhook gateway [{$gateway}]");

            return response()->json(['message' => 'Unsupported payment gateway.'], 404);
        }

        // 1. Source IP Whitelist validation
        if (! $verifier->validateSourceIp($request)) {
            Log::warning("Forbidden Campaign Deposit Webhook source IP [{$request->ip()}] for [{$gateway}]");

            return response()->json(['message' => 'Forbidden webhook source IP address.'], 403);
        }

        // 2. Signature validation (authenticate body before checking replay window)
        if (! $verifier->validateSignature($gateway, $request)) {
            Log::warning("Unauthorized Campaign Deposit Webhook signature for [{$gateway}]");

            return response()->json(['message' => 'Invalid webhook signature.'], 401);
        }

        // 3. Replay Attack Window validation
        if (! $verifier->validateReplayWindow($request)) {
            Log::warning("Expired or out-of-bounds campaign deposit webhook timestamp for [{$gateway}]");

            return response()->json(['message' => 'Webhook timestamp expired or out of permitted replay window.'], 400);
        }

        $payload = $request->all();
        $reference = $payload['tx_ref'] ?? $payload['reference'] ?? $payload['txnReference'] ?? $payload['data']['tx_ref'] ?? null;

        if (! $reference) {
            return response()->json(['message' => 'Missing transaction reference in webhook payload.'], 400);
        }

        $deposit = CampaignDeposit::where('reference', $reference)->first();

        if (! $deposit) {
            Log::warning("Campaign deposit webhook received for unknown reference [{$reference}]");

            return response()->json(['message' => 'Deposit record not found.'], 404);
        }

        // Idempotency: Return OK if already processed
        if ($deposit->isCompleted()) {
            return response()->json(['message' => 'Deposit already finalized.'], 200);
        }

        $statusStr = strtolower((string) ($payload['status'] ?? $payload['event'] ?? ''));

        if (in_array($statusStr, ['success', 'completed', 'paid', 'successful'], true)) {
            $rawAmount = $payload['amount'] ?? $payload['data']['amount'] ?? $payload['totalAmount'] ?? null;
            $rawCurrency = $payload['currency'] ?? $payload['data']['currency'] ?? null;
            $currency = is_string($rawCurrency) ? strtoupper(trim($rawCurrency)) : '';

            if ($currency !== 'ETB' || ! is_numeric($rawAmount) || ((float) $rawAmount + 0.01) < (float) $deposit->amount) {
                Log::warning("Rejected deposit webhook [{$reference}]: expected {$deposit->amount} ETB, received amount/currency mismatch.");
                $deposit->update([
                    'admin_note' => sprintf(
                        'Webhook amount/currency mismatch (expected %.2f ETB, received %s %s).',
                        (float) $deposit->amount,
                        is_scalar($rawAmount) ? (string) $rawAmount : 'null',
                        $currency !== '' ? $currency : 'MISSING'
                    ),
                ]);

                return response()->json([
                    'message' => 'Deposit webhook rejected: paid amount or currency did not match expected ETB invoice.',
                ], 422);
            }

            $gatewayRef = $payload['data']['id'] ?? $payload['transaction_id'] ?? $deposit->gateway_reference;
            $outcome = $finalizer->executeWithOutcome(
                $deposit,
                $gatewayRef ? (string) $gatewayRef : null,
                allowLateClosedWebhook: true
            );

            if ($outcome === FinalizeCampaignDepositAction::OUTCOME_ALREADY_COMPLETED) {
                return response()->json(['message' => 'Deposit already finalized.'], 200);
            }

            if ($outcome === FinalizeCampaignDepositAction::OUTCOME_FAILED_OR_CANCELLED) {
                return response()->json(['message' => 'Deposit was rejected or cancelled and cannot be finalized.'], 422);
            }

            if ($outcome === FinalizeCampaignDepositAction::OUTCOME_HELD_FOR_MANUAL_REFUND) {
                Log::warning("Late deposit [{$reference}] settled on closed campaign #{$deposit->campaign_id} and was held for manual refund.");

                return response()->json(['message' => 'Deposit recorded for manual refund because the campaign is already closed.'], 200);
            }

            $freshCampaign = $deposit->campaign()->first();
            $queuedForReview = $freshCampaign?->status === CampaignStatus::PENDING_REVIEW;

            Log::info("Campaign #{$deposit->campaign_id} funded with {$deposit->amount} ETB via {$gateway}.");

            return response()->json([
                'message' => $queuedForReview
                    ? 'Deposit processed. Campaign escrow funded and queued for admin review.'
                    : 'Deposit processed and campaign activated.',
            ], 200);
        }

        if (in_array($statusStr, ['failed', 'rejected', 'cancelled'], true)) {
            DB::transaction(function () use ($deposit, $payload): void {
                $locked = CampaignDeposit::query()->where('id', $deposit->id)->lockForUpdate()->first();
                if (! $locked || $locked->isCompleted()) {
                    return;
                }

                $locked->update([
                    'status' => 'failed',
                    'gateway_reference' => $payload['data']['id'] ?? $locked->gateway_reference,
                ]);
            });

            return response()->json(['message' => 'Deposit marked as failed.'], 200);
        }

        return response()->json(['message' => 'Webhook received with pending status.'], 200);
    }
}
