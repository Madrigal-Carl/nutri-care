<?php

namespace App\Support;

use App\Models\NutritionalStatus;
use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Read-only queries for dashboards, follow-ups and reports. Everything reads the
 * views (vw_child_latest_status, vw_measurement_assessments), so statuses always
 * come from fn_classify_bmi() and archived records are already excluded.
 */
class ReportQueries
{
    /**
     * Each active measurement in scope with the child's previous one (LAG over the child's
     * measurements by date); `recency` 1 = the latest. Bindings: the barangay id twice.
     */
    private const SEQUENCE = <<<'SQL'
        seq AS (
            SELECT a.child_id, a.measured_on, a.status_code,
                   LAG(a.status_code)           OVER w AS previous_code,
                   LAG(a.measured_on)           OVER w AS previous_on,
                   LAG(a.checkup_interval_days) OVER w AS previous_interval,
                   ROW_NUMBER() OVER (PARTITION BY a.child_id ORDER BY a.measured_on DESC) AS recency
              FROM vw_measurement_assessments a
              JOIN children c  ON c.id = a.child_id
              JOIN guardians g ON g.id = c.guardian_id
             WHERE (? IS NULL OR g.barangay_id = ?)
            WINDOW w AS (PARTITION BY a.child_id ORDER BY a.measured_on)
        )
        SQL;

    /** @param  int|null  $barangayId  null = city-wide (administrator) */
    public function __construct(private ?int $barangayId = null) {}

    /** Active children (of the barangay, or city-wide) with their latest status, one row each. */
    public function latest(): Builder
    {
        return DB::table('vw_child_latest_status', 's')
            ->when($this->barangayId !== null, fn (Builder $q) => $q->where('s.barangay_id', $this->barangayId));
    }

