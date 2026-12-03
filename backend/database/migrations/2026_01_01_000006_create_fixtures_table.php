<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('fixtures', function (Blueprint $table) {
            $table->id();
            $table->foreignId('competition_id')->constrained('competitions')->cascadeOnDelete();
            $table->foreignId('home_team_id')->constrained('teams')->cascadeOnDelete();
            $table->foreignId('away_team_id')->constrained('teams')->cascadeOnDelete();
            $table->unsignedSmallInteger('matchday')->nullable();
            $table->string('round_name', 60)->nullable();
            $table->string('venue')->nullable();
            $table->dateTime('scheduled_at');
            $table->enum('status', [
                'scheduled',
                'first_half',
                'halftime',
                'second_half',
                'paused',
                'full_time',
                'cancelled',
            ])->default('scheduled');
            $table->unsignedSmallInteger('home_score')->default(0);
            $table->unsignedSmallInteger('away_score')->default(0);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('half_started_at')->nullable();
            $table->timestamp('paused_at')->nullable();
            $table->unsignedInteger('elapsed_seconds_at_pause')->default(0);
            $table->unsignedTinyInteger('stoppage_time_first_half')->default(0);
            $table->unsignedTinyInteger('stoppage_time_second_half')->default(0);
            $table->timestamp('ended_at')->nullable();
            $table->unsignedInteger('attendance')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fixtures');
    }
};
