<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Reference data first (roles, statuses, WHO cut-offs), then the demo barangays,
     * accounts and records.
     */
    public function run(): void
    {
        $this->call([
            ReferenceDataSeeder::class,
            BarangaySeeder::class,
            DemoUserSeeder::class,
            DemoRecordSeeder::class,
        ]);
    }
}
