<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Support\Facades\DB;

/**
 * Guardian field rules, used both for a standalone guardian and a new guardian inside
 * the Register child form. Mirrors chk_guardians_contact, fk_guardians_purok_id and the
 * column lengths. Only the purok is posted: it gives the barangay and municipality.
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
            $prefix.'purok_id' => ['required', 'integer', self::activePurok(...)],
            $prefix.'address_line' => ['nullable', 'string', 'max:120'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function messages(string $prefix = ''): array
    {
        return [
            $prefix.'purok_id.required' => 'Select the purok.',
            $prefix.'contact_number.regex' => 'Use a mobile number like 09171234567.',
        ];
    }

    /**
     * The purok, its barangay and its municipality must all be active (the trigger
     * checks the purok; archived parents hide it from the pickers).
     *
     * @param  Closure(string): void  $fail
     */
    private static function activePurok(string $attribute, mixed $value, Closure $fail): void
    {
        $active = DB::table('puroks', 'p')
            ->join('barangays as b', 'b.id', '=', 'p.barangay_id')
            ->join('municipalities as m', 'm.id', '=', 'b.municipality_id')
            ->where('p.id', $value)
            ->whereNull(['p.deleted_at', 'b.deleted_at', 'm.deleted_at'])
            ->exists();

        if (! $active) {
            $fail('Choose an active purok.');
        }
    }
}
