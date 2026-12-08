<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Requests;

use App\Shared\Rules\TurnstileRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('phone')) {
            $phone = trim((string) $this->input('phone'));
            $phone = preg_replace('/[\s\-\(\)]+/', '', $phone);
            if (str_starts_with($phone, '+251')) {
                $phone = '0' . substr($phone, 4);
            } elseif (str_starts_with($phone, '251')) {
                $phone = '0' . substr($phone, 3);
            } elseif (preg_match('/^[79]\d{8}$/', $phone)) {
                $phone = '0' . $phone;
            }
            $this->merge(['phone' => $phone]);
        }
    }

    public function rules(): array
    {
        return [
            'phone' => ['required', 'string', 'regex:/^0[79]\d{8}$/'],
            'password' => ['required', 'string', 'min:8'],
            'turnstile_token' => [
                Rule::requiredIf(fn () => config('services.cloudflare.turnstile_enabled', true) && ! app()->runningUnitTests()),
                new TurnstileRule,
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'turnstile_token.required' => 'Please complete the Cloudflare security verification.',
        ];
    }
}
