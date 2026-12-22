<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\AntiCheatQuiz\Models\Question;
use App\Modules\AuthIdentity\Models\User;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Services\ChapaCheckoutService;
use App\Shared\Enums\CampaignStatus;
use App\Shared\ValueObjects\Money;
use Illuminate\Support\Facades\DB;

class CreateCampaignAction
{
    public function __construct(
        protected ChapaCheckoutService $checkoutService,
        protected AutoVerifyBankDepositAction $autoVerifyBankDeposit
    ) {}

    public function execute(array $data, int $advertiserId): array
    {
        $created = DB::transaction(function () use ($data, $advertiserId): array {
            $advertiser = User::findOrFail($advertiserId);
            $initialBudget = (float) $data['budget'];
            $mediaPath = ! empty($data['media_path']) ? trim((string) $data['media_path']) : null;
            $rawVideoUrl = ! empty($data['video_url']) ? trim((string) $data['video_url']) : '/api/campaigns/stream-pending';

            $targetCities = ! empty($data['target_cities']) ? array_values((array) $data['target_cities']) : null;
            $targetGenders = ! empty($data['target_genders']) ? array_values((array) $data['target_genders']) : null;

            // 1. Create campaign in DRAFT status with 0 remaining budget until escrow deposit is paid
            $campaign = Campaign::create([
                'advertiser_id' => $advertiserId,
                'title' => $data['title'],
                'video_url' => $rawVideoUrl,
                'media_path' => $mediaPath,
                'budget' => $initialBudget,
                'remaining_budget' => 0.00,
                'reward_per_view' => $data['reward_per_view'],
                'target_cities' => $targetCities,
                'target_genders' => $targetGenders,
                'min_age' => $data['min_age'] ?? null,
                'max_age' => $data['max_age'] ?? null,
                'duration_seconds' => $data['duration_seconds'] ?? 30,
                'status' => CampaignStatus::DRAFT,
                'started_at' => $data['started_at'] ?? now(),
                'completed_at' => $data['completed_at'] ?? null,
            ]);

            if ($mediaPath !== null) {
                $campaign->update([
                    'video_url' => "/api/campaigns/{$campaign->id}/stream",
                ]);
            }

            // 2. Persist custom anti-cheat attention verification question if provided
            if (! empty($data['quiz_question']) && ! empty($data['quiz_options']) && ! empty($data['quiz_correct_option'])) {
                Question::create([
                    'campaign_id' => $campaign->id,
                    'question_text' => (string) $data['quiz_question'],
                    'options' => (array) $data['quiz_options'],
                    'correct_option' => (string) $data['quiz_correct_option'],
                ]);
            }

            // 3. Initialize Chapa checkout or manual bank transfer verification record
            $paymentMethod = strtolower(trim((string) ($data['payment_method'] ?? 'chapa')));
            $money = Money::fromETB($initialBudget);

            $deposit = $paymentMethod === 'manual_bank'
                ? $this->checkoutService->initializeManualBankDeposit(
                    $campaign,
                    $advertiser,
                    $money,
                    (string) ($data['bank_reference'] ?? ''),
                    isset($data['proof_note']) ? (string) $data['proof_note'] : null,
                    isset($data['bank_provider']) ? (string) $data['bank_provider'] : null
                )
                : $this->checkoutService->initializeDeposit($campaign, $advertiser, $money);

            return [
                'campaign' => $campaign->fresh(),
                'deposit' => $deposit,
                'checkout_url' => $deposit->checkout_url,
            ];
        });

        $verifiedViaApi = false;
        $verificationStatus = null;
        $verificationMessage = null;

        if ($created['deposit']->gateway === 'manual_bank') {
            $verification = $this->autoVerifyBankDeposit->execute($created['deposit']);
            $verifiedViaApi = (bool) $verification['verified'];
            $verificationStatus = $verification['status'];
            $verificationMessage = $verification['message'];

            if ($verifiedViaApi) {
                $created['campaign'] = $created['campaign']->fresh();
                $created['deposit'] = $created['deposit']->fresh();
            }
        }

        return [
            ...$created,
            'verified_via_api' => $verifiedViaApi,
            'verification_status' => $verificationStatus,
            'verification_message' => $verificationMessage,
        ];
    }
}
