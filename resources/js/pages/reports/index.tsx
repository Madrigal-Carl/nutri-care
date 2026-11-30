import { Head, Link } from '@inertiajs/react';
import { Download, Printer } from 'lucide-react';
import type { ReactNode } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    Pie,
    PieChart,
    XAxis,
    YAxis,
} from 'recharts';
import ReportController from '@/actions/App/Http/Controllers/ReportController';
import { BarangayStatusTable } from '@/components/app/barangay-status-table';
import type { BarangayStatusRow } from '@/components/app/barangay-status-table';
import { FilterDropdown } from '@/components/app/filter-dropdown';
import type { FilterOption } from '@/components/app/filter-dropdown';
import { KpiCard } from '@/components/app/kpi-card';
import { PageHeader } from '@/components/app/page-header';
import { SectionCard } from '@/components/app/section-card';
import { StatusBadge } from '@/components/app/status-badge';
import { Button } from '@/components/ui/button';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQueryFilters } from '@/hooks/use-query-filters';
import { formatDate, monthName } from '@/lib/format';
import { STATUS, STATUS_CODES } from '@/lib/status';
import type { StatusCode } from '@/lib/status';

type MonthMix = {
    month: string;
    total: number;
    need_assistance: number;
} & Record<StatusCode, number>;

type Props = {
    scope: string;
    period: '6' | '12' | 'ytd';
    kpis: { children: number; need_assistance: number; recovered: number };
    statuses: { code: StatusCode; label: string; count: number }[];
    trend: MonthMix[];
    checkups: {
        month: string;
        recoveries: number;
        checkups: number;
        on_time: number;
    }[];
    recoveries: { month: string; count: number }[];
    change: { improved: number; same: number; worse: number };
    ageGroups: { group: string; need_assistance: number; children: number }[];
    weekly: { week: string; count: number }[];
    lists: {
        overdue: {
            id: number;
            name: string;
            status_code: StatusCode;
            measured_on: string;
            next_checkup_on: string;
            days_late: number;
        }[];
        never: {
            id: number;
            child_code: string;
            name: string;
            registered_on: string;
            registered_by: string | null;
        }[];
        worse: {
            id: number;
            name: string;
            previous: StatusCode;
            latest: StatusCode;
            measured_on: string;
        }[];
    };
    linkChildren: boolean;
    byBarangay: BarangayStatusRow[] | null;
    barangays: FilterOption[] | null;
};

const PERIOD_LABEL = {
    '6': 'last 6 months',
    '12': 'last 12 months',
    ytd: 'year to date',
} as const;

const percent = (part: number, whole: number, digits = 1) =>
    whole === 0 ? '—' : `${((part / whole) * 100).toFixed(digits)}%`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** A collapsed table with the chart's numbers: the non-visual and colour-free reading. */
