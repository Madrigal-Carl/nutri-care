<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;

/**
 * WHO BMI-for-age cut-offs. A row is "Modified" when updated_by is set.
 *
 * @property int $id
 * @property string $sex
 * @property int $age_months
 * @property string $severe_low
 * @property string $low
 * @property string $high
 * @property string $very_high
 * @property string $source
 * @property int|null $updated_by
 * @property string|null $change_note
 */
#[Fillable(['severe_low', 'low', 'high', 'very_high', 'updated_by', 'change_note'])]
class BmiForAgeStandard extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['severe_low' => 'float', 'low' => 'float', 'high' => 'float', 'very_high' => 'float'];
    }

    /**
     * The official WHO rows read from database/data/who (see SOURCES.md): 290 rows.
     * 0-60 months use the 2006 standards (+2/+3 SD); 61-144 the 2007 reference (+1/+2 SD).
     *
     * @return Collection<int, array{sex: string, age_months: int, severe_low: string, low: string, high: string, very_high: string, source: string}>
     */
    public static function whoDefaults(): Collection
    {
        $rows = collect();

        foreach (['male' => 'boys', 'female' => 'girls'] as $sex => $file) {
            foreach (['0_60' => 'WHO 2006 Child Growth Standards', '61_144' => 'WHO 2007 Growth Reference'] as $range => $source) {
                $path = database_path("data/who/bfa_{$file}_{$range}.csv");
                $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

                if ($lines === false || $lines === []) {
                    throw new \RuntimeException("Missing or empty WHO table: {$path}");
                }

                $header = str_getcsv(array_shift($lines), escape: '');

                foreach ($lines as $line) {
                    $sd = array_combine($header, str_getcsv($line, escape: ''));
                    $underFive = (int) $sd['age_months'] <= 60;

                    $rows->push([
                        'sex' => $sex,
                        'age_months' => (int) $sd['age_months'],
                        'severe_low' => $sd['SD3neg'],
                        'low' => $sd['SD2neg'],
                        'high' => $underFive ? $sd['SD2'] : $sd['SD1'],
                        'very_high' => $underFive ? $sd['SD3'] : $sd['SD2'],
                        'source' => $source,
                    ]);
                }
            }
        }

        return $rows;
    }

    /**
     * Writes the official WHO values back for all 290 rows (or only the given sex/age rows)
     * and clears who changed them. Used by the seeder and by "Restore all WHO defaults".
     *
     * @param  array{sex: string, age_months: int}|null  $only
     */
    public static function restoreWhoDefaults(?array $only = null): void
    {
        $rows = static::whoDefaults()
            ->when($only !== null, fn (Collection $rows) => $rows->where('sex', $only['sex'])->where('age_months', $only['age_months']))
            ->map(fn (array $row) => $row + ['updated_by' => null, 'change_note' => null])
            ->values()
            ->all();

        static::upsert($rows, ['sex', 'age_months'], ['severe_low', 'low', 'high', 'very_high', 'source', 'updated_by', 'change_note']);
    }

    /** @return BelongsTo<User, $this> */
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
