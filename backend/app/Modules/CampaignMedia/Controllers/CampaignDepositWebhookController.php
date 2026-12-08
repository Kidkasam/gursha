<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\FinalizeCampaignDepositAction;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Services\PaymentWebhookVerifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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

        // 2. Replay Attack Window validation
        if (! $verifier->validateReplayWindow($request)) {
            Log::warning("Expired or out-of-bounds campaign deposit webhook timestamp for [{$gateway}]");

            return response()->json(['message' => 'Webhook timestamp expired or out of permitted replay window.'], 400);
        }

        // 3. Signature validation
        if (! $verifier->validateSignature($gateway, $request)) {
            Log::warning("Unauthorized Campaign Deposit Webhook signature for [{$gateway}]");

            return response()->json(['message' => 'Invalid webhook signature.'], 401);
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
            $gatewayRef = $payload['data']['id'] ?? $payload['transaction_id'] ?? $deposit->gateway_reference;
            $finalizer->execute($deposit, $gatewayRef ? (string) $gatewayRef : null);

            Log::info("Campaign #{$deposit->campaign_id} funded with {$deposit->amount} ETB via {$gateway}. Status: ACTIVE.");

            return response()->json(['message' => 'Deposit processed and campaign activated.'], 200);
        }

        if (in_array($statusStr, ['failed', 'rejected', 'cancelled'], true)) {
            $deposit->update([
                'status' => 'failed',
                'gateway_reference' => $payload['data']['id'] ?? $deposit->gateway_reference,
            ]);

            return response()->json(['message' => 'Deposit marked as failed.'], 200);
        }

        return response()->json(['message' => 'Webhook received with pending status.'], 200);
    }
}
