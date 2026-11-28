<?php

namespace Database\Seeders;

use App\Models\Barangay;
use Illuminate\Database\Seeder;

/**
 * The five demo barangays. San Roque stays unused so archiving it succeeds in the demo.
 */
class BarangaySeeder extends Seeder
{
    public const NAMES = ['San Isidro', 'Santa Cruz', 'Poblacion', 'Bagong Silang', 'San Roque'];

    public function run(): void
    {
        foreach (self::NAMES as $name) {
            Barangay::firstOrCreate(['name' => $name]);
        }
    }
}
