<?php

namespace App\Http\Controllers;

use App\Http\Requests\GuardianRequest;
use App\Models\Guardian;
use App\Models\User;
use App\Support\GuardianAddress;
use App\Support\SearchTerm;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

/**
 * Guardians of the health worker's barangay. Archiving is refused while a guardian has
 * active children (checked here for a friendly message; trg_guardians_before_update
 * enforces the same rule in MySQL).
 */
class GuardianController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Guardian::class);
        $user = $request->user();
        $archived = $request->query('records') === 'archived';

        $query = $this->rows($user)
            ->{$archived ? 'whereNotNull' : 'whereNull'}('g.deleted_at')
            ->when($request->string('purok')->toString(), fn (Builder $q, string $puroks) => $q->whereIn('g.purok_id', explode(',', $puroks)))
            ->when($request->query('children') === 'has', fn (Builder $q) => $q->having('active_children', '>', 0))
            ->when($request->query('children') === 'none', fn (Builder $q) => $q->having('active_children', '=', 0))
            ->when($request->string('q')->toString(), function (Builder $q, string $term): void {
                $like = SearchTerm::contains($term);
                $q->where(fn (Builder $w) => $w
                    ->whereRaw("CONCAT_WS(' ', g.first_name, g.last_name) LIKE ?", [$like])
                    ->orWhere('g.contact_number', 'like', $like));
            })
            ->orderBy('g.last_name')
            ->orderBy('g.first_name');

        return Inertia::render('guardians/index', [
            'guardians' => $query->paginate(10)->withQueryString()->through(fn (stdClass $row) => [
                ...(array) $row,
                'active_children' => (int) $row->active_children,
            ]),
            'facets' => $this->facets($user),
            'barangay' => $user->barangay->name,
            'homeBarangayId' => $user->barangay_id,
            'addressOptions' => GuardianAddress::options(),
        ]);
    }

    public function store(GuardianRequest $request): RedirectResponse
    {
        $guardian = Guardian::create([...$request->validated(), 'barangay_id' => $request->user()->barangay_id]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$guardian->first_name} {$guardian->last_name} added."]);

        return back();
    }

    public function update(GuardianRequest $request, Guardian $guardian): RedirectResponse
    {
        $guardian->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Guardian details updated.']);

        return back();
    }

    public function archive(Guardian $guardian): RedirectResponse
    {
        Gate::authorize('delete', $guardian);

        $activeChildren = $guardian->children()->count();
        if ($activeChildren > 0) {
            $message = "{$guardian->first_name} {$guardian->last_name} still has {$activeChildren} active ".str('child')->plural($activeChildren).'. Archive the children or move them to another guardian first.';
            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back()->withErrors(['archive' => $message]);
        }

        $guardian->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$guardian->first_name} {$guardian->last_name} archived."]);

        return back();
    }

    public function restore(Guardian $guardian): RedirectResponse
    {
        Gate::authorize('restore', $guardian);
        $guardian->restore();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$guardian->first_name} {$guardian->last_name} restored."]);

        return back();
    }

    /** Guardians of the barangay with their active (non-archived) child count. */
    private function rows(User $user): Builder
    {
        return GuardianAddress::join(DB::table('guardians', 'g'))
            ->leftJoin('children as c', fn ($join) => $join->on('c.guardian_id', '=', 'g.id')->whereNull('c.deleted_at'))
            ->where('g.barangay_id', $user->barangay_id)
            ->groupBy('g.id')
            ->select([
                'g.id', 'g.first_name', 'g.last_name', 'g.contact_number', 'g.purok_id', 'g.address_line',
                DB::raw(GuardianAddress::FULL.' AS address'),
                DB::raw(GuardianAddress::PUROK.' AS purok'),
                DB::raw('COUNT(c.id) AS active_children'),
                'g.deleted_at as archived_at',
            ]);
    }

    /**
     * @return array{puroks: list<array{value: string, label: string, count: int}>, children: array{has: int, none: int}, records: array{active: int, archived: int}}
     */
    private function facets(User $user): array
    {
        $active = DB::query()->fromSub($this->rows($user)->whereNull('g.deleted_at'), 'r');

        return [
            'puroks' => array_values((clone $active)->select('purok_id as value', 'purok as label', DB::raw('COUNT(*) AS count'))
                ->groupBy('purok_id', 'purok')->orderByRaw('LENGTH(purok), purok')->get()
                ->map(fn (stdClass $p) => ['value' => (string) $p->value, 'label' => (string) $p->label, 'count' => (int) $p->count])->all()),
            'children' => [
                'has' => (clone $active)->where('active_children', '>', 0)->count(),
                'none' => (clone $active)->where('active_children', 0)->count(),
            ],
            'records' => [
                'active' => (clone $active)->count(),
                'archived' => DB::table('guardians')->where('barangay_id', $user->barangay_id)->whereNotNull('deleted_at')->count(),
            ],
        ];
    }
}
