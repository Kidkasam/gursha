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

    public function __invoke(RegisterRequest $request): JsonResponse
    {
        $user = $this->registerViewerAction->execute($request->validated());
        $token=$user->createToken('auth_token')->plainTextToken;
        return response()->json([
            'message'=>'registered succesfully',
            'data'=> new UserResource($user),
            'token'=>$token,
        ],200);
    }

}