<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\GenerateSignedVideoTokenAction;
use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VideoPlaybackTokenController extends Controller
{
    public function generate(Request $request, int $id, GenerateSignedVideoTokenAction $action): JsonResponse
    {
        $campaign = Campaign::findOrFail($id);

        $token = $action->execute($campaign, (int) $request->user()->id);

        return response()->json([
            'message' => 'Playback token generated successfully.',
            'data'    => [
                'campaign_id' => $campaign->id,
                'token'       => $token,
                'video_url'   => $campaign->video_url,
                'expires_in'  => 3600,
            ],
        ], 200);
    }
}
