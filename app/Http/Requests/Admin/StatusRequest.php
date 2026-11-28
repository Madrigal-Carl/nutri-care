<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Status settings. The code is fixed (fn_classify_bmi() returns it); the interval
 * mirrors chk_statuses_interval.
 */
class StatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage status settings');
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'code' => ['prohibited'],
            'label' => ['required', 'string', 'max:50'],
            'needs_assistance' => ['required', 'boolean'],
            'checkup_interval_days' => ['required', 'integer', 'between:7,365'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.prohibited' => 'Status codes are fixed and can’t be changed.',
            'checkup_interval_days.*' => 'Enter a number of days between 7 and 365.',
        ];
    }
}
