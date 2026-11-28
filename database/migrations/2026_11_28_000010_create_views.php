<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Views that derive everything the app shows about status, so nothing derived is stored.
 * All of them ignore archived children, guardians and measurements.
 */
return new class extends Migration
{
    public function up(): void
    {
        $this->down();

        // Every active measurement with age in completed months and the status from fn_classify_bmi.
        // The derived table computes the status once per row before joining nutritional_statuses.
        DB::unprepared(<<<'SQL'
            CREATE VIEW vw_measurement_assessments AS
            SELECT a.measurement_id, a.child_id, a.recorded_by, a.measured_on,
                   a.weight_kg, a.height_cm, a.bmi, a.age_months,
                   a.status_code,
                   ns.label                 AS status_label,
                   COALESCE(ns.needs_assistance, 0) AS needs_assistance,
                   ns.sort_order,
                   ns.checkup_interval_days
              FROM (
                    SELECT m.id AS measurement_id, m.child_id, m.recorded_by, m.measured_on,
                           m.weight_kg, m.height_cm, m.bmi,
                           TIMESTAMPDIFF(MONTH, c.birth_date, m.measured_on) AS age_months,
                           fn_classify_bmi(c.sex, TIMESTAMPDIFF(MONTH, c.birth_date, m.measured_on), m.bmi) AS status_code
                      FROM measurements m
                      JOIN children  c ON c.id = m.child_id    AND c.deleted_at IS NULL
                      JOIN guardians g ON g.id = c.guardian_id AND g.deleted_at IS NULL
                     WHERE m.deleted_at IS NULL
                   ) a
              LEFT JOIN nutritional_statuses ns ON ns.code = a.status_code
            SQL);

        // One row per active child: the latest active measurement (ROW_NUMBER window), its status,
        // the guardian's barangay, and the follow-up date. Never-measured children have NULL status.
        DB::unprepared(<<<'SQL'
            CREATE VIEW vw_child_latest_status AS
            SELECT c.id AS child_id, c.child_code, c.first_name, c.middle_name, c.last_name,
                   c.sex, c.birth_date, c.guardian_id, g.barangay_id, c.registered_by,
                   l.measurement_id, l.measured_on, l.weight_kg, l.height_cm, l.bmi, l.age_months,
                   l.status_code, l.status_label,
                   COALESCE(l.needs_assistance, 0) AS needs_assistance,
                   l.sort_order, l.checkup_interval_days,
                   l.measured_on + INTERVAL l.checkup_interval_days DAY AS next_checkup_on,
                   COALESCE(l.measured_on + INTERVAL l.checkup_interval_days DAY < CURDATE(), 0) AS is_overdue
              FROM children c
              JOIN guardians g ON g.id = c.guardian_id AND g.deleted_at IS NULL
              LEFT JOIN (
                    SELECT ma.*,
                           ROW_NUMBER() OVER (PARTITION BY ma.child_id ORDER BY ma.measured_on DESC) AS rn
                      FROM vw_measurement_assessments ma
                   ) l ON l.child_id = c.id AND l.rn = 1
             WHERE c.deleted_at IS NULL
            SQL);

        // Per active barangay: children, count per status (conditional aggregation),
        // priority children, overdue follow-ups and the share needing assistance.
        DB::unprepared(<<<'SQL'
            CREATE VIEW vw_barangay_status_summary AS
            SELECT b.id   AS barangay_id,
                   b.name AS barangay,
                   COUNT(s.child_id)                       AS children,
                   COALESCE(SUM(s.status_code = 'SW'), 0)  AS sw,
                   COALESCE(SUM(s.status_code = 'W'), 0)   AS w,
                   COALESCE(SUM(s.status_code = 'N'), 0)   AS n,
                   COALESCE(SUM(s.status_code = 'OW'), 0)  AS ow,
                   COALESCE(SUM(s.status_code = 'OB'), 0)  AS ob,
                   COALESCE(SUM(s.needs_assistance), 0)    AS priority_children,
                   COALESCE(SUM(s.is_overdue), 0)          AS overdue_followups,
                   ROUND(100 * SUM(s.needs_assistance) / NULLIF(COUNT(s.child_id), 0), 1) AS pct_needs_assistance
              FROM barangays b
              LEFT JOIN vw_child_latest_status s ON s.barangay_id = b.id
             WHERE b.deleted_at IS NULL
             GROUP BY b.id, b.name
            SQL);
    }

    public function down(): void
    {
        DB::unprepared('DROP VIEW IF EXISTS vw_barangay_status_summary');
        DB::unprepared('DROP VIEW IF EXISTS vw_child_latest_status');
        DB::unprepared('DROP VIEW IF EXISTS vw_measurement_assessments');
    }
};
