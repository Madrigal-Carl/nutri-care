-- =====================================================================================
-- NutriCare: advanced queries (documentation section 5.4)
--
-- Ten annotated queries the dashboards and reports run (app/Support/ReportQueries.php),
-- written here city-wide; the app adds "AND g.barangay_id = ?" for a health worker.
-- Every status comes from fn_classify_bmi() through the views, so none is stored.
-- Sample output: the seeded demo data on 2026-11-29 (DemoRecordSeeder, mt_srand(42)).
-- Run against a seeded database: mysql nutri_care < database/sql/advanced_queries.sql
-- =====================================================================================

-- Match the tables' collation (Laravel's connection does the same), so string literals
-- compare cleanly with the classification codes.
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;


-- -------------------------------------------------------------------------------------
-- 1. Status by barangay
--    Technique: JOIN + GROUP BY + conditional aggregation (SUM over a boolean).
--    Use: the administrator's barangay table, worst first.
-- -------------------------------------------------------------------------------------
SELECT b.name                                                AS barangay,
       COUNT(*)                                              AS children,
       SUM(s.status_code = 'SW')                             AS severely_wasted,
       SUM(s.status_code = 'W')                              AS wasted,
       SUM(s.status_code = 'N')                              AS normal,
       SUM(s.status_code = 'OW')                             AS overweight,
       SUM(s.status_code = 'OB')                             AS obese,
       ROUND(100 * SUM(s.needs_assistance) / COUNT(*), 1)    AS pct_needs_assistance
  FROM vw_child_latest_status s
  JOIN barangays b ON b.id = s.barangay_id
 GROUP BY b.id, b.name
 ORDER BY pct_needs_assistance DESC;
-- Sample output:
-- | barangay | children | severely_wasted | wasted | normal | overweight | obese | pct_needs_assistance |
-- |----------|----------|-----------------|--------|--------|------------|-------|----------------------|
-- | Mercado  | 70       | 7               | 8      | 49     | 3          | 0     | 21.4                 |
-- | Bantad   | 67       | 1               | 10     | 48     | 6          | 1     | 16.4                 |
-- | Murallon | 67       | 2               | 7      | 44     | 6          | 4     | 13.4                 |
-- | Santol   | 67       | 2               | 7      | 50     | 5          | 1     | 13.4                 |


-- -------------------------------------------------------------------------------------
-- 2. Monthly status trend, last 6 months
--    Technique: recursive CTE for the month list; ROW_NUMBER() window picks each child's
--    latest measurement on or before each month-end; LEFT JOIN keeps empty months.
--    Use: the stacked "Status mix by month" chart and the dashboard trend.
-- -------------------------------------------------------------------------------------
WITH RECURSIVE months AS (
    SELECT LAST_DAY(CURDATE() - INTERVAL 5 MONTH) AS month_end, 1 AS n
    UNION ALL
    SELECT LAST_DAY(month_end + INTERVAL 1 DAY), n + 1 FROM months WHERE n < 6
),
ranked AS (
    SELECT mo.month_end, a.status_code, a.needs_assistance,
           ROW_NUMBER() OVER (PARTITION BY mo.month_end, a.child_id ORDER BY a.measured_on DESC) AS rn
      FROM months mo
      JOIN vw_measurement_assessments a ON a.measured_on <= mo.month_end
      JOIN children c ON c.id = a.child_id AND c.deleted_at IS NULL
)
SELECT DATE_FORMAT(mo.month_end, '%Y-%m')         AS month,
       COALESCE(SUM(r.status_code = 'SW'), 0)     AS SW,
       COALESCE(SUM(r.status_code = 'W'), 0)      AS W,
       COALESCE(SUM(r.status_code = 'N'), 0)      AS N,
       COALESCE(SUM(r.status_code = 'OW'), 0)     AS OW,
       COALESCE(SUM(r.status_code = 'OB'), 0)     AS OB,
       COALESCE(SUM(r.needs_assistance = 1), 0)   AS need_assistance
  FROM months mo
  LEFT JOIN ranked r ON r.month_end = mo.month_end AND r.rn = 1
 GROUP BY mo.month_end
 ORDER BY mo.month_end;
