<?php

namespace App\Support;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * A guardian's address is the barangay they live in (which gives the municipality) plus an
 * optional house/street/landmark line. These pieces of SQL assume guardians are aliased "g".
 */
class GuardianAddress
{
    /**
     * "House 12, near the barangay hall", plus ", Brgy. Tabi" when the guardian lives outside the
     * barangay that manages the record; NULL when there is nothing to show.
     */
    public const SHORT = "NULLIF(CONCAT_WS(', ', g.address_line, IF(rb.id = g.barangay_id, NULL, CONCAT('Brgy. ', rb.name))), '')";

    /** "House 12, near the barangay hall, Brgy. Murallon, Boac". */
    public const FULL = "CONCAT_WS(', ', g.address_line, CONCAT('Brgy. ', rb.name), rm.name)";

    /** Joins the barangay the guardian lives in (rb) and its municipality (rm); archived rows still resolve. */
    public static function join(Builder $query): Builder
    {
        return $query
            ->join('barangays as rb', 'rb.id', '=', 'g.residence_barangay_id')
            ->join('municipalities as rm', 'rm.id', '=', 'rb.municipality_id');
    }

    /**
     * Active municipalities and barangays for the cascading address pickers.
     * A barangay under an archived municipality is left out.
     *
     * @return array{
     *     municipalities: list<array{id: int, name: string}>,
     *     barangays: list<array{id: int, name: string, municipality_id: int}>
     * }
     */
    public static function options(): array
    {
        return [
            'municipalities' => array_values(DB::table('municipalities')->whereNull('deleted_at')->orderBy('name')->get(['id', 'name'])
                ->map(fn (stdClass $m) => ['id' => (int) $m->id, 'name' => (string) $m->name])->all()),
            'barangays' => array_values(DB::table('barangays', 'b')
                ->join('municipalities as m', 'm.id', '=', 'b.municipality_id')
                ->whereNull(['b.deleted_at', 'm.deleted_at'])
                ->orderBy('b.name')->get(['b.id', 'b.name', 'b.municipality_id'])
                ->map(fn (stdClass $b) => ['id' => (int) $b->id, 'name' => (string) $b->name, 'municipality_id' => (int) $b->municipality_id])->all()),
        ];
    }
}
