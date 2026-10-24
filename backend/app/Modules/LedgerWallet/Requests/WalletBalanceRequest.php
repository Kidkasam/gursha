<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Requests;

use Illuminate\Foundation\Http\FormRequest;

class WalletBalanceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [];
    }
}
