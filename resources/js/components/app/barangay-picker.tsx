import { useState } from 'react';
import { Combobox } from '@/components/app/combobox';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import type { AddressOptions } from '@/types/address';

type Props = {
    address: AddressOptions;
    /** The chosen barangay id ('' for none). */
    value: string;
    onChange: (barangayId: string) => void;
    municipalityInputId: string;
    barangayInputId: string;
    error?: string;
};

/** Cascading Municipality > Barangay comboboxes; only the barangay is saved. */
export function BarangayPicker({
    address,
    value,
    onChange,
    municipalityInputId,
    barangayInputId,
    error,
}: Props) {
    const [municipalityId, setMunicipalityId] = useState(
        String(
            address.barangays.find((b) => String(b.id) === value)
                ?.municipality_id ?? '',
        ),
    );

    return (
        <>
            <div className="grid content-start gap-2">
                <Label htmlFor={municipalityInputId}>Municipality</Label>
                <Combobox
                    id={municipalityInputId}
                    options={address.municipalities.map((m) => ({
                        value: String(m.id),
                        label: m.name,
                    }))}
                    value={municipalityId}
                    onChange={(id) => {
                        setMunicipalityId(id);
                        onChange('');
                    }}
                    placeholder="Select municipality"
                    searchLabel="Search municipalities"
                    emptyText="No municipality found."
                />
            </div>
            <div className="grid content-start gap-2">
                <Label htmlFor={barangayInputId}>Barangay</Label>
                <Combobox
                    id={barangayInputId}
                    options={address.barangays
                        .filter(
                            (b) => String(b.municipality_id) === municipalityId,
                        )
                        .map((b) => ({ value: String(b.id), label: b.name }))}
                    value={value}
                    onChange={onChange}
                    placeholder="Select barangay"
                    searchLabel="Search barangays"
                    emptyText={
                        municipalityId
                            ? 'No barangay found.'
                            : 'Select a municipality first.'
                    }
                    invalid={Boolean(error)}
                />
                <InputError message={error} />
            </div>
        </>
    );
}
