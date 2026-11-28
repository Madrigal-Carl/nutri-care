<?php

namespace App\Models;

use Database\Factories\GuardianFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string $first_name
 * @property string $last_name
 * @property string|null $contact_number
 * @property int $purok_id
 * @property string|null $address_line
 * @property int $barangay_id
 */
#[Fillable(['first_name', 'last_name', 'contact_number', 'purok_id', 'address_line', 'barangay_id'])]
class Guardian extends Model
{
    /** @use HasFactory<GuardianFactory> */
    use HasFactory, SoftDeletes;

    /**
     * Health workers see only their own barangay; admins are not filtered.
     *
     * @param  Builder<Guardian>  $query
     */
    #[Scope]
    protected function visibleTo(Builder $query, User $user): void
    {
        if (! $user->hasRole('admin')) {
            $query->where('barangay_id', $user->barangay_id);
        }
    }

    /** @return BelongsTo<Barangay, $this> */
    public function barangay(): BelongsTo
    {
        return $this->belongsTo(Barangay::class);
    }

    /** @return BelongsTo<Purok, $this> */
    public function purok(): BelongsTo
    {
        return $this->belongsTo(Purok::class)->withTrashed();
    }

    /** "House 12, Purok 2, Brgy. Murallon, Boac": built from the purok, never stored as text. */
    public function address(): string
    {
        $purok = $this->purok;

        return collect([$this->address_line, $purok->name, "Brgy. {$purok->barangay->name}", $purok->barangay->municipality->name])
            ->filter()->join(', ');
    }

    /** @return HasMany<Child, $this> */
    public function children(): HasMany
    {
        return $this->hasMany(Child::class);
    }
}
