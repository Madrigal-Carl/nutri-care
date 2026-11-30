<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StandardRequest;
use App\Models\BmiForAgeStandard;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * WHO BMI-for-age cut-offs used by fn_classify_bmi(). One row per sex per month, so
 * there is no add or archive: rows are edited (with a reason) or reset from the CSV.
 */
class StandardController extends Controller
{
    private const SOURCES = ['2006' => 'WHO 2006 Child Growth Standards', '2007' => 'WHO 2007 Growth Reference'];

    public function index(Request $request): Response
    {
        $standards = BmiForAgeStandard::with('updatedBy:id,name')
            ->when(in_array($request->query('sex'), ['male', 'female'], true), fn (Builder $q) => $q->where('sex', $request->query('sex')))
            ->when(self::SOURCES[$request->query('source')] ?? null, fn (Builder $q, string $source) => $q->where('source', $source))
            ->when($request->query('values') === 'modified', fn (Builder $q) => $q->whereNotNull('updated_by'))
            ->when($request->query('values') === 'default', fn (Builder $q) => $q->whereNull('updated_by'))
            ->orderBy('sex')->orderBy('age_months')
            ->paginate(24)
            ->withQueryString()
            ->through(fn (BmiForAgeStandard $s) => [
                ...$s->only(['id', 'sex', 'age_months', 'severe_low', 'low', 'high', 'very_high', 'source', 'change_note']),
                'updated_by' => $s->updatedBy?->name,
                'updated_at' => $s->updated_by ? $s->updated_at?->toDateString() : null,
            ]);

        return Inertia::render('admin/standards/index', [
            'standards' => $standards,
            'modifiedCount' => BmiForAgeStandard::whereNotNull('updated_by')->count(),
        ]);
    }

    public function update(StandardRequest $request, BmiForAgeStandard $standard): RedirectResponse
    {
        $standard->update([...$request->validated(), 'updated_by' => $request->user()->id]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cut-offs saved. Every child is classified with the new values now.']);

        return back();
    }

    public function reset(BmiForAgeStandard $standard): RedirectResponse
    {
        BmiForAgeStandard::restoreWhoDefaults(['sex' => $standard->sex, 'age_months' => $standard->age_months]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Row reset to the WHO default.']);

        return back();
    }

    public function resetAll(): RedirectResponse
    {
        BmiForAgeStandard::restoreWhoDefaults();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'All 290 rows restored to the WHO defaults.']);

        return back();
    }
}
