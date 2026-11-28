<?php

namespace Database\Seeders;

use App\Models\Barangay;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Demo accounts (local use only, password "password"). See 00-setup-and-skills.md.
 */
class DemoUserSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('password');
        $barangays = Barangay::pluck('id', 'name');

        // [name, email, role, barangay, verified, active, last login days ago]
        $users = [
            ['Carmela Bautista', 'admin@nutricare.test', 'admin', null, true, true, 0],
            ['Maria Dela Cruz', 'maria@nutricare.test', 'health_worker', 'San Isidro', true, true, 0],
            ['Jose Aquino', 'jose@nutricare.test', 'health_worker', 'San Isidro', true, true, 2],
            ['Grace Valdez', 'grace@nutricare.test', 'health_worker', 'Santa Cruz', true, true, 1],
            ['Ramon Ocampo', 'ramon@nutricare.test', 'health_worker', 'Poblacion', true, true, 3],
            ['Ben Salazar', 'ben@nutricare.test', 'health_worker', 'Bagong Silang', true, true, 5],
            ['Liza Navarro', 'liza@nutricare.test', 'health_worker', 'San Isidro', false, true, null],
            ['Teresa Lopez', 'teresa@nutricare.test', 'health_worker', 'Poblacion', true, false, 120],
        ];

        foreach ($users as [$name, $email, $role, $barangay, $verified, $active, $lastLogin]) {
            $user = User::updateOrCreate(['email' => $email], [
                'name' => $name,
                'password' => $password,
                'barangay_id' => $barangay ? $barangays[$barangay] : null,
                'is_active' => $active,
            ]);

            // Not mass assignable: set directly so a pending invite stays pending.
            $user->forceFill([
                'email_verified_at' => $verified ? now()->subMonths(10) : null,
                'last_login_at' => $lastLogin === null ? null : now()->subDays($lastLogin)->setTime(8, 30),
            ])->save();

            $user->syncRoles([$role]);
        }
    }
}
