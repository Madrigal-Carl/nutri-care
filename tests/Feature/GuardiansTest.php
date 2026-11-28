<?php

use App\Models\Barangay;
use App\Models\Child;
use App\Models\Guardian;
use App\Models\Purok;
use App\Models\User;
use Illuminate\Testing\TestResponse;

beforeEach(function () {
    $this->barangay = Barangay::factory()->create();
    $this->worker = User::factory()->healthWorker($this->barangay)->create();
    $this->purok = Purok::factory()->create(['barangay_id' => $this->barangay->id, 'name' => 'Purok 2']);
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
        'first_name' => 'Rosa', 'last_name' => 'Reyes', 'contact_number' => '09175550142',
        'purok_id' => $this->purok->id, 'address_line' => 'Blk 4 Lot 12',
    ])->assertSessionHasNoErrors();

    expect(Guardian::sole())->barangay_id->toBe($this->barangay->id)->purok_id->toBe($this->purok->id);
});

it('keeps the record in the worker\'s barangay when the guardian lives in another barangay\'s purok', function () {
    $elsewhere = Purok::factory()->create(['name' => 'Purok 1']);

    $this->actingAs($this->worker)->post('/guardians', [
        'first_name' => 'Rosa', 'last_name' => 'Reyes', 'purok_id' => $elsewhere->id,
    ])->assertSessionHasNoErrors();

    expect(Guardian::sole()->barangay_id)->toBe($this->barangay->id);
    $this->get('/guardians')->assertInertia(fn ($page) => $page
        ->where('guardians.data.0.purok', "Purok 1, {$elsewhere->barangay->name}")
        ->where('guardians.data.0.address', "Purok 1, Brgy. {$elsewhere->barangay->name}, {$elsewhere->barangay->municipality->name}"));
});

it('rejects a missing, archived or archived-barangay purok', function (Closure $purok) {
    $this->actingAs($this->worker)
        ->post('/guardians', ['first_name' => 'R', 'last_name' => 'R', 'purok_id' => $purok()])
        ->assertSessionHasErrors('purok_id');

    expect(Guardian::count())->toBe(0);
})->with([
    'missing' => fn () => null,
    'unknown' => fn () => 999999,
    'archived purok' => fn () => tap(Purok::factory()->create())->delete()->id,
    'purok of an archived barangay' => function () {
        $purok = Purok::factory()->create();
        $purok->barangay->delete();

        return $purok->id;
    },
]);

it('rejects a contact number that is not 09 + 9 digits', function () {
    $this->actingAs($this->worker)
        ->post('/guardians', ['first_name' => 'R', 'last_name' => 'R', 'contact_number' => '9175550142', 'purok_id' => $this->purok->id])
        ->assertSessionHasErrors('contact_number');
});

it('updates a guardian', function () {
    $guardian = guardianIn($this->barangay);

    $this->actingAs($this->worker)->put("/guardians/{$guardian->id}", [
        'first_name' => 'Rosa', 'last_name' => 'Reyes', 'contact_number' => null, 'purok_id' => $this->purok->id, 'address_line' => null,
    ])->assertSessionHasNoErrors();

    expect($guardian->fresh())->purok_id->toBe($this->purok->id)->contact_number->toBeNull()->address_line->toBeNull();
});

it('filters by purok, children, records and search', function () {
    $purok5 = Purok::factory()->create(['barangay_id' => $this->barangay->id, 'name' => 'Purok 5']);
    $withChild = guardianIn($this->barangay, ['first_name' => 'Rosa', 'purok_id' => $this->purok->id]);
    Child::factory()->create(['guardian_id' => $withChild->id, 'registered_by' => $this->worker->id]);
    $without = guardianIn($this->barangay, ['first_name' => 'Joy', 'purok_id' => $purok5->id]);
    $archived = guardianIn($this->barangay, ['purok_id' => $purok5->id]);
    $archived->delete();
    guardianIn(Barangay::factory()->create());
    $this->actingAs($this->worker);

    expect(listedGuardianIds($this->get('/guardians')))->toEqualCanonicalizing([$withChild->id, $without->id])
        ->and(listedGuardianIds($this->get("/guardians?purok={$purok5->id}")))->toBe([$without->id])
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

    $this->put("/guardians/{$foreign->id}", ['first_name' => 'X', 'last_name' => 'Y', 'purok_id' => $this->purok->id])->assertForbidden();
    $this->patch("/guardians/{$foreign->id}/archive")->assertForbidden();
    expect($foreign->fresh()->trashed())->toBeFalse();
});
