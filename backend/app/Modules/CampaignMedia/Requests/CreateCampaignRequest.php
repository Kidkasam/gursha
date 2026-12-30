<?php

declare(strict_types=1);

namespace App\Modules\CampaignMedia\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Storage;

class CreateCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdvertiser() ?? false;
    }

    protected function prepareForValidation(): void
    {
        foreach (['target_cities', 'target_genders'] as $field) {
            if ($this->has($field) && is_array($this->input($field)) && count($this->input($field)) === 0) {
                $this->merge([$field => null]);
            }
        }
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'media_path' => ['nullable', 'string', 'max:255'],
            'video_url' => [
                'nullable',
                'required_without:media_path',
                'string',
                'max:2048',
                'url',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if ($value === null || trim((string) $value) === '') {
                        return;
                    }
                    $parsed = parse_url((string) $value);
                    $scheme = strtolower((string) ($parsed['scheme'] ?? ''));
                    $host = strtolower((string) ($parsed['host'] ?? ''));

                    if ($scheme !== 'https') {
                        $fail('Campaign video URLs must use HTTPS.');

                        return;
                    }

                    if ($host === '' || in_array($host, ['localhost', '127.0.0.1', '::1', '0.0.0.0'], true)
                        || str_ends_with($host, '.local')
                        || str_ends_with($host, '.internal')) {
                        $fail('Internal or loopback video URLs are not permitted.');

                        return;
                    }

                    if (filter_var($host, FILTER_VALIDATE_IP) !== false
                        && filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                        $fail('Private or reserved IP addresses cannot be used as video URLs.');
                    }
                },
            ],
            'budget' => ['required', 'numeric', 'decimal:0,2', 'min:1', 'max:10000000'],
            'reward_per_view' => ['required', 'numeric', 'decimal:0,2', 'min:0.1', 'max:10000', 'lte:budget'],
            'target_cities' => ['nullable', 'array'],
            'target_cities.*' => ['string'],
            'target_genders' => ['nullable', 'array'],
            'target_genders.*' => ['string', 'in:male,female'],
            'min_age' => ['nullable', 'integer', 'min:18', 'max:100'],
            'max_age' => ['nullable', 'integer', 'min:18', 'gte:min_age'],
            'duration_seconds' => ['nullable', 'integer', 'min:5', 'max:300'],
            'quiz_question' => ['nullable', 'string', 'max:500'],
            'quiz_options' => ['nullable', 'array', 'min:2', 'max:6'],
            'quiz_options.*' => ['string', 'max:255'],
            'quiz_correct_option' => ['nullable', 'string', 'max:255'],
            'started_at' => ['nullable', 'date'],
            'completed_at' => ['nullable', 'date', 'after:started_at'],
            'payment_method' => ['nullable', 'string', 'in:chapa,manual_bank'],
            'bank_provider' => ['nullable', 'string', 'in:cbe,telebirr,dashen,awash,abyssinia,other'],
            'bank_reference' => ['nullable', 'required_if:payment_method,manual_bank', 'string', 'min:6', 'max:64', 'regex:/^[A-Za-z0-9_-]{6,64}$/'],
            'proof_note' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $mediaPath = trim((string) $this->input('media_path', ''));
            if ($mediaPath !== '') {
                $userId = (int) ($this->user()?->id ?? 0);
                $expectedPrefix = "campaign-videos/{$userId}/";
                $mediaDisk = (string) config('filesystems.media_disk', 'local');

                $mediaExists = false;
                try {
                    $mediaExists = Storage::disk($mediaDisk)->exists($mediaPath);
                } catch (\Throwable) {
                    $mediaExists = false;
                }

                if (
                    str_contains($mediaPath, '..')
                    || ! str_starts_with($mediaPath, $expectedPrefix)
                    || ! $mediaExists
                ) {
                    $validator->errors()->add('media_path', 'Uploaded campaign video could not be verified for your account.');
                }
            }

            $question = trim((string) $this->input('quiz_question', ''));
            if ($question === '') {
                if ((bool) config('services.ads.require_campaign_question', false)) {
                    $validator->errors()->add('quiz_question', 'A custom recall verification question is required for campaign creation.');
                }

                return;
            }

            $options = array_values(array_unique(array_filter(array_map(
                fn ($opt) => trim((string) $opt),
                (array) $this->input('quiz_options', [])
            ), fn ($opt) => $opt !== '')));

            $correct = trim((string) $this->input('quiz_correct_option', ''));

            if (count($options) < 2) {
                $validator->errors()->add('quiz_options', 'Custom quiz questions require at least 2 distinct answer options.');
            }

            if ($correct === '' || ! in_array($correct, $options, true)) {
                $validator->errors()->add('quiz_correct_option', 'The correct option must exactly match one of the provided quiz options.');
            }
        });
    }
}
