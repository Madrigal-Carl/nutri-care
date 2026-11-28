<?php

use App\Models\Barangay;
use App\Models\Child;
use App\Models\Guardian;
use App\Models\Measurement;
use App\Models\Purok;
use App\Models\User;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->barangay = Barangay::factory()->create();
    $this->worker = User::factory()->healthWorker($this->barangay)->create();
    $this->purok = Purok::factory()->create(['barangay_id' => $this->barangay->id, 'name' => 'Purok 2']);
    $this->guardian = Guardian::factory()->create([
        'barangay_id' => $this->barangay->id,
        'purok_id' => $this->purok->id,
        'first_name' => 'Rosa',
        'last_name' => 'Reyes',
    ]);
});

/**
 * A boy aged 24 months measured today at 80 cm with the given BMI.
 */
function boyWithBmi(Guardian $guardian, User $worker, float $bmi, array $attributes = []): Child
{
    $child = Child::factory()->create([
        'guardian_id' => $guardian->id,
        'registered_by' => $worker->id,
        'sex' => 'male',
        'birth_date' => now()->subMonths(24)->toDateString(),
        ...$attributes,
    ]);
    Measurement::factory()->create([
        'child_id' => $child->id,
        'recorded_by' => $worker->id,
        'height_cm' => 80,
        'weight_kg' => round($bmi * 0.64, 2),
    ]);

    return $child;
}

/** @return list<string> */
function listedCodes(TestResponse $response): array
{
    return collect($response->viewData('page')['props']['children']['data'])->pluck('child_code')->all();
}

function validChild(array $overrides = []): array
{
    return [
        'first_name' => 'Ana',
        'middle_name' => null,
        'last_name' => 'Reyes',
        'sex' => 'female',
        'birth_date' => now()->subMonths(30)->toDateString(),
        'guardian_mode' => 'existing',
        ...$overrides,
    ];
}

describe('register', function () {
    it('stores a child with an existing guardian and a generated code', function () {
        $this->actingAs($this->worker)
            ->post('/children', validChild(['guardian_id' => $this->guardian->id]))
            ->assertRedirect('/children')
            ->assertSessionHasNoErrors();

        $child = Child::sole();
        expect($child->guardian_id)->toBe($this->guardian->id)
            ->and($child->registered_by)->toBe($this->worker->id)
            ->and($child->child_code)->toMatch('/^NC-\d{4}-\d{4}$/');
    });

    it('stores a child with a new guardian in the worker\'s barangay', function () {
        $this->actingAs($this->worker)->post('/children', validChild([
            'guardian_mode' => 'new',
            'guardian' => ['first_name' => 'Joy', 'last_name' => 'Cruz', 'contact_number' => '09171234567', 'purok_id' => $this->purok->id],
        ]))->assertSessionHasNoErrors();

        $guardian = Guardian::where('first_name', 'Joy')->sole();
        expect($guardian->barangay_id)->toBe($this->barangay->id)
            ->and(Child::sole()->guardian_id)->toBe($guardian->id);
    });

    it('creates no guardian when the child insert fails (one transaction)', function () {
        Child::creating(fn () => throw new RuntimeException('forced failure'));

        $this->actingAs($this->worker)->post('/children', validChild([
            'guardian_mode' => 'new',
            'guardian' => ['first_name' => 'Joy', 'last_name' => 'Cruz', 'contact_number' => null, 'purok_id' => $this->purok->id],
        ]));

        expect(Guardian::where('first_name', 'Joy')->exists())->toBeFalse();
    });

    it('goes to Record measurement after "Save and measure"', function () {
        $response = $this->actingAs($this->worker)
            ->post('/children', validChild(['guardian_id' => $this->guardian->id, 'and_measure' => true]));

        $response->assertRedirect('/measurements/create?child='.Child::sole()->id);
    });

    it('rejects invalid input with field errors', function (array $input, string $field) {
        $this->actingAs($this->worker)
            ->post('/children', validChild(['guardian_id' => $this->guardian->id, ...$input]))
            ->assertSessionHasErrors($field);

        expect(Child::count())->toBe(0);
    })->with([
        'future birth date' => [['birth_date' => now()->addDay()->toDateString()], 'birth_date'],
        'older than 144 months' => [['birth_date' => now()->subMonths(145)->toDateString()], 'birth_date'],
        'bad guardian contact' => [['guardian_mode' => 'new', 'guardian' => ['first_name' => 'J', 'last_name' => 'C', 'contact_number' => '0817123456', 'purok_id' => 1]], 'guardian.contact_number'],
        'new guardian without a purok' => [['guardian_mode' => 'new', 'guardian' => ['first_name' => 'J', 'last_name' => 'C']], 'guardian.purok_id'],
        'unknown sex' => [['sex' => 'other'], 'sex'],
    ]);

    it('rejects a guardian from another barangay', function () {
        $foreign = Guardian::factory()->create();

        $this->actingAs($this->worker)
            ->post('/children', validChild(['guardian_id' => $foreign->id]))
            ->assertSessionHasErrors('guardian_id');
    });
});

