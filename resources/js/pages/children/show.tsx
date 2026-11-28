import { Head, Link, router } from '@inertiajs/react';
import MeasurementController from '@/actions/App/Http/Controllers/MeasurementController';
import { ClipboardPlus, Pencil } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/app/confirm-dialog';
import { RowActions } from '@/components/app/row-actions';
import { StatusBadge } from '@/components/app/status-badge';
import { EditChildDialog } from '@/components/children/edit-child-dialog';
import { EditMeasurementDialog } from '@/components/children/edit-measurement-dialog';
import { GrowthChart } from '@/components/children/growth-chart';
import type { Band } from '@/components/children/growth-chart';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatAge, formatDate, SEX_LABEL } from '@/lib/format';
import type { StatusCode } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { GuardianOption, Sex } from '@/types/children';

type HistoryRow = {
    id: number;
    measured_on: string;
    age_months: number;
    weight_kg: number;
    height_cm: number;
    bmi: number;
    notes: string | null;
    status_code: StatusCode | null;
    status_label: string | null;
    needs_assistance: boolean | null;
    recorded_by: string;
    archived_at: string | null;
};

type Props = {
    child: {
        id: number;
        child_code: string;
        first_name: string;
        middle_name: string | null;
        last_name: string;
        sex: Sex;
        birth_date: string;
        guardian_id: number;
        age_months_now: number;
        archived_at: string | null;
        registered_at: string | null;
        registered_by: string | null;
    };
    latest: {
        measured_on: string;
        weight_kg: number;
        height_cm: number;
        bmi: number;
        status_code: StatusCode;
        status_label: string;
        needs_assistance: boolean;
        checkup_interval_days: number;
        next_checkup_on: string;
        is_overdue: boolean;
    } | null;
    history: HistoryRow[];
    bands: Band[];
    guardian: {
        name: string;
        contact_number: string | null;
        address: string;
        barangay: string;
        children: number;
    };
    guardians: GuardianOption[];
};

const DAYS_PER_MONTH = 30.4375;

/**
 * Consecutive measurements that need assistance form one priority period; it ends at
 * the first later measurement that doesn't (or is still open).
 */
function priorityPeriods(measured: HistoryRow[]) {
    const periods: { start: HistoryRow; end: HistoryRow | null }[] = [];

    for (const row of measured) {
        const open = periods.at(-1);

        if (row.needs_assistance && (!open || open.end)) {
            periods.push({ start: row, end: null });
        } else if (!row.needs_assistance && open && !open.end) {
            open.end = row;
        }
    }

    return periods;
}

function Tile({
    label,
    value,
    tone,
}: {
    label: string;
    value: string;
    tone?: 'danger';
}) {
    return (
        <div className="grid gap-1 rounded-xl border bg-card p-4">
            <span className="text-xs font-medium text-muted-foreground">
                {label}
            </span>
            <span
                className={cn(
                    'text-xl font-semibold tabular-nums',
                    tone === 'danger' && 'text-destructive-foreground',
                )}
            >
                {value}
            </span>
        </div>
    );
}

