import { STATUS } from '@/lib/status';
import type { StatusCode } from '@/lib/status';

type Props = {
    code: StatusCode | null;
    /** From the database; never derived on the client. */
    label: string | null;
};

/** Colour always paired with the text label. Children never measured show "Not measured". */
export function StatusBadge({ code, label }: Props) {
    const colours = code ? STATUS[code] : null;

    return (
        <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
            style={{
                background: colours?.badgeBg ?? '#f0f0f0',
                color: colours?.badgeText ?? '#525252',
            }}
        >
            <span
                className="size-1.5 rounded-full"
                style={{ background: colours?.fill ?? '#a3a3a3' }}
                aria-hidden
            />
            {label ?? 'Not measured'}
        </span>
    );
}
