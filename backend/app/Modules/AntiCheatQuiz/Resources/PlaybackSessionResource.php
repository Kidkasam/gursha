<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Resources;

use App\Modules\AntiCheatQuiz\Models\AdInteraction;
use App\Modules\AntiCheatQuiz\Models\Question;
use App\Shared\Services\CdnTokenSigner;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin AdInteraction
 */
class PlaybackSessionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $question = $this->relationLoaded('question')
            ? $this->getRelation('question')
            : ($this->campaign_id ? Question::where('campaign_id', $this->campaign_id)->inRandomOrder()->first() : null);

        // If no question exists yet for this campaign, generate a default attention-check question
        if (! $question && $this->campaign_id) {
            $question = Question::create([
                'campaign_id' => $this->campaign_id,
                'question_text' => 'Did you watch this sponsored video with full attention?',
                'options' => ['Yes, I watched it attentively', 'No, I was away', 'I skipped it', 'Not sure'],
                'correct_option' => 'Yes, I watched it attentively',
            ]);
        }

        $streamData = app(CdnTokenSigner::class)->resolvePlaybackStream(
            (int) $this->campaign_id,
            (int) $this->user_id,
            $this->campaign?->media_path,
            $this->campaign?->video_url,
            3600,
            false,
            true
        );

        return [
            'id' => $this->id,
            'session_id' => $this->id,
            'campaign_id' => $this->campaign_id,
            'campaign_title' => $this->campaign?->title ?? 'Sponsored Video Ad',
            'video_url' => $this->campaign?->video_url,
            'stream_url' => $streamData['stream_url'],
            'playback_token' => $streamData['token'],
            'reward_per_view' => (float) ($this->campaign?->reward_per_view ?? 2.5),
            'duration_seconds' => (int) ($this->campaign?->duration_seconds ?? 30),
            'question' => $question ? new QuizQuestionResource($question) : null,
            'survey' => [
                'question' => 'How likely are you to recommend ' . ($this->campaign?->title ?? 'this product') . ' to a friend or colleague?',
                'options' => [
                    'Definitely (Highly Interested)',
                    'Likely to Try',
                    'Neutral / Need more info',
                    'Not interested at this time',
                ],
            ],
            'completed' => (bool) $this->completed,
            'quiz_passed' => (bool) $this->quiz_passed,
        ];
    }
}
