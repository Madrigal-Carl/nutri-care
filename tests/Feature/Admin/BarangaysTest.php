<?php

use App\Models\Barangay;
use App\Models\Guardian;
use App\Models\Municipality;
use App\Models\Purok;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->boac = Municipality::factory()->create(['name' => 'Boac']);
});

it('adds and renames a barangay', function () {
    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Balaring', 'municipality_id' => $this->boac->id])
        ->assertSessionHasNoErrors();
    $barangay = Barangay::where('name', 'Balaring')->sole();
    expect($barangay->municipality_id)->toBe($this->boac->id);

    $this->actingAs($this->admin)->put("/admin/barangays/{$barangay->id}", ['name' => 'Balaring Norte', 'municipality_id' => $this->boac->id])
        ->assertSessionHasNoErrors();

    expect($barangay->fresh()->name)->toBe('Balaring Norte');
});

it('rejects a duplicate name within the municipality but allows it in another', function () {
    Barangay::factory()->create(['name' => 'Malbog', 'municipality_id' => $this->boac->id]);
    $buenavista = Municipality::factory()->create(['name' => 'Buenavista']);

    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Malbog', 'municipality_id' => $this->boac->id])
        ->assertSessionHasErrors(['name' => 'Malbog already exists in this municipality.']);

    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Malbog', 'municipality_id' => $buenavista->id])
        ->assertSessionHasNoErrors();
});

it('points to Restore when the duplicate name belongs to an archived barangay (RF5)', function () {
    Barangay::factory()->create(['name' => 'Balaring', 'municipality_id' => $this->boac->id])->delete();

    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Balaring', 'municipality_id' => $this->boac->id])
        ->assertSessionHasErrors(['name' => 'Balaring is archived. Restore it from the Archived view instead of adding it again.']);
});

it('requires an active municipality', function () {
    $archived = Municipality::factory()->create();
    $archived->delete();

    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Tabi'])
        ->assertSessionHasErrors(['municipality_id' => 'Select the municipality.']);
    $this->actingAs($this->admin)->post('/admin/barangays', ['name' => 'Tabi', 'municipality_id' => $archived->id])
        ->assertSessionHasErrors(['municipality_id' => 'Choose an active municipality.']);
});

it('blocks archiving a barangay in use and explains why', function () {
    $barangay = Barangay::factory()->create(['name' => 'Mercado']);
    Guardian::factory()->count(2)->create(['barangay_id' => $barangay->id]);
    User::factory()->healthWorker($barangay)->create();

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/archive")
        ->assertSessionHasErrors(['archive' => 'Mercado still has 2 active guardians and 1 health worker. Move or archive them first.']);

    expect($barangay->fresh()->trashed())->toBeFalse();
});

it('blocks archiving a barangay where guardians of another barangay live', function () {
    $barangay = Barangay::factory()->create(['name' => 'Tabi']);
    Guardian::factory()->create(['purok_id' => Purok::factory()->create(['barangay_id' => $barangay->id])->id]);

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/archive")
        ->assertSessionHasErrors(['archive' => 'Tabi still has 1 guardian living in its puroks. Move or archive them first.']);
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

it('refuses to restore a barangay whose municipality is archived', function () {
    $barangay = Barangay::factory()->create(['municipality_id' => $this->boac->id]);
    $barangay->delete();
    $this->boac->delete();

    $this->actingAs($this->admin)->patch("/admin/barangays/{$barangay->id}/restore")
        ->assertSessionHasErrors(['restore' => 'Restore Boac first, then the barangay.']);

    expect($barangay->fresh()->trashed())->toBeTrue();
});

it('lists barangays with usage counts and filters by municipality, usage and records', function () {
    $used = Barangay::factory()->create(['name' => 'Mercado', 'municipality_id' => $this->boac->id]);
    Guardian::factory()->create(['barangay_id' => $used->id]);
    Barangay::factory()->create(['name' => 'Balaring', 'municipality_id' => $this->boac->id]);
    Barangay::factory()->create(['name' => 'Bagacay']);
    Barangay::factory()->create(['name' => 'Old Barangay'])->delete();

    $names = fn (string $query) => collect($this->actingAs($this->admin)->get("/admin/barangays?{$query}")
        ->viewData('page')['props']['barangays']['data'])->pluck('name')->all();

    expect($names(''))->toBe(['Bagacay', 'Balaring', 'Mercado'])
        ->and($names("municipality={$this->boac->id}"))->toBe(['Balaring', 'Mercado'])
        ->and($names('usage=in_use'))->toBe(['Mercado'])
        ->and($names('usage=unused'))->toBe(['Bagacay', 'Balaring'])
        ->and($names('records=archived'))->toBe(['Old Barangay']);

    $this->actingAs($this->admin)->get("/admin/barangays?municipality={$this->boac->id}")
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/barangays/index')
            ->where('barangays.data.1.municipality', 'Boac')
            ->where('barangays.data.1.guardians', 1)
            ->where('barangays.data.1.puroks', 1)
            ->where('barangays.data.1.health_workers', 0));
});
