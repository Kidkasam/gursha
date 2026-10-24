<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Actions;

use App\Modules\CampaignMedia\Models\Campaign;
use App\Shared\Services\CdnTokenSigner;

class GenerateSignedVideoTokenAction
{
    public function __construct(
        protected CdnTokenSigner $cdnTokenSigner
    ) {}

    public function execute(Campaign $campaign, int $userId): string
    {
        // TODO: Generate signed Cloudflare token
        return '';
    }
}
