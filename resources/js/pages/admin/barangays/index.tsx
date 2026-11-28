import { Head, router, useForm } from '@inertiajs/react';
import { Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import BarangayController from '@/actions/App/Http/Controllers/Admin/BarangayController';
import PurokController from '@/actions/App/Http/Controllers/Admin/PurokController';
import { Combobox } from '@/components/app/combobox';
import { ConfirmDialog } from '@/components/app/confirm-dialog';
import { DataPagination } from '@/components/app/data-pagination';
import type { Paginator } from '@/components/app/data-pagination';
import { DataTable } from '@/components/app/data-table';
import type { Column } from '@/components/app/data-table';
import { DataTableToolbar } from '@/components/app/data-table-toolbar';
import { EmptyState } from '@/components/app/empty-state';
import { FilterDropdown } from '@/components/app/filter-dropdown';
import type { FilterOption } from '@/components/app/filter-dropdown';
import { PageHeader } from '@/components/app/page-header';
import { RowActions } from '@/components/app/row-actions';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useQueryFilters } from '@/hooks/use-query-filters';

type BarangayRow = {
    id: number;
    name: string;
    municipality_id: number;
    municipality: string;
    health_workers: number;
    guardians: number;
    residents: number;
    puroks: number;
    children: number;
    archived_at: string | null;
};

