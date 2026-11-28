import { Head } from '@inertiajs/react';
import { BarangayStatusTable } from '@/components/app/barangay-status-table';
import type { BarangayStatusRow } from '@/components/app/barangay-status-table';
import { KpiCard } from '@/components/app/kpi-card';
import { PageHeader } from '@/components/app/page-header';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

type Props = {
    kpis: {
        children: number;
        registered_this_month: number;
        need_assistance: number;
        severely_wasted: number;
        wasted: number;
        overdue: number;
        due_soon: number;
        barangays: number;
        workers_active: number;
        workers_total: number;
        measurements_this_month: number;
    };
    barangays: BarangayStatusRow[];
    onTime: { checkups: number; on_time: number };
    workers: {
        id: number;
        name: string;
        barangay: string | null;
        is_active: boolean;
        measurements: number;
    }[];
};

const pct = (part: number, whole: number) =>
    whole === 0 ? '0%' : `${((part / whole) * 100).toFixed(1)}%`;

export default function AdminDashboard({
    kpis,
    barangays,
    onTime,
    workers,
}: Props) {
    const deactivated = kpis.workers_total - kpis.workers_active;

    return (
        <>
            <Head title="City overview" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow={`All barangays · as of ${formatDate(new Date().toLocaleDateString('en-CA'))}`}
                    title="City overview"
                />

                <section
                    aria-label="Summary"
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <KpiCard
                        label="Children monitored"
                        value={kpis.children}
                        note={`${kpis.barangays} barangays · ${kpis.registered_this_month} registered this month`}
                    />
                    <KpiCard
                        label="Need assistance"
                        value={kpis.need_assistance}
                        note={`${pct(kpis.need_assistance, kpis.children)} · ${kpis.severely_wasted} severely wasted, ${kpis.wasted} wasted`}
                        tone={kpis.need_assistance > 0 ? 'danger' : undefined}
                    />
                    <KpiCard
                        label="Active health workers"
                        value={`${kpis.workers_active} / ${kpis.workers_total}`}
                        note={
                            deactivated === 0
                                ? 'All accounts active'
                                : `${deactivated} account${deactivated === 1 ? '' : 's'} deactivated`
                        }
                    />
                    <KpiCard
                        label="Measurements this month"
                        value={kpis.measurements_this_month}
                        note={`${kpis.overdue} follow-ups overdue city-wide`}
                    />
                </section>

                <section className="grid gap-3 rounded-xl border bg-card p-5">
                    <div className="grid gap-0.5">
                        <h2 className="font-semibold">
                            Nutritional status by barangay
                        </h2>
                        <span className="text-sm text-muted-foreground">
                            Latest measurement per child
                        </span>
                    </div>
                    <BarangayStatusTable rows={barangays} />
                </section>

                <div className="grid gap-6 lg:grid-cols-2">
                    <section className="grid content-start gap-4 rounded-xl border bg-card p-5">
                        <div className="grid gap-0.5">
                            <h2 className="font-semibold">
                                Follow-ups city-wide
                            </h2>
                            <span className="text-sm text-muted-foreground">
                                Check-ups done on or before their due date, last
                                30 days
                            </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-4xl font-semibold tracking-tight tabular-nums">
                                {onTime.checkups === 0
                                    ? '—'
                                    : pct(
                                          onTime.on_time,
                                          onTime.checkups,
                                      ).replace('.0%', '%')}
                            </span>
                            <span className="text-sm text-muted-foreground">
                                on time · {onTime.on_time} of {onTime.checkups}{' '}
                                check-ups
                            </span>
                        </div>
                        <dl className="grid grid-cols-3 gap-3 border-t pt-4">
                            {(
                                [
                                    [kpis.overdue, 'overdue', true],
                                    [kpis.due_soon, 'due in 7 days', false],
                                    [
                                        kpis.need_assistance,
                                        'priority children',
                                        false,
                                    ],
                                ] as const
                            ).map(([value, label, alert]) => (
                                <div key={label} className="grid gap-0.5">
                                    <dt className="row-start-2 text-sm text-muted-foreground">
                                        {label}
                                    </dt>
                                    <dd
                                        className={cn(
                                            'text-2xl font-semibold tabular-nums',
                                            alert &&
                                                value > 0 &&
                                                'text-destructive-foreground',
                                        )}
                                    >
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <section className="grid content-start gap-4 rounded-xl border bg-card p-5">
                        <div className="grid gap-0.5">
                            <h2 className="font-semibold">
                                Health worker activity
                            </h2>
                            <span className="text-sm text-muted-foreground">
                                Measurements recorded in{' '}
                                {new Date().toLocaleDateString('en-US', {
                                    month: 'long',
                                })}
                            </span>
                        </div>
                        {workers.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No health worker accounts yet.
                            </p>
                        ) : (
                            <ul className="grid divide-y text-sm">
                                {workers.map((w) => (
                                    <li
                                        key={w.id}
                                        className={cn(
                                            'flex items-center gap-2 py-2',
                                            !w.is_active &&
                                                'text-muted-foreground',
                                        )}
                                    >
                                        <span className="font-medium">
                                            {w.name}
                                        </span>
                                        <span className="flex-1 text-muted-foreground">
                                            · {w.barangay ?? 'No barangay'}
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                            {w.measurements}
                                            {!w.is_active && (
                                                <span className="font-normal">
                                                    {' '}
                                                    · inactive
                                                </span>
                                            )}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs: [{ title: 'City overview', href: '/admin' }],
};
