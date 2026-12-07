<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\UpdateDemographicsAction;
use App\Modules\AuthIdentity\DTOs\UserDemographicDTO;
use App\Modules\AuthIdentity\Requests\UpdateDemographicsRequest;
use App\Modules\AuthIdentity\Resources\DemographicProfileResource;
use Illuminate\Http\JsonResponse;

class ProfileDemographicsController extends Controller
{
    public function update(UpdateDemographicsRequest $request, UpdateDemographicsAction $action): JsonResponse
    {
        $dto = new UserDemographicDTO(
            birthDate: $request->validated('birth_date'),
            gender: $request->validated('gender'),
            city: $request->validated('city'),
            name: $request->validated('name'),
            companyName: $request->validated('company_name'),
            email: $request->validated('email'),
        );

        $action->execute($request->user(), $dto);

        return response()->json([
            'message' => 'Demographics updated successfully.',
            'data' => new DemographicProfileResource($request->user()->fresh()),
        ], 200);
    }
}
