<?php

use App\Models\Barangay;
use App\Models\Guardian;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
});

it('adds and renames a barangay', function () {
    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'San Roque', 'municipality' => 'City of San Pablo, Laguna'])
        ->assertSessionHasNoErrors();
    $barangay = Barangay::where('name', 'San Roque')->sole();

    $this->actingAs($this->admin)->put("/admin/barangays/{$barangay->id}", ['name' => 'San Roque Norte', 'municipality' => 'City of San Pablo, Laguna'])
        ->assertSessionHasNoErrors();

    expect($barangay->fresh()->name)->toBe('San Roque Norte');
});

it('rejects a duplicate name of an active barangay', function () {
    Barangay::factory()->create(['name' => 'Poblacion']);

    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Poblacion', 'municipality' => 'City of San Pablo, Laguna'])
        ->assertSessionHasErrors(['name' => 'A barangay named Poblacion already exists.']);
});

it('points to Restore when the duplicate name belongs to an archived barangay (RF5)', function () {
    Barangay::factory()->create(['name' => 'San Roque'])->delete();

    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'San Roque', 'municipality' => 'City of San Pablo, Laguna'])
        ->assertSessionHasErrors(['name' => 'San Roque is archived. Restore it from the Archived view instead of adding it again.']);
});

it('blocks archiving a barangay in use and explains why', function () {
    $barangay = Barangay::factory()->create(['name' => 'Poblacion']);
    Guardian::factory()->count(2)->create(['barangay_id' => $barangay->id]);
    User::factory()->healthWorker($barangay)->create();

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/archive")
        ->assertSessionHasErrors(['archive' => 'Poblacion still has 2 active guardians and 1 health worker. Move or archive them first.']);

    expect($barangay->fresh()->trashed())->toBeFalse();
});

it('archives and restores an empty barangay like San Roque', function () {
    $barangay = Barangay::factory()->create(['name' => 'San Roque']);
    // A deactivated health worker does not keep a barangay in use.
    User::factory()->healthWorker($barangay)->create(['is_active' => false]);

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/archive")->assertSessionHasNoErrors();
    expect($barangay->fresh()->trashed())->toBeTrue();

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/restore")->assertSessionHasNoErrors();
    expect($barangay->fresh()->trashed())->toBeFalse();
});

it('lists barangays with usage counts and filters by usage and records', function () {
    $used = Barangay::factory()->create(['name' => 'Poblacion']);
    Guardian::factory()->create(['barangay_id' => $used->id]);
    Barangay::factory()->create(['name' => 'San Roque']);
    Barangay::factory()->create(['name' => 'Old Barangay'])->delete();

    $names = fn (string $query) => collect($this->actingAs($this->admin)->get("/admin/barangays?{$query}")
        ->viewData('page')['props']['barangays']['data'])->pluck('name')->all();

    expect($names(''))->toBe(['Poblacion', 'San Roque'])
        ->and($names('usage=in_use'))->toBe(['Poblacion'])
        ->and($names('usage=unused'))->toBe(['San Roque'])
        ->and($names('records=archived'))->toBe(['Old Barangay']);

    $this->actingAs($this->admin)->get('/admin/barangays')
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/barangays/index')
            ->where('barangays.data.0.guardians', 1)
            ->where('barangays.data.0.health_workers', 0));
});
