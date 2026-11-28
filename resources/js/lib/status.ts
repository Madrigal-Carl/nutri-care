/**
 * Colours for each nutritional status (05-design-system.md). Labels come from the
 * database (nutritional_statuses.label); classification itself only ever happens in
 * MySQL's fn_classify_bmi, never here.
 */
export type StatusCode = 'SW' | 'W' | 'N' | 'OW' | 'OB';

export const STATUS_CODES: StatusCode[] = ['SW', 'W', 'N', 'OW', 'OB'];

export const STATUS: Record<
    StatusCode,
    { fill: string; badgeBg: string; badgeText: string }
> = {
    SW: { fill: '#b91c1c', badgeBg: '#fee2e2', badgeText: '#991b1b' },
    W: { fill: '#f97316', badgeBg: '#ffedd5', badgeText: '#9a3412' },
    N: { fill: '#15803d', badgeBg: '#dcfce7', badgeText: '#166534' },
    OW: { fill: '#38bdf8', badgeBg: '#e0f2fe', badgeText: '#075985' },
    OB: { fill: '#6d28d9', badgeBg: '#ede9fe', badgeText: '#5b21b6' },
};
