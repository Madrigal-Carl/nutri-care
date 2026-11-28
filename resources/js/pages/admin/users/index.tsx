import { Head, router, useForm } from '@inertiajs/react';
import { Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useQueryFilters } from '@/hooks/use-query-filters';
import { formatDate } from '@/lib/format';

type UserRow = {
    id: number;
    name: string;
    email: string;
    barangay_id: number | null;
    barangay: string | null;
    verified: boolean;
    is_active: boolean;
    children_recorded: number;
    last_login_at: string | null;
    invited_at: string | null;
};

type Props = {
    users: Paginator<UserRow>;
    facets: {
        barangays: FilterOption[];
        email: { verified: number; pending: number };
        records: { active: number; deactivated: number };
    };
    barangays: { id: number; name: string }[];
};

type Confirm = { row: UserRow; action: 'deactivate' | 'reactivate' };

/** "Today, 4:15 PM", "Yesterday", or a date. */
function lastLogin(row: UserRow): string {
    if (!row.last_login_at) {
        return row.invited_at
            ? `Not yet · invited ${formatDate(row.invited_at)}`
            : 'Not yet';
    }

    const at = new Date(row.last_login_at);
    const days = Math.round(
        (new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) /
            86_400_000,
    );

    if (days === 0) {
        return `Today, ${at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
    }

    return days === 1
        ? 'Yesterday'
        : formatDate(at.toLocaleDateString('en-CA'));
}

function EmailBadge({ verified }: { verified: boolean }) {
    return verified ? (
        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-green-800 dark:bg-green-950 dark:text-green-200">
            Verified
        </span>
    ) : (
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            Pending
        </span>
    );
}

const columns: Column<UserRow>[] = [
    {
        key: 'user',
        header: 'Health worker',
        cell: (row) => (
            <>
                <span className="block font-semibold text-foreground">
                    {row.name}
                </span>
                <span className="block text-xs text-muted-foreground">
                    {row.email}
                </span>
            </>
        ),
    },
    { key: 'barangay', header: 'Barangay', cell: (row) => row.barangay ?? '—' },
    {
        key: 'email',
        header: 'Email',
        cell: (row) => <EmailBadge verified={row.verified} />,
    },
    {
        key: 'children',
        header: 'Children recorded',
        className: 'text-right tabular-nums',
        cell: (row) => row.children_recorded,
    },
    { key: 'login', header: 'Last login', cell: (row) => lastLogin(row) },
];

const emptyForm = { name: '', email: '', barangay_id: '' };

export default function AdminUsers({ users, facets, barangays }: Props) {
    const { query } = useQueryFilters();
    const [editing, setEditing] = useState<UserRow | 'new' | null>(null);
    const [viewing, setViewing] = useState<UserRow | null>(null);
    const [confirming, setConfirming] = useState<Confirm | null>(null);
    const form = useForm(emptyForm);
    const anyFilter = ['q', 'barangay', 'email'].some((key) => query[key]);

    const openForm = (row: UserRow | 'new') => {
        form.clearErrors();
        form.setData(
            row === 'new'
                ? emptyForm
                : {
                      name: row.name,
                      email: row.email,
                      barangay_id: String(row.barangay_id ?? ''),
                  },
        );
        setViewing(null);
        setEditing(row);
    };

    const resend = (row: UserRow) =>
        router.visit(UserController.resendInvite(row.id), {
            preserveScroll: true,
        });

    return (
        <>
            <Head title="Health workers" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow="Administration · health worker accounts · public sign-up is off"
                    title="Health workers"
                    actions={
                        <Button onClick={() => openForm('new')}>
                            <Plus />
                            Add health worker
                        </Button>
                    }
                />

                <DataTable
                    columns={columns}
                    rows={users.data}
                    getRowKey={(row) => row.id}
                    getRowActions={(row) => (
                        <RowActions
                            name={row.name}
                            archived={!row.is_active}
                            onView={() => setViewing(row)}
                            onEdit={() => openForm(row)}
                            extra={
                                row.verified
                                    ? undefined
                                    : {
                                          label: 'Resend invite',
                                          onSelect: () => resend(row),
                                      }
                            }
                            onArchive={() =>
                                setConfirming({ row, action: 'deactivate' })
                            }
                            onRestore={() =>
                                setConfirming({ row, action: 'reactivate' })
                            }
                            archiveLabel="Deactivate"
                            restoreLabel="Reactivate"
                        />
                    )}
                    toolbar={
                        <DataTableToolbar
                            searchPlaceholder="Search by name or email"
                            filterKeys={['barangay', 'email', 'records']}
                        >
                            <FilterDropdown
                                label="Barangay"
                                param="barangay"
                                multiple
                                options={facets.barangays}
                            />
                            <FilterDropdown
                                label="Email"
                                param="email"
                                options={[
                                    {
                                        value: 'verified',
                                        label: 'Verified',
                                        count: facets.email.verified,
                                    },
                                    {
                                        value: 'pending',
                                        label: 'Pending verification',
                                        count: facets.email.pending,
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
                                        value: 'deactivated',
                                        label: 'Deactivated',
                                        count: facets.records.deactivated,
                                    },
                                ]}
                            />
                        </DataTableToolbar>
                    }
                    emptyState={
                        query.records === 'deactivated' && !anyFilter ? (
                            <EmptyState
                                icon={SearchX}
                                title="No deactivated accounts"
                                text="Deactivated health workers appear here and can be reactivated."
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
                            paginator={users}
                            noun="health workers"
                        />
                    }
                />

                <p className="text-sm text-muted-foreground">
                    New accounts stay “Pending” until the health worker opens
                    the invite email, verifies their address and sets a
                    password. Accounts are deactivated, never deleted.
                    Administrator accounts are not listed.
                </p>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editing === 'new'
                                ? 'Add health worker'
                                : 'Edit health worker'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing === 'new'
                                ? 'We email an invite to verify the address and set a password. The role is Health worker.'
                                : 'Update the name, email or barangay. The role stays Health worker.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();

                            if (editing !== null) {
                                form.submit(
                                    editing === 'new'
                                        ? UserController.store()
                                        : UserController.update(editing.id),
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => setEditing(null),
                                    },
                                );
                            }
                        }}
                    >
                        <div className="grid gap-2">
                            <Label htmlFor="user_name">Full name</Label>
                            <Input
                                id="user_name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                placeholder="Juan Dela Cruz"
                                aria-invalid={
                                    Boolean(form.errors.name) || undefined
                                }
                            />
                            <InputError message={form.errors.name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="user_email">Email</Label>
                            <Input
                                id="user_email"
                                type="email"
                                value={form.data.email}
                                onChange={(e) =>
                                    form.setData('email', e.target.value)
                                }
                                placeholder="juan@example.gov.ph"
                                aria-invalid={
                                    Boolean(form.errors.email) || undefined
                                }
                            />
                            <InputError message={form.errors.email} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="user_barangay">Barangay</Label>
                            <Select
                                value={form.data.barangay_id}
                                onValueChange={(value) =>
                                    form.setData('barangay_id', value)
                                }
                            >
                                <SelectTrigger
                                    id="user_barangay"
                                    className="w-full"
                                    aria-invalid={
                                        Boolean(form.errors.barangay_id) ||
                                        undefined
                                    }
                                >
                                    <SelectValue placeholder="Select a barangay" />
                                </SelectTrigger>
                                <SelectContent>
                                    {barangays.map((b) => (
                                        <SelectItem
                                            key={b.id}
                                            value={String(b.id)}
                                        >
                                            {b.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.barangay_id} />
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
                                {editing === 'new' ? 'Send invite' : 'Save'}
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
                            {viewing?.verified
                                ? `Health worker · ${viewing.barangay ?? 'No barangay'}`
                                : 'Health worker · waiting for email verification'}
                        </DialogDescription>
                    </DialogHeader>
                    {viewing && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                            <dt className="text-muted-foreground">Email</dt>
                            <dd className="break-all">{viewing.email}</dd>
                            <dt className="text-muted-foreground">Barangay</dt>
                            <dd>{viewing.barangay ?? '—'}</dd>
                            <dt className="text-muted-foreground">Status</dt>
                            <dd>
                                {viewing.is_active ? 'Active' : 'Deactivated'}
                            </dd>
                            {viewing.verified ? (
                                <>
                                    <dt className="text-muted-foreground">
                                        Children recorded
                                    </dt>
                                    <dd>{viewing.children_recorded}</dd>
                                    <dt className="text-muted-foreground">
                                        Last login
                                    </dt>
                                    <dd>{lastLogin(viewing)}</dd>
                                    <dt className="text-muted-foreground">
                                        Permissions
                                    </dt>
                                    <dd>
                                        Manage children and guardians · record
                                        measurements · view and export reports
                                    </dd>
                                </>
                            ) : (
                                <>
                                    <dt className="text-muted-foreground">
                                        Email verification
                                    </dt>
                                    <dd>
                                        Pending. The invite link expires 72
                                        hours after it is sent.
                                    </dd>
                                    <dt className="text-muted-foreground">
                                        Can log in
                                    </dt>
                                    <dd>
                                        Not until they verify and set a password
                                    </dd>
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
                        {viewing?.is_active && (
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
                title={
                    confirming
                        ? `${confirming.action === 'deactivate' ? 'Deactivate' : 'Reactivate'} ${confirming.row.name}?`
                        : ''
                }
                description={
                    confirming?.action === 'deactivate'
                        ? 'They are logged out and can’t log in until reactivated. Their children, guardians and measurements stay as they are.'
                        : 'They can log in again with their existing password.'
                }
                confirmLabel={
                    confirming?.action === 'deactivate'
                        ? 'Deactivate'
                        : 'Reactivate'
                }
                tone={
                    confirming?.action === 'deactivate' ? 'danger' : 'primary'
                }
                onConfirm={() =>
                    confirming &&
                    router.visit(
                        UserController[confirming.action](confirming.row.id),
                        { preserveScroll: true },
                    )
                }
            />
        </>
    );
}

AdminUsers.layout = {
    breadcrumbs: [{ title: 'Health workers', href: '/admin/users' }],
};
