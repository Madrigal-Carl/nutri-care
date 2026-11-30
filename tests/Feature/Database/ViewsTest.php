<?php

use App\Models\Barangay;
use App\Models\BarangayStatusSummary;
use App\Models\Child;
use App\Models\ChildLatestStatus;
use App\Models\Guardian;
use App\Models\Measurement;
use App\Models\MeasurementAssessment;

/** A 6-year-old boy (72 months): WHO 2007 row, so 17.2 kg / 116 cm (BMI 12.78) is Wasted. */
function wastedBoy(?Guardian $guardian = null): Child
{
    return Child::factory()
        ->for($guardian ?? Guardian::factory(), 'guardian')
        ->create(['sex' => 'male', 'birth_date' => now()->subMonths(72)->subDays(10)->toDateString()]);
}

function measure(Child $child, int $daysAgo, float $weight, float $height): Measurement
{
    return Measurement::factory()->for($child)->create([
        'measured_on' => now()->subDays($daysAgo)->toDateString(),
        'weight_kg' => $weight,
        'height_cm' => $height,
    ]);
}

describe('vw_measurement_assessments', function () {
    it('adds age in months, bmi and the function status to each measurement', function () {
        $child = wastedBoy();
        $measurement = measure($child, 0, 17.2, 116);

        $row = MeasurementAssessment::find($measurement->id);

        expect($row->age_months)->toBe(72)
            ->and($row->bmi)->toBe('12.78')
            ->and($row->status_code)->toBe('W')
            ->and($row->status_label)->toBe('Wasted')
            ->and($row->needs_assistance)->toBeTrue();
    });

    it('excludes archived measurements', function () {
        $measurement = measure(wastedBoy(), 0, 17.2, 116);

        $measurement->delete();

        expect(MeasurementAssessment::find($measurement->id))->toBeNull();
    });
});

describe('vw_child_latest_status', function () {
    it('picks the newest active measurement for each child', function () {
        $child = wastedBoy();
        measure($child, 60, 17.2, 116);
        $latest = measure($child, 5, 21.0, 117);

        $row = ChildLatestStatus::find($child->id);

        expect($row->measurement_id)->toBe($latest->id)
            ->and($row->status_code)->toBe('N');
    });

    it('sets next check-up to the measurement date plus the status interval and flags it overdue when past', function () {
        $child = wastedBoy();
        measure($child, 40, 17.2, 116);

        $row = ChildLatestStatus::find($child->id);

        expect($row->next_checkup_on->toDateString())->toBe(now()->subDays(10)->toDateString())
            ->and($row->is_overdue)->toBeTrue()
            ->and($row->needs_assistance)->toBeTrue();
    });

    it('is not overdue while the next check-up is today or later', function () {
        $child = wastedBoy();
        measure($child, 30, 17.2, 116);

        expect(ChildLatestStatus::find($child->id)->is_overdue)->toBeFalse();
    });

    it('lists a never-measured child with no status and not overdue', function () {
        $child = wastedBoy();

        $row = ChildLatestStatus::find($child->id);

        expect($row->status_code)->toBeNull()
            ->and($row->is_overdue)->toBeFalse()
            ->and($row->needs_assistance)->toBeFalse();
    });

    it('carries the guardian barangay because the child does not store one', function () {
        $guardian = Guardian::factory()->create();

        expect(ChildLatestStatus::find(wastedBoy($guardian)->id)->barangay_id)->toBe($guardian->barangay_id);
    });

    it('falls back to the previous measurement when the latest is archived, and restores it', function () {
        $child = wastedBoy();
        $older = measure($child, 60, 17.2, 116);
        $latest = measure($child, 5, 21.0, 117);

        $latest->delete();
        $afterArchive = ChildLatestStatus::find($child->id)->measurement_id;
        $latest->restore();

        expect($afterArchive)->toBe($older->id)
            ->and(ChildLatestStatus::find($child->id)->measurement_id)->toBe($latest->id);
    });

    it('excludes an archived child and brings it back on restore', function () {
        $child = wastedBoy();

        $child->delete();
        $whileArchived = ChildLatestStatus::find($child->id);
        $child->restore();

        expect($whileArchived)->toBeNull()
            ->and(ChildLatestStatus::find($child->id))->not->toBeNull();
    });
});

describe('vw_barangay_status_summary', function () {
    it('counts children per status, priority children, overdue follow-ups and the share needing assistance', function () {
        $guardian = Guardian::factory()->create();
        measure(wastedBoy($guardian), 40, 17.2, 116);
        measure(wastedBoy($guardian), 5, 21.0, 117);
        wastedBoy($guardian);
        wastedBoy($guardian);

        $row = BarangayStatusSummary::find($guardian->barangay_id);

        expect($row->children)->toBe(4)
            ->and($row->w)->toBe(1)
            ->and($row->n)->toBe(1)
            ->and($row->priority_children)->toBe(1)
            ->and($row->overdue_followups)->toBe(1)
            ->and($row->pct_needs_assistance)->toBe('25.0');
    });

    it('lists an unused barangay with zero children and hides archived barangays', function () {
        $used = Barangay::factory()->create();
        $archived = Barangay::factory()->create();
        $archived->delete();

        expect(BarangayStatusSummary::find($used->id)->children)->toBe(0)
            ->and(BarangayStatusSummary::find($archived->id))->toBeNull();
    });
});

it('refuses to write through a view model', function () {
    $measurement = measure(wastedBoy(), 0, 17.2, 116);

    expect(fn () => MeasurementAssessment::find($measurement->id)->save())->toThrow(LogicException::class);
});
