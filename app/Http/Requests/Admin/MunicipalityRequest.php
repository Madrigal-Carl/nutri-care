<?php

namespace App\Http\Requests\Admin;

use App\Models\Municipality;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Add or rename a municipality of Marinduque. Names are unique across active and
 * archived rows (uq_municipalities_name), so a clash with an archived one points to Restore.
 */
class MunicipalityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage barangays');
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100', $this->uniqueName(...)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['name.required' => 'Enter the municipality name.'];
    }

    /**
     * @param  Closure(string): void  $fail
     */
    private function uniqueName(string $attribute, mixed $value, Closure $fail): void
    {
        $current = $this->route('municipality');
        $currentId = $current instanceof Municipality ? $current->id : null;
        $clash = Municipality::withTrashed()
            ->where('name', trim((string) $value))
            ->when($currentId !== null, fn ($q) => $q->whereKeyNot($currentId))
            ->first();

        if ($clash !== null) {
            $fail($clash->trashed()
                ? "{$clash->name} is archived. Restore it from the Archived view instead of adding it again."
                : "A municipality named {$clash->name} already exists.");
        }
    }
}
