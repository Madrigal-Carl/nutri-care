<?php

namespace App\Http\Controllers;

use App\Support\ReportQueries;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

/** Health worker dashboard for their barangay. */
class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $reports = new ReportQueries($user->barangay_id);

        return Inertia::render('dashboard', [
            'barangay' => $user->barangay->name,
            'kpis' => $reports->kpis(),
            'statuses' => $reports->statusCounts(),
            'trend' => $reports->assistanceTrend(),
            // Priority children: latest status needs assistance (SW/W), most recently measured first.
            'priority' => $this->rows($reports->followUps()->where('s.needs_assistance', 1)->orderByDesc('s.measured_on')),
            'overdue' => $this->rows($reports->followUps()->where('s.is_overdue', 1)->orderBy('s.next_checkup_on')),
        ]);
    }

    /**
     * Top 4 rows for a dashboard card.
     *
     * @return list<array<string, mixed>>
     */
    private function rows(Builder $query): array
    {
        return array_values($query->limit(4)->get()->map(fn (stdClass $row) => [
            ...(array) $row,
            'bmi' => (float) $row->bmi,
            'days_late' => -(int) $row->days_until,
        ])->all());
    }
}
