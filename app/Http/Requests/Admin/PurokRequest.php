<?php

namespace App\Http\Requests\Admin;

use App\Models\Purok;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;

/**
 * Add or rename a purok. The barangay is chosen when adding and fixed after that, so
 * renaming never moves guardians to another barangay. Names are unique within the
 * barangay across active and archived rows (uq_puroks_barangay_name).
 */
class PurokRequest extends FormRequest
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
            'barangay_id' => $this->current() === null ? ['required', 'integer', $this->activeBarangay(...)] : ['exclude'],
            'name' => ['required', 'string', 'max:60', $this->uniqueName(...)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Enter the purok name.',
            'barangay_id.required' => 'Select the barangay.',
        ];
    }

    private function current(): ?Purok
    {
        $current = $this->route('purok');

        return $current instanceof Purok ? $current : null;
    }

    /**
     * @param  Closure(string): void  $fail
     */
    private function activeBarangay(string $attribute, mixed $value, Closure $fail): void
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

    /**
     * @param  Closure(string): void  $fail
     */
    private function uniqueName(string $attribute, mixed $value, Closure $fail): void
    {
        $current = $this->current();
        $clash = Purok::withTrashed()
            ->where('barangay_id', $current !== null ? $current->barangay_id : $this->integer('barangay_id'))
            ->where('name', trim((string) $value))
            ->when($current !== null, fn ($q) => $q->whereKeyNot($current?->id))
            ->first();

        if ($clash !== null) {
            $fail($clash->trashed()
                ? "{$clash->name} is archived. Restore it from the Archived view instead of adding it again."
                : "{$clash->name} already exists in this barangay.");
        }
    }
}
