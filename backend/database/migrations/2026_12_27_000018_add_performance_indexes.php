<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('fixtures', function (Blueprint $table) {
            $table->index(['competition_id', 'status'], 'fixtures_competition_status_idx');
            $table->index(['status', 'scheduled_at'], 'fixtures_status_scheduled_idx');
        });
        Schema::table('match_events', function (Blueprint $table) {
            $table->index(['fixture_id', 'minute'], 'match_events_fixture_minute_idx');
        });
        Schema::table('players', function (Blueprint $table) {
            $table->index('team_id', 'players_team_idx');
        });
    }

    public function down(): void
    {
        Schema::table('fixtures', function (Blueprint $table) {
            $table->dropIndex('fixtures_competition_status_idx');
            $table->dropIndex('fixtures_status_scheduled_idx');
        });
        Schema::table('match_events', function (Blueprint $table) {
            $table->dropIndex('match_events_fixture_minute_idx');
        });
        Schema::table('players', function (Blueprint $table) {
            $table->dropIndex('players_team_idx');
        });
    }
};
