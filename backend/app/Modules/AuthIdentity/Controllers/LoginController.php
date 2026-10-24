<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\AuthenticateUserAction;
use App\Modules\AuthIdentity\Requests\LoginRequest;
use Illuminate\Http\JsonResponse;

class LoginController extends Controller
{
    public function __construct(
        private readonly AuthenticateUserAction $authenticateUserAction
    ) {}

    public function store(LoginRequest $request): JsonResponse
    {
        // TODO: Implement controller handling.
        return response()->json([]);
    }

    public function __invoke(LoginRequest $request): JsonResponse
    {
        return $this->store($request);
    }
}
