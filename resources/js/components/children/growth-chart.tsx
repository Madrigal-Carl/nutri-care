import {
    Area,
    CartesianGrid,
    ComposedChart,
    Line,
    ReferenceArea,
    XAxis,
    YAxis,
} from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { formatAge } from '@/lib/format';
import { STATUS } from '@/lib/status';
import type { StatusCode } from '@/lib/status';

export type Band = {
    age_months: number;
    severe_low: number;
    low: number;
    high: number;
    very_high: number;
};

export type ChartPoint = {
    /** Fractional months, so measurements a few weeks apart stay separate points. */
    age_months: number;
    bmi: number;
    status_code: StatusCode | null;
    measured_on: string;
};

type Props = {
    bands: Band[];
    points: ChartPoint[];
    /** Age ranges (months) of priority follow-up periods, shaded behind the bands. */
    priorityPeriods: { from: number; to: number }[];
    summary: string;
};

const config = {
    bmi: { label: 'BMI', color: 'var(--primary)' },
} satisfies ChartConfig;

/**
 * BMI-for-age chart: the child's BMI over WHO bands for their sex. Bands are stacked
 * areas built from the stored cut-offs; nothing is classified here.
 */
export function GrowthChart({
    bands,
    points,
    priorityPeriods,
    summary,
}: Props) {
    const bmis = points.map((p) => p.bmi);
    const yMin = Math.floor(
        Math.min(...bands.map((b) => b.severe_low), ...bmis) - 1,
    );
    const yMax = Math.ceil(
        Math.max(...bands.map((b) => b.very_high), ...bmis) + 1,
    );

    // Bands stack from 0: the first holds severe_low (clipped below yMin by the axis),
    // each next one holds its thickness.
    const data = bands.map((b) => ({
        age_months: b.age_months,
        base: b.severe_low,
        w: b.low - b.severe_low,
        n: b.high - b.low,
        ow: b.very_high - b.high,
        ob: yMax - b.very_high,
    }));
    const xMin = bands[0]?.age_months ?? 0;
    const xMax = bands.at(-1)?.age_months ?? 0;
    // Tick spacing grows with the span so labels stay readable.
    const step = xMax - xMin > 36 ? 12 : xMax - xMin > 12 ? 6 : 3;
    const xTicks = bands.map((b) => b.age_months).filter((m) => m % step === 0);
    const pointData = points.map((point) => ({
        age_months: point.age_months,
        bmi: point.bmi,
        point,
    }));

    const bandFill: [string, StatusCode][] = [
        ['base', 'SW'],
        ['w', 'W'],
        ['n', 'N'],
        ['ow', 'OW'],
        ['ob', 'OB'],
    ];

    return (
        <figure aria-label={summary} className="grid gap-2">
            <ChartContainer config={config} className="aspect-auto h-72 w-full">
                <ComposedChart
                    data={data}
                    margin={{ left: -12, right: 8, top: 8 }}
                >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                        dataKey="age_months"
                        type="number"
                        domain={[xMin, xMax]}
                        ticks={xTicks}
                        tickFormatter={(m: number) => formatAge(Math.round(m))}
                        tickLine={false}
                    />
                    <YAxis
                        domain={[yMin, yMax]}
                        allowDataOverflow
                        tickLine={false}
                        width={40}
                    />
                    {bandFill.map(([key, code]) => (
                        <Area
                            key={key}
                            dataKey={key}
                            stackId="bands"
                            stroke="none"
                            fill={STATUS[code].fill}
                            fillOpacity={0.16}
                            isAnimationActive={false}
                            activeDot={false}
                        />
                    ))}
                    {/* Drawn after the bands so the shading shows on top of them. */}
                    {priorityPeriods.map((period) => (
                        <ReferenceArea
                            key={period.from}
                            x1={period.from}
                            x2={period.to}
                            fill="#f97316"
                            fillOpacity={0.18}
                            stroke="#f97316"
                            strokeOpacity={0.4}
                            strokeDasharray="4 3"
                            ifOverflow="hidden"
                        />
                    ))}
                    <Line
                        data={pointData}
                        dataKey="bmi"
                        stroke="var(--color-bmi)"
                        strokeWidth={2}
                        isAnimationActive={false}
                        dot={(props: {
                            cx?: number;
                            cy?: number;
                            payload?: { point?: ChartPoint };
                        }) => {
                            const code = props.payload?.point?.status_code;

                            return (
                                <circle
                                    key={`${props.cx}-${props.cy}`}
                                    cx={props.cx}
                                    cy={props.cy}
                                    r={5}
                                    fill={code ? STATUS[code].fill : '#a3a3a3'}
                                    stroke="#fff"
                                    strokeWidth={2}
                                />
                            );
                        }}
                    />
                    <ChartTooltip
                        cursor={false}
                        content={({ payload }) => {
                            const point = payload?.[0]?.payload?.point as
                                | ChartPoint
                                | undefined;

                            return point ? (
                                <div className="rounded-md border bg-background px-3 py-2 text-xs shadow-sm">
                                    <div className="font-semibold">
                                        BMI {point.bmi.toFixed(1)}
                                    </div>
                                    <div className="text-muted-foreground">
                                        Age{' '}
                                        {formatAge(
                                            Math.floor(point.age_months),
                                        )}
                                    </div>
                                </div>
                            ) : null;
                        }}
                    />
                </ComposedChart>
            </ChartContainer>
            <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {bandFill.map(([key, code]) => (
                    <span
                        key={key}
                        className="inline-flex items-center gap-1.5"
                    >
                        <span
                            className="size-2.5 rounded-sm"
                            style={{
                                background: `color-mix(in srgb, ${STATUS[code].fill} 25%, transparent)`,
                                outline: `1px solid ${STATUS[code].fill}`,
                            }}
                            aria-hidden
                        />
                        {code}
                    </span>
                ))}
                {priorityPeriods.length > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="size-2.5 rounded-sm bg-orange-500/20"
                            aria-hidden
                        />
                        Priority follow-up
                    </span>
                )}
            </figcaption>
        </figure>
    );
}
