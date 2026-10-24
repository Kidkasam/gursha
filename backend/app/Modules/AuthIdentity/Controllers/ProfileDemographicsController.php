<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\UpdateDemographicsAction;
use App\Modules\AuthIdentity\Requests\UpdateDemographicsRequest;
use App\Modules\AuthIdentity\Resources\DemographicProfileResource;
use Illuminate\Http\JsonResponse;

class ProfileDemographicsController extends Controller
{
    public function update(UpdateDemographicsRequest $request, UpdateDemographicsAction $action): JsonResponse
    {
        // TODO: Update user demographics
        return response()->json([]);
    }
}
