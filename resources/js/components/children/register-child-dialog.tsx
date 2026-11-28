import { useForm } from '@inertiajs/react';
import ChildController from '@/actions/App/Http/Controllers/ChildController';
import {
    ChildFields,
    GuardianPicker,
} from '@/components/children/child-fields';
import type { ChildFieldValues } from '@/components/children/child-fields';
import { GuardianFields } from '@/components/guardians/guardian-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { AddressOptions } from '@/types/address';
import type { GuardianOption } from '@/types/children';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    guardians: GuardianOption[];
    addressOptions: AddressOptions;
    homeBarangayId: number;
};

type FormData = ChildFieldValues & {
    guardian_mode: 'existing' | 'new';
    guardian_id: string;
    guardian: {
        first_name: string;
        last_name: string;
        contact_number: string;
        residence_barangay_id: string;
        address_line: string;
    };
    and_measure: boolean;
};

/** Register child (design/Children.dc.html, modalOpen). The child code is assigned on save. */
export function RegisterChildDialog({
    open,
    onOpenChange,
    guardians,
    addressOptions,
    homeBarangayId,
}: Props) {
    const form = useForm<FormData>({
        first_name: '',
        middle_name: '',
        last_name: '',
        sex: '',
        birth_date: '',
        guardian_mode: 'existing',
        guardian_id: '',
        guardian: {
            first_name: '',
            last_name: '',
            contact_number: '',
            residence_barangay_id: String(homeBarangayId),
            address_line: '',
        },
        and_measure: false,
    });
    const errors = form.errors as Partial<Record<string, string>>;

    const submit = (andMeasure: boolean) => {
        form.transform((data) => ({ ...data, and_measure: andMeasure }));
        form.submit(ChildController.store(), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onOpenChange(false);
            },
        });
    };

    const setGuardian = (key: keyof FormData['guardian'], value: string) =>
        form.setData('guardian', { ...form.data.guardian, [key]: value });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Register child</DialogTitle>
                    <DialogDescription>
                        The child code is assigned on save.
                    </DialogDescription>
                </DialogHeader>

                <form
                    className="grid gap-5"
                    onSubmit={(e) => {
                        e.preventDefault();
                        submit(false);
                    }}
                >
                    <ChildFields
                        data={form.data}
                        setData={form.setData}
                        errors={errors}
                    />

                    <div className="grid gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-medium">
                                Guardian
                            </span>
                            <ToggleGroup
                                type="single"
                                variant="outline"
                                value={form.data.guardian_mode}
                                onValueChange={(value) =>
                                    value &&
                                    form.setData(
                                        'guardian_mode',
                                        value as FormData['guardian_mode'],
                                    )
                                }
                            >
                                <ToggleGroupItem
                                    value="existing"
                                    className="px-3"
                                >
                                    Existing
                                </ToggleGroupItem>
                                <ToggleGroupItem value="new" className="px-3">
                                    New guardian
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </div>

                        {form.data.guardian_mode === 'existing' ? (
                            <GuardianPicker
                                guardians={guardians}
                                value={form.data.guardian_id}
                                onChange={(value) =>
                                    form.setData('guardian_id', value)
                                }
                                error={errors.guardian_id}
                            />
                        ) : (
                            <div className="rounded-lg border bg-sidebar p-4">
                                <GuardianFields
                                    values={form.data.guardian}
                                    onChange={setGuardian}
                                    errors={errors}
                                    errorPrefix="guardian."
                                    address={addressOptions}
                                    homeBarangayId={homeBarangayId}
                                />
                            </div>
                        )}
                    </div>

                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="outline"
                            disabled={form.processing}
                        >
                            Save
                        </Button>
                        <Button
                            type="button"
                            disabled={form.processing}
                            onClick={() => submit(true)}
                        >
                            Save and measure
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
