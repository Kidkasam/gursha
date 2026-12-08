<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class QuizQuestionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $options = array_values((array) ($this->resource->options ?? []));
        if (count($options) > 1) {
            shuffle($options);
        }

        return [
            'id' => $this->resource->id ?? null,
            'question_text' => $this->resource->question_text ?? null,
            'options' => $options,
        ];
    }
}
