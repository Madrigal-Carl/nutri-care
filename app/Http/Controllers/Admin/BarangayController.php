<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BarangayRequest;
use App\Models\Barangay;
use App\Support\SearchTerm;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Barangays (reference data). A barangay is "in use" while it has active guardians
 * or active health workers; trg_barangays_before_update blocks archiving those, and
 * this controller explains it before the trigger has to.
 */
class BarangayController extends Controller
{
    public function index(Request $request): Response
    {
        $archived = $request->query('records') === 'archived';

        $barangays = ($archived ? Barangay::onlyTrashed() : Barangay::query())
            ->withCount(['guardians', 'users as health_workers_count' => fn (Builder $q) => $q->where('is_active', true)])
            ->when($request->query('usage') === 'in_use', fn (Builder $q) => $this->inUse($q))
            ->when($request->query('usage') === 'unused', fn (Builder $q) => $q->whereNot(fn (Builder $w) => $this->inUse($w)))
            ->when($request->string('q')->toString(), fn (Builder $q, string $term) => $q->where('name', 'like', SearchTerm::contains($term)))
            ->orderBy('name')
            ->paginate(10)
            ->withQueryString();

        // Children belong to a barangay through their guardian (never stored twice).
        $children = DB::table('vw_child_latest_status')->groupBy('barangay_id')->pluck(DB::raw('COUNT(*)'), 'barangay_id');

        return Inertia::render('admin/barangays/index', [
            'barangays' => $barangays->through(fn (Barangay $b) => [
                'id' => $b->id,
                'name' => $b->name,
                'municipality' => $b->municipality,
                'health_workers' => $b->health_workers_count,
                'guardians' => $b->guardians_count,
                'children' => (int) ($children[$b->id] ?? 0),
                'archived_at' => $b->deleted_at?->toDateString(),
            ]),
            'facets' => [
                'usage' => [
                    'in_use' => $this->inUse(Barangay::query())->count(),
                    'unused' => Barangay::whereNot(fn (Builder $w) => $this->inUse($w))->count(),
                ],
                'records' => ['active' => Barangay::count(), 'archived' => Barangay::onlyTrashed()->count()],
            ],
        ]);
    }

    public function store(BarangayRequest $request): RedirectResponse
    {
        $barangay = Barangay::create(['name' => trim($request->validated('name')), 'municipality' => $request->validated('municipality')]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$barangay->name} added."]);

        return back();
    }

    public function update(BarangayRequest $request, Barangay $barangay): RedirectResponse
    {
        $barangay->update(['name' => trim($request->validated('name')), 'municipality' => $request->validated('municipality')]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Barangay updated.']);

        return back();
    }

    public function archive(Barangay $barangay): RedirectResponse
    {
        $guardians = $barangay->guardians()->count();
        $workers = $barangay->users()->where('is_active', true)->count();

        if ($guardians + $workers > 0) {
            $inUse = collect([
                $guardians ? $guardians.' active '.Str::plural('guardian', $guardians) : null,
                $workers ? $workers.' '.Str::plural('health worker', $workers) : null,
            ])->filter()->join(' and ');
            $message = "{$barangay->name} still has {$inUse}. Move or archive them first.";
            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back()->withErrors(['archive' => $message]);
        }

        $barangay->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$barangay->name} archived."]);

        return back();
    }

    public function restore(Barangay $barangay): RedirectResponse
    {
        $barangay->restore();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$barangay->name} restored."]);

        return back();
    }

    /**
     * @param  Builder<Barangay>  $query
     * @return Builder<Barangay>
     */
    private function inUse(Builder $query): Builder
    {
        return $query->where(fn (Builder $w) => $w
            ->whereHas('guardians')
            ->orWhereHas('users', fn (Builder $u) => $u->where('is_active', true)));
    }
}
