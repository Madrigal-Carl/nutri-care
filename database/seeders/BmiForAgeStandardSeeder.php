<?php

namespace Database\Seeders;

use App\Models\BmiForAgeStandard;
use Illuminate\Database\Seeder;

/**
 * Loads the official WHO cut-offs from database/data/who. Also used by
 * "Restore all WHO defaults": it rewrites every row and clears the admin edits.
 */
class BmiForAgeStandardSeeder extends Seeder
{
    public function run(): void
    {
        $rows = BmiForAgeStandard::whoDefaults()
            ->map(fn (array $row) => $row + ['updated_by' => null, 'change_note' => null])
            ->all();

        BmiForAgeStandard::upsert($rows, ['sex', 'age_months'], ['severe_low', 'low', 'high', 'very_high', 'source', 'updated_by', 'change_note']);
    }
}
