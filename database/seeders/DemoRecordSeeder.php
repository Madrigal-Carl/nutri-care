<?php

namespace Database\Seeders;

use App\Models\Barangay;
use App\Models\BmiForAgeStandard;
use App\Models\Child;
use App\Models\Guardian;
use App\Models\Purok;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Realistic, deterministic demo data anchored to today: 60-80 children per active barangay
 * with 2-8 measurements each. Each BMI is picked inside a target status band read from that
 * age's WHO cut-off row, so the stored function classifies it as intended (it never stores a status).
 */
class DemoRecordSeeder extends Seeder
{
    /** Approximate length/height (cm) by age in months, interpolated between points. */
    private const HEIGHT_CURVE = [0 => 50, 6 => 66, 12 => 75, 24 => 86, 36 => 95, 48 => 102, 60 => 109, 72 => 115, 84 => 121, 96 => 127, 108 => 132, 120 => 138, 132 => 144, 144 => 150];

    /** Latest-status mix: 4% SW, 9% W, 75% N, 8% OW, 4% OB. */
    private const STATUS_WEIGHTS = ['SW' => 4, 'W' => 9, 'N' => 75, 'OW' => 8, 'OB' => 4];

    private const BOY_NAMES = ['Juan', 'Gabriel', 'Rafael', 'Joshua', 'Carlo', 'Paolo', 'Miguel', 'Angelo', 'Nathan', 'Ethan', 'Jericho', 'Daniel', 'Mark', 'Kyle', 'Luis', 'Adrian', 'Enzo', 'Jacob', 'Christian', 'Renz', 'Vince', 'Jomar', 'Elijah', 'Lucas', 'Josiah'];

    private const GIRL_NAMES = ['Ana', 'Sofia', 'Jasmine', 'Andrea', 'Bea', 'Angela', 'Princess', 'Nicole', 'Kristine', 'Althea', 'Samantha', 'Bianca', 'Erica', 'Mika', 'Janelle', 'Trisha', 'Leah', 'Chloe', 'Faith', 'Isabel', 'Rhea', 'Ysabel', 'Hannah', 'Maxine', 'Clarisse'];

    private const ADULT_NAMES = ['Rosa', 'Elena', 'Marites', 'Carmen', 'Lorna', 'Nora', 'Liza', 'Joy', 'Grace', 'Teresita', 'Myrna', 'Lourdes', 'Gina', 'Rowena', 'Cristina', 'Jun', 'Ramon', 'Eduardo', 'Rolando', 'Danilo', 'Arnel', 'Ricardo', 'Jesus', 'Nestor', 'Romeo'];

    /** Surnames common in Marinduque alongside common Filipino ones. */
    private const SURNAMES = ['Santos', 'Reyes', 'Cruz', 'Lardizabal', 'Morales', 'Garcia', 'Mendoza', 'Livelo', 'Lagran', 'Ramos', 'Larracas', 'Leva', 'Lazo', 'Malapote', 'Monteagudo', 'Nepomuceno', 'Manrique', 'Sadiwa', 'Dela Cruz', 'Del Rosario', 'Pelaez', 'Labay', 'Regio', 'Fernandez', 'Mercado', 'Torres', 'Villanueva', 'Soriano', 'Valdez', 'Aguilar'];

    /** Rural Boac addresses go by purok and landmark rather than street. */
    private const LANDMARKS = ['near the chapel', 'near the barangay hall', 'near the day care center', 'beside the elementary school', 'along the national road', 'near the basketball court', 'near the health station', 'near the waiting shed', 'along the coastal road', 'near the multi-purpose hall'];

    /** @var array<string, array<int, array{0: float, 1: float, 2: float, 3: float}>> sex => age => cut-offs */
    private array $cutoffs = [];

    /** @var array<int, int> registration year => last sequence number */
    private array $codeSequence = [];

