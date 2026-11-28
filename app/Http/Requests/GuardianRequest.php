<?php

namespace App\Http\Requests;

use App\Models\Guardian;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Add and edit guardian (same fields). The barangay is always the health worker's own.
 */
class GuardianRequest extends FormRequest
{
    public function authorize(): bool
    {
        $guardian = $this->route('guardian');

        return $guardian instanceof Guardian
            ? $this->user()->can('update', $guardian)
            : $this->user()->can('create', Guardian::class);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return GuardianRules::rules();
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['contact_number.regex' => 'Use a mobile number like 09171234567.'];
    }
}
