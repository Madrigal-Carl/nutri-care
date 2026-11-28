# NutriCare normalization (UNF → 1NF → 2NF → 3NF)

Documentation section 4. The sample rows are real rows from the seeded demo data: guardian Rosa Reyes of Barangay Murallon and her two children, Ana and Elijah. Ana moved from Wasted to Normal during the period, which is what the last step depends on.

## UNF: the health centre's masterlist

Barangay health workers keep an "Operation Timbang masterlist" spreadsheet: one row per child, with the guardian and address repeated on every child, and a repeating group of columns for each weigh-in.

| Child | Sex | Birth date | Guardian | Contact | Address | Barangay | Municipality | Weigh date 1 | Wt 1 | Ht 1 | Status 1 | Weigh date 2 | Wt 2 | Ht 2 | Status 2 | Weigh date 3 | Wt 3 | Ht 3 | Status 3 | Weighed by | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ana Reyes | F | 2019-01-20 | Rosa Reyes | 09175550142 | House 12, near the barangay hall, Purok 2 | Murallon | Boac, Marinduque | 2025-04-21 | 16.3 | 114.2 | Wasted | 2025-07-21 | 17.2 | 115.5 | Normal | 2026-10-21 | 21.4 | 122.0 | Normal | Maria Dela Cruz, Maria Dela Cruz, Jose Aquino | recovered |
| Elijah Fernandez Reyes | M | 2022-08-21 | Rosa Reyes | 09175550142 | House 12, near the barangay hall, Purok 2 | Murallon | Boac, Marinduque | 2025-11-06 | 16.05 | 98.8 | Normal | 2026-10-17 | 17.53 | 105.2 | Normal | | | | | Jose Aquino | |

Problems:

- **Repeating groups.** The number of weigh-ins is fixed by the number of columns, and querying "everyone measured last week" means scanning every group.
- **Non-atomic values.** The full name is one cell; "Weighed by" holds a list.
- **Redundancy and update anomalies.** Rosa's contact number is typed once per child. If it changes and only one row is updated, the data contradicts itself.
- **Hand-entered derived values.** Status is typed by the worker. Nothing guarantees it matches the weight, height, age and the WHO table.

## 1NF: atomic values, no repeating groups

One row per child per weigh-in. Names are split into first, middle and last, and the address into the house/landmark line and the purok. The municipality drops "Marinduque": the system covers one province. Each row is identified by the composite key **(child_code, measured_on)**, using the child code the health centre already assigns.

| child_code | measured_on | first | middle | last | sex | birth_date | g_first | g_last | contact | address_line | purok | barangay | municipality | weight_kg | height_cm | bmi | age_months | status_code | status_label | recorded_by |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| NC-2025-0001 | 2025-04-21 | Ana | | Reyes | female | 2019-01-20 | Rosa | Reyes | 09175550142 | House 12, near the barangay hall | Purok 2 | Murallon | Boac | 16.30 | 114.2 | 12.50 | 75 | W | Wasted | Maria Dela Cruz |
| NC-2025-0001 | 2025-07-21 | Ana | | Reyes | female | 2019-01-20 | Rosa | Reyes | 09175550142 | House 12, near the barangay hall | Purok 2 | Murallon | Boac | 17.20 | 115.5 | 12.89 | 78 | N | Normal | Maria Dela Cruz |
| NC-2025-0001 | 2026-10-21 | Ana | | Reyes | female | 2019-01-20 | Rosa | Reyes | 09175550142 | House 12, near the barangay hall | Purok 2 | Murallon | Boac | 21.40 | 122.0 | 14.38 | 93 | N | Normal | Jose Aquino |
| NC-2025-0002 | 2025-11-06 | Elijah | Fernandez | Reyes | male | 2022-08-21 | Rosa | Reyes | 09175550142 | House 12, near the barangay hall | Purok 2 | Murallon | Boac | 16.05 | 98.8 | 16.44 | 38 | N | Normal | Jose Aquino |
| NC-2025-0002 | 2026-10-17 | Elijah | Fernandez | Reyes | male | 2022-08-21 | Rosa | Reyes | 09175550142 | House 12, near the barangay hall | Purok 2 | Murallon | Boac | 17.53 | 105.2 | 15.84 | 49 | N | Normal | Jose Aquino |

