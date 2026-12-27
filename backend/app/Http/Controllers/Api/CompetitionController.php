<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CompetitionController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Competition::orderByDesc('id')->get())
            ->header('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    }

    public function show(Competition $competition): JsonResponse
    {
        return response()->json($competition->load('fixtures.homeTeam', 'fixtures.awayTeam'));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'short_name' => ['required', 'string', 'max:20'],
            'type' => ['required', 'in:league,cup'],
            'season' => ['required', 'string', 'max:20'],
            'points_win' => ['integer', 'min:0', 'max:10'],
            'points_draw' => ['integer', 'min:0', 'max:10'],
            'points_loss' => ['integer', 'min:0', 'max:10'],
            'status' => ['in:upcoming,active,completed'],
        ]);

        $competition = Competition::create($data);

        return response()->json($competition, 201);
    }

    public function update(Request $request, Competition $competition): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'short_name' => ['sometimes', 'string', 'max:20'],
            'type' => ['sometimes', 'in:league,cup'],
            'season' => ['sometimes', 'string', 'max:20'],
            'points_win' => ['integer', 'min:0', 'max:10'],
            'points_draw' => ['integer', 'min:0', 'max:10'],
            'points_loss' => ['integer', 'min:0', 'max:10'],
            'status' => ['in:upcoming,active,completed'],
        ]);

        $competition->update($data);

        return response()->json($competition);
    }

    public function destroy(Competition $competition): JsonResponse
    {
        $competition->delete();

        return response()->json(['message' => 'Competition deleted.']);
    }
}
