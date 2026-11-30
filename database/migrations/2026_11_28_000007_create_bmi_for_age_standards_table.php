<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * WHO BMI-for-age cut-offs, one row per sex per month (0-144). Read by fn_classify_bmi.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bmi_for_age_standards', function (Blueprint $table) {
            $table->id()->comment('Primary key');
            $table->enum('sex', ['male', 'female'])->comment('Sex the cut-offs apply to');
            $table->unsignedSmallInteger('age_months')->comment('Age in completed months, 0-144');
            $table->decimal('severe_low', 5, 2)->comment('-3 SD: below this BMI is Severely Wasted');
            $table->decimal('low', 5, 2)->comment('-2 SD: below this BMI is Wasted');
            $table->decimal('high', 5, 2)->comment('Normal up to: +2 SD if age <= 60 months, else +1 SD');
            $table->decimal('very_high', 5, 2)->comment('Overweight up to: +3 SD if age <= 60 months, else +2 SD');
            $table->string('source', 40)->comment('WHO 2006 Child Growth Standards or WHO 2007 Growth Reference');
            $table->unsignedBigInteger('updated_by')->nullable()->comment('NULL = official WHO value; set = admin who changed it');
            $table->string('change_note', 255)->nullable()->comment('Reason for the change, required by the app when editing');
            $table->timestamp('created_at')->nullable()->comment('When the row was created');
            $table->timestamp('updated_at')->nullable()->comment('When the row was last changed');

            $table->unique(['sex', 'age_months'], 'uq_standards_sex_age');
            $table->foreign('updated_by', 'fk_bmi_for_age_standards_updated_by')
                ->references('id')->on('users')->restrictOnDelete();
        });

        DB::statement('ALTER TABLE bmi_for_age_standards ADD CONSTRAINT chk_standards_age CHECK (age_months BETWEEN 0 AND 144)');
        // The four cut-offs must split the BMI axis into five ordered bands.
        DB::statement('ALTER TABLE bmi_for_age_standards ADD CONSTRAINT chk_standards_order CHECK (severe_low < low AND low < high AND high < very_high)');
        DB::statement('ALTER TABLE bmi_for_age_standards ADD CONSTRAINT chk_standards_range CHECK (severe_low BETWEEN 5 AND 40 AND low BETWEEN 5 AND 40 AND high BETWEEN 5 AND 40 AND very_high BETWEEN 5 AND 40)');
    }

    public function down(): void
    {
        Schema::dropIfExists('bmi_for_age_standards');
    }
};
