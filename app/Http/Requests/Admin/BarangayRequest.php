<?php

namespace App\Http\Requests\Admin;

use App\Models\Barangay;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Add or rename a barangay. Names are unique within the municipality across active and
 * archived rows (uq_barangays_municipality_name), so a clash with an archived one points to Restore.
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
            'municipality_id' => ['required', 'integer', Rule::exists('municipalities', 'id')->whereNull('deleted_at')],
            'name' => ['required', 'string', 'max:100', $this->uniqueName(...)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Enter the barangay name.',
            'municipality_id.required' => 'Select the municipality.',
            'municipality_id.exists' => 'Choose an active municipality.',
        ];
    }

    /**
     * @param  Closure(string): void  $fail
     */
    private function uniqueName(string $attribute, mixed $value, Closure $fail): void
    {
        $current = $this->route('barangay');
        $currentId = $current instanceof Barangay ? $current->id : null;
        $clash = Barangay::withTrashed()
            ->where('municipality_id', $this->integer('municipality_id'))
            ->where('name', trim((string) $value))
            ->when($currentId !== null, fn ($q) => $q->whereKeyNot($currentId))
            ->first();

        if ($clash !== null) {
            $fail($clash->trashed()
                ? "{$clash->name} is archived. Restore it from the Archived view instead of adding it again."
                : "{$clash->name} already exists in this municipality.");
        }
    }
}
