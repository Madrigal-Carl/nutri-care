import { cn } from '@/lib/utils';

type Props = {
    label: string;
    value: number | string;
    note?: string;
    tone?: 'danger';
    /** Optional values for a small trend line (decorative; the note states the change). */
    sparkline?: number[];
};

function Sparkline({ values }: { values: number[] }) {
    const max = Math.max(...values);
    const min = Math.min(...values);
    const points = values
        .map((v, i) => {
            const x = 2 + (i * 116) / Math.max(1, values.length - 1);
            const y = 32 - ((v - min) / (max - min || 1)) * 28;

            return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

    return (
        <svg
            viewBox="0 0 120 36"
            className="h-9 w-28 shrink-0 self-end"
            aria-hidden
        >
            <polyline
                points={points}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/** One dashboard KPI: label, big number, one-line note, optional sparkline. */
export function KpiCard({ label, value, note, tone, sparkline }: Props) {
    return (
        <div className="grid content-start gap-1 rounded-xl border bg-card p-5">
            <span className="text-sm font-medium text-muted-foreground">
                {label}
            </span>
            <div className="flex items-end justify-between gap-3">
                <div className="grid gap-1">
                    <span
                        className={cn(
                            'text-3xl font-semibold tracking-tight tabular-nums',
                            tone === 'danger' && 'text-destructive-foreground',
                        )}
                    >
                        {value}
                    </span>
                    {note && (
                        <span className="text-xs text-muted-foreground">
                            {note}
                        </span>
                    )}
                </div>
                {sparkline && sparkline.length > 1 && (
                    <Sparkline values={sparkline} />
                )}
            </div>
        </div>
    );
}
