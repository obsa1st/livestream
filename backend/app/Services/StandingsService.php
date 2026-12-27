<?php

namespace App\Services;

use App\Models\Competition;
use App\Models\Fixture;
use App\Models\Team;

class StandingsService
{
    /**
     * Compute league table automatically from completed (and optionally live) fixtures.
     */
    public function calculateForCompetition(Competition $competition, bool $includeLive = false): array
    {
        $statuses = $includeLive
            ? ['first_half', 'halftime', 'second_half', 'paused', 'full_time']
            : ['full_time'];

        // Only the columns the table needs, in one query.
        $fixtures = Fixture::query()
            ->where('competition_id', $competition->id)
            ->whereIn('status', $statuses)
            ->get(['home_team_id', 'away_team_id', 'home_score', 'away_score']);

        $table = [];

        $initRow = static function (Team $team): array {
            return [
                'team_id' => $team->id,
                'team_name' => $team->name,
                'short_code' => $team->short_code,
                'played' => 0,
                'won' => 0,
                'drawn' => 0,
                'lost' => 0,
                'goals_for' => 0,
                'goals_against' => 0,
                'goal_difference' => 0,
                'points' => 0,
            ];
        };

        // Every team in the table: teams in any fixture of this competition
        // plus teams registered directly into it, fetched in one query.
        $fixtureTeamIds = Fixture::query()
            ->where('competition_id', $competition->id)
            ->select('home_team_id', 'away_team_id')
            ->get()
            ->flatMap(fn ($f) => [$f->home_team_id, $f->away_team_id]);

        $teams = Team::query()
            ->whereIn('id', $fixtureTeamIds)
            ->orWhere('competition_id', $competition->id)
            ->get(['id', 'name', 'short_code']);

        foreach ($teams as $team) {
            $table[$team->id] = $initRow($team);
        }

        foreach ($fixtures as $fixture) {
            $homeId = $fixture->home_team_id;
            $awayId = $fixture->away_team_id;
            $hs = (int) $fixture->home_score;
            $as = (int) $fixture->away_score;

            if (!isset($table[$homeId], $table[$awayId])) {
                continue;
            }
            $table[$homeId]['played']++;
            $table[$awayId]['played']++;
            $table[$homeId]['goals_for'] += $hs;
            $table[$homeId]['goals_against'] += $as;
            $table[$awayId]['goals_for'] += $as;
            $table[$awayId]['goals_against'] += $hs;

            if ($hs > $as) {
                $table[$homeId]['won']++;
                $table[$homeId]['points'] += $competition->points_win;
                $table[$awayId]['lost']++;
                $table[$awayId]['points'] += $competition->points_loss;
            } elseif ($hs < $as) {
                $table[$awayId]['won']++;
                $table[$awayId]['points'] += $competition->points_win;
                $table[$homeId]['lost']++;
                $table[$homeId]['points'] += $competition->points_loss;
            } else {
                $table[$homeId]['drawn']++;
                $table[$awayId]['drawn']++;
                $table[$homeId]['points'] += $competition->points_draw;
                $table[$awayId]['points'] += $competition->points_draw;
            }
        }

        foreach ($table as &$row) {
            $row['goal_difference'] = $row['goals_for'] - $row['goals_against'];
        }
        unset($row);

        $rows = array_values($table);
        usort($rows, static function (array $a, array $b): int {
            if ($b['points'] !== $a['points']) {
                return $b['points'] <=> $a['points'];
            }
            if ($b['goal_difference'] !== $a['goal_difference']) {
                return $b['goal_difference'] <=> $a['goal_difference'];
            }
            if ($b['goals_for'] !== $a['goals_for']) {
                return $b['goals_for'] <=> $a['goals_for'];
            }
            return strcmp($a['team_name'], $b['team_name']);
        });

        foreach ($rows as $index => &$row) {
            $row['position'] = $index + 1;
        }

        return $rows;
    }
}
