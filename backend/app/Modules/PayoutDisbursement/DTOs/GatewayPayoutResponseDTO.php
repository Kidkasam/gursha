<?php

declare(strict_types=1);

namespace App\Modules\PayoutDisbursement\DTOs;

final readonly class GatewayPayoutResponseDTO
{
    public function __construct(
        public bool $isSuccessful,
        public ?string $gatewayReference = null,
        public ?string $errorMessage = null,
        public ?array $rawResponse = null,
        public bool $isIndeterminate = false
    ) {}

    public static function success(string $gatewayReference, ?array $rawResponse = null): self
    {
        return new self(
            isSuccessful: true,
            gatewayReference: $gatewayReference,
            errorMessage: null,
            rawResponse: $rawResponse,
            isIndeterminate: false
        );
    }

    public static function failed(string $errorMessage, ?string $gatewayReference = null, ?array $rawResponse = null): self
    {
        return new self(
            isSuccessful: false,
            gatewayReference: $gatewayReference,
            errorMessage: $errorMessage,
            rawResponse: $rawResponse,
            isIndeterminate: false
        );
    }

    public static function indeterminate(string $errorMessage, ?string $gatewayReference = null, ?array $rawResponse = null): self
    {
        return new self(
            isSuccessful: false,
            gatewayReference: $gatewayReference,
            errorMessage: $errorMessage,
            rawResponse: $rawResponse,
            isIndeterminate: true
        );
    }
}
