<?php

namespace App\Services;

use App\Models\Fixture;

class MatchReportService
{
    public function buildStats(Fixture $fixture): array
    {
        $fixture->loadMissing([
            'competition',
            'homeTeam',
            'awayTeam',
            'officials.referee',
            'lineups.player',
            'events.player',
            'events.assistPlayer',
        ]);

        $homeStats = $this->emptyTeamStats();
        $awayStats = $this->emptyTeamStats();

        foreach ($fixture->events as $event) {
            $target = null;
            if ((int) $event->team_id === (int) $fixture->home_team_id) {
                $target = &$homeStats;
            } elseif ((int) $event->team_id === (int) $fixture->away_team_id) {
                $target = &$awayStats;
            } else {
                continue;
            }

            switch ($event->event_type) {
                case 'goal':
                case 'penalty_goal':
                case 'own_goal':
                    $target['goals']++;
                    break;
                case 'yellow_card':
                    $target['yellow_cards']++;
                    break;
                case 'red_card':
                case 'second_yellow':
                    $target['red_cards']++;
                    break;
                case 'foul':
                    $target['fouls']++;
                    break;
                case 'corner':
                    $target['corners']++;
                    break;
                case 'offside':
                    $target['offsides']++;
                    break;
                case 'substitution':
                    $target['substitutions']++;
                    break;
                case 'injury':
                    $target['injuries']++;
                    break;
            }
        }

        return [
            'fixture' => $fixture,
            'statistics' => [
                'home' => $homeStats,
                'away' => $awayStats,
            ],
        ];
    }

    private function emptyTeamStats(): array
    {
        return [
            'goals' => 0,
            'yellow_cards' => 0,
            'red_cards' => 0,
            'fouls' => 0,
            'corners' => 0,
            'offsides' => 0,
            'substitutions' => 0,
            'injuries' => 0,
        ];
    }
}
