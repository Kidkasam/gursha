<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Services\ChapaCheckoutService;
use App\Shared\Enums\CampaignStatus;
use App\Shared\ValueObjects\Money;
use InvalidArgumentException;

class TopUpCampaignBudgetAction
{
    public function __construct(
        protected ChapaCheckoutService $checkoutService,
        protected AutoVerifyBankDepositAction $autoVerifyBankDeposit
    ) {}

    public function execute(
        int $campaignId,
        Money $amount,
        ?int $advertiserId = null,
        string $paymentMethod = 'chapa',
        ?string $bankReference = null,
        ?string $proofNote = null,
        ?string $bankProvider = null
    ): array {
        $query = Campaign::query()->where('id', $campaignId);

        if ($advertiserId !== null) {
            $query->where('advertiser_id', $advertiserId);
        }

        $campaign = $query->firstOrFail();

        if ($campaign->status === CampaignStatus::COMPLETED) {
            throw new InvalidArgumentException('Cannot top up a closed or completed campaign.');
        }

        $advertiser = User::findOrFail($campaign->advertiser_id);

        $deposit = strtolower(trim($paymentMethod)) === 'manual_bank'
            ? $this->checkoutService->initializeManualBankDeposit(
                $campaign,
                $advertiser,
                $amount,
                (string) ($bankReference ?? ''),
                $proofNote,
                $bankProvider
            )
            : $this->checkoutService->initializeDeposit($campaign, $advertiser, $amount);

        $verifiedViaApi = false;
        $verificationStatus = null;
        $verificationMessage = null;

        if ($deposit->gateway === 'manual_bank') {
            $verification = $this->autoVerifyBankDeposit->execute($deposit);
            $verifiedViaApi = (bool) $verification['verified'];
            $verificationStatus = $verification['status'];
            $verificationMessage = $verification['message'];

            if ($verifiedViaApi) {
                $campaign = $campaign->fresh();
                $deposit = $deposit->fresh();
            }
        }

        return [
            'campaign' => $campaign,
            'deposit' => $deposit,
            'checkout_url' => $deposit->checkout_url,
            'verified_via_api' => $verifiedViaApi,
            'verification_status' => $verificationStatus,
            'verification_message' => $verificationMessage,
        ];
    }
}
