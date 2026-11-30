<?php

namespace App\Http\Controllers;

use App\Models\Barangay;
use App\Support\ReportQueries;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Reports for both roles. Health workers always see their own barangay; administrators
 * see every barangay and may narrow to one with ?barangay=.
 */
class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $barangay = $this->barangay($request);
        $reports = new ReportQueries($barangay?->id);
        $period = in_array($request->query('period'), ['ytd', '12'], true) ? $request->query('period') : '6';
        $months = match ($period) {
            'ytd' => (int) now()->format('n'),
            '12' => 12,
            default => 6,
        };
        $checkups = $reports->checkupsByMonth($months);

        return Inertia::render('reports/index', [
            'scope' => $barangay ? "Brgy. {$barangay->label()}" : 'All barangays',
            'period' => $period,
            'kpis' => [...$reports->kpis(), 'recovered' => array_sum(array_column($checkups, 'recoveries'))],
            'statuses' => $reports->statusCounts(),
            'trend' => $reports->monthlyTrend($months),
            'checkups' => $checkups,
            'recoveries' => array_map(fn (array $m) => ['month' => $m['month'], 'count' => $m['recoveries']], $checkups),
            'change' => $reports->statusChange(),
            'ageGroups' => $reports->needsAssistanceByAgeGroup(),
            'weekly' => $reports->measurementsPerWeek(),
            'lists' => [
                // vw_child_latest_status WHERE needs_assistance = 1 AND is_overdue = 1
                'overdue' => $reports->followUps()->where('s.needs_assistance', 1)->where('s.is_overdue', 1)
                    ->orderBy('s.next_checkup_on')->get()
                    ->map(fn (stdClass $r) => [
                        'id' => $r->id,
                        'name' => "{$r->first_name} {$r->last_name}",
                        'status_code' => $r->status_code,
                        'measured_on' => $r->measured_on,
                        'next_checkup_on' => $r->next_checkup_on,
                        'days_late' => -(int) $r->days_until,
                    ]),
                'never' => $reports->neverMeasured(),
                'worse' => $reports->gotWorse(),
            ],
            // Child profiles belong to health workers; administrators see names without links.
            'linkChildren' => $request->user()->can('manage children'),
            'byBarangay' => $request->user()->can('view all barangays') ? $reports->statusByBarangay() : null,
            'barangays' => $request->user()->can('view all barangays')
                ? Barangay::with('municipality')->orderBy('name')->get()->map(fn (Barangay $b) => ['value' => (string) $b->id, 'label' => $b->label()])
                : null,
        ]);
    }

    /** One CSV line per active child in scope, with the latest measurement and status. */
    public function export(Request $request): StreamedResponse
    {
        $barangay = $this->barangay($request);
        $rows = (new ReportQueries($barangay?->id))->latest()
            ->join('guardians as g', 'g.id', '=', 's.guardian_id')
            ->join('barangays as b', 'b.id', '=', 's.barangay_id')
            ->orderBy('b.name')->orderBy('s.last_name')->orderBy('s.first_name')
            ->get([
                's.child_code', 's.last_name', 's.first_name', 's.sex', 's.birth_date', 'b.name as barangay',
                DB::raw("CONCAT(g.first_name, ' ', g.last_name) AS guardian"), 'g.contact_number',
                's.measured_on', 's.age_months', 's.weight_kg', 's.height_cm', 's.bmi', 's.status_code', 's.status_label',
                's.needs_assistance', 's.next_checkup_on', 's.is_overdue',
            ]);

        $name = 'nutricare-'.($barangay ? str($barangay->name)->slug() : 'all-barangays').'-'.now()->toDateString().'.csv';

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');

            if ($out === false) {
                throw new \RuntimeException('Cannot open the CSV output stream.');
            }

            fputcsv($out, ['Child code', 'Last name', 'First name', 'Sex', 'Birth date', 'Barangay', 'Guardian', 'Contact number',
                'Last measured', 'Age at measurement (months)', 'Weight (kg)', 'Height (cm)', 'BMI', 'Status code', 'Status',
                'Needs assistance', 'Next check-up', 'Overdue'], escape: '');

            foreach ($rows as $r) {
                fputcsv($out, [$r->child_code, $r->last_name, $r->first_name, $r->sex, $r->birth_date, $r->barangay, $r->guardian,
                    $r->contact_number, $r->measured_on, $r->age_months, $r->weight_kg, $r->height_cm, $r->bmi, $r->status_code,
                    $r->status_label, $r->measured_on ? ($r->needs_assistance ? 'Yes' : 'No') : '', $r->next_checkup_on,
                    $r->measured_on ? ($r->is_overdue ? 'Yes' : 'No') : ''], escape: '');
            }

            fclose($out);
        }, $name, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** The barangay in scope: the worker's own, or the admin's ?barangay= choice (null = all). */
    private function barangay(Request $request): ?Barangay
    {
        $user = $request->user();

        if (! $user->can('view all barangays')) {
            return $user->barangay;
        }

        return $request->integer('barangay') ? Barangay::find($request->integer('barangay')) : null;
    }
}
