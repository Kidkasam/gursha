<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Shared\Support\ErrorReporter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MonitoringController extends Controller
{
    public function storeClientError(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:400'],
            'route' => ['nullable', 'string', 'max:200'],
            'component' => ['nullable', 'string', 'max:120'],
            'release' => ['nullable', 'string', 'max:64'],
        ]);

        ErrorReporter::reportClientError($validated, $request);

        return response()->json([
            'accepted' => true,
        ], 202);
    }
}
