<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Extends the starter kit's users table: barangay assignment, active flag, last login.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedBigInteger('barangay_id')->nullable()->after('email')
                ->comment('Barangay a health worker serves; NULL for administrators');
            $table->boolean('is_active')->default(true)->after('barangay_id')
                ->comment('0 = deactivated: cannot log in, but stays referenced by records');
            $table->timestamp('last_login_at')->nullable()->after('remember_token')
                ->comment('Last successful login, shown on the health workers page');

            // RESTRICT: a barangay with assigned users cannot be hard-deleted.
            $table->foreign('barangay_id', 'fk_users_barangay_id')
                ->references('id')->on('barangays')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign('fk_users_barangay_id');
            $table->dropColumn(['barangay_id', 'is_active', 'last_login_at']);
        });
    }
};
