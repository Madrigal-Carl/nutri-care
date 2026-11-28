<?php

use App\Models\User;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

test('the landing page loads for guests without a sign-up route', function () {
    $this->get(route('home'))
        ->assertOk()
        // "Register the child" is feature copy; what must be absent is a sign-up link.
        ->assertDontSee('href="/register"', false)
        ->assertDontSee('Sign up')
        ->assertInertia(fn (Assert $page) => $page->component('welcome')->where('auth.user', null));

    expect(Route::has('register'))->toBeFalse();
});

test('the sample result is classified by fn_classify_bmi with the WHO cut-offs', function () {
    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('sample.age_months', 80)
            ->where('sample.bmi', 12.78)
            ->where('sample.status_code', 'W')
            ->where('sample.cutoffs.severe_low', 12.21)
            ->where('sample.checkup_interval_days', 30));
});

test('logged-in users get their role so the page can offer Go to dashboard', function () {
    $this->actingAs(User::factory()->healthWorker()->create())->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->where('auth.user.roles', ['health_worker']));
});
