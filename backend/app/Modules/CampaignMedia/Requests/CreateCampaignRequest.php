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
            'title' => ['required', 'string', 'max:255'],
            'video_url' => ['required', 'url'],
            'budget' => ['required', 'numeric', 'min:1'],
            'reward_per_view' => ['required', 'numeric', 'min:0.1', 'lte:budget'],
            'status' => ['nullable', new Enum(CampaignStatus::class)],
            'started_at' => ['nullable', 'date'],
            'completed_at' => ['nullable', 'date', 'after:started_at'],
        ];
    }
}
