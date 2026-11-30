<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Editing one WHO cut-off row. Mirrors chk_standards_range (5–40) and
 * chk_standards_order (strictly increasing); a reason is always required.
 */
class StandardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage who standards');
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $cutoff = ['required', 'numeric', 'decimal:0,2', 'between:5,40'];

        return [
            'severe_low' => $cutoff,
            'low' => [...$cutoff, 'gt:severe_low'],
            'high' => [...$cutoff, 'gt:low'],
            'very_high' => [...$cutoff, 'gt:high'],
            'change_note' => ['required', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $range = 'Enter a value between 5 and 40, up to 2 decimals.';

        $messages = [];

        foreach (['severe_low', 'low', 'high', 'very_high'] as $field) {
            foreach (['required', 'numeric', 'decimal', 'between'] as $rule) {
                $messages["{$field}.{$rule}"] = $range;
            }
        }

        return [
            ...$messages,
            'low.gt' => 'Must be higher than “Severely wasted below”.',
            'high.gt' => 'Must be higher than “Wasted below”.',
            'very_high.gt' => 'Must be higher than “Normal up to”.',
            'change_note.required' => 'Give a reason for the change.',
        ];
    }
}
