import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type GuardianFieldValues = {
    first_name: string;
    last_name: string;
    contact_number: string;
    address: string;
};

type Props = {
    values: GuardianFieldValues;
    onChange: (key: keyof GuardianFieldValues, value: string) => void;
    errors: Partial<Record<string, string>>;
    /** "guardian." when nested inside the Register child form. */
    errorPrefix?: string;
    /** Always the health worker's own barangay, shown read-only. */
    barangay: string;
};

/** Guardian fields: used by Add/Edit guardian and by "New guardian" in Register child. */
export function GuardianFields({
    values,
    onChange,
    errors,
    errorPrefix = '',
    barangay,
}: Props) {
    const field = (
        key: keyof GuardianFieldValues,
        label: string,
        props: React.ComponentProps<typeof Input> = {},
    ) => (
        <div className="grid content-start gap-2">
            <Label htmlFor={`guardian_${key}`}>{label}</Label>
            <Input
                id={`guardian_${key}`}
                value={values[key]}
                onChange={(e) => onChange(key, e.target.value)}
                aria-invalid={Boolean(errors[errorPrefix + key]) || undefined}
                {...props}
            />
            <InputError message={errors[errorPrefix + key]} />
        </div>
    );

    return (
        <div className="grid gap-4 sm:grid-cols-2">
            {field('first_name', 'First name')}
            {field('last_name', 'Last name')}
            {field('contact_number', 'Contact number', {
                type: 'tel',
                inputMode: 'numeric',
                placeholder: '09XXXXXXXXX',
            })}
            <div className="grid content-start gap-2">
                <Label htmlFor="guardian_barangay">Barangay</Label>
                <Input
                    id="guardian_barangay"
                    value={`Brgy. ${barangay}`}
                    readOnly
                    className="bg-muted text-muted-foreground"
                />
            </div>
            <div className="sm:col-span-2">
                {field('address', 'Address', {
                    placeholder: 'House no., street, purok',
                })}
            </div>
        </div>
    );
}
