import { Head, router, useForm } from '@inertiajs/react';
import { Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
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
import type { AddressOptions } from '@/types/address';

type PurokRow = {
    id: number;
    name: string;
    barangay_id: number;
    barangay: string;
    municipality_id: number;
    municipality: string;
    guardians: number;
    archived_at: string | null;
};

type Props = {
    puroks: Paginator<PurokRow>;
    addressOptions: AddressOptions;
    facets: {
        municipalities: FilterOption[];
        barangays: FilterOption[];
        records: { active: number; archived: number };
    };
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const place = (row: PurokRow) => `${row.name}, ${row.barangay}`;

const columns: Column<PurokRow>[] = [
    {
        key: 'name',
        header: 'Purok',
        cell: (row) => (
            <span className="font-semibold text-foreground">{row.name}</span>
        ),
    },
    {
        key: 'barangay',
        header: 'Barangay',
        cell: (row) => (
            <>
                <span className="block">{row.barangay}</span>
                <span className="block text-xs text-muted-foreground">
                    {row.municipality}
                </span>
            </>
        ),
    },
    {
        key: 'guardians',
        header: 'Guardians living here',
        className: 'text-right tabular-nums',
        cell: (row) => row.guardians,
    },
];

export default function AdminPuroks({ puroks, addressOptions, facets }: Props) {
    const { query } = useQueryFilters();
    const [editing, setEditing] = useState<PurokRow | 'new' | null>(null);
    const [municipalityId, setMunicipalityId] = useState('');
    const [confirming, setConfirming] = useState<{
        row: PurokRow;
        action: 'archive' | 'restore';
    } | null>(null);
    const form = useForm({ barangay_id: '', name: '' });
    const anyFilter = ['q', 'municipality', 'barangay'].some(
        (key) => query[key],
    );
    const blocked =
        confirming?.action === 'archive' && confirming.row.guardians > 0;

    const openForm = (row: PurokRow | 'new') => {
        form.clearErrors();

        if (row === 'new') {
            // Start from the barangay being filtered, so adding Purok 1-7 is quick.
            const barangay = addressOptions.barangays.find(
                (b) => String(b.id) === query.barangay,
            );
            setMunicipalityId(
                barangay
                    ? String(barangay.municipality_id)
                    : (query.municipality ?? ''),
            );
            form.setData({
                barangay_id: barangay ? String(barangay.id) : '',
                name: '',
            });
        } else {
            form.setData({
                barangay_id: String(row.barangay_id),
                name: row.name,
            });
        }

        setEditing(row);
    };

    return (
        <>
            <Head title="Puroks" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow="Administration · reference data"
                    title="Puroks"
                    actions={
                        <Button onClick={() => openForm('new')}>
                            <Plus />
                            Add purok
                        </Button>
                    }
                />

                <DataTable
                    columns={columns}
                    rows={puroks.data}
                    getRowKey={(row) => row.id}
                    getArchivedOn={(row) => row.archived_at}
                    getRowActions={(row) => (
                        <RowActions
                            name={place(row)}
                            archived={row.archived_at !== null}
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
                            searchPlaceholder="Search puroks or barangays"
                            filterKeys={['municipality', 'barangay', 'records']}
                        >
                            <FilterDropdown
                                label="Municipality"
                                param="municipality"
                                options={facets.municipalities}
                            />
                            <FilterDropdown
                                label="Barangay"
                                param="barangay"
                                searchable
                                options={facets.barangays}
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
                                text="Archived puroks appear here and can be restored."
                            />
                        ) : (
                            <EmptyState
                                icon={SearchX}
                                title="No puroks here yet"
                                text="Add the barangay’s puroks so health workers can pick them in guardian addresses."
                            />
                        )
                    }
                    footer={<DataPagination paginator={puroks} noun="puroks" />}
                />

                <p className="text-sm text-muted-foreground">
                    A guardian’s address is a purok, which already gives the
                    barangay and municipality, so neither is typed twice (3NF).
                </p>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editing === 'new' ? 'Add purok' : 'Edit purok'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing === 'new'
                                ? 'Purok names must be unique within the barangay.'
                                : `Renaming updates every address in ${editing ? place(editing) : ''}. The barangay can’t change.`}
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();

                            if (editing !== null) {
                                form.submit(
                                    editing === 'new'
                                        ? PurokController.store()
                                        : PurokController.update(editing.id),
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => setEditing(null),
                                    },
                                );
                            }
                        }}
                    >
                        {editing === 'new' && (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="purok_municipality">
                                        Municipality
                                    </Label>
                                    <Combobox
                                        id="purok_municipality"
                                        options={addressOptions.municipalities.map(
                                            (m) => ({
                                                value: String(m.id),
                                                label: m.name,
                                            }),
                                        )}
                                        value={municipalityId}
                                        onChange={(value) => {
                                            setMunicipalityId(value);
                                            form.setData('barangay_id', '');
                                        }}
                                        placeholder="Select municipality"
                                        searchLabel="Search municipalities"
                                        emptyText="No municipality found."
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="purok_barangay">
                                        Barangay
                                    </Label>
                                    <Combobox
                                        id="purok_barangay"
                                        options={addressOptions.barangays
                                            .filter(
                                                (b) =>
                                                    String(
                                                        b.municipality_id,
                                                    ) === municipalityId,
                                            )
                                            .map((b) => ({
                                                value: String(b.id),
                                                label: b.name,
                                            }))}
                                        value={form.data.barangay_id}
                                        onChange={(value) =>
                                            form.setData('barangay_id', value)
                                        }
                                        placeholder="Select barangay"
                                        searchLabel="Search barangays"
                                        emptyText={
                                            municipalityId
                                                ? 'No barangay found.'
                                                : 'Select a municipality first.'
                                        }
                                        invalid={Boolean(
                                            form.errors.barangay_id,
                                        )}
                                    />
                                    <InputError
                                        message={form.errors.barangay_id}
                                    />
                                </div>
                            </>
                        )}
                        <div className="grid gap-2">
                            <Label htmlFor="purok_name">Purok name</Label>
                            <Input
                                id="purok_name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                placeholder="e.g. Purok 1"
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
                          ? `Can’t archive ${place(confirming.row)} yet`
                          : `${confirming.action === 'archive' ? 'Archive' : 'Restore'} ${place(confirming.row)}?`
                }
                description={
                    !confirming
                        ? ''
                        : blocked
                          ? `${place(confirming.row)} still has ${plural(confirming.row.guardians, 'active guardian')}. Move or archive them first.`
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
                        PurokController[confirming.action](confirming.row.id),
                        { preserveScroll: true },
                    )
                }
            />
        </>
    );
}

AdminPuroks.layout = {
    breadcrumbs: [{ title: 'Puroks', href: '/admin/puroks' }],
};
