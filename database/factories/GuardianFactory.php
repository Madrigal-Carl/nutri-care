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
            'barangay_id' => Barangay::factory(),
            // Lives in the barangay that manages the record, unless a test says otherwise.
            'residence_barangay_id' => fn (array $attributes) => $attributes['barangay_id'],
            'address_line' => 'House '.fake()->buildingNumber(),
        ];
    }
}
