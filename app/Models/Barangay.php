<?php

namespace App\Models;

use Database\Factories\BarangayFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string $name
 * @property int $municipality_id
 * @property-read int|null $residents_count Active guardians living in its puroks, when loaded via withCount('residents').
 * @property-read int|null $puroks_count Active puroks, when loaded via withCount('puroks').
 * @property-read int|null $health_workers_count Active health workers, when loaded via withCount('users as health_workers_count').
 */
#[Fillable(['municipality_id', 'name'])]
class Barangay extends Model
{
    /** @use HasFactory<BarangayFactory> */
    use HasFactory, SoftDeletes;

    /** @return BelongsTo<Municipality, $this> */
    public function municipality(): BelongsTo
    {
        return $this->belongsTo(Municipality::class)->withTrashed();
    }

    /** @return HasMany<Purok, $this> */
    public function puroks(): HasMany
    {
        return $this->hasMany(Purok::class);
    }

    /** "Malbog, Boac": names repeat across towns, so pickers show the municipality too. */
    public function label(): string
    {
        return "{$this->name}, {$this->municipality->name}";
    }

    /**
     * Active guardians living in this barangay's puroks (their record may belong to another barangay).
     *
     * @return HasManyThrough<Guardian, Purok, $this>
     */
    public function residents(): HasManyThrough
    {
        return $this->hasManyThrough(Guardian::class, Purok::class);
    }

    /** @return HasMany<Guardian, $this> */
    public function guardians(): HasMany
    {
        return $this->hasMany(Guardian::class);
    }

    /** @return HasMany<User, $this> */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
