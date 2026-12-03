<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Referee;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RefereeController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Referee::with('user')->orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['nullable', 'exists:users,id'],
            'name' => ['required', 'string', 'max:255'],
            'license_level' => ['required', 'string', 'max:50'],
            'nationality' => ['nullable', 'string', 'max:80'],
            'is_active' => ['boolean'],
        ]);

        $referee = Referee::create($data);

        return response()->json($referee->load('user'), 201);
    }

    public function update(Request $request, Referee $referee): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['nullable', 'exists:users,id'],
            'name' => ['sometimes', 'string', 'max:255'],
            'license_level' => ['sometimes', 'string', 'max:50'],
            'nationality' => ['nullable', 'string', 'max:80'],
            'is_active' => ['boolean'],
        ]);

        $referee->update($data);

        return response()->json($referee->load('user'));
    }

    public function destroy(Referee $referee): JsonResponse
    {
        $referee->delete();

        return response()->json(['message' => 'Referee deleted.']);
    }
}
