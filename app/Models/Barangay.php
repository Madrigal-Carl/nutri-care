<?php

namespace App\Models;

use Database\Factories\BarangayFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string $name
 * @property int $municipality_id
 * @property-read int|null $residents_count Active guardians living there, when loaded via withCount('residents').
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

    /** "Malbog, Boac": names repeat across towns, so pickers show the municipality too. */
    public function label(): string
    {
        return "{$this->name}, {$this->municipality->name}";
    }

    /**
     * Active guardians living in this barangay (their record may belong to another barangay).
     *
     * @return HasMany<Guardian, $this>
     */
    public function residents(): HasMany
    {
        return $this->hasMany(Guardian::class, 'residence_barangay_id');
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
