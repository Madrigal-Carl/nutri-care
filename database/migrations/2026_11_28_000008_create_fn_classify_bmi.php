<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * fn_classify_bmi: the ONLY place the BMI-for-age classification lives.
 * PHP and TypeScript call it (directly or through the views); they never re-implement it.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared('DROP FUNCTION IF EXISTS fn_classify_bmi');

        DB::unprepared(<<<'SQL'
            -- Returns SW / W / N / OW / OB for a BMI at a given sex and age in months,
            -- using the WHO cut-off row stored in bmi_for_age_standards. NULL if out of range.
            -- Parameter and result collations are pinned to the tables' collation, so the function
            -- also works in a database created with MySQL 8's default (utf8mb4_0900_ai_ci).
            CREATE FUNCTION fn_classify_bmi(
                p_sex ENUM('male','female') CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci,
                p_age_months INT,
                p_bmi DECIMAL(5,2)
            )
            RETURNS CHAR(2) CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci
            READS SQL DATA DETERMINISTIC
            BEGIN
              DECLARE v_severe_low, v_low, v_high, v_very_high DECIMAL(5,2);

              SELECT severe_low, low, high, very_high
                INTO v_severe_low, v_low, v_high, v_very_high
                FROM bmi_for_age_standards
               WHERE sex = p_sex AND age_months = p_age_months;

              IF v_low IS NULL OR p_bmi IS NULL THEN
                RETURN NULL;
              END IF;

              RETURN CASE
                WHEN p_bmi <  v_severe_low THEN 'SW'   -- below -3 SD
                WHEN p_bmi <  v_low        THEN 'W'    -- -3 SD to below -2 SD
                WHEN p_bmi <= v_high       THEN 'N'    -- up to +1 SD (+2 SD under 5)
                WHEN p_bmi <= v_very_high  THEN 'OW'   -- up to +2 SD (+3 SD under 5)
                ELSE 'OB'
              END;
            END
            SQL);
    }

    public function down(): void
    {
        DB::unprepared('DROP FUNCTION IF EXISTS fn_classify_bmi');
    }
};
