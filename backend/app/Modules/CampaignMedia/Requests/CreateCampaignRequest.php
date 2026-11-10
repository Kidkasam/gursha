<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Requests;

use App\Shared\Enums\CampaignStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class CreateCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdvertiser() ?? false;
    }

    public function rules(): array
    {
        return [
            'title'            => ['required', 'string', 'max:255'],
            'video_url'        => ['required', 'url'],
            'budget'           => ['required', 'numeric', 'min:1'],
            'reward_per_view'  => ['required', 'numeric', 'min:0.1', 'lte:budget'],
            'target_cities'    => ['nullable', 'array'],
            'target_cities.*'  => ['string'],
            'target_genders'   => ['nullable', 'array'],
            'target_genders.*' => ['string', 'in:male,female'],
            'min_age'             => ['nullable', 'integer', 'min:18', 'max:100'],
            'max_age'             => ['nullable', 'integer', 'min:18', 'gte:min_age'],
            'duration_seconds'    => ['nullable', 'integer', 'min:5', 'max:300'],
            'quiz_question'       => ['nullable', 'string', 'max:500'],
            'quiz_options'        => ['nullable', 'array', 'min:2', 'max:6'],
            'quiz_options.*'      => ['string', 'max:255'],
            'quiz_correct_option' => ['nullable', 'string', 'max:255'],
            'status'              => ['nullable', new Enum(CampaignStatus::class)],
            'started_at'       => ['nullable', 'date'],
            'completed_at'     => ['nullable', 'date', 'after:started_at'],
        ];
    }
}
