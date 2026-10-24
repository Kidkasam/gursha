<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TopUpCampaignBudgetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdvertiser() ?? false;
    }

    public function rules(): array
    {
        return [
            'campaign_id' => ['required', 'integer'],
            'amount' => ['required', 'numeric', 'min:1'],
        ];
    }
}
