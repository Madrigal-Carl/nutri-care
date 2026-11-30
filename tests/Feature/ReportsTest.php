<?php

use App\Models\Barangay;
use App\Models\Child;
use App\Models\Measurement;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

/** Adds a measurement to a dashboardChild() (80 cm) with the given BMI, `$daysAgo` days ago. */
function remeasure(Child $child, float $bmi, int $daysAgo): void
{
    Measurement::factory()->create([
        'child_id' => $child->id,
        'measured_on' => now()->subDays($daysAgo)->toDateString(),
        'height_cm' => 80,
        'weight_kg' => round($bmi * 0.64, 2),
    ]);
}

beforeEach(function () {
    $this->barangay = Barangay::factory()->create(['name' => 'Murallon']);
    $this->other = Barangay::factory()->create(['name' => 'Mercado']);
    $this->worker = User::factory()->healthWorker($this->barangay)->create();
    $this->admin = User::factory()->admin()->create();
});

it('scopes a health worker to their barangay and gives admins every barangay', function () {
    dashboardChild($this->barangay, 13.2);
    dashboardChild($this->other, 15.0);
    dashboardChild($this->other, 15.0);

    $this->actingAs($this->worker)->get('/reports')
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->where('scope', "Brgy. Murallon, {$this->barangay->municipality->name}")
            ->where('statuses', fn ($rows) => collect($rows)->sum('count') === 1)
            ->where('byBarangay', null));

    $this->actingAs($this->admin)->get('/reports')
        ->assertInertia(fn (Assert $page) => $page
            ->where('scope', 'All barangays')
            ->where('statuses', fn ($rows) => collect($rows)->sum('count') === 3)
            ->has('byBarangay', 2));

    // A worker can't widen the scope with ?barangay=.
    $this->actingAs($this->worker)->get("/reports?barangay={$this->other->id}")
        ->assertInertia(fn (Assert $page) => $page->where('statuses', fn ($rows) => collect($rows)->sum('count') === 1));

    $this->actingAs($this->admin)->get("/reports?barangay={$this->other->id}")
        ->assertInertia(fn (Assert $page) => $page
            ->where('scope', "Brgy. Mercado, {$this->other->municipality->name}")
            ->where('statuses', fn ($rows) => collect($rows)->sum('count') === 2));
});

it('sets the number of months from the period', function (string $period, int $months) {
    $this->actingAs($this->worker)->get("/reports?period={$period}")
        ->assertInertia(fn (Assert $page) => $page->has('trend', $months)->has('recoveries', $months));
})->with([
    'last 6 months' => ['6', 6],
    'last 12 months' => ['12', 12],
    'year to date' => ['ytd', (int) now()->format('n')],
]);

it('lists the child who got worse at the last check-up', function () {
    $worse = dashboardChild($this->barangay, 13.2, 5);   // W now…
    remeasure($worse, 16.0, 60);                         // …N before: got worse
    $better = dashboardChild($this->barangay, 16.0, 5);  // N now…
    remeasure($better, 13.2, 60);                        // …W before: improved
    $same = dashboardChild($this->barangay, 16.0, 5);
    remeasure($same, 16.0, 60);

    $this->actingAs($this->worker)->get('/reports')
        ->assertInertia(fn (Assert $page) => $page
            ->where('change', ['improved' => 1, 'same' => 1, 'worse' => 1])
            ->has('lists.worse', 1)
            ->where('lists.worse.0.id', $worse->id)
            ->where('lists.worse.0.previous', 'N')
            ->where('lists.worse.0.latest', 'W'));
});

it('counts a recovery to Normal in the month it happened', function () {
    $child = dashboardChild($this->barangay, 16.0, 0);  // N today…
    remeasure($child, 13.2, 35);                        // …after W: one recovery this month

    $this->actingAs($this->worker)->get('/reports')
        ->assertInertia(fn (Assert $page) => $page
            ->where('recoveries.5', ['month' => now()->format('Y-m'), 'count' => 1])
            ->where('kpis.recovered', 1));
});

it('lists never-measured and overdue priority children', function () {
    $never = dashboardChild($this->barangay, null);
    $late = dashboardChild($this->barangay, 13.2, 40);  // W, 30-day interval: 10 days late
    dashboardChild($this->barangay, 13.2, 5);           // W, not due yet

    $this->actingAs($this->worker)->get('/reports')
        ->assertInertia(fn (Assert $page) => $page
            ->where('lists.never.0.id', $never->id)
            ->has('lists.overdue', 1)
            ->where('lists.overdue.0.id', $late->id)
            ->where('lists.overdue.0.days_late', 10));
});

it('exports a CSV with a header row and one line per child in scope', function () {
    dashboardChild($this->barangay, 13.2);
    dashboardChild($this->barangay, null);
    dashboardChild($this->other, 15.0);

    $response = $this->actingAs($this->worker)->get('/reports/export');

    $response->assertOk()->assertDownload();
    $lines = array_filter(explode("\n", $response->streamedContent()));

    expect($lines)->toHaveCount(3)
        ->and(array_slice(str_getcsv($lines[0], escape: ''), 0, 3))->toBe(['Child code', 'Last name', 'First name']);
});
