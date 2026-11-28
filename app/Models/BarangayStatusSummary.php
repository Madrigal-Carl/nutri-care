<?php

namespace App\Models;

use App\Models\Concerns\ReadOnlyView;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;

/**
 * Read-only: vw_barangay_status_summary (status counts per active barangay).
 *
 * @property int $barangay_id
 * @property string $barangay
 * @property int $children
 * @property int $sw
 * @property int $w
 * @property int $n
 * @property int $ow
 * @property int $ob
 * @property int $priority_children
 * @property int $overdue_followups
 * @property string|null $pct_needs_assistance
 */
#[Table(name: 'vw_barangay_status_summary', key: 'barangay_id', timestamps: false)]
class BarangayStatusSummary extends Model
{
    use ReadOnlyView;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return array_fill_keys(['children', 'sw', 'w', 'n', 'ow', 'ob', 'priority_children', 'overdue_followups'], 'integer');
    }
}
