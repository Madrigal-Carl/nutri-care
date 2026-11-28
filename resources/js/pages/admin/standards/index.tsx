import { Head, router, useForm } from '@inertiajs/react';
import { RotateCcw, SearchX } from 'lucide-react';
import { useState } from 'react';
import StandardController from '@/actions/App/Http/Controllers/Admin/StandardController';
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
import { Textarea } from '@/components/ui/textarea';
import { formatAge, formatDate, SEX_LABEL } from '@/lib/format';
import type { Sex } from '@/types/children';

type StandardRow = {
    id: number;
    sex: Sex;
    age_months: number;
    severe_low: number;
    low: number;
    high: number;
    very_high: number;
    source: string;
    change_note: string | null;
    updated_by: string | null;
    updated_at: string | null;
};

type Props = { standards: Paginator<StandardRow>; modifiedCount: number };

type CutoffKey = 'severe_low' | 'low' | 'high' | 'very_high';

const CUTOFFS: [CutoffKey, string][] = [
    ['severe_low', 'Severely wasted below'],
    ['low', 'Wasted below'],
    ['high', 'Normal up to'],
    ['very_high', 'Overweight up to'],
];

const is2006 = (row: StandardRow) => row.source.includes('2006');
const sdSet = (row: StandardRow) =>
    is2006(row) ? '−3, −2, +2, +3 SD' : '−3, −2, +1, +2 SD';

function ValuesBadge({ row }: { row: StandardRow }) {
    if (!row.updated_by) {
        return (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-muted-foreground">
                WHO default
            </span>
        );
    }

    return (
        <>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                Modified
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
                {row.updated_by}
                {row.updated_at && ` · ${formatDate(row.updated_at)}`}
            </span>
        </>
    );
}

const columns: Column<StandardRow>[] = [
    { key: 'sex', header: 'Sex', cell: (row) => SEX_LABEL[row.sex] },
    {
        key: 'age',
        header: 'Age',
        cell: (row) => (
            <>
                <span className="block">{row.age_months} months</span>
                <span className="block text-xs text-muted-foreground">
                    {formatAge(row.age_months)}
                </span>
            </>
        ),
    },
    ...CUTOFFS.map(([key, label]): Column<StandardRow> => ({
        key,
        header: label,
        className: 'text-right tabular-nums',
        cell: (row) => row[key].toFixed(2),
    })),
    {
        key: 'source',
        header: 'Source',
        cell: (row) => (
            <>
                <span className="block whitespace-nowrap">
                    {is2006(row) ? 'WHO 2006 standards' : 'WHO 2007 reference'}
                </span>
                <span className="block text-xs text-muted-foreground">
                    {sdSet(row)}
                </span>
            </>
        ),
    },
    {
        key: 'values',
        header: 'Values',
        cell: (row) => <ValuesBadge row={row} />,
    },
];

const emptyForm = {
    severe_low: '',
    low: '',
    high: '',
    very_high: '',
    change_note: '',
};

