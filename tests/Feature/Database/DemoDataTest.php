<?php

use App\Models\Barangay;
use App\Models\Child;
use App\Models\ChildLatestStatus;
use App\Models\Guardian;
use App\Models\MeasurementAssessment;
use App\Models\User;
use Database\Seeders\BarangaySeeder;
use Database\Seeders\DemoRecordSeeder;
use Database\Seeders\DemoUserSeeder;

beforeEach(function () {
    $this->seed([BarangaySeeder::class, DemoUserSeeder::class, DemoRecordSeeder::class]);
});

it('creates the demo accounts with their roles, barangays and states', function () {
    $maria = User::where('email', 'maria@nutricare.test')->first();
    $admin = User::where('email', 'admin@nutricare.test')->first();

    expect($maria->hasRole('health_worker'))->toBeTrue()
        ->and($maria->barangay->name)->toBe('San Isidro')
        ->and($admin->hasRole('admin'))->toBeTrue()
        ->and($admin->barangay_id)->toBeNull()
        ->and(User::where('email', 'grace@nutricare.test')->first()->barangay->name)->toBe('Santa Cruz')
        ->and(User::where('email', 'teresa@nutricare.test')->first()->is_active)->toBeFalse()
        ->and(User::where('email', 'liza@nutricare.test')->first()->email_verified_at)->toBeNull();
});

it('gives each active barangay 60 to 80 children and leaves San Roque unused', function () {
    $counts = ChildLatestStatus::query()
        ->join('barangays', 'barangays.id', '=', 'vw_child_latest_status.barangay_id')
        ->groupBy('barangays.name')
        ->selectRaw('barangays.name, COUNT(*) AS n')
        ->pluck('n', 'name');

    expect($counts->keys()->sort()->values()->all())->toBe(['Bagong Silang', 'Poblacion', 'San Isidro', 'Santa Cruz'])
        ->and($counts->every(fn ($n) => $n >= 60 && $n <= 80))->toBeTrue();
});

it('produces every status, with Normal as the large majority', function () {
    $byStatus = ChildLatestStatus::whereNotNull('status_code')->get()->countBy('status_code');
    $measured = $byStatus->sum();

    expect($byStatus->keys()->sort()->values()->all())->toBe(['N', 'OB', 'OW', 'SW', 'W'])
        ->and($byStatus['N'] / $measured)->toBeGreaterThan(0.65)->toBeLessThan(0.85);
});

it('includes never-measured children and children whose status got worse', function () {
    $worse = MeasurementAssessment::query()
        ->fromSub(MeasurementAssessment::query()->selectRaw('child_id, sort_order, LAG(sort_order) OVER (PARTITION BY child_id ORDER BY measured_on) AS prev, ROW_NUMBER() OVER (PARTITION BY child_id ORDER BY measured_on DESC) AS rn'), 't')
        ->where('rn', 1)->whereColumn('sort_order', '<', 'prev')->count();

    expect(ChildLatestStatus::whereNull('measurement_id')->count())->toBeGreaterThan(0)
        ->and($worse)->toBeGreaterThan(0);
});

it('seeds the named mockup children with their stories', function () {
    $ana = Child::where(['first_name' => 'Ana', 'last_name' => 'Reyes'])->first();
    $history = MeasurementAssessment::where('child_id', $ana->id)->orderBy('measured_on')->pluck('status_code')->all();

    expect($history)->toBe(['W', 'W', 'N', 'N', 'N', 'N', 'N', 'N'])
        ->and(statusOf('Miguel', 'Santos')->status_code)->toBe('W')
        ->and(statusOf('Jasmine', 'Villanueva')->status_code)->toBe('SW')
        ->and(statusOf('Sofia', 'Lim')->status_code)->toBe('OW')
        ->and(statusOf('Joshua', 'Ramos')->is_overdue)->toBeTrue()
        ->and(statusOf('Miguel', 'Santos')->guardian->barangay->name)->toBe('San Isidro');
});

it('archives Mark Dizon, Angela Cruz and their guardian Lorna Dizon', function () {
    expect(Child::onlyTrashed()->orderBy('first_name')->pluck('first_name')->all())->toBe(['Angela', 'Mark'])
        ->and(Guardian::onlyTrashed()->pluck('first_name')->all())->toBe(['Lorna']);
});

it('keeps San Roque free so it can be archived in the demo', function () {
    $sanRoque = Barangay::where('name', 'San Roque')->first();

    $sanRoque->delete();

    expect($sanRoque->fresh()->trashed())->toBeTrue();
});

function statusOf(string $first, string $last): ChildLatestStatus
{
    return ChildLatestStatus::where(['first_name' => $first, 'last_name' => $last])->firstOrFail();
}
