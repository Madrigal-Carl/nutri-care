<?php

namespace App\Http\Controllers;

use App\Support\ReportQueries;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

/**
 * Follow-ups: next check-up = last active measurement + the status's interval (from the view).
 * Tabs: overdue (date passed), week (today to 7 days ahead), later.
 */
class FollowUpController extends Controller
{
    private const TABS = ['overdue', 'week', 'later'];

    public function index(Request $request): Response
    {
        $reports = new ReportQueries($request->user()->barangay_id);
        $tab = in_array($request->query('tab'), self::TABS, true) ? $request->query('tab') : 'overdue';

        $counts = $reports->latest()->whereNotNull('s.next_checkup_on')->selectRaw(<<<'SQL'
            SUM(DATEDIFF(s.next_checkup_on, CURDATE()) < 0)            AS overdue,
            SUM(DATEDIFF(s.next_checkup_on, CURDATE()) BETWEEN 0 AND 7) AS week,
            SUM(DATEDIFF(s.next_checkup_on, CURDATE()) > 7)            AS later
            SQL)->first();

        $rows = $this->inTab($reports->followUps(), $tab)
            ->orderBy('s.next_checkup_on')->orderBy('s.last_name')
            ->get()
            ->map(fn (stdClass $row) => [...(array) $row, 'bmi' => (float) $row->bmi, 'days_until' => (int) $row->days_until]);

        return Inertia::render('follow-ups/index', [
            'tab' => $tab,
            'counts' => array_map(fn ($n) => (int) $n, (array) $counts),
            'rows' => $rows,
            'barangay' => $request->user()->barangay->name,
        ]);
    }

    private function inTab(Builder $query, string $tab): Builder
    {
        $days = DB::raw('DATEDIFF(s.next_checkup_on, CURDATE())');

        return match ($tab) {
            'overdue' => $query->where($days, '<', 0),
            'week' => $query->whereBetween($days, [0, 7]),
            'later' => $query->where($days, '>', 7),
            default => throw new \InvalidArgumentException("Unknown follow-up tab: {$tab}"),
        };
    }
}