export default function AdminStandards({ standards, modifiedCount }: Props) {
    const [editing, setEditing] = useState<StandardRow | null>(null);
    const [viewing, setViewing] = useState<StandardRow | null>(null);
    const [resetting, setResetting] = useState<StandardRow | 'all' | null>(
        null,
    );
    const form = useForm(emptyForm);
    const describe = (row: StandardRow) =>
        `${SEX_LABEL[row.sex]}, ${row.age_months} months`;

    const openForm = (row: StandardRow) => {
        form.clearErrors();
        form.setData({
            severe_low: String(row.severe_low),
            low: String(row.low),
            high: String(row.high),
            very_high: String(row.very_high),
            change_note: '',
        });
        setViewing(null);
        setEditing(row);
    };

    return (
        <>
            <Head title="WHO reference" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow="Administration · reference data"
                    title="WHO reference"
                    description="The BMI-for-age cut-offs fn_classify_bmi() uses to classify every child. They start as the official WHO values. Change one only for a documented reason; you can always reset it."
                    actions={
                        <Button
                            variant="outline"
                            onClick={() => setResetting('all')}
                            disabled={modifiedCount === 0}
                        >
                            <RotateCcw />
                            Restore all WHO defaults
                        </Button>
                    }
                />

                <DataTable
                    columns={columns}
                    rows={standards.data}
                    getRowKey={(row) => row.id}
                    getRowActions={(row) => (
                        <RowActions
                            name={describe(row)}
                            onView={() => setViewing(row)}
                            onEdit={() => openForm(row)}
                            extra={
                                row.updated_by
                                    ? {
                                          label: 'Reset to WHO default',
                                          onSelect: () => setResetting(row),
                                      }
                                    : undefined
                            }
                        />
                    )}
                    toolbar={
                        <DataTableToolbar
                            filterKeys={['sex', 'source', 'values']}
                        >
                            <FilterDropdown
                                label="Sex"
                                param="sex"
                                options={[
                                    { value: 'male', label: 'Boys' },
                                    { value: 'female', label: 'Girls' },
                                ]}
                            />
                            <FilterDropdown
                                label="Source"
                                param="source"
                                options={[
                                    {
                                        value: '2006',
                                        label: 'WHO 2006 standards (0–60 months)',
                                    },
                                    {
                                        value: '2007',
                                        label: 'WHO 2007 reference (61–144 months)',
                                    },
                                ]}
                            />
                            <FilterDropdown
                                label="Values"
                                param="values"
                                options={[
                                    { value: 'default', label: 'WHO default' },
                                    {
                                        value: 'modified',
                                        label: 'Modified',
                                        count: modifiedCount,
                                    },
                                ]}
                            />
                        </DataTableToolbar>
                    }
                    emptyState={
                        <EmptyState
                            icon={SearchX}
                            title="No matching rows"
                            text="No cut-off row matches these filters."
                        />
                    }
                    footer={
                        <DataPagination paginator={standards} noun="rows" />
                    }
                />
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            Edit cut-offs · {editing && describe(editing)}
                        </DialogTitle>
                        <DialogDescription>
                            Each value must be higher than the one before it.
                            The official WHO value is kept, so you can reset
                            later.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();

                            if (editing) {
                                form.submit(
                                    StandardController.update(editing.id),
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => setEditing(null),
                                    },
                                );
                            }
                        }}
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            {CUTOFFS.map(([key, label]) => (
                                <div
                                    key={key}
                                    className="grid content-start gap-2"
                                >
                                    <Label htmlFor={`std_${key}`}>
                                        {label}
                                    </Label>
                                    <Input
                                        id={`std_${key}`}
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        value={form.data[key]}
                                        onChange={(e) =>
                                            form.setData(key, e.target.value)
                                        }
                                        aria-invalid={
                                            Boolean(form.errors[key]) ||
                                            undefined
                                        }
                                    />
                                    {form.errors[key] ? (
                                        <InputError
                                            message={form.errors[key]}
                                        />
                                    ) : (
                                        key === 'very_high' && (
                                            <span className="text-xs text-muted-foreground">
                                                Above this = Obese
                                            </span>
                                        )
                                    )}
                                </div>
                            ))}
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="std_note">
                                Reason for the change
                            </Label>
                            <Textarea
                                id="std_note"
                                rows={2}
                                maxLength={255}
                                value={form.data.change_note}
                                onChange={(e) =>
                                    form.setData('change_note', e.target.value)
                                }
                                aria-invalid={
                                    Boolean(form.errors.change_note) ||
                                    undefined
                                }
                                placeholder="e.g. corrected a typing error against the WHO table"
                            />
                            <InputError message={form.errors.change_note} />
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
                        <DialogTitle>
                            {viewing && describe(viewing)}
                        </DialogTitle>
                        <DialogDescription>
                            {viewing &&
                                (is2006(viewing)
                                    ? 'WHO 2006 standards'
                                    : 'WHO 2007 reference')}{' '}
                            · used by fn_classify_bmi()
                        </DialogDescription>
                    </DialogHeader>
                    {viewing && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                            {CUTOFFS.map(([key, label]) => (
                                <div key={key} className="contents">
                                    <dt className="text-muted-foreground">
                                        {label}
                                    </dt>
                                    <dd className="tabular-nums">
                                        {viewing[key].toFixed(2)}
                                    </dd>
                                </div>
                            ))}
                            <dt className="text-muted-foreground">SD set</dt>
                            <dd>{sdSet(viewing)}</dd>
                            <dt className="text-muted-foreground">Values</dt>
                            <dd>
                                {viewing.updated_by
                                    ? `Modified by ${viewing.updated_by}${viewing.updated_at ? ` on ${formatDate(viewing.updated_at)}` : ''}`
                                    : 'WHO default'}
                            </dd>
                            {viewing.change_note && (
                                <>
                                    <dt className="text-muted-foreground">
                                        Reason
                                    </dt>
                                    <dd>{viewing.change_note}</dd>
                                </>
                            )}
                        </dl>
                    )}
                    <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setViewing(null)}
                        >
                            Close
                        </Button>
                        {viewing && (
                            <Button onClick={() => openForm(viewing)}>
                                Edit
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={resetting !== null}
                onOpenChange={(open) => !open && setResetting(null)}
                title={
                    resetting === 'all'
                        ? 'Restore all WHO defaults?'
                        : `Reset ${resetting ? describe(resetting) : ''} to the WHO default?`
                }
                description={
                    resetting === 'all'
                        ? `${modifiedCount} modified ${modifiedCount === 1 ? 'row goes' : 'rows go'} back to the official WHO values. Every child is re-classified with them immediately.`
                        : 'The four cut-offs go back to the official WHO values and the reason is cleared. Children are re-classified immediately.'
                }
                confirmLabel={resetting === 'all' ? 'Restore all' : 'Reset'}
                tone="danger"
                onConfirm={() =>
                    resetting &&
                    router.visit(
                        resetting === 'all'
                            ? StandardController.resetAll()
                            : StandardController.reset(resetting.id),
                        {
                            preserveScroll: true,
                        },
                    )
                }
            />
        </>
    );
}

AdminStandards.layout = {
    breadcrumbs: [{ title: 'WHO reference', href: '/admin/standards' }],
};
