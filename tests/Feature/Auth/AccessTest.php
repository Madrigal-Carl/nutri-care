<?php

use App\Models\User;

describe('login rules', function () {
    it('has no public registration route', function () {
        $this->get('/register')->assertNotFound();
        $this->post('/register', ['email' => 'new@nutricare.test'])->assertNotFound();
    });

    it('refuses a deactivated user with a clear message', function () {
        $user = User::factory()->healthWorker()->create(['is_active' => false]);

        $response = $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);

        $response->assertSessionHasErrors(['email' => 'Your account is deactivated. Contact your administrator.']);
        $this->assertGuest();
    });

    it('refuses a user whose email is not verified yet', function () {
        $user = User::factory()->healthWorker()->unverified()->create();

        $response = $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);

        $response->assertSessionHasErrors('unverified');
        $this->assertGuest();
    });

    it('does not reveal account state when the password is wrong', function () {
        $user = User::factory()->healthWorker()->create(['is_active' => false]);

        $response = $this->post(route('login.store'), ['email' => $user->email, 'password' => 'wrong-password']);

        $response->assertSessionHasErrors(['email' => trans('auth.failed')]);
    });

    it('sends an admin to /admin after login', function () {
        $admin = User::factory()->admin()->create();

        $response = $this->post(route('login.store'), ['email' => $admin->email, 'password' => 'password']);

        $response->assertRedirect('/admin');
    });

    it('ignores an intended page the role cannot open', function (string $role, string $intended, string $home) {
        $user = User::factory()->{$role}()->create();

        $response = $this->withSession(['url.intended' => url($intended)])
            ->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);

        $response->assertRedirect($home);
    })->with([
        'admin left on a health worker page' => ['admin', '/guardians', '/admin'],
        'health worker left on an admin page' => ['healthWorker', '/admin/barangays', '/dashboard'],
    ]);

    it('still returns to an intended page the role can open', function () {
        $admin = User::factory()->admin()->create();

        $response = $this->withSession(['url.intended' => url('/admin/municipalities')])
            ->post(route('login.store'), ['email' => $admin->email, 'password' => 'password']);

        $response->assertRedirect(url('/admin/municipalities'));
    });

    it('sends a health worker to /dashboard after login and records the login time', function () {
        $this->freezeSecond();
        $worker = User::factory()->healthWorker()->create();

        $response = $this->post(route('login.store'), ['email' => $worker->email, 'password' => 'password']);

        $response->assertRedirect('/dashboard');
        expect($worker->fresh()->last_login_at->equalTo(now()))->toBeTrue();
    });
});

describe('role areas', function () {
    it('forbids a health worker from the admin area', function () {
        $this->actingAs(User::factory()->healthWorker()->create())
            ->get('/admin')
            ->assertForbidden();
    });

    it('forbids an admin from the health worker dashboard', function () {
        $this->actingAs(User::factory()->admin()->create())
            ->get('/dashboard')
            ->assertForbidden();
    });

    it('logs out a user who was deactivated while signed in', function () {
        $worker = User::factory()->healthWorker()->create();
        $this->actingAs($worker);
        $worker->update(['is_active' => false]);

        $this->get('/dashboard')->assertRedirect(route('login'));

        $this->assertGuest();
    });
});
