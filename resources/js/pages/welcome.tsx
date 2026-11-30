import { Head, Link, usePage } from '@inertiajs/react';
import {
    Calculator,
    Check,
    Clock,
    FileChartColumn,
    Leaf,
    LineChart,
    TriangleAlert,
    Users,
} from 'lucide-react';
import { BmiScale } from '@/components/app/bmi-scale';
import { StatusBadge } from '@/components/app/status-badge';
import { Button } from '@/components/ui/button';
import { formatAge } from '@/lib/format';
import type { StatusCode } from '@/lib/status';
import { login } from '@/routes';

type Status = {
    code: StatusCode;
    label: string;
    needs_assistance: boolean;
    checkup_interval_days: number;
};

type Props = {
    statuses: Status[];
    sample: {
        age_months: number;
        weight_kg: number;
        height_cm: number;
        bmi: number;
        cutoffs: {
            severe_low: number;
            low: number;
            high: number;
            very_high: number;
        };
        status_code: StatusCode;
        status_label: string;
        needs_assistance: boolean;
        checkup_interval_days: number;
    } | null;
};

/** What fn_classify_bmi() returns each code for (describes the function; nothing is classified here). */
const RANGE: Record<StatusCode, string> = {
    SW: 'Below −3 SD',
    W: '−3 SD to below −2 SD',
    N: '−2 SD to +1 SD (to +2 SD under 5)',
    OW: 'Above +1 SD (above +2 SD under 5)',
    OB: 'Above +2 SD (above +3 SD under 5)',
};

const NAV = [
    ['#features', 'Features'],
    ['#how', 'How it works'],
    ['#statuses', 'Nutritional status'],
    ['#roles', 'Who uses it'],
] as const;

function SectionHeading({
    title,
    text,
    dark = false,
}: {
    title: string;
    text: string;
    dark?: boolean;
}) {
    return (
        <div className="grid max-w-2xl gap-2">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">
                {title}
            </h2>
            <p className={dark ? 'text-white/75' : 'text-muted-foreground'}>
                {text}
            </p>
        </div>
    );
}

