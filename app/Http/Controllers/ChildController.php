<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreChildRequest;
use App\Http\Requests\UpdateChildRequest;
use App\Models\BmiForAgeStandard;
use App\Models\Child;
use App\Models\Guardian;
use App\Models\NutritionalStatus;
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
 * Children of the health worker's barangay. Active rows come from vw_child_latest_status
 * (status classified in MySQL); archived rows come from `children`, because the status
 * views exclude archived records by design.
 */
class ChildController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Child::class);
        $user = $request->user();
        $archived = $request->query('records') === 'archived';

        $query = ($archived ? $this->archivedRows($user) : $this->activeRows($user))
            ->when($request->string('sex')->toString(), fn (Builder $q, string $sex) => $q->where('c.sex', $sex))
            ->when($request->string('purok')->toString(), fn (Builder $q, string $puroks) => $q->whereIn('g.purok_id', explode(',', $puroks)))
            ->when(! $archived ? $request->string('status')->toString() : '', fn (Builder $q, string $codes) => $q->whereIn('c.status_code', explode(',', $codes)))
            ->when($request->string('q')->toString(), function (Builder $q, string $term): void {
                $like = SearchTerm::contains($term);
                $q->where(fn (Builder $w) => $w
                    ->whereRaw("CONCAT_WS(' ', c.first_name, c.middle_name, c.last_name) LIKE ?", [$like])
                    ->orWhere('c.child_code', 'like', $like)
                    ->orWhereRaw("CONCAT_WS(' ', g.first_name, g.last_name) LIKE ?", [$like]));
            })
            ->orderBy('c.last_name')
            ->orderBy('c.first_name');

        return Inertia::render('children/index', [
            'children' => $query->paginate(10)->withQueryString()->through(fn (stdClass $row) => [
                ...(array) $row,
                'is_overdue' => (bool) $row->is_overdue,
                'bmi' => $row->bmi === null ? null : (float) $row->bmi,
            ]),
            'facets' => $this->facets($user),
            'guardians' => $this->guardianOptions($user),
            'barangay' => $user->barangay->name,
            'homeBarangayId' => $user->barangay_id,
            'addressOptions' => GuardianAddress::options(),
        ]);
    }

    public function store(StoreChildRequest $request): RedirectResponse
    {
        // A new guardian and the child are saved together or not at all.
        $child = DB::transaction(function () use ($request) {
            $guardianId = $request->validated('guardian_mode') === 'new'
                ? Guardian::create([...$request->validated('guardian'), 'barangay_id' => $request->user()->barangay_id])->id
                : $request->validated('guardian_id');

            return Child::create([
                ...$request->safe()->only(['first_name', 'middle_name', 'last_name', 'sex', 'birth_date']),
                'guardian_id' => $guardianId,
                'child_code' => Child::nextCode(),
                'registered_by' => $request->user()->id,
            ]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$child->first_name} {$child->last_name} registered."]);

        return $request->boolean('and_measure')
            ? redirect('/measurements/create?child='.$child->id)
            : to_route('children.index');
    }

    /**
     * Child profile. Status, age and next check-up come from the views; archived
     * measurements are listed without a status because the views exclude them.
     */
    public function show(Request $request, Child $child): Response
    {
        Gate::authorize('view', $child);
        $guardian = $child->guardian()->withTrashed()->with('barangay')->first();

        $history = DB::table('measurements', 'm')
            ->leftJoin('vw_measurement_assessments as a', 'a.measurement_id', '=', 'm.id')
            ->join('users as u', 'u.id', '=', 'm.recorded_by')
            ->where('m.child_id', $child->id)
            ->orderByDesc('m.measured_on')
            ->select([
                'm.id', 'm.measured_on', 'm.weight_kg', 'm.height_cm', 'm.bmi', 'm.notes',
                'a.status_code', 'a.status_label', 'a.needs_assistance',
                'u.name as recorded_by', DB::raw('DATE(m.deleted_at) AS archived_at'),
            ])
            ->selectRaw('TIMESTAMPDIFF(MONTH, ?, m.measured_on) AS age_months', [$child->birth_date->toDateString()])
            ->get()
            ->map(fn (stdClass $m) => [
                ...(array) $m,
                'weight_kg' => (float) $m->weight_kg,
                'height_cm' => (float) $m->height_cm,
                'bmi' => (float) $m->bmi,
                'needs_assistance' => $m->needs_assistance === null ? null : (bool) $m->needs_assistance,
            ]);

        $ages = $history->pluck('age_months')->push($child->birth_date->diffInMonths(now()));

        return Inertia::render('children/show', [
            'child' => [
                ...$child->only(['id', 'child_code', 'first_name', 'middle_name', 'last_name', 'sex', 'guardian_id']),
                'birth_date' => $child->birth_date->toDateString(),
                'age_months_now' => (int) $child->birth_date->diffInMonths(now()),
                'archived_at' => $child->deleted_at?->toDateString(),
                'registered_at' => $child->created_at?->toDateString(),
                'registered_by' => $child->registeredBy?->name,
            ],
            'latest' => $child->latestStatus?->only([
                'measured_on', 'weight_kg', 'height_cm', 'bmi', 'status_code', 'status_label',
                'needs_assistance', 'checkup_interval_days', 'next_checkup_on', 'is_overdue',
            ]),
            'history' => $history,
            // WHO cut-off rows covering the child's measured ages, for the chart bands.
            'bands' => BmiForAgeStandard::where('sex', $child->sex)
                ->whereBetween('age_months', [max(0, (int) $ages->min() - 3), min(144, (int) $ages->max() + 3)])
                ->orderBy('age_months')
                ->get(['age_months', 'severe_low', 'low', 'high', 'very_high']),
            'guardian' => [
                'name' => "{$guardian->first_name} {$guardian->last_name}",
                'contact_number' => $guardian->contact_number,
                'address' => $guardian->address(),
                'barangay' => $guardian->barangay->name,
                'children' => $guardian->children()->count(),
            ],
            'guardians' => $this->guardianOptions($request->user()),
        ]);
    }

    public function update(UpdateChildRequest $request, Child $child): RedirectResponse
    {
        $child->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Child details updated.']);

        return back();
    }

    public function archive(Child $child): RedirectResponse
    {
        Gate::authorize('delete', $child);
        $child->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$child->first_name} {$child->last_name} archived."]);

        return back();
    }

    public function restore(Child $child): RedirectResponse
    {
        Gate::authorize('restore', $child);

        if ($child->guardian()->withTrashed()->value('deleted_at') !== null) {
            $message = 'Restore the guardian first, then the child.';
            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back()->withErrors(['restore' => $message]);
        }

        $child->restore();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$child->first_name} {$child->last_name} restored."]);

        return back();
    }

    /**
     * Columns shared by active and archived rows, so the page renders one shape.
     *
     * @return list<mixed>
     */
    private function rowColumns(): array
    {
        return [
            'c.child_code', 'c.first_name', 'c.middle_name', 'c.last_name', 'c.sex', 'c.birth_date',
            DB::raw('TIMESTAMPDIFF(MONTH, c.birth_date, CURDATE()) AS age_months_now'),
            'g.id as guardian_id',
            DB::raw("CONCAT(g.first_name, ' ', g.last_name) AS guardian_name"),
            DB::raw(GuardianAddress::PUROK.' AS purok'),
        ];
    }

    private function activeRows(User $user): Builder
    {
        return GuardianAddress::join(DB::table('vw_child_latest_status', 'c')
            ->join('guardians as g', 'g.id', '=', 'c.guardian_id'))
            ->where('c.barangay_id', $user->barangay_id)
            ->select(['c.child_id as id', ...$this->rowColumns(), 'c.bmi', 'c.status_code', 'c.status_label',
                'c.next_checkup_on', 'c.is_overdue', DB::raw('NULL AS archived_at')]);
    }

    private function archivedRows(User $user): Builder
    {
        return GuardianAddress::join(DB::table('children', 'c')
            ->join('guardians as g', 'g.id', '=', 'c.guardian_id'))
            ->whereNotNull('c.deleted_at')
            ->where('g.barangay_id', $user->barangay_id)
            ->select(['c.id', ...$this->rowColumns(), DB::raw('NULL AS bmi'), DB::raw('NULL AS status_code'),
                DB::raw('NULL AS status_label'), DB::raw('NULL AS next_checkup_on'), DB::raw('0 AS is_overdue'),
                'c.deleted_at as archived_at']);
    }

    /**
     * Option counts for the filter dropdowns (active children unless noted).
     *
     * @return array{statuses: list<array{value: string, label: string, count: int}>, puroks: list<array{value: string, label: string, count: int}>, sexes: array<string, int>, records: array{active: int, archived: int}}
     */
    private function facets(User $user): array
    {
        $active = DB::table('vw_child_latest_status')->where('barangay_id', $user->barangay_id);
        $statusCounts = (clone $active)->groupBy('status_code')->pluck(DB::raw('COUNT(*)'), 'status_code');

        return [
            'statuses' => array_values(NutritionalStatus::orderBy('sort_order')->get(['code', 'label'])
                ->map(fn (NutritionalStatus $s) => ['value' => $s->code, 'label' => $s->label, 'count' => (int) ($statusCounts[$s->code] ?? 0)])
                ->all()),
            'puroks' => array_values($this->activeRows($user)->reorder()
                ->select('g.purok_id as value', DB::raw(GuardianAddress::PUROK.' AS label'), DB::raw('COUNT(*) AS count'))
                ->groupBy('value', 'label')->orderByRaw('LENGTH(label), label')->get()
                ->map(fn (stdClass $p) => ['value' => (string) $p->value, 'label' => (string) $p->label, 'count' => (int) $p->count])->all()),
            'sexes' => (clone $active)->groupBy('sex')->pluck(DB::raw('COUNT(*)'), 'sex')->map(fn ($n) => (int) $n)->all(),
            'records' => [
                'active' => (clone $active)->count(),
                'archived' => $this->archivedRows($user)->count(),
            ],
        ];
    }

    /**
     * Guardians for the Register / Edit combobox: name, contact and purok.
     *
     * @return list<array{id: int, name: string, contact_number: string|null, purok: string|null}>
     */
    private function guardianOptions(User $user): array
    {
        return array_values(GuardianAddress::join(DB::table('guardians', 'g'))
            ->where('g.barangay_id', $user->barangay_id)
            ->whereNull('g.deleted_at')
            ->orderBy('g.last_name')->orderBy('g.first_name')
            ->get(['g.id', DB::raw("CONCAT(g.first_name, ' ', g.last_name) AS name"), 'g.contact_number', DB::raw(GuardianAddress::PUROK.' AS purok')])
            ->map(fn (stdClass $g) => ['id' => (int) $g->id, 'name' => (string) $g->name, 'contact_number' => $g->contact_number, 'purok' => $g->purok])
            ->all());
    }
}
