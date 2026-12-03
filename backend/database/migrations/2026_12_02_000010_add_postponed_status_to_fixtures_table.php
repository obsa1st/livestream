<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::statement("ALTER TABLE fixtures MODIFY COLUMN status ENUM('scheduled','first_half','halftime','second_half','paused','full_time','postponed','cancelled') NOT NULL DEFAULT 'scheduled'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE fixtures MODIFY COLUMN status ENUM('scheduled','first_half','halftime','second_half','paused','full_time','cancelled') NOT NULL DEFAULT 'scheduled'");
    }
};
