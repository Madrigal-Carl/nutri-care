<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PurokRequest;
use App\Models\Purok;
use App\Support\GuardianAddress;
use App\Support\SearchTerm;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

/**
 * Puroks of each barangay (reference data for guardian addresses). A purok where active
 * guardians live cannot be archived; trg_puroks_before_update enforces the same rule.
 */
class PurokController extends Controller
{
    public function index(Request $request): Response
    {
        $archived = $request->query('records') === 'archived';
        $municipalityId = $request->integer('municipality');

        $puroks = ($archived ? Purok::onlyTrashed() : Purok::query())
            ->select('puroks.*')
            ->join('barangays as b', 'b.id', '=', 'puroks.barangay_id')
            ->join('municipalities as m', 'm.id', '=', 'b.municipality_id')
            ->with('barangay.municipality')
            ->withCount('guardians')
            ->when($municipalityId, fn (Builder $q, int $id) => $q->where('b.municipality_id', $id))
            ->when($request->integer('barangay'), fn (Builder $q, int $id) => $q->where('puroks.barangay_id', $id))
            ->when($request->string('q')->toString(), function (Builder $q, string $term): void {
                $like = SearchTerm::contains($term);
                $q->where(fn (Builder $w) => $w->where('puroks.name', 'like', $like)->orWhere('b.name', 'like', $like));
            })
            ->orderBy('m.name')->orderBy('b.name')->orderByRaw('LENGTH(puroks.name), puroks.name')
            ->paginate(10)
            ->withQueryString();

        // Filter options: municipalities, and barangays that have active puroks (within the chosen municipality).
        $active = DB::table('puroks', 'p')->join('barangays as b', 'b.id', '=', 'p.barangay_id')->whereNull('p.deleted_at');

        return Inertia::render('admin/puroks/index', [
            'puroks' => $puroks->through(fn (Purok $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'barangay_id' => $p->barangay_id,
                'barangay' => $p->barangay->name,
                'municipality_id' => $p->barangay->municipality_id,
                'municipality' => $p->barangay->municipality->name,
                'guardians' => (int) $p->guardians_count,
                'archived_at' => $p->deleted_at?->toDateString(),
            ]),
            'addressOptions' => GuardianAddress::options(),
            'facets' => [
                'municipalities' => array_values(DB::table('municipalities', 'm')
                    ->leftJoinSub((clone $active)->select('b.municipality_id', DB::raw('COUNT(*) AS n'))->groupBy('b.municipality_id'), 'c', 'c.municipality_id', '=', 'm.id')
                    ->whereNull('m.deleted_at')->orderBy('m.name')->get(['m.id', 'm.name', 'c.n'])
                    ->map(fn (stdClass $m) => ['value' => (string) $m->id, 'label' => (string) $m->name, 'count' => (int) $m->n])->all()),
                'barangays' => array_values((clone $active)
                    ->when($municipalityId, fn ($q, int $id) => $q->where('b.municipality_id', $id))
                    ->groupBy('b.id', 'b.name')->orderBy('b.name')->get(['b.id', 'b.name', DB::raw('COUNT(*) AS n')])
                    ->map(fn (stdClass $b) => ['value' => (string) $b->id, 'label' => (string) $b->name, 'count' => (int) $b->n])->all()),
                'records' => ['active' => Purok::count(), 'archived' => Purok::onlyTrashed()->count()],
            ],
        ]);
    }

    public function store(PurokRequest $request): RedirectResponse
    {
        $purok = Purok::create(['name' => trim($request->validated('name')), 'barangay_id' => $request->validated('barangay_id')]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$purok->name}, {$purok->barangay->name} added."]);

        return back();
    }

    public function update(PurokRequest $request, Purok $purok): RedirectResponse
    {
        $purok->update(['name' => trim($request->validated('name'))]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Purok updated.']);

        return back();
    }

    public function archive(Purok $purok): RedirectResponse
    {
        $guardians = $purok->guardians()->count();

        if ($guardians > 0) {
            $message = "{$purok->name}, {$purok->barangay->name} still has {$guardians} active ".Str::plural('guardian', $guardians).'. Move or archive them first.';
            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back()->withErrors(['archive' => $message]);
        }

        $purok->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$purok->name}, {$purok->barangay->name} archived."]);

        return back();
    }

    public function restore(Purok $purok): RedirectResponse
    {
        if ($purok->barangay->trashed()) {
            $message = "Restore {$purok->barangay->name} first, then the purok.";
            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back()->withErrors(['restore' => $message]);
        }

        $purok->restore();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$purok->name}, {$purok->barangay->name} restored."]);

        return back();
    }
}
