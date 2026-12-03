<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Fixture;
use App\Models\Lineup;
use App\Services\SocketBroadcastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LineupController extends Controller
{
    public function __construct(private readonly SocketBroadcastService $broadcaster)
    {
    }

    public function index(Fixture $fixture): JsonResponse
    {
        $lineups = Lineup::with('player')
            ->where('fixture_id', $fixture->id)
            ->orderByDesc('is_starter')
            ->orderBy('shirt_number')
            ->get();

        return response()->json($lineups);
    }

    public function saveTeamLineup(Request $request, Fixture $fixture): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'team_id' => ['required', 'exists:teams,id'],
            'players' => ['required', 'array', 'min:1'],
            'players.*.player_id' => ['required', 'exists:players,id'],
            'players.*.is_starter' => ['required', 'boolean'],
            'players.*.position_slot' => ['nullable', 'string', 'max:20'],
            'players.*.shirt_number' => ['required', 'integer', 'min:1', 'max:99'],
            'players.*.is_captain' => ['boolean'],
        ]);

        $teamId = (int) $data['team_id'];
        if (!in_array($teamId, [(int) $fixture->home_team_id, (int) $fixture->away_team_id], true)) {
            return response()->json(['message' => 'Team is not part of this fixture.'], 422);
        }

        if ($user->role === 'team_manager' && (int) $user->team_id !== $teamId) {
            return response()->json(['message' => 'You can only manage lineups for your assigned team.'], 403);
        }

        $startersCount = collect($data['players'])->where('is_starter', true)->count();
        if ($startersCount > 11) {
            return response()->json(['message' => 'A team can have at most 11 starters.'], 422);
        }

        Lineup::where('fixture_id', $fixture->id)
            ->where('team_id', $teamId)
            ->delete();

        foreach ($data['players'] as $entry) {
            Lineup::create([
                'fixture_id' => $fixture->id,
                'team_id' => $teamId,
                'player_id' => $entry['player_id'],
                'is_starter' => (bool) $entry['is_starter'],
                'position_slot' => $entry['position_slot'] ?? null,
                'shirt_number' => $entry['shirt_number'],
                'is_captain' => (bool) ($entry['is_captain'] ?? false),
            ]);
        }

        $updated = Lineup::with('player')
            ->where('fixture_id', $fixture->id)
            ->orderByDesc('is_starter')
            ->orderBy('shirt_number')
            ->get();

        $this->broadcaster->broadcast('lineup_updated', [
            'fixture_id' => $fixture->id,
            'team_id' => $teamId,
            'lineups' => $updated,
        ], $fixture->id, $fixture->competition_id);

        return response()->json($updated);
    }
}
