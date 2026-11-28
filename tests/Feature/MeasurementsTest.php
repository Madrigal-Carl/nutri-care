<?php

use App\Models\Barangay;
use App\Models\Child;
use App\Models\ChildLatestStatus;
use App\Models\Guardian;
use App\Models\Measurement;
use App\Models\MeasurementAssessment;
use App\Models\User;
use Illuminate\Support\Arr;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->barangay = Barangay::factory()->create();
    $this->worker = User::factory()->healthWorker($this->barangay)->create();
    $guardian = Guardian::factory()->create(['barangay_id' => $this->barangay->id]);
    // A boy aged 24 months today.
    $this->child = Child::factory()->create([
        'guardian_id' => $guardian->id,
        'registered_by' => $this->worker->id,
        'sex' => 'male',
        'birth_date' => now()->subMonths(24)->toDateString(),
    ]);
});

/**
 * Inputs for the child at 80 cm with the given BMI.
 *
 * @return array{child_id: int, measured_on: string, weight_kg: float, height_cm: int}
 */
function measurementFor(Child $child, float $bmi, ?string $date = null): array
{
    return [
        'child_id' => $child->id,
        'measured_on' => $date ?? now()->toDateString(),
        'weight_kg' => round($bmi * 0.64, 2),
        'height_cm' => 80,
    ];
}

it('opens the record page with the child preselected', function () {
    $this->actingAs($this->worker)->get("/measurements/create?child={$this->child->id}")
        ->assertInertia(fn (Assert $page) => $page
            ->component('measurements/create')
            ->where('selectedChildId', $this->child->id)
            ->has('children', 1));
});

it('previews the same status the view gives for the saved inputs', function (float $bmi) {
    $inputs = measurementFor($this->child, $bmi);

    $preview = $this->actingAs($this->worker)->postJson('/measurements/preview', $inputs)
        ->assertOk()
        ->assertJsonStructure(['age_months', 'bmi', 'status', 'cutoffs', 'next_checkup_on']);

    $saved = Measurement::create([...$inputs, 'recorded_by' => $this->worker->id]);

    expect($preview->json('status.code'))
        ->toBe(MeasurementAssessment::where('measurement_id', $saved->id)->value('status_code'))
        ->and($preview->json('age_months'))->toBe(24);
})->with([11.0, 12.5, 15.0, 18.6, 21.0]);

it('rejects half-typed weight or height with 422, never 500 (RF1)', function (string $field, mixed $value) {
    $this->actingAs($this->worker)
        ->postJson('/measurements/preview', [...measurementFor($this->child, 15.0), $field => $value])
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    ['weight_kg', ''],
    ['weight_kg', '0'],
    ['weight_kg', '17,2'],
    ['weight_kg', 'abc'],
    ['height_cm', ''],
    ['height_cm', '0'],
]);

it('saves the measurement and redirects to the child profile', function () {
    $this->actingAs($this->worker)
        ->post('/measurements', [...measurementFor($this->child, 15.0), 'notes' => 'Without shoes'])
        ->assertRedirect("/children/{$this->child->id}");

    expect(Measurement::where('child_id', $this->child->id)->sole())
        ->recorded_by->toBe($this->worker->id)
        ->notes->toBe('Without shoes');
});

it('accepts a measurement on the birth date (age 0)', function () {
    $this->actingAs($this->worker)
        ->post('/measurements', measurementFor($this->child, 15.0, $this->child->birth_date->toDateString()))
        ->assertSessionHasNoErrors();
});

it('rejects a date before the birth date in the Form Request', function () {
    $this->actingAs($this->worker)
        ->post('/measurements', measurementFor($this->child, 15.0, $this->child->birth_date->subDay()->toDateString()))
        ->assertSessionHasErrors(['measured_on' => 'Measurement date cannot be before the birth date.']);
});

it('rejects a same-day duplicate under measured_on (RF5)', function () {
    Measurement::create([...measurementFor($this->child, 15.0), 'recorded_by' => $this->worker->id]);

    $this->actingAs($this->worker)
        ->post('/measurements', measurementFor($this->child, 16.0))
        ->assertSessionHasErrors(['measured_on' => 'This child already has a measurement on this date. Edit it from the child’s profile instead.']);
});

it('suggests Restore when the same-day duplicate is archived (RF5)', function () {
    Measurement::create([...measurementFor($this->child, 15.0), 'recorded_by' => $this->worker->id])->delete();

    $this->actingAs($this->worker)
        ->post('/measurements', measurementFor($this->child, 16.0))
        ->assertSessionHasErrors(['measured_on' => 'An archived measurement exists on this date. Restore it from the child’s profile instead.']);
});

it('shows the trigger message under measured_on when the Form Request is bypassed', function () {
    // PHP thinks it is two days later than MySQL, so "today" passes the Form Request
    // but is in the future for the trigger's CURDATE().
    $this->travel(2)->days();

    $this->actingAs($this->worker)
        ->post('/measurements', measurementFor($this->child, 15.0))
        ->assertSessionHasErrors(['measured_on' => 'Measurement date cannot be in the future.']);

    expect(Measurement::count())->toBe(0);
});

it('adds the child to the priority list on W and removes it after N', function () {
    $this->actingAs($this->worker)->post('/measurements', measurementFor($this->child, 13.2, now()->subDays(30)->toDateString()));
    expect(ChildLatestStatus::find($this->child->id))->status_code->toBe('W')->needs_assistance->toBeTrue();

    $this->actingAs($this->worker)->post('/measurements', measurementFor($this->child, 15.0));
    expect(ChildLatestStatus::find($this->child->id))->status_code->toBe('N')->needs_assistance->toBeFalse();
});

it('updates a measurement from the profile', function () {
    $measurement = Measurement::create([...measurementFor($this->child, 15.0), 'recorded_by' => $this->worker->id]);

    $this->actingAs($this->worker)
        ->put("/measurements/{$measurement->id}", [...Arr::except(measurementFor($this->child, 13.2), 'child_id'), 'notes' => 'Re-weighed'])
        ->assertSessionHasNoErrors();

    expect(ChildLatestStatus::find($this->child->id)->status_code)->toBe('W');
});

it('drops an archived measurement from the status and brings it back on restore', function () {
    Measurement::create([...measurementFor($this->child, 15.0, now()->subDays(30)->toDateString()), 'recorded_by' => $this->worker->id]);
    $latest = Measurement::create([...measurementFor($this->child, 13.2), 'recorded_by' => $this->worker->id]);

    $this->actingAs($this->worker)->patch("/measurements/{$latest->id}/archive");
    expect(ChildLatestStatus::find($this->child->id)->status_code)->toBe('N');

    $this->actingAs($this->worker)->patch("/measurements/{$latest->id}/restore");
    expect(ChildLatestStatus::find($this->child->id)->status_code)->toBe('W');
});

it('forbids measuring a child from another barangay', function () {
    $outsider = User::factory()->healthWorker()->create();

    $this->actingAs($outsider)->postJson('/measurements/preview', measurementFor($this->child, 15.0))->assertForbidden();
    $this->actingAs($outsider)->post('/measurements', measurementFor($this->child, 15.0))->assertForbidden();
});
