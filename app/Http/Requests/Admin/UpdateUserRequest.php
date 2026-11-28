<?php

namespace App\Http\Requests\Admin;

use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Unique;

/** Editing a health worker: same rules, and the email may stay its own. */
class UpdateUserRequest extends StoreUserRequest
{
    protected function uniqueEmail(): Unique
    {
        return Rule::unique('users', 'email')->ignore($this->route('user'));
    }
}
