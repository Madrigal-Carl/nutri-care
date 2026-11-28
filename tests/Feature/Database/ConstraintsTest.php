<?php

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

describe('CHECK constraints', function () {
    it('rejects a weight outside 1 to 150 kg', function (float $weight) {
        $graph = seedChildGraph();

        expect(fn () => insertMeasurement($graph['child'], $graph['user'], ['weight_kg' => $weight]))
            ->toThrow(QueryException::class, 'chk_measurements_weight');
    })->with([0, 151]);

    it('rejects a height outside 40 to 200 cm', function (float $height) {
        $graph = seedChildGraph();

        expect(fn () => insertMeasurement($graph['child'], $graph['user'], ['height_cm' => $height]))
            ->toThrow(QueryException::class, 'chk_measurements_height');
    })->with([39, 201]);

    it('rejects a contact number that is not 09 followed by 9 digits', function (string $contact) {
        $barangay = insertBarangay();

        expect(fn () => insertGuardian($barangay, ['contact_number' => $contact]))
            ->toThrow(QueryException::class, 'chk_guardians_contact');
    })->with(['08123456789', '0912345678', '0917123456a']);

    it('accepts a valid contact number and a missing one', function () {
        $barangay = insertBarangay();

        insertGuardian($barangay, ['contact_number' => '09171234567']);
        insertGuardian($barangay, ['contact_number' => null]);

        expect(DB::table('guardians')->count())->toBe(2);
    });

    it('rejects a check-up interval outside 7 to 365 days', function () {
        DB::table('nutritional_statuses')->updateOrInsert(['code' => 'N'], ['id' => 3, 'label' => 'Normal', 'needs_assistance' => false, 'checkup_interval_days' => 90, 'sort_order' => 3]);

        expect(fn () => DB::table('nutritional_statuses')->where('code', 'N')->update(['checkup_interval_days' => 400]))
            ->toThrow(QueryException::class, 'chk_statuses_interval');
    });

    it('rejects WHO cut-offs that are not in increasing order', function () {
        upsertStandardRow();

        expect(fn () => DB::table('bmi_for_age_standards')
            ->where(['sex' => 'male', 'age_months' => 24])
            ->update(['low' => 25]))
            ->toThrow(QueryException::class, 'chk_standards_order');
    });

    it('rejects WHO cut-offs outside 5 to 40', function () {
        upsertStandardRow();

        expect(fn () => DB::table('bmi_for_age_standards')
            ->where(['sex' => 'male', 'age_months' => 24])
            ->update(['very_high' => 41]))
            ->toThrow(QueryException::class, 'chk_standards_range');
    });
});

describe('UNIQUE constraints', function () {
    it('rejects a duplicate child code', function () {
        $graph = seedChildGraph();

        expect(fn () => insertChild($graph['guardian'], $graph['user'], 'NC-2026-0001'))
            ->toThrow(QueryException::class, 'uq_children_code');
    });

    it('rejects two measurements for one child on the same day', function () {
        $graph = seedChildGraph();
        insertMeasurement($graph['child'], $graph['user']);

        expect(fn () => insertMeasurement($graph['child'], $graph['user']))
            ->toThrow(QueryException::class, 'uq_measurements_child_date');
    });

    it('rejects a duplicate barangay name within a municipality but allows it in another', function () {
        insertBarangay('Malbog', insertMunicipality('Boac'));
        insertBarangay('Malbog', insertMunicipality('Buenavista'));

        expect(fn () => insertBarangay('Malbog', insertMunicipality('Boac')))->toThrow(QueryException::class, 'uq_barangays_municipality_name');
    });

    it('rejects a duplicate municipality name and a duplicate purok name within a barangay', function () {
        insertMunicipality('Gasan');
        $barangay = insertBarangay();
        DB::table('puroks')->insert(['barangay_id' => $barangay, 'name' => 'Purok 1']);

        expect(fn () => DB::table('municipalities')->insert(['name' => 'Gasan']))->toThrow(QueryException::class, 'uq_municipalities_name')
            ->and(fn () => DB::table('puroks')->insert(['barangay_id' => $barangay, 'name' => 'Purok 1']))->toThrow(QueryException::class, 'uq_puroks_barangay_name');
    });

    it('rejects a duplicate user email', function () {
        insertUser(null, 'same@nutricare.test');

        expect(fn () => insertUser(null, 'same@nutricare.test'))->toThrow(QueryException::class, 'uq_users_email');
    });
});

describe('generated bmi column', function () {
    it('computes bmi as weight divided by height in metres squared, rounded to 2 decimals', function () {
        $graph = seedChildGraph();

        $id = insertMeasurement($graph['child'], $graph['user'], ['weight_kg' => 17.2, 'height_cm' => 116]);

        expect(DB::table('measurements')->where('id', $id)->value('bmi'))->toBe('12.78');
    });
});

describe('FK RESTRICT', function () {
    it('blocks hard-deleting a barangay that has guardians', function () {
        $barangay = insertBarangay();
        insertGuardian($barangay);

        expect(fn () => DB::table('barangays')->where('id', $barangay)->delete())
            ->toThrow(QueryException::class, 'fk_guardians_barangay_id');
    });

    it('blocks hard-deleting a purok that a guardian lives in, and a municipality with barangays', function () {
        $barangay = insertBarangay();
        insertGuardian($barangay);

        expect(fn () => DB::table('puroks')->where('barangay_id', $barangay)->delete())
            ->toThrow(QueryException::class, 'fk_guardians_purok_id')
            ->and(fn () => DB::table('municipalities')->delete())
            ->toThrow(QueryException::class, 'fk_barangays_municipality_id');
    });

    it('blocks hard-deleting a guardian who has children', function () {
        $graph = seedChildGraph();

        expect(fn () => DB::table('guardians')->where('id', $graph['guardian'])->delete())
            ->toThrow(QueryException::class, 'fk_children_guardian_id');
    });

    it('blocks hard-deleting a user who recorded measurements', function () {
        $barangay = insertBarangay();
        $registrar = insertUser($barangay, 'registrar@nutricare.test');
        $recorder = insertUser($barangay, 'recorder@nutricare.test');
        $child = insertChild(insertGuardian($barangay), $registrar);
        insertMeasurement($child, $recorder);

        expect(fn () => DB::table('users')->where('id', $recorder)->delete())
            ->toThrow(QueryException::class, 'fk_measurements_recorded_by');
    });

    it('cascades a hard-deleted child to its measurements', function () {
        $graph = seedChildGraph();
        insertMeasurement($graph['child'], $graph['user']);

        DB::table('children')->where('id', $graph['child'])->delete();

        expect(DB::table('measurements')->count())->toBe(0);
    });
});
