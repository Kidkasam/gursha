<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\LedgerWallet\Actions\CalculateAvailableBalanceAction;
use App\Modules\LedgerWallet\Resources\WalletBalanceResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WalletOverviewController extends Controller
{
    public function index(Request $request, CalculateAvailableBalanceAction $action): JsonResponse
    {
        // TODO: Return wallet balance and history
        return response()->json([]);
    }
}
