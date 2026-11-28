# 03 · Database design

Database: `nutri_care` (MySQL 8, InnoDB, utf8mb4). Every structural object is created by Laravel migrations. Routines, triggers and views use `DB::unprepared()` and are dropped in `down()`.

## 1. Entities

| Entity | Purpose |
|---|---|
| `municipalities` | The six municipalities of Marinduque (lookup, maintained by the admin) |
| `barangays` | Marinduque's barangays, each in one municipality (lookup, maintained by the admin) |
| `users` | Starter kit table, extended: system accounts (admin, health worker) |
| Spatie tables (`roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions`) | Role-based access control |
| `guardians` | Parent or caregiver of one or more children; address = the barangay they live in + a free-text house line |
| `children` | The child being monitored |
| `measurements` | One weigh-in: date, weight, height (BMI is generated) |
| `bmi_for_age_standards` | BMI-for-age cut-offs per sex and age in months. Seeded with the official WHO values; the admin can edit a row and reset it to the WHO default |
| `nutritional_statuses` | The 5 status codes, labels, needs-assistance flag, check-up interval |

## 2. ERD (crow's foot)

Re-draw this in draw.io / dbdiagram.io / MySQL Workbench for the documentation (§3.4). Spatie's tables attach to `users` and are left out here for readability.

```mermaid
erDiagram
    BARANGAYS ||--o{ GUARDIANS : "has"
    BARANGAYS |o--o{ USERS : "assigned to"
    GUARDIANS ||--|{ CHILDREN : "cares for"
    USERS ||--o{ CHILDREN : "registers"
    CHILDREN ||--o{ MEASUREMENTS : "has"
    USERS ||--o{ MEASUREMENTS : "records"

    MUNICIPALITIES ||--|{ BARANGAYS : "contains"
    BARANGAYS ||--o{ GUARDIANS : "is home to"

    MUNICIPALITIES {
        bigint id PK
        varchar name UK
    }
    BARANGAYS {
        bigint id PK
        bigint municipality_id FK
        varchar name UK
    }
    USERS {
        bigint id PK
        varchar name
        varchar email UK
        bigint barangay_id FK
        boolean is_active
    }
    GUARDIANS {
        bigint id PK
        varchar first_name
        varchar last_name
        varchar contact_number
        bigint residence_barangay_id FK
        varchar address_line
        bigint barangay_id FK
    }
    CHILDREN {
        bigint id PK
        varchar child_code UK
        bigint guardian_id FK
        varchar first_name
        varchar middle_name
        varchar last_name
        enum sex
        date birth_date
        bigint registered_by FK
    }
    MEASUREMENTS {
        bigint id PK
        bigint child_id FK
        bigint recorded_by FK
        date measured_on
        decimal weight_kg
        decimal height_cm
        decimal bmi "generated"
    }
    BMI_FOR_AGE_STANDARDS {
        bigint id PK
        enum sex
        smallint age_months
        decimal severe_low
        decimal low
        decimal high
        decimal very_high
        varchar source
    }
    NUTRITIONAL_STATUSES {
        tinyint id PK
        char code UK
        varchar label
        boolean needs_assistance
        smallint checkup_interval_days
        tinyint sort_order
    }
```

`nutritional_statuses` and `bmi_for_age_standards` have no FK to `measurements`. They're joined at query time through `fn_classify_bmi()`, which is why the status is derived and never stored.

## 3. Tables, columns and constraints

All tables have `created_at` and `updated_at` unless noted. Name constraints explicitly, using the conventions in `PROMPT.md`.

### municipalities (Marinduque only; seeded with its six towns)
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK, auto-increment |
| name | VARCHAR(100) | NOT NULL, `uq_municipalities_name` |
| deleted_at | TIMESTAMP | NULL (archived when set; blocked while it has active barangays) |

### barangays (seeded with Marinduque's 218)
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK, auto-increment |
| municipality_id | BIGINT UNSIGNED | NOT NULL, FK → municipalities ON DELETE RESTRICT |
| name | VARCHAR(100) | NOT NULL, `uq_barangays_municipality_name` (municipality_id, name): names repeat across towns |
| deleted_at | TIMESTAMP | NULL (archived when set) |

