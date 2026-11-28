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
        $barangays = collect(BarangaySeeder::demoBarangays())->pluck('id', 'name');

        foreach ($this->accounts() as [$name, $email, $role, $barangay, $verified, $active, $lastLogin]) {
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

    /**
     * [name, email, role, barangay, verified, active, last login days ago]
     *
     * @return list<array{0: string, 1: string, 2: string, 3: string|null, 4: bool, 5: bool, 6: int|null}>
     */
    private function accounts(): array
    {
        return [
            ['Carmela Bautista', 'admin@nutricare.test', 'admin', null, true, true, 0],
            ['Maria Dela Cruz', 'maria@nutricare.test', 'health_worker', 'Murallon', true, true, 0],
            ['Jose Aquino', 'jose@nutricare.test', 'health_worker', 'Murallon', true, true, 2],
            ['Grace Valdez', 'grace@nutricare.test', 'health_worker', 'Bantad', true, true, 1],
            ['Ramon Ocampo', 'ramon@nutricare.test', 'health_worker', 'Mercado', true, true, 3],
            ['Ben Salazar', 'ben@nutricare.test', 'health_worker', 'Santol', true, true, 5],
            ['Liza Navarro', 'liza@nutricare.test', 'health_worker', 'Murallon', false, true, null],
            ['Teresa Lopez', 'teresa@nutricare.test', 'health_worker', 'Mercado', true, false, 120],
        ];
    }
}
