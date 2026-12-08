<?php

declare(strict_types=1);

namespace App\Modules\AntiCheatQuiz\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SubmitQuizAnswersRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'session_id'      => ['required', 'integer', 'exists:ad_interactions,id'],
            'question_id'     => ['required', 'integer', 'exists:questions,id'],
            'selected_option' => ['required', 'string'],
        ];
    }
}
