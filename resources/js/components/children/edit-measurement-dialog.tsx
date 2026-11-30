import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import MeasurementController from '@/actions/App/Http/Controllers/MeasurementController';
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

export type EditableMeasurement = {
    id: number;
    measured_on: string;
    weight_kg: number;
    height_cm: number;
    notes: string | null;
};

type Props = { measurement: EditableMeasurement | null; onClose: () => void };

/** Correct a measurement from the child profile; the status is re-classified by MySQL. */
export function EditMeasurementDialog({ measurement, onClose }: Props) {
    const form = useForm({
        measured_on: '',
        weight_kg: '',
        height_cm: '',
        notes: '',
    });

    useEffect(() => {
        if (measurement) {
            form.clearErrors();
            form.setData({
                measured_on: measurement.measured_on,
                weight_kg: String(measurement.weight_kg),
                height_cm: String(measurement.height_cm),
                notes: measurement.notes ?? '',
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [measurement]);

    const field = (
        key: 'measured_on' | 'weight_kg' | 'height_cm',
        label: string,
        props: React.ComponentProps<typeof Input>,
    ) => (
        <div className="grid content-start gap-2">
            <Label htmlFor={`edit_${key}`}>{label}</Label>
            <Input
                id={`edit_${key}`}
                value={form.data[key]}
                onChange={(e) => form.setData(key, e.target.value)}
                aria-invalid={Boolean(form.errors[key]) || undefined}
                {...props}
            />
            <InputError message={form.errors[key]} />
        </div>
    );

    return (
        <Dialog
            open={measurement !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit measurement</DialogTitle>
                    <DialogDescription>
                        Fix a typing mistake. The status is recalculated from
                        the new values.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="grid gap-4"
                    onSubmit={(e) => {
                        e.preventDefault();

                        if (measurement) {
                            form.submit(
                                MeasurementController.update(measurement.id),
                                { preserveScroll: true, onSuccess: onClose },
                            );
                        }
                    }}
                >
                    {field('measured_on', 'Date measured', {
                        type: 'date',
                        max: new Date().toLocaleDateString('en-CA'),
                    })}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {field('weight_kg', 'Weight (kg)', {
                            type: 'number',
                            step: '0.01',
                            inputMode: 'decimal',
                        })}
                        {field('height_cm', 'Height (cm)', {
                            type: 'number',
                            step: '0.1',
                            inputMode: 'decimal',
                        })}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="edit_notes">
                            Notes{' '}
                            <span className="font-normal text-muted-foreground">
                                (optional)
                            </span>
                        </Label>
                        <Textarea
                            id="edit_notes"
                            rows={2}
                            maxLength={255}
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                        />
                        <InputError message={form.errors.notes} />
                    </div>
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