type Props = {
    barangays: Paginator<BarangayRow>;
    municipalities: { id: number; name: string }[];
    facets: {
        municipalities: FilterOption[];
        usage: { in_use: number; unused: number };
        records: { active: number; archived: number };
    };
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "2 active guardians and 1 health worker", or null when nothing keeps it in use. */
function inUse(row: BarangayRow): string | null {
    const parts = [
        row.guardians > 0 ? plural(row.guardians, 'active guardian') : null,
        row.health_workers > 0
            ? plural(row.health_workers, 'health worker')
            : null,
        // Residents are usually the same guardians; mention them only when nothing else blocks.
        row.guardians === 0 && row.health_workers === 0 && row.residents > 0
            ? `${plural(row.residents, 'guardian')} living in its puroks`
            : null,
    ].filter(Boolean);

    return parts.length ? parts.join(' and ') : null;
}

const columns: Column<BarangayRow>[] = [
    {
        key: 'name',
        header: 'Barangay',
        cell: (row) => (
            <>
                <span className="block font-semibold text-foreground">
                    {row.name}
                </span>
                <span className="block text-xs text-muted-foreground">
                    {row.municipality}
                </span>
            </>
        ),
    },
    {
        key: 'puroks',
        header: 'Puroks',
        className: 'text-right tabular-nums',
        cell: (row) => row.puroks,
    },
    {
        key: 'workers',
        header: 'Health workers',
        className: 'text-right tabular-nums',
        cell: (row) => row.health_workers,
    },
    {
        key: 'guardians',
        header: 'Guardians',
        className: 'text-right tabular-nums',
        cell: (row) => row.guardians,
    },
    {
        key: 'children',
        header: 'Children',
        className: 'text-right tabular-nums',
        cell: (row) => row.children,
    },
];

export default function AdminBarangays({
    barangays,
    municipalities,
    facets,
}: Props) {
    const { query } = useQueryFilters();
    const [editing, setEditing] = useState<BarangayRow | 'new' | null>(null);
    const [viewing, setViewing] = useState<BarangayRow | null>(null);
    const [confirming, setConfirming] = useState<{
        row: BarangayRow;
        action: 'archive' | 'restore';
    } | null>(null);
    const form = useForm({ name: '', municipality_id: '' });
    const anyFilter = ['q', 'municipality', 'usage'].some((key) => query[key]);
    const blockedBy =
        confirming?.action === 'archive' ? inUse(confirming.row) : null;

    const openForm = (row: BarangayRow | 'new') => {
        form.clearErrors();
        form.setData(
            row === 'new'
                ? { name: '', municipality_id: query.municipality ?? '' }
                : {
                      name: row.name,
                      municipality_id: String(row.municipality_id),
                  },
        );
        setViewing(null);
        setEditing(row);
    };

    return (
        <>
            <Head title="Barangays" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow="Administration · reference data"
                    title="Barangays"
                    actions={
                        <Button onClick={() => openForm('new')}>
                            <Plus />
                            Add barangay
                        </Button>
                    }
                />

                <DataTable
                    columns={columns}
                    rows={barangays.data}
                    getRowKey={(row) => row.id}
                    getArchivedOn={(row) => row.archived_at}
                    getRowActions={(row) => (
                        <RowActions
                            name={row.name}
                            archived={row.archived_at !== null}
                            onView={() => setViewing(row)}
                            onEdit={() => openForm(row)}
                            onArchive={() =>
                                setConfirming({ row, action: 'archive' })
                            }
                            onRestore={() =>
                                setConfirming({ row, action: 'restore' })
                            }
                            extra={{
                                label: 'Manage puroks',
                                onSelect: () =>
                                    router.visit(
                                        PurokController.index({
                                            query: {
                                                municipality:
                                                    row.municipality_id,
                                                barangay: row.id,
                                            },
                                        }),
                                    ),
                            }}
                        />
                    )}
                    toolbar={
                        <DataTableToolbar
                            searchPlaceholder="Search barangays"
                            filterKeys={['municipality', 'usage', 'records']}
                        >
                            <FilterDropdown
                                label="Municipality"
                                param="municipality"
                                options={facets.municipalities}
                            />
                            <FilterDropdown
                                label="Usage"
                                param="usage"
                                options={[
                                    {
                                        value: 'in_use',
                                        label: 'In use',
                                        count: facets.usage.in_use,
                                    },
                                    {
                                        value: 'unused',
                                        label: 'Not in use',
                                        count: facets.usage.unused,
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
                        query.records === 'archived' && !anyFilter ? (
                            <EmptyState
                                icon={SearchX}
                                title="Nothing archived"
                                text="Archived barangays appear here and can be restored."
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
                            paginator={barangays}
                            noun="barangays"
                        />
                    }
                />

                <p className="text-sm text-muted-foreground">
                    Children belong to a barangay through their guardian, so a
                    child’s barangay is never stored twice (3NF).
                </p>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editing === 'new'
                                ? 'Add barangay'
                                : 'Edit barangay'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing === 'new'
                                ? 'Barangay names must be unique within the municipality.'
                                : 'Renaming updates every record that uses it.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();

                            if (editing !== null) {
                                form.submit(
                                    editing === 'new'
                                        ? BarangayController.store()
                                        : BarangayController.update(editing.id),
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => setEditing(null),
                                    },
                                );
                            }
                        }}
                    >
                        <div className="grid gap-2">
                            <Label htmlFor="barangay_municipality">
                                Municipality
                            </Label>
                            <Combobox
                                id="barangay_municipality"
                                options={municipalities.map((m) => ({
                                    value: String(m.id),
                                    label: m.name,
                                }))}
                                value={form.data.municipality_id}
                                onChange={(value) =>
                                    form.setData('municipality_id', value)
                                }
                                placeholder="Select municipality"
                                searchLabel="Search municipalities"
                                emptyText="No municipality found."
                                invalid={Boolean(form.errors.municipality_id)}
                            />
                            <InputError message={form.errors.municipality_id} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="barangay_name">Barangay name</Label>
                            <Input
                                id="barangay_name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                aria-invalid={
                                    Boolean(form.errors.name) || undefined
                                }
                            />
                            <InputError message={form.errors.name} />
                        </div>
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
                        <DialogTitle>{viewing?.name}</DialogTitle>
                        <DialogDescription>
                            {viewing?.municipality}
                        </DialogDescription>
                    </DialogHeader>
                    {viewing && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                            <dt className="text-muted-foreground">
                                Health workers
                            </dt>
                            <dd>{viewing.health_workers} active</dd>
                            <dt className="text-muted-foreground">Puroks</dt>
                            <dd>{viewing.puroks} active</dd>
                            <dt className="text-muted-foreground">Guardians</dt>
                            <dd>{viewing.guardians} active</dd>
                            <dt className="text-muted-foreground">Children</dt>
                            <dd>{viewing.children} active</dd>
                            <dt className="text-muted-foreground">Status</dt>
                            <dd>
                                {viewing.archived_at
                                    ? 'Archived'
                                    : inUse(viewing)
                                      ? 'In use'
                                      : 'Not in use'}
                            </dd>
                        </dl>
                    )}
                    <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setViewing(null)}
                        >
                            Close
                        </Button>
                        {viewing && !viewing.archived_at && (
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
                blocked={blockedBy !== null}
                title={
                    !confirming
                        ? ''
                        : blockedBy
                          ? `Can’t archive ${confirming.row.name} yet`
                          : `${confirming.action === 'archive' ? 'Archive' : 'Restore'} ${confirming.row.name}?`
                }
                description={
                    !confirming
                        ? ''
                        : blockedBy
                          ? `${confirming.row.name} still has ${blockedBy}. Move or archive them first.`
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
                        BarangayController[confirming.action](
                            confirming.row.id,
                        ),
                        { preserveScroll: true },
                    )
                }
            />
        </>
    );
}

AdminBarangays.layout = {
    breadcrumbs: [{ title: 'Barangays', href: '/admin/barangays' }],
};
