<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PayoutDisbursement\Actions\RequestWithdrawalAction;
use App\Modules\PayoutDisbursement\Requests\RequestWithdrawalRequest;
use Illuminate\Http\JsonResponse;

class WithdrawalRequestController extends Controller
{
    public function store(RequestWithdrawalRequest $request, RequestWithdrawalAction $action): JsonResponse
    {
        // TODO: Store withdrawal request
        return response()->json([]);
    }
}