The table is in 1NF, but the child and guardian columns repeat on every weigh-in.

## 2NF: remove partial dependencies

With the key (child_code, measured_on), every child and guardian column depends on **child_code alone**: a partial dependency. They move to a CHILD table keyed by child_code. What depends on the whole key (the weigh-in itself) stays in MEASUREMENT. The worker who recorded the weigh-in depends on the weigh-in, so `recorded_by` stays in MEASUREMENT.

**CHILD** (key: child_code)

| child_code | first | middle | last | sex | birth_date | g_first | g_last | contact | address_line | purok | barangay | municipality |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| NC-2025-0001 | Ana | | Reyes | female | 2019-01-20 | Rosa | Reyes | 09175550142 | House 12, near the barangay hall | Purok 2 | Murallon | Boac |
| NC-2025-0002 | Elijah | Fernandez | Reyes | male | 2022-08-21 | Rosa | Reyes | 09175550142 | House 12, near the barangay hall | Purok 2 | Murallon | Boac |

**MEASUREMENT** (key: child_code, measured_on)

| child_code | measured_on | weight_kg | height_cm | bmi | age_months | status_code | status_label | recorded_by |
|---|---|---|---|---|---|---|---|---|
| NC-2025-0001 | 2025-04-21 | 16.30 | 114.2 | 12.50 | 75 | W | Wasted | Maria Dela Cruz |
| NC-2025-0001 | 2025-07-21 | 17.20 | 115.5 | 12.89 | 78 | N | Normal | Maria Dela Cruz |
| NC-2025-0001 | 2026-10-21 | 21.40 | 122.0 | 14.38 | 93 | N | Normal | Jose Aquino |
| NC-2025-0002 | 2025-11-06 | 16.05 | 98.8 | 16.44 | 38 | N | Normal | Jose Aquino |
| NC-2025-0002 | 2026-10-17 | 17.53 | 105.2 | 15.84 | 49 | N | Normal | Jose Aquino |

Rosa still appears twice in CHILD, and "Normal" is spelled out on every Normal row.

## 3NF: remove transitive dependencies

Each transitive dependency moves to its own table, and every derived value leaves storage.

| Transitive dependency | Resolution |
|---|---|
| child → guardian → contact, address_line, purok | **guardians** table; `children.guardian_id` FK |
| guardian → purok → barangay | **puroks** table; `guardians.purok_id` FK (the purok names are picked from a list, not typed) |
| purok → barangay → municipality | **barangays** and **municipalities** tables; `puroks.barangay_id`, `barangays.municipality_id` FKs |
| measurement → recorded_by (name) → the person's other details | **users** table; `measurements.recorded_by` FK (and `children.registered_by`) |
| status_code → label, needs_assistance, check-up interval | **nutritional_statuses** lookup table |
| (weight, height) → bmi | not stored as input: `measurements.bmi` is a **generated column** |
| (birth_date, measured_on) → age_months | not stored: computed by `TIMESTAMPDIFF` in the views |
| (sex, age_months, bmi) → status_code, through the WHO cut-offs | not stored: **`fn_classify_bmi()`** reads **bmi_for_age_standards**; the views call it |

Surrogate `id` keys replace the composite natural keys, so a corrected child code or date never has to cascade. The natural keys stay enforced as `uq_children_code` and `uq_measurements_child_date`.

### Final tables (sample rows)

**municipalities**

| id | name |
|---|---|
| 1 | Boac |

**barangays**

| id | municipality_id | name |
|---|---|---|
| 41 | 1 | Murallon |

**puroks**

| id | barangay_id | name |
|---|---|---|
| 2 | 41 | Purok 2 |

**users** (health workers shown)

