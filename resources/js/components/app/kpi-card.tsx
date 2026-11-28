import { cn } from '@/lib/utils';

type Props = {
    label: string;
    value: number | string;
    note?: string;
    tone?: 'danger';
};

/** One dashboard KPI: label, big number, one-line note. */
export function KpiCard({ label, value, note, tone }: Props) {
    return (
        <div className="grid gap-1 rounded-xl border bg-card p-5">
            <span className="text-sm font-medium text-muted-foreground">
                {label}
            </span>
            <span
                className={cn(
                    'text-3xl font-semibold tracking-tight tabular-nums',
                    tone === 'danger' && 'text-destructive',
                )}
            >
                {value}
            </span>
            {note && (
                <span className="text-xs text-muted-foreground">{note}</span>
            )}
        </div>
    );
}
