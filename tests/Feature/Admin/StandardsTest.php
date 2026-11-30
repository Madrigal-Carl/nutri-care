<?php

use App\Models\Barangay;
use App\Models\BmiForAgeStandard;
use App\Models\MeasurementAssessment;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->boy24 = BmiForAgeStandard::where(['sex' => 'male', 'age_months' => 24])->sole();
});

/**
 * @return array{severe_low: float, low: float, high: float, very_high: float, change_note: string}
 */
function standardInput(array $overrides = []): array
{
    return ['severe_low' => 12.9, 'low' => 13.8, 'high' => 18.9, 'very_high' => 20.6, 'change_note' => 'Local validation study', ...$overrides];
}

it('requires a reason and values in increasing order', function () {
    $this->actingAs($this->admin)->put("/admin/standards/{$this->boy24->id}", standardInput(['change_note' => '', 'low' => 12.0]))
        ->assertSessionHasErrors([
            'change_note' => 'Give a reason for the change.',
            'low' => 'Must be higher than “Severely wasted below”.',
        ]);

    expect($this->boy24->fresh()->updated_by)->toBeNull();
});

it('keeps every cut-off between 5 and 40', function () {
    $this->actingAs($this->admin)->put("/admin/standards/{$this->boy24->id}", standardInput(['very_high' => 41]))
        ->assertSessionHasErrors('very_high');
});

it('changes the classification immediately after an edit', function () {
    // dashboardChild() (tests/Pest.php): boy, 24 months, 80 cm, BMI 13.2 = Wasted with WHO values.
    $child = dashboardChild(Barangay::factory()->create(), 13.2);
    expect(MeasurementAssessment::where('child_id', $child->id)->value('status_code'))->toBe('W');

    $this->actingAs($this->admin)->put("/admin/standards/{$this->boy24->id}", standardInput(['severe_low' => 12.0, 'low' => 13.0]))
        ->assertSessionHasNoErrors();

    expect(MeasurementAssessment::where('child_id', $child->id)->value('status_code'))->toBe('N')
        ->and($this->boy24->fresh())->updated_by->toBe($this->admin->id)->change_note->toBe('Local validation study');
});

it('resets one row to the WHO CSV values and clears who changed it', function () {
    $this->actingAs($this->admin)->put("/admin/standards/{$this->boy24->id}", standardInput(['severe_low' => 12.0, 'low' => 13.0]));

    $this->actingAs($this->admin)->patch("/admin/standards/{$this->boy24->id}/reset")->assertSessionHasNoErrors();

    expect($this->boy24->fresh())
        ->severe_low->toBe(12.9)->low->toBe(13.8)
        ->updated_by->toBeNull()->change_note->toBeNull();
});

it('restores all 290 rows to the WHO defaults', function () {
    BmiForAgeStandard::query()->update(['very_high' => 39.99, 'updated_by' => $this->admin->id, 'change_note' => 'Bulk test']);

    $this->actingAs($this->admin)->post('/admin/standards/reset-all')->assertSessionHasNoErrors();

    expect(BmiForAgeStandard::count())->toBe(290)
        ->and(BmiForAgeStandard::whereNotNull('updated_by')->count())->toBe(0)
        ->and(BmiForAgeStandard::where('very_high', 39.99)->count())->toBe(0);
});

it('filters by sex, source and modified values', function () {
    $this->boy24->forceFill(['updated_by' => $this->admin->id, 'change_note' => 'x'])->save();

    $this->actingAs($this->admin)->get('/admin/standards?sex=male&source=2006&values=modified')
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/standards/index')
            ->has('standards.data', 1)
            ->where('standards.data.0.age_months', 24)
            ->where('standards.data.0.updated_by', $this->admin->name));

    $this->actingAs($this->admin)->get('/admin/standards?sex=female&source=2007')
        ->assertInertia(fn (Assert $page) => $page->where('standards.total', 84));
});
