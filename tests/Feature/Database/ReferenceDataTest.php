<?php

use App\Models\BmiForAgeStandard;
use App\Models\Child;
use App\Models\NutritionalStatus;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

it('seeds 290 WHO rows: both sexes for every month from 0 to 144', function () {
    expect(BmiForAgeStandard::count())->toBe(290)
        ->and(BmiForAgeStandard::where('sex', 'female')->min('age_months'))->toBe(0)
        ->and(BmiForAgeStandard::where('sex', 'female')->max('age_months'))->toBe(144);
});

it('maps WHO columns by age: +2/+3 SD up to 60 months, +1/+2 SD after', function () {
    $boy60 = BmiForAgeStandard::where(['sex' => 'male', 'age_months' => 60])->first();
    $girl96 = BmiForAgeStandard::where(['sex' => 'female', 'age_months' => 96])->first();

    expect([$boy60->severe_low, $boy60->low, $boy60->high, $boy60->very_high, $boy60->source])
        ->toBe(['12.00', '12.90', '18.30', '20.30', 'WHO 2006 Child Growth Standards'])
        ->and([$girl96->severe_low, $girl96->low, $girl96->high, $girl96->very_high, $girl96->source])
        ->toBe(['11.88', '12.88', '17.73', '20.56', 'WHO 2007 Growth Reference']);
});

it('seeds the five statuses with their follow-up intervals', function () {
    expect(NutritionalStatus::orderBy('sort_order')->pluck('checkup_interval_days', 'code')->all())
        ->toBe(['SW' => 30, 'W' => 30, 'N' => 90, 'OW' => 60, 'OB' => 60])
        ->and(NutritionalStatus::where('needs_assistance', true)->pluck('code')->all())->toBe(['SW', 'W']);
});

it('gives admins and health workers the permissions in the matrix', function () {
    $admin = Role::findByName('admin');
    $healthWorker = Role::findByName('health_worker');

    expect($admin->permissions->pluck('name')->sort()->values()->all())
        ->toBe(['export reports', 'manage barangays', 'manage status settings', 'manage users', 'manage who standards', 'view all barangays', 'view reports'])
        ->and($healthWorker->permissions->pluck('name')->sort()->values()->all())
        ->toBe(['export reports', 'manage children', 'manage guardians', 'record measurements', 'view reports']);
});

it('generates the next child code for the current year, counting archived children', function () {
    $year = now()->year;
    Child::factory()->create(['child_code' => "NC-{$year}-0007"])->delete();

    expect(Child::nextCode())->toBe("NC-{$year}-0008");
});

it('starts the child code sequence at 0001 in a new year', function () {
    DB::table('children')->delete();

    expect(Child::nextCode())->toBe('NC-'.now()->year.'-0001');
});
