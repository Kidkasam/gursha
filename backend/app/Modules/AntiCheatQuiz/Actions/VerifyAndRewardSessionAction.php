<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Events\AdVerifiedSuccessfully;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\CampaignMedia\Actions\DeductCampaignBudgetAction;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;

class VerifyAndRewardSessionAction
{
    public function __construct(
        protected DeductCampaignBudgetAction $deductBudgetAction,
        protected ?WalletBalanceInterface $walletBalance = null
    ) {}

    public function execute(int $sessionId): bool
    {
        $session = AdInteraction::with('campaign')->findOrFail($sessionId);

        
        if ($session->completed) {
            return false;
        }

       
        if (! $session->quiz_passed) {
            return false;
        }

       
        $flags = $session->telemetry_flags ?? [];
        if (! empty($flags['seek_violation']) || ! empty($flags['excessive_blur'])) {
            return false;
        }

       
        return DB::transaction(function () use ($session): bool {
            $reward = Money::fromETB((float) $session->campaign->reward_per_view);

           
            $deducted = $this->deductBudgetAction->execute(
                $session->campaign_id,
                $reward
            );

            if (! $deducted) {
                return false;
            }

           
            $this->walletBalance?->credit(
                $session->user_id,
                $reward,
                "ad_reward_session_{$session->id}"
            );


            $session->completed = true;
            $session->save();

          
            AdVerifiedSuccessfully::dispatch($session);

            return true;
        });
    }
}

