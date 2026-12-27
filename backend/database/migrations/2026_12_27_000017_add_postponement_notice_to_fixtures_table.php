<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('fixtures', function (Blueprint $table) {
            $table->timestamp('original_scheduled_at')->nullable()->after('scheduled_at');
            $table->timestamp('postponed_at')->nullable()->after('original_scheduled_at');
            $table->string('postpone_message')->nullable()->after('postponed_at');
        });
    }

    public function down(): void
    {
        Schema::table('fixtures', function (Blueprint $table) {
            $table->dropColumn(['original_scheduled_at', 'postponed_at', 'postpone_message']);
        });
    }
};
