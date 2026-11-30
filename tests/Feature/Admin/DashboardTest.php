<?php

use App\Models\Barangay;
use App\Models\Measurement;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('shows city-wide KPIs, status by barangay, on-time check-ups and health worker activity', function () {
    $admin = User::factory()->admin()->create();
    $east = Barangay::factory()->create(['name' => 'East']);
    $west = Barangay::factory()->create(['name' => 'West']);
    $worker = User::factory()->healthWorker($east)->create(['name' => 'Ana Worker']);
    User::factory()->healthWorker($west)->create(['name' => 'Off Worker', 'is_active' => false]);

    // dashboardChild() (tests/Pest.php): boy, 24 months, 80 cm.
    $onTime = dashboardChild($east, 15.0, 80);                 // N 80 days ago…
    Measurement::factory()->create(['child_id' => $onTime->id, 'recorded_by' => $worker->id, 'height_cm' => 80, 'weight_kg' => 8.32]); // …then W today: on time
    dashboardChild($west, 12.0);                               // SW today
    dashboardChild($west, null);                               // never measured

    $this->actingAs($admin)->get('/admin')
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('kpis.children', 3)
            ->where('kpis.need_assistance', 2)
            ->where('kpis.barangays', 2)
            ->where('kpis.workers_active', 1)
            ->where('kpis.workers_total', 2)
            ->where('barangays.0', fn ($row) => $row['name'] === 'East' && $row['children'] === 1 && $row['w'] === 1)
            ->where('barangays.1', fn ($row) => $row['name'] === 'West' && $row['children'] === 2 && $row['sw'] === 1 && $row['pct_needs_assistance'] == 50)
            ->where('onTime', ['checkups' => 1, 'on_time' => 1])
            ->where('workers.0', ['id' => $worker->id, 'name' => 'Ana Worker', 'barangay' => 'East', 'is_active' => true, 'measurements' => 1])
            ->where('workers.1.is_active', false));
});