### users (starter kit table, add two columns)
| Column | Type | Constraints |
|---|---|---|
| barangay_id | BIGINT UNSIGNED | NULL, FK → barangays.id ON DELETE RESTRICT |
| is_active | BOOLEAN | NOT NULL DEFAULT 1 |
| email_verified_at | TIMESTAMP | NULL *(already in the starter kit)*: NULL = invite pending, can't log in |

The invite link is a signed URL, so it needs no extra table. Expiry and tamper-proofing come from Laravel's URL signature, and "single use" holds because the link is refused once `email_verified_at` is set.

### guardians
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| first_name, last_name | VARCHAR(60) | NOT NULL |
| contact_number | VARCHAR(11) | NULL, `chk_guardians_contact` REGEXP '^09[0-9]{9}$' |
| residence_barangay_id | BIGINT UNSIGNED | NOT NULL, FK → barangays ON DELETE RESTRICT (`fk_guardians_residence_barangay_id`; where the guardian lives, gives the municipality) |
| address_line | VARCHAR(120) | NULL (house no., street, purok or landmark, free text) |
| barangay_id | BIGINT UNSIGNED | NOT NULL, FK → barangays ON DELETE RESTRICT (the barangay whose health workers manage the record) |
| deleted_at | TIMESTAMP | NULL (archived when set) |

Index: (last_name, first_name).

### children
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| child_code | VARCHAR(15) | NOT NULL, `uq_children_code`; format NC-YYYY-NNNN, generated by the app |
| guardian_id | BIGINT UNSIGNED | NOT NULL, FK → guardians ON DELETE RESTRICT |
| first_name, last_name | VARCHAR(60) | NOT NULL |
| middle_name | VARCHAR(60) | NULL |
| sex | ENUM('male','female') | NOT NULL |
| birth_date | DATE | NOT NULL (age range enforced by trigger) |
| registered_by | BIGINT UNSIGNED | NOT NULL, FK → users ON DELETE RESTRICT |
| deleted_at | TIMESTAMP | NULL (archived when set) |

### measurements
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| child_id | BIGINT UNSIGNED | NOT NULL, FK → children ON DELETE CASCADE |
| recorded_by | BIGINT UNSIGNED | NOT NULL, FK → users ON DELETE RESTRICT |
| measured_on | DATE | NOT NULL; `uq_measurements_child_date` (child_id, measured_on) |
| weight_kg | DECIMAL(5,2) | NOT NULL, `chk_measurements_weight` BETWEEN 1 AND 150 |
| height_cm | DECIMAL(5,1) | NOT NULL, `chk_measurements_height` BETWEEN 40 AND 200 |
| bmi | DECIMAL(5,2) | `GENERATED ALWAYS AS (ROUND(weight_kg / POW(height_cm / 100, 2), 2)) STORED` |
| notes | VARCHAR(255) | NULL |
| deleted_at | TIMESTAMP | NULL (archived when set; excluded from status) |

Laravel: `$table->decimal('bmi', 5, 2)->storedAs('ROUND(weight_kg / POW(height_cm / 100, 2), 2)')`.

### bmi_for_age_standards
| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| sex | ENUM('male','female') | NOT NULL |
| age_months | SMALLINT UNSIGNED | NOT NULL, `chk_standards_age` BETWEEN 0 AND 144; `uq_standards_sex_age` (sex, age_months) |
| severe_low | DECIMAL(5,2) | NOT NULL; −3 SD |
| low | DECIMAL(5,2) | NOT NULL; −2 SD |
| high | DECIMAL(5,2) | NOT NULL; +2 SD if age ≤ 60, otherwise +1 SD |
| very_high | DECIMAL(5,2) | NOT NULL; +3 SD if age ≤ 60, otherwise +2 SD |
| source | VARCHAR(40) | NOT NULL ('WHO 2006 Child Growth Standards' / 'WHO 2007 Growth Reference') |

| updated_by | BIGINT UNSIGNED | NULL, FK → users ON DELETE RESTRICT. NULL = official WHO value; set = changed by an admin |
| change_note | VARCHAR(255) | NULL; required by the app when editing (reason for the change) |
| updated_at | TIMESTAMP | NULL |

`chk_standards_order`: severe_low < low AND low < high AND high < very_high. Also `chk_standards_range`: every cut-off BETWEEN 5 AND 40.

