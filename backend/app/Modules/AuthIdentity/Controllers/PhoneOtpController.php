<?php

declare(strict_types=1);

namespace App\Modules\AuthIdentity\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\AuthIdentity\Actions\SendPhoneOtpAction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PhoneOtpController extends Controller
{
    public function send(Request $request, SendPhoneOtpAction $action): JsonResponse
    {
        // TODO: Send OTP
        return response()->json([]);
    }
}
