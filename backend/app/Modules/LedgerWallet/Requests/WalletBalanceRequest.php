<?php

declare(strict_types=1);

namespace App\Modules\LedgerWallet\Requests;

use App\Shared\Enums\LedgerEntryType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class WalletBalanceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'type'      => ['required', Rule::enum(LedgerEntryType::class)],
            'amount'    => ['required', 'numeric', 'min:0.01'],
            'reference' => ['required', 'string'],
        ];
    }
}