export default function ChildProfile({
    child,
    latest,
    history,
    bands,
    guardian,
    guardians,
}: Props) {
    const [editing, setEditing] = useState(false);
    const [editingMeasurement, setEditingMeasurement] =
        useState<HistoryRow | null>(null);
    const [confirming, setConfirming] = useState<{
        row: HistoryRow;
        action: 'archive' | 'restore';
    } | null>(null);
    const canChange = child.archived_at === null;
    const name = [child.first_name, child.middle_name, child.last_name]
        .filter(Boolean)
        .join(' ');
    const measured = history
        .filter((row) => row.archived_at === null)
        .reverse();
    const periods = priorityPeriods(measured);
    const birth = new Date(`${child.birth_date}T00:00:00`).getTime();
    const ageAt = (date: string) =>
        (new Date(`${date}T00:00:00`).getTime() - birth) /
        86_400_000 /
        DAYS_PER_MONTH;

    // "Normal since …": the first measurement of the latest run with the same status.
    const currentRun = (() => {
        let start: HistoryRow | undefined;

        for (const row of [...measured].reverse()) {
            if (row.status_code !== latest?.status_code) {
                break;
            }

            start = row;
        }

        return start;
    })();

    return (
        <>
            <Head title={name} />
            <div className="grid gap-6 p-4 md:p-8">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <span className="flex size-12 items-center justify-center rounded-full bg-sidebar-accent text-base font-semibold text-sidebar-accent-foreground">
                            {child.first_name[0]}
                            {child.last_name[0]}
                        </span>
                        <div className="grid gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {name}
                                </h1>
                                {latest && !child.archived_at && (
                                    <StatusBadge
                                        code={latest.status_code}
                                        label={latest.status_label}
                                    />
                                )}
                                {child.archived_at && (
                                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                        Archived {formatDate(child.archived_at)}
                                    </span>
                                )}
                            </div>
                            <span className="text-sm text-muted-foreground">
                                {child.child_code} · {SEX_LABEL[child.sex]} ·
                                born {formatDate(child.birth_date)}
                            </span>
                        </div>
                    </div>
                    {!child.archived_at && (
                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setEditing(true)}
                            >
                                <Pencil />
                                Edit
                            </Button>
                            <Button asChild>
                                <Link
                                    href={`/measurements/create?child=${child.id}`}
                                >
                                    <ClipboardPlus />
                                    Record measurement
                                </Link>
                            </Button>
                        </div>
                    )}
                </header>

                <section
                    aria-label="Latest measurement"
                    className="grid grid-cols-2 gap-3 md:grid-cols-5"
                >
                    <Tile label="Age" value={formatAge(child.age_months_now)} />
                    <Tile
                        label="Weight"
                        value={
                            latest ? `${latest.weight_kg.toFixed(1)} kg` : '—'
                        }
                    />
                    <Tile
                        label="Height"
                        value={
                            latest ? `${latest.height_cm.toFixed(1)} cm` : '—'
                        }
                    />
                    <Tile
                        label="BMI"
                        value={latest ? latest.bmi.toFixed(1) : '—'}
                    />
                    <Tile
                        label="Next check-up"
                        value={
                            latest
                                ? `${formatDate(latest.next_checkup_on)}${latest.is_overdue ? ' · overdue' : ''}`
                                : 'Not measured'
                        }
                        tone={latest?.is_overdue ? 'danger' : undefined}
                    />
                </section>

                <section className="grid gap-3 rounded-xl border bg-card p-5">
                    <div className="grid gap-0.5">
                        <h2 className="font-semibold">
                            Growth chart · BMI-for-age
                        </h2>
                        <span className="text-sm text-muted-foreground">
                            WHO reference bands,{' '}
                            {child.sex === 'male' ? 'boys' : 'girls'}{' '}
                            {formatAge(bands[0]?.age_months ?? 0)} –{' '}
                            {formatAge(bands.at(-1)?.age_months ?? 0)}
                        </span>
                    </div>
                    {measured.length > 0 ? (
                        <GrowthChart
                            bands={bands}
                            points={measured.map((row) => ({
                                age_months: ageAt(row.measured_on),
                                bmi: row.bmi,
                                status_code: row.status_code,
                                measured_on: row.measured_on,
                            }))}
                            priorityPeriods={periods.map((p) => ({
                                from: ageAt(p.start.measured_on),
                                to: p.end
                                    ? ageAt(p.end.measured_on)
                                    : child.age_months_now,
                            }))}
                            summary={`BMI-for-age chart with ${measured.length} measurements; latest BMI ${latest?.bmi.toFixed(1) ?? '—'}, ${latest?.status_label ?? 'not classified'}. The measurement history table below lists every value.`}
                        />
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            No measurements yet.
                        </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                        Each dot is one measurement. Bands come from{' '}
                        <code>bmi_for_age_standards</code>; statuses come from{' '}
                        <code>fn_classify_bmi()</code>.
                    </p>
                </section>

                <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                    <section className="grid content-start gap-3">
                        <h2 className="font-semibold">Measurement history</h2>
                        <div className="overflow-x-auto rounded-xl border bg-card">
                            <Table>
                                <TableHeader className="bg-sidebar">
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Age</TableHead>
                                        <TableHead className="text-right">
                                            Weight
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Height
                                        </TableHead>
                                        <TableHead className="text-right">
                                            BMI
                                        </TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Recorded by</TableHead>
                                        {canChange && (
                                            <TableHead className="w-12">
                                                <span className="sr-only">
                                                    Actions
                                                </span>
                                            </TableHead>
                                        )}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {history.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={8}
                                                className="py-8 text-center text-muted-foreground"
                                            >
                                                No measurements yet.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {history.map((row) => (
                                        <TableRow
                                            key={row.id}
                                            className={cn(
                                                row.archived_at &&
                                                    'text-muted-foreground',
                                            )}
                                        >
                                            <TableCell>
                                                {formatDate(row.measured_on)}
                                                {row.archived_at && (
                                                    <span className="block text-xs">
                                                        Archived on{' '}
                                                        {formatDate(
                                                            row.archived_at,
                                                        )}
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {formatAge(row.age_months)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {row.weight_kg.toFixed(1)} kg
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {row.height_cm.toFixed(1)} cm
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {row.bmi.toFixed(1)}
                                            </TableCell>
                                            <TableCell>
                                                {row.archived_at ? (
                                                    '—'
                                                ) : (
                                                    <StatusBadge
                                                        code={row.status_code}
                                                        label={row.status_label}
                                                    />
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {row.recorded_by}
                                            </TableCell>
                                            {canChange && (
                                                <TableCell className="text-right">
                                                    <RowActions
                                                        name={`measurement of ${formatDate(row.measured_on)}`}
                                                        archived={
                                                            row.archived_at !==
                                                            null
                                                        }
                                                        onEdit={() =>
                                                            setEditingMeasurement(
                                                                row,
                                                            )
                                                        }
                                                        onArchive={() =>
                                                            setConfirming({
                                                                row,
                                                                action: 'archive',
                                                            })
                                                        }
                                                        onRestore={() =>
                                                            setConfirming({
                                                                row,
                                                                action: 'restore',
                                                            })
                                                        }
                                                    />
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </section>

                    <aside className="grid content-start gap-4">
                        <section className="grid gap-3 rounded-xl border bg-card p-5">
                            <h2 className="font-semibold">Guardian</h2>
                            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                                <dt className="text-muted-foreground">Name</dt>
                                <dd>{guardian.name}</dd>
                                <dt className="text-muted-foreground">
                                    Contact
                                </dt>
                                <dd>{guardian.contact_number ?? '—'}</dd>
                                <dt className="text-muted-foreground">
                                    Address
                                </dt>
                                <dd>
                                    {guardian.address}, Brgy.{' '}
                                    {guardian.barangay}
                                </dd>
                                <dt className="text-muted-foreground">
                                    Children
                                </dt>
                                <dd>{guardian.children} registered</dd>
                            </dl>
                        </section>

                        <section className="grid gap-3 rounded-xl border bg-card p-5">
                            <h2 className="font-semibold">Monitoring</h2>
                            {latest ? (
                                <div className="grid gap-1 text-sm">
                                    <span className="font-medium">
                                        {latest.needs_assistance
                                            ? 'Priority follow-up'
                                            : 'Routine'}
                                    </span>
                                    <span className="text-muted-foreground">
                                        Every {latest.checkup_interval_days}{' '}
                                        days
                                    </span>
                                    {currentRun && (
                                        <span className="text-muted-foreground">
                                            {latest.status_label} since{' '}
                                            {formatDate(currentRun.measured_on)}
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Not measured yet.
                                </p>
                            )}
                            {periods.filter((p) => p.end).length > 0 && (
                                <ul className="grid gap-2 border-t pt-3 text-sm">
                                    {periods
                                        .filter((p) => p.end)
                                        .map((p) => (
                                            <li
                                                key={p.start.id}
                                                className="grid"
                                            >
                                                <span className="font-medium">
                                                    Priority follow-up · Ended
                                                </span>
                                                <span className="text-muted-foreground">
                                                    {formatDate(
                                                        p.start.measured_on,
                                                    )}{' '}
                                                    –{' '}
                                                    {formatDate(
                                                        p.end!.measured_on,
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                </ul>
                            )}
                        </section>

                        <section className="grid gap-2 rounded-xl border bg-card p-5 text-sm">
                            <h2 className="font-semibold">Record</h2>
                            <span className="text-muted-foreground">
                                Registered{' '}
                                {child.registered_at
                                    ? formatDate(child.registered_at)
                                    : '—'}
                                {child.registered_by &&
                                    ` by ${child.registered_by}`}
                            </span>
                            <span className="text-muted-foreground">
                                Priority follow-up ends automatically when the
                                status returns to Normal.
                            </span>
                        </section>
                    </aside>
                </div>
            </div>

            <EditChildDialog
                child={editing ? child : null}
                onClose={() => setEditing(false)}
                guardians={guardians}
            />
            <EditMeasurementDialog
                measurement={editingMeasurement}
                onClose={() => setEditingMeasurement(null)}
            />
            <ConfirmDialog
                open={confirming !== null}
                onOpenChange={(open) => !open && setConfirming(null)}
                title={
                    confirming
                        ? `${confirming.action === 'archive' ? 'Archive' : 'Restore'} the measurement of ${formatDate(confirming.row.measured_on)}?`
                        : ''
                }
                description={
                    confirming?.action === 'archive'
                        ? 'It stays in the history, greyed out, and no longer counts toward the status, follow-ups or reports. Nothing is deleted, and you can restore it at any time.'
                        : 'It will count toward the status, follow-ups and reports again.'
                }
                confirmLabel={
                    confirming?.action === 'archive' ? 'Archive' : 'Restore'
                }
                tone={confirming?.action === 'archive' ? 'danger' : 'primary'}
                onConfirm={() =>
                    confirming &&
                    router.visit(
                        MeasurementController[confirming.action](
                            confirming.row.id,
                        ),
                        { preserveScroll: true },
                    )
                }
            />
        </>
    );
}

ChildProfile.layout = {
    breadcrumbs: [{ title: 'Children', href: '/children' }],
};
