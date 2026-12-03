<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('match_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fixture_id')->constrained('fixtures')->cascadeOnDelete();
            $table->foreignId('team_id')->nullable()->constrained('teams')->nullOnDelete();
            $table->foreignId('player_id')->nullable()->constrained('players')->nullOnDelete();
            $table->foreignId('assist_player_id')->nullable()->constrained('players')->nullOnDelete();
            $table->enum('event_type', [
                'goal',
                'own_goal',
                'penalty_goal',
                'missed_penalty',
                'yellow_card',
                'red_card',
                'second_yellow',
                'substitution',
                'foul',
                'corner',
                'offside',
                'injury',
                'kickoff',
                'halftime',
                'fulltime',
            ]);
            $table->unsignedSmallInteger('minute');
            $table->unsignedSmallInteger('extra_minute')->default(0);
            $table->enum('period', ['1H', '2H', 'ET1', 'ET2'])->default('1H');
            $table->text('notes')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('match_events');
    }
};
