<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Municipalities of Marinduque (lookup maintained by the admin). The system covers one
 * province, so the province is not stored per row.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('municipalities', function (Blueprint $table) {
            $table->id()->comment('Primary key');
            $table->string('name', 100)->comment('Municipality name, unique within Marinduque');
            $table->timestamp('created_at')->nullable()->comment('When the row was created');
            $table->timestamp('updated_at')->nullable()->comment('When the row was last changed');
            $table->softDeletes()->comment('Archived when set; blocked by trigger while it has active barangays');

            // UNIQUE applies to archived rows too, so a duplicate name must be restored instead.
            $table->unique('name', 'uq_municipalities_name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('municipalities');
    }
};
