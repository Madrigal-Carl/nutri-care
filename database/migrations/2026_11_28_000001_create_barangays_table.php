<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Barangays of Marinduque, each in one municipality (lookup maintained by the admin).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('barangays', function (Blueprint $table) {
            $table->id()->comment('Primary key');
            $table->unsignedBigInteger('municipality_id')->comment('Municipality the barangay belongs to');
            $table->string('name', 100)->comment('Barangay name, unique within its municipality');
            $table->timestamp('created_at')->nullable()->comment('When the row was created');
            $table->timestamp('updated_at')->nullable()->comment('When the row was last changed');
            $table->softDeletes()->comment('Archived when set; archived barangays are hidden but restorable');

            // RESTRICT: a municipality with barangays cannot be hard-deleted.
            $table->foreign('municipality_id', 'fk_barangays_municipality_id')
                ->references('id')->on('municipalities')->restrictOnDelete();

            // Names repeat across towns (Malbog is in Boac and Buenavista), so unique per municipality.
            // UNIQUE applies to archived rows too, so a duplicate name must be restored instead.
            $table->unique(['municipality_id', 'name'], 'uq_barangays_municipality_name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('barangays');
    }
};
