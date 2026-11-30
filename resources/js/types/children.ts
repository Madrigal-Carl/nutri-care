import type { StatusCode } from '@/lib/status';

export type Sex = 'male' | 'female';

/** One row of the Children list (active rows from vw_child_latest_status). */
export type ChildRow = {
    id: number;
    child_code: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    sex: Sex;
    birth_date: string;
    age_months_now: number;
    guardian_id: number;
    guardian_name: string;
    /** House line, plus the barangay when the guardian lives outside the record's barangay. */
    address: string | null;
    bmi: number | null;
    status_code: StatusCode | null;
    status_label: string | null;
    next_checkup_on: string | null;
    is_overdue: boolean;
    archived_at: string | null;
};

/** Combobox option for picking a guardian. */
export type GuardianOption = {
    id: number;
    name: string;
    contact_number: string | null;
    address: string | null;
};
