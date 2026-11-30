<?php

use App\Models\Barangay;
use App\Models\Municipality;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
});

it('adds and renames a municipality', function () {
    $this->actingAs($this->admin)->post('/admin/municipalities', ['name' => ' Gasan '])->assertSessionHasNoErrors();
    $municipality = Municipality::sole();
    expect($municipality->name)->toBe('Gasan');

    $this->actingAs($this->admin)->put("/admin/municipalities/{$municipality->id}", ['name' => 'Gasan Town'])->assertSessionHasNoErrors();

    expect($municipality->fresh()->name)->toBe('Gasan Town');
});

it('rejects a duplicate name and points to Restore for an archived one', function () {
    Municipality::factory()->create(['name' => 'Boac']);
    Municipality::factory()->create(['name' => 'Mogpog'])->delete();

    $this->actingAs($this->admin)->post('/admin/municipalities', ['name' => 'Boac'])
        ->assertSessionHasErrors(['name' => 'A municipality named Boac already exists.']);
    $this->actingAs($this->admin)->post('/admin/municipalities', ['name' => 'Mogpog'])
        ->assertSessionHasErrors(['name' => 'Mogpog is archived. Restore it from the Archived view instead of adding it again.']);
});

it('blocks archiving a municipality with active barangays', function () {
    $municipality = Municipality::factory()->create(['name' => 'Boac']);
    Barangay::factory()->count(2)->create(['municipality_id' => $municipality->id]);

    $this->actingAs($this->admin)->patch("/admin/municipalities/{$municipality->id}/archive")
        ->assertSessionHasErrors(['archive' => 'Boac still has 2 active barangays. Archive them first.']);

    expect($municipality->fresh()->trashed())->toBeFalse();
});

it('archives and restores a municipality without active barangays', function () {
    $municipality = Municipality::factory()->create();
    Barangay::factory()->create(['municipality_id' => $municipality->id])->delete();

    $this->actingAs($this->admin)->patch("/admin/municipalities/{$municipality->id}/archive")->assertSessionHasNoErrors();
    expect($municipality->fresh()->trashed())->toBeTrue();

    $this->actingAs($this->admin)->patch("/admin/municipalities/{$municipality->id}/restore")->assertSessionHasNoErrors();
    expect($municipality->fresh()->trashed())->toBeFalse();
});

it('lists municipalities with barangay counts and keeps health workers out', function () {
    $municipality = Municipality::factory()->create(['name' => 'Torrijos']);
    Barangay::factory()->count(3)->create(['municipality_id' => $municipality->id]);

    $this->actingAs($this->admin)->get('/admin/municipalities')
        ->assertInertia(fn ($page) => $page
            ->component('admin/municipalities/index')
            ->where('municipalities.data.0.name', 'Torrijos')
            ->where('municipalities.data.0.barangays', 3));

    $worker = User::factory()->healthWorker(Barangay::first())->create();
    $this->actingAs($worker)->get('/admin/municipalities')->assertForbidden();
    $this->actingAs($worker)->post('/admin/municipalities', ['name' => 'X'])->assertForbidden();
});