-- Sample output:
-- | month   | SW | W  | N   | OW | OB | need_assistance |
-- |---------|----|----|-----|----|----|-----------------|
-- | 2026-06 | 9  | 14 | 149 | 14 | 3  | 23              |
-- | 2026-07 | 8  | 17 | 172 | 16 | 3  | 25              |
-- | 2026-08 | 4  | 21 | 191 | 18 | 3  | 25              |
-- | 2026-09 | 5  | 19 | 204 | 19 | 4  | 24              |
-- | 2026-10 | 11 | 20 | 205 | 19 | 6  | 31              |
-- | 2026-11 | 12 | 32 | 191 | 20 | 6  | 44              |


-- -------------------------------------------------------------------------------------
-- 3. Barangays where more than 10% of children need assistance
--    Technique: GROUP BY + HAVING on an aggregate percentage.
--    Use: the alert threshold on the barangay table (the UI highlights >= 15%).
-- -------------------------------------------------------------------------------------
SELECT b.name                                               AS barangay,
       COUNT(*)                                             AS children,
       SUM(s.needs_assistance)                              AS need_assistance,
       ROUND(100 * SUM(s.needs_assistance) / COUNT(*), 1)   AS pct
  FROM vw_child_latest_status s
  JOIN barangays b ON b.id = s.barangay_id
 GROUP BY b.id, b.name
HAVING pct > 10
 ORDER BY pct DESC;
-- Sample output:
-- | barangay | children | need_assistance | pct  |
-- |----------|----------|-----------------|------|
-- | Mercado  | 70       | 15              | 21.4 |
-- | Bantad   | 67       | 11              | 16.4 |
-- | Murallon | 67       | 9               | 13.4 |
-- | Santol   | 67       | 9               | 13.4 |


