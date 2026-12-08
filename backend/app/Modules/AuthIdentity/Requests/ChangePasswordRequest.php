<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Requests;

use App\Modules\AuthIdentity\Support\PasswordPolicy;
use Illuminate\Foundation\Http\FormRequest;

class ChangePasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'max:128', PasswordPolicy::rule(), 'confirmed', 'different:current_password'],
        ];
    }
}
