<?php

use Illuminate\Support\Facades\DB;

function classify(string $sex, int $ageMonths, float $bmi): ?string
{
    return DB::selectOne('SELECT fn_classify_bmi(?, ?, ?) AS code', [$sex, $ageMonths, $bmi])->code;
}

/**
 * Official WHO cut-offs (severe_low, low, high, very_high) from database/data/who,
 * rounded to the DECIMAL(5,2) the table stores.
 */
dataset('who rows', [
    'boy 24 months (2006: +2/+3 SD)' => ['male', 24, [12.90, 13.80, 18.90, 20.60]],
    'girl 24 months (2006: +2/+3 SD)' => ['female', 24, [12.40, 13.30, 18.70, 20.60]],
    'boy 96 months (2007: +1/+2 SD)' => ['male', 96, [12.39, 13.30, 17.44, 19.68]],
    'girl 96 months (2007: +1/+2 SD)' => ['female', 96, [11.88, 12.88, 17.73, 20.56]],
]);

it('classifies a BMI just below and at each cut-off', function (string $sex, int $age, array $cutoffs) {
    upsertStandardRow($sex, $age, $cutoffs);
    [$severeLow, $low, $high, $veryHigh] = $cutoffs;

    expect([
        classify($sex, $age, $severeLow - 0.01),
        classify($sex, $age, $severeLow),
        classify($sex, $age, $low - 0.01),
        classify($sex, $age, $low),
        classify($sex, $age, $high),
        classify($sex, $age, $high + 0.01),
        classify($sex, $age, $veryHigh),
        classify($sex, $age, $veryHigh + 0.01),
    ])->toBe(['SW', 'W', 'W', 'N', 'N', 'OW', 'OW', 'OB']);
})->with('who rows');

it('returns null for an age outside 0 to 144 months', function () {
    upsertStandardRow();

    expect(classify('male', 145, 15.0))->toBeNull();
});

it('uses an edited cut-off immediately because status is never stored', function () {
    upsertStandardRow('male', 24, [12.90, 13.80, 18.90, 20.60]);
    expect(classify('male', 24, 13.5))->toBe('W');

    upsertStandardRow('male', 24, [12.90, 13.40, 18.90, 20.60]);

    expect(classify('male', 24, 13.5))->toBe('N');
});
