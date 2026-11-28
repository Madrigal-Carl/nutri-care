<?php

namespace App\Http\Requests\Admin;

use App\Models\Barangay;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Add or rename a barangay. Names are unique across active and archived rows
 * (uq_barangays_name), so a clash with an archived one points to Restore.
 */
class BarangayRequest extends FormRequest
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
            'municipality' => ['required', 'string', 'max:100'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['name.required' => 'Enter the barangay name.'];
    }

    /**
     * @param  Closure(string): void  $fail
     */
    private function uniqueName(string $attribute, mixed $value, Closure $fail): void
    {
        $current = $this->route('barangay');
        $currentId = $current instanceof Barangay ? $current->id : null;
        $clash = Barangay::withTrashed()
            ->where('name', trim((string) $value))
            ->when($currentId !== null, fn ($q) => $q->whereKeyNot($currentId))
            ->first();

        if ($clash !== null) {
            $fail($clash->trashed()
                ? "{$clash->name} is archived. Restore it from the Archived view instead of adding it again."
                : "A barangay named {$clash->name} already exists.");
        }
    }
}
