<?php

use App\Models\NutritionalStatus;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->normal = NutritionalStatus::where('code', 'N')->sole();
});

it('lists the five statuses in order', function () {
    $this->actingAs($this->admin)->get('/admin/statuses')
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/statuses/index')
            ->where('statuses', fn ($rows) => collect($rows)->pluck('code')->all() === ['SW', 'W', 'N', 'OW', 'OB']));
});

it('edits the label, priority flag and interval', function () {
    $this->actingAs($this->admin)->put("/admin/statuses/{$this->normal->id}", [
        'label' => 'Normal weight', 'needs_assistance' => true, 'checkup_interval_days' => 120,
    ])->assertSessionHasNoErrors();

    expect($this->normal->fresh())
        ->label->toBe('Normal weight')
        ->needs_assistance->toBeTrue()
        ->checkup_interval_days->toBe(120);
});

it('keeps the interval between 7 and 365 days', function (int $days) {
    $this->actingAs($this->admin)->put("/admin/statuses/{$this->normal->id}", [
        'label' => 'Normal', 'needs_assistance' => false, 'checkup_interval_days' => $days,
    ])->assertSessionHasErrors(['checkup_interval_days' => 'Enter a number of days between 7 and 365.']);
})->with([6, 366]);

it('never changes the code', function () {
    $this->actingAs($this->admin)->put("/admin/statuses/{$this->normal->id}", [
        'code' => 'XX', 'label' => 'Normal', 'needs_assistance' => false, 'checkup_interval_days' => 90,
    ])->assertSessionHasErrors('code');

    expect($this->normal->fresh()->code)->toBe('N');
});
