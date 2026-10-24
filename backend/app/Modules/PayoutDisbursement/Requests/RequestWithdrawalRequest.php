<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RequestWithdrawalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'numeric', 'min:100'],
            'method' => ['required', 'string', 'in:telebirr,cbe_birr,airtime'],
            'account_number' => ['required', 'string'],
        ];
    }
}
