<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ReportQueries;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Municipal Nutrition Office overview across all active barangays. */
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
            'barangays' => $city->statusByBarangay(),
            'onTime' => $city->onTimeCheckups(),
            'workers' => $city->healthWorkerActivity(),
        ]);
    }
}
