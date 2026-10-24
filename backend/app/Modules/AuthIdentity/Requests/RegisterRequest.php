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
            'age_bracket' => ['required', 'string', 'in:18-24,25-34,35-44,45+'],
            'gender' => ['required', 'string', 'in:male,female'],
        ];
    }
}