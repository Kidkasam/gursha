<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PlaybackTelemetryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'session_id' => ['required', 'integer'],
            'watched_seconds' => ['required', 'numeric'],
            'tab_blurs' => ['required', 'integer'],
            'scrub_attempts' => ['required', 'integer'],
        ];
    }
}
