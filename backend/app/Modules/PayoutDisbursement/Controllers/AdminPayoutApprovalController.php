<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminPayoutApprovalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // TODO: List pending payout queue
        return response()->json([]);
    }

    public function approve(int $id): JsonResponse
    {
        // TODO: Approve withdrawal
        return response()->json([]);
    }

    public function reject(int $id): JsonResponse
    {
        // TODO: Reject withdrawal and refund balance
        return response()->json([]);
    }
}
