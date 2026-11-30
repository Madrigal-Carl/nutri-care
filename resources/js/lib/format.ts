const dateFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

/** "Oct 2, 2026" from an ISO date or datetime string. Date-only strings stay on their calendar day. */
export function formatDate(value: string): string {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00`)
        : new Date(value);

    return dateFormat.format(date);
}

/** "7 y 10 m", or "10 m" under a year. */
export function formatAge(months: number): string {
    const years = Math.floor(months / 12);

    return years > 0 ? `${years} y ${months % 12} m` : `${months} m`;
}

export const SEX_LABEL: Record<'male' | 'female', string> = {
    male: 'Boy',
    female: 'Girl',
};

/** "Jun" (or "June") from a "2026-06" month key. */
export const monthName = (month: string, style: 'short' | 'long' = 'short') =>
    new Date(`${month}-01T00:00:00`).toLocaleDateString('en-US', {
        month: style,
    });
