# 02 · System flow, roles and business rules

## System flow

The original flowchart, with the parent/guardian branch and the feeding-program branch removed. Guardians are records, not users. Children who need assistance become **priority follow-up** cases instead of being enrolled in a program.

```mermaid
flowchart TD
    L[Landing page] --> A[Login page<br/>email + password]
    A --> B{Verify account<br/>active + role}
    B -- inactive or email not verified --> X[Login refused]
    B -- admin --> AD[Administrator<br/>manages the system]
    B -- health_worker --> HW[Health worker<br/>records and monitors]

    AD --> AM[Health worker accounts<br/>invite · edit · deactivate]
    AM -. invite email .-> V[Verify email + set password<br/>signed link, 72 h]
    V --> A
    AD --> AR[Reference data<br/>municipalities · barangays · status settings · WHO cut-offs]
    AM --> ADR[Admin dashboard & reports<br/>city-wide analytics, CSV]
    AR --> ADR

    HW --> R[Register child<br/>profile + guardian]
    R --> M[Enter measurements<br/>date · weight · height]
    M --> C[Compute and classify<br/>age in months · BMI · status<br/>fn_classify_bmi]
    C --> Q{Needs assistance?<br/>status.needs_assistance}
    Q -- Yes --> P[Priority follow-up<br/>flagged · re-measure every 30 days]
    Q -- No --> RM[Routine monitoring<br/>next check-up = date + interval]
    P --> D[Dashboard & reports<br/>totals · trends · follow-ups]
    RM --> D
    P -. when due .-> M
    RM -. when due .-> M
```

## Roles and permissions (spatie/laravel-permission)

| Permission | Admin | Health worker | Notes |
|---|:-:|:-:|---|
| `manage users` | ✓ | | Health worker accounts only. Admin accounts are seeded. |
| `manage barangays` | ✓ | | Municipalities and barangays (Marinduque) |
| `manage status settings` | ✓ | | Label, needs_assistance, check-up interval |
| `manage who standards` | ✓ | | Edit cut-offs (with a reason), reset a row or all rows to the WHO defaults |
| `view all barangays` | ✓ | | Without it, every query is scoped to the user's barangay |
| `manage guardians` | | ✓ | |
| `manage children` | | ✓ | |
| `record measurements` | | ✓ | |
| `view reports` | ✓ | ✓ | Scoped by barangay for health workers |
| `export reports` | ✓ | ✓ | CSV |

Admins don't edit child records. They see them only through reports and dashboards. This keeps the separation of duties shown in the flowchart.

## Business rules

**Archive, never delete.** Municipalities, barangays, guardians, children and measurements are **archived** (soft-deleted with `deleted_at`) and can be **restored**. Archived records are hidden from lists, dashboards, follow-ups and reports. Hard deletes are still blocked by FK RESTRICT as a safety net. (App + DB)

(For Documentation §3.1. Each rule names where it's enforced: **DB** for the database, **App** for Laravel validation or policies.)

1. A **municipality** has a unique name and can't be archived while it has an active barangay. A **barangay** belongs to one municipality, and its name is unique within that municipality. It can't be archived while an active guardian or active user belongs to it, or an active guardian lives in it, and it can't be restored under an archived municipality. (DB: UNIQUE, triggers; FK RESTRICT)
2. A **user** has exactly one role. A health worker must be assigned to one barangay; an admin has none. (App; DB: FK, nullable)
3a. A new health worker account starts **pending**: `email_verified_at` is NULL and the password is unusable. The user must open the invite link (signed, valid 72 hours, single use) to verify their email and set a password. Until then they can't log in. The admin can resend the invite. (App)
3. Users are **deactivated, not deleted or archived** (`is_active = 0`), so `recorded_by` and `registered_by` stay valid. Inactive users can't log in. Admins can reactivate them. (App; DB: FK RESTRICT)
4. A **guardian** belongs to one barangay (the one whose health workers manage the record) and can have many children. Their address is the barangay they live in, picked from the lists and possibly a different one, plus an optional house line. That barangay must be active. A guardian can't be archived while any of their children is active. (DB: triggers; FK RESTRICT; App)
5. A **child** has exactly one guardian, a unique child code, a sex of male/female, and a birth date. The child must be 0–144 months old at registration, and the birth date can't be in the future. (DB: UNIQUE, ENUM, trigger; App)
6. A child's barangay is the guardian's barangay. It is not stored on the child (3NF).
7. A **measurement** belongs to one child and one recording user. At most one measurement per child per day. Weight 1–150 kg, height 40–200 cm. (DB: UNIQUE, CHECK)
8. An archived measurement no longer counts toward the child's status or next check-up. The measurement date can't be in the future, can't be before the child's birth date, and must give an age of 0–144 months. (DB: triggers; App)
9. **BMI** = weight ÷ (height in m)². It's a generated column and is never typed in. (DB)
10. **Nutritional status** = `fn_classify_bmi(sex, age_months, bmi)`, using the WHO cut-off row for that sex and age in months. It is never stored. (DB)
11. A child whose latest status has `needs_assistance = 1` (SW and W by default) is a **priority child**. They're flagged on the dashboard and in reports, and re-measured on that status's shorter interval (30 days by default). The flag clears by itself when a new measurement gives a status without `needs_assistance`. (DB view)
11b. **WHO cut-offs** start as the official WHO values. An admin may edit a row, giving a reason; the values must stay in increasing order (DB: CHECK). Any row can be reset to the WHO default, and every classification uses the current values immediately, because status is never stored. (DB + App)
12. **Next check-up** = latest measurement date + the status's `checkup_interval_days` (7–365). It's overdue when that date is before today. (DB view, CHECK)
13. Health workers only see and change data in **their own barangay**. (App: query scope + policies)
14. Every archive, restore, deactivate, reactivate and log-out asks for **confirmation** first. (App)

## Design assumptions

(For Documentation §3.2.)

- Marinduque only: municipality → barangay, maintained by the administrator. A guardian's address is picked from these two lists (searchable dropdowns) plus an optional house no./street/landmark line.
- Age is counted in **completed months** (`TIMESTAMPDIFF(MONTH, birth_date, measured_on)`), matching the monthly WHO tables.
- Cut-offs: 0–60 months use the WHO Child Growth Standards 2006 (overweight > +2 SD, obese > +3 SD); 61–144 months use the WHO Growth Reference 2007 (overweight > +1 SD, obese > +2 SD). Severely wasted < −3 SD and wasted < −2 SD apply at every age.
- Status labels follow DepEd's official wording: Severely Wasted, Wasted, Normal, Overweight, Obese. Source: DepEd Order No. 39, s. 2017, Operational Guidelines on the Implementation of the School-Based Feeding Program (https://deped.gov.ph/?p=1585), which defines each label by BMI-for-age z-score against the WHO growth charts. Cite this in the documentation (§2.1 and §3.2).
- A guardian is the adult who brings the child. Their relationship to the child isn't tracked.
- Interventions for priority children (feeding, supplements, referrals) happen outside the system. NutriCare only flags and follows up.
