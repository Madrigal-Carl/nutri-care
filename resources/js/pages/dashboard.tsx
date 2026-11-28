import { Head, Link, usePage } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { KpiCard } from '@/components/app/kpi-card';
import { PageHeader } from '@/components/app/page-header';
import { StatusBadge } from '@/components/app/status-badge';
import { Button } from '@/components/ui/button';
import { formatAge, formatDate, SEX_LABEL } from '@/lib/format';
import { STATUS } from '@/lib/status';
import type { StatusCode } from '@/lib/status';
import { dueText } from '@/types/follow-ups';
import type { FollowUpRow } from '@/types/follow-ups';

type Props = {
    barangay: string;
    kpis: {
        children: number;
        registered_this_month: number;
        need_assistance: number;
        severely_wasted: number;
        wasted: number;
        measured_this_month: number;
        overdue: number;
        due_soon: number;
    };
    statuses: { code: StatusCode; label: string; count: number }[];
    trend: { month: string; count: number }[];
    priority: FollowUpRow[];
    overdue: FollowUpRow[];
};

const monthName = (month: string, style: 'short' | 'long' = 'short') =>
    new Date(`${month}-01T00:00:00`).toLocaleDateString('en-US', {
        month: style,
    });

function greeting() {
    const hour = new Date().getHours();

    return hour < 12
        ? 'Good morning'
        : hour < 18
          ? 'Good afternoon'
          : 'Good evening';
}

function Card({
    title,
    subtitle,
    children,
    aside,
}: {
    title: string;
    subtitle: string;
    children: React.ReactNode;
    aside?: React.ReactNode;
}) {
    return (
        <section className="grid content-start gap-4 rounded-xl border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="grid gap-0.5">
                    <h2 className="font-semibold">{title}</h2>
                    <span className="text-sm text-muted-foreground">
                        {subtitle}
                    </span>
                </div>
                {aside}
            </div>
            {children}
        </section>
    );
}

