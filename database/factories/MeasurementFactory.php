<?php

namespace Database\Factories;

use App\Models\Child;
use App\Models\Measurement;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Measurement>
 */
class MeasurementFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'child_id' => Child::factory(),
            'recorded_by' => User::factory(),
            'measured_on' => now()->toDateString(),
            'weight_kg' => 20.0,
            'height_cm' => 115.0,
        ];
    }
}
