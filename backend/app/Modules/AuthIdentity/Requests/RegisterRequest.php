<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Requests;

use App\Modules\AuthIdentity\Support\PasswordPolicy;
use App\Shared\Rules\TurnstileRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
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
        if ($this->has('email')) {
            $trimmedEmail = strtolower(trim((string) $this->input('email')));
            $this->merge(['email' => $trimmedEmail === '' ? null : $trimmedEmail]);
        }
        if ($this->has('role')) {
            $this->merge(['role' => strtolower(trim((string) $this->input('role')))]);
        }
        if ($this->has('tin_number')) {
            $tin = preg_replace('/[\s-]+/', '', trim((string) $this->input('tin_number')));
            $this->merge(['tin_number' => $tin === '' ? null : $tin]);
        }
    }

    public function rules(): array
    {
        $role = $this->input('role') ?: 'viewer';

        return [
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'unique:users,phone', 'regex:/^0[79]\d{8}$/'],
            'email' => ['nullable', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'max:128', PasswordPolicy::rule()],
            'role' => ['nullable', 'string', 'in:viewer,advertiser'],
            'company_name' => [
                Rule::requiredIf(fn (): bool => $role === 'advertiser'),
                'nullable',
                'string',
                'min:2',
                'max:120',
            ],
            'tin_number' => ['nullable', 'string', 'regex:/^\d{10}$/', Rule::unique('users', 'tin_number')],
            'city' => ['nullable', 'string', 'max:100'],
            'birth_date' => [
                Rule::requiredIf(fn (): bool => $role === 'viewer'),
                'nullable',
                'date',
                'before:-18 years',
            ],
            'gender' => [
                Rule::requiredIf(fn (): bool => $role === 'viewer'),
                'nullable',
                'string',
                'in:male,female',
            ],
            'turnstile_token' => [
                Rule::requiredIf(fn () => config('services.cloudflare.turnstile_enabled', true) && ! app()->runningUnitTests()),
                new TurnstileRule,
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'birth_date.before' => 'You must be at least 18 years old to register.',
            'company_name.required' => 'Company or brand name is required for advertiser accounts.',
            'turnstile_token.required' => 'Please complete the Cloudflare security verification.',
        ];
    }
}
