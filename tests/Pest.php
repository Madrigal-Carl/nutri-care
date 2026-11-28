<?php

use App\Models\Barangay;
use App\Models\Child;
use App\Models\Guardian;
use App\Models\Measurement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

/**
 * These tests write straight to the tables, bypassing the app, to prove the
 * rules hold in MySQL itself (CHECK, UNIQUE, FK, generated column).
 */
function insertMunicipality(string $name = 'Boac'): int
{
    return DB::table('municipalities')->where('name', $name)->value('id')
        ?? DB::table('municipalities')->insertGetId(['name' => $name]);
}

function insertBarangay(string $name = 'Murallon', ?int $municipalityId = null): int
{
    return DB::table('barangays')->insertGetId(['name' => $name, 'municipality_id' => $municipalityId ?? insertMunicipality()]);
}

function insertPurok(int $barangayId, string $name = 'Purok 2'): int
{
    return DB::table('puroks')->where(['barangay_id' => $barangayId, 'name' => $name])->value('id')
        ?? DB::table('puroks')->insertGetId(['barangay_id' => $barangayId, 'name' => $name]);
}

function insertUser(?int $barangayId = null, string $email = 'hw@nutricare.test'): int
{
    return DB::table('users')->insertGetId([
        'name' => 'Health Worker',
        'email' => $email,
        'password' => 'x',
        'barangay_id' => $barangayId,
    ]);
}

function insertGuardian(int $barangayId, array $overrides = []): int
{
    return DB::table('guardians')->insertGetId($overrides + [
        'first_name' => 'Rosa',
        'last_name' => 'Reyes',
        'contact_number' => '09171234567',
        'purok_id' => $overrides['purok_id'] ?? insertPurok($barangayId),
        'address_line' => 'House 12, near the chapel',
        'barangay_id' => $barangayId,
    ]);
}

function insertChild(int $guardianId, int $userId, string $code = 'NC-2026-0001', array $overrides = []): int
{
    return DB::table('children')->insertGetId($overrides + [
        'child_code' => $code,
        'guardian_id' => $guardianId,
        'first_name' => 'Ana',
        'last_name' => 'Reyes',
        'sex' => 'female',
        'birth_date' => now()->subYears(6)->toDateString(),
        'registered_by' => $userId,
    ]);
}

function insertMeasurement(int $childId, int $userId, array $overrides = []): int
{
    return DB::table('measurements')->insertGetId($overrides + [
        'child_id' => $childId,
        'recorded_by' => $userId,
        'measured_on' => now()->toDateString(),
        'weight_kg' => 17.2,
        'height_cm' => 116,
    ]);
}

/** @return array{barangay: int, user: int, guardian: int, child: int} */
function seedChildGraph(): array
{
    $barangay = insertBarangay();
    $user = insertUser($barangay);
    $guardian = insertGuardian($barangay);

    return ['barangay' => $barangay, 'user' => $user, 'guardian' => $guardian, 'child' => insertChild($guardian, $user)];
}

/**
 * Upserts one WHO cut-off row (defaults: boys, 24 months, official 2006 values).
 *
 * @param  array{0: float, 1: float, 2: float, 3: float}  $cutoffs  severe_low, low, high, very_high
 */
function upsertStandardRow(string $sex = 'male', int $ageMonths = 24, array $cutoffs = [12.9, 13.8, 18.9, 20.6]): void
{
    DB::table('bmi_for_age_standards')->updateOrInsert(
        ['sex' => $sex, 'age_months' => $ageMonths],
        [
            'severe_low' => $cutoffs[0],
            'low' => $cutoffs[1],
            'high' => $cutoffs[2],
            'very_high' => $cutoffs[3],
            'source' => $ageMonths <= 60 ? 'WHO 2006 Child Growth Standards' : 'WHO 2007 Growth Reference',
        ],
    );
}

/**
 * A boy aged 24 months in the barangay, measured at 80 cm with the given BMI
 * `$daysAgo` days ago (or never measured when $bmi is null).
 */
function dashboardChild(Barangay $barangay, ?float $bmi, int $daysAgo = 0): Child
{
    $child = Child::factory()->create([
        'guardian_id' => Guardian::factory()->create(['barangay_id' => $barangay->id])->id,
        'sex' => 'male',
        'birth_date' => now()->subMonths(24)->toDateString(),
    ]);

    if ($bmi !== null) {
        Measurement::factory()->create([
            'child_id' => $child->id,
            'measured_on' => now()->subDays($daysAgo)->toDateString(),
            'height_cm' => 80,
            'weight_kg' => round($bmi * 0.64, 2),
        ]);
    }

    return $child;
}
