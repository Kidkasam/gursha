<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\LedgerWallet\Actions\CalculateAvailableBalanceAction;
use App\Modules\LedgerWallet\Models\WalletLedger;
use App\Modules\LedgerWallet\Resources\WalletBalanceResource;
use App\Modules\LedgerWallet\Resources\WalletLedgerResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WalletOverviewController extends Controller
{
    public function index(Request $request, CalculateAvailableBalanceAction $action): JsonResponse
    {
        $userId = (int) $request->user()->id;

        $transactions = WalletLedger::query()
            ->where('user_id', $userId)
            ->latest('id')
            ->paginate(15);

        return response()->json([
            'balance' => new WalletBalanceResource($action->execute($userId)),
            'transactions' => WalletLedgerResource::collection($transactions)->response()->getData(true),
        ]);
    }
}