export default function Dashboard({
    barangay,
    kpis,
    statuses,
    trend,
    priority,
    overdue,
}: Props) {
    const { auth } = usePage().props;
    const measuredTotal = statuses.reduce((sum, s) => sum + s.count, 0);
    const pct = (n: number, of: number) =>
        of === 0 ? '0%' : `${((n / of) * 100).toFixed(of < 100 ? 0 : 1)}%`;
    const maxTrend = Math.max(1, ...trend.map((t) => t.count));
    const trendDelta =
        trend.length > 1 ? trend.at(-1)!.count - trend[0].count : 0;

    return (
        <>
            <Head title="Dashboard" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow={`Brgy. ${barangay} · as of ${formatDate(new Date().toLocaleDateString('en-CA'))}`}
                    title={`${greeting()}, ${auth.user.name.split(' ')[0]}`}
                />

                <section
                    aria-label="Summary"
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <KpiCard
                        label="Children monitored"
                        value={kpis.children}
                        note={`${kpis.registered_this_month} registered this month`}
                    />
                    <KpiCard
                        label="Need assistance"
                        value={kpis.need_assistance}
                        note={`${kpis.severely_wasted} severely wasted · ${kpis.wasted} wasted`}
                        tone={kpis.need_assistance > 0 ? 'danger' : undefined}
                    />
                    <KpiCard
                        label="Measured this month"
                        value={kpis.measured_this_month}
                        note={`${pct(kpis.measured_this_month, kpis.children)} of children · ${kpis.children - kpis.measured_this_month} not yet`}
                    />
                    <KpiCard
                        label="Follow-ups overdue"
                        value={kpis.overdue}
                        note={`${kpis.due_soon} more due in the next 7 days`}
                        tone={kpis.overdue > 0 ? 'danger' : undefined}
                    />
                </section>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card
                        title="Nutritional status"
                        subtitle={`Latest BMI-for-age, ${measuredTotal} children`}
                    >
                        <div
                            className="flex h-3 overflow-hidden rounded-full bg-muted"
                            aria-hidden
                        >
                            {statuses
                                .filter((s) => s.count > 0)
                                .map((s) => (
                                    <span
                                        key={s.code}
                                        style={{
                                            flex: `${s.count} 1 0`,
                                            background: STATUS[s.code].fill,
                                        }}
                                    />
                                ))}
                        </div>
                        <ul className="grid gap-2 text-sm">
                            {statuses.map((s) => (
                                <li
                                    key={s.code}
                                    className="flex items-center gap-3"
                                >
                                    <span
                                        className="size-2.5 rounded-full"
                                        style={{
                                            background: STATUS[s.code].fill,
                                        }}
                                        aria-hidden
                                    />
                                    <span className="flex-1">{s.label}</span>
                                    <span className="text-muted-foreground tabular-nums">
                                        {pct(s.count, measuredTotal)}
                                    </span>
                                    <span className="w-10 text-right font-semibold tabular-nums">
                                        {s.count}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </Card>

                    <Card
                        title="Children needing assistance"
                        subtitle="Severely wasted + wasted, end of month"
                        aside={
                            trend.length > 1 && (
                                <span className="text-sm font-medium whitespace-nowrap text-muted-foreground">
                                    {trendDelta > 0
                                        ? '+'
                                        : trendDelta < 0
                                          ? '−'
                                          : '±'}
                                    {Math.abs(trendDelta)} since{' '}
                                    {monthName(trend[0].month, 'long')}
                                </span>
                            )
                        }
                    >
                        <figure
                            className="grid h-44 grid-cols-6 items-end gap-3"
                            aria-label={trend
                                .map(
                                    (t) =>
                                        `${monthName(t.month, 'long')}: ${t.count}`,
                                )
                                .join(', ')}
                        >
                            {trend.map((t, i) => (
                                <div
                                    key={t.month}
                                    className="grid h-full grid-rows-[1fr_auto] gap-1.5 text-center"
                                >
                                    <div className="flex flex-col justify-end gap-1">
                                        <span className="text-xs font-semibold tabular-nums">
                                            {t.count}
                                        </span>
                                        <span
                                            className={
                                                i === trend.length - 1
                                                    ? 'rounded-t-md bg-primary'
                                                    : 'rounded-t-md bg-primary/30'
                                            }
                                            style={{
                                                height: `${(t.count / maxTrend) * 100}%`,
                                                minHeight: t.count > 0 ? 4 : 0,
                                            }}
                                        />
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {monthName(t.month)}
                                    </span>
                                </div>
                            ))}
                        </figure>
                    </Card>

                    <Card
                        title="Priority children"
                        subtitle="Severely wasted or wasted · most recently measured first"
                    >
                        {priority.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No child needs assistance right now.
                            </p>
                        ) : (
                            <ul className="grid divide-y">
                                {priority.map((row) => (
                                    <li
                                        key={row.id}
                                        className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                                    >
                                        <div className="grid flex-1 gap-0.5">
                                            <span className="font-medium">
                                                {row.first_name} {row.last_name}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {SEX_LABEL[row.sex]} ·{' '}
                                                {formatAge(row.age_months_now)}{' '}
                                                · BMI {row.bmi.toFixed(1)} ·{' '}
                                                {formatDate(row.measured_on)}
                                            </span>
                                        </div>
                                        <StatusBadge
                                            code={row.status_code}
                                            label={row.status_label}
                                        />
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            asChild
                                        >
                                            <Link href={`/children/${row.id}`}>
                                                View
                                                <ChevronRight />
                                            </Link>
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>

                    <Card
                        title="Overdue follow-ups"
                        subtitle="Next check-up date has passed"
                        aside={
                            kpis.overdue > overdue.length && (
                                <Link
                                    href="/follow-ups"
                                    className="text-sm font-medium whitespace-nowrap text-primary hover:underline"
                                >
                                    All {kpis.overdue}
                                </Link>
                            )
                        }
                    >
                        {overdue.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No overdue follow-ups.
                            </p>
                        ) : (
                            <ul className="grid divide-y">
                                {overdue.map((row) => (
                                    <li
                                        key={row.id}
                                        className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                                    >
                                        <div className="grid flex-1 gap-0.5">
                                            <span className="font-medium">
                                                {row.first_name} {row.last_name}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {row.purok ?? 'No purok'} · last
                                                measured{' '}
                                                {formatDate(row.measured_on)}
                                            </span>
                                        </div>
                                        <span className="text-sm font-medium whitespace-nowrap text-destructive">
                                            {dueText(row.days_until)}
                                        </span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link
                                                href={`/measurements/create?child=${row.id}`}
                                            >
                                                Measure
                                            </Link>
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
};
