<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Unique;

/**
 * A health worker account. The role is fixed; every health worker belongs to one
 * active barangay (mirrors fk_users_barangay_id plus the archive rule).
 */
class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage users');
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', $this->uniqueEmail()],
            'barangay_id' => ['required', 'integer', Rule::exists('barangays', 'id')->whereNull('deleted_at')],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.unique' => 'An account with this email already exists.',
            'barangay_id.required' => 'Select a barangay.',
            'barangay_id.exists' => 'Select an active barangay.',
        ];
    }

    protected function uniqueEmail(): Unique
    {
        return Rule::unique('users', 'email');
    }
}
