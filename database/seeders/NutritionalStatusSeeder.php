<?php

namespace Database\Seeders;

use App\Models\NutritionalStatus;
use Illuminate\Database\Seeder;

/**
 * The five BMI-for-age statuses (DepEd DO 39 s. 2017 labels) and their check-up intervals.
 */
class NutritionalStatusSeeder extends Seeder
{
    public function run(): void
    {
        NutritionalStatus::upsert([
            ['id' => 1, 'code' => 'SW', 'label' => 'Severely Wasted', 'needs_assistance' => true, 'checkup_interval_days' => 30, 'sort_order' => 1],
            ['id' => 2, 'code' => 'W', 'label' => 'Wasted', 'needs_assistance' => true, 'checkup_interval_days' => 30, 'sort_order' => 2],
            ['id' => 3, 'code' => 'N', 'label' => 'Normal', 'needs_assistance' => false, 'checkup_interval_days' => 90, 'sort_order' => 3],
            ['id' => 4, 'code' => 'OW', 'label' => 'Overweight', 'needs_assistance' => false, 'checkup_interval_days' => 60, 'sort_order' => 4],
            ['id' => 5, 'code' => 'OB', 'label' => 'Obese', 'needs_assistance' => false, 'checkup_interval_days' => 60, 'sort_order' => 5],
        ], ['id'], ['code', 'label', 'needs_assistance', 'checkup_interval_days', 'sort_order']);
    }
}
