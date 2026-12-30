<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Requests;

use App\Modules\CampaignMedia\Models\Campaign;
use Illuminate\Foundation\Http\FormRequest;

class TopUpCampaignBudgetRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user) {
            return false;
        }

        // System administrators can top up any campaign
        if ($user->isAdmin()) {
            return true;
        }

        if (! $user->isAdvertiser()) {
            return false;
        }

        $campaignId = $this->input('campaign_id');
        if (! $campaignId) {
            return true; // Let validation rules handle missing parameter
        }

        // BOLA / IDOR Protection: Verify authenticated advertiser owns this campaign
        return Campaign::where('id', (int) $campaignId)
            ->where('advertiser_id', $user->id)
            ->exists();
    }

    public function rules(): array
    {
        return [
            'campaign_id' => ['required', 'integer', 'exists:campaigns,id'],
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:1', 'max:10000000'],
            'payment_method' => ['nullable', 'string', 'in:chapa,manual_bank'],
            'bank_provider' => ['nullable', 'string', 'in:cbe,telebirr,dashen,awash,abyssinia,other'],
            'bank_reference' => ['nullable', 'required_if:payment_method,manual_bank', 'string', 'min:6', 'max:64', 'regex:/^[A-Za-z0-9_-]{6,64}$/'],
            'proof_note' => ['nullable', 'string', 'max:255'],
        ];
    }
}
