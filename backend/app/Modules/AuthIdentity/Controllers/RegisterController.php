<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\RegisterViewerAction;
use App\Modules\AuthIdentity\Requests\RegisterRequest;
use App\Modules\AuthIdentity\Resources\UserResource;
use Illuminate\Http\JsonResponse;

class RegisterController extends Controller
{
    public function __construct(
        private readonly RegisterViewerAction $registerViewerAction
    ) {}

    public function store(RegisterRequest $request): JsonResponse
    {
        // TODO: Thin controller invoking Action
        return response()->json([]);
    }

    public function __invoke(RegisterRequest $request): JsonResponse
    {
        return $this->store($request);
    }
}
