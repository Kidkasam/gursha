<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\AuthenticateUserAction;
use App\Modules\AuthIdentity\Requests\LoginRequest;
use App\Modules\AuthIdentity\Resources\UserResource;
use Illuminate\Http\JsonResponse;

class LoginController extends Controller
{
    public function __construct(
        private readonly AuthenticateUserAction $authenticateUserAction
    ) {}

    public function __invoke(LoginRequest $request): JsonResponse
    {
        $result = $this->authenticateUserAction->execute($request->validated());

        return response()->json([
            'message' => 'Logged in successfully.',
            'data'    => new UserResource($result['user']),
            'token'   => $result['token'],
        ], 200);
    }
}