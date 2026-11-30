import { Head, Link, useForm, useHttp } from '@inertiajs/react';
import { useEffect } from 'react';
import MeasurementController from '@/actions/App/Http/Controllers/MeasurementController';
import { BmiScale } from '@/components/app/bmi-scale';
import type { Cutoffs } from '@/components/app/bmi-scale';
import { Combobox } from '@/components/app/combobox';
import { PageHeader } from '@/components/app/page-header';
import { StatusBadge } from '@/components/app/status-badge';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatAge, formatDate, SEX_LABEL } from '@/lib/format';
import type { StatusCode } from '@/lib/status';
import type { Sex } from '@/types/children';

type ChildOption = {
    id: number;
    name: string;
    child_code: string;
    sex: Sex;
    birth_date: string;
};

type Props = { children: ChildOption[]; selectedChildId: number | null };

type PreviewInput = {
    child_id: string;
    measured_on: string;
    weight_kg: string;
    height_cm: string;
};

type PreviewResult = {
    age_months: number;
    bmi: number;
    status: {
        code: StatusCode;
        label: string;
        needs_assistance: boolean;
        checkup_interval_days: number;
    } | null;
    cutoffs: Cutoffs | null;
    next_checkup_on: string | null;
};

const PREVIEW_FIELDS = [
    'child_id',
    'measured_on',
    'weight_kg',
    'height_cm',
] as const;

