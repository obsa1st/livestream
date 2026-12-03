<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('team_staff', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();
            $table->string('name');
            $table->enum('role', [
                'head_coach',
                'assistant_coach',
                'goalkeeper_coach',
                'fitness_coach',
                'physiotherapist',
                'team_doctor',
                'analyst',
            ])->default('assistant_coach');
            $table->string('nationality', 80)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('team_staff');
    }
};
