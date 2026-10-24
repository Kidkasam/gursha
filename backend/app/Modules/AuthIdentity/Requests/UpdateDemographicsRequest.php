<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateDemographicsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'age_bracket' => ['nullable', 'string'],
            'gender' => ['nullable', 'string'],
            'city' => ['nullable', 'string'],
        ];
    }
}
