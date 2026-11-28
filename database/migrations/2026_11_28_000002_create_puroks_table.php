<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Puroks (zones) of each barangay, maintained by the admin. A guardian's address points
 * to a purok, which gives the barangay and municipality (3NF: never stored twice).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('puroks', function (Blueprint $table) {
            $table->id()->comment('Primary key');
            $table->unsignedBigInteger('barangay_id')->comment('Barangay the purok belongs to');
            $table->string('name', 60)->comment('Purok name, e.g. "Purok 2"; unique within its barangay');
            $table->timestamp('created_at')->nullable()->comment('When the row was created');
            $table->timestamp('updated_at')->nullable()->comment('When the row was last changed');
            $table->softDeletes()->comment('Archived when set; blocked by trigger while guardians live there');

            // RESTRICT: a barangay with puroks cannot be hard-deleted.
            $table->foreign('barangay_id', 'fk_puroks_barangay_id')
                ->references('id')->on('barangays')->restrictOnDelete();

            // UNIQUE applies to archived rows too, so a duplicate name must be restored instead.
            $table->unique(['barangay_id', 'name'], 'uq_puroks_barangay_name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('puroks');
    }
};
