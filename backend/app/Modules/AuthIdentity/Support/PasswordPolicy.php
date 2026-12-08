<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Support;

use Illuminate\Validation\Rules\Password;

class PasswordPolicy
{
    public static function rule(): Password
    {
        $rule = Password::min(8)->letters()->numbers();

        if (app()->isProduction()) {
            $rule = $rule->uncompromised();
        }

        return $rule;
    }
}
