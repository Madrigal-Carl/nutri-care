<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * The five status codes. Codes are fixed; label, needs_assistance and interval are editable.
 *
 * @property int $id
 * @property string $code
 * @property string $label
 * @property bool $needs_assistance
 * @property int $checkup_interval_days
 * @property int $sort_order
 */
#[Fillable(['label', 'needs_assistance', 'checkup_interval_days'])]
class NutritionalStatus extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['needs_assistance' => 'boolean'];
    }
}
