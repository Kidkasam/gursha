<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CreateCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string'],
            'video_url' => ['required', 'url'],
            'budget' => ['required', 'numeric', 'min:1'],
            'reward_per_view' => ['required', 'numeric', 'min:0.1'],
        ];
    }
}
