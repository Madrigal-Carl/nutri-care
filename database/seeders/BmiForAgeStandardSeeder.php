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
        BmiForAgeStandard::restoreWhoDefaults();
    }
}
