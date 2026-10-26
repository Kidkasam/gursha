<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string'],
            'phone' => ['required', 'string', 'unique:users,phone', 'regex:/^(\+251|0)[79]\d{8}$/'],
            'password' => ['required', 'string', 'min:8'],
            'company_name' => ['nullable', 'string'],
            'city' => ['nullable', 'string'],
            'birth_date' => ['required', 'date', 'before:-18 years'],
            'gender' => ['required', 'string', 'in:male,female'],
        ];
    }

    public function messages(): array
    {
        return [
            'birth_date.before' => 'You must be at least 18 years old to register.',
        ];
    }
}