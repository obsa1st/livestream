<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('players', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();
            $table->string('first_name');
            $table->string('last_name');
            $table->unsignedSmallInteger('squad_number');
            $table->enum('position', ['GK', 'DEF', 'MID', 'FWD']);
            $table->string('nationality', 80)->nullable();
            $table->date('date_of_birth')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['team_id', 'squad_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('players');
    }
};
