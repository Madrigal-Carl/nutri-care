<?php

use Illuminate\Support\Facades\File;

test('the data dictionary documents every domain column and the schema objects', function () {
    $output = 'storage/framework/testing-data-dictionary.md';

    $this->artisan('nutricare:data-dictionary', ['--output' => $output])->assertSuccessful();

    $markdown = File::get(base_path($output));
    File::delete(base_path($output));

    expect($markdown)
        ->toContain('### `children`')
        ->toContain('FK → guardians.id')
        ->toContain('`fk_measurements_child_id`: FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE')
        ->toContain('`chk_measurements_weight`: CHECK')
        ->toContain('GENERATED:')
        ->toContain('`trg_')
        ->toContain('### `vw_measurement_assessments`')
        ->toContain('`fn_classify_bmi(p_sex');
});
