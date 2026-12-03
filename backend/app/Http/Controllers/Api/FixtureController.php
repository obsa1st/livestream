<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Fixture;
use App\Models\FixtureOfficial;
use App\Services\SocketBroadcastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FixtureController extends Controller
{
    public function __construct(private readonly SocketBroadcastService $broadcaster)
    {
    }
    public function index(Request $request): JsonResponse
    {
        $query = Fixture::with([
            'competition',
            'homeTeam',
            'awayTeam',
            'officials.referee',
            'events.player',
            'events.team',
        ])->orderBy('scheduled_at');

        if ($request->filled('competition_id')) {
            $query->where('competition_id', $request->integer('competition_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json($query->get());
    }

    public function show(Fixture $fixture): JsonResponse
    {
        return response()->json(
            $fixture->load([
                'competition',
                'homeTeam.players',
                'awayTeam.players',
                'officials.referee',
                'lineups.player',
                'events.player',
                'events.assistPlayer',
                'events.team',
            ])
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'competition_id' => ['required', 'exists:competitions,id'],
            'home_team_id' => ['required', 'exists:teams,id', 'different:away_team_id'],
            'away_team_id' => ['required', 'exists:teams,id'],
            'matchday' => ['nullable', 'integer', 'min:1'],
            'round_name' => ['nullable', 'string', 'max:60'],
            'venue' => ['nullable', 'string', 'max:255'],
            'scheduled_at' => ['required', 'date'],
        ]);

        $fixture = Fixture::create($data);

        return response()->json($fixture->load('competition', 'homeTeam', 'awayTeam'), 201);
    }

    public function update(Request $request, Fixture $fixture): JsonResponse
    {
        $data = $request->validate([
            'competition_id' => ['sometimes', 'exists:competitions,id'],
            'home_team_id' => ['sometimes', 'exists:teams,id', 'different:away_team_id'],
            'away_team_id' => ['sometimes', 'exists:teams,id'],
            'matchday' => ['nullable', 'integer', 'min:1'],
            'round_name' => ['nullable', 'string', 'max:60'],
            'venue' => ['nullable', 'string', 'max:255'],
            'scheduled_at' => ['sometimes', 'date'],
            'status' => ['sometimes', 'in:scheduled,postponed,cancelled'],
            'attendance' => ['nullable', 'integer', 'min:0'],
        ]);

        $fixture->update($data);
        $fixture->load('competition', 'homeTeam', 'awayTeam', 'officials.referee');

        $this->broadcaster->broadcast('match_updated', [
            'fixture' => $fixture,
        ], $fixture->id, $fixture->competition_id);

        return response()->json($fixture);
    }

    public function postpone(Request $request, Fixture $fixture): JsonResponse
    {
        $data = $request->validate([
            'scheduled_at' => ['nullable', 'date'],
        ]);

        $fixture->status = 'postponed';
        if (!empty($data['scheduled_at'])) {
            $fixture->scheduled_at = $data['scheduled_at'];
        }
        $fixture->save();
        $fixture->load('competition', 'homeTeam', 'awayTeam', 'officials.referee');

        $this->broadcaster->broadcast('match_updated', [
            'fixture' => $fixture,
        ], $fixture->id, $fixture->competition_id);

        return response()->json($fixture);
    }

    public function destroy(Fixture $fixture): JsonResponse
    {
        $id = $fixture->id;
        $competitionId = $fixture->competition_id;
        $fixture->delete();

        $this->broadcaster->broadcast('fixture_deleted', [
            'fixture_id' => $id,
        ], $id, $competitionId);

        return response()->json(['message' => 'Fixture deleted.']);
    }

    public function assignOfficials(Request $request, Fixture $fixture): JsonResponse
    {
        $data = $request->validate([
            'officials' => ['required', 'array'],
            'officials.*.referee_id' => ['required', 'exists:referees,id'],
            'officials.*.role' => ['required', 'in:center_referee,assistant_1,assistant_2,fourth_official,var'],
        ]);

        FixtureOfficial::where('fixture_id', $fixture->id)->delete();

        foreach ($data['officials'] as $item) {
            FixtureOfficial::create([
                'fixture_id' => $fixture->id,
                'referee_id' => $item['referee_id'],
                'role' => $item['role'],
            ]);
        }

        return response()->json($fixture->load('officials.referee'));
    }
}