    /**
     * The four dashboard KPIs and their notes, in one pass over the view (conditional aggregation).
     *
     * @return array{children: int, registered_this_month: int, need_assistance: int, severely_wasted: int, wasted: int, measured_this_month: int, overdue: int, due_soon: int}
     */
    public function kpis(): array
    {
        $row = $this->latest()
            ->join('children as c', 'c.id', '=', 's.child_id')
            ->selectRaw(<<<'SQL'
                COUNT(*)                                                                    AS children,
                SUM(c.created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01'))                     AS registered_this_month,
                SUM(s.needs_assistance = 1)                                                 AS need_assistance,
                SUM(s.status_code = 'SW')                                                   AS severely_wasted,
                SUM(s.status_code = 'W')                                                    AS wasted,
                SUM(s.measured_on >= DATE_FORMAT(CURDATE(), '%Y-%m-01'))                    AS measured_this_month,
                SUM(s.is_overdue = 1)                                                       AS overdue,
                SUM(s.next_checkup_on BETWEEN CURDATE() AND CURDATE() + INTERVAL 7 DAY)     AS due_soon
                SQL)
            ->first();

        return [
            'children' => (int) $row->children,
            'registered_this_month' => (int) $row->registered_this_month,
            'need_assistance' => (int) $row->need_assistance,
            'severely_wasted' => (int) $row->severely_wasted,
            'wasted' => (int) $row->wasted,
            'measured_this_month' => (int) $row->measured_this_month,
            'overdue' => (int) $row->overdue,
            'due_soon' => (int) $row->due_soon,
        ];
    }

    /**
     * Children per latest status, in the statuses' display order (zero counts included).
     *
     * @return list<array{code: string, label: string, count: int}>
     */
    public function statusCounts(): array
    {
        $counts = $this->latest()->whereNotNull('s.status_code')->groupBy('s.status_code')
            ->pluck(DB::raw('COUNT(*)'), 's.status_code');

        return array_values(NutritionalStatus::orderBy('sort_order')->get(['code', 'label'])
            ->map(fn (NutritionalStatus $s) => ['code' => $s->code, 'label' => $s->label, 'count' => (int) ($counts[$s->code] ?? 0)])
            ->all());
    }

    /**
     * Children needing assistance at each of the last `$months` month-ends (dashboard trend).
     *
     * @return list<array{month: string, count: int}>
     */
    public function assistanceTrend(int $months = 6): array
    {
        return array_map(fn (array $m) => ['month' => $m['month'], 'count' => $m['need_assistance']], $this->monthlyTrend($months));
    }

    /**
     * Status mix at each of the last `$months` month-ends (the current month counts up to
     * today). A recursive CTE makes the month list; ROW_NUMBER() picks each child's latest
     * active measurement on or before that month-end; conditional aggregation counts statuses.
     *
     * @return list<array{month: string, SW: int, W: int, N: int, OW: int, OB: int, total: int, need_assistance: int}>
     */
    public function monthlyTrend(int $months): array
    {
        $rows = DB::select(<<<'SQL'
            WITH RECURSIVE months AS (
                SELECT LAST_DAY(CURDATE() - INTERVAL ? MONTH) AS month_end, 1 AS n
                UNION ALL
                SELECT LAST_DAY(month_end + INTERVAL 1 DAY), n + 1 FROM months WHERE n < ?
            ),
            ranked AS (
                SELECT mo.month_end, a.status_code, a.needs_assistance,
                       ROW_NUMBER() OVER (PARTITION BY mo.month_end, a.child_id ORDER BY a.measured_on DESC) AS rn
                  FROM months mo
                  JOIN vw_measurement_assessments a ON a.measured_on <= mo.month_end
                  JOIN children c  ON c.id = a.child_id AND c.deleted_at IS NULL
                  JOIN guardians g ON g.id = c.guardian_id
                 WHERE (? IS NULL OR g.barangay_id = ?)
            )
            SELECT DATE_FORMAT(mo.month_end, '%Y-%m')         AS month,
                   COALESCE(SUM(r.status_code = 'SW'), 0)     AS SW,
                   COALESCE(SUM(r.status_code = 'W'), 0)      AS W,
                   COALESCE(SUM(r.status_code = 'N'), 0)      AS N,
                   COALESCE(SUM(r.status_code = 'OW'), 0)     AS OW,
                   COALESCE(SUM(r.status_code = 'OB'), 0)     AS OB,
                   COUNT(r.status_code)                       AS total,
                   COALESCE(SUM(r.needs_assistance = 1), 0)   AS need_assistance
              FROM months mo
              LEFT JOIN ranked r ON r.month_end = mo.month_end AND r.rn = 1
             GROUP BY mo.month_end
             ORDER BY mo.month_end
            SQL, [$months - 1, $months, $this->barangayId, $this->barangayId]);

        return array_values(array_map(fn (stdClass $r) => [
            'month' => (string) $r->month,
            'SW' => (int) $r->SW,
            'W' => (int) $r->W,
            'N' => (int) $r->N,
            'OW' => (int) $r->OW,
            'OB' => (int) $r->OB,
            'total' => (int) $r->total,
            'need_assistance' => (int) $r->need_assistance,
        ], $rows));
    }

    /**
     * Per month: recoveries (SW/W → N at a check-up) and check-ups done on time. Both
     * compare each measurement with the child's previous one through the LAG() sequence.
     *
     * @return list<array{month: string, recoveries: int, checkups: int, on_time: int}>
     */
    public function checkupsByMonth(int $months): array
    {
        $rows = DB::select(<<<'SQL'
            WITH RECURSIVE months AS (
                SELECT DATE(DATE_FORMAT(CURDATE() - INTERVAL ? MONTH, '%Y-%m-01')) AS month_start, 1 AS n
                UNION ALL
                SELECT month_start + INTERVAL 1 MONTH, n + 1 FROM months WHERE n < ?
            ),
            SQL.self::SEQUENCE.<<<'SQL'

            SELECT DATE_FORMAT(mo.month_start, '%Y-%m')                                          AS month,
                   COALESCE(SUM(s.status_code = 'N' AND s.previous_code IN ('SW', 'W')), 0)      AS recoveries,
                   COUNT(s.previous_interval)                                                    AS checkups,
                   COALESCE(SUM(s.measured_on <= s.previous_on + INTERVAL s.previous_interval DAY), 0) AS on_time
              FROM months mo
              LEFT JOIN seq s ON s.measured_on >= mo.month_start AND s.measured_on < mo.month_start + INTERVAL 1 MONTH
             GROUP BY mo.month_start
             ORDER BY mo.month_start
            SQL, [$months - 1, $months, $this->barangayId, $this->barangayId]);

        return array_values(array_map(fn (stdClass $r) => [
            'month' => (string) $r->month,
            'recoveries' => (int) $r->recoveries,
            'checkups' => (int) $r->checkups,
            'on_time' => (int) $r->on_time,
        ], $rows));
    }

    /**
     * Each child's latest check-up compared with the one before (LAG): moved toward Normal,
     * stayed, or moved away. Children without two classified measurements are skipped.
     *
     * @return array{improved: int, same: int, worse: int}
     */
    public function statusChange(): array
    {
        [$latest, $previous] = [self::distance('status_code'), self::distance('previous_code')];

        $row = DB::selectOne('WITH '.self::SEQUENCE."
            SELECT COALESCE(SUM({$latest} < {$previous}), 0) AS improved,
                   COALESCE(SUM({$latest} = {$previous}), 0) AS same,
                   COALESCE(SUM({$latest} > {$previous}), 0) AS worse
              FROM seq
             WHERE recency = 1 AND status_code IS NOT NULL AND previous_code IS NOT NULL", [$this->barangayId, $this->barangayId]);

        return ['improved' => (int) $row->improved, 'same' => (int) $row->same, 'worse' => (int) $row->worse];
    }

    /**
     * Children whose latest check-up moved away from Normal, most recent first.
     *
     * @return list<array{id: int, name: string, previous: string, latest: string, measured_on: string}>
     */
    public function gotWorse(): array
    {
        $rows = DB::select('WITH '.self::SEQUENCE."
            SELECT c.id, CONCAT(c.first_name, ' ', c.last_name) AS name,
                   s.previous_code AS previous, s.status_code AS latest, s.measured_on
              FROM seq s
              JOIN children c ON c.id = s.child_id
             WHERE s.recency = 1 AND ".self::distance('s.status_code').' > '.self::distance('s.previous_code').'
             ORDER BY s.measured_on DESC, c.last_name', [$this->barangayId, $this->barangayId]);

        return array_values(array_map(fn (stdClass $r) => [
            'id' => (int) $r->id,
            'name' => (string) $r->name,
            'previous' => (string) $r->previous,
            'latest' => (string) $r->latest,
            'measured_on' => (string) $r->measured_on,
        ], $rows));
    }

    /**
     * Active children with no active measurement yet (NOT EXISTS), newest registration first.
     *
     * @return list<array{id: int, child_code: string, name: string, registered_on: string, registered_by: string|null}>
     */
    public function neverMeasured(): array
    {
        return array_values(DB::table('children', 'c')
            ->join('guardians as g', fn ($j) => $j->on('g.id', '=', 'c.guardian_id')->whereNull('g.deleted_at'))
            ->leftJoin('users as u', 'u.id', '=', 'c.registered_by')
            ->whereNull('c.deleted_at')
            ->whereNotExists(fn (Builder $q) => $q->selectRaw('1')->from('measurements as m')
                ->whereColumn('m.child_id', 'c.id')->whereNull('m.deleted_at'))
            ->when($this->barangayId !== null, fn (Builder $q) => $q->where('g.barangay_id', $this->barangayId))
            ->orderByDesc('c.created_at')
            ->get(['c.id', 'c.child_code', DB::raw("CONCAT(c.first_name, ' ', c.last_name) AS name"),
                DB::raw('DATE(c.created_at) AS registered_on'), 'u.name as registered_by'])
            ->map(fn (stdClass $r) => [
                'id' => (int) $r->id,
                'child_code' => (string) $r->child_code,
                'name' => (string) $r->name,
                'registered_on' => (string) $r->registered_on,
                'registered_by' => $r->registered_by,
            ])
            ->all());
    }

    /**
     * Children needing assistance per age group (age at the latest measurement) out of all
     * classified children in that group. Every group is returned, zeros included.
     *
     * @return list<array{group: string, need_assistance: int, children: int}>
     */
    public function needsAssistanceByAgeGroup(): array
    {
        $groups = ['0–23 months' => 0, '2–4 years' => 24, '5–8 years' => 60, '9–12 years' => 108];
        $counts = $this->latest()->whereNotNull('s.status_code')
            ->selectRaw('CASE WHEN s.age_months < 24 THEN 0 WHEN s.age_months < 60 THEN 24 WHEN s.age_months < 108 THEN 60 ELSE 108 END AS from_month')
            ->selectRaw('SUM(s.needs_assistance) AS need_assistance, COUNT(*) AS children')
            ->groupBy('from_month')
            ->get()->keyBy('from_month');

        return array_values(collect($groups)->map(fn (int $from, string $group) => [
            'group' => $group,
            'need_assistance' => (int) ($counts[$from]->need_assistance ?? 0),
            'children' => (int) ($counts[$from]->children ?? 0),
        ])->all());
    }

    /**
     * Active measurements recorded per week (weeks start Monday) over the last `$weeks` weeks.
     *
     * @return list<array{week: string, count: int}>
     */
    public function measurementsPerWeek(int $weeks = 8): array
    {
        $rows = DB::select(<<<'SQL'
            WITH RECURSIVE weeks AS (
                SELECT CURDATE() - INTERVAL WEEKDAY(CURDATE()) DAY - INTERVAL ? WEEK AS week_start, 1 AS n
                UNION ALL
                SELECT week_start + INTERVAL 1 WEEK, n + 1 FROM weeks WHERE n < ?
            )
            SELECT w.week_start AS week, COUNT(a.measurement_id) AS count
              FROM weeks w
              LEFT JOIN (
                    SELECT a.measurement_id, a.measured_on
                      FROM vw_measurement_assessments a
                      JOIN children c  ON c.id = a.child_id
                      JOIN guardians g ON g.id = c.guardian_id
                     WHERE (? IS NULL OR g.barangay_id = ?)
                   ) a ON a.measured_on >= w.week_start AND a.measured_on < w.week_start + INTERVAL 1 WEEK
             GROUP BY w.week_start
             ORDER BY w.week_start
            SQL, [$weeks - 1, $weeks, $this->barangayId, $this->barangayId]);

        return array_values(array_map(fn (stdClass $r) => ['week' => (string) $r->week, 'count' => (int) $r->count], $rows));
    }

    /**
     * Each served barangay (it has children or an active health worker; most of the 218
     * have neither) with its count per status, from vw_barangay_status_summary.
     *
     * @return list<array{id: int, name: string, children: int, sw: int, w: int, n: int, ow: int, ob: int, priority_children: int, overdue_followups: int, pct_needs_assistance: float|null}>
     */
    public function statusByBarangay(): array
    {
        return array_values(DB::table('vw_barangay_status_summary', 'v')
            ->where(fn ($q) => $q->where('v.children', '>', 0)->orWhereExists(fn ($e) => $e->from('users')
                ->whereColumn('users.barangay_id', 'v.barangay_id')->where('users.is_active', true)))
            ->orderBy('v.barangay')->get()
            ->map(fn (stdClass $b) => [
                'id' => (int) $b->barangay_id,
                'name' => (string) $b->barangay,
                'children' => (int) $b->children,
                'sw' => (int) $b->sw,
                'w' => (int) $b->w,
                'n' => (int) $b->n,
                'ow' => (int) $b->ow,
                'ob' => (int) $b->ob,
                'priority_children' => (int) $b->priority_children,
                'overdue_followups' => (int) $b->overdue_followups,
                'pct_needs_assistance' => $b->pct_needs_assistance === null ? null : (float) $b->pct_needs_assistance,
            ])
            ->all());
    }

    /**
     * Check-ups in the last 30 days that were on time: measured on or before the date the
     * previous measurement set (LAG over each child's measurements).
     *
     * @return array{checkups: int, on_time: int}
     */
    public function onTimeCheckups(): array
    {
        $row = DB::selectOne(<<<'SQL'
            WITH seq AS (
                SELECT a.measured_on,
                       LAG(a.measured_on)           OVER w AS previous_on,
                       LAG(a.checkup_interval_days) OVER w AS previous_interval
                  FROM vw_measurement_assessments a
                  JOIN children c  ON c.id = a.child_id
                  JOIN guardians g ON g.id = c.guardian_id
                 WHERE (? IS NULL OR g.barangay_id = ?)
                WINDOW w AS (PARTITION BY a.child_id ORDER BY a.measured_on)
            )
            SELECT COUNT(*)                                                         AS checkups,
                   COALESCE(SUM(measured_on <= previous_on + INTERVAL previous_interval DAY), 0) AS on_time
              FROM seq
             WHERE previous_interval IS NOT NULL
               AND measured_on >= CURDATE() - INTERVAL 30 DAY
            SQL, [$this->barangayId, $this->barangayId]);

        return ['checkups' => (int) $row->checkups, 'on_time' => (int) $row->on_time];
    }

    /**
     * Active measurements recorded this month per health worker (inactive accounts included, with 0).
     *
     * @return list<array{id: int, name: string, barangay: string|null, is_active: bool, measurements: int}>
     */
    public function healthWorkerActivity(): array
    {
        return array_values(DB::table('users', 'u')
            ->join('model_has_roles as mr', fn ($j) => $j->on('mr.model_id', '=', 'u.id')->where('mr.model_type', User::class))
            ->join('roles as r', fn ($j) => $j->on('r.id', '=', 'mr.role_id')->where('r.name', 'health_worker'))
            ->leftJoin('barangays as b', 'b.id', '=', 'u.barangay_id')
            ->leftJoin('measurements as m', fn ($j) => $j->on('m.recorded_by', '=', 'u.id')
                ->whereNull('m.deleted_at')
                ->whereRaw("m.measured_on >= DATE_FORMAT(CURDATE(), '%Y-%m-01')"))
            ->when($this->barangayId !== null, fn (Builder $q) => $q->where('u.barangay_id', $this->barangayId))
            ->groupBy('u.id', 'u.name', 'b.name', 'u.is_active')
            ->orderByDesc(DB::raw('COUNT(m.id)'))->orderBy('u.name')
            ->get(['u.id', 'u.name', 'b.name as barangay', 'u.is_active', DB::raw('COUNT(m.id) AS measurements')])
            ->map(fn (stdClass $r) => ['id' => (int) $r->id, 'name' => (string) $r->name, 'barangay' => $r->barangay, 'is_active' => (bool) $r->is_active, 'measurements' => (int) $r->measurements])
            ->all());
    }

    /** How far a status code is from Normal (0 = N, 1 = W/OW, 2 = SW/OB); "worse" = further away. */
    private static function distance(string $column): string
    {
        return "CASE {$column} WHEN 'N' THEN 0 WHEN 'W' THEN 1 WHEN 'OW' THEN 1 WHEN 'SW' THEN 2 WHEN 'OB' THEN 2 END";
    }

    /**
     * Children with a follow-up date, with the guardian and house line, and the days until
     * the next check-up (negative = late).
     */
    public function followUps(): Builder
    {
        return GuardianAddress::join($this->latest()->join('guardians as g', 'g.id', '=', 's.guardian_id'))
            ->whereNotNull('s.next_checkup_on')
            ->select([
                's.child_id as id', 's.first_name', 's.last_name', 's.sex', 's.age_months',
                DB::raw('TIMESTAMPDIFF(MONTH, s.birth_date, CURDATE()) AS age_months_now'),
                's.bmi', 's.status_code', 's.status_label', 's.measured_on', 's.next_checkup_on',
                DB::raw('DATEDIFF(s.next_checkup_on, CURDATE()) AS days_until'),
                DB::raw("CONCAT(g.first_name, ' ', g.last_name) AS guardian_name"), 'g.contact_number',
                DB::raw(GuardianAddress::SHORT.' AS address'),
            ]);
    }
}
