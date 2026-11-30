import {
    Table,
    TableBody,
    TableCell,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { STATUS } from '@/lib/status';
import { cn } from '@/lib/utils';

/** One row of vw_barangay_status_summary (ReportQueries::statusByBarangay). */
export type BarangayStatusRow = {
    id: number;
    name: string;
    children: number;
    sw: number;
    w: number;
    n: number;
    ow: number;
    ob: number;
    priority_children: number;
    overdue_followups: number;
    pct_needs_assistance: number | null;
};

const STATUS_COLUMNS = [
    ['sw', 'SW'],
    ['w', 'W'],
    ['n', 'N'],
    ['ow', 'OW'],
    ['ob', 'OB'],
] as const;

/** At or above this share of children needing assistance, the bar turns orange. */
const ALERT_PCT = 15;

const pct = (part: number, whole: number) =>
    whole === 0 ? '0%' : `${((part / whole) * 100).toFixed(1)}%`;

function NeedsAssistanceBar({ value }: { value: number | null }) {
    const share = value ?? 0;

    return (
        <div className="flex items-center justify-end gap-3">
            <div
                className="h-2 w-24 overflow-hidden rounded-full bg-muted"
                aria-hidden
            >
                <div
                    className={cn(
                        'h-full rounded-full',
                        share >= ALERT_PCT ? 'bg-orange-500' : 'bg-primary',
                    )}
                    style={{ width: `${Math.min(100, (share / 20) * 100)}%` }}
                />
            </div>
            <span className="w-12 text-right tabular-nums">
                {value === null ? '—' : `${share.toFixed(1)}%`}
            </span>
        </div>
    );
}

/** Children per status for every barangay, with a total row. Bar length is relative to 20%. */
export function BarangayStatusTable({ rows }: { rows: BarangayStatusRow[] }) {
    const total = (key: keyof BarangayStatusRow) =>
        rows.reduce((sum, b) => sum + (b[key] as number), 0);

    return (
        <div className="overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Barangay</TableHead>
                        <TableHead className="text-right">Children</TableHead>
                        {STATUS_COLUMNS.map(([key, code]) => (
                            <TableHead key={key} className="text-right">
                                <span className="inline-flex items-center gap-1.5">
                                    <span
                                        className="size-2 rounded-full"
                                        style={{
                                            background: STATUS[code].fill,
                                        }}
                                        aria-hidden
                                    />
                                    {code}
                                </span>
                            </TableHead>
                        ))}
                        <TableHead className="text-right">
                            Needs assistance
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map((b) => (
                        <TableRow key={b.id}>
                            <TableCell className="font-medium">
                                {b.name}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                                {b.children}
                            </TableCell>
                            {STATUS_COLUMNS.map(([key]) => (
                                <TableCell
                                    key={key}
                                    className="text-right tabular-nums"
                                >
                                    {b[key]}
                                </TableCell>
                            ))}
                            <TableCell>
                                <NeedsAssistanceBar
                                    value={b.pct_needs_assistance}
                                />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
                <TableFooter>
                    <TableRow>
                        <TableCell className="font-semibold">Total</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                            {total('children')}
                        </TableCell>
                        {STATUS_COLUMNS.map(([key]) => (
                            <TableCell
                                key={key}
                                className="text-right font-semibold tabular-nums"
                            >
                                {total(key)}
                            </TableCell>
                        ))}
                        <TableCell className="text-right font-semibold tabular-nums">
                            {pct(total('priority_children'), total('children'))}
                        </TableCell>
                    </TableRow>
                </TableFooter>
            </Table>
        </div>
    );
}
