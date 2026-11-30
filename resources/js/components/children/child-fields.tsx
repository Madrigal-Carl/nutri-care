import { Combobox } from '@/components/app/combobox';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { GuardianOption, Sex } from '@/types/children';

export type ChildFieldValues = {
    first_name: string;
    middle_name: string;
    last_name: string;
    sex: Sex | '';
    birth_date: string;
};

type Props = {
    data: ChildFieldValues;
    setData: <K extends keyof ChildFieldValues>(
        key: K,
        value: ChildFieldValues[K],
    ) => void;
    errors: Partial<Record<string, string>>;
};

/** Name, sex and birth date: shared by Register child and Edit child. */
export function ChildFields({ data, setData, errors }: Props) {
    return (
        <>
            <div className="grid gap-4 sm:grid-cols-3">
                <div className="grid content-start gap-2">
                    <Label htmlFor="first_name">First name</Label>
                    <Input
                        id="first_name"
                        value={data.first_name}
                        onChange={(e) => setData('first_name', e.target.value)}
                        aria-invalid={Boolean(errors.first_name) || undefined}
                    />
                    <InputError message={errors.first_name} />
                </div>
                <div className="grid content-start gap-2">
                    <Label htmlFor="middle_name">Middle name</Label>
                    <Input
                        id="middle_name"
                        placeholder="Optional"
                        value={data.middle_name}
                        onChange={(e) => setData('middle_name', e.target.value)}
                    />
                    <InputError message={errors.middle_name} />
                </div>
                <div className="grid content-start gap-2">
                    <Label htmlFor="last_name">Last name</Label>
                    <Input
                        id="last_name"
                        value={data.last_name}
                        onChange={(e) => setData('last_name', e.target.value)}
                        aria-invalid={Boolean(errors.last_name) || undefined}
                    />
                    <InputError message={errors.last_name} />
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="grid content-start gap-2">
                    <legend className="mb-2 text-sm font-medium">Sex</legend>
                    <RadioGroup
                        value={data.sex}
                        onValueChange={(value) => setData('sex', value as Sex)}
                        className="flex h-10 items-center gap-6"
                    >
                        {(['male', 'female'] as const).map((sex) => (
                            <Label
                                key={sex}
                                className="flex items-center gap-2 font-normal"
                            >
                                <RadioGroupItem value={sex} />
                                {sex === 'male' ? 'Boy' : 'Girl'}
                            </Label>
                        ))}
                    </RadioGroup>
                    <InputError message={errors.sex} />
                </fieldset>
                <div className="grid content-start gap-2">
                    <Label htmlFor="birth_date">Birth date</Label>
                    <Input
                        id="birth_date"
                        type="date"
                        max={new Date().toISOString().slice(0, 10)}
                        value={data.birth_date}
                        onChange={(e) => setData('birth_date', e.target.value)}
                        aria-invalid={Boolean(errors.birth_date) || undefined}
                    />
                    <InputError message={errors.birth_date} />
                </div>
            </div>
        </>
    );
}

/** Guardian Combobox with name, contact and house line on each option. */
export function GuardianPicker({
    guardians,
    value,
    onChange,
    error,
}: {
    guardians: GuardianOption[];
    value: string;
    onChange: (value: string) => void;
    error?: string;
}) {
    return (
        <div className="grid content-start gap-2">
            <Label htmlFor="guardian_id">Guardian</Label>
            <Combobox
                id="guardian_id"
                options={guardians.map((g) => ({
                    value: String(g.id),
                    label: g.name,
                    description: [g.contact_number, g.address]
                        .filter(Boolean)
                        .join(' · '),
                }))}
                value={value}
                onChange={onChange}
                placeholder="Select a guardian"
                searchLabel="Search guardian"
                emptyText="No guardian found. Only guardians in your barangay are listed."
                invalid={Boolean(error)}
            />
            <InputError message={error} />
        </div>
    );
}
