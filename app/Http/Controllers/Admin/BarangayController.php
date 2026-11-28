<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BarangayRequest;
use App\Models\Barangay;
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
 * Barangays (reference data). A barangay is "in use" while it has active guardians,
 * active health workers or guardians living in its puroks; trg_barangays_before_update
 * blocks archiving those, and this controller explains it before the trigger has to.
 */
class BarangayController extends Controller
{
    public function index(Request $request): Response
    {
        $archived = $request->query('records') === 'archived';

        $barangays = ($archived ? Barangay::onlyTrashed() : Barangay::query())
            ->with('municipality')
            ->withCount(['guardians', 'residents', 'puroks', 'users as health_workers_count' => fn (Builder $q) => $q->where('is_active', true)])
            ->when($request->integer('municipality'), fn (Builder $q, int $id) => $q->where('municipality_id', $id))
            ->when($request->query('usage') === 'in_use', fn (Builder $q) => $this->inUse($q))
            ->when($request->query('usage') === 'unused', fn (Builder $q) => $q->whereNot(fn (Builder $w) => $this->inUse($w)))
            ->when($request->string('q')->toString(), fn (Builder $q, string $term) => $q->where('name', 'like', SearchTerm::contains($term)))
            ->orderBy('name')
            ->paginate(10)
            ->withQueryString();

        // Children belong to a barangay through their guardian (never stored twice).
        $children = DB::table('vw_child_latest_status')->groupBy('barangay_id')->pluck(DB::raw('COUNT(*)'), 'barangay_id');
        $perMunicipality = Barangay::groupBy('municipality_id')->pluck(DB::raw('COUNT(*)'), 'municipality_id');
        $municipalities = Municipality::orderBy('name')->get(['id', 'name']);

        return Inertia::render('admin/barangays/index', [
            'barangays' => $barangays->through(fn (Barangay $b) => [
                'id' => $b->id,
                'name' => $b->name,
                'municipality_id' => $b->municipality_id,
                'municipality' => $b->municipality->name,
                'health_workers' => $b->health_workers_count,
                'guardians' => $b->guardians_count,
                'residents' => $b->residents_count,
                'puroks' => $b->puroks_count,
                'children' => (int) ($children[$b->id] ?? 0),
                'archived_at' => $b->deleted_at?->toDateString(),
            ]),
            'municipalities' => $municipalities->map(fn (Municipality $m) => ['id' => $m->id, 'name' => $m->name]),
            'facets' => [
                'municipalities' => $municipalities->map(fn (Municipality $m) => [
                    'value' => (string) $m->id, 'label' => $m->name, 'count' => (int) ($perMunicipality[$m->id] ?? 0),
                ]),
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
        $barangay = Barangay::create(['name' => trim($request->validated('name')), 'municipality_id' => $request->validated('municipality_id')]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$barangay->name} added."]);

        return back();
    }

    public function update(BarangayRequest $request, Barangay $barangay): RedirectResponse
    {
        $barangay->update(['name' => trim($request->validated('name')), 'municipality_id' => $request->validated('municipality_id')]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Barangay updated.']);

        return back();
    }

    public function archive(Barangay $barangay): RedirectResponse
    {
        $guardians = $barangay->guardians()->count();
        $workers = $barangay->users()->where('is_active', true)->count();
        $residents = $barangay->residents()->count();

        if ($guardians + $workers + $residents > 0) {
            $inUse = collect([
                $guardians ? $guardians.' active '.Str::plural('guardian', $guardians) : null,
                $workers ? $workers.' '.Str::plural('health worker', $workers) : null,
                // Residents are usually the same guardians; mention them only when nothing else blocks.
                ! $guardians && ! $workers ? $residents.' '.Str::plural('guardian', $residents).' living in its puroks' : null,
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
        if ($barangay->municipality->trashed()) {
            $message = "Restore {$barangay->municipality->name} first, then the barangay.";
            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back()->withErrors(['restore' => $message]);
        }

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
            ->orWhereHas('users', fn (Builder $u) => $u->where('is_active', true))
            ->orWhereHas('residents'));
    }
}
