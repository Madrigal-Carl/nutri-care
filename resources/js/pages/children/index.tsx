import { Head, router } from '@inertiajs/react';
import { Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import ChildController from '@/actions/App/Http/Controllers/ChildController';
import { ConfirmDialog } from '@/components/app/confirm-dialog';
import { DataPagination } from '@/components/app/data-pagination';
import type { Paginator } from '@/components/app/data-pagination';
import { DataTable } from '@/components/app/data-table';
import type { Column } from '@/components/app/data-table';
import { DataTableToolbar } from '@/components/app/data-table-toolbar';
import { EmptyState } from '@/components/app/empty-state';
import { FilterDropdown } from '@/components/app/filter-dropdown';
import { PageHeader } from '@/components/app/page-header';
import { RowActions } from '@/components/app/row-actions';
import { StatusBadge } from '@/components/app/status-badge';
import { EditChildDialog } from '@/components/children/edit-child-dialog';
import { RegisterChildDialog } from '@/components/children/register-child-dialog';
import { Button } from '@/components/ui/button';
import { useQueryFilters } from '@/hooks/use-query-filters';
import { formatAge, formatDate, SEX_LABEL } from '@/lib/format';
import { STATUS } from '@/lib/status';
import type { StatusCode } from '@/lib/status';
import type { AddressOptions } from '@/types/address';
import type { ChildRow, GuardianOption } from '@/types/children';

type Props = {
    children: Paginator<ChildRow>;
    facets: {
        statuses: { value: StatusCode; label: string; count: number }[];
        puroks: { value: string; label: string; count: number }[];
        sexes: Partial<Record<'male' | 'female', number>>;
        records: { active: number; archived: number };
    };
    guardians: GuardianOption[];
    barangay: string;
    homeBarangayId: number;
    addressOptions: AddressOptions;
};

const fullName = (row: ChildRow) => `${row.first_name} ${row.last_name}`;

const columns: Column<ChildRow>[] = [
    {
        key: 'child',
        header: 'Child',
        cell: (row) => (
            <>
                <span className="block font-semibold text-foreground">
                    {fullName(row)}
                </span>
                <span className="block text-xs text-muted-foreground">
                    {row.child_code} · {SEX_LABEL[row.sex]}
                </span>
            </>
        ),
    },
    { key: 'age', header: 'Age', cell: (row) => formatAge(row.age_months_now) },
    { key: 'guardian', header: 'Guardian', cell: (row) => row.guardian_name },
    { key: 'purok', header: 'Purok', cell: (row) => row.purok ?? '—' },
    {
        key: 'bmi',
        header: 'BMI',
        className: 'text-right tabular-nums',
        cell: (row) => (row.bmi === null ? '—' : row.bmi.toFixed(1)),
    },
    {
        key: 'status',
        header: 'Status',
        cell: (row) =>
            row.archived_at ? (
                '—'
            ) : (
                <StatusBadge code={row.status_code} label={row.status_label} />
            ),
    },
    {
        key: 'next',
        header: 'Next check-up',
        cell: (row) =>
            row.next_checkup_on === null ? (
                '—'
            ) : row.is_overdue ? (
                <span className="font-semibold text-destructive-foreground">
                    {formatDate(row.next_checkup_on)} · overdue
                </span>
            ) : (
                formatDate(row.next_checkup_on)
            ),
    },
];

export default function ChildrenIndex({
    children,
    facets,
    guardians,
    barangay,
    homeBarangayId,
    addressOptions,
}: Props) {
    const { query } = useQueryFilters();
    const [registering, setRegistering] = useState(false);
    const [editing, setEditing] = useState<ChildRow | null>(null);
    const [confirming, setConfirming] = useState<{
        row: ChildRow;
        action: 'archive' | 'restore';
    } | null>(null);
    const showingArchived = query.records === 'archived';
    const anyFilter = ['q', 'status', 'sex', 'purok'].some((key) => query[key]);

    const runConfirmed = () => {
        if (!confirming) {
            return;
        }

        const { row, action } = confirming;
        router.visit(ChildController[action](row.id), { preserveScroll: true });
    };

    return (
        <>
            <Head title="Children" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow={`Brgy. ${barangay}`}
                    title="Children"
                    actions={
                        <Button onClick={() => setRegistering(true)}>
                            <Plus />
                            Register child
                        </Button>
                    }
                />

                <DataTable
                    columns={columns}
                    rows={children.data}
                    getRowKey={(row) => row.id}
                    getArchivedOn={(row) => row.archived_at}
                    getRowActions={(row) => (
                        <RowActions
                            name={fullName(row)}
                            archived={row.archived_at !== null}
                            onView={() =>
                                router.visit(ChildController.show(row.id))
                            }
                            onEdit={() => setEditing(row)}
                            onArchive={() =>
                                setConfirming({ row, action: 'archive' })
                            }
                            onRestore={() =>
                                setConfirming({ row, action: 'restore' })
                            }
                        />
                    )}
                    toolbar={
                        <DataTableToolbar
                            searchPlaceholder="Search by name, code or guardian"
                            filterKeys={['status', 'sex', 'purok', 'records']}
                        >
                            {!showingArchived && (
                                <FilterDropdown
                                    label="Status"
                                    param="status"
                                    multiple
                                    options={facets.statuses.map((s) => ({
                                        ...s,
                                        dot: STATUS[s.value].fill,
                                    }))}
                                />
                            )}
                            <FilterDropdown
                                label="Sex"
                                param="sex"
                                options={[
                                    {
                                        value: 'male',
                                        label: 'Boy',
                                        count: facets.sexes.male ?? 0,
                                    },
                                    {
                                        value: 'female',
                                        label: 'Girl',
                                        count: facets.sexes.female ?? 0,
                                    },
                                ]}
                            />
                            <FilterDropdown
                                label="Purok"
                                param="purok"
                                multiple
                                options={facets.puroks}
                            />
                            <FilterDropdown
                                label="Records"
                                heading="Show"
                                param="records"
                                defaultValue="active"
                                options={[
                                    {
                                        value: 'active',
                                        label: 'Active',
                                        count: facets.records.active,
                                    },
                                    {
                                        value: 'archived',
                                        label: 'Archived',
                                        count: facets.records.archived,
                                    },
                                ]}
                            />
                        </DataTableToolbar>
                    }
                    emptyState={
                        showingArchived && !anyFilter ? (
                            <EmptyState
                                icon={SearchX}
                                title="Nothing archived"
                                text="Archived records will appear here and can be restored."
                            />
                        ) : (
                            <EmptyState
                                icon={SearchX}
                                title="No matching records"
                                text="Try another search or clear the filters."
                            />
                        )
                    }
                    footer={
                        <DataPagination paginator={children} noun="children" />
                    }
                />
            </div>

            <RegisterChildDialog
                open={registering}
                onOpenChange={setRegistering}
                guardians={guardians}
                addressOptions={addressOptions}
                homeBarangayId={homeBarangayId}
            />
            <EditChildDialog
                child={editing}
                onClose={() => setEditing(null)}
                guardians={guardians}
            />
            <ConfirmDialog
                open={confirming !== null}
                onOpenChange={(open) => !open && setConfirming(null)}
                title={
                    confirming
                        ? `${confirming.action === 'archive' ? 'Archive' : 'Restore'} ${fullName(confirming.row)}?`
                        : ''
                }
                description={
                    confirming?.action === 'archive'
                        ? 'Use this for children who moved away or duplicate records. They’ll be hidden from lists, follow-ups and reports, and their measurements are kept. You can restore them from the Archived view.'
                        : 'It will appear again in lists, dashboards and reports.'
                }
                confirmLabel={
                    confirming?.action === 'archive' ? 'Archive' : 'Restore'
                }
                tone={confirming?.action === 'archive' ? 'danger' : 'primary'}
                onConfirm={runConfirmed}
            />
        </>
    );
}

ChildrenIndex.layout = {
    breadcrumbs: [{ title: 'Children', href: '/children' }],
};
