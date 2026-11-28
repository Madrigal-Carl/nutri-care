<?php

namespace App\Http\Controllers;

use App\Models\NutritionalStatus;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The public landing page. Its sample result (a boy of 80 months, 17.2 kg, 116.0 cm) is
 * classified live by fn_classify_bmi against the current cut-offs, so the illustration
 * never shows a number the system would not produce.
 */
class WelcomeController extends Controller
{
    public function __invoke(): Response
    {
        $sample = DB::selectOne(<<<'SQL'
            SELECT x.age_months, x.weight_kg, x.height_cm, x.bmi,
                   st.severe_low, st.low, st.high, st.very_high,
                   fn_classify_bmi('male', x.age_months, x.bmi) AS status_code,
                   ns.label AS status_label, ns.needs_assistance, ns.checkup_interval_days
              FROM (SELECT 80 AS age_months, 17.2 AS weight_kg, 116.0 AS height_cm,
                           CAST(17.2 / POW(1.16, 2) AS DECIMAL(5,2)) AS bmi) x
              JOIN bmi_for_age_standards st ON st.sex = 'male' AND st.age_months = x.age_months
              LEFT JOIN nutritional_statuses ns ON ns.code = fn_classify_bmi('male', x.age_months, x.bmi)
            SQL);

        return Inertia::render('welcome', [
            // Labels and intervals are admin settings, so the status table reads them live.
            'statuses' => NutritionalStatus::orderBy('sort_order')->get(['code', 'label', 'needs_assistance', 'checkup_interval_days']),
            'sample' => $sample === null ? null : [
                'age_months' => (int) $sample->age_months,
                'weight_kg' => (float) $sample->weight_kg,
                'height_cm' => (float) $sample->height_cm,
                'bmi' => (float) $sample->bmi,
                'cutoffs' => array_map('floatval', [
                    'severe_low' => $sample->severe_low,
                    'low' => $sample->low,
                    'high' => $sample->high,
                    'very_high' => $sample->very_high,
                ]),
                'status_code' => $sample->status_code,
                'status_label' => $sample->status_label,
                'needs_assistance' => (bool) $sample->needs_assistance,
                'checkup_interval_days' => (int) $sample->checkup_interval_days,
            ],
        ]);
    }
}
