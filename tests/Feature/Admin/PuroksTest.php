<?php

use App\Models\Barangay;
use App\Models\Guardian;
use App\Models\Purok;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->barangay = Barangay::factory()->create(['name' => 'Murallon']);
});

it('adds a purok to a barangay and renames it without moving it', function () {
    $this->actingAs($this->admin)->post('/admin/puroks', ['barangay_id' => $this->barangay->id, 'name' => 'Purok 1'])
        ->assertSessionHasNoErrors();
    $purok = Purok::sole();
    $other = Barangay::factory()->create();

    $this->actingAs($this->admin)->put("/admin/puroks/{$purok->id}", ['barangay_id' => $other->id, 'name' => 'Purok Uno'])
        ->assertSessionHasNoErrors();

    expect($purok->fresh())->name->toBe('Purok Uno')->barangay_id->toBe($this->barangay->id);
});

it('rejects a duplicate name within the barangay but allows it in another', function () {
    Purok::factory()->create(['barangay_id' => $this->barangay->id, 'name' => 'Purok 1']);
    Purok::factory()->create(['barangay_id' => $this->barangay->id, 'name' => 'Purok 2'])->delete();

    $this->actingAs($this->admin)->post('/admin/puroks', ['barangay_id' => $this->barangay->id, 'name' => 'Purok 1'])
        ->assertSessionHasErrors(['name' => 'Purok 1 already exists in this barangay.']);
    $this->actingAs($this->admin)->post('/admin/puroks', ['barangay_id' => $this->barangay->id, 'name' => 'Purok 2'])
        ->assertSessionHasErrors(['name' => 'Purok 2 is archived. Restore it from the Archived view instead of adding it again.']);
    $this->actingAs($this->admin)->post('/admin/puroks', ['barangay_id' => Barangay::factory()->create()->id, 'name' => 'Purok 1'])
        ->assertSessionHasNoErrors();
});

it('requires an active barangay when adding', function () {
    $archived = Barangay::factory()->create();
    $archived->delete();

    $this->actingAs($this->admin)->post('/admin/puroks', ['name' => 'Purok 1'])
        ->assertSessionHasErrors(['barangay_id' => 'Select the barangay.']);
    $this->actingAs($this->admin)->post('/admin/puroks', ['barangay_id' => $archived->id, 'name' => 'Purok 1'])
        ->assertSessionHasErrors(['barangay_id' => 'Choose an active barangay.']);
});

it('blocks archiving a purok where active guardians live', function () {
    $purok = Purok::factory()->create(['barangay_id' => $this->barangay->id, 'name' => 'Purok 2']);
    Guardian::factory()->create(['purok_id' => $purok->id]);

    $this->actingAs($this->admin)->patch("/admin/puroks/{$purok->id}/archive")
        ->assertSessionHasErrors(['archive' => 'Purok 2, Murallon still has 1 active guardian. Move or archive them first.']);

    expect($purok->fresh()->trashed())->toBeFalse();
});

it('archives and restores an unused purok, but not under an archived barangay', function () {
    $purok = Purok::factory()->create(['barangay_id' => $this->barangay->id]);

    $this->actingAs($this->admin)->patch("/admin/puroks/{$purok->id}/archive")->assertSessionHasNoErrors();
    expect($purok->fresh()->trashed())->toBeTrue();

    $this->barangay->delete();
    $this->actingAs($this->admin)->patch("/admin/puroks/{$purok->id}/restore")
        ->assertSessionHasErrors(['restore' => 'Restore Murallon first, then the purok.']);

    $this->barangay->restore();
    $this->actingAs($this->admin)->patch("/admin/puroks/{$purok->id}/restore")->assertSessionHasNoErrors();
    expect($purok->fresh()->trashed())->toBeFalse();
});

it('lists puroks filtered by municipality, barangay and search', function () {
    $purok = Purok::factory()->create(['barangay_id' => $this->barangay->id, 'name' => 'Purok 3']);
    $elsewhere = Purok::factory()->create(['name' => 'Centro']);

    $names = fn (string $query) => collect($this->actingAs($this->admin)->get("/admin/puroks?{$query}")
        ->viewData('page')['props']['puroks']['data'])->pluck('name')->all();

    expect($names(''))->toEqualCanonicalizing(['Purok 3', 'Centro'])
        ->and($names("municipality={$this->barangay->municipality_id}"))->toBe(['Purok 3'])
        ->and($names("barangay={$elsewhere->barangay_id}"))->toBe(['Centro'])
        ->and($names('q=murallon'))->toBe(['Purok 3'])
        ->and($names('q=centro'))->toBe(['Centro']);

    $this->actingAs($this->admin)->get("/admin/puroks?barangay={$this->barangay->id}")
        ->assertInertia(fn ($page) => $page
            ->component('admin/puroks/index')
            ->where('puroks.data.0.barangay', 'Murallon')
            ->where('puroks.data.0.id', $purok->id));
});
