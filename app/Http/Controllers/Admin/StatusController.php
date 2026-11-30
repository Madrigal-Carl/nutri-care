<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StatusRequest;
use App\Models\NutritionalStatus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** The five nutritional statuses: label, priority flag and check-up interval. No add or archive. */
class StatusController extends Controller
{
    public function index(Request $request): Response
    {
        $priority = $request->query('priority');

        return Inertia::render('admin/statuses/index', [
            'statuses' => NutritionalStatus::orderBy('sort_order')
                ->when(in_array($priority, ['yes', 'no'], true), fn ($q) => $q->where('needs_assistance', $priority === 'yes'))
                ->get(['id', 'code', 'label', 'needs_assistance', 'checkup_interval_days']),
            'facets' => [
                'yes' => NutritionalStatus::where('needs_assistance', true)->count(),
                'no' => NutritionalStatus::where('needs_assistance', false)->count(),
            ],
        ]);
    }

    public function update(StatusRequest $request, NutritionalStatus $status): RedirectResponse
    {
        $status->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$status->code} updated. Follow-up dates use the new interval now."]);

        return back();
    }
}