    public function run(): void
    {
        mt_srand(42);

        foreach (BmiForAgeStandard::all() as $row) {
            $this->cutoffs[$row->sex][$row->age_months] = [(float) $row->severe_low, (float) $row->low, (float) $row->high, (float) $row->very_high];
        }

        // Balaring (last) stays unused so archiving it succeeds in the demo.
        foreach (array_slice(BarangaySeeder::demoBarangays(), 0, -1) as $barangay) {
            $workers = User::role('health_worker')
                ->where(['barangay_id' => $barangay->id, 'is_active' => true])
                ->whereNotNull('email_verified_at')
                ->pluck('id')->map(fn (mixed $id): int => (int) $id)->all();
            $workers = array_values($workers);

            $created = $barangay->name === 'Murallon' ? $this->seedNamedChildren($barangay, $workers) : 0;
            $target = mt_rand(60, 80);

            while ($created < $target) {
                $guardian = $this->createGuardian($barangay);

                foreach (range(1, min(mt_rand(1, 3), $target - $created)) as $ignored) {
                    $this->createRandomChild($guardian, $workers);
                    $created++;
                }
            }
        }
    }

    /**
     * The children named in the mockups, with their stories ([days ago, status], newest first).
     *
     * @param  list<int>  $workers
     */
    private function seedNamedChildren(Barangay $barangay, array $workers): int
    {
        $guardian = fn (string $first, string $last, int $purok, ?string $phone = null, ?string $address = null) => $this->createGuardian($barangay, $first, $last, $purok, $phone, $address);

        // Ana Reyes: wasted at 6 years, back to Normal six months later (exact mockup values).
        $rosa = $guardian('Rosa', 'Reyes', 2, '09175550142', 'House 12, near the barangay hall');
        $this->createChild($rosa, $workers, 'Ana', 'Reyes', 'female', $this->birthDate(94, 8), [
            [677, 15.7, 113.0], [586, 16.3, 114.2], [495, 17.2, 115.5], [404, 18.1, 116.8],
            [312, 18.9, 118.0], [222, 19.8, 119.4], [131, 20.7, 120.7], [38, 21.4, 122.0],
        ]);
        $this->createRandomChild($rosa, $workers);

        $stories = [
            ['Miguel', 'Santos', 'male', 80, ['Jun', 'Santos', 4], [[3, 'W'], [95, 'N'], [185, 'N']]],
            ['Jasmine', 'Villanueva', 'female', 50, ['Elena', 'Villanueva', 1], [[7, 'SW'], [37, 'W'], [67, 'W'], [150, 'N']]],
            ['Joshua', 'Ramos', 'male', 99, ['Marites', 'Ramos', 3, '09205550168'], [[114, 'N'], [205, 'N'], [290, 'N']]],
            ['Carlo', 'Mendoza', 'male', 109, ['Ramon', 'Mendoza', 5], [[10, 'W'], [40, 'W'], [120, 'N']]],
            ['Sofia', 'Lim', 'female', 66, ['Grace', 'Lim', 2, '09225550154'], [[58, 'OW'], [140, 'OW'], [230, 'N']]],
            ['Andrea', 'Bautista', 'female', 29, ['Liza', 'Bautista', 3], [[14, 'W'], [44, 'W']]],
            ['Rafael', 'Torres', 'male', 124, ['Nora', 'Torres', 1], [[20, 'OB'], [80, 'OB'], [170, 'OW']]],
            ['Liza', 'Fernandez', 'female', 132, ['Carmen', 'Fernandez', 1], [[109, 'N'], [200, 'N']]],
            ['Paolo', 'Garcia', 'male', 45, ['Ana', 'Garcia', 5], [[99, 'N'], [190, 'N'], [280, 'N']]],
        ];

        foreach ($stories as [$first, $last, $sex, $ageMonths, $guardianArgs, $story]) {
            $this->createChild($guardian(...$guardianArgs), $workers, $first, $last, $sex, $this->birthDate($ageMonths, mt_rand(0, 25)), $story);
        }

        // Archived examples: Mark Dizon moved away (then his guardian Lorna was archived); Angela Cruz was a duplicate.
        $lorna = $guardian('Lorna', 'Dizon', 4);
        $this->createChild($lorna, $workers, 'Mark', 'Dizon', 'male', $this->birthDate(85, 4), [[100, 'N'], [190, 'N']])
            ->forceFill(['deleted_at' => now()->subDays(57)])->save();
        $lorna->forceFill(['deleted_at' => now()->subDays(56)])->save();

        $this->createChild($guardian('Joy', 'Cruz', 2), $workers, 'Angela', 'Cruz', 'female', $this->birthDate(38, 11), [[80, 'N']])
            ->forceFill(['deleted_at' => now()->subDays(77)])->save();

        return 1 + 1 + count($stories);
    }

