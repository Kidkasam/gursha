<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Support;

use App\Modules\PayoutDisbursement\DTOs\GatewayPayoutResponseDTO;
use App\Modules\PayoutDisbursement\Events\PayoutDisbursedEvent;
use App\Modules\PayoutDisbursement\Models\WithdrawalRequest;
use App\Shared\Enums\PayoutMethod;
use App\Shared\Enums\WithdrawalStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Support\LifecycleNotifier;

final class PayoutOutcomeRecorder
{
    /**
     * Record a gateway disbursement attempt outcome and preserve full outcome classification
     * so callers distinguish definitive gateway rejections from indeterminate transport failures.
     */
    public static function recordOutcome(WithdrawalRequest $request, GatewayPayoutResponseDTO $response): GatewayPayoutResponseDTO
    {
        if ($response->isSuccessful) {
            $request->update([
                'status' => WithdrawalStatus::COMPLETED,
                'gateway_reference' => $response->gatewayReference,
                'failure_reason' => null,
                'processed_at' => now(),
            ]);

            self::notifyDisbursed($request);

            return $response;
        }

        // Preserve PROCESSING status so definitive rejections can reverse the ledger while
        // indeterminate timeouts/5xx remain held safely for reconciliation without double-pay.
        $prefix = $response->isIndeterminate
            ? 'Indeterminate gateway outcome (held for reconciliation): '
            : '';

        $request->update([
            'failure_reason' => $prefix . (string) $response->errorMessage,
        ]);

        return $response;
    }

    public static function record(WithdrawalRequest $request, GatewayPayoutResponseDTO $response): bool
    {
        return self::recordOutcome($request, $response)->isSuccessful;
    }

    /**
     * Dispatch the domain event and notify email-verified viewers when a payout settles.
     */
    public static function notifyDisbursed(WithdrawalRequest $request): void
    {
        $request->loadMissing('user');
        $method = $request->method instanceof PayoutMethod
            ? $request->method->value
            : (string) $request->method;

        PayoutDisbursedEvent::dispatch($request);

        LifecycleNotifier::notifyIfEmailVerified(
            $request->user,
            PlatformEventNotification::payoutCompleted(
                (string) $request->reference,
                number_format((float) $request->amount, 2),
                strtoupper($method)
            )
        );
    }
}
