<?php

namespace App\Support;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * A guardian's address is a purok (which gives the barangay and municipality) plus an
 * optional house/landmark line. These pieces of SQL assume guardians are aliased "g".
 */
class GuardianAddress
{
    /** "Purok 2", or "Purok 2, Tabi" when the guardian lives outside the barangay that manages the record. */
    public const PUROK = "IF(p.barangay_id = g.barangay_id, p.name, CONCAT(p.name, ', ', pb.name))";

    /** "House 12, near the barangay hall, Purok 2, Brgy. Murallon, Boac". */
    public const FULL = "CONCAT_WS(', ', g.address_line, p.name, CONCAT('Brgy. ', pb.name), pm.name)";

    /** Joins the guardian's purok (p), its barangay (pb) and municipality (pm); archived rows still resolve. */
    public static function join(Builder $query): Builder
    {
        return $query
            ->join('puroks as p', 'p.id', '=', 'g.purok_id')
            ->join('barangays as pb', 'pb.id', '=', 'p.barangay_id')
            ->join('municipalities as pm', 'pm.id', '=', 'pb.municipality_id');
    }

    /**
     * Active municipalities, barangays and puroks for the cascading address pickers.
     * A barangay or purok under an archived parent is left out.
     *
     * @return array{
     *     municipalities: list<array{id: int, name: string}>,
     *     barangays: list<array{id: int, name: string, municipality_id: int}>,
     *     puroks: list<array{id: int, name: string, barangay_id: int}>
     * }
     */
    public static function options(): array
    {
        $barangays = DB::table('barangays', 'b')
            ->join('municipalities as m', 'm.id', '=', 'b.municipality_id')
            ->whereNull('b.deleted_at')
            ->whereNull('m.deleted_at');

        return [
            'municipalities' => array_values(DB::table('municipalities')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name'])
                ->map(fn (stdClass $m) => ['id' => (int) $m->id, 'name' => (string) $m->name])->all()),
            'barangays' => array_values((clone $barangays)->orderBy('b.name')->get(['b.id', 'b.name', 'b.municipality_id'])
                ->map(fn (stdClass $b) => ['id' => (int) $b->id, 'name' => (string) $b->name, 'municipality_id' => (int) $b->municipality_id])->all()),
            'puroks' => array_values($barangays->join('puroks as p', 'p.barangay_id', '=', 'b.id')->whereNull('p.deleted_at')
                ->orderByRaw('LENGTH(p.name), p.name')->get(['p.id', 'p.name', 'p.barangay_id'])
                ->map(fn (stdClass $p) => ['id' => (int) $p->id, 'name' => (string) $p->name, 'barangay_id' => (int) $p->barangay_id])->all()),
        ];
    }
}