    /**
     * @param  list<int>  $workers
     */
    private function createRandomChild(Guardian $guardian, array $workers): void
    {
        $sex = mt_rand(0, 1) ? 'male' : 'female';
        $first = $this->pick($sex === 'male' ? self::BOY_NAMES : self::GIRL_NAMES);
        $birth = $this->birthDate(mt_rand(3, 138), mt_rand(0, 27));

        // A few registered children have not been weighed yet.
        if (mt_rand(1, 100) <= 4) {
            $this->createChild($guardian, $workers, $first, $guardian->last_name, $sex, $birth, [], now()->subDays(mt_rand(1, 20)));

            return;
        }

        $this->createChild($guardian, $workers, $first, $guardian->last_name, $sex, $birth, $this->randomStory($birth));
    }

    /**
     * Builds a measurement story newest-first: the latest status from the target mix, then
     * earlier statuses that are stable, recovering (W/SW before N) or worsening (N before W/OW).
     *
     * @return list<array{0: int, 1: string}>
     */
    private function randomStory(CarbonImmutable $birth): array
    {
        $final = $this->weighted(self::STATUS_WEIGHTS);
        $roll = mt_rand(1, 100);

        $earlier = match (true) {
            $final === 'N' && $roll <= 12 => array_merge(array_fill(0, mt_rand(0, 2), 'N'), array_fill(0, mt_rand(1, 3), 'W'), mt_rand(0, 1) ? ['SW'] : []),
            $final === 'N' => ['N'],
            in_array($final, ['SW', 'W']) && $roll <= 30 => ['N'],
            $final === 'W' && $roll <= 50 => ['SW', 'W'],
            in_array($final, ['SW', 'W']) => [$final],
            $roll <= 25 => [$final === 'OB' ? 'OW' : 'N'],
            default => [$final],
        };

        // Days since the latest weigh-in, sized to the status interval so few are overdue.
        $daysAgo = match ($final) {
            'SW', 'W' => mt_rand(1, 33),
            'OW', 'OB' => mt_rand(3, 62),
            default => mt_rand(3, 93),
        };

        $story = [[$daysAgo, $final]];
        $count = mt_rand(2, 8);

        for ($i = 1; $i < $count; $i++) {
            // Repeat the last earlier status (stable N stays N, a priority run keeps going).
            $status = $earlier[$i - 1] ?? end($earlier);
            $gap = in_array($status, ['SW', 'W']) ? mt_rand(28, 34) : mt_rand(30, 92);
            $daysAgo += $gap;

            if (now()->subDays($daysAgo)->lt($birth->copy()->addDays(15))) {
                break;
            }

            $story[] = [$daysAgo, $status];
        }

        return $story;
    }

    /**
     * Creates a child and its measurements. Each measurement is either [days ago, status code]
     * (BMI picked inside that band) or [days ago, weight, height] (exact values).
     *
     * @param  list<int>  $workers
     * @param  list<array{0: int, 1: string}|array{0: int, 1: float, 2: float}>  $measurements
     */
    private function createChild(Guardian $guardian, array $workers, string $first, string $last, string $sex, CarbonImmutable $birth, array $measurements, ?CarbonImmutable $registeredAt = null): Child
    {
        $oldest = $measurements ? now()->subDays(max(array_column($measurements, 0))) : null;
        $registeredAt ??= $oldest?->copy()->subDays(mt_rand(0, 5))->max($birth) ?? now();
        $heightOffset = mt_rand(-40, 40) / 10;
        $bandPosition = mt_rand(25, 75) / 100;

        $child = Child::create([
            'child_code' => $this->nextCode((int) $registeredAt->year),
            'guardian_id' => $guardian->id,
            'first_name' => $first,
            'middle_name' => mt_rand(0, 1) ? $this->pick(self::SURNAMES) : null,
            'last_name' => $last,
            'sex' => $sex,
            'birth_date' => $birth->toDateString(),
            'registered_by' => $this->pick($workers),
        ]);
        $child->forceFill(['created_at' => $registeredAt, 'updated_at' => $registeredAt])->save();

        $rows = [];
        foreach ($measurements as $measurement) {
            $date = now()->subDays($measurement[0])->startOfDay();
            $age = $this->completedMonths($birth, $date);

            if (is_string($measurement[1])) {
                $height = round($this->heightFor($age) + $heightOffset, 1);
                $bmi = $this->bmiInBand($sex, $age, $measurement[1], $bandPosition);
                $weight = round($bmi * ($height / 100) ** 2, 2);
            } else {
                [, $weight, $height] = $measurement;
            }

            $rows[] = [
                'child_id' => $child->id,
                'recorded_by' => $this->pick($workers),
                'measured_on' => $date->toDateString(),
                'weight_kg' => $weight,
                'height_cm' => $height,
                'created_at' => $date->copy()->setTime(9, mt_rand(0, 59)),
                'updated_at' => $date->copy()->setTime(9, mt_rand(0, 59)),
            ];
        }

        if ($rows) {
            DB::table('measurements')->insert($rows);
        }

        return $child;
    }

