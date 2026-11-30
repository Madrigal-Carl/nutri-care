# 01 · Project brief

(Written so it can be reused in Documentation §2, Project Proposal & Problem Definition.)

## Background

Barangay health centres in the Philippines monitor the growth of young children through regular weigh-ins. Barangay Nutrition Scholars and health workers record weight and height on paper masterlists or spreadsheets. They look up each child's nutritional status by hand in WHO growth tables, and try to keep track of which children need closer monitoring. Severely wasted and wasted children are the priority for programs such as DepEd's School-Based Feeding Program (DepEd Order No. 39, s. 2017, which also defines the five status labels NutriCare uses), so missing or misclassifying them has real consequences.

This manual process causes four problems:

- Records are scattered and duplicated.
- Classification errors decide which children get help.
- Follow-up check-ups are missed.
- Monthly reports take hours to compile.

## Problem statement

The health centre has no single, reliable record of each child's growth. Nutritional status is classified by hand, and there is no systematic way to identify children who need nutritional assistance and make sure they're followed up.

## Objectives

NutriCare aims to:

1. **Store** child, guardian and measurement records in one normalized (3NF) MySQL database, with referential integrity.
2. **Automate** the computation of age in months, BMI and BMI-for-age nutritional status, using official WHO cut-offs held in the database.
3. **Identify** children who need assistance (severely wasted or wasted) and keep them on **priority follow-up**, with 30-day check-ups, until they recover.
4. **Schedule** follow-up check-ups automatically from each child's status, and flag overdue ones.
5. **Report** status distribution, trends, status changes and recoveries through dashboards, charts and CSV exports.
6. **Control access** with two roles: administrators maintain the system, health workers record and monitor children in their own barangay.

## Scope

- Children aged **0–12 years (0–144 months)** in the barangays of Marinduque (six municipalities, 218 barangays).
- Two roles: **Administrator** and **Health worker**.
- Child and guardian registration; measurements; automatic classification; priority and routine follow-ups; reports and CSV export; user, municipality, barangay and status-setting maintenance; guardian addresses picked from Marinduque municipality and barangay lists.
- BMI-for-age as the classification indicator.

## Limitations (excluded)

- No parent or guardian portal, and no SMS or email notifications to guardians.
- Not a medical diagnosis tool: classification is a screening aid.
- No height-for-age (stunting) or weight-for-age indicators. Only BMI-for-age.
- No offline or mobile app, and no integration with national systems (e.g. eOPT/OPT Plus).
- No feeding program management (enrollment, sessions, attendance) and no intervention tracking. NutriCare flags priority children; the interventions themselves are recorded elsewhere.

## Proposed solution

A web application built with Laravel, React and MySQL. Health workers register children, enter measurements and see the classification instantly. The classification is computed by a MySQL stored function that reads WHO cut-offs from a reference table. Children who need assistance are flagged as priority cases and scheduled for check-ups every 30 days, while everyone else gets routine check-ups; overdue children appear on the dashboard. Administrators manage accounts, barangays and status settings, and view city-wide reports. Integrity is enforced in the database through constraints and triggers, and again in the application through validation.
