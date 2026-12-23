<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('username')->nullable()->index()->after('name');
        });

        DB::table('users')
            ->where('role', 'admin')
            ->update([
                'username' => 'obsa1',
                'password' => Hash::make('qwertyu'),
            ]);

        DB::table('users')
            ->where('role', 'referee')
            ->update([
                'username' => 'obsa1',
                'password' => Hash::make('qwertyu'),
            ]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('username');
        });
    }
};
