import { Head, useForm } from '@inertiajs/react';
import { SearchX } from 'lucide-react';
import { useState } from 'react';
import StatusController from '@/actions/App/Http/Controllers/Admin/StatusController';
import { DataTable } from '@/components/app/data-table';
import type { Column } from '@/components/app/data-table';
import { DataTableToolbar } from '@/components/app/data-table-toolbar';
import { EmptyState } from '@/components/app/empty-state';
import { FilterDropdown } from '@/components/app/filter-dropdown';
import { PageHeader } from '@/components/app/page-header';
import { RowActions } from '@/components/app/row-actions';
import { StatusBadge } from '@/components/app/status-badge';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { StatusCode } from '@/lib/status';

type StatusRow = {
    id: number;
    code: StatusCode;
    label: string;
    needs_assistance: boolean;
    checkup_interval_days: number;
};

type Props = { statuses: StatusRow[]; facets: { yes: number; no: number } };

/** What fn_classify_bmi() returns each code for (describes the function; nothing is classified here). */
const RANGE: Record<StatusCode, string> = {
    SW: 'Below −3 SD',
    W: '−3 SD to below −2 SD',
    N: '−2 SD to +1 SD (+2 SD under 5)',
    OW: 'Above +1 SD (+2 SD under 5)',
    OB: 'Above +2 SD (+3 SD under 5)',
};

const columns: Column<StatusRow>[] = [
    {
        key: 'code',
        header: 'Code',
        cell: (row) => (
            <span className="font-mono font-semibold">{row.code}</span>
        ),
    },
    {
        key: 'label',
        header: 'Label',
        cell: (row) => <StatusBadge code={row.code} label={row.label} />,
    },
    {
        key: 'range',
        header: 'BMI-for-age range',
        cell: (row) => RANGE[row.code],
    },
    {
        key: 'priority',
        header: 'Priority follow-up',
        cell: (row) => (row.needs_assistance ? 'Yes' : 'No'),
    },
    {
        key: 'interval',
        header: 'Check-up every',
        className: 'text-right tabular-nums',
        cell: (row) => `${row.checkup_interval_days} days`,
    },
];

export default function AdminStatuses({ statuses, facets }: Props) {
    const [editing, setEditing] = useState<StatusRow | null>(null);
    const [viewing, setViewing] = useState<StatusRow | null>(null);
    const form = useForm({
        label: '',
        needs_assistance: false,
        checkup_interval_days: '',
    });

    const openForm = (row: StatusRow) => {
        form.clearErrors();
        form.setData({
            label: row.label,
            needs_assistance: row.needs_assistance,
            checkup_interval_days: String(row.checkup_interval_days),
        });
        setViewing(null);
        setEditing(row);
    };

    return (
        <>
            <Head title="Status settings" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow="Administration · reference data"
                    title="Status settings"
                    description="The five codes are fixed because fn_classify_bmi() returns them. You can change the label, whether a status makes a child a priority case, and how often they’re re-measured."
                />

                <DataTable
                    columns={columns}
                    rows={statuses}
                    getRowKey={(row) => row.id}
                    getRowActions={(row) => (
                        <RowActions
                            name={row.label}
                            onView={() => setViewing(row)}
                            onEdit={() => openForm(row)}
                        />
                    )}
                    toolbar={
                        <DataTableToolbar filterKeys={['priority']}>
                            <FilterDropdown
                                label="Priority"
                                param="priority"
                                options={[
                                    {
                                        value: 'yes',
                                        label: 'Priority follow-up',
                                        count: facets.yes,
                                    },
                                    {
                                        value: 'no',
                                        label: 'Routine',
                                        count: facets.no,
                                    },
                                ]}
                            />
                        </DataTableToolbar>
                    }
                    emptyState={
                        <EmptyState
                            icon={SearchX}
                            title="No matching records"
                            text="Clear the filter to see all five statuses."
                        />
                    }
                />

                <p className="text-sm text-muted-foreground">
                    Next check-up date = latest measurement date + this
                    interval, computed in the vw_child_latest_status view.
                </p>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit {editing?.code}</DialogTitle>
                        <DialogDescription>
                            Changes apply to every child the next time the
                            dashboard loads.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();

                            if (editing) {
                                form.submit(
                                    // Wayfinder types this tinyint key as a string.
                                    StatusController.update(String(editing.id)),
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => setEditing(null),
                                    },
                                );
                            }
                        }}
                    >
                        <div className="grid gap-2">
                            <Label htmlFor="status_label">Label</Label>
                            <Input
                                id="status_label"
                                value={form.data.label}
                                onChange={(e) =>
                                    form.setData('label', e.target.value)
                                }
                                aria-invalid={
                                    Boolean(form.errors.label) || undefined
                                }
                            />
                            <InputError message={form.errors.label} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="status_interval">
                                Check-up every (days)
                            </Label>
                            <Input
                                id="status_interval"
                                type="number"
                                inputMode="numeric"
                                value={form.data.checkup_interval_days}
                                onChange={(e) =>
                                    form.setData(
                                        'checkup_interval_days',
                                        e.target.value,
                                    )
                                }
                                aria-invalid={
                                    Boolean(
                                        form.errors.checkup_interval_days,
                                    ) || undefined
                                }
                                className="sm:max-w-40"
                            />
                            {form.errors.checkup_interval_days ? (
                                <InputError
                                    message={form.errors.checkup_interval_days}
                                />
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    Between 7 and 365
                                </span>
                            )}
                        </div>
                        <Label
                            htmlFor="status_priority"
                            className="flex items-start gap-3 font-normal"
                        >
                            <Checkbox
                                id="status_priority"
                                checked={form.data.needs_assistance}
                                onCheckedChange={(checked) =>
                                    form.setData(
                                        'needs_assistance',
                                        checked === true,
                                    )
                                }
                                className="mt-0.5"
                            />
                            <span className="grid gap-0.5">
                                <span className="font-medium">
                                    Priority follow-up
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Children with this status count as needing
                                    assistance and appear on the priority list.
                                </span>
                            </span>
                        </Label>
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
                        <DialogTitle>{viewing?.label}</DialogTitle>
                        <DialogDescription>
                            Code {viewing?.code} · returned by fn_classify_bmi()
                        </DialogDescription>
                    </DialogHeader>
                    {viewing && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                            <dt className="text-muted-foreground">
                                BMI-for-age range
                            </dt>
                            <dd>{RANGE[viewing.code]}</dd>
                            <dt className="text-muted-foreground">
                                Priority follow-up
                            </dt>
                            <dd>{viewing.needs_assistance ? 'Yes' : 'No'}</dd>
                            <dt className="text-muted-foreground">
                                Check-up every
                            </dt>
                            <dd>{viewing.checkup_interval_days} days</dd>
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
        </>
    );
}

AdminStatuses.layout = {
    breadcrumbs: [{ title: 'Status settings', href: '/admin/statuses' }],
};