export default function RecordMeasurement({
    children,
    selectedChildId,
}: Props) {
    const form = useForm({
        child_id: selectedChildId ? String(selectedChildId) : '',
        measured_on: new Date().toLocaleDateString('en-CA'),
        weight_kg: '',
        height_cm: '',
        notes: '',
    });
    const preview = useHttp<PreviewInput, PreviewResult>({
        child_id: '',
        measured_on: '',
        weight_kg: '',
        height_cm: '',
    });
    const child = children.find((c) => String(c.id) === form.data.child_id);
    const complete = PREVIEW_FIELDS.every((key) => form.data[key] !== '');

    // Debounced live classification: MySQL computes everything (POST /measurements/preview).
    useEffect(() => {
        preview.cancel();

        if (!complete) {
            preview.clearErrors();

            return;
        }

        const input: PreviewInput = {
            child_id: form.data.child_id,
            measured_on: form.data.measured_on,
            weight_kg: form.data.weight_kg,
            height_cm: form.data.height_cm,
        };
        const timer = setTimeout(() => {
            preview.transform(() => input);
            preview
                .post(MeasurementController.preview().url)
                .catch(() => undefined);
        }, 300);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        form.data.child_id,
        form.data.measured_on,
        form.data.weight_kg,
        form.data.height_cm,
    ]);

    // Saved errors win; live preview errors show once the field has a value.
    const errorFor = (key: (typeof PREVIEW_FIELDS)[number]) =>
        form.errors[key] ??
        (form.data[key] !== '' ? preview.errors[key] : undefined);

    const result = complete && !preview.hasErrors ? preview.response : null;

    return (
        <>
            <Head title="Record measurement" />
            <div className="grid gap-6 p-4 md:p-8">
                <PageHeader
                    eyebrow="Enter measurements, compute and classify, save"
                    title="Record measurement"
                />

                <div className="grid items-start gap-6 lg:grid-cols-[1fr_400px]">
                    <form
                        className="grid gap-5 rounded-xl border bg-card p-5"
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.submit(MeasurementController.store());
                        }}
                    >
                        <div className="grid gap-2">
                            <Label htmlFor="child_id">Child</Label>
                            <Combobox
                                id="child_id"
                                options={children.map((c) => ({
                                    value: String(c.id),
                                    label: c.name,
                                    description: `${c.child_code} · ${SEX_LABEL[c.sex]} · born ${formatDate(c.birth_date)}`,
                                }))}
                                value={form.data.child_id}
                                onChange={(value) =>
                                    form.setData('child_id', value)
                                }
                                placeholder="Select a child"
                                searchLabel="Search children"
                                emptyText="No child found."
                                invalid={Boolean(errorFor('child_id'))}
                            />
                            <InputError message={errorFor('child_id')} />
                        </div>

                        <div className="grid content-start gap-2">
                            <Label htmlFor="measured_on">Date measured</Label>
                            <Input
                                id="measured_on"
                                type="date"
                                value={form.data.measured_on}
                                max={new Date().toLocaleDateString('en-CA')}
                                min={child?.birth_date}
                                onChange={(e) =>
                                    form.setData('measured_on', e.target.value)
                                }
                                aria-invalid={
                                    Boolean(errorFor('measured_on')) ||
                                    undefined
                                }
                                className="sm:max-w-60"
                            />
                            {errorFor('measured_on') ? (
                                <InputError message={errorFor('measured_on')} />
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    Can’t be in the future or before the birth
                                    date.
                                </span>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            {(
                                [
                                    [
                                        'weight_kg',
                                        'Weight (kg)',
                                        '0.01',
                                        'Between 1 and 150 kg',
                                    ],
                                    [
                                        'height_cm',
                                        'Height (cm)',
                                        '0.1',
                                        'Between 40 and 200 cm',
                                    ],
                                ] as const
                            ).map(([key, label, step, hint]) => (
                                <div
                                    key={key}
                                    className="grid content-start gap-2"
                                >
                                    <Label htmlFor={key}>{label}</Label>
                                    <Input
                                        id={key}
                                        type="number"
                                        inputMode="decimal"
                                        step={step}
                                        value={form.data[key]}
                                        onChange={(e) =>
                                            form.setData(key, e.target.value)
                                        }
                                        aria-invalid={
                                            Boolean(errorFor(key)) || undefined
                                        }
                                    />
                                    {errorFor(key) ? (
                                        <InputError message={errorFor(key)} />
                                    ) : (
                                        <span className="text-xs text-muted-foreground">
                                            {hint}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="notes">
                                Notes{' '}
                                <span className="font-normal text-muted-foreground">
                                    (optional)
                                </span>
                            </Label>
                            <Textarea
                                id="notes"
                                rows={3}
                                maxLength={255}
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                                placeholder="e.g. measured without shoes, recovering from fever"
                            />
                            <InputError message={form.errors.notes} />
                        </div>

                        <div className="flex flex-wrap justify-end gap-2">
                            <Button variant="outline" asChild>
                                <Link
                                    href={
                                        child
                                            ? `/children/${child.id}`
                                            : '/children'
                                    }
                                >
                                    Cancel
                                </Link>
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                Save measurement
                            </Button>
                        </div>
                    </form>

                    <section
                        aria-live="polite"
                        aria-labelledby="classify-heading"
                        className="grid gap-4 rounded-xl border bg-card p-5"
                    >
                        <div className="flex items-baseline justify-between gap-2">
                            <h2 id="classify-heading" className="font-semibold">
                                Compute and classify
                            </h2>
                            <span className="text-xs text-muted-foreground">
                                Live · <code>fn_classify_bmi()</code>
                            </span>
                        </div>

                        {result ? (
                            <>
                                <dl className="grid grid-cols-[auto_auto_1fr] gap-x-8 gap-y-3">
                                    <div className="grid gap-0.5">
                                        <dt className="text-xs text-muted-foreground">
                                            Age
                                        </dt>
                                        <dd className="text-lg font-semibold tabular-nums">
                                            {result.age_months} mo
                                        </dd>
                                        <dd className="text-xs text-muted-foreground">
                                            {formatAge(result.age_months)}
                                        </dd>
                                    </div>
                                    <div className="grid gap-0.5">
                                        <dt className="text-xs text-muted-foreground">
                                            BMI
                                        </dt>
                                        <dd className="text-lg font-semibold tabular-nums">
                                            {result.bmi.toFixed(2)}
                                        </dd>
                                        <dd className="text-xs text-muted-foreground">
                                            kg/m²
                                        </dd>
                                    </div>
                                    <div className="grid content-start gap-1">
                                        <dt className="text-xs text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd>
                                            <StatusBadge
                                                code={
                                                    result.status?.code ?? null
                                                }
                                                label={
                                                    result.status?.label ?? null
                                                }
                                            />
                                        </dd>
                                    </div>
                                </dl>

                                {result.cutoffs && (
                                    <div className="grid gap-2 pt-4">
                                        <BmiScale
                                            cutoffs={result.cutoffs}
                                            bmi={result.bmi}
                                        />
                                        <span className="text-xs text-muted-foreground">
                                            WHO BMI-for-age cut-offs for{' '}
                                            {child?.sex === 'male'
                                                ? 'boys'
                                                : 'girls'}
                                            , {result.age_months} months (−3 SD,
                                            −2 SD,{' '}
                                            {result.age_months <= 60
                                                ? '+2 SD, +3 SD'
                                                : '+1 SD, +2 SD'}
                                            ).
                                        </span>
                                    </div>
                                )}

                                {result.status === null ? (
                                    <div className="rounded-lg border bg-muted p-3 text-sm">
                                        No WHO reference for this age.
                                    </div>
                                ) : result.status.needs_assistance ? (
                                    <div className="grid gap-1 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-950 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-100">
                                        <strong>
                                            Needs assistance: priority follow-up
                                        </strong>
                                        <span>
                                            {child?.name.split(' ')[0]} will be
                                            flagged as a priority child and
                                            re-measured every{' '}
                                            {
                                                result.status
                                                    .checkup_interval_days
                                            }{' '}
                                            days (next:{' '}
                                            {formatDate(
                                                result.next_checkup_on!,
                                            )}
                                            ). Counsel the guardian and refer to
                                            the RHU nurse if needed.
                                        </span>
                                    </div>
                                ) : (
                                    <div className="grid gap-1 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
                                        <strong>Routine monitoring</strong>
                                        <span>
                                            Next check-up in{' '}
                                            {
                                                result.status
                                                    .checkup_interval_days
                                            }{' '}
                                            days:{' '}
                                            {formatDate(
                                                result.next_checkup_on!,
                                            )}
                                            .
                                            {result.status.code !== 'N' &&
                                                ' Counsel the guardian on diet and activity.'}
                                        </span>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                                {complete && preview.hasErrors
                                    ? 'Fix the highlighted values to see a classification.'
                                    : 'Choose a child and enter weight and height to see the classification.'}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}

RecordMeasurement.layout = {
    breadcrumbs: [
        { title: 'Record measurement', href: '/measurements/create' },
    ],
};
