<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Data the system can't run without: roles, statuses and WHO cut-offs.
 * The test suite seeds this once per fresh migration.
 */
class ReferenceDataSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            NutritionalStatusSeeder::class,
            BmiForAgeStandardSeeder::class,
        ]);
    }
}
