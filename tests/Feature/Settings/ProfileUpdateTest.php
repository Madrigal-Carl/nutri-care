<?php

use App\Models\User;

/*
 * NutriCare changes two starter-kit behaviours (business rule 3 and the invite flow):
 * the account email is managed by the administrator, so it can't be changed here
 * (a changed email would be unverified, and unverified users can't log in);
 * and users are deactivated, never deleted, so self-service deletion is gone.
 */

test('profile page is displayed', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->get(route('profile.edit'));

    $response->assertOk();
});

test('profile name can be updated', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    expect($user->refresh()->name)->toBe('Test User');
});

test('email cannot be changed from the profile, so the account stays verified', function () {
    $user = User::factory()->create(['email' => 'maria@nutricare.test']);

    $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'someone-else@example.com',
        ])
        ->assertSessionHasNoErrors();

    $user->refresh();
    expect($user->email)->toBe('maria@nutricare.test')
        ->and($user->email_verified_at)->not->toBeNull();
});

test('users cannot delete their own account', function () {
    $user = User::factory()->create();

    $this
        ->actingAs($user)
        ->delete('/settings/profile', ['password' => 'password'])
        ->assertMethodNotAllowed();

    expect($user->fresh())->not->toBeNull();
});
