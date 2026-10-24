<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Actions;

use App\Modules\AntiCheatQuiz\Events\AdVerifiedSuccessfully;
use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\LedgerWallet\Contracts\WalletBalanceInterface;

class VerifyAndRewardSessionAction
{
    public function __construct(
        protected WalletBalanceInterface $walletBalance
    ) {}

    public function execute(int $sessionId): bool
    {
        // TODO: Verify session and credit wallet
        return true;
    }
}
