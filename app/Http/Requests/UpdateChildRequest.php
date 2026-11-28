<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Mirrors trg_children_before_update (no future birth date).
 */
class UpdateChildRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('child'));
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            ...StoreChildRequest::childRules(),
            'birth_date' => ['required', 'date', 'before_or_equal:today'],
            'guardian_id' => ['required', StoreChildRequest::guardianInBarangay($this->user()->barangay_id)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['birth_date.before_or_equal' => 'Birth date cannot be in the future.'];
    }
}
