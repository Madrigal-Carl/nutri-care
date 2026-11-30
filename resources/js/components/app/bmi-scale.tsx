import { STATUS } from '@/lib/status';
import type { StatusCode } from '@/lib/status';

export type Cutoffs = {
    severe_low: number;
    low: number;
    high: number;
    very_high: number;
};

/**
 * Horizontal BMI-for-age bar: five coloured segments split at the stored WHO cut-offs,
 * with tick labels and a marker for the BMI. Display only; the status comes from MySQL.
 */
export function BmiScale({ cutoffs, bmi }: { cutoffs: Cutoffs; bmi: number }) {
    const min = Math.min(cutoffs.severe_low - 2, bmi);
    const max = Math.max(cutoffs.very_high + 2, bmi);
    const at = (value: number) => ((value - min) / (max - min)) * 100;
    const edges = [
        min,
        cutoffs.severe_low,
        cutoffs.low,
        cutoffs.high,
        cutoffs.very_high,
        max,
    ];
    const codes: StatusCode[] = ['SW', 'W', 'N', 'OW', 'OB'];

    return (
        <div className="grid gap-1.5" aria-hidden>
            <div className="relative h-3 overflow-hidden rounded-full">
                {codes.map((code, i) => (
                    <span
                        key={code}
                        className="absolute inset-y-0"
                        style={{
                            left: `${at(edges[i])}%`,
                            width: `${at(edges[i + 1]) - at(edges[i])}%`,
                            background: STATUS[code].fill,
                            opacity: 0.75,
                        }}
                    />
                ))}
            </div>
            <div className="relative h-4">
                <span
                    className="absolute -top-6 h-5 w-1 -translate-x-1/2 rounded-full bg-foreground ring-2 ring-background"
                    style={{ left: `${at(bmi)}%` }}
                />
                {edges.slice(1, 5).map((value) => (
                    <span
                        key={value}
                        className="absolute -translate-x-1/2 text-[11px] text-muted-foreground tabular-nums"
                        style={{ left: `${at(value)}%` }}
                    >
                        {value.toFixed(1)}
                    </span>
                ))}
            </div>
        </div>
    );
}
