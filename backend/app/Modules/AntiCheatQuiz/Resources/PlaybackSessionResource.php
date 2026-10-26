<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PlaybackSessionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'session_id'       => $this->id,
            'campaign_id'      => $this->campaign_id,
            'campaign_title'   => $this->campaign?->title ?? 'Sponsored Video Ad',
            'video_url'        => $this->campaign?->video_url,
            'reward_per_view'  => (float) ($this->campaign?->reward_per_view ?? 2.5),
            'duration_seconds' => (int) ($this->campaign?->duration_seconds ?? 30),
            'question'         => $this->relationLoaded('question') && $this->question
                ? new QuizQuestionResource($this->question)
                : null,
            'completed'        => (bool) $this->completed,
            'quiz_passed'      => (bool) $this->quiz_passed,
        ];
    }
}
