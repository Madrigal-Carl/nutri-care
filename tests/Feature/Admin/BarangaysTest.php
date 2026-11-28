<?php

use App\Models\Barangay;
use App\Models\Guardian;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
});

it('adds and renames a barangay', function () {
    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Balaring', 'municipality' => 'Boac, Marinduque'])
        ->assertSessionHasNoErrors();
    $barangay = Barangay::where('name', 'Balaring')->sole();

    $this->actingAs($this->admin)->put("/admin/barangays/{$barangay->id}", ['name' => 'Balaring Norte', 'municipality' => 'Boac, Marinduque'])
        ->assertSessionHasNoErrors();

    expect($barangay->fresh()->name)->toBe('Balaring Norte');
});

it('rejects a duplicate name of an active barangay', function () {
    Barangay::factory()->create(['name' => 'Mercado']);

    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Mercado', 'municipality' => 'Boac, Marinduque'])
        ->assertSessionHasErrors(['name' => 'A barangay named Mercado already exists.']);
});

it('points to Restore when the duplicate name belongs to an archived barangay (RF5)', function () {
    Barangay::factory()->create(['name' => 'Balaring'])->delete();

    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Balaring', 'municipality' => 'Boac, Marinduque'])
        ->assertSessionHasErrors(['name' => 'Balaring is archived. Restore it from the Archived view instead of adding it again.']);
});

it('blocks archiving a barangay in use and explains why', function () {
    $barangay = Barangay::factory()->create(['name' => 'Mercado']);
    Guardian::factory()->count(2)->create(['barangay_id' => $barangay->id]);
    User::factory()->healthWorker($barangay)->create();

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/archive")
        ->assertSessionHasErrors(['archive' => 'Mercado still has 2 active guardians and 1 health worker. Move or archive them first.']);

    expect($barangay->fresh()->trashed())->toBeFalse();
});

it('archives and restores an empty barangay like Balaring', function () {
    $barangay = Barangay::factory()->create(['name' => 'Balaring']);
    // A deactivated health worker does not keep a barangay in use.
    User::factory()->healthWorker($barangay)->create(['is_active' => false]);

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/archive")->assertSessionHasNoErrors();
    expect($barangay->fresh()->trashed())->toBeTrue();

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/restore")->assertSessionHasNoErrors();
    expect($barangay->fresh()->trashed())->toBeFalse();
});

it('lists barangays with usage counts and filters by usage and records', function () {
    $used = Barangay::factory()->create(['name' => 'Mercado']);
    Guardian::factory()->create(['barangay_id' => $used->id]);
    Barangay::factory()->create(['name' => 'Balaring']);
    Barangay::factory()->create(['name' => 'Old Barangay'])->delete();

    $names = fn (string $query) => collect($this->actingAs($this->admin)->get("/admin/barangays?{$query}")
        ->viewData('page')['props']['barangays']['data'])->pluck('name')->all();

    expect($names(''))->toBe(['Balaring', 'Mercado'])
        ->and($names('usage=in_use'))->toBe(['Mercado'])
        ->and($names('usage=unused'))->toBe(['Balaring'])
        ->and($names('records=archived'))->toBe(['Old Barangay']);

    $this->actingAs($this->admin)->get('/admin/barangays')
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/barangays/index')
            ->where('barangays.data.1.guardians', 1)
            ->where('barangays.data.1.health_workers', 0));
});
