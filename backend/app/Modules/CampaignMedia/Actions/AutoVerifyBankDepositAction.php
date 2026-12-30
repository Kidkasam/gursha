<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\CampaignDeposit;
use App\Modules\CampaignMedia\Services\VerifyEtReceiptService;
use App\Shared\Services\AuditLogger;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\Request;

/**
 * Verifies a pending manual_bank deposit via verify.et when configured and
 * finalizes campaign escrow atomically upon confirmed settlement.
 */
class AutoVerifyBankDepositAction
{
    public function __construct(
        protected VerifyEtReceiptService $verifyEt,
        protected FinalizeCampaignDepositAction $finalizer
    ) {}

    /**
     * @return array{verified: bool, status: string, message: string, settled_amount?: float|null}
     */
    public function execute(
        CampaignDeposit $deposit,
        ?string $adminNote = null,
        ?Request $request = null
    ): array {
        if ($deposit->gateway !== 'manual_bank') {
            return [
                'verified' => false,
                'status' => 'unsupported_gateway',
                'message' => 'Only manual bank deposits can be checked via verify.et.',
            ];
        }

        if ($deposit->isCompleted()) {
            return [
                'verified' => true,
                'status' => 'already_completed',
                'message' => 'Deposit already completed.',
            ];
        }

        if ($deposit->status !== 'pending') {
            return [
                'verified' => false,
                'status' => 'invalid_status',
                'message' => 'This deposit has already been finalized.',
            ];
        }

        if (! $this->verifyEt->isConfigured()) {
            return [
                'verified' => false,
                'status' => 'pending_manual',
                'message' => 'Automated verify.et verification is not configured; queued for admin review.',
            ];
        }

        $provider = (string) ($deposit->bank_provider ?: 'cbe');
        $check = $this->verifyEt->verifyReceipt(
            (string) $deposit->gateway_reference,
            Money::fromETB((float) $deposit->amount),
            $provider
        );

        if (! $check['verified']) {
            if ($check['status'] !== 'pending_manual') {
                $deposit->update([
                    'admin_note' => mb_substr("verify.et ({$check['status']}): {$check['message']}", 0, 255),
                ]);
            }

            return $check;
        }

        $settledRef = isset($check['settled_reference']) && is_string($check['settled_reference'])
            ? CampaignDeposit::canonicalizeBankReference($check['settled_reference'])
            : '';

        if ($settledRef !== '') {
            $alreadyUsedOnOtherDeposit = CampaignDeposit::query()
                ->where('gateway', 'manual_bank')
                ->where('status', 'completed')
                ->where('id', '!=', $deposit->id)
                ->where('canonical_gateway_reference', $settledRef)
                ->exists();

            if ($alreadyUsedOnOtherDeposit) {
                $dupMsg = 'This bank transaction reference has already been credited to another deposit.';
                $deposit->update([
                    'admin_note' => mb_substr("verify.et (duplicate_reference): {$dupMsg}", 0, 255),
                ]);

                return [
                    'verified' => false,
                    'status' => 'duplicate_reference',
                    'message' => $dupMsg,
                    'settled_amount' => $check['settled_amount'] ?? null,
                ];
            }
        }

        $providerLabel = strtoupper($provider);
        $note = ($adminNote !== null && trim($adminNote) !== '')
            ? trim($adminNote)
            : "Auto-verified via verify.et ({$providerLabel})";

        $outcome = $this->finalizer->executeWithOutcome($deposit, $deposit->gateway_reference);

        if ($outcome === FinalizeCampaignDepositAction::OUTCOME_FAILED_OR_CANCELLED) {
            return [
                'verified' => false,
                'status' => 'failed_or_cancelled',
                'message' => 'This deposit was rejected or cancelled and cannot be finalized.',
            ];
        }

        if ($outcome === FinalizeCampaignDepositAction::OUTCOME_HELD_FOR_MANUAL_REFUND) {
            return [
                'verified' => false,
                'status' => 'closed',
                'message' => 'Deposit settled after campaign closure and is held for manual refund/reassignment.',
            ];
        }

        if ($outcome !== FinalizeCampaignDepositAction::OUTCOME_APPLIED) {
            return [
                'verified' => false,
                'status' => 'already_completed',
                'message' => 'Deposit already completed.',
            ];
        }

        $deposit->update([
            'admin_note' => mb_substr($note, 0, 255),
        ]);

        AuditLogger::record(
            action: 'DEPOSIT_AUTO_VERIFIED',
            targetType: CampaignDeposit::class,
            targetId: $deposit->id,
            payload: [
                'campaign_id' => $deposit->campaign_id,
                'amount' => (float) $deposit->amount,
                'bank_provider' => $deposit->bank_provider,
                'gateway_reference' => $deposit->gateway_reference,
                'settled_amount' => $check['settled_amount'] ?? null,
            ],
            request: $request
        );

        return [
            'verified' => true,
            'status' => 'verified',
            'message' => 'Transfer receipt verified via verify.et and campaign escrow credited.',
            'settled_amount' => $check['settled_amount'] ?? null,
        ];
    }
}
