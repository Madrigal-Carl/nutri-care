<?php

namespace Database\Factories;

use App\Models\Barangay;
use App\Models\Purok;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Purok>
 */
class PurokFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'barangay_id' => Barangay::factory(),
            'name' => 'Purok '.fake()->unique()->numberBetween(1, 9999),
        ];
    }
}
