import { Head, Link, router } from '@inertiajs/react';
import { CalendarCheck, Printer } from 'lucide-react';
import { DataTable } from '@/components/app/data-table';
import type { Column } from '@/components/app/data-table';
import { EmptyState } from '@/components/app/empty-state';
import { PageHeader } from '@/components/app/page-header';
import { StatusBadge } from '@/components/app/status-badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatAge, formatDate, SEX_LABEL } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dueText } from '@/types/follow-ups';
import type { FollowUpRow } from '@/types/follow-ups';

type Tab = 'overdue' | 'week' | 'later';

type Props = {
    tab: Tab;
    counts: Record<Tab, number>;
    rows: FollowUpRow[];
    barangay: string;
};

const TABS: { value: Tab; label: string; empty: string }[] = [
    {
        value: 'overdue',
        label: 'Overdue',
        empty: 'No overdue follow-ups. Every child is on schedule.',
    },
    {
        value: 'week',
        label: 'Due in 7 days',
        empty: 'No check-ups due in the next 7 days.',
    },
    { value: 'later', label: 'Later', empty: 'No later check-ups scheduled.' },
];

const columns: Column<FollowUpRow>[] = [
    {
        key: 'child',
        header: 'Child',
        cell: (row) => (
            <>
                <Link
                    href={`/children/${row.id}`}
                    className="block font-semibold text-foreground hover:underline"
                >
                    {row.first_name} {row.last_name}
                </Link>
                <span className="block text-xs text-muted-foreground">
                    {SEX_LABEL[row.sex]} · {formatAge(row.age_months_now)} ·{' '}
                    {row.address ?? 'No address'}
                </span>
            </>
        ),
    },
    {
        key: 'status',
        header: 'Status',
        cell: (row) => (
            <StatusBadge code={row.status_code} label={row.status_label} />
        ),
    },
    {
        key: 'last',
        header: 'Last measured',
        cell: (row) => formatDate(row.measured_on),
    },
    {
        key: 'due',
        header: 'Due',
        cell: (row) => (
            <>
                <span className="block">{formatDate(row.next_checkup_on)}</span>
                <span
                    className={cn(
                        'block text-xs',
                        row.days_until < 0
                            ? 'font-medium text-destructive-foreground'
                            : 'text-muted-foreground',
                    )}
                >
                    {dueText(row.days_until)}
                </span>
            </>
        ),
    },
    {
        key: 'guardian',
        header: 'Guardian',
        cell: (row) => (
            <>
                <span className="block">{row.guardian_name}</span>
                <span className="block text-xs text-muted-foreground">
                    {row.contact_number ?? 'No contact number'}
                </span>
            </>
        ),
    },
];

export default function FollowUps({ tab, counts, rows, barangay }: Props) {
    const current = TABS.find((t) => t.value === tab)!;

    return (
        <>
            <Head title="Follow-ups" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow={`Brgy. ${barangay} · next check-up = last measurement + status interval`}
                    title="Follow-ups"
                    actions={
                        <Button
                            variant="outline"
                            onClick={() => window.print()}
                            className="print:hidden"
                        >
                            <Printer />
                            Print list
                        </Button>
                    }
                />

                <Tabs
                    value={tab}
                    onValueChange={(value) =>
                        router.get(
                            '/follow-ups',
                            { tab: value },
                            {
                                preserveState: true,
                                preserveScroll: true,
                                replace: true,
                            },
                        )
                    }
                >
                    <TabsList className="print:hidden">
                        {TABS.map((t) => (
                            <TabsTrigger
                                key={t.value}
                                value={t.value}
                                className="gap-2"
                            >
                                {t.label}
                                <span
                                    className={cn(
                                        'rounded-full px-1.5 text-xs font-semibold tabular-nums',
                                        t.value === 'overdue' &&
                                            counts.overdue > 0
                                            ? 'bg-destructive/10 text-destructive-foreground'
                                            : 'bg-muted-foreground/10',
                                    )}
                                >
                                    {counts[t.value]}
                                </span>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    <h2 className="hidden text-lg font-semibold print:block">
                        {current.label} ({counts[tab]})
                    </h2>

                    <TabsContent value={tab}>
                        <DataTable
                            columns={columns}
                            rows={rows}
                            getRowKey={(row) => row.id}
                            getRowActions={(row) => (
                                <Button
                                    variant={
                                        row.days_until < 0
                                            ? 'default'
                                            : 'outline'
                                    }
                                    size="sm"
                                    asChild
                                    className="print:hidden"
                                >
                                    <Link
                                        href={`/measurements/create?child=${row.id}`}
                                    >
                                        Measure now
                                    </Link>
                                </Button>
                            )}
                            emptyState={
                                <EmptyState
                                    icon={CalendarCheck}
                                    title="Nothing here"
                                    text={current.empty}
                                />
                            }
                        />
                    </TabsContent>
                </Tabs>

                <p className="text-sm text-muted-foreground">
                    Each status has its own check-up interval (priority children
                    are re-measured soonest). The administrator sets the
                    intervals in Status settings.
                </p>
            </div>
        </>
    );
}

FollowUps.layout = {
    breadcrumbs: [{ title: 'Follow-ups', href: '/follow-ups' }],
};
