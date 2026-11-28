<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * One weigh-in per child per day. BMI is a generated column; status is never stored.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('measurements', function (Blueprint $table) {
            $table->id()->comment('Primary key');
            $table->unsignedBigInteger('child_id')->comment('The child that was measured');
            $table->unsignedBigInteger('recorded_by')->comment('User who recorded the measurement');
            $table->date('measured_on')->comment('Date of the weigh-in (not in the future, not before birth: trigger)');
            $table->decimal('weight_kg', 5, 2)->comment('Weight in kilograms, 1-150');
            $table->decimal('height_cm', 5, 1)->comment('Length or height in centimetres, 40-200');
            // Derived from weight and height, so it is generated rather than typed in (3NF).
            $table->decimal('bmi', 5, 2)->storedAs('ROUND(weight_kg / POW(height_cm / 100, 2), 2)')
                ->comment('Body mass index, generated: weight / (height in m)^2');
            $table->string('notes', 255)->nullable()->comment('Optional remarks from the health worker');
            $table->timestamp('created_at')->nullable()->comment('When the row was created');
            $table->timestamp('updated_at')->nullable()->comment('When the row was last changed');
            $table->softDeletes()->comment('Archived when set; no longer counts toward status or next check-up');

            $table->unique(['child_id', 'measured_on'], 'uq_measurements_child_date');
            $table->foreign('child_id', 'fk_measurements_child_id')
                ->references('id')->on('children')->cascadeOnDelete();
            $table->foreign('recorded_by', 'fk_measurements_recorded_by')
                ->references('id')->on('users')->restrictOnDelete();
        });

        DB::statement('ALTER TABLE measurements ADD CONSTRAINT chk_measurements_weight CHECK (weight_kg BETWEEN 1 AND 150)');
        DB::statement('ALTER TABLE measurements ADD CONSTRAINT chk_measurements_height CHECK (height_cm BETWEEN 40 AND 200)');
    }

    public function down(): void
    {
        Schema::dropIfExists('measurements');
    }
};
