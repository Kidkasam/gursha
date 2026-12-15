<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PayoutDisbursement\Actions\RequestWithdrawalAction;
use App\Modules\PayoutDisbursement\Requests\RequestWithdrawalRequest;
use App\Modules\PayoutDisbursement\Resources\WithdrawalRequestResource;
use Illuminate\Http\JsonResponse;
use InvalidArgumentException;

class WithdrawalRequestController extends Controller
{
    public function store(RequestWithdrawalRequest $request, RequestWithdrawalAction $action): JsonResponse
    {
        try {
            $dto = $request->toDTO();

            $withdrawal = $action->execute(
                userId: $dto->userId,
                amount: $dto->amount,
                method: $dto->method,
                accountNumber: $dto->accountNumber
            );

            return response()->json([
                'message' => 'Withdrawal request submitted successfully.',
                'data' => new WithdrawalRequestResource($withdrawal),
            ], 201);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }
}
