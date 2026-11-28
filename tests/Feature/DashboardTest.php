<?php

use App\Models\Barangay;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('health workers can visit the dashboard', function () {
    $user = User::factory()->healthWorker()->create();
    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
});

test('dashboard KPIs match view counts for own barangay', function () {
    $barangay = Barangay::factory()->create();
    $worker = User::factory()->healthWorker($barangay)->create();

    dashboardChild($barangay, 12.0);          // SW, measured today
    dashboardChild($barangay, 13.2);          // W, measured today
    dashboardChild($barangay, 15.0, 100);     // N, 100 days ago: 10 days overdue
    dashboardChild($barangay, 15.0, 85);      // N, due in 5 days
    dashboardChild($barangay, null);          // never measured
    dashboardChild(Barangay::factory()->create(), 12.0); // another barangay: not counted

    $this->actingAs($worker)->get('/dashboard')
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('kpis', [
                'children' => 5,
                'registered_this_month' => 5,
                'need_assistance' => 2,
                'severely_wasted' => 1,
                'wasted' => 1,
                'measured_this_month' => 2,
                'overdue' => 1,
                'due_soon' => 1,
            ])
            ->where('statuses.0', ['code' => 'SW', 'label' => 'Severely Wasted', 'count' => 1])
            ->where('statuses.2.count', 2)
            ->has('trend', 6)
            ->where('trend.5.count', 2)
            ->has('priority', 2)
            ->where('priority.0.status_code', 'SW')
            ->has('overdue', 1)
            ->where('overdue.0.days_late', 10));
});
