<?php

namespace Database\Factories;

use App\Models\Child;
use App\Models\Guardian;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Child>
 */
class ChildFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'child_code' => 'NC-'.now()->year.'-'.fake()->unique()->numerify('####'),
            'guardian_id' => Guardian::factory(),
            'first_name' => fake()->firstName(),
            'middle_name' => fake()->optional()->lastName(),
            'last_name' => fake()->lastName(),
            'sex' => fake()->randomElement(['male', 'female']),
            'birth_date' => now()->subMonths(fake()->numberBetween(6, 120))->toDateString(),
            'registered_by' => User::factory(),
        ];
    }
}
