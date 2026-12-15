<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\Requests;

use App\Modules\PayoutDisbursement\DTOs\WithdrawalRequestDTO;
use App\Shared\Enums\PayoutMethod;
use App\Shared\ValueObjects\Money;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RequestWithdrawalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Sanitize input before validation:
     * - Accept either 'account' or 'account_number' from frontend
     * - Strip spaces and dashes from phone / account numbers
     */
    protected function prepareForValidation(): void
    {
        $account = (string) ($this->input('account_number') ?? $this->input('account') ?? '');
        $cleanedAccount = preg_replace('/[\s\-]/', '', $account);

        $this->merge([
            'account_number' => $cleanedAccount,
        ]);
    }

    public function rules(): array
    {
        $method = $this->input('method');

        return [
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:100', 'max:50000'],
            'method' => ['required', Rule::enum(PayoutMethod::class)],
            'account_number' => [
                'required',
                'string',
                Rule::when(
                    in_array($method, [PayoutMethod::TELEBIRR->value, PayoutMethod::AIRTIME->value], true),
                    ['regex:/^(\+251|0)[79]\d{8}$/']
                ),
                Rule::when(
                    $method === PayoutMethod::CBE_BIRR->value,
                    ['regex:/^((\+251|0)[79]\d{8}|\d{13})$/']
                ),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'amount.min' => 'The minimum withdrawal amount is 100 ETB.',
            'amount.decimal' => 'The amount cannot exceed 2 decimal places.',
            'method.Illuminate\Validation\Rules\Enum' => 'Invalid payout method. Supported methods: telebirr, cbe_birr, airtime.',
            'account_number.regex' => 'Please enter a valid Ethiopian phone number (+251/09/07...) or 13-digit CBE account.',
        ];
    }

    public function toDTO(?int $userId = null): WithdrawalRequestDTO
    {
        return new WithdrawalRequestDTO(
            userId: $userId ?? (int) $this->user()->id,
            amount: Money::fromETB((float) $this->validated('amount')),
            method: PayoutMethod::from((string) $this->validated('method')),
            accountNumber: (string) $this->validated('account_number'),
        );
    }
}
