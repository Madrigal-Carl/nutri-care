<?php

namespace App\Support;

use App\Models\NutritionalStatus;
use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Read-only queries for dashboards, follow-ups and reports. Everything reads the
 * views (vw_child_latest_status, vw_measurement_assessments), so statuses always
 * come from fn_classify_bmi() and archived records are already excluded.
 */
class ReportQueries
{
    /** Purok is the "Purok N" part of the guardian's free-text address. */
    public const PUROK = "REGEXP_SUBSTR(g.address, 'Purok [0-9]+')";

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

        return array_map(fn ($value) => (int) $value, (array) $row);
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

        return NutritionalStatus::orderBy('sort_order')->get(['code', 'label'])
            ->map(fn (NutritionalStatus $s) => ['code' => $s->code, 'label' => $s->label, 'count' => (int) ($counts[$s->code] ?? 0)])
            ->all();
    }

    /**
     * Children needing assistance at each of the last `$months` month-ends (the current
     * month counts up to today). A recursive CTE makes the month list; ROW_NUMBER() picks
     * each child's latest active measurement on or before that month-end.
     *
     * @return list<array{month: string, count: int}>
     */
    public function assistanceTrend(int $months = 6): array
    {
        $rows = DB::select(<<<'SQL'
            WITH RECURSIVE months AS (
                SELECT LAST_DAY(CURDATE() - INTERVAL ? MONTH) AS month_end, 1 AS n
                UNION ALL
                SELECT LAST_DAY(month_end + INTERVAL 1 DAY), n + 1 FROM months WHERE n < ?
            ),
            ranked AS (
                SELECT mo.month_end, a.needs_assistance,
                       ROW_NUMBER() OVER (PARTITION BY mo.month_end, a.child_id ORDER BY a.measured_on DESC) AS rn
                  FROM months mo
                  JOIN vw_measurement_assessments a ON a.measured_on <= mo.month_end
                  JOIN children c  ON c.id = a.child_id AND c.deleted_at IS NULL
                  JOIN guardians g ON g.id = c.guardian_id
                 WHERE (? IS NULL OR g.barangay_id = ?)
            )
            SELECT DATE_FORMAT(mo.month_end, '%Y-%m') AS month,
                   COUNT(r.month_end)                AS count
              FROM months mo
              LEFT JOIN ranked r ON r.month_end = mo.month_end AND r.rn = 1 AND r.needs_assistance = 1
             GROUP BY mo.month_end
             ORDER BY mo.month_end
            SQL, [$months - 1, $months, $this->barangayId, $this->barangayId]);

        return array_map(fn (object $r) => ['month' => $r->month, 'count' => (int) $r->count], $rows);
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
        return DB::table('users', 'u')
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
            ->map(fn (object $r) => ['id' => $r->id, 'name' => $r->name, 'barangay' => $r->barangay, 'is_active' => (bool) $r->is_active, 'measurements' => (int) $r->measurements])
            ->all();
    }

    /**
     * Children with a follow-up date, with the guardian and purok, and the days until
     * the next check-up (negative = late).
     */
    public function followUps(): Builder
    {
        return $this->latest()
            ->join('guardians as g', 'g.id', '=', 's.guardian_id')
            ->whereNotNull('s.next_checkup_on')
            ->select([
                's.child_id as id', 's.first_name', 's.last_name', 's.sex', 's.age_months',
                DB::raw('TIMESTAMPDIFF(MONTH, s.birth_date, CURDATE()) AS age_months_now'),
                's.bmi', 's.status_code', 's.status_label', 's.measured_on', 's.next_checkup_on',
                DB::raw('DATEDIFF(s.next_checkup_on, CURDATE()) AS days_until'),
                DB::raw("CONCAT(g.first_name, ' ', g.last_name) AS guardian_name"), 'g.contact_number',
                DB::raw(self::PUROK.' AS purok'),
            ]);
    }
}
