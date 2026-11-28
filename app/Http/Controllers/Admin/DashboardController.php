<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ReportQueries;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** City Nutrition Office overview across all active barangays. */
class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $city = new ReportQueries;
        $workers = User::role('health_worker');

        return Inertia::render('admin/dashboard', [
            'kpis' => [
                ...$city->kpis(),
                'barangays' => DB::table('barangays')->whereNull('deleted_at')->count(),
                'workers_active' => (clone $workers)->where('is_active', true)->count(),
                'workers_total' => (clone $workers)->count(),
                'measurements_this_month' => DB::table('vw_measurement_assessments')
                    ->whereRaw("measured_on >= DATE_FORMAT(CURDATE(), '%Y-%m-01')")->count(),
            ],
            // vw_barangay_status_summary: one row per active barangay (SUM(CASE…) per status).
            'barangays' => DB::table('vw_barangay_status_summary')->orderBy('barangay')->get()
                ->map(fn (object $b) => [
                    'id' => $b->barangay_id,
                    'name' => $b->barangay,
                    ...collect(['children', 'sw', 'w', 'n', 'ow', 'ob', 'priority_children', 'overdue_followups'])
                        ->mapWithKeys(fn (string $key) => [$key => (int) $b->{$key}]),
                    'pct_needs_assistance' => $b->pct_needs_assistance === null ? null : (float) $b->pct_needs_assistance,
                ]),
            'onTime' => $city->onTimeCheckups(),
            'workers' => $city->healthWorkerActivity(),
        ]);
    }
}
