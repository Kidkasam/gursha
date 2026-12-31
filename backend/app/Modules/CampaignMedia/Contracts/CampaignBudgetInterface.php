<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Contracts;

use App\Shared\ValueObjects\Money;

interface CampaignBudgetInterface
{
    public function deductBudget(int $campaignId, Money $amount): bool;

    public function reserveReward(int $campaignId, ?int $userId = null): Money;

    public function releaseReservation(int $campaignId, Money $amount): void;

    public function notifyIfExhausted(int $campaignId): void;
}
