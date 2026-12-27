<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Services\StandingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StandingsController extends Controller
{
    public function __construct(private readonly StandingsService $standingsService)
    {
    }

    public function show(Request $request, Competition $competition): JsonResponse
    {
        $includeLive = $request->boolean('include_live', true);
        $table = $this->standingsService->calculateForCompetition($competition, $includeLive);

        return response()->json([
            'competition' => $competition,
            'include_live' => $includeLive,
            'standings' => $table,
        ])->header('Cache-Control', 'public, max-age=10, stale-while-revalidate=30');
    }
}
