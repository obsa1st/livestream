<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('lineups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fixture_id')->constrained('fixtures')->cascadeOnDelete();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();
            $table->foreignId('player_id')->constrained('players')->cascadeOnDelete();
            $table->boolean('is_starter')->default(true);
            $table->string('position_slot', 20)->nullable();
            $table->unsignedSmallInteger('shirt_number');
            $table->boolean('is_captain')->default(false);
            $table->unsignedSmallInteger('subbed_in_minute')->nullable();
            $table->unsignedSmallInteger('subbed_out_minute')->nullable();
            $table->timestamps();

            $table->unique(['fixture_id', 'player_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lineups');
    }
};