-- -------------------------------------------------------------------------------------
-- 4. Registered but never measured
--    Technique: NOT EXISTS correlated subquery (archived measurements don't count).
--    Use: the "Never measured" list on Reports.
-- -------------------------------------------------------------------------------------
SELECT c.child_code, CONCAT(c.first_name, ' ', c.last_name) AS child,
       DATE(c.created_at) AS registered_on, u.name AS registered_by
  FROM children c
  JOIN guardians g ON g.id = c.guardian_id AND g.deleted_at IS NULL
  LEFT JOIN users u ON u.id = c.registered_by
 WHERE c.deleted_at IS NULL
   AND NOT EXISTS (SELECT 1 FROM measurements m
                    WHERE m.child_id = c.id AND m.deleted_at IS NULL)
 ORDER BY c.created_at DESC;
-- Sample output:
-- | child_code   | child            | registered_on | registered_by   |
-- |--------------|------------------|---------------|-----------------|
-- | NC-2026-0167 | Josiah Soriano   | 2026-11-28    | Ben Salazar     |
-- | NC-2026-0023 | Althea Ramos     | 2026-11-27    | Maria Dela Cruz |
-- | NC-2026-0083 | Jericho Manrique | 2026-11-26    | Grace Valdez    |
-- | NC-2026-0042 | Leah Del Rosario | 2026-11-26    | Jose Aquino     |
-- | NC-2026-0125 | Chloe Garcia     | 2026-11-24    | Ramon Ocampo    |
-- | NC-2026-0014 | Jasmine Livelo   | 2026-11-24    | Maria Dela Cruz |
-- | NC-2026-0129 | Miguel Mercado   | 2026-11-23    | Ramon Ocampo    |
-- | NC-2026-0168 | Leah Soriano     | 2026-11-22    | Ben Salazar     |
-- | NC-2026-0160 | Angelo Torres    | 2026-11-14    | Ramon Ocampo    |
-- | NC-2026-0047 | Sofia Valdez     | 2026-11-14    | Maria Dela Cruz |


-- -------------------------------------------------------------------------------------
-- 5. Got worse since the last check-up
--    Technique: LAG() window over each child's measurements; ROW_NUMBER() keeps the latest.
--    "Worse" = further from Normal: N = 0, W/OW = 1, SW/OB = 2.
--    Use: the "Got worse" list on Reports.
-- -------------------------------------------------------------------------------------
WITH seq AS (
    SELECT a.child_id, a.measured_on, a.status_code,
           LAG(a.status_code) OVER (PARTITION BY a.child_id ORDER BY a.measured_on) AS previous_code,
           ROW_NUMBER()       OVER (PARTITION BY a.child_id ORDER BY a.measured_on DESC) AS recency
      FROM vw_measurement_assessments a
)
SELECT CONCAT(c.first_name, ' ', c.last_name) AS child,
       s.previous_code AS previous, s.status_code AS latest, s.measured_on
  FROM seq s
  JOIN children c ON c.id = s.child_id
 WHERE s.recency = 1
   AND CASE s.status_code   WHEN 'N' THEN 0 WHEN 'W' THEN 1 WHEN 'OW' THEN 1 ELSE 2 END
     > CASE s.previous_code WHEN 'N' THEN 0 WHEN 'W' THEN 1 WHEN 'OW' THEN 1 ELSE 2 END
 ORDER BY s.measured_on DESC, c.last_name;
-- Sample output:
-- | child              | previous | latest | measured_on |
-- |--------------------|----------|--------|-------------|
-- | Andrea Pelaez      | N        | SW     | 2026-11-27  |
-- | Miguel Santos      | N        | W      | 2026-11-26  |
-- | Renz Sadiwa        | N        | SW     | 2026-11-24  |
-- | Enzo Torres        | N        | W      | 2026-11-23  |
-- | Jasmine Villanueva | W        | SW     | 2026-11-22  |
-- | Ana Nepomuceno     | N        | W      | 2026-11-21  |
-- | Mika Labay         | N        | W      | 2026-11-20  |
-- | Jasmine Cruz       | N        | OW     | 2026-11-19  |
-- | Sofia Manrique     | N        | W      | 2026-11-19  |
-- | Paolo Valdez       | N        | SW     | 2026-11-18  |
-- (21 rows; first 10 shown)


-- -------------------------------------------------------------------------------------
-- 6. Needs assistance by age group
--    Technique: CASE bucketing + GROUP BY (age at the latest measurement).
--    Use: the age-group bars on Reports.
-- -------------------------------------------------------------------------------------
SELECT CASE WHEN s.age_months < 24  THEN '0-23 months'
            WHEN s.age_months < 60  THEN '2-4 years'
            WHEN s.age_months < 108 THEN '5-8 years'
            ELSE '9-12 years' END                                 AS age_group,
       COUNT(*)                                                   AS children,
       SUM(s.needs_assistance)                                    AS need_assistance,
       ROUND(100 * SUM(s.needs_assistance) / COUNT(*), 1)         AS pct
  FROM vw_child_latest_status s
 WHERE s.status_code IS NOT NULL
 GROUP BY age_group
 ORDER BY MIN(s.age_months);
-- Sample output:
-- | age_group   | children | need_assistance | pct  |
-- |-------------|----------|-----------------|------|
-- | 0-23 months | 36       | 8               | 22.2 |
-- | 2-4 years   | 79       | 13              | 16.5 |
-- | 5-8 years   | 91       | 15              | 16.5 |
-- | 9-12 years  | 55       | 8               | 14.5 |


-- -------------------------------------------------------------------------------------
-- 7. Measurements recorded per week, last 8 weeks (weeks start Monday)
--    Technique: recursive CTE for the week list + LEFT JOIN so empty weeks show 0.
--    Use: the "Measurements recorded" column chart.
-- -------------------------------------------------------------------------------------
WITH RECURSIVE weeks AS (
    SELECT CURDATE() - INTERVAL WEEKDAY(CURDATE()) DAY - INTERVAL 7 WEEK AS week_start, 1 AS n
    UNION ALL
    SELECT week_start + INTERVAL 1 WEEK, n + 1 FROM weeks WHERE n < 8
)
SELECT w.week_start AS week, COUNT(a.measurement_id) AS measurements
  FROM weeks w
  LEFT JOIN vw_measurement_assessments a
         ON a.measured_on >= w.week_start AND a.measured_on < w.week_start + INTERVAL 1 WEEK
 GROUP BY w.week_start
 ORDER BY w.week_start;
-- Sample output:
-- | week       | measurements |
-- |------------|--------------|
-- | 2026-10-05 | 29           |
-- | 2026-10-12 | 39           |
-- | 2026-10-19 | 22           |
-- | 2026-10-26 | 35           |
-- | 2026-11-02 | 15           |
-- | 2026-11-09 | 28           |
-- | 2026-11-16 | 25           |
-- | 2026-11-23 | 20           |


-- -------------------------------------------------------------------------------------
-- 8. Recoveries per month: previous status SW/W, this check-up Normal
--    Technique: LAG() window + GROUP BY month.
--    Use: the "Children who moved to Normal" chart.
-- -------------------------------------------------------------------------------------
WITH seq AS (
    SELECT a.child_id, a.measured_on, a.status_code,
           LAG(a.status_code) OVER (PARTITION BY a.child_id ORDER BY a.measured_on) AS previous_code
      FROM vw_measurement_assessments a
)
SELECT DATE_FORMAT(measured_on, '%Y-%m') AS month, COUNT(*) AS recoveries
  FROM seq
 WHERE status_code = 'N' AND previous_code IN ('SW', 'W')
 GROUP BY month
 ORDER BY month;
-- Sample output:
-- | month   | recoveries |
-- |---------|------------|
-- | 2025-07 | 1          |
-- | 2026-06 | 1          |
-- | 2026-07 | 4          |
-- | 2026-08 | 3          |
-- | 2026-09 | 5          |
-- | 2026-10 | 3          |
-- | 2026-11 | 2          |


-- -------------------------------------------------------------------------------------
-- 9. Health worker activity this month
--    Technique: LEFT JOIN with the date filter in the ON clause, so workers with no
--    measurements this month still appear with 0.
--    Use: the activity list on the administrator dashboard.
-- -------------------------------------------------------------------------------------
SELECT u.name, b.name AS barangay, u.is_active, COUNT(m.id) AS measurements_this_month
  FROM users u
  JOIN model_has_roles mr ON mr.model_id = u.id AND mr.model_type = 'App\\Models\\User'
  JOIN roles r            ON r.id = mr.role_id AND r.name = 'health_worker'
  LEFT JOIN barangays b   ON b.id = u.barangay_id
  LEFT JOIN measurements m ON m.recorded_by = u.id
                          AND m.deleted_at IS NULL
                          AND m.measured_on >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
 GROUP BY u.id, u.name, b.name, u.is_active
 ORDER BY measurements_this_month DESC, u.name;
-- Sample output:
-- | name            | barangay | is_active | measurements_this_month |
-- |-----------------|----------|-----------|-------------------------|
-- | Ben Salazar     | Santol   | 1         | 26                      |
-- | Grace Valdez    | Bantad   | 1         | 24                      |
-- | Ramon Ocampo    | Mercado  | 1         | 19                      |
-- | Jose Aquino     | Murallon | 1         | 12                      |
-- | Maria Dela Cruz | Murallon | 1         | 12                      |
-- | Liza Navarro    | Murallon | 1         | 0                       |
-- | Teresa Lopez    | Mercado  | 0         | 0                       |


-- -------------------------------------------------------------------------------------
-- 10. Overdue follow-ups, longest overdue first
--     Technique: filter on the view's computed is_overdue + DATEDIFF; next_checkup_on is
--     derived from the latest status's check-up interval, never stored.
--     Use: the Follow-ups page (Overdue tab).
-- -------------------------------------------------------------------------------------
SELECT s.child_code, CONCAT(s.first_name, ' ', s.last_name) AS child, b.name AS barangay,
       s.status_code, s.measured_on, s.next_checkup_on,
       DATEDIFF(CURDATE(), s.next_checkup_on) AS days_late
  FROM vw_child_latest_status s
  JOIN barangays b ON b.id = s.barangay_id
 WHERE s.is_overdue = 1
 ORDER BY s.next_checkup_on, s.last_name;
-- Sample output:
-- | child_code   | child          | barangay | status_code | measured_on | next_checkup_on | days_late |
-- |--------------|----------------|----------|-------------|-------------|-----------------|-----------|
-- | NC-2026-0003 | Joshua Ramos   | Murallon | N           | 2026-08-07  | 2026-11-05      | 24        |
-- | NC-2026-0008 | Liza Fernandez | Murallon | N           | 2026-08-12  | 2026-11-10      | 19        |
-- | NC-2026-0009 | Paolo Garcia   | Murallon | N           | 2026-08-22  | 2026-11-20      | 9         |
-- | NC-2026-0200 | Nicole Morales | Santol   | N           | 2026-08-28  | 2026-11-26      | 3         |
-- | NC-2026-0201 | Maxine Morales | Santol   | N           | 2026-08-28  | 2026-11-26      | 3         |
-- | NC-2026-0161 | Joshua Santos  | Mercado  | SW          | 2026-10-27  | 2026-11-26      | 3         |
-- | NC-2025-0014 | Lucas Valdez   | Bantad   | N           | 2026-08-28  | 2026-11-26      | 3         |
-- | NC-2025-0063 | Kyle Valdez    | Santol   | N           | 2026-08-28  | 2026-11-26      | 3         |
-- | NC-2025-0008 | Juan Lazo      | Murallon | N           | 2026-08-29  | 2026-11-27      | 2         |
-- | NC-2026-0181 | Gabriel Lazo   | Santol   | N           | 2026-08-29  | 2026-11-27      | 2         |
-- (17 rows; first 10 shown)


-- =====================================================================================
-- Transaction: register a child together with a new guardian
--
-- The app does this in DB::transaction() (ChildController::store). If the child insert
-- fails, the guardian insert is rolled back too, so no orphan guardian is left behind.
-- =====================================================================================

-- Success path: both rows are committed together.
--   START TRANSACTION;
--   INSERT INTO guardians (first_name, last_name, contact_number, residence_barangay_id, address_line, barangay_id, created_at, updated_at)
--   VALUES ('Lorna', 'Dimaculangan', '09171234567', 41, 'Blk 2, near the chapel', 41, NOW(), NOW());  -- lives in and managed by Brgy. Murallon (id 41), Boac
--   INSERT INTO children (child_code, guardian_id, first_name, last_name, sex, birth_date, registered_by, created_at, updated_at)
--   VALUES ('NC-2026-0300', LAST_INSERT_ID(), 'Paulo', 'Dimaculangan', 'male', '2020-03-15', 2, NOW(), NOW());
--   COMMIT;

-- Failure path (run below): trg_children_before_insert rejects a future birth date, the
-- application sees the error and rolls back, and the guardian is gone with it.
START TRANSACTION;
INSERT INTO guardians (first_name, last_name, contact_number, residence_barangay_id, address_line, barangay_id, created_at, updated_at)
VALUES ('Rollback', 'Example', '09170000000', 41, NULL, 41, NOW(), NOW());
-- Fails with: ERROR 1644 (45000): Birth date cannot be in the future.
INSERT INTO children (child_code, guardian_id, first_name, last_name, sex, birth_date, registered_by, created_at, updated_at)
VALUES ('NC-2099-0001', LAST_INSERT_ID(), 'Never', 'Saved', 'female', CURDATE() + INTERVAL 1 DAY, 2, NOW(), NOW());
ROLLBACK;

-- Proof: no guardian survived the rolled-back transaction.
SELECT COUNT(*) AS orphan_guardians FROM guardians WHERE first_name = 'Rollback' AND last_name = 'Example';
-- Sample output:
-- | orphan_guardians |
-- |------------------|
-- | 0                |
