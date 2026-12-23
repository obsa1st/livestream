<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE fixtures MODIFY COLUMN status ENUM('scheduled','first_half','halftime','second_half','paused','full_time','postponed','cancelled') NOT NULL DEFAULT 'scheduled'");
        } elseif (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE fixtures DROP CONSTRAINT IF EXISTS fixtures_status_check');
            DB::statement("ALTER TABLE fixtures ADD CONSTRAINT fixtures_status_check CHECK (status IN ('scheduled','first_half','halftime','second_half','paused','full_time','postponed','cancelled'))");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE fixtures MODIFY COLUMN status ENUM('scheduled','first_half','halftime','second_half','paused','full_time','cancelled') NOT NULL DEFAULT 'scheduled'");
        } elseif (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE fixtures DROP CONSTRAINT IF EXISTS fixtures_status_check');
            DB::statement("ALTER TABLE fixtures ADD CONSTRAINT fixtures_status_check CHECK (status IN ('scheduled','first_half','halftime','second_half','paused','full_time','cancelled'))");
        }
    }
};
