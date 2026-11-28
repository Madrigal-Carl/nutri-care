<?php

use App\Models\Barangay;
use App\Models\Child;
use App\Models\Guardian;
use App\Models\User;
use Illuminate\Testing\TestResponse;

beforeEach(function () {
    $this->barangay = Barangay::factory()->create();
    $this->worker = User::factory()->healthWorker($this->barangay)->create();
});

function guardianIn(Barangay $barangay, array $attributes = []): Guardian
{
    return Guardian::factory()->create(['barangay_id' => $barangay->id, ...$attributes]);
}

/** @return list<int> */
function listedGuardianIds(TestResponse $response): array
{
    return collect($response->viewData('page')['props']['guardians']['data'])->pluck('id')->all();
}

it('adds a guardian to the worker\'s barangay', function () {
    $this->actingAs($this->worker)->post('/guardians', [
        'first_name' => 'Rosa', 'last_name' => 'Reyes', 'contact_number' => '09175550142', 'address' => 'Blk 4 Lot 12, Purok 2',
    ])->assertSessionHasNoErrors();

    expect(Guardian::sole()->barangay_id)->toBe($this->barangay->id);
});

it('rejects a contact number that is not 09 + 9 digits', function () {
    $this->actingAs($this->worker)
        ->post('/guardians', ['first_name' => 'R', 'last_name' => 'R', 'contact_number' => '9175550142', 'address' => 'Purok 1'])
        ->assertSessionHasErrors('contact_number');
});

it('updates a guardian', function () {
    $guardian = guardianIn($this->barangay);

    $this->actingAs($this->worker)->put("/guardians/{$guardian->id}", [
        'first_name' => 'Rosa', 'last_name' => 'Reyes', 'contact_number' => null, 'address' => 'Purok 3',
    ])->assertSessionHasNoErrors();

    expect($guardian->fresh())->address->toBe('Purok 3')->contact_number->toBeNull();
});

it('filters by purok, children, records and search', function () {
    $withChild = guardianIn($this->barangay, ['first_name' => 'Rosa', 'address' => 'Purok 2']);
    Child::factory()->create(['guardian_id' => $withChild->id, 'registered_by' => $this->worker->id]);
    $without = guardianIn($this->barangay, ['first_name' => 'Joy', 'address' => 'Purok 5']);
    $archived = guardianIn($this->barangay, ['address' => 'Purok 5']);
    $archived->delete();
    guardianIn(Barangay::factory()->create());
    $this->actingAs($this->worker);

    expect(listedGuardianIds($this->get('/guardians')))->toEqualCanonicalizing([$withChild->id, $without->id])
        ->and(listedGuardianIds($this->get('/guardians?purok=Purok 5')))->toBe([$without->id])
        ->and(listedGuardianIds($this->get('/guardians?children=has')))->toBe([$withChild->id])
        ->and(listedGuardianIds($this->get('/guardians?children=none')))->toBe([$without->id])
        ->and(listedGuardianIds($this->get('/guardians?records=archived')))->toBe([$archived->id])
        ->and(listedGuardianIds($this->get('/guardians?q=joy')))->toBe([$without->id])
        ->and(listedGuardianIds($this->get('/guardians?q=%25')))->toBe([]);
});

it('blocks archiving a guardian with active children and leaves the row unchanged', function () {
    $guardian = guardianIn($this->barangay);
    Child::factory()->create(['guardian_id' => $guardian->id, 'registered_by' => $this->worker->id]);

    $this->actingAs($this->worker)->patch("/guardians/{$guardian->id}/archive")
        ->assertSessionHasErrors('archive');

    expect($guardian->fresh()->trashed())->toBeFalse();
});

it('archives a guardian without active children and restores them', function () {
    $guardian = guardianIn($this->barangay);
    $this->actingAs($this->worker);

    $this->patch("/guardians/{$guardian->id}/archive")->assertSessionHasNoErrors();
    expect($guardian->fresh()->trashed())->toBeTrue();

    $this->patch("/guardians/{$guardian->id}/restore")->assertSessionHasNoErrors();
    expect($guardian->fresh()->trashed())->toBeFalse();
});

it('gives 403 on another barangay\'s guardian', function () {
    $foreign = guardianIn(Barangay::factory()->create());
    $this->actingAs($this->worker);

    $this->put("/guardians/{$foreign->id}", ['first_name' => 'X', 'last_name' => 'Y', 'address' => 'Purok 1'])->assertForbidden();
    $this->patch("/guardians/{$foreign->id}/archive")->assertForbidden();
    expect($foreign->fresh()->trashed())->toBeFalse();
});
