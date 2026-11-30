<?php

namespace App\Http\Requests;

use App\Models\Measurement;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Validator;

/**
 * Saving a measurement (create and edit): the preview rules plus notes and the
 * one-measurement-per-child-per-day rule (uq_measurements_child_date), checked
 * against archived rows too so the message can point to Restore.
 */
class StoreMeasurementRequest extends PreviewMeasurementRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [...parent::rules(), 'notes' => ['nullable', 'string', 'max:255']];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [...parent::after(), function (Validator $validator): void {
            $child = $this->child();

            if ($child === null || $validator->errors()->has('measured_on')) {
                return;
            }

            $current = $this->route('measurement');
            $currentId = $current instanceof Measurement ? $current->id : null;
            $existing = Measurement::withTrashed()
                ->where('child_id', $child->id)
                ->where('measured_on', $this->input('measured_on'))
                ->when($currentId !== null, fn ($q) => $q->whereKeyNot($currentId))
                ->first();

            if ($existing !== null) {
                $validator->errors()->add('measured_on', $existing->trashed()
                    ? 'An archived measurement exists on this date. Restore it from the child’s profile instead.'
                    : 'This child already has a measurement on this date. Edit it from the child’s profile instead.');
            }
        }];
    }
}