    /**
     * A BMI inside the status band for this sex and age, with a safety margin from each cut-off
     * so rounding the weight never moves it into the next band.
     */
    private function bmiInBand(string $sex, int $age, string $status, float $position): float
    {
        [$severeLow, $low, $high, $veryHigh] = $this->cutoffs[$sex][$age];
        $jitter = fn () => mt_rand(-8, 8) / 100;

        [$from, $to] = match ($status) {
            'SW' => [$severeLow - 1.0, $severeLow - 0.15],
            'W' => [$severeLow + 0.1, $low - 0.1],
            'N' => [$low + 0.2, $high - 0.2],
            'OW' => [$high + 0.1, $veryHigh - 0.1],
            'OB' => [$veryHigh + 0.2, $veryHigh + 2.5],
            default => throw new \InvalidArgumentException("Unknown status code: {$status}"),
        };

        $t = min(1, max(0, $status === 'N' ? $position + $jitter() : mt_rand(0, 100) / 100));

        return round($from + ($to - $from) * $t, 2);
    }

    private function heightFor(int $ageMonths): float
    {
        $points = self::HEIGHT_CURVE;
        $ages = array_keys($points);

        foreach ($ages as $i => $age) {
            $next = $ages[$i + 1] ?? null;
            if ($next !== null && $ageMonths <= $next) {
                return $points[$age] + ($points[$next] - $points[$age]) * ($ageMonths - $age) / ($next - $age);
            }
        }

        return end($points);
    }

    /** Age in completed months, matching MySQL TIMESTAMPDIFF(MONTH, birth, date). */
    private function completedMonths(CarbonImmutable $birth, CarbonImmutable $date): int
    {
        return ($date->year - $birth->year) * 12 + $date->month - $birth->month - ($date->day < $birth->day ? 1 : 0);
    }

    private function birthDate(int $monthsAgo, int $extraDays): CarbonImmutable
    {
        return now()->subMonths($monthsAgo)->subDays($extraDays)->startOfDay();
    }

    private function createGuardian(Barangay $barangay, ?string $first = null, ?string $last = null, ?int $purok = null, ?string $phone = null, ?string $address = null): Guardian
    {
        $purok ??= mt_rand(1, BarangaySeeder::DEMO_PUROKS);

        return Guardian::create([
            'first_name' => $first ?? $this->pick(self::ADULT_NAMES),
            'last_name' => $last ?? $this->pick(self::SURNAMES),
            'contact_number' => $phone ?? (mt_rand(1, 10) === 1 ? null : '09'.mt_rand(10, 99).'555'.str_pad((string) mt_rand(0, 9999), 4, '0', STR_PAD_LEFT)),
            'purok_id' => Purok::where(['barangay_id' => $barangay->id, 'name' => "Purok {$purok}"])->value('id'),
            'address_line' => $address ?? 'House '.mt_rand(1, 250).', '.$this->pick(self::LANDMARKS),
            'barangay_id' => $barangay->id,
        ]);
    }

    private function nextCode(int $year): string
    {
        $this->codeSequence[$year] = ($this->codeSequence[$year] ?? 0) + 1;

        return sprintf('NC-%d-%04d', $year, $this->codeSequence[$year]);
    }

    /**
     * @template T
     *
     * @param  list<T>  $items
     * @return T
     */
    private function pick(array $items): mixed
    {
        return $items[mt_rand(0, count($items) - 1)];
    }

    /**
     * @param  array<string, int>  $weights
     */
    private function weighted(array $weights): string
    {
        $roll = mt_rand(1, array_sum($weights));

        foreach ($weights as $value => $weight) {
            if (($roll -= $weight) <= 0) {
                return $value;
            }
        }

        return array_key_last($weights);
    }
}
