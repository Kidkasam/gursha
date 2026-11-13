<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Shared\Enums\CampaignStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CampaignDepositWebhookController extends Controller
{
    /**
     * Handle incoming payment status webhook callbacks from payment gateways.
     */
    public function handle(string $gateway, Request $request): JsonResponse
    {
        Log::info("Incoming Campaign Deposit Webhook [{$gateway}]: " . $request->getContent());

        // 1. Source IP Whitelist validation
        if (! $this->validateSourceIp($request)) {
            Log::warning("Forbidden Campaign Deposit Webhook source IP [{$request->ip()}] for [{$gateway}]");
            return response()->json(['message' => 'Forbidden webhook source IP address.'], 403);
        }

        // 2. Replay Attack Window validation
        if (! $this->validateReplayWindow($request)) {
            Log::warning("Expired or out-of-bounds campaign deposit webhook timestamp for [{$gateway}]");
            return response()->json(['message' => 'Webhook timestamp expired or out of permitted replay window.'], 400);
        }

        // 3. Signature validation
        if (! $this->validateSignature($gateway, $request)) {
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
            DB::transaction(function () use ($deposit, $payload): void {
                $deposit->update([
                    'status'            => 'completed',
                    'gateway_reference' => $payload['data']['id'] ?? $payload['transaction_id'] ?? $deposit->gateway_reference,
                    'completed_at'      => now(),
                ]);

                // Atomically credit campaign remaining budget and activate it
                $campaign = Campaign::lockForUpdate()->findOrFail($deposit->campaign_id);
                $campaign->budget += $deposit->amount;
                $campaign->remaining_budget += $deposit->amount;

                if ($campaign->status === CampaignStatus::DRAFT || $campaign->status === CampaignStatus::DEPLETED) {
                    $campaign->status = CampaignStatus::ACTIVE;
                }

                $campaign->save();
            });

            Log::info("Campaign #{$deposit->campaign_id} funded with {$deposit->amount} ETB via {$gateway}. Status: ACTIVE.");

            return response()->json(['message' => 'Deposit processed and campaign activated.'], 200);
        }

        if (in_array($statusStr, ['failed', 'rejected', 'cancelled'], true)) {
            $deposit->update([
                'status'            => 'failed',
                'gateway_reference' => $payload['data']['id'] ?? $deposit->gateway_reference,
            ]);

            return response()->json(['message' => 'Deposit marked as failed.'], 200);
        }

        return response()->json(['message' => 'Webhook received with pending status.'], 200);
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

            $signature = $request->header('x-chapa-signature');
            if (empty($signature)) {
                return false;
            }

            $computed = hash_hmac('sha256', (string) $request->getContent(), $secret);
            return hash_equals($computed, (string) $signature);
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

            $computed = hash_hmac('sha256', (string) $request->getContent(), $secret);
            return hash_equals($computed, (string) $signature);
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
