<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Requests;

use App\Modules\AuthIdentity\Support\PasswordPolicy;
use App\Shared\Rules\TurnstileRule;
use App\Shared\Support\UploadedMediaValidator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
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
            'business_license' => [
                'nullable',
                'file',
                'mimetypes:application/pdf,image/jpeg,image/png',
                'mimes:pdf,jpg,jpeg,png',
                'max:5120',
            ],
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

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if (! $this->hasFile('business_license')) {
                return;
            }

            $role = strtolower(trim((string) ($this->input('role') ?: 'viewer')));
            if ($role !== 'advertiser') {
                $validator->errors()->add('business_license', 'Business license documents apply only to advertiser accounts.');

                return;
            }

            if (trim((string) $this->input('tin_number', '')) === '') {
                $validator->errors()->add('tin_number', 'A 10-digit Ethiopian TIN is required when submitting a trade license.');
            }

            $file = $this->file('business_license');
            if ($file instanceof UploadedFile && ! UploadedMediaValidator::hasValidDocumentMagicHeader($file->getRealPath())) {
                $validator->errors()->add('business_license', 'Uploaded file header does not match a valid PDF, PNG, or JPEG document.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'birth_date.before' => 'You must be at least 18 years old to register.',
            'company_name.required' => 'Company or brand name is required for advertiser accounts.',
            'tin_number.regex' => 'Ethiopian TIN must be a valid 10-digit tax identification number.',
            'tin_number.unique' => 'This Ethiopian TIN is already registered to another advertiser account.',
            'turnstile_token.required' => 'Please complete the Cloudflare security verification.',
        ];
    }
}
