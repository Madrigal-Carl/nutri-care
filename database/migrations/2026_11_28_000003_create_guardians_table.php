<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Guardians: the adult who brings the child. A child's barangay comes from here (3NF);
 * the guardian's address points at a barangay, so barangay and municipality are never retyped.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guardians', function (Blueprint $table) {
            $table->id()->comment('Primary key');
            $table->string('first_name', 60)->comment('Guardian first name');
            $table->string('last_name', 60)->comment('Guardian last name');
            $table->string('contact_number', 11)->nullable()->comment('Mobile number, format 09XXXXXXXXX');
            $table->unsignedBigInteger('residence_barangay_id')->comment('Barangay the guardian lives in; gives the municipality');
            $table->string('address_line', 120)->nullable()->comment('House no., street or landmark (optional)');
            $table->unsignedBigInteger('barangay_id')->comment('Barangay whose health workers manage this record (may differ from where the guardian lives)');
            $table->timestamp('created_at')->nullable()->comment('When the row was created');
            $table->timestamp('updated_at')->nullable()->comment('When the row was last changed');
            $table->softDeletes()->comment('Archived when set; blocked by trigger while the guardian has active children');

            $table->foreign('residence_barangay_id', 'fk_guardians_residence_barangay_id')
                ->references('id')->on('barangays')->restrictOnDelete();
            $table->foreign('barangay_id', 'fk_guardians_barangay_id')
                ->references('id')->on('barangays')->restrictOnDelete();
            $table->index(['last_name', 'first_name'], 'idx_guardians_name');
        });

        // Philippine mobile format: 09 followed by 9 digits.
        DB::statement("ALTER TABLE guardians ADD CONSTRAINT chk_guardians_contact CHECK (contact_number REGEXP '^09[0-9]{9}$')");
    }

    public function down(): void
    {
        Schema::dropIfExists('guardians');
    }
};
