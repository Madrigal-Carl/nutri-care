import { Head, router, useForm } from '@inertiajs/react';
import { Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import BarangayController from '@/actions/App/Http/Controllers/Admin/BarangayController';
import MunicipalityController from '@/actions/App/Http/Controllers/Admin/MunicipalityController';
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

type MunicipalityRow = {
    id: number;
    name: string;
    barangays: number;
    children: number;
    archived_at: string | null;
};

type Props = {
    municipalities: Paginator<MunicipalityRow>;
    facets: { records: { active: number; archived: number } };
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const columns: Column<MunicipalityRow>[] = [
    {
        key: 'name',
        header: 'Municipality',
        cell: (row) => (
            <>
                <span className="block font-semibold text-foreground">
                    {row.name}
                </span>
                <span className="block text-xs text-muted-foreground">
                    Marinduque
                </span>
            </>
        ),
    },
    {
        key: 'barangays',
        header: 'Barangays',
        className: 'text-right tabular-nums',
        cell: (row) => row.barangays,
    },
    {
        key: 'children',
        header: 'Children',
        className: 'text-right tabular-nums',
        cell: (row) => row.children,
    },
];

export default function AdminMunicipalities({ municipalities, facets }: Props) {
    const { query } = useQueryFilters();
    const [editing, setEditing] = useState<MunicipalityRow | 'new' | null>(
        null,
    );
    const [confirming, setConfirming] = useState<{
        row: MunicipalityRow;
        action: 'archive' | 'restore';
    } | null>(null);
    const form = useForm({ name: '' });
    const blocked =
        confirming?.action === 'archive' && confirming.row.barangays > 0;

    const openForm = (row: MunicipalityRow | 'new') => {
        form.clearErrors();
        form.setData({ name: row === 'new' ? '' : row.name });
        setEditing(row);
    };

    return (
        <>
            <Head title="Municipalities" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow="Administration · reference data"
                    title="Municipalities"
                    actions={
                        <Button onClick={() => openForm('new')}>
                            <Plus />
                            Add municipality
                        </Button>
                    }
                />

                <DataTable
                    columns={columns}
                    rows={municipalities.data}
                    getRowKey={(row) => row.id}
                    getArchivedOn={(row) => row.archived_at}
                    getRowActions={(row) => (
                        <RowActions
                            name={row.name}
                            archived={row.archived_at !== null}
                            onEdit={() => openForm(row)}
                            onArchive={() =>
                                setConfirming({ row, action: 'archive' })
                            }
                            onRestore={() =>
                                setConfirming({ row, action: 'restore' })
                            }
                            extra={{
                                label: 'View barangays',
                                onSelect: () =>
                                    router.visit(
                                        BarangayController.index({
                                            query: { municipality: row.id },
                                        }),
                                    ),
                            }}
                        />
                    )}
                    toolbar={
                        <DataTableToolbar
                            searchPlaceholder="Search municipalities"
                            filterKeys={['records']}
                        >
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
                        query.records === 'archived' && !query.q ? (
                            <EmptyState
                                icon={SearchX}
                                title="Nothing archived"
                                text="Archived municipalities appear here and can be restored."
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
                            paginator={municipalities}
                            noun="municipalities"
                        />
                    }
                />

                <p className="text-sm text-muted-foreground">
                    NutriCare covers the province of Marinduque only, so the
                    province is not stored on each record.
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
                                ? 'Add municipality'
                                : 'Edit municipality'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing === 'new'
                                ? 'A municipality of Marinduque. Names must be unique.'
                                : 'Renaming updates every address that uses it.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();

                            if (editing !== null) {
                                form.submit(
                                    editing === 'new'
                                        ? MunicipalityController.store()
                                        : MunicipalityController.update(
                                              editing.id,
                                          ),
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => setEditing(null),
                                    },
                                );
                            }
                        }}
                    >
                        <div className="grid gap-2">
                            <Label htmlFor="municipality_name">
                                Municipality name
                            </Label>
                            <Input
                                id="municipality_name"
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

            <ConfirmDialog
                open={confirming !== null}
                onOpenChange={(open) => !open && setConfirming(null)}
                blocked={blocked}
                title={
                    !confirming
                        ? ''
                        : blocked
                          ? `Can’t archive ${confirming.row.name} yet`
                          : `${confirming.action === 'archive' ? 'Archive' : 'Restore'} ${confirming.row.name}?`
                }
                description={
                    !confirming
                        ? ''
                        : blocked
                          ? `${confirming.row.name} still has ${plural(confirming.row.barangays, 'active barangay')}. Archive them first.`
                          : confirming.action === 'archive'
                            ? 'It will be hidden from address pickers. Nothing is deleted, and you can restore it from the Archived view at any time.'
                            : 'It will appear again in address pickers.'
                }
                confirmLabel={
                    confirming?.action === 'archive' ? 'Archive' : 'Restore'
                }
                tone={confirming?.action === 'archive' ? 'danger' : 'primary'}
                onConfirm={() =>
                    confirming &&
                    router.visit(
                        MunicipalityController[confirming.action](
                            confirming.row.id,
                        ),
                        { preserveScroll: true },
                    )
                }
            />
        </>
    );
}

AdminMunicipalities.layout = {
    breadcrumbs: [{ title: 'Municipalities', href: '/admin/municipalities' }],
};