**WHO defaults stay recoverable:** the official values live in the CSV files in `database/data/who/` (the seeder's source). **Reset to WHO default** re-reads that row from the CSV, writes it back, and sets `updated_by` and `change_note` to NULL. **Restore all WHO defaults** re-runs the seeder's upsert for all 290 rows. A row is "Modified" when `updated_by IS NOT NULL`. This keeps the table free of duplicate default columns (3NF) while any edit can still be undone.

### nutritional_statuses
| id | code (CHAR 2, UNIQUE) | label | needs_assistance | checkup_interval_days | sort_order |
|---|---|---|---|---|---|
| 1 | SW | Severely Wasted | 1 | 30 | 1 |
| 2 | W | Wasted | 1 | 30 | 2 |
| 3 | N | Normal | 0 | 90 | 3 |
| 4 | OW | Overweight | 0 | 60 | 4 |
| 5 | OB | Obese | 0 | 60 | 5 |

`chk_statuses_interval`: checkup_interval_days BETWEEN 7 AND 365. Admins can edit the label, `needs_assistance` and `checkup_interval_days`. The codes are fixed.

### Archiving (soft deletes)

`barangays`, `guardians`, `children` and `measurements` use Laravel's `SoftDeletes` (`deleted_at`). The UI calls this **Archive** and **Restore**; there is no hard delete in the app. Users are never archived; they use `is_active` (Deactivate / Reactivate).

- Every view and report filters `deleted_at IS NULL` on children, guardians and measurements.
- UNIQUE keys still apply to archived rows (for example a duplicate barangay name or `(child_id, measured_on)`). The app suggests restoring the archived record instead of creating a duplicate.
- Archive guards are triggers (see §5), so they hold even outside the app.

## 4. Stored function: the only place the classification lives

```sql
-- Returns SW / W / N / OW / OB for a BMI at a given sex and age in months,
-- using the WHO cut-off row stored in bmi_for_age_standards. NULL if out of range.
CREATE FUNCTION fn_classify_bmi(p_sex ENUM('male','female'), p_age_months INT, p_bmi DECIMAL(5,2))
RETURNS CHAR(2)
READS SQL DATA DETERMINISTIC
BEGIN
  DECLARE v_severe_low, v_low, v_high, v_very_high DECIMAL(5,2);

  SELECT severe_low, low, high, very_high
    INTO v_severe_low, v_low, v_high, v_very_high
    FROM bmi_for_age_standards
   WHERE sex = p_sex AND age_months = p_age_months;

  IF v_low IS NULL OR p_bmi IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN CASE
    WHEN p_bmi <  v_severe_low THEN 'SW'   -- below -3 SD
    WHEN p_bmi <  v_low        THEN 'W'    -- -3 SD to below -2 SD
    WHEN p_bmi <= v_high       THEN 'N'    -- up to +1 SD (+2 SD under 5)
    WHEN p_bmi <= v_very_high  THEN 'OW'   -- up to +2 SD (+3 SD under 5)
    ELSE 'OB'
  END;
END
```

MySQL with binary logging may refuse to create functions unless the user has SUPER, or `log_bin_trust_function_creators = 1`. Laragon's root user is fine. Keep `READS SQL DATA DETERMINISTIC`.

The live preview endpoint (`POST /measurements/preview`) runs:

```sql
SELECT TIMESTAMPDIFF(MONTH, :birth_date, :measured_on) AS age_months,
       ROUND(:weight / POW(:height / 100, 2), 2)        AS bmi,
       fn_classify_bmi(:sex, TIMESTAMPDIFF(MONTH, :birth_date, :measured_on),
                       ROUND(:weight / POW(:height / 100, 2), 2)) AS status_code;
```

It returns age, BMI, status, the cut-off row (for the scale bar) and the `nutritional_statuses` row.

## 5. Triggers (integrity that CHECK can't express)

MySQL CHECK constraints can't use `CURDATE()` or read other tables, so these rules are triggers. Each one raises `SIGNAL SQLSTATE '45000'` with a clear message. Laravel catches that and shows it as a validation error.

| Trigger | Rule |
|---|---|
| `trg_children_before_insert` | birth_date ≤ CURDATE() and the child is ≤ 144 months old today |
| `trg_children_before_update` | birth_date ≤ CURDATE() |
| `trg_guardians_before_insert` | reject if `residence_barangay_id` points to an archived barangay |
| `trg_guardians_before_update` | when `deleted_at` changes from NULL to a value: reject if the guardian has any child with `deleted_at IS NULL`; also reject moving (or restoring) a guardian into an archived barangay |
| `trg_municipalities_before_update` | when `deleted_at` changes from NULL to a value: reject if any of its barangays is active |
| `trg_barangays_before_update` | when `deleted_at` changes from NULL to a value: reject if any active guardian belongs to it or lives in it, or any user with `is_active = 1` belongs to it; reject restoring (or moving) it under an archived municipality |
| `trg_measurements_before_insert` / `_before_update` | measured_on ≤ CURDATE(); measured_on ≥ the child's birth_date; age in months on measured_on is 0–144 |

Example:

```sql
CREATE TRIGGER trg_measurements_before_insert
BEFORE INSERT ON measurements FOR EACH ROW
BEGIN
  DECLARE v_birth DATE;
  SELECT birth_date INTO v_birth FROM children WHERE id = NEW.child_id;
  IF NEW.measured_on > CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be in the future.';
  ELSEIF NEW.measured_on < v_birth THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be before the birth date.';
  ELSEIF TIMESTAMPDIFF(MONTH, v_birth, NEW.measured_on) > 144 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Child is older than 12 years on this date.';
  END IF;
END
```

## 6. Views

| View | Columns / logic | Used by |
|---|---|---|
| `vw_measurement_assessments` | Every measurement + `age_months` (TIMESTAMPDIFF) + `bmi` + `status_code` (fn_classify_bmi) + joined `nutritional_statuses` (label, needs_assistance) | Child profile history, growth chart, reports |
| `vw_child_latest_status` | One row per active (non-archived) child, using only active measurements: latest measurement via `ROW_NUMBER() OVER (PARTITION BY child_id ORDER BY measured_on DESC)`, status, guardian's `barangay_id`, `next_checkup_on = measured_on + INTERVAL checkup_interval_days DAY`, `is_overdue`, `needs_assistance` | Dashboards, children list, follow-ups, priority children, reports |
| `vw_barangay_status_summary` | Per barangay: children, count per status code (SUM(CASE…)), priority children, overdue follow-ups, % needing assistance. Built on `vw_child_latest_status` | Admin dashboard, status-by-barangay report |

Add read-only Eloquent models (`MeasurementAssessment`, `ChildLatestStatus`, `BarangayStatusSummary`) with `$table` set to the view and no writes.

**Priority children:** `vw_child_latest_status WHERE needs_assistance = 1`. Nothing is stored for this: the flag clears by itself when a new measurement gives a status that doesn't need assistance.

## 7. Advanced queries (Documentation §5.4)

Save each query, annotated, in `database/sql/advanced_queries.sql`, and use them in the reports. Each one shows a technique.

1. **Status by barangay** (JOIN + GROUP BY + conditional aggregation)
   ```sql
   SELECT b.name AS barangay, COUNT(*) AS children,
          SUM(s.status_code = 'SW') AS severely_wasted, SUM(s.status_code = 'W') AS wasted,
          SUM(s.status_code = 'N')  AS normal, SUM(s.status_code = 'OW') AS overweight,
          SUM(s.status_code = 'OB') AS obese,
          ROUND(100 * SUM(s.needs_assistance) / COUNT(*), 1) AS pct_needs_assistance
     FROM vw_child_latest_status s
     JOIN barangays b ON b.id = s.barangay_id
    GROUP BY b.id, b.name
    ORDER BY pct_needs_assistance DESC;
   ```
2. **Monthly trend** (recursive CTE for months + correlated subquery for each child's latest measurement as of month end)
3. **Barangays above 10% needing assistance** (GROUP BY barangay + HAVING the percentage > 10)
4. **Never measured** (`NOT EXISTS` subquery)
5. **Got worse since last check-up** (`LAG(status_code) OVER (PARTITION BY child_id ORDER BY measured_on)` over `vw_measurement_assessments`, comparing `sort_order`)
6. **Needs assistance by age group** (CASE buckets 0–23 mo, 2–4 y, 5–8 y, 9–12 y + GROUP BY)
7. **Measurements per week** (`YEARWEEK(measured_on, 3)` + COUNT, last 8 weeks)
8. **Recoveries** (children whose previous status was SW/W and latest is N, per month: `LAG()` over `vw_measurement_assessments` + GROUP BY month)
9. **Health worker activity** (users LEFT JOIN measurements this month + GROUP BY, so zero-activity users still show)
10. **Overdue follow-ups** (`vw_child_latest_status WHERE is_overdue` ORDER BY next_checkup_on)

Also demonstrate a **transaction**: registering a child together with a new guardian (insert guardian, then child) in `DB::transaction()`, so a failed child insert leaves no orphan guardian. Show the SQL equivalent (`START TRANSACTION … COMMIT`) in the annotated file.

## 8. Normalization narrative (Documentation §4)

Starting point (UNF): the health centre's flat "Operation Timbang masterlist" spreadsheet. One row per child with: child name, sex, birth date, guardian name, guardian contact, address, purok, barangay, municipality, then repeating groups `weigh_date_1, weight_1, height_1, status_1 … weigh_date_n …`, then the health worker who weighed them and a free-text "remarks/status" column.

- **1NF:** remove the repeating weigh-in groups (one row per child per weigh-in); split names into atomic first/middle/last; give every row a key (child_code + measured_on).
- **2NF:** with the composite key (child_code, measured_on), child and guardian attributes depend only on child_code (a partial dependency). Split into CHILD and MEASUREMENT. The recording health worker depends on the weigh-in, so it stays on MEASUREMENT as a foreign key to USER.
- **3NF:** remove transitive dependencies:
  - child → guardian → contact/address/barangay becomes GUARDIAN
  - barangay → municipality becomes BARANGAY and MUNICIPALITY (the purok stays in the free-text house line)
  - status label/needs_assistance depend on status code, which becomes NUTRITIONAL_STATUS
  - status itself depends on (sex, age, BMI) and age on (birth_date, measured_on). These are derived values, so they're removed from storage and computed by `fn_classify_bmi` and the views
  - BMI depends on weight and height, so it becomes a generated column, never entered

Claude: generate the step-by-step tables (UNF → 1NF → 2NF → 3NF) with sample rows from the seed data into `docs/nutricare/normalization.md`.

## 9. Seed data

1. **WHO cut-offs (official, never invented).** Download from WHO:
   - **0–60 months:** WHO Child Growth Standards, *BMI-for-age, boys/girls, birth to 5 years, z-scores, monthly tables*. For month 24 use the height-based (2–5 years) row.
   - **61–144 months:** WHO Growth Reference 2007, *BMI-for-age 5–19 years, boys/girls, z-scores, monthly tables*.
   - Map columns: `severe_low = SD3neg`, `low = SD2neg`, `high = SD2` (≤ 60) or `SD1` (> 60), `very_high = SD3` (≤ 60) or `SD2` (> 60).
   - Keep the raw files in `database/data/who/` (CSV) with a `SOURCES.md` listing URLs and download dates. The seeder reads those files.
   - If downloading fails, **stop and ask the user** to download the four files into that folder. Result: 290 rows (2 sexes × 145 months).
2. **Statuses:** the 5 rows above.
3. **Municipalities and barangays:** all six municipalities of Marinduque and their 218 barangays (PSA PSGC list, via philatlas.com: Boac 61, Buenavista 15, Gasan 25, Mogpog 37, Santa Cruz 55, Torrijos 25). The demo uses five Boac barangays: Murallon, Bantad, Mercado, Santol, Balaring (Balaring is unused, so archiving it succeeds in the demo).
4. **Users:** the demo accounts in `00-setup-and-skills.md`, plus health workers Jose Aquino (Murallon), Ramon Ocampo (Mercado) and Ben Salazar (Santol). Teresa Lopez is inactive.
5. **Demo records** (anchor all dates to `today()`, so the app always looks current):
   - About 60–80 children per active barangay, 2–8 measurements each, roughly every 1–3 months.
   - Generate realistic heights for age. Choose each measurement's BMI from inside a target status band by reading that age's cut-off row. Roughly 4% SW, 9% W, 75% N, 8% OW, 4% OB, with some children improving over time.
   - Include the named children from the mockups:
     - **Ana Reyes**: girl; wasted at 6 years, back to Normal 6 months later (a priority period, then routine)
     - **Miguel Santos**: boy; currently wasted, in the queue
     - Plus Jasmine Villanueva, Joshua Ramos (overdue) and Sofia Lim (overweight)
   - A few children never measured, and a few whose latest status is worse than their previous one.
   - **Liza Navarro** (Murallon): a health worker invited but not yet verified (`email_verified_at` NULL), to demo the Pending state.
   - Archived examples: 2 children (Mark Dizon, moved away; Angela Cruz, duplicate record), 1 guardian (Lorna Dizon), and 1 deactivated health worker (Teresa Lopez).
