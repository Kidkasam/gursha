<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Contracts\UserTargetingInterface;
use App\Modules\CampaignMedia\Actions\GenerateSignedVideoTokenAction;
use App\Modules\CampaignMedia\Models\Campaign;
use App\Modules\CampaignMedia\Support\CampaignEligibility;
use App\Shared\Enums\CampaignStatus;
use App\Shared\Services\CdnTokenSigner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VideoPlaybackTokenController extends Controller
{
    public function generate(
        Request $request,
        int $id,
        GenerateSignedVideoTokenAction $action,
        CdnTokenSigner $signer,
        UserTargetingInterface $userTargeting
    ): JsonResponse {
        $campaign = Campaign::findOrFail($id);
        $user = $request->user();

        $isOwnerOrAdmin = $user && ($user->isAdmin() || (int) $campaign->advertiser_id === (int) $user->id);
        $isEligibleViewer = $user
            && $user->isViewer()
            && $user->isPhoneVerified()
            && $campaign->status === CampaignStatus::ACTIVE
            && (float) $campaign->remaining_budget >= (float) $campaign->reward_per_view
            && CampaignEligibility::isWithinScheduleWindow($campaign)
            && CampaignEligibility::matchesViewerTargeting(
                $campaign,
                $userTargeting->getViewerDemographics((int) $user->id)
            );

        if (! $isOwnerOrAdmin && ! $isEligibleViewer) {
            return response()->json([
                'message' => 'Unauthorized or campaign unavailable for video token generation.',
            ], 403);
        }

        $resolved = $signer->resolvePlaybackStream(
            (int) $campaign->id,
            (int) $user->id,
            $campaign->media_path,
            $campaign->video_url,
            600,
            true,
            false
        );

        return response()->json([
            'message' => 'Playback token generated successfully.',
            'data' => [
                'campaign_id' => $campaign->id,
                'token' => $resolved['token'],
                'video_url' => $campaign->video_url,
                'stream_url' => $resolved['stream_url'],
                'expires_in' => 600,
            ],
        ], 200);
    }
}
