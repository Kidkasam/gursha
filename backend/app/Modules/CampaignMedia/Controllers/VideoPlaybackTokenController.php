<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CampaignMedia\Actions\GenerateSignedVideoTokenAction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VideoPlaybackTokenController extends Controller
{
    public function generate(Request $request, GenerateSignedVideoTokenAction $action): JsonResponse
    {
        // TODO: Return signed CDN token
        return response()->json([]);
    }
}
