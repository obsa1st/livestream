<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RegistrationWindow;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RegistrationWindowController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json(RegistrationWindow::current());
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'is_open' => ['required', 'boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
        ]);

        $window = RegistrationWindow::current();
        $window->update($data);

        return response()->json($window->fresh());
    }
}
