<?php

namespace App\Http\Requests;

use App\Models\Child;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Mirrors the database rules: trg_children_before_insert (no future birth date, at most
 * 144 months old) and chk_guardians_contact (09 + 9 digits).
 */
class StoreChildRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Child::class);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            ...self::childRules(),
            // TIMESTAMPDIFF(MONTH) floors, so 144 months and 30 days is still 144.
            'birth_date' => ['required', 'date', 'before_or_equal:today', 'after:'.now()->subMonths(145)->toDateString()],
            'guardian_mode' => ['required', Rule::in(['existing', 'new'])],
            'guardian_id' => ['exclude_unless:guardian_mode,existing', 'required', self::guardianInBarangay($this->user()->barangay_id)],
            'guardian' => ['exclude_unless:guardian_mode,new', 'required', 'array'],
            ...array_map(fn (array $rules) => ['exclude_unless:guardian_mode,new', ...$rules], GuardianRules::rules('guardian.')),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'birth_date.before_or_equal' => 'Birth date cannot be in the future.',
            'birth_date.after' => 'Child must be 12 years old or younger at registration.',
            'guardian_id.required' => 'Select a guardian.',
            'guardian.contact_number.regex' => 'Use a mobile number like 09171234567.',
        ];
    }

    /**
     * Name and sex rules shared with UpdateChildRequest.
     *
     * @return array<string, array<int, mixed>>
     */
    public static function childRules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:60'],
            'middle_name' => ['nullable', 'string', 'max:60'],
            'last_name' => ['required', 'string', 'max:60'],
            'sex' => ['required', Rule::in(['male', 'female'])],
        ];
    }

    /** An active guardian of the health worker's own barangay. */
    public static function guardianInBarangay(?int $barangayId): mixed
    {
        return Rule::exists('guardians', 'id')->where('barangay_id', $barangayId)->whereNull('deleted_at');
    }
}
