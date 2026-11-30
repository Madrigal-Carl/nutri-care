import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import ChildController from '@/actions/App/Http/Controllers/ChildController';
import {
    ChildFields,
    GuardianPicker,
} from '@/components/children/child-fields';
import type { ChildFieldValues } from '@/components/children/child-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { GuardianOption, Sex } from '@/types/children';

export type EditableChild = {
    id: number;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    sex: Sex;
    birth_date: string;
    guardian_id: number;
};

type Props = {
    child: EditableChild | null;
    onClose: () => void;
    guardians: GuardianOption[];
};

/** Edit child: name, sex, birth date, guardian. Measurements are edited from the profile. */
export function EditChildDialog({ child, onClose, guardians }: Props) {
    const form = useForm<ChildFieldValues & { guardian_id: string }>({
        first_name: '',
        middle_name: '',
        last_name: '',
        sex: '',
        birth_date: '',
        guardian_id: '',
    });
    const { setData, clearErrors } = form;

    useEffect(() => {
        if (child) {
            setData({
                first_name: child.first_name,
                middle_name: child.middle_name ?? '',
                last_name: child.last_name,
                sex: child.sex,
                birth_date: child.birth_date.slice(0, 10),
                guardian_id: String(child.guardian_id),
            });
            clearErrors();
        }
    }, [child, setData, clearErrors]);

    return (
        <Dialog
            open={child !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Edit child</DialogTitle>
                    <DialogDescription>
                        Fix the child’s details. Measurements are edited from
                        the profile.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="grid gap-5"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (child) {
                            form.submit(ChildController.update(child.id), {
                                preserveScroll: true,
                                onSuccess: onClose,
                            });
                        }
                    }}
                >
                    <ChildFields
                        data={form.data}
                        setData={form.setData}
                        errors={form.errors}
                    />
                    <GuardianPicker
                        guardians={guardians}
                        value={form.data.guardian_id}
                        onChange={(value) => form.setData('guardian_id', value)}
                        error={form.errors.guardian_id}
                    />
                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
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
    );
}
