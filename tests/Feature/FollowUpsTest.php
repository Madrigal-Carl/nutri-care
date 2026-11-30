<?php

use App\Models\Barangay;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('follow-up tabs bucket overdue / due within 7 days / later with counts', function () {
    $barangay = Barangay::factory()->create();
    $worker = User::factory()->healthWorker($barangay)->create();

    // dashboardChild() (tests/Pest.php): boy, 24 months, 80 cm.
    $overdue = dashboardChild($barangay, 15.0, 100); // N every 90 days: 10 days late
    $week = dashboardChild($barangay, 13.2, 25);     // W every 30 days: due in 5 days
    $later = dashboardChild($barangay, 15.0, 10);    // N: due in 80 days
    dashboardChild($barangay, null);                 // never measured: no follow-up date
    dashboardChild(Barangay::factory()->create(), 15.0, 100); // another barangay

    $counts = ['overdue' => 1, 'week' => 1, 'later' => 1];

    $this->actingAs($worker)->get('/follow-ups')
        ->assertInertia(fn (Assert $page) => $page
            ->component('follow-ups/index')
            ->where('tab', 'overdue')
            ->where('counts', $counts)
            ->has('rows', 1)
            ->where('rows.0.id', $overdue->id)
            ->where('rows.0.days_until', -10));

    $this->actingAs($worker)->get('/follow-ups?tab=week')
        ->assertInertia(fn (Assert $page) => $page->where('rows.0.id', $week->id)->where('rows.0.days_until', 5));

    $this->actingAs($worker)->get('/follow-ups?tab=later')
        ->assertInertia(fn (Assert $page) => $page->where('rows.0.id', $later->id)->where('rows.0.days_until', 80));
});

test('admins cannot open follow-ups', function () {
    $this->actingAs(User::factory()->admin()->create())->get('/follow-ups')->assertForbidden();
});
