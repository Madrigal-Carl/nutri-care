<?php

namespace App\Models;

use App\Models\Concerns\ReadOnlyView;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Read-only: vw_measurement_assessments (each active measurement + age, BMI, status).
 *
 * @property int $measurement_id
 * @property int $child_id
 * @property int $recorded_by
 * @property Carbon $measured_on
 * @property string $weight_kg
 * @property string $height_cm
 * @property string $bmi
 * @property int $age_months
 * @property string|null $status_code
 * @property string|null $status_label
 * @property bool $needs_assistance
 * @property int|null $sort_order
 * @property int|null $checkup_interval_days
 */
#[Table(name: 'vw_measurement_assessments', key: 'measurement_id', timestamps: false)]
class MeasurementAssessment extends Model
{
    use ReadOnlyView;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['measured_on' => 'date', 'needs_assistance' => 'boolean', 'age_months' => 'integer'];
    }
}
