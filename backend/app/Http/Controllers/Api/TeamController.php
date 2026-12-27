<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Team;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TeamController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Team::with('competition')->withCount('players')->orderBy('name')->get())
            ->header('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    }

    public function show(Team $team): JsonResponse
    {
        return response()->json($team->load('competition', 'players', 'staff'));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'competition_id' => ['nullable', 'exists:competitions,id'],
            'name' => ['required', 'string', 'max:255'],
            'short_code' => ['required', 'string', 'max:5'],
            'city' => ['nullable', 'string', 'max:255'],
            'stadium' => ['nullable', 'string', 'max:255'],
            'coach_name' => ['nullable', 'string', 'max:255'],
            'logo_url' => ['nullable', 'string', 'max:500'],
        ]);

        $team = Team::create($data);

        return response()->json($team->load('competition'), 201);
    }

    public function update(Request $request, Team $team): JsonResponse
    {
        $data = $request->validate([
            'competition_id' => ['nullable', 'exists:competitions,id'],
            'name' => ['sometimes', 'string', 'max:255'],
            'short_code' => ['sometimes', 'string', 'max:5'],
            'city' => ['nullable', 'string', 'max:255'],
            'stadium' => ['nullable', 'string', 'max:255'],
            'coach_name' => ['nullable', 'string', 'max:255'],
            'logo_url' => ['nullable', 'string', 'max:500'],
        ]);

        $team->update($data);

        return response()->json($team->load('competition'));
    }

    public function destroy(Team $team): JsonResponse
    {
        $team->delete();

        return response()->json(['message' => 'Team deleted.']);
    }
}