describe('list', function () {
    it('filters by status, sex, purok, records and search', function () {
        $wasted = boyWithBmi($this->guardian, $this->worker, 12.0, ['first_name' => 'Miguel', 'last_name' => 'Santos']);
        $normal = boyWithBmi($this->guardian, $this->worker, 16.0, ['first_name' => 'Paolo']);
        $purok5 = Purok::factory()->create(['barangay_id' => $this->barangay->id, 'name' => 'Purok 5']);
        $otherPurok = Guardian::factory()->create(['barangay_id' => $this->barangay->id, 'purok_id' => $purok5->id]);
        $girl = Child::factory()->create(['guardian_id' => $otherPurok->id, 'registered_by' => $this->worker->id, 'sex' => 'female']);
        $archived = Child::factory()->create(['guardian_id' => $this->guardian->id, 'registered_by' => $this->worker->id]);
        $archived->delete();
        $this->actingAs($this->worker);

        expect(listedCodes($this->get('/children?status=SW')))->toBe([$wasted->child_code])
            ->and(listedCodes($this->get('/children?sex=female')))->toBe([$girl->child_code])
            ->and(listedCodes($this->get("/children?purok={$purok5->id}")))->toBe([$girl->child_code])
            ->and(listedCodes($this->get('/children?records=archived')))->toBe([$archived->child_code])
            ->and(listedCodes($this->get('/children?q=santos')))->toBe([$wasted->child_code])
            ->and(listedCodes($this->get('/children?q=rosa')))->toEqualCanonicalizing([$wasted->child_code, $normal->child_code])
            ->and(listedCodes($this->get('/children')))->toHaveCount(3);
    });

    it('treats % and _ in the search as plain characters', function () {
        boyWithBmi($this->guardian, $this->worker, 16.0);

        $this->actingAs($this->worker);

        expect(listedCodes($this->get('/children?q=%25')))->toBe([])
            ->and(listedCodes($this->get('/children?q=_')))->toBe([]);
    });

    it('lists only the worker\'s own barangay', function () {
        $mine = boyWithBmi($this->guardian, $this->worker, 16.0);
        Child::factory()->create();

        expect(listedCodes($this->actingAs($this->worker)->get('/children')))->toBe([$mine->child_code]);
    });

    it('paginates 10 per page', function () {
        Child::factory()->count(12)->create(['guardian_id' => $this->guardian->id, 'registered_by' => $this->worker->id]);

        $this->actingAs($this->worker)->get('/children?page=2')
            ->assertInertia(fn (Assert $page) => $page
                ->component('children/index')
                ->has('children.data', 2)
                ->where('children.total', 12));
    });
});

describe('edit, archive and restore', function () {
    it('updates name, sex, birth date and guardian', function () {
        $child = Child::factory()->create(['guardian_id' => $this->guardian->id, 'registered_by' => $this->worker->id]);
        $other = Guardian::factory()->create(['barangay_id' => $this->barangay->id]);

        $this->actingAs($this->worker)->put("/children/{$child->id}", [
            'first_name' => 'Ana', 'middle_name' => 'Cruz', 'last_name' => 'Reyes', 'sex' => 'female',
            'birth_date' => '2023-05-14', 'guardian_id' => $other->id,
        ])->assertSessionHasNoErrors();

        expect($child->fresh())
            ->first_name->toBe('Ana')
            ->guardian_id->toBe($other->id)
            ->birth_date->toDateString()->toBe('2023-05-14');
    });

    it('archives and restores a child', function () {
        $child = Child::factory()->create(['guardian_id' => $this->guardian->id, 'registered_by' => $this->worker->id]);
        $this->actingAs($this->worker);

        $this->patch("/children/{$child->id}/archive")->assertSessionHasNoErrors();
        expect($child->fresh()->trashed())->toBeTrue();

        $this->patch("/children/{$child->id}/restore")->assertSessionHasNoErrors();
        expect($child->fresh()->trashed())->toBeFalse();
    });

    it('refuses to restore a child whose guardian is archived', function () {
        $child = Child::factory()->create(['guardian_id' => $this->guardian->id, 'registered_by' => $this->worker->id]);
        $child->delete();
        $this->guardian->delete();

        $this->actingAs($this->worker)->patch("/children/{$child->id}/restore")
            ->assertSessionHasErrors('restore');

        expect($child->fresh()->trashed())->toBeTrue();
    });

    it('has no DELETE routes for children or guardians', function () {
        $deletes = collect(Route::getRoutes())
            ->filter(fn ($route) => in_array('DELETE', $route->methods()) && preg_match('#^(children|guardians)#', $route->uri()));

        expect($deletes)->toBeEmpty();
    });
});

describe('profile', function () {
    it('shows the latest status, the history with archived measurements greyed, and the WHO bands', function () {
        $child = boyWithBmi($this->guardian, $this->worker, 12.0);
        $older = Measurement::factory()->create([
            'child_id' => $child->id, 'recorded_by' => $this->worker->id,
            'measured_on' => now()->subDays(40)->toDateString(), 'height_cm' => 80, 'weight_kg' => 10.24,
        ]);
        $older->delete();

        $this->actingAs($this->worker)->get("/children/{$child->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->component('children/show')
                ->where('child.child_code', $child->child_code)
                ->where('latest.status_code', 'SW')
                ->where('latest.needs_assistance', true)
                ->has('history', 2)
                ->where('history.0.status_code', 'SW')
                ->where('history.0.archived_at', null)
                ->where('history.1.status_code', null)
                ->whereNot('history.1.archived_at', null)
                ->where('bands', fn ($bands) => collect($bands)->contains('age_months', 24))
                ->has('guardian', fn (Assert $g) => $g->where('name', 'Rosa Reyes')->etc()));
    });
});

describe('another barangay', function () {
    it('gets 403 on view, update, archive and restore', function () {
        $foreign = Child::factory()->create();
        $this->actingAs($this->worker);

        $this->get("/children/{$foreign->id}")->assertForbidden();
        $this->put("/children/{$foreign->id}", validChild(['guardian_id' => $this->guardian->id]))->assertForbidden();
        $this->patch("/children/{$foreign->id}/archive")->assertForbidden();
        $this->patch("/children/{$foreign->id}/restore")->assertForbidden();
        expect($foreign->fresh()->trashed())->toBeFalse();
    });

    it('keeps admins out of the children pages', function () {
        $this->actingAs(User::factory()->admin()->create())->get('/children')->assertForbidden();
    });
});
