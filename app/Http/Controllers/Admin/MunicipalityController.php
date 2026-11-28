<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\MunicipalityRequest;
use App\Models\Municipality;
use App\Support\SearchTerm;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Municipalities of Marinduque (reference data). A municipality with active barangays
 * cannot be archived; trg_municipalities_before_update enforces the same rule in MySQL.
 */
class MunicipalityController extends Controller
{
    public function index(Request $request): Response
    {
        $archived = $request->query('records') === 'archived';

        $municipalities = ($archived ? Municipality::onlyTrashed() : Municipality::query())
            ->withCount('barangays')
            ->when($request->string('q')->toString(), fn (Builder $q, string $term) => $q->where('name', 'like', SearchTerm::contains($term)))
            ->orderBy('name')
            ->paginate(10)
            ->withQueryString();

        $children = DB::table('vw_child_latest_status', 's')
            ->join('barangays as b', 'b.id', '=', 's.barangay_id')
            ->groupBy('b.municipality_id')
            ->pluck(DB::raw('COUNT(*)'), 'b.municipality_id');

        return Inertia::render('admin/municipalities/index', [
            'municipalities' => $municipalities->through(fn (Municipality $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'barangays' => (int) $m->barangays_count,
                'children' => (int) ($children[$m->id] ?? 0),
                'archived_at' => $m->deleted_at?->toDateString(),
            ]),
            'facets' => [
                'records' => ['active' => Municipality::count(), 'archived' => Municipality::onlyTrashed()->count()],
            ],
        ]);
    }

    public function store(MunicipalityRequest $request): RedirectResponse
    {
        $municipality = Municipality::create(['name' => trim($request->validated('name'))]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$municipality->name} added."]);

        return back();
    }

    public function update(MunicipalityRequest $request, Municipality $municipality): RedirectResponse
    {
        $municipality->update(['name' => trim($request->validated('name'))]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Municipality updated.']);

        return back();
    }

    public function archive(Municipality $municipality): RedirectResponse
    {
        $barangays = $municipality->barangays()->count();

        if ($barangays > 0) {
            $message = "{$municipality->name} still has {$barangays} active ".Str::plural('barangay', $barangays).'. Archive them first.';
            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back()->withErrors(['archive' => $message]);
        }

        $municipality->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$municipality->name} archived."]);

        return back();
    }

    public function restore(Municipality $municipality): RedirectResponse
    {
        $municipality->restore();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$municipality->name} restored."]);

        return back();
    }
}
