<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('fixture_officials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fixture_id')->constrained('fixtures')->cascadeOnDelete();
            $table->foreignId('referee_id')->constrained('referees')->cascadeOnDelete();
            $table->enum('role', [
                'center_referee',
                'assistant_1',
                'assistant_2',
                'fourth_official',
                'var',
            ]);
            $table->timestamps();

            $table->unique(['fixture_id', 'role']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fixture_officials');
    }
};
