<?php

namespace Database\Factories;

use App\Models\Barangay;
use App\Models\Guardian;
use App\Models\Purok;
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
            // Lives in a purok of the barangay that manages the record, unless a test says otherwise.
            'purok_id' => fn (array $attributes) => Purok::factory()->create(['barangay_id' => $attributes['barangay_id']])->id,
            'address_line' => 'House '.fake()->buildingNumber(),
        ];
    }
}
