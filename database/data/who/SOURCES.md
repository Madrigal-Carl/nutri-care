# WHO BMI-for-age cut-offs: sources

Downloaded on **2026-11-28** from the official WHO websites. The original spreadsheets are kept unchanged in `raw/`. The four CSVs are a direct extraction of those spreadsheets: same numbers, with only the columns NutriCare uses. `BmiForAgeStandardSeeder` reads the CSVs, and "Reset to WHO default" re-reads them.

| CSV | Months | Source table | URL |
|---|---|---|---|
| `bfa_boys_0_60.csv` | 0–23 | WHO Child Growth Standards 2006, BMI-for-age boys, birth to 2 years, z-scores | https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/body-mass-index-for-age/bmi_boys_0-to-2-years_zcores.xlsx |
| | 24–60 | WHO Child Growth Standards 2006, BMI-for-age boys, 2 to 5 years, z-scores (height-based, so month 24 comes from here) | https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/body-mass-index-for-age/bmi_boys_2-to-5-years_zscores.xlsx |
| `bfa_girls_0_60.csv` | 0–23 | Same, girls, birth to 2 years | https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/body-mass-index-for-age/bmi_girls_0-to-2-years_zscores.xlsx |
| | 24–60 | Same, girls, 2 to 5 years | https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/body-mass-index-for-age/bmi_girls_2-to-5-years_zscores.xlsx |
| `bfa_boys_61_144.csv` | 61–144 | WHO Growth Reference 2007, BMI-for-age boys, 5–19 years, z-scores (monthly expanded table) | https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/bmi-for-age-(5-19-years)/bmi-boys-z-who-2007-exp.xlsx |
| `bfa_girls_61_144.csv` | 61–144 | Same, girls | https://cdn.who.int/media/docs/default-source/child-growth/growth-reference-5-19-years/bmi-for-age-(5-19-years)/bmi-girls-z-who-2007-exp.xlsx |

Landing pages: https://www.who.int/toolkits/child-growth-standards/standards/body-mass-index-for-age-bmi-for-age and https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/bmi-for-age

## Column mapping into `bmi_for_age_standards`

| Column | 0–60 months (2006 standards) | 61–144 months (2007 reference) |
|---|---|---|
| `severe_low` (severely wasted below) | SD3neg | SD3neg |
| `low` (wasted below) | SD2neg | SD2neg |
| `high` (normal up to) | SD2 | SD1 |
| `very_high` (overweight up to) | SD3 | SD2 |

The 2007 tables give three decimals. `DECIMAL(5,2)` stores them rounded to two (for example 12.748 → 12.75), which is the precision BMI is stored at.

Result: 290 rows (2 sexes × 145 months).
