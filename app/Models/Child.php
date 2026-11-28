<?php

namespace App\Models;

use Database\Factories\ChildFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $child_code
 * @property int $guardian_id
 * @property string $first_name
 * @property string|null $middle_name
 * @property string $last_name
 * @property string $sex
 * @property Carbon $birth_date
 * @property int $registered_by
 */
#[Fillable(['child_code', 'guardian_id', 'first_name', 'middle_name', 'last_name', 'sex', 'birth_date', 'registered_by'])]
class Child extends Model
{
    /** @use HasFactory<ChildFactory> */
    use HasFactory, SoftDeletes;

    /**
     * Next code in the NC-YYYY-NNNN sequence for the current year. Archived children
     * count, because UNIQUE still applies to them.
     */
    public static function nextCode(): string
    {
        $prefix = 'NC-'.now()->year.'-';
        $last = static::withTrashed()->where('child_code', 'like', $prefix.'%')->max('child_code');

        return $prefix.str_pad((string) ($last ? (int) substr($last, -4) + 1 : 1), 4, '0', STR_PAD_LEFT);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['birth_date' => 'date'];
    }

    /**
     * A child belongs to its guardian's barangay. Archived guardians count too,
     * so archived children stay listable under Records: Archived.
     *
     * @param  Builder<Child>  $query
     */
    #[Scope]
    protected function visibleTo(Builder $query, User $user): void
    {
        if (! $user->hasRole('admin')) {
            $query->whereIn('guardian_id', Guardian::withTrashed()->select('id')->where('barangay_id', $user->barangay_id));
        }
    }

    /** The barangay this child belongs to, through its (possibly archived) guardian. */
    public function barangayId(): ?int
    {
        return $this->guardian()->withTrashed()->value('barangay_id');
    }

    /** @return BelongsTo<Guardian, $this> */
    public function guardian(): BelongsTo
    {
        return $this->belongsTo(Guardian::class);
    }

    /** @return BelongsTo<User, $this> */
    public function registeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }

    /** @return HasMany<Measurement, $this> */
    public function measurements(): HasMany
    {
        return $this->hasMany(Measurement::class);
    }

    /** @return HasOne<ChildLatestStatus, $this> */
    public function latestStatus(): HasOne
    {
        return $this->hasOne(ChildLatestStatus::class, 'child_id');
    }
}
