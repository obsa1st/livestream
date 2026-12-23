<?php

namespace Database\Seeders;

use App\Models\Competition;
use App\Models\Fixture;
use App\Models\FixtureOfficial;
use App\Models\Lineup;
use App\Models\MatchEvent;
use App\Models\Player;
use App\Models\Referee;
use App\Models\Team;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (User::count() > 0) {
            return;
        }

        // 1. Create Competition
        $league = Competition::create([
            'name' => 'Premier Football League',
            'short_name' => 'PFL',
            'type' => 'league',
            'season' => '2026/2027',
            'points_win' => 3,
            'points_draw' => 1,
            'points_loss' => 0,
            'status' => 'active',
        ]);

        // 2. Create Teams
        $teamsData = [
            ['name' => 'Metro United FC', 'short_code' => 'MUN', 'city' => 'Metro City', 'stadium' => 'Metro Arena', 'coach_name' => 'Alex Carter'],
            ['name' => 'Harbor City FC', 'short_code' => 'HBC', 'city' => 'Harbor Bay', 'stadium' => 'Harbor Stadium', 'coach_name' => 'Marco Silva'],
            ['name' => 'Royal Rovers', 'short_code' => 'ROY', 'city' => 'Royalton', 'stadium' => 'Crown Park', 'coach_name' => 'Elena Vance'],
            ['name' => 'Northside Athletic', 'short_code' => 'NSA', 'city' => 'Northside', 'stadium' => 'North Dome', 'coach_name' => 'Liam O\'Connor'],
        ];

        $teams = [];
        foreach ($teamsData as $t) {
            $teams[] = Team::create($t);
        }

        // 3. Create Users for every role
        User::create([
            'name' => 'System Admin',
            'username' => 'obsa1',
            'email' => 'admin@fmcs.test',
            'password' => Hash::make('qwertyu'),
            'role' => 'admin',
        ]);

        $refUser = User::create([
            'name' => 'Michael Oliver',
            'username' => 'obsa1',
            'email' => 'referee@fmcs.test',
            'password' => Hash::make('qwertyu'),
            'role' => 'referee',
        ]);

        User::create([
            'name' => 'Alex Carter (Metro Mgr)',
            'email' => 'manager@fmcs.test',
            'password' => Hash::make('password'),
            'role' => 'team_manager',
            'team_id' => $teams[0]->id,
        ]);

        User::create([
            'name' => 'Public Viewer',
            'email' => 'viewer@fmcs.test',
            'password' => Hash::make('password'),
            'role' => 'public',
        ]);

        // 4. Create Referees
        $centerRef = Referee::create([
            'user_id' => $refUser->id,
            'name' => 'Michael Oliver',
            'license_level' => 'FIFA Elite',
            'nationality' => 'England',
        ]);
        $asst1 = Referee::create(['name' => 'Stuart Burt', 'license_level' => 'FIFA', 'nationality' => 'England']);
        $asst2 = Referee::create(['name' => 'Simon Bennett', 'license_level' => 'FIFA', 'nationality' => 'England']);
        $fourth = Referee::create(['name' => 'Anthony Taylor', 'license_level' => 'FIFA', 'nationality' => 'England']);

        // 5. Create 14 Players per team (11 starters + 3 subs)
        $positions = ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD', 'GK', 'MID', 'FWD'];
        foreach ($teams as $teamIdx => $team) {
            foreach ($positions as $idx => $pos) {
                Player::create([
                    'team_id' => $team->id,
                    'first_name' => $team->short_code . 'Player',
                    'last_name' => '#' . ($idx + 1),
                    'squad_number' => $idx + 1,
                    'position' => $pos,
                    'nationality' => 'International',
                    'date_of_birth' => '1999-05-15',
                    'is_active' => true,
                ]);
            }
        }

        // 6. Create Fixtures (1 completed, 1 live/scheduled ready for control, 1 upcoming)
        $completedFixture = Fixture::create([
            'competition_id' => $league->id,
            'home_team_id' => $teams[2]->id,
            'away_team_id' => $teams[3]->id,
            'matchday' => 1,
            'venue' => $teams[2]->stadium,
            'scheduled_at' => now()->subDays(2),
            'status' => 'full_time',
            'home_score' => 2,
            'away_score' => 1,
            'elapsed_seconds_at_pause' => 5400,
            'started_at' => now()->subDays(2),
            'ended_at' => now()->subDays(2)->addHours(2),
            'attendance' => 34200,
        ]);

        MatchEvent::create([
            'fixture_id' => $completedFixture->id,
            'team_id' => $teams[2]->id,
            'player_id' => $teams[2]->players()->where('position', 'FWD')->first()->id,
            'event_type' => 'goal',
            'minute' => 23,
            'period' => '1H',
        ]);
        MatchEvent::create([
            'fixture_id' => $completedFixture->id,
            'team_id' => $teams[3]->id,
            'player_id' => $teams[3]->players()->where('position', 'FWD')->first()->id,
            'event_type' => 'goal',
            'minute' => 51,
            'period' => '2H',
        ]);
        MatchEvent::create([
            'fixture_id' => $completedFixture->id,
            'team_id' => $teams[2]->id,
            'player_id' => $teams[2]->players()->where('position', 'MID')->first()->id,
            'event_type' => 'goal',
            'minute' => 84,
            'period' => '2H',
        ]);

        $featuredFixture = Fixture::create([
            'competition_id' => $league->id,
            'home_team_id' => $teams[0]->id,
            'away_team_id' => $teams[1]->id,
            'matchday' => 1,
            'venue' => $teams[0]->stadium,
            'scheduled_at' => now()->addMinutes(15),
            'status' => 'scheduled',
            'home_score' => 0,
            'away_score' => 0,
            'attendance' => 42000,
        ]);

        FixtureOfficial::create(['fixture_id' => $featuredFixture->id, 'referee_id' => $centerRef->id, 'role' => 'center_referee']);
        FixtureOfficial::create(['fixture_id' => $featuredFixture->id, 'referee_id' => $asst1->id, 'role' => 'assistant_1']);
        FixtureOfficial::create(['fixture_id' => $featuredFixture->id, 'referee_id' => $asst2->id, 'role' => 'assistant_2']);
        FixtureOfficial::create(['fixture_id' => $featuredFixture->id, 'referee_id' => $fourth->id, 'role' => 'fourth_official']);

        // Seed lineups for featured fixture
        foreach ([$teams[0], $teams[1]] as $t) {
            $players = $t->players()->get();
            foreach ($players as $idx => $p) {
                Lineup::create([
                    'fixture_id' => $featuredFixture->id,
                    'team_id' => $t->id,
                    'player_id' => $p->id,
                    'is_starter' => $idx < 11,
                    'position_slot' => $p->position,
                    'shirt_number' => $p->squad_number,
                    'is_captain' => $idx === 0,
                ]);
            }
        }

        Fixture::create([
            'competition_id' => $league->id,
            'home_team_id' => $teams[0]->id,
            'away_team_id' => $teams[2]->id,
            'matchday' => 2,
            'venue' => $teams[0]->stadium,
            'scheduled_at' => now()->addDays(5),
            'status' => 'scheduled',
        ]);
    }
}
