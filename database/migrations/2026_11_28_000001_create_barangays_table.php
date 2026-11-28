<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Barangays served by the city nutrition office (lookup maintained by the admin).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('barangays', function (Blueprint $table) {
            $table->id()->comment('Primary key');
            $table->string('name', 100)->comment('Barangay name, unique across the city');
            $table->string('municipality', 100)->default('City of San Pablo, Laguna')->comment('City or municipality the barangay belongs to');
            $table->timestamp('created_at')->nullable()->comment('When the row was created');
            $table->timestamp('updated_at')->nullable()->comment('When the row was last changed');
            $table->softDeletes()->comment('Archived when set; archived barangays are hidden but restorable');

            // UNIQUE applies to archived rows too, so a duplicate name must be restored instead.
            $table->unique('name', 'uq_barangays_name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('barangays');
    }
};
