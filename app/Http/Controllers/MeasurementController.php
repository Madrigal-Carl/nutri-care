<?php

namespace App\Http\Controllers;

use App\Http\Requests\PreviewMeasurementRequest;
use App\Http\Requests\StoreMeasurementRequest;
use App\Models\BmiForAgeStandard;
use App\Models\Child;
use App\Models\Measurement;
use App\Models\NutritionalStatus;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Recording, editing and archiving measurements. The status always comes from
 * fn_classify_bmi() in MySQL; this controller never classifies.
 */
class MeasurementController extends Controller
{
    public function create(Request $request): Response
    {
        $children = Child::visibleTo($request->user())
            ->orderBy('last_name')->orderBy('first_name')
            ->get(['id', 'child_code', 'first_name', 'last_name', 'sex', 'birth_date'])
            ->map(fn (Child $child) => [
                'id' => $child->id,
                'name' => "{$child->first_name} {$child->last_name}",
                'child_code' => $child->child_code,
                'sex' => $child->sex,
                'birth_date' => $child->birth_date->toDateString(),
            ]);

        $selected = $request->integer('child');

        return Inertia::render('measurements/create', [
            'children' => $children,
            'selectedChildId' => $children->contains('id', $selected) ? $selected : null,
        ]);
    }

    /**
     * Live "Compute and classify" panel. Nothing is stored.
     */
    public function preview(PreviewMeasurementRequest $request): JsonResponse
    {
        $child = $request->child();

        // Same math as the stored columns: inputs cast to the column types, BMI as in the
        // generated column, status from fn_classify_bmi() (the only classification).
        $row = DB::selectOne(<<<'SQL'
            SELECT x.age_months, x.bmi, fn_classify_bmi(?, x.age_months, x.bmi) AS status_code
              FROM (SELECT TIMESTAMPDIFF(MONTH, ?, ?) AS age_months,
                           ROUND(CAST(? AS DECIMAL(5,2)) / POW(CAST(? AS DECIMAL(5,1)) / 100, 2), 2) AS bmi) AS x
            SQL, [
            $child->sex,
            $child->birth_date->toDateString(), $request->validated('measured_on'),
            $request->validated('weight_kg'), $request->validated('height_cm'),
        ]);

        $status = $row->status_code === null ? null
            : NutritionalStatus::where('code', $row->status_code)->first(['code', 'label', 'needs_assistance', 'checkup_interval_days']);

        return response()->json([
            'age_months' => (int) $row->age_months,
            'bmi' => (float) $row->bmi,
            'status' => $status,
            'cutoffs' => BmiForAgeStandard::where(['sex' => $child->sex, 'age_months' => $row->age_months])
                ->first(['severe_low', 'low', 'high', 'very_high']),
            'next_checkup_on' => $status === null ? null
                : Carbon::parse($request->validated('measured_on'))->addDays($status->checkup_interval_days)->toDateString(),
        ]);
    }

    public function store(StoreMeasurementRequest $request): RedirectResponse
    {
        $measurement = $this->withTriggerErrors(fn () => Measurement::create([
            ...$request->safe()->only(['child_id', 'measured_on', 'weight_kg', 'height_cm', 'notes']),
            'recorded_by' => $request->user()->id,
        ]));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Measurement saved.']);

        return to_route('children.show', $measurement->child_id);
    }

    public function update(StoreMeasurementRequest $request, Measurement $measurement): RedirectResponse
    {
        $this->withTriggerErrors(fn () => $measurement->update(
            $request->safe()->only(['measured_on', 'weight_kg', 'height_cm', 'notes']),
        ));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Measurement updated.']);

        return back();
    }

    public function archive(Measurement $measurement): RedirectResponse
    {
        Gate::authorize('measure', $measurement->child()->withTrashed()->first());
        $measurement->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Measurement archived. It no longer counts toward the status.']);

        return back();
    }

    public function restore(Measurement $measurement): RedirectResponse
    {
        Gate::authorize('measure', $measurement->child()->withTrashed()->first());
        $measurement->restore();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Measurement restored.']);

        return back();
    }

    /**
     * Runs a write and shows a trigger rejection (SQLSTATE 45000) under the date field,
     * for the rare case the Form Request and MySQL disagree (e.g. clock differences).
     *
     * @template T
     *
     * @param  Closure(): T  $write
     * @return T
     */
    private function withTriggerErrors(Closure $write): mixed
    {
        try {
            return $write();
        } catch (QueryException $e) {
            if (($e->errorInfo[0] ?? null) === '45000') {
                throw ValidationException::withMessages(['measured_on' => $e->errorInfo[2]]);
            }

            throw $e;
        }
    }
}
