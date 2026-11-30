<?php

namespace App\Models;

use App\Models\Concerns\ReadOnlyView;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Read-only: vw_child_latest_status (one row per active child, latest status, follow-up).
 *
 * @property int $child_id
 * @property string $child_code
 * @property string $first_name
 * @property string|null $middle_name
 * @property string $last_name
 * @property string $sex
 * @property Carbon $birth_date
 * @property int $guardian_id
 * @property int $barangay_id
 * @property int|null $measurement_id
 * @property Carbon|null $measured_on
 * @property string|null $bmi
 * @property int|null $age_months
 * @property string|null $status_code
 * @property string|null $status_label
 * @property bool $needs_assistance
 * @property Carbon|null $next_checkup_on
 * @property bool $is_overdue
 */
#[Table(name: 'vw_child_latest_status', key: 'child_id', timestamps: false)]
class ChildLatestStatus extends Model
{
    use ReadOnlyView;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'birth_date' => 'date:Y-m-d',
            'measured_on' => 'date:Y-m-d',
            'next_checkup_on' => 'date:Y-m-d',
            'weight_kg' => 'float',
            'height_cm' => 'float',
            'bmi' => 'float',
            'needs_assistance' => 'boolean',
            'is_overdue' => 'boolean',
            'age_months' => 'integer',
        ];
    }

    /**
     * Health workers see only their own barangay; admins are not filtered.
     *
     * @param  Builder<ChildLatestStatus>  $query
     */
    #[Scope]
    protected function visibleTo(Builder $query, User $user): void
    {
        if (! $user->hasRole('admin')) {
            $query->where('barangay_id', $user->barangay_id);
        }
    }

    /** @return BelongsTo<Guardian, $this> */
    public function guardian(): BelongsTo
    {
        return $this->belongsTo(Guardian::class);
    }
}