| id | name | barangay_id |
|---|---|---|
| 2 | Maria Dela Cruz | 41 |
| 3 | Jose Aquino | 41 |

**guardians**

| id | first_name | last_name | contact_number | purok_id | address_line | barangay_id |
|---|---|---|---|---|---|---|
| 1 | Rosa | Reyes | 09175550142 | 2 | House 12, near the barangay hall | 41 |

**children**

| id | child_code | guardian_id | first_name | middle_name | last_name | sex | birth_date | registered_by |
|---|---|---|---|---|---|---|---|---|
| 1 | NC-2025-0001 | 1 | Ana | NULL | Reyes | female | 2019-01-20 | 2 |
| 2 | NC-2025-0002 | 1 | Elijah | Fernandez | Reyes | male | 2022-08-21 | 2 |

**measurements** (`bmi` is generated; no status, age or label column)

| id | child_id | recorded_by | measured_on | weight_kg | height_cm | bmi |
|---|---|---|---|---|---|---|
| 2 | 1 | 2 | 2025-04-21 | 16.30 | 114.2 | 12.50 |
| 3 | 1 | 2 | 2025-07-21 | 17.20 | 115.5 | 12.89 |
| 8 | 1 | 3 | 2026-10-21 | 21.40 | 122.0 | 14.38 |
| 13 | 2 | 3 | 2025-11-06 | 16.05 | 98.8 | 16.44 |
| 9 | 2 | 3 | 2026-10-17 | 17.53 | 105.2 | 15.84 |

**nutritional_statuses**

| id | code | label | needs_assistance | checkup_interval_days | sort_order |
|---|---|---|---|---|---|
| 1 | SW | Severely Wasted | 1 | 30 | 1 |
| 2 | W | Wasted | 1 | 30 | 2 |
| 3 | N | Normal | 0 | 90 | 3 |
| 4 | OW | Overweight | 0 | 60 | 4 |
| 5 | OB | Obese | 0 | 60 | 5 |

**bmi_for_age_standards** (the rows these measurements are classified against)

| sex | age_months | severe_low | low | high | very_high | source |
|---|---|---|---|---|---|---|
| female | 75 | 11.72 | 12.70 | 17.07 | 19.35 | WHO 2007 Growth Reference |
| female | 78 | 11.73 | 12.70 | 17.13 | 19.48 | WHO 2007 Growth Reference |
| female | 93 | 11.84 | 12.84 | 17.60 | 20.35 | WHO 2007 Growth Reference |
| male | 38 | 12.30 | 13.30 | 18.30 | 19.90 | WHO 2006 Child Growth Standards |
| male | 49 | 12.10 | 13.00 | 18.20 | 19.90 | WHO 2006 Child Growth Standards |

### Rebuilding the 1NF view without storing it

`vw_measurement_assessments` joins these tables and calls `fn_classify_bmi(sex, age_months, bmi)`, so the original masterlist columns come back on demand. Ana's first row: female, 75 months, BMI 12.50. That is below `low` (12.70) and not below `severe_low` (11.72), so the status is **W, Wasted**, with a 30-day follow-up. Three months later her BMI of 12.89 is at or above 12.70: **N, Normal**. If an administrator corrects a WHO cut-off, every past and future classification follows, because no status was ever saved.

### Design notes

- **Address.** A guardian points to a purok; the purok gives the barangay and the barangay gives the municipality, so none of them is retyped (or misspelled) per guardian. Only the optional house/landmark line is free text. The admin maintains the three lists.
- **`guardians.barangay_id`** is not the address. It is the barangay whose health workers manage the record, which can differ from where the guardian lives (a family registered in Murallon may live in a purok of Tabi). It depends on the guardian alone, so 3NF holds.
- **Province** is not stored: NutriCare covers Marinduque only.
- **Remarks** from the masterlist become `measurements.notes`, an optional, non-key attribute of the weigh-in.
- **Archiving** uses a nullable `deleted_at` on municipalities, barangays, puroks, guardians, children and measurements. That is state on the row, not a new dependency, so 3NF is unchanged.
