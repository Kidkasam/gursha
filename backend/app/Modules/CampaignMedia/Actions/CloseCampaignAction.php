<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Models\CampaignEscrowLedger;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Notifications\PlatformEventNotification;
use App\Shared\Services\AuditLogger;
use App\Shared\Support\LifecycleNotifier;
use App\Shared\ValueObjects\Money;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Atomically closes a campaign (manual closure or expiration) and reconciles any unspent escrow.
 */
class CloseCampaignAction
{
    /**
     * @return array{campaign: Campaign, refunded_amount: float, already_closed: bool}
     */
    public function execute(
        Campaign $campaign,
        string $reason = 'Campaign closed cleanly.',
        ?Request $request = null
    ): array {
        return DB::transaction(function () use ($campaign, $reason, $request): array {
            $locked = Campaign::query()
                ->with('advertiser')
                ->where('id', $campaign->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status === CampaignStatus::COMPLETED && $locked->closed_at !== null) {
                return [
                    'campaign' => $locked,
                    'refunded_amount' => (float) ($locked->refunded_amount ?? 0),
                    'already_closed' => true,
                ];
            }

            $unfundedDraft = $locked->status === CampaignStatus::DRAFT
                && (float) $locked->remaining_budget <= 0
                && ! $locked->deposits()->where('status', 'completed')->exists();

            $unspentMoney = Money::fromETB(max(0.0, (float) $locked->remaining_budget));
            $alreadyRefunded = Money::fromETB(max(0.0, (float) ($locked->refunded_amount ?? 0)));
            $totalRefunded = $alreadyRefunded->add($unspentMoney)->toDecimal();

            $locked->update([
                'status' => CampaignStatus::COMPLETED,
                'budget' => $unfundedDraft ? 0.00 : $locked->budget,
                'remaining_budget' => 0.00,
                'refunded_amount' => $totalRefunded,
                'completed_at' => $locked->completed_at ?? now(),
                'closed_at' => now(),
                'closure_reason' => trim($reason) !== '' ? trim($reason) : 'Campaign closed cleanly.',
            ]);

            if ($unspentMoney->isPositive()) {
                CampaignEscrowLedger::firstOrCreate(
                    ['reference' => 'REF-CAMP-' . $locked->id],
                    [
                        'campaign_id' => $locked->id,
                        'advertiser_id' => $locked->advertiser_id,
                        'type' => CampaignEscrowLedger::TYPE_REFUND,
                        'amount' => $unspentMoney->toDecimal(),
                        'currency' => 'ETB',
                        'description' => (string) $locked->closure_reason,
                    ]
                );
            }

            $locked->deposits()
                ->where('status', 'pending')
                ->update([
                    'status' => 'failed',
                    'admin_note' => 'Automatically cancelled when campaign was closed.',
                ]);

            if ($request !== null) {
                AuditLogger::record(
                    action: 'CAMPAIGN_CLOSED',
                    targetType: Campaign::class,
                    targetId: $locked->id,
                    payload: [
                        'refunded_amount' => $unspentMoney->toDecimal(),
                        'reason' => $locked->closure_reason,
                    ],
                    request: $request
                );
            }

            $advertiser = $locked->advertiser;
            $title = (string) $locked->title;
            $refundedEtb = number_format($unspentMoney->toDecimal(), 2);
            $closureReason = (string) $locked->closure_reason;

            DB::afterCommit(static function () use ($advertiser, $title, $refundedEtb, $closureReason): void {
                LifecycleNotifier::notifyIfEmailVerified(
                    $advertiser,
                    PlatformEventNotification::campaignClosed($title, $refundedEtb, $closureReason)
                );
            });

            return [
                'campaign' => $locked->fresh(['advertiser:id,name'])->loadCount('adInteractions'),
                'refunded_amount' => $unspentMoney->toDecimal(),
                'already_closed' => false,
            ];
        });
    }
}
