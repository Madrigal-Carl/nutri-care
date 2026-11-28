<?php

namespace App\Http\Requests;

/**
 * Guardian field rules, used both for a standalone guardian and a new guardian inside
 * the Register child form. Mirrors chk_guardians_contact and the column lengths.
 */
class GuardianRules
{
    /**
     * @return array<string, array<int, string>>
     */
    public static function rules(string $prefix = ''): array
    {
        return [
            $prefix.'first_name' => ['required', 'string', 'max:60'],
            $prefix.'last_name' => ['required', 'string', 'max:60'],
            $prefix.'contact_number' => ['nullable', 'regex:/^09[0-9]{9}$/'],
            $prefix.'address' => ['required', 'string', 'max:255'],
        ];
    }
}
