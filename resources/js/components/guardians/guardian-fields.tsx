import { useState } from 'react';
import { Combobox } from '@/components/app/combobox';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { AddressOptions } from '@/types/address';

export type GuardianFieldValues = {
    first_name: string;
    last_name: string;
    contact_number: string;
    purok_id: string;
    address_line: string;
};

type Props = {
    values: GuardianFieldValues;
    onChange: (key: keyof GuardianFieldValues, value: string) => void;
    errors: Partial<Record<string, string>>;
    /** "guardian." when nested inside the Register child form. */
    errorPrefix?: string;
    address: AddressOptions;
    /** The health worker's barangay: the record belongs to it, and it is the default address. */
    homeBarangayId: number;
};

/** Guardian fields: used by Add/Edit guardian and by "New guardian" in Register child. */
export function GuardianFields({
    values,
    onChange,
    errors,
    errorPrefix = '',
    address,
    homeBarangayId,
}: Props) {
    const findBarangay = (id: string) =>
        address.barangays.find((b) => String(b.id) === id);
    const startPurok = address.puroks.find(
        (p) => String(p.id) === values.purok_id,
    );
    // Only the purok is saved; municipality and barangay narrow the lists.
    const [barangayId, setBarangayId] = useState(
        String(startPurok?.barangay_id ?? homeBarangayId),
    );
    const [municipalityId, setMunicipalityId] = useState(
        String(findBarangay(barangayId)?.municipality_id ?? ''),
    );
    const home = findBarangay(String(homeBarangayId));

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
            <div className="sm:col-span-2">
                {field('contact_number', 'Contact number', {
                    type: 'tel',
                    inputMode: 'numeric',
                    placeholder: '09XXXXXXXXX',
                })}
            </div>

            <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
                <p className="text-sm font-medium sm:col-span-3">
                    Address{' '}
                    <span className="font-normal text-muted-foreground">
                        · Marinduque
                    </span>
                </p>
                <div className="grid content-start gap-2">
                    <Label htmlFor="guardian_municipality">Municipality</Label>
                    <Combobox
                        id="guardian_municipality"
                        options={address.municipalities.map((m) => ({
                            value: String(m.id),
                            label: m.name,
                        }))}
                        value={municipalityId}
                        onChange={(value) => {
                            setMunicipalityId(value);
                            setBarangayId('');
                            onChange('purok_id', '');
                        }}
                        placeholder="Select municipality"
                        searchLabel="Search municipalities"
                        emptyText="No municipality found."
                    />
                </div>
                <div className="grid content-start gap-2">
                    <Label htmlFor="guardian_barangay">Barangay</Label>
                    <Combobox
                        id="guardian_barangay"
                        options={address.barangays
                            .filter(
                                (b) =>
                                    String(b.municipality_id) ===
                                    municipalityId,
                            )
                            .map((b) => ({
                                value: String(b.id),
                                label: b.name,
                            }))}
                        value={barangayId}
                        onChange={(value) => {
                            setBarangayId(value);
                            onChange('purok_id', '');
                        }}
                        placeholder="Select barangay"
                        searchLabel="Search barangays"
                        emptyText="No barangay found."
                    />
                </div>
                <div className="grid content-start gap-2">
                    <Label htmlFor="guardian_purok_id">Purok</Label>
                    <Combobox
                        id="guardian_purok_id"
                        options={address.puroks
                            .filter((p) => String(p.barangay_id) === barangayId)
                            .map((p) => ({
                                value: String(p.id),
                                label: p.name,
                            }))}
                        value={values.purok_id}
                        onChange={(value) => onChange('purok_id', value)}
                        placeholder="Select purok"
                        searchLabel="Search puroks"
                        emptyText={
                            barangayId
                                ? 'No puroks yet. Ask the administrator to add them.'
                                : 'Select a barangay first.'
                        }
                        invalid={Boolean(errors[errorPrefix + 'purok_id'])}
                    />
                    <InputError message={errors[errorPrefix + 'purok_id']} />
                </div>
                {barangayId !== String(homeBarangayId) && home && (
                    <p className="text-xs text-muted-foreground sm:col-span-3">
                        Lives outside Brgy. {home.name}; the record stays with
                        Brgy. {home.name}.
                    </p>
                )}
            </div>

            <div className="sm:col-span-2">
                {field('address_line', 'House no., street or landmark', {
                    placeholder: 'Optional, e.g. House 12, near the chapel',
                })}
            </div>
        </div>
    );
}
