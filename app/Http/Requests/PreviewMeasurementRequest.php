<?php

namespace App\Http\Requests;

use App\Models\Child;
use App\Models\Measurement;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Validator;

/**
 * Measurement inputs, mirroring the measurements CHECK constraints and trigger rules,
 * so half-typed values get field errors instead of reaching SQL (no division by zero).
 */
class PreviewMeasurementRequest extends FormRequest
{
    private ?Child $resolvedChild = null;

    public function authorize(): bool
    {
        $child = $this->child();

        // Unknown child: let validation report it; otherwise the child must be in the worker's barangay.
        return $child === null
            ? $this->user()->can('record measurements')
            : $this->user()->can('measure', $child);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // On update the child comes from the measurement and can't change.
            'child_id' => $this->route('measurement') ? ['prohibited'] : ['required', 'integer', 'exists:children,id,deleted_at,NULL'],
            'measured_on' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'weight_kg' => ['required', 'numeric', 'decimal:0,2', 'between:1,150'],
            'height_cm' => ['required', 'numeric', 'decimal:0,1', 'between:40,200'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $weight = 'Enter a weight between 1 and 150 kg, up to 2 decimals.';
        $height = 'Enter a height between 40 and 200 cm, up to 1 decimal.';

        return [
            'child_id.required' => 'Select a child.',
            'measured_on.before_or_equal' => 'Measurement date cannot be in the future.',
            'weight_kg.*' => $weight,
            'height_cm.*' => $height,
        ];
    }

    /**
     * Age rules use MySQL's TIMESTAMPDIFF so they match the trigger and the views exactly.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [function (Validator $validator): void {
            $child = $this->child();

            if ($child === null || $validator->errors()->has('measured_on')) {
                return;
            }

            $months = DB::selectOne('SELECT TIMESTAMPDIFF(MONTH, ?, ?) AS months', [
                $child->birth_date->toDateString(), $this->input('measured_on'),
            ])->months;

            if ($months < 0 || $this->input('measured_on') < $child->birth_date->toDateString()) {
                $validator->errors()->add('measured_on', 'Measurement date cannot be before the birth date.');
            } elseif ($months > 144) {
                $validator->errors()->add('measured_on', 'Child is older than 12 years on this date.');
            }
        }];
    }

    /**
     * The measured child: from the route measurement on update, else from child_id.
     */
    public function child(): ?Child
    {
        $measurement = $this->route('measurement');

        if ($measurement instanceof Measurement) {
            return $this->resolvedChild ??= $measurement->child()->withTrashed()->first();
        }

        $id = $this->input('child_id');

        return $this->resolvedChild ??= is_numeric($id) ? Child::find($id) : null;
    }
}