function SampleCard({ sample }: { sample: NonNullable<Props['sample']> }) {
    return (
        <figure
            aria-label="Example: classifying a measurement"
            className="grid w-full max-w-[480px] gap-4 rounded-2xl border bg-muted/40 p-5 shadow-sm sm:p-6"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="grid gap-0.5">
                    <span className="font-semibold">
                        Miguel S. · Boy, {formatAge(sample.age_months)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                        Measured today · {sample.weight_kg.toFixed(1)} kg ·{' '}
                        {sample.height_cm.toFixed(1)} cm
                    </span>
                </div>
                <StatusBadge
                    code={sample.status_code}
                    label={sample.status_label}
                />
            </div>
            <dl className="grid grid-cols-3 gap-2.5">
                {(
                    [
                        ['Age', `${sample.age_months} mo`],
                        ['BMI', sample.bmi.toFixed(2)],
                        ['Status', sample.status_label],
                    ] as const
                ).map(([label, value]) => (
                    <div
                        key={label}
                        className="grid rounded-lg border bg-card px-3 py-2.5"
                    >
                        <dt className="text-xs text-muted-foreground">
                            {label}
                        </dt>
                        <dd className="font-semibold tabular-nums">{value}</dd>
                    </div>
                ))}
            </dl>
            <BmiScale cutoffs={sample.cutoffs} bmi={sample.bmi} />
            {sample.needs_assistance ? (
                <div className="grid gap-1 rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-3 text-sm text-orange-950 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-100">
                    <strong>Needs assistance</strong>
                    <span>
                        Flagged as a priority child. Next check-up in{' '}
                        {sample.checkup_interval_days} days.
                    </span>
                </div>
            ) : (
                <div className="rounded-lg border bg-card px-3.5 py-3 text-sm">
                    Routine check-up in {sample.checkup_interval_days} days.
                </div>
            )}
        </figure>
    );
}

export default function Welcome({ statuses, sample }: Props) {
    const { auth } = usePage().props;
    const home = auth.user?.roles.includes('admin') ? '/admin' : '/dashboard';
    const priorityDays = statuses.find(
        (s) => s.needs_assistance,
    )?.checkup_interval_days;
    const cycle = priorityDays ? `${priorityDays}-day` : 'shorter';

    const features = [
        [
            Users,
            'Child and guardian records',
            'One profile per child with guardian details, barangay and the full measurement history.',
        ],
        [
            Calculator,
            'Automatic classification',
            'Enter weight and height. Age, BMI and nutritional status are computed instantly against WHO cut-offs.',
        ],
        [
            TriangleAlert,
            'Priority children',
            `Severely wasted and wasted children are flagged automatically and kept on a ${cycle} check-up cycle until they recover.`,
        ],
        [
            Clock,
            'Follow-up reminders',
            'Every status has a check-up interval, so overdue children appear on the dashboard automatically.',
        ],
        [
            LineChart,
            'Growth charts',
            'See each child’s BMI plotted over the WHO bands to show progress at a glance.',
        ],
        [
            FileChartColumn,
            'Reports and exports',
            'Status by barangay, monthly trends and recoveries, ready to print or export as CSV.',
        ],
    ] as const;

    const steps = [
        [
            'Register the child',
            'Add the child and link an existing or new guardian. A child code is assigned.',
        ],
        [
            'Enter measurements',
            'Record the date, weight in kilograms and height in centimetres.',
        ],
        [
            'Compute and classify',
            'NutriCare works out age in months, BMI and the BMI-for-age status.',
        ],
        [
            'Act on the result',
            'Wasted or severely wasted children become priority cases with closer check-ups. Everyone else gets a routine check-up.',
        ],
    ] as const;

    const action = (s: Status) =>
        s.needs_assistance
            ? `Priority follow-up · check-up every ${s.checkup_interval_days} days`
            : s.code === 'N'
              ? `Routine check-up every ${s.checkup_interval_days} days`
              : `Guardian counselling · check-up every ${s.checkup_interval_days} days`;

    const primaryAction = auth.user ? (
        <Button asChild size="lg">
            <Link href={home}>Go to dashboard</Link>
        </Button>
    ) : (
        <Button asChild size="lg">
            <Link href={login()}>Log in to NutriCare</Link>
        </Button>
    );

    return (
        <>
            <Head title="Child nutrition monitoring">
                <meta
                    name="description"
                    content="NutriCare classifies children’s nutritional status against WHO growth standards and schedules follow-up check-ups for barangay health centers."
                />
            </Head>
            <div className="min-h-svh bg-background text-foreground">
                <a
                    href="#top"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2"
                >
                    Skip to content
                </a>
                <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
                    <nav
                        aria-label="Main"
                        className="mx-auto flex max-w-[1180px] items-center gap-7 px-4 py-3 sm:px-6"
                    >
                        <a
                            href="#top"
                            className="flex items-center gap-2 font-semibold"
                        >
                            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                                <Leaf className="size-[18px]" aria-hidden />
                            </span>
                            NutriCare
                        </a>
                        <div className="hidden flex-1 items-center gap-6 text-sm text-muted-foreground md:flex">
                            {NAV.map(([href, label]) => (
                                <a
                                    key={href}
                                    href={href}
                                    className="transition-colors hover:text-foreground"
                                >
                                    {label}
                                </a>
                            ))}
                        </div>
                        <Button
                            asChild
                            variant={auth.user ? 'default' : 'outline'}
                            className="ml-auto md:ml-0"
                        >
                            <Link href={auth.user ? home : login()}>
                                {auth.user ? 'Go to dashboard' : 'Log in'}
                            </Link>
                        </Button>
                    </nav>
                </header>

                <main id="top">
                    <section className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-12 px-4 pt-14 pb-16 sm:px-6 lg:min-h-[calc(100svh-57px)] lg:flex-nowrap lg:py-16">
                        <div className="grid flex-1 basis-[420px] gap-5 motion-safe:animate-in motion-safe:duration-700 motion-safe:fade-in motion-safe:slide-in-from-bottom-3">
                            <span className="text-sm font-semibold text-primary">
                                For barangay health centers and nutrition
                                offices
                            </span>
                            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                                Know which children need help the day they’re
                                weighed.
                            </h1>
                            <p className="max-w-xl text-lg text-muted-foreground">
                                NutriCare keeps every child’s measurements in
                                one place, classifies nutritional status against
                                WHO growth standards and schedules follow-up
                                check-ups automatically, so no case is lost
                                between weigh-ins.
                            </p>
                            <div className="flex flex-wrap gap-3">
                                {primaryAction}
                                <Button asChild size="lg" variant="outline">
                                    <a href="#how">See how it works</a>
                                </Button>
                            </div>
                        </div>
                        {sample && (
                            <div className="flex flex-1 basis-[380px] justify-center motion-safe:animate-in motion-safe:delay-150 motion-safe:duration-700 motion-safe:fill-mode-both motion-safe:fade-in motion-safe:slide-in-from-bottom-6 lg:justify-end">
                                <SampleCard sample={sample} />
                            </div>
                        )}
                    </section>

                    <section
                        aria-label="The problem"
                        className="border-y bg-muted/40"
                    >
                        <div className="mx-auto grid max-w-[1180px] gap-7 px-4 py-12 sm:px-6 md:grid-cols-3">
                            {(
                                [
                                    [
                                        'Records live on paper and spreadsheets',
                                        'Weigh-ins are copied by hand between masterlists, and a child’s history is hard to find.',
                                    ],
                                    [
                                        'Status is looked up in WHO tables by hand',
                                        'Each result means finding the right age, sex and cut-off. Mistakes change who gets help.',
                                    ],
                                    [
                                        'Follow-ups slip',
                                        'Without reminders, children who are due for a check-up, especially those who need closer monitoring, are missed.',
                                    ],
                                ] as const
                            ).map(([title, text]) => (
                                <div
                                    key={title}
                                    className="grid content-start gap-2"
                                >
                                    <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                        Before
                                    </span>
                                    <h2 className="text-lg font-semibold">
                                        {title}
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        {text}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section
                        id="features"
                        className="mx-auto grid max-w-[1180px] scroll-mt-16 gap-8 px-4 py-18 sm:px-6"
                    >
                        <SectionHeading
                            title="Everything a health center needs to monitor growth"
                            text="Simple screens for daily work in the field, backed by a database that checks every entry."
                        />
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {features.map(([Icon, title, text]) => (
                                <div
                                    key={title}
                                    className="grid content-start gap-3 rounded-xl border bg-card p-6"
                                >
                                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Icon className="size-5" aria-hidden />
                                    </span>
                                    <h3 className="font-semibold">{title}</h3>
                                    <p className="text-sm text-muted-foreground">
                                        {text}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section
                        id="how"
                        className="scroll-mt-16 bg-[#0f2e2b] text-white"
                    >
                        <div className="mx-auto grid max-w-[1180px] gap-8 px-4 py-18 sm:px-6">
                            <SectionHeading
                                dark
                                title="How it works"
                                text="From weigh-in to action in four steps."
                            />
                            <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                                {steps.map(([title, text], i) => (
                                    <li
                                        key={title}
                                        className="grid content-start gap-3"
                                    >
                                        <span className="flex size-9 items-center justify-center rounded-full bg-white/10 font-semibold ring-1 ring-white/25">
                                            {i + 1}
                                        </span>
                                        <h3 className="font-semibold">
                                            {title}
                                        </h3>
                                        <p className="text-sm text-white/75">
                                            {text}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </section>

                    <section
                        id="statuses"
                        className="mx-auto grid max-w-[1180px] scroll-mt-16 gap-7 px-4 py-18 sm:px-6"
                    >
                        <SectionHeading
                            title="Five nutritional statuses, one clear next step"
                            text="Status comes from BMI-for-age, using the WHO Child Growth Standards for children up to 5 and the WHO Growth Reference for older children."
                        />
                        <div className="overflow-x-auto rounded-xl border">
                            <table className="w-full min-w-[560px] text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">
                                            Status
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            BMI-for-age
                                        </th>
                                        <th className="px-5 py-3 font-semibold">
                                            What NutriCare does
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {statuses.map((s) => (
                                        <tr key={s.code}>
                                            <td className="px-5 py-3.5">
                                                <StatusBadge
                                                    code={s.code}
                                                    label={s.label}
                                                />
                                            </td>
                                            <td className="px-5 py-3.5">
                                                {RANGE[s.code]}
                                            </td>
                                            <td className="px-5 py-3.5 text-muted-foreground">
                                                {action(s)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section
                        id="roles"
                        className="scroll-mt-16 border-t bg-muted/40"
                    >
                        <div className="mx-auto grid max-w-[1180px] gap-7 px-4 py-18 sm:px-6">
                            <h2 className="text-3xl font-semibold tracking-tight">
                                Who uses NutriCare
                            </h2>
                            <div className="grid gap-4 md:grid-cols-2">
                                {(
                                    [
                                        [
                                            'Health workers',
                                            'Barangay nutrition scholars and health workers who weigh and measure children.',
                                            [
                                                'Register children and guardians',
                                                'Record measurements and see the status instantly',
                                                `Keep priority children on a ${cycle} check-up cycle`,
                                                'Follow up on check-ups that are due or overdue',
                                            ],
                                        ],
                                        [
                                            'Administrators',
                                            'City or municipal nutrition office staff who run the system.',
                                            [
                                                'Create and deactivate health worker accounts',
                                                'Maintain barangays and status settings',
                                                'Compare barangays in city-wide reports',
                                                'Export data for nutrition reports',
                                            ],
                                        ],
                                    ] as const
                                ).map(([title, text, items]) => (
                                    <div
                                        key={title}
                                        className="grid content-start gap-3 rounded-2xl border bg-card p-6"
                                    >
                                        <h3 className="text-lg font-semibold">
                                            {title}
                                        </h3>
                                        <p className="text-sm text-muted-foreground">
                                            {text}
                                        </p>
                                        <ul className="grid gap-2 text-sm">
                                            {items.map((item) => (
                                                <li
                                                    key={item}
                                                    className="flex gap-2"
                                                >
                                                    <Check
                                                        className="mt-0.5 size-4 shrink-0 text-primary"
                                                        aria-hidden
                                                    />
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="mx-auto max-w-[1180px] px-4 py-16 sm:px-6">
                        <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-primary p-8 text-primary-foreground sm:p-10">
                            <div className="grid max-w-2xl gap-1.5">
                                <h2 className="text-2xl font-semibold tracking-tight">
                                    Ready for today’s weigh-in?
                                </h2>
                                <p className="opacity-85">
                                    Accounts are created by your nutrition
                                    office administrator. There is no public
                                    sign-up.
                                </p>
                            </div>
                            <Button asChild size="lg" variant="secondary">
                                <Link href={auth.user ? home : login()}>
                                    {auth.user ? 'Go to dashboard' : 'Log in'}
                                </Link>
                            </Button>
                        </div>
                    </section>
                </main>

                <footer className="border-t">
                    <div className="mx-auto flex max-w-[1180px] flex-wrap justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:px-6">
                        <span>NutriCare · child nutrition monitoring</span>
                        <span>
                            Classification is a screening aid, not a medical
                            diagnosis. Refer children to a physician when
                            needed.
                        </span>
                    </div>
                </footer>
            </div>
        </>
    );
}