function TableFallback({
    head,
    rows,
}: {
    head: string[];
    rows: (string | number)[][];
}) {
    return (
        <details className="text-sm print:hidden">
            <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">
                Show as table
            </summary>
            <Table className="mt-2">
                <TableHeader>
                    <TableRow>
                        {head.map((h, i) => (
                            <TableHead
                                key={h}
                                className={i > 0 ? 'text-right' : undefined}
                            >
                                {h}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map((row) => (
                        <TableRow key={String(row[0])}>
                            {row.map((cell, i) => (
                                <TableCell
                                    key={i}
                                    className={
                                        i > 0
                                            ? 'text-right tabular-nums'
                                            : undefined
                                    }
                                >
                                    {cell}
                                </TableCell>
                            ))}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </details>
    );
}

/** Single-series columns with the value above each column (recoveries, weekly measurements). */
function ColumnChart({
    data,
    label,
    ariaLabel,
}: {
    data: { x: string; count: number }[];
    label: string;
    ariaLabel: string;
}) {
    const config = {
        count: { label, color: 'var(--primary)' },
    } satisfies ChartConfig;

    return (
        <ChartContainer
            config={config}
            className="aspect-auto h-52 w-full"
            role="img"
            aria-label={ariaLabel}
        >
            <BarChart data={data} margin={{ top: 20, left: 0, right: 4 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                    dataKey="x"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                />
                <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={36}
                />
                <ChartTooltip
                    cursor={{ fill: 'var(--muted)' }}
                    content={<ChartTooltipContent />}
                />
                <Bar
                    dataKey="count"
                    fill="var(--color-count)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                >
                    <LabelList
                        dataKey="count"
                        position="top"
                        className="fill-foreground"
                        fontSize={12}
                    />
                </Bar>
            </BarChart>
        </ChartContainer>
    );
}

/** A child's name, linked to the profile for health workers. */
function ChildName({
    id,
    name,
    link,
}: {
    id: number;
    name: string;
    link: boolean;
}) {
    return link ? (
        <Link
            href={`/children/${id}`}
            className="font-semibold text-foreground hover:underline"
        >
            {name}
        </Link>
    ) : (
        <span className="font-semibold">{name}</span>
    );
}

function ListTable({
    head,
    children,
    empty,
}: {
    head: string[];
    children: ReactNode[];
    empty: string;
}) {
    if (children.length === 0) {
        return (
            <p className="px-5 py-6 text-sm text-muted-foreground">{empty}</p>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {head.map((h) => (
                        <TableHead key={h} className="first:pl-5">
                            {h}
                        </TableHead>
                    ))}
                </TableRow>
            </TableHeader>
            <TableBody className="[&_td:first-child]:pl-5">
                {children}
            </TableBody>
        </Table>
    );
}

export default function Reports({
    scope,
    period,
    kpis,
    statuses,
    trend,
    checkups,
    recoveries,
    change,
    ageGroups,
    weekly,
    lists,
    linkChildren,
    byBarangay,
    barangays,
}: Props) {
    const { query } = useQueryFilters();
    const first = trend[0];
    const last = trend.at(-1)!;
    const firstMonth = monthName(first.month, 'long');
    const firstYear = first.month.slice(0, 4);
    const lastYear = last.month.slice(0, 4);
    const range = `${monthName(first.month)}${firstYear === lastYear ? '' : ` ${firstYear}`} – ${monthName(last.month)} ${lastYear}`;
    const measured = statuses.reduce((sum, s) => sum + s.count, 0);
    const onTime = checkups.reduce((sum, m) => sum + m.on_time, 0);
    const checkupCount = checkups.reduce((sum, m) => sum + m.checkups, 0);
    const firstOnTime = checkups.find((m) => m.checkups > 0);
    const compared = change.improved + change.same + change.worse;
    const statusConfig = Object.fromEntries(
        statuses.map((s) => [
            s.code,
            { label: s.label, color: STATUS[s.code].fill },
        ]),
    ) satisfies ChartConfig;
    const mix = trend.map((m) => ({ ...m, x: monthName(m.month) }));
    const exportUrl = ReportController.export.url({
        query: { barangay: query.barangay },
    });
    const delta = (now: number, then: number, unit = '') =>
        now === then
            ? `same as ${firstMonth}`
            : `${now > then ? 'up' : 'down'} from ${then}${unit} in ${firstMonth}`;

    return (
        <>
            <Head title="Reports" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow={`${scope} · ${range}`}
                    title="Reports"
                    actions={
                        <div className="flex flex-wrap items-center gap-2 print:hidden">
                            {barangays && (
                                <FilterDropdown
                                    label="Barangay"
                                    heading="Show"
                                    param="barangay"
                                    searchable
                                    options={barangays}
                                />
                            )}
                            <FilterDropdown
                                label="Period"
                                param="period"
                                defaultValue="6"
                                options={[
                                    { value: '6', label: 'Last 6 months' },
                                    { value: 'ytd', label: 'Year to date' },
                                    { value: '12', label: 'Last 12 months' },
                                ]}
                            />
                            <Button
                                variant="outline"
                                onClick={() => window.print()}
                            >
                                <Printer />
                                Print
                            </Button>
                            <Button asChild>
                                <a href={exportUrl} download>
                                    <Download />
                                    Export CSV
                                </a>
                            </Button>
                        </div>
                    }
                />

                <section
                    aria-label="Summary"
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <KpiCard
                        label="Children monitored"
                        value={kpis.children}
                        note={`${last.total - first.total >= 0 ? '+' : '−'}${Math.abs(last.total - first.total)} measured since ${firstMonth}`}
                        sparkline={trend.map((m) => m.total)}
                    />
                    <KpiCard
                        label="Need assistance"
                        value={kpis.need_assistance}
                        note={delta(
                            last.need_assistance,
                            first.need_assistance,
                        )}
                        tone={kpis.need_assistance > 0 ? 'danger' : undefined}
                        sparkline={trend.map((m) => m.need_assistance)}
                    />
                    <KpiCard
                        label="Recovered to Normal"
                        value={kpis.recovered}
                        note={`were SW or W · ${PERIOD_LABEL[period]}`}
                        sparkline={recoveries.map((m) => m.count)}
                    />
                    <KpiCard
                        label="Check-ups on time"
                        value={percent(onTime, checkupCount, 0)}
                        note={
                            firstOnTime
                                ? `${onTime} of ${checkupCount} · ${PERIOD_LABEL[period]}`
                                : 'No repeat check-ups in this period'
                        }
                        sparkline={checkups
                            .filter((m) => m.checkups > 0)
                            .map((m) => (m.on_time / m.checkups) * 100)}
                    />
                </section>

                <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
                    <SectionCard
                        title="Current status"
                        subtitle="Latest BMI-for-age per child"
                    >
                        <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
                            <ChartContainer
                                config={statusConfig}
                                className="mx-auto aspect-square size-44"
                                role="img"
                                aria-label={`Current status: ${statuses.map((s) => `${s.count} ${s.label.toLowerCase()}`).join(', ')}`}
                            >
                                <PieChart>
                                    <ChartTooltip
                                        content={
                                            <ChartTooltipContent
                                                nameKey="code"
                                                hideLabel
                                            />
                                        }
                                    />
                                    <Pie
                                        data={statuses.filter(
                                            (s) => s.count > 0,
                                        )}
                                        dataKey="count"
                                        nameKey="code"
                                        innerRadius="62%"
                                        outerRadius="100%"
                                        stroke="var(--card)"
                                        strokeWidth={2}
                                    >
                                        {statuses
                                            .filter((s) => s.count > 0)
                                            .map((s) => (
                                                <Cell
                                                    key={s.code}
                                                    fill={STATUS[s.code].fill}
                                                />
                                            ))}
                                    </Pie>
                                    <text
                                        x="50%"
                                        y="47%"
                                        textAnchor="middle"
                                        className="fill-foreground text-2xl font-semibold"
                                    >
                                        {measured}
                                    </text>
                                    <text
                                        x="50%"
                                        y="60%"
                                        textAnchor="middle"
                                        className="fill-muted-foreground text-xs"
                                    >
                                        measured
                                    </text>
                                </PieChart>
                            </ChartContainer>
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
                                        <span className="flex-1">
                                            {s.label}
                                        </span>
                                        <span className="text-muted-foreground tabular-nums">
                                            {percent(s.count, measured)}
                                        </span>
                                        <span className="w-10 text-right font-semibold tabular-nums">
                                            {s.count}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </SectionCard>

                    <SectionCard
                        title="Status mix by month"
                        subtitle="Children, end of month"
                    >
                        <ChartContainer
                            config={statusConfig}
                            className="aspect-auto h-64 w-full"
                            role="img"
                            aria-label={`Status mix by month, ${monthName(first.month, 'long')} to ${monthName(last.month, 'long')}; severely wasted and wasted go from ${first.need_assistance} to ${last.need_assistance}`}
                        >
                            <BarChart
                                data={mix}
                                margin={{ top: 20, left: 0, right: 4 }}
                            >
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="x"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tickLine={false}
                                    axisLine={false}
                                    width={36}
                                />
                                <ChartTooltip
                                    cursor={{ fill: 'var(--muted)' }}
                                    content={<ChartTooltipContent />}
                                />
                                {/* Keep SW → OB order (recharts sorts legend items by name by default). */}
                                <ChartLegend
                                    itemSorter={null}
                                    content={<ChartLegendContent />}
                                />
                                {STATUS_CODES.map((code, i) => (
                                    <Bar
                                        key={code}
                                        dataKey={code}
                                        stackId="mix"
                                        fill={`var(--color-${code})`}
                                        stroke="var(--card)"
                                        strokeWidth={1}
                                        maxBarSize={40}
                                        radius={
                                            i === STATUS_CODES.length - 1
                                                ? [4, 4, 0, 0]
                                                : 0
                                        }
                                    >
                                        {i === STATUS_CODES.length - 1 && (
                                            <LabelList
                                                dataKey="total"
                                                position="top"
                                                className="fill-foreground"
                                                fontSize={12}
                                            />
                                        )}
                                    </Bar>
                                ))}
                            </BarChart>
                        </ChartContainer>
                        <TableFallback
                            head={[
                                'Month',
                                ...statuses.map((s) => s.label),
                                'Total',
                            ]}
                            rows={trend.map((m) => [
                                monthName(m.month, 'long'),
                                ...STATUS_CODES.map((c) => m[c]),
                                m.total,
                            ])}
                        />
                    </SectionCard>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <SectionCard
                        title="Status change at last check-up"
                        subtitle="Compared with the previous measurement"
                    >
                        {compared === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No child has two classified measurements yet.
                            </p>
                        ) : (
                            <>
                                <div
                                    className="flex h-10 gap-0.5 overflow-hidden rounded-md text-sm font-semibold"
                                    role="img"
                                    aria-label={`Improved ${change.improved}, no change ${change.same}, got worse ${change.worse}`}
                                >
                                    {(
                                        [
                                            [
                                                'improved',
                                                'Improved',
                                                STATUS.N.fill,
                                                'text-white',
                                            ],
                                            [
                                                'same',
                                                'No change',
                                                'var(--muted)',
                                                'text-foreground',
                                            ],
                                            [
                                                'worse',
                                                'Got worse',
                                                STATUS.W.fill,
                                                'text-white',
                                            ],
                                        ] as const
                                    ).map(([key, label, fill, ink]) =>
                                        change[key] === 0 ? null : (
                                            <div
                                                key={key}
                                                title={`${label}: ${change[key]}`}
                                                className={`flex min-w-8 items-center justify-center ${ink}`}
                                                style={{
                                                    background: fill,
                                                    flexGrow: change[key],
                                                }}
                                            >
                                                {change[key]}
                                            </div>
                                        ),
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                                    {(
                                        [
                                            [
                                                'Improved',
                                                change.improved,
                                                STATUS.N.fill,
                                            ],
                                            [
                                                'No change',
                                                change.same,
                                                'var(--muted-foreground)',
                                            ],
                                            [
                                                'Got worse',
                                                change.worse,
                                                STATUS.W.fill,
                                            ],
                                        ] as const
                                    ).map(([label, value, fill]) => (
                                        <span
                                            key={label}
                                            className="inline-flex items-center gap-1.5"
                                        >
                                            <span
                                                className="size-2.5 rounded-full"
                                                style={{ background: fill }}
                                                aria-hidden
                                            />
                                            {label} ·{' '}
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {value}
                                            </span>
                                        </span>
                                    ))}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {compared}{' '}
                                    {compared === 1 ? 'child' : 'children'}{' '}
                                    {compared === 1 ? 'has' : 'have'} at least
                                    two measurements. “Improved” means the
                                    status moved toward Normal since the
                                    previous check-up.
                                </p>
                            </>
                        )}
                    </SectionCard>

                    <SectionCard
                        title="Recoveries to Normal"
                        subtitle="Children who were SW or W, per month"
                    >
                        <ColumnChart
                            data={recoveries.map((m) => ({
                                x: monthName(m.month),
                                count: m.count,
                            }))}
                            label="Recovered"
                            ariaLabel={`Children who moved from severely wasted or wasted to Normal each month: ${recoveries.map((m) => `${monthName(m.month, 'long')} ${m.count}`).join(', ')}`}
                        />
                        <TableFallback
                            head={['Month', 'Recovered']}
                            rows={recoveries.map((m) => [
                                monthName(m.month, 'long'),
                                m.count,
                            ])}
                        />
                    </SectionCard>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <SectionCard
                        title="Needs assistance by age group"
                        subtitle="Severely wasted + wasted, age at last measurement"
                    >
                        <ul className="grid gap-4">
                            {ageGroups.map((g) => {
                                const share =
                                    g.children === 0
                                        ? 0
                                        : (g.need_assistance / g.children) *
                                          100;

                                return (
                                    <li
                                        key={g.group}
                                        className="grid gap-1.5 text-sm"
                                    >
                                        <div className="flex justify-between gap-3">
                                            <span>{g.group}</span>
                                            <span className="text-muted-foreground tabular-nums">
                                                {g.need_assistance} of{' '}
                                                {g.children} ·{' '}
                                                <strong className="text-foreground">
                                                    {percent(
                                                        g.need_assistance,
                                                        g.children,
                                                    )}
                                                </strong>
                                            </span>
                                        </div>
                                        <div
                                            className="h-2 overflow-hidden rounded-full bg-muted"
                                            aria-hidden
                                        >
                                            <div
                                                className="h-full rounded-full bg-primary"
                                                style={{
                                                    width: `${Math.min(100, (share / 20) * 100)}%`,
                                                }}
                                            />
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                        <span className="text-xs text-muted-foreground">
                            Bar length is relative to 20%.
                        </span>
                    </SectionCard>

                    <SectionCard
                        title="Measurements recorded"
                        subtitle="Per week, last 8 weeks"
                    >
                        <ColumnChart
                            data={weekly.map((w) => ({
                                x: formatDate(w.week).replace(/, \d{4}$/, ''),
                                count: w.count,
                            }))}
                            label="Measurements"
                            ariaLabel={`Measurements recorded per week over the last 8 weeks: ${weekly.map((w) => w.count).join(', ')}`}
                        />
                        <TableFallback
                            head={['Week of', 'Measurements']}
                            rows={weekly.map((w) => [
                                formatDate(w.week),
                                w.count,
                            ])}
                        />
                    </SectionCard>
                </div>

                {byBarangay && (
                    <SectionCard
                        title="Nutritional status by barangay"
                        subtitle="Latest measurement per child · from vw_barangay_status_summary"
                    >
                        <BarangayStatusTable rows={byBarangay} />
                    </SectionCard>
                )}

                <section className="grid rounded-xl border bg-card">
                    <Tabs defaultValue="overdue">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 pt-4">
                            <h2 className="pb-3 font-semibold">
                                Lists to act on
                            </h2>
                            <TabsList variant="line" aria-label="List">
                                <TabsTrigger value="overdue">
                                    Priority children overdue ·{' '}
                                    {lists.overdue.length}
                                </TabsTrigger>
                                <TabsTrigger value="never">
                                    Never measured · {lists.never.length}
                                </TabsTrigger>
                                <TabsTrigger value="worse">
                                    Got worse · {lists.worse.length}
                                </TabsTrigger>
                            </TabsList>
                        </div>
                        <TabsContent value="overdue">
                            <ListTable
                                head={[
                                    'Child',
                                    'Status',
                                    'Last measured',
                                    'Due',
                                    'Late',
                                ]}
                                empty="No priority child is overdue."
                            >
                                {lists.overdue.map((r) => (
                                    <TableRow key={r.id}>
                                        <TableCell>
                                            <ChildName
                                                id={r.id}
                                                name={r.name}
                                                link={linkChildren}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge
                                                code={r.status_code}
                                                label={
                                                    statuses.find(
                                                        (s) =>
                                                            s.code ===
                                                            r.status_code,
                                                    )?.label ?? r.status_code
                                                }
                                            />
                                        </TableCell>
                                        <TableCell>
                                            {formatDate(r.measured_on)}
                                        </TableCell>
                                        <TableCell>
                                            {formatDate(r.next_checkup_on)}
                                        </TableCell>
                                        <TableCell className="font-semibold text-destructive-foreground">
                                            {plural(r.days_late, 'day')}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </ListTable>
                            <SqlNote>
                                vw_child_latest_status WHERE needs_assistance =
                                1 AND is_overdue = 1
                            </SqlNote>
                        </TabsContent>
                        <TabsContent value="never">
                            <ListTable
                                head={[
                                    'Child',
                                    'Code',
                                    'Registered',
                                    'Registered by',
                                ]}
                                empty="Every child has at least one measurement."
                            >
                                {lists.never.map((r) => (
                                    <TableRow key={r.id}>
                                        <TableCell>
                                            <ChildName
                                                id={r.id}
                                                name={r.name}
                                                link={linkChildren}
                                            />
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {r.child_code}
                                        </TableCell>
                                        <TableCell>
                                            {formatDate(r.registered_on)}
                                        </TableCell>
                                        <TableCell>
                                            {r.registered_by ?? '—'}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </ListTable>
                            <SqlNote>
                                WHERE NOT EXISTS (SELECT 1 FROM measurements m
                                WHERE m.child_id = c.id)
                            </SqlNote>
                        </TabsContent>
                        <TabsContent value="worse">
                            <ListTable
                                head={['Child', 'Previous', 'Latest', 'Date']}
                                empty="No child got worse at their last check-up."
                            >
                                {lists.worse.map((r) => (
                                    <TableRow key={r.id}>
                                        <TableCell>
                                            <ChildName
                                                id={r.id}
                                                name={r.name}
                                                link={linkChildren}
                                            />
                                        </TableCell>
                                        {[r.previous, r.latest].map(
                                            (code, i) => (
                                                <TableCell key={i}>
                                                    <StatusBadge
                                                        code={code}
                                                        label={
                                                            statuses.find(
                                                                (s) =>
                                                                    s.code ===
                                                                    code,
                                                            )?.label ?? code
                                                        }
                                                    />
                                                </TableCell>
                                            ),
                                        )}
                                        <TableCell>
                                            {formatDate(r.measured_on)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </ListTable>
                            <SqlNote>
                                LAG() window function over each child’s
                                measurements, ordered by measured_on
                            </SqlNote>
                        </TabsContent>
                    </Tabs>
                </section>
            </div>
        </>
    );
}

function SqlNote({ children }: { children: string }) {
    return (
        <p className="border-t px-5 py-3 text-xs text-muted-foreground">
            SQL: <code className="font-mono">{children}</code>
        </p>
    );
}

Reports.layout = {
    breadcrumbs: [{ title: 'Reports', href: '/reports' }],
};
