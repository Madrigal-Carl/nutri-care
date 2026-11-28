<?php

use App\Models\Barangay;
use App\Models\User;
use App\Notifications\HealthWorkerInvite;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->barangay = Barangay::factory()->create(['name' => 'San Isidro']);
});

it('creates a health worker, sends exactly one invite, and the account cannot log in yet', function () {
    Notification::fake();

    $this->actingAs($this->admin)->post('/admin/users', [
        'name' => 'Liza Navarro',
        'email' => 'l.navarro@example.test',
        'barangay_id' => $this->barangay->id,
    ])->assertRedirect()->assertSessionHasNoErrors();

    $worker = User::where('email', 'l.navarro@example.test')->sole();
    expect($worker->hasRole('health_worker'))->toBeTrue()
        ->and($worker->barangay_id)->toBe($this->barangay->id)
        ->and($worker->email_verified_at)->toBeNull();
    Notification::assertSentToTimes($worker, HealthWorkerInvite::class, 1);

    auth()->logout();
    $this->post('/login', ['email' => 'l.navarro@example.test', 'password' => 'password']);
    $this->assertGuest();
});

it('validates name, unique email and an active barangay', function () {
    User::factory()->healthWorker($this->barangay)->create(['email' => 'taken@example.test']);
    $archived = Barangay::factory()->create();
    $archived->delete();

    $this->actingAs($this->admin)->post('/admin/users', ['name' => '', 'email' => 'taken@example.test', 'barangay_id' => $archived->id])
        ->assertSessionHasErrors(['name', 'email', 'barangay_id']);
});

it('lists health workers only, never admins', function () {
    User::factory()->healthWorker($this->barangay)->create(['email' => 'worker@example.test']);

    $this->actingAs($this->admin)->get('/admin/users')
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/users/index')
            ->where('users.data', fn ($rows) => collect($rows)->pluck('email')->all() === ['worker@example.test']));
});

it('filters by barangay, email verification, records and search', function () {
    $other = Barangay::factory()->create();
    User::factory()->healthWorker($this->barangay)->create(['name' => 'Maria Dela Cruz', 'email' => 'maria@example.test']);
    User::factory()->healthWorker($this->barangay)->unverified()->create(['email' => 'pending@example.test']);
    User::factory()->healthWorker($other)->create(['email' => 'other@example.test']);
    User::factory()->healthWorker($this->barangay)->create(['email' => 'off@example.test', 'is_active' => false]);

    $emails = fn (string $query) => collect($this->actingAs($this->admin)->get("/admin/users?{$query}")
        ->viewData('page')['props']['users']['data'])->pluck('email')->sort()->values()->all();

    expect($emails("barangay={$other->id}"))->toBe(['other@example.test'])
        ->and($emails('email=pending'))->toBe(['pending@example.test'])
        ->and($emails('email=verified'))->toBe(['maria@example.test', 'other@example.test'])
        ->and($emails('records=deactivated'))->toBe(['off@example.test'])
        ->and($emails('q=dela'))->toBe(['maria@example.test']);
});

it('updates name, email and barangay', function () {
    $worker = User::factory()->healthWorker($this->barangay)->create();
    $other = Barangay::factory()->create();

    $this->actingAs($this->admin)->put("/admin/users/{$worker->id}", [
        'name' => 'New Name', 'email' => $worker->email, 'barangay_id' => $other->id,
    ])->assertSessionHasNoErrors();

    expect($worker->fresh())->name->toBe('New Name')->barangay_id->toBe($other->id);
});

it('resends the invite to pending users and rate-limits the 4th within 10 minutes', function () {
    Notification::fake();
    $pending = User::factory()->healthWorker($this->barangay)->unverified()->create();
    RateLimiter::clear("invite:{$pending->id}");

    foreach (range(1, 3) as $attempt) {
        $this->actingAs($this->admin)->post("/admin/users/{$pending->id}/invite")->assertSessionHasNoErrors();
    }
    $this->actingAs($this->admin)->post("/admin/users/{$pending->id}/invite")->assertSessionHasErrors('invite');

    Notification::assertSentToTimes($pending, HealthWorkerInvite::class, 3);
});

it('refuses to resend an invite to a verified user', function () {
    Notification::fake();
    $verified = User::factory()->healthWorker($this->barangay)->create();

    $this->actingAs($this->admin)->post("/admin/users/{$verified->id}/invite")->assertSessionHasErrors('invite');

    Notification::assertNothingSent();
});

it('deactivates and reactivates a health worker', function () {
    $worker = User::factory()->healthWorker($this->barangay)->create();

    $this->actingAs($this->admin)->patch("/admin/users/{$worker->id}/deactivate");
    expect($worker->fresh()->is_active)->toBeFalse();

    $this->actingAs($this->admin)->patch("/admin/users/{$worker->id}/reactivate");
    expect($worker->fresh()->is_active)->toBeTrue();
});

it('never manages admin accounts through these routes', function () {
    $otherAdmin = User::factory()->admin()->create();

    $this->actingAs($this->admin)->patch("/admin/users/{$otherAdmin->id}/deactivate")->assertNotFound();
    expect($otherAdmin->fresh()->is_active)->toBeTrue();
});
