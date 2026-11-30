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
 * @property int $residence_barangay_id
 * @property string|null $address_line
 * @property int $barangay_id
 */
#[Fillable(['first_name', 'last_name', 'contact_number', 'residence_barangay_id', 'address_line', 'barangay_id'])]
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

    /**
     * The barangay the guardian lives in (may differ from the one managing the record).
     *
     * @return BelongsTo<Barangay, $this>
     */
    public function residenceBarangay(): BelongsTo
    {
        return $this->belongsTo(Barangay::class, 'residence_barangay_id')->withTrashed();
    }

    /** "House 12, Brgy. Murallon, Boac": barangay and municipality come from the barangay row. */
    public function address(): string
    {
        $barangay = $this->residenceBarangay;

        return collect([$this->address_line, "Brgy. {$barangay->name}", $barangay->municipality->name])
            ->filter()->join(', ');
    }

    /** @return HasMany<Child, $this> */
    public function children(): HasMany
    {
        return $this->hasMany(Child::class);
    }
}
