<?php

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

describe('trg_children_before_insert / before_update', function () {
    it('rejects a child born in the future', function () {
        $barangay = insertBarangay();
        $user = insertUser($barangay);
        $guardian = insertGuardian($barangay);

        expect(fn () => insertChild($guardian, $user, overrides: ['birth_date' => now()->addDay()->toDateString()]))
            ->toThrow(QueryException::class, 'Birth date cannot be in the future.');
    });

    it('rejects a child older than 144 months at registration', function () {
        $barangay = insertBarangay();
        $user = insertUser($barangay);
        $guardian = insertGuardian($barangay);

        expect(fn () => insertChild($guardian, $user, overrides: ['birth_date' => now()->subMonths(145)->toDateString()]))
            ->toThrow(QueryException::class, 'Child must be 12 years old or younger at registration.');
    });

    it('accepts a child exactly 144 months old', function () {
        $barangay = insertBarangay();
        $user = insertUser($barangay);
        $guardian = insertGuardian($barangay);

        $child = insertChild($guardian, $user, overrides: ['birth_date' => now()->subMonths(144)->toDateString()]);

        expect(DB::table('children')->where('id', $child)->exists())->toBeTrue();
    });

    it('rejects changing a birth date to the future', function () {
        $graph = seedChildGraph();

        expect(fn () => DB::table('children')->where('id', $graph['child'])->update(['birth_date' => now()->addDay()->toDateString()]))
            ->toThrow(QueryException::class, 'Birth date cannot be in the future.');
    });
});

describe('trg_measurements_before_insert / before_update', function () {
    it('rejects a measurement dated in the future', function () {
        $graph = seedChildGraph();

        expect(fn () => insertMeasurement($graph['child'], $graph['user'], ['measured_on' => now()->addDay()->toDateString()]))
            ->toThrow(QueryException::class, 'Measurement date cannot be in the future.');
    });

    it('rejects a measurement dated before the birth date', function () {
        $graph = seedChildGraph();
        $birth = DB::table('children')->where('id', $graph['child'])->value('birth_date');

        expect(fn () => insertMeasurement($graph['child'], $graph['user'], ['measured_on' => now()->parse($birth)->subDay()->toDateString()]))
            ->toThrow(QueryException::class, 'Measurement date cannot be before the birth date.');
    });

    it('rejects a measurement when the child is older than 144 months on that date', function () {
        $graph = seedChildGraph();
        DB::table('children')->where('id', $graph['child'])->update(['birth_date' => now()->subMonths(150)->toDateString()]);

        expect(fn () => insertMeasurement($graph['child'], $graph['user']))
            ->toThrow(QueryException::class, 'Child is older than 12 years on this date.');
    });

    it('accepts a measurement on the birth date and one at exactly 144 months', function () {
        $graph = seedChildGraph();
        $birth = now()->subMonths(144)->toDateString();
        DB::table('children')->where('id', $graph['child'])->update(['birth_date' => $birth]);

        insertMeasurement($graph['child'], $graph['user'], ['measured_on' => $birth, 'weight_kg' => 3.2, 'height_cm' => 50]);
        insertMeasurement($graph['child'], $graph['user'], ['measured_on' => now()->toDateString()]);

        expect(DB::table('measurements')->where('child_id', $graph['child'])->count())->toBe(2);
    });

    it('rejects moving a measurement date into the future', function () {
        $graph = seedChildGraph();
        $id = insertMeasurement($graph['child'], $graph['user']);

        expect(fn () => DB::table('measurements')->where('id', $id)->update(['measured_on' => now()->addDay()->toDateString()]))
            ->toThrow(QueryException::class, 'Measurement date cannot be in the future.');
    });
});

