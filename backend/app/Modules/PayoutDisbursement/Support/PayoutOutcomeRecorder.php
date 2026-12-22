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
     * Record a gateway disbursement attempt outcome without closing failed rows prematurely
     * so calling jobs/batches can run atomic rejection and wallet reversal.
     */
    public static function record(WithdrawalRequest $request, GatewayPayoutResponseDTO $response): bool
    {
        if ($response->isSuccessful) {
            $request->update([
                'status' => WithdrawalStatus::COMPLETED,
                'gateway_reference' => $response->gatewayReference,
                'processed_at' => now(),
            ]);

            self::notifyDisbursed($request);

            return true;
        }

        // Preserve PROCESSING status so ProcessPayoutDisbursementJob / ProcessDailyPayoutBatchAction
        // can atomically mark REJECTED and reverse the viewer's wallet ledger.
        $request->update([
            'failure_reason' => $response->errorMessage,
        ]);

        return false;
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
