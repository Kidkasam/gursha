<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\GenerateSignedVideoTokenAction;
use App\Modules\CampaignMedia\Models\Campaign;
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
        CdnTokenSigner $signer
    ): JsonResponse {
        $campaign = Campaign::findOrFail($id);
        $user = $request->user();

        $isOwnerOrAdmin = $user && ($user->isAdmin() || (int) $campaign->advertiser_id === (int) $user->id);
        $isEligibleViewer = $user
            && $user->isViewer()
            && $user->isPhoneVerified()
            && $campaign->status === CampaignStatus::ACTIVE
            && (float) $campaign->remaining_budget >= (float) $campaign->reward_per_view;

        if (! $isOwnerOrAdmin && ! $isEligibleViewer) {
            return response()->json([
                'message' => 'Unauthorized or campaign unavailable for video token generation.',
            ], 403);
        }

        if (! empty($campaign->media_path)) {
            $token = $signer->signLocalStream((int) $campaign->id, (int) $user->id, 3600);
            $streamUrl = "/api/campaigns/{$campaign->id}/stream?token=" . urlencode($token);
        } else {
            $token = $action->execute($campaign, (int) $user->id);
            $streamUrl = $campaign->video_url;
        }

        return response()->json([
            'message' => 'Playback token generated successfully.',
            'data' => [
                'campaign_id' => $campaign->id,
                'token' => $token,
                'video_url' => $campaign->video_url,
                'stream_url' => $streamUrl,
                'expires_in' => 3600,
            ],
        ], 200);
    }
}