describe('archive guards', function () {
    it('rejects archiving a guardian who has an active child', function () {
        $graph = seedChildGraph();

        expect(fn () => DB::table('guardians')->where('id', $graph['guardian'])->update(['deleted_at' => now()]))
            ->toThrow(QueryException::class, 'Guardian has active children and cannot be archived.');
    });

    it('allows archiving a guardian once their children are archived', function () {
        $graph = seedChildGraph();
        DB::table('children')->where('id', $graph['child'])->update(['deleted_at' => now()]);

        DB::table('guardians')->where('id', $graph['guardian'])->update(['deleted_at' => now()]);

        expect(DB::table('guardians')->where('id', $graph['guardian'])->value('deleted_at'))->not->toBeNull();
    });

    it('rejects archiving a barangay with an active guardian', function () {
        $barangay = insertBarangay();
        insertGuardian($barangay);

        expect(fn () => DB::table('barangays')->where('id', $barangay)->update(['deleted_at' => now()]))
            ->toThrow(QueryException::class, 'Barangay is in use by active guardians or users and cannot be archived.');
    });

    it('rejects archiving a barangay with an active user', function () {
        $barangay = insertBarangay();
        insertUser($barangay);

        expect(fn () => DB::table('barangays')->where('id', $barangay)->update(['deleted_at' => now()]))
            ->toThrow(QueryException::class, 'Barangay is in use by active guardians or users and cannot be archived.');
    });

    it('allows archiving a barangay used only by a deactivated user', function () {
        $barangay = insertBarangay('Balaring');
        DB::table('users')->where('id', insertUser($barangay))->update(['is_active' => false]);

        DB::table('barangays')->where('id', $barangay)->update(['deleted_at' => now()]);

        expect(DB::table('barangays')->where('id', $barangay)->value('deleted_at'))->not->toBeNull();
    });

    it('rejects archiving a barangay where an active guardian of another barangay lives', function () {
        $home = insertBarangay('Mercado');
        $lives = insertBarangay('Tabi');
        insertGuardian($home, ['purok_id' => insertPurok($lives)]);

        expect(fn () => DB::table('barangays')->where('id', $lives)->update(['deleted_at' => now()]))
            ->toThrow(QueryException::class, 'Barangay is in use by active guardians or users and cannot be archived.');
    });

    it('rejects archiving a municipality with an active barangay', function () {
        insertBarangay();

        expect(fn () => DB::table('municipalities')->update(['deleted_at' => now()]))
            ->toThrow(QueryException::class, 'Municipality has active barangays and cannot be archived.');
    });

    it('rejects archiving a purok where an active guardian lives', function () {
        $guardian = insertGuardian(insertBarangay());
        $purok = DB::table('guardians')->where('id', $guardian)->value('purok_id');

        expect(fn () => DB::table('puroks')->where('id', $purok)->update(['deleted_at' => now()]))
            ->toThrow(QueryException::class, 'Purok has active guardians and cannot be archived.');
    });

    it('rejects restoring a barangay or purok under an archived parent', function () {
        $barangay = insertBarangay('Balaring');
        $purok = insertPurok($barangay);
        DB::table('puroks')->where('id', $purok)->update(['deleted_at' => now()]);
        DB::table('barangays')->where('id', $barangay)->update(['deleted_at' => now()]);
        DB::table('municipalities')->update(['deleted_at' => now()]);

        expect(fn () => DB::table('barangays')->where('id', $barangay)->update(['deleted_at' => null]))
            ->toThrow(QueryException::class, 'Municipality is archived. Restore the municipality first.')
            ->and(fn () => DB::table('puroks')->where('id', $purok)->update(['deleted_at' => null]))
            ->toThrow(QueryException::class, 'Barangay is archived. Restore the barangay first.');
    });

    it('rejects a guardian added to or moved into an archived purok', function () {
        $barangay = insertBarangay();
        $guardian = insertGuardian($barangay);
        $archived = insertPurok($barangay, 'Purok 9');
        DB::table('puroks')->where('id', $archived)->update(['deleted_at' => now()]);

        expect(fn () => insertGuardian($barangay, ['purok_id' => $archived]))
            ->toThrow(QueryException::class, 'Purok is archived. Choose an active purok.')
            ->and(fn () => DB::table('guardians')->where('id', $guardian)->update(['purok_id' => $archived]))
            ->toThrow(QueryException::class, 'Purok is archived. Choose an active purok.');
    });

    it('allows other updates to a barangay that is in use', function () {
        $barangay = insertBarangay();
        insertGuardian($barangay);

        DB::table('barangays')->where('id', $barangay)->update(['name' => 'Murallon Norte']);

        expect(DB::table('barangays')->where('id', $barangay)->value('name'))->toBe('Murallon Norte');
    });
});
