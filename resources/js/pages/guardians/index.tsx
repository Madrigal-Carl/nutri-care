import { Head, router, useForm } from '@inertiajs/react';
import { Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import GuardianController from '@/actions/App/Http/Controllers/GuardianController';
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
import { GuardianFields } from '@/components/guardians/guardian-fields';
import type { GuardianFieldValues } from '@/components/guardians/guardian-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useQueryFilters } from '@/hooks/use-query-filters';
import type { AddressOptions } from '@/types/address';

type GuardianRow = {
    id: number;
    first_name: string;
    last_name: string;
    contact_number: string | null;
    purok_id: number;
    address_line: string | null;
    address: string;
    purok: string;
    active_children: number;
    archived_at: string | null;
};

type Props = {
    guardians: Paginator<GuardianRow>;
    facets: {
        puroks: { value: string; label: string; count: number }[];
        children: { has: number; none: number };
        records: { active: number; archived: number };
    };
    barangay: string;
    homeBarangayId: number;
    addressOptions: AddressOptions;
};

const fullName = (row: GuardianRow) => `${row.first_name} ${row.last_name}`;
const childCount = (n: number) =>
    `${n} active ${n === 1 ? 'child' : 'children'}`;

const columns: Column<GuardianRow>[] = [
    {
        key: 'guardian',
        header: 'Guardian',
        cell: (row) => (
            <>
                <span className="block font-semibold text-foreground">
                    {fullName(row)}
                </span>
                <span className="block text-xs text-muted-foreground">
                    {row.contact_number ?? 'No contact number'}
                </span>
            </>
        ),
    },
    { key: 'address', header: 'Address', cell: (row) => row.address },
    { key: 'purok', header: 'Purok', cell: (row) => row.purok },
    {
        key: 'children',
        header: 'Children',
        className: 'text-right tabular-nums',
        cell: (row) => row.active_children,
    },
];

const emptyGuardian: GuardianFieldValues = {
    first_name: '',
    last_name: '',
    contact_number: '',
    purok_id: '',
    address_line: '',
};

export default function GuardiansIndex({
    guardians,
    facets,
    barangay,
    homeBarangayId,
    addressOptions,
}: Props) {
    const { query } = useQueryFilters();
    const [editing, setEditing] = useState<GuardianRow | 'new' | null>(null);
    const [viewing, setViewing] = useState<GuardianRow | null>(null);
    const [confirming, setConfirming] = useState<{
        row: GuardianRow;
        action: 'archive' | 'restore';
    } | null>(null);
    const form = useForm<GuardianFieldValues>(emptyGuardian);
    const showingArchived = query.records === 'archived';
    const anyFilter = ['q', 'purok', 'children'].some((key) => query[key]);

    const openForm = (row: GuardianRow | 'new') => {
        form.clearErrors();
        form.setData(
            row === 'new'
                ? emptyGuardian
                : {
                      first_name: row.first_name,
                      last_name: row.last_name,
                      contact_number: row.contact_number ?? '',
                      purok_id: String(row.purok_id),
                      address_line: row.address_line ?? '',
                  },
        );
        setViewing(null);
        setEditing(row);
    };

    const save = () => {
        if (editing === null) {
            return;
        }

        form.submit(
            editing === 'new'
                ? GuardianController.store()
                : GuardianController.update(editing.id),
            {
                preserveScroll: true,
                onSuccess: () => setEditing(null),
            },
        );
    };

    const blocked =
        confirming?.action === 'archive' && confirming.row.active_children > 0;

    return (
        <>
            <Head title="Guardians" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow={`Brgy. ${barangay}`}
                    title="Guardians"
                    actions={
                        <Button onClick={() => openForm('new')}>
                            <Plus />
                            Add guardian
                        </Button>
                    }
                />

                <DataTable
                    columns={columns}
                    rows={guardians.data}
                    getRowKey={(row) => row.id}
                    getArchivedOn={(row) => row.archived_at}
                    getRowActions={(row) => (
                        <RowActions
                            name={fullName(row)}
                            archived={row.archived_at !== null}
                            onView={() => setViewing(row)}
                            onEdit={() => openForm(row)}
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
                            searchPlaceholder="Search by name or contact number"
                            filterKeys={['purok', 'children', 'records']}
                        >
                            <FilterDropdown
                                label="Purok"
                                param="purok"
                                multiple
                                options={facets.puroks}
                            />
                            <FilterDropdown
                                label="Children"
                                param="children"
                                options={[
                                    {
                                        value: 'has',
                                        label: 'Has active children',
                                        count: facets.children.has,
                                    },
                                    {
                                        value: 'none',
                                        label: 'No active children',
                                        count: facets.children.none,
                                    },
                                ]}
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
                        <DataPagination
                            paginator={guardians}
                            noun="guardians"
                        />
                    }
                />
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editing === 'new'
                                ? 'Add guardian'
                                : 'Edit guardian'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing === 'new'
                                ? 'Parent or caregiver who brings the child to the health center.'
                                : 'Update contact and address details.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="grid gap-5"
                        onSubmit={(e) => {
                            e.preventDefault();
                            save();
                        }}
                    >
                        <GuardianFields
                            values={form.data}
                            onChange={(key, value) => form.setData(key, value)}
                            errors={form.errors}
                            address={addressOptions}
                            homeBarangayId={homeBarangayId}
                        />
                        <DialogFooter className="gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditing(null)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                Save
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={viewing !== null}
                onOpenChange={(open) => !open && setViewing(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {viewing && fullName(viewing)}
                        </DialogTitle>
                        <DialogDescription>
                            {viewing && childCount(viewing.active_children)}
                        </DialogDescription>
                    </DialogHeader>
                    {viewing && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                            <dt className="text-muted-foreground">Contact</dt>
                            <dd>{viewing.contact_number ?? '—'}</dd>
                            <dt className="text-muted-foreground">Address</dt>
                            <dd>{viewing.address}</dd>
                            <dt className="text-muted-foreground">Record</dt>
                            <dd>Brgy. {barangay}</dd>
                        </dl>
                    )}
                    <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setViewing(null)}
                        >
                            Close
                        </Button>
                        {viewing && viewing.archived_at === null && (
                            <Button onClick={() => openForm(viewing)}>
                                Edit
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={confirming !== null}
                onOpenChange={(open) => !open && setConfirming(null)}
                blocked={blocked}
                title={
                    !confirming
                        ? ''
                        : blocked
                          ? `Can’t archive ${fullName(confirming.row)} yet`
                          : `${confirming.action === 'archive' ? 'Archive' : 'Restore'} ${fullName(confirming.row)}?`
                }
                description={
                    !confirming
                        ? ''
                        : blocked
                          ? `${fullName(confirming.row)} still has ${childCount(confirming.row.active_children)}. Archive the children or move them to another guardian first.`
                          : confirming.action === 'archive'
                            ? 'It will be hidden from lists, dashboards and reports. Nothing is deleted, and you can restore it from the Archived view at any time.'
                            : 'It will appear again in lists, dashboards and reports.'
                }
                confirmLabel={
                    confirming?.action === 'archive' ? 'Archive' : 'Restore'
                }
                tone={confirming?.action === 'archive' ? 'danger' : 'primary'}
                onConfirm={() =>
                    confirming &&
                    router.visit(
                        GuardianController[confirming.action](
                            confirming.row.id,
                        ),
                        { preserveScroll: true },
                    )
                }
            />
        </>
    );
}

GuardiansIndex.layout = {
    breadcrumbs: [{ title: 'Guardians', href: '/guardians' }],
};
