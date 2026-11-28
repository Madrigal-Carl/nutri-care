<?php

namespace Database\Factories;

use App\Models\Barangay;
use App\Models\Guardian;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Guardian>
 */
class GuardianFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'contact_number' => '09'.fake()->numerify('#########'),
            'address' => fake()->buildingNumber().' '.fake()->streetName().', Purok '.fake()->numberBetween(1, 7),
            'barangay_id' => Barangay::factory(),
        ];
    }
}
