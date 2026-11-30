<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Support\Facades\DB;

/**
 * Guardian field rules, used both for a standalone guardian and a new guardian inside
 * the Register child form. Mirrors chk_guardians_contact, fk_guardians_residence_barangay_id
 * and the column lengths. Only the barangay is posted: it gives the municipality.
 */
class GuardianRules
{
    /**
     * @return array<string, array<int, mixed>>
     */
    public static function rules(string $prefix = ''): array
    {
        return [
            $prefix.'first_name' => ['required', 'string', 'max:60'],
            $prefix.'last_name' => ['required', 'string', 'max:60'],
            $prefix.'contact_number' => ['nullable', 'regex:/^09[0-9]{9}$/'],
            $prefix.'residence_barangay_id' => ['required', 'integer', self::activeBarangay(...)],
            $prefix.'address_line' => ['nullable', 'string', 'max:120'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function messages(string $prefix = ''): array
    {
        return [
            $prefix.'residence_barangay_id.required' => 'Select the barangay.',
            $prefix.'contact_number.regex' => 'Use a mobile number like 09171234567.',
        ];
    }

    /**
     * The barangay and its municipality must both be active (the trigger checks the
     * barangay; an archived municipality hides its barangays from the pickers).
     *
     * @param  Closure(string): void  $fail
     */
    private static function activeBarangay(string $attribute, mixed $value, Closure $fail): void
    {
        $active = DB::table('barangays', 'b')
            ->join('municipalities as m', 'm.id', '=', 'b.municipality_id')
            ->where('b.id', $value)
            ->whereNull(['b.deleted_at', 'm.deleted_at'])
            ->exists();

        if (! $active) {
            $fail('Choose an active barangay.');
        }
    }
}
