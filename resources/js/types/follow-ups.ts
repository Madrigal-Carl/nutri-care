import type { StatusCode } from '@/lib/status';
import type { Sex } from '@/types/children';

/** A child with a follow-up date (ReportQueries::followUps). */
export type FollowUpRow = {
    id: number;
    first_name: string;
    last_name: string;
    sex: Sex;
    age_months_now: number;
    bmi: number;
    status_code: StatusCode;
    status_label: string;
    measured_on: string;
    next_checkup_on: string;
    /** Negative when the check-up date has passed. */
    days_until: number;
    guardian_name: string;
    contact_number: string | null;
    address: string | null;
};

/** "10 days late", "today", "tomorrow", "in 5 days". */
export function dueText(daysUntil: number): string {
    if (daysUntil < 0) {
        return `${-daysUntil} ${daysUntil === -1 ? 'day' : 'days'} late`;
    }

    if (daysUntil === 0) {
        return 'today';
    }

    return daysUntil === 1 ? 'tomorrow' : `in ${daysUntil} days`;
}
