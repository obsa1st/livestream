<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Fixture;
use App\Models\Lineup;
use App\Models\MatchEvent;
use App\Services\SocketBroadcastService;
use App\Services\StandingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LiveMatchController extends Controller
{
    public function __construct(
        private readonly SocketBroadcastService $broadcaster,
        private readonly StandingsService $standingsService
    ) {
    }

    public function control(Request $request, Fixture $fixture): JsonResponse
    {
        $data = $request->validate([
            'action' => ['required', 'in:start,pause,resume,halftime,start_second_half,end,set_stoppage_time'],
            'stoppage_minutes' => ['nullable', 'integer', 'min:0', 'max:30'],
        ]);

        $now = now();
        $action = $data['action'];

        switch ($action) {
            case 'start':
                $fixture->status = 'first_half';
                $fixture->started_at = $fixture->started_at ?? $now;
                $fixture->half_started_at = $now;
                $fixture->elapsed_seconds_at_pause = 0;
                $fixture->paused_at = null;
                $this->logSystemEvent($fixture, 'kickoff', 1, '1H', 'First half kicked off', $request->user()->id);
                break;

            case 'pause':
                if (in_array($fixture->status, ['first_half', 'second_half'], true) && $fixture->half_started_at) {
                    $fixture->elapsed_seconds_at_pause += (int) floor(max(0, $fixture->half_started_at->diffInSeconds($now, false)));
                }
                $fixture->paused_at = $now;
                $fixture->status = 'paused';
                break;

            case 'resume':
                $period = $fixture->elapsed_seconds_at_pause >= 2700 ? 'second_half' : 'first_half';
                $fixture->status = $period;
                $fixture->half_started_at = $now;
                $fixture->paused_at = null;
                break;

            case 'halftime':
                $fixture->status = 'halftime';
                $fixture->elapsed_seconds_at_pause = 2700; // 45:00
                $fixture->half_started_at = null;
                $fixture->paused_at = null;
                $this->logSystemEvent($fixture, 'halftime', 45, '1H', 'Half-time whistle', $request->user()->id);
                break;

            case 'start_second_half':
                $fixture->status = 'second_half';
                $fixture->elapsed_seconds_at_pause = 2700; // 45:00
                $fixture->half_started_at = $now;
                $fixture->paused_at = null;
                $this->logSystemEvent($fixture, 'kickoff', 46, '2H', 'Second half kicked off', $request->user()->id);
                break;

            case 'end':
                if (in_array($fixture->status, ['first_half', 'second_half'], true) && $fixture->half_started_at) {
                    $fixture->elapsed_seconds_at_pause += (int) floor(max(0, $fixture->half_started_at->diffInSeconds($now, false)));
                }
                $fixture->status = 'full_time';
                $fixture->ended_at = $now;
                $fixture->half_started_at = null;
                $this->logSystemEvent($fixture, 'fulltime', 90, '2H', 'Full-time whistle', $request->user()->id);
                break;

            case 'set_stoppage_time':
                $minutes = (int) ($data['stoppage_minutes'] ?? 0);
                if ($fixture->status === 'second_half' || $fixture->elapsed_seconds_at_pause >= 2700) {
                    $fixture->stoppage_time_second_half = $minutes;
                } else {
                    $fixture->stoppage_time_first_half = $minutes;
                }
                break;
        }

        $fixture->save();
        // Standings only change when the match ends; pause/resume/stoppage
        // clicks skip that calculation and the second broadcast.
        $this->broadcastMatchSnapshot($fixture, null, $action === 'end');
        $fixture->load(['homeTeam.players', 'awayTeam.players']);

        return response()->json($fixture);
    }

    public function recordEvent(Request $request, Fixture $fixture): JsonResponse
    {
        $data = $request->validate([
            'team_id' => ['nullable', 'exists:teams,id'],
            'player_id' => ['nullable', 'exists:players,id'],
            'assist_player_id' => ['nullable', 'exists:players,id'],
            'event_type' => [
                'required',
                'in:goal,own_goal,penalty_goal,missed_penalty,yellow_card,red_card,second_yellow,substitution,foul,corner,offside,injury',
            ],
            'minute' => ['required', 'integer', 'min:1', 'max:150'],
            'extra_minute' => ['integer', 'min:0', 'max:30'],
            'period' => ['required', 'in:1H,2H,ET1,ET2'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $event = MatchEvent::create([
            ...$data,
            'fixture_id' => $fixture->id,
            'extra_minute' => $data['extra_minute'] ?? 0,
            'recorded_by' => $request->user()->id,
        ]);

        // Update score automatically for goal events
        if (in_array($event->event_type, ['goal', 'penalty_goal'], true) && $event->team_id) {
            if ((int) $event->team_id === (int) $fixture->home_team_id) {
                $fixture->increment('home_score');
            } elseif ((int) $event->team_id === (int) $fixture->away_team_id) {
                $fixture->increment('away_score');
            }
        } elseif ($event->event_type === 'own_goal' && $event->team_id) {
            // Own goal credits the opposing team
            if ((int) $event->team_id === (int) $fixture->home_team_id) {
                $fixture->increment('away_score');
            } elseif ((int) $event->team_id === (int) $fixture->away_team_id) {
                $fixture->increment('home_score');
            }
        }

        // Update lineup substitution minutes if substitution event
        if ($event->event_type === 'substitution' && $event->player_id && $event->assist_player_id) {
            // player_id = player coming IN, assist_player_id = player going OUT
            Lineup::where('fixture_id', $fixture->id)
                ->where('player_id', $event->player_id)
                ->update(['subbed_in_minute' => $event->minute]);

            Lineup::where('fixture_id', $fixture->id)
                ->where('player_id', $event->assist_player_id)
                ->update(['subbed_out_minute' => $event->minute]);
        }

        $fixture->refresh();
        $isGoal = in_array($event->event_type, ['goal', 'own_goal', 'penalty_goal'], true);
        $this->broadcastMatchSnapshot($fixture, $event->load('player', 'assistPlayer', 'team'), $isGoal);
        $fixture->load(['homeTeam.players', 'awayTeam.players']);

        return response()->json([
            'event' => $event,
            'fixture' => $fixture,
        ], 201);
    }

    public function deleteEvent(Fixture $fixture, MatchEvent $event): JsonResponse
    {
        if ((int) $event->fixture_id !== (int) $fixture->id) {
            return response()->json(['message' => 'Event does not belong to this fixture.'], 404);
        }

        // Revert score if deleting a goal event
        if (in_array($event->event_type, ['goal', 'penalty_goal'], true) && $event->team_id) {
            if ((int) $event->team_id === (int) $fixture->home_team_id && $fixture->home_score > 0) {
                $fixture->decrement('home_score');
            } elseif ((int) $event->team_id === (int) $fixture->away_team_id && $fixture->away_score > 0) {
                $fixture->decrement('away_score');
            }
        } elseif ($event->event_type === 'own_goal' && $event->team_id) {
            if ((int) $event->team_id === (int) $fixture->home_team_id && $fixture->away_score > 0) {
                $fixture->decrement('away_score');
            } elseif ((int) $event->team_id === (int) $fixture->away_team_id && $fixture->home_score > 0) {
                $fixture->decrement('home_score');
            }
        }

        $isGoal = in_array($event->event_type, ['goal', 'own_goal', 'penalty_goal'], true);
        $event->delete();
        $fixture->refresh();
        $this->broadcastMatchSnapshot($fixture, null, $isGoal);
        $fixture->load(['homeTeam.players', 'awayTeam.players']);

        return response()->json(['message' => 'Event removed.', 'fixture' => $fixture]);
    }

    private function logSystemEvent(Fixture $fixture, string $type, int $minute, string $period, string $notes, int $userId): void
    {
        MatchEvent::create([
            'fixture_id' => $fixture->id,
            'event_type' => $type,
            'minute' => $minute,
            'extra_minute' => 0,
            'period' => $period,
            'notes' => $notes,
            'recorded_by' => $userId,
        ]);
    }

    private function broadcastMatchSnapshot(Fixture $fixture, ?MatchEvent $latestEvent = null, bool $includeStandings = false): void
    {
        $fixture->load([
            'competition',
            'homeTeam',
            'awayTeam',
            'events.player',
            'events.assistPlayer',
            'events.team',
        ]);

        $this->broadcaster->broadcast('match_updated', [
            'fixture' => $fixture,
            'latest_event' => $latestEvent,
        ], $fixture->id, $fixture->competition_id);

        if ($includeStandings && $fixture->competition) {
            $standings = $this->standingsService->calculateForCompetition($fixture->competition, true);
            $this->broadcaster->broadcast('standings_updated', [
                'competition_id' => $fixture->competition_id,
                'standings' => $standings,
            ], null, $fixture->competition_id);
        }
    }
}
