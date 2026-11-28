<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The five BMI-for-age status codes (DepEd DO 39 s. 2017 wording) and their follow-up rules.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('nutritional_statuses', function (Blueprint $table) {
            $table->unsignedTinyInteger('id')->primary()->comment('Primary key (fixed ids 1-5)');
            $table->char('code', 2)->comment('Fixed code returned by fn_classify_bmi: SW, W, N, OW, OB');
            $table->string('label', 40)->comment('Display label, editable by the admin');
            $table->boolean('needs_assistance')->default(false)->comment('1 = priority child, re-measured on the shorter interval');
            $table->unsignedSmallInteger('checkup_interval_days')->comment('Days until the next check-up after a measurement with this status');
            $table->unsignedTinyInteger('sort_order')->comment('Order from most underweight to most overweight; used to detect worsening');
            $table->timestamp('created_at')->nullable()->comment('When the row was created');
            $table->timestamp('updated_at')->nullable()->comment('When the row was last changed');

            $table->unique('code', 'uq_nutritional_statuses_code');
        });

        DB::statement('ALTER TABLE nutritional_statuses ADD CONSTRAINT chk_statuses_interval CHECK (checkup_interval_days BETWEEN 7 AND 365)');
    }

    public function down(): void
    {
        Schema::dropIfExists('nutritional_statuses');
    }
};
