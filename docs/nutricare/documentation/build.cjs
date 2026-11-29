/**
 * Builds Group#_AdvancedDatabaseSystem_Documentation.docx from the project's own sources
 * (docs/nutricare/*.md, database/sql/*.sql, migrations, screenshots, erd.png). See DESIGN.md.
 *
 * Run (docx is not a project dependency):
 *   npm i --prefix <dir> docx@9.16.2
 *   NODE_PATH=<dir>/node_modules node docs/nutricare/documentation/build.cjs
 * Then finish.ps1 refreshes the table of contents in Word and exports the PDF.
 */
const fs = require('fs');
const path = require('path');
const {
    AlignmentType, BorderStyle, Document, Footer, HeadingLevel, ImageRun, LevelFormat,
    Packer, PageNumber, Paragraph, Table, TableCell, TableOfContents,
    TableLayoutType, TableRow, TextRun, VerticalAlign, WidthType,
} = require('docx');

const ROOT = path.resolve(__dirname, '../../..');
const HERE = __dirname;
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const OUT = process.env.OUT || path.join(HERE, 'Group#_AdvancedDatabaseSystem_Documentation.docx');

const FONT = 'Times New Roman';
const BODY = 24; // 12 pt, like the FINALS_ADB sample
const TITLE = 24; // 12 pt
const PAGE_W = 9360; // 6.5 in of text width (Letter, 1 in margins)
const BODY_LINE = 360; // 1.5 line spacing for running text
const TIGHT_LINE = 240; // single spacing inside tables, code and captions
const SAMPLE_ROWS = 5;
const TIMESTAMPS = ['created_at', 'updated_at', 'deleted_at'];

// ---------------------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------------------

/** "**bold** and `code`" → TextRuns (code shows without backticks, same font). */
function runs(text, base = {}) {
    return String(text)
        .split(/(\*\*[^*]+\*\*|`[^`]+`)/)
        .filter(Boolean)
        .map((part) =>
            part.startsWith('**')
                ? new TextRun({ ...base, text: part.slice(2, -2), bold: true })
                : new TextRun({ ...base, text: part.startsWith('`') ? part.slice(1, -1) : part }),
        );
}

const plain = (text) => String(text).replace(/\*\*|`/g, '');

function p(text, opts = {}) {
    return new Paragraph({
        children: Array.isArray(text) ? text : runs(text, opts.run),
        alignment: opts.align ?? AlignmentType.JUSTIFIED,
        spacing: { after: opts.after ?? 200, before: opts.before ?? 0, line: opts.line ?? BODY_LINE },
        keepNext: opts.keepNext,
        pageBreakBefore: opts.newPage,
    });
}

const center = (text, opts = {}) => p(text, { ...opts, align: AlignmentType.CENTER });
const label = (name, text) => p([new TextRun({ text: `${name} `, bold: true }), ...runs(text)], { after: 80 });

/** Level 1 always starts a page; newPage starts one for a level 2 or 3 heading too. */
function h(text, level, newPage = false) {
    const heading = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][level - 1];
    return new Paragraph({ heading, children: [new TextRun(text)], pageBreakBefore: level === 1 || newPage });
}

function list(items, reference, instance) {
    return items.map((item) =>
        new Paragraph({
            children: runs(item),
            numbering: { reference, level: 0, instance },
            spacing: { after: 100, line: BODY_LINE },
            alignment: AlignmentType.JUSTIFIED,
        }),
    );
}

let listInstance = 0;
const bullets = (items) => list(items, 'bullets');
const numbered = (items) => list(items, 'numbers', ++listInstance);

/** Italic, indented code, one paragraph per line, indentation kept. */
function code(text) {
    const lines = dedent(text).replace(/`/g, '').split('\n');
    return lines.map((line, i) =>
        new Paragraph({
            children: [new TextRun({ text: line.replace(/\t/g, '    ') || ' ', italics: true })],
            spacing: { before: i === 0 ? 120 : 0, after: i === lines.length - 1 ? 280 : 0, line: TIGHT_LINE },
            indent: { left: 360 },
            keepLines: true,
            alignment: AlignmentType.LEFT,
        }),
    );
}

function dedent(text) {
    const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
    const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return lines.map((l) => l.slice(indent)).join('\n');
}

// ---------------------------------------------------------------------------------------
// Captions, tables, figures
// ---------------------------------------------------------------------------------------

let tableNo = 0;
let figureNo = 0;

function tableCaption(text) {
    tableNo++;
    return p([new TextRun({ text: `Table ${tableNo}. `, bold: true }), ...runs(text)], {
        align: AlignmentType.LEFT,
        keepNext: true,
        before: 200,
        after: 80,
        line: TIGHT_LINE,
    });
}

function cell(text, width, header) {
    return new TableCell({
        width: { size: width, type: WidthType.DXA },
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        verticalAlign: VerticalAlign.TOP,
        children: String(text)
            .split('<br>')
            .map((line) => new Paragraph({
                // Zero-width spaces let long identifiers wrap at "_" and "." instead of mid-word.
                children: runs(line.trim().replace(/([_.])(?=\w)/g, '$1​') || ' ', header ? { bold: true } : {}),
                alignment: AlignmentType.LEFT,
                spacing: { line: TIGHT_LINE },
            })),
    });
}

/** A table that fills the text width; weights set the relative column widths. */
function table(headers, rows, weights, caption) {
    weights ??= headers.map(() => 1);
    const total = weights.reduce((a, b) => a + b, 0);
    const widths = weights.map((w) => Math.floor((PAGE_W * w) / total));
    widths[widths.length - 1] += PAGE_W - widths.reduce((a, b) => a + b, 0);
    const border = { style: BorderStyle.SINGLE, size: 4, color: '808080' };

    return [
        ...(caption ? [tableCaption(caption)] : []),
        new Table({
            width: { size: PAGE_W, type: WidthType.DXA },
            columnWidths: widths,
            layout: TableLayoutType.FIXED,
            borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
            rows: [
                new TableRow({ tableHeader: true, children: headers.map((t, i) => cell(t, widths[i], true)) }),
                ...rows.map((r) => new TableRow({ children: r.map((t, i) => cell(t ?? '', widths[i], false)) })),
            ],
        }),
        p('', { after: 200 }),
    ];
}

/** Wide sample tables are shown one record per column: attribute | row 1 | row 2 … */
function sampleTable(md, caption, rowLabel) {
    const { headers, rows } = md;
    if (headers.length <= 8) {
        return table(headers, rows, undefined, caption);
    }
    const cols = ['Attribute', ...rows.map(rowLabel)];
    const body = headers.map((hd, c) => [`**${plain(hd)}**`, ...rows.map((r) => r[c])]);
    return table(cols, body, [1.6, ...rows.map(() => 2)], caption);
}

function pngSize(file) {
    const b = fs.readFileSync(file);
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/** Image scaled to fit with "Figure n." below it; a placeholder box if the file is missing. */
function figure(file, caption, maxWidth = 624, maxHeight = 800) {
    figureNo++;
    const capPara = p([new TextRun({ text: `Figure ${figureNo}. `, bold: true }), ...runs(caption)], {
        align: AlignmentType.CENTER,
        after: 360,
        line: TIGHT_LINE,
    });
    if (!fs.existsSync(file)) {
        return [
            new Paragraph({
                children: [new TextRun({ text: `[Insert ${path.basename(file)} here: ${caption}]`, italics: true })],
                alignment: AlignmentType.CENTER,
                spacing: { before: 2400, after: 2400 },
                keepNext: true,
            }),
            capPara,
        ];
    }
    const { w, h: ht } = pngSize(file);
    let width = maxWidth;
    let height = Math.round((ht * width) / w);
    if (height > maxHeight) {
        height = maxHeight;
        width = Math.round((w * height) / ht);
    }
    return [
        new Paragraph({
            children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width, height } })],
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { before: 240, after: 120 },
        }),
        capPara,
    ];
}

/** A diagram alone on its page: heading, an optional intro line, the figure. The caller starts the next page. */
function diagramPage(title, intro, file, caption, maxHeight = 720) {
    return [h(title, 2, true), ...(intro ? [p(intro)] : []), ...figure(file, caption, 624, maxHeight)];
}

// ---------------------------------------------------------------------------------------
// Source parsers
// ---------------------------------------------------------------------------------------

/** Every pipe table in a markdown string, in order. */
function mdTables(md) {
    const tables = [];
    let block = [];
    const flush = () => {
        if (block.length >= 2) {
            const split = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
            tables.push({ headers: split(block[0]), rows: block.slice(2).map(split) });
        }
        block = [];
    };
    for (const line of md.split('\n')) {
        line.trim().startsWith('|') ? block.push(line) : flush();
    }
    flush();
    return tables;
}

/** Data dictionary: { name → { table, constraints[] } } for the eight NutriCare tables. */
function dataDictionary() {
    const md = read('docs/nutricare/data-dictionary.md');
    const out = {};
    for (const part of md.split('## Views')[0].split(/^### /m).slice(1)) {
        const name = part.match(/^`([^`]+)`/)[1];
        const [tbl] = mdTables(part);
        const constraints = (part.split('**Constraints and triggers**')[1] || '')
            .split('\n')
            .filter((l) => l.startsWith('- '))
            .map((l) => l.slice(2));
        out[name] = { table: tbl, constraints };
    }
    return out;
}

function schemaSql() {
    const dump = read('database/sql/nutricare_schema.sql');
    const createTable = (t) =>
        dump
            .match(new RegExp('CREATE TABLE `' + t + '` \\([\\s\\S]*?\\n\\) ENGINE=[^;]*;'))[0]
            .replace(/`/g, '')
            .replace(/ COMMENT '(?:[^'\\]|\\.|'')*'/g, '') // the data dictionary already has every comment
            .replace(/ COLLATE utf8mb4_unicode_ci/g, '')
            .replace(/ DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci/, '');
    const triggers = [...dump.matchAll(/\/\*!50003 CREATE\*\/ \/\*!50017\*\/ \/\*!50003 (TRIGGER[\s\S]*?END) \*\/;;/g)].map(
        (m) => ('CREATE ' + m[1]).replace(/`/g, ''),
    );
    const fn = dump.match(/CREATE FUNCTION[\s\S]*?END ;;/)[0].replace(/ ;;$/, '').replace(/`/g, '');
    const views = [...read('database/migrations/2026_11_28_000010_create_views.php').matchAll(/<<<'SQL'\n([\s\S]*?)\n\s*SQL\);/g)].map((m) =>
        dedent(m[1]),
    );
    return { createTable, triggers, fn, views };
}

/** The ten annotated queries: { title, technique, use, sql, output } plus the transaction. */
function advancedQueries() {
    const src = read('database/sql/advanced_queries.sql');
    const re = /-- -{20,}\n((?:--.*\n)+?)-- -{20,}\n([\s\S]*?)-- Sample output:\n((?:-- [|(].*\n?)+)/g;
    const queries = [...src.matchAll(re)].map((m) => {
        const header = m[1].split('\n').map((l) => l.replace(/^--\s?/, '').trim()).filter(Boolean).join(' ');
        const [, title, technique, use] = header.match(/^(.*?)\s+Technique:\s*(.*?)\s+Use:\s*(.*)$/);
        return { title, technique, use, sql: m[2].trim(), output: outputTable(m[3]) };
    });
    const tx = src.slice(src.indexOf('-- Success path'));
    const [txSql, txOut] = tx.split('-- Sample output:\n');
    return { queries, txSql: txSql.trim(), txOut: outputTable(txOut) };
}

/** A "-- | … |" sample-output block, cut to SAMPLE_ROWS rows. */
function outputTable(text) {
    const lines = text.split('\n').filter((l) => l.startsWith('-- '));
    const { headers, rows } = mdTables(lines.filter((l) => l.startsWith('-- |')).map((l) => l.slice(3)).join('\n'))[0];
    const total = Number((lines.find((l) => l.startsWith('-- (')) || '').match(/\((\d+) rows/)?.[1] ?? rows.length);
    return { headers, rows: rows.slice(0, SAMPLE_ROWS), note: total > SAMPLE_ROWS ? `(${total} rows; first ${SAMPLE_ROWS} shown)` : null };
}

/** Screenshot file names by their two-digit number, from CAPTIONS.md. */
function screenshotFiles() {
    const [tbl] = mdTables(read('docs/nutricare/screenshots/CAPTIONS.md'));
    return Object.fromEntries(tbl.rows.map(([file]) => [file.slice(0, 2), file]));
}

function snippet(file, re) {
    return dedent(read(file).match(re)[0]);
}

// ---------------------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------------------

const DD = dataDictionary();
const SQL = schemaSql();
const AQ = advancedQueries();
const SHOT_FILES = screenshotFiles();
const NORM = mdTables(read('docs/nutricare/normalization.md'));
const INTEGRITY = read('docs/nutricare/integrity-tests.md');
const TABLES = ['municipalities', 'barangays', 'users', 'guardians', 'children', 'measurements', 'nutritional_statuses', 'bmi_for_age_standards'];
const SHOTS = path.join(ROOT, 'docs/nutricare/screenshots');

/** Data dictionary rows without the created_at / updated_at / deleted_at columns. */
const columns = (t) => DD[t].table.rows.filter((r) => !TIMESTAMPS.includes(plain(r[0])));

const MEMBERS = ['ONTE, Alyza Jade M.', 'LEAL, Ma. Kimberly Jennel', 'MICIANO, Reymond'];

const SHOT_CAPTIONS = {
    '04': 'Demo: a deactivated account is refused at login',
    '05': 'Demo: the invited health worker sets a password from the invite link',
    '08': 'Demo: the children list filtered to wasted children',
    '34': 'Demo: the administrator\'s reports, ready for CSV export',
    '01': 'The landing page',
    '02': 'The login page',
    '06': 'The health worker\'s dashboard',
    '07': 'The list of children, with search and filters',
    '09': 'Registering a child together with a new guardian',
    '10': 'Validation errors when registering a child',
    '11': 'Recording a measurement; the status is shown before saving',
    '12': 'A weight outside 1 to 150 kg is refused',
    '13': 'A child\'s profile with the growth chart and measurement history',
    '17': 'The list of guardians',
    '20': 'The follow-ups page, showing overdue check-ups',
    '21': 'The reports page of a health worker',
    '23': 'The administrator\'s dashboard',
    '24': 'Health worker accounts',
    '25': 'Adding a health worker account',
    '27': 'The list of barangays',
    '28': 'A barangay that is still in use cannot be archived',
    '29': 'A duplicate barangay name is refused',
    '32': 'The WHO reference values',
};

function shot(no) {
    // 6 in wide so two screenshots fit on a page.
    return figure(path.join(SHOTS, SHOT_FILES[no]), SHOT_CAPTIONS[no], 576, 400);
}

function titlePage() {
    const blank = (n) => Array.from({ length: n }, () => p('', { after: 0 }));
    const bold = (t) => center([new TextRun({ text: t, bold: true })], { after: 60 });
    return [
        ...blank(3),
        bold('Final Examination'),
        ...blank(2),
        bold('Project Title: Nutri Care'),
        center('A Child Nutrition Monitoring and BMI-for-Age Classification System for the Barangays of Marinduque', { after: 60 }),
        ...blank(2),
        center('A Partial Requirement in', { after: 40 }),
        center('ITP 203 – Advanced Database Systems', { after: 40 }),
        center('[Date of Submission]', { after: 40 }),
        ...blank(2),
        bold('Group #'),
        ...MEMBERS.map((name) => bold(name)),
        ...blank(2),
        bold('[Instructor Name]'),
        center('Course Instructor', { after: 0 }),
    ];
}

function tocPage() {
    return [
        center([new TextRun({ text: 'TABLE OF CONTENTS', bold: true })], { after: 240 }),
        new TableOfContents('Table of Contents', { hyperlink: true, headingStyleRange: '1-2' }),
    ];
}

function proposal() {
    return [
        h('2. PROJECT PROPOSAL & PROBLEM DEFINITION', 1),
        h('2.1 Background', 2),
        p('In the barangays of Marinduque, the growth of young children is monitored through Operation Timbang. Barangay health workers weigh and measure each child, write the results on a paper masterlist, and then look up the child\'s nutritional status in the WHO growth tables by hand. These results matter, because children who are wasted or severely wasted are given priority in programs such as the School-Based Feeding Program (DepEd Order No. 39, s. 2017).'),
        p('**Problem statement.** The health centre has no single, reliable record of each child\'s growth. Nutritional status is classified by hand, and there is no systematic way to know which children need help or are due for their next check-up. In practice this causes several problems:', { keepNext: true }),
        ...bullets([
            'The guardian\'s name and address are written again for every child and on every sheet, so the records easily contradict each other.',
            'Computing BMI and finding the right row in the WHO table takes time, and a single mistake can decide whether a child receives help.',
            'Nothing reminds the health worker which children are due or overdue for a check-up.',
            'Monthly summaries for each barangay have to be counted by hand.',
        ]),
        h('2.2 Objectives', 2),
        p('Our general objective is to develop Nutri Care, a web-based system that keeps every child\'s growth record in one database, classifies nutritional status automatically, and makes sure that children who need assistance are followed up. Specifically, the project aims to:', { keepNext: true }),
        ...table(
            ['#', 'Specific objective', 'How we measure it'],
            [
                ['1', 'Store all child, guardian and measurement records in one normalized MySQL database.', 'Eight tables in 3NF, linked by nine foreign keys, with no orphan rows.'],
                ['2', 'Compute each child\'s age, BMI and BMI-for-age status automatically.', 'Every status comes from one stored function that uses the 290 official WHO rows.'],
                ['3', 'Identify the children who need assistance.', 'Severely wasted and wasted children are flagged as soon as they are measured and are re-measured every 30 days.'],
                ['4', 'Schedule follow-up check-ups.', 'The next check-up date is calculated from the last measurement, and overdue children are listed on the dashboard.'],
                ['5', 'Produce reports on nutritional status and trends.', 'Ten advanced SQL queries feed the dashboards and charts, and reports can be exported to CSV.'],
                ['6', 'Control who can see and change the data.', 'Two roles with ten permissions; health workers only see their own barangay.'],
            ],
            [0.4, 4, 4.5],
            'Specific objectives',
        ),
        h('2.3 Scope & Limitations', 2),
        p('Nutri Care is meant for children aged 0 to 12 years (0 to 144 months) in the 218 barangays of the six municipalities of Marinduque. It has two kinds of users. Administrators manage the accounts and reference data and see reports for the whole province, while health workers register and measure the children of their own barangay. The system covers child and guardian registration, measurements, automatic classification, follow-up scheduling, dashboards, reports and CSV export. Records are archived instead of deleted, so they can always be restored.'),
        p('To keep the project focused, some things were left out. Guardians do not have accounts and do not receive SMS or email reminders. The classification is a screening aid and does not replace a medical diagnosis. Only BMI-for-age is computed, so stunting (height-for-age) and underweight (weight-for-age) are not covered. There is also no offline or mobile app, no connection to eOPT/OPT Plus, and no module for managing feeding programs.'),
        h('2.4 Proposed Solution', 2),
        p('We propose Nutri Care, a web application built with Laravel, React and MySQL. A health worker types in a child\'s weight and height, and the system immediately shows the BMI and nutritional status, even before the record is saved.'),
        p('The classification happens in only one place: a MySQL stored function, fn_classify_bmi(), which reads the WHO cut-off values from a table. Because the status is computed every time instead of being saved, it always agrees with the current cut-offs. Database views work out each child\'s latest status, the date of the next check-up and whether it is overdue, so the dashboards and reports are always up to date. Every rule is checked twice: by the database through keys, constraints and triggers, and by the application through form validation.'),
    ];
}

const RULES = [
    ['Each municipality has a unique name. A municipality cannot be archived while it still has active barangays.', 'DB: UNIQUE, trigger'],
    ['Each barangay belongs to one municipality, and its name is unique within that municipality. A barangay cannot be archived while it is still in use.', 'DB: FK, UNIQUE, trigger'],
    ['Each user has one role. A health worker is assigned to one barangay, while an administrator has none.', 'App; DB: nullable FK'],
    ['A new health worker account stays pending until the invite link (valid for 72 hours, usable once) is opened.', 'App'],
    ['Users are deactivated instead of deleted. Pending and deactivated users cannot log in.', 'App; DB: FK RESTRICT'],
    ['Each guardian is managed by one barangay, lives in one barangay, and has one or more children.', 'DB: FK'],
    ['Each child has one guardian, a unique child code and a sex of male or female, and must be 0 to 144 months old when registered.', 'DB: UNIQUE, ENUM, trigger'],
    ['A child\'s barangay is taken from the guardian, so it is not stored again on the child.', 'DB: design (3NF)'],
    ['A child can be measured at most once a day. Weight must be 1 to 150 kg and height 40 to 200 cm.', 'DB: UNIQUE, CHECK'],
    ['A measurement date cannot be in the future or before the child\'s birth, and the child must be 0 to 144 months old on that date.', 'DB: trigger'],
    ['BMI is computed as weight divided by height in metres squared. It is a generated column and is never typed in.', 'DB: generated column'],
    ['A measurement\'s status is computed by fn_classify_bmi(sex, age_months, bmi) and is never stored.', 'DB: function, views'],
    ['Severely wasted and wasted children need assistance. They are re-measured every 30 days, and the flag clears by itself once they recover.', 'DB: view'],
    ['An administrator may correct a WHO cut-off by giving a reason. The values must stay in increasing order and can be reset to the original.', 'DB: CHECK; App'],
    ['The next check-up is the last measurement date plus the status\'s interval (7 to 365 days). It is overdue once that date has passed.', 'DB: view, CHECK'],
    ['Health workers can only see and change the records of their own barangay.', 'App: policies'],
    ['Records are archived and can be restored. They are never permanently deleted.', 'App; DB: FK RESTRICT'],
];

function design() {
    const rel = [
        ['municipalities', 'barangays', '1 to 1..N', 'barangays.municipality_id', 'RESTRICT'],
        ['barangays', 'guardians (managed by)', '1 to 0..N', 'guardians.barangay_id', 'RESTRICT'],
        ['barangays', 'guardians (lives in)', '1 to 0..N', 'guardians.residence_barangay_id', 'RESTRICT'],
        ['barangays', 'users', '0..1 to 0..N', 'users.barangay_id', 'RESTRICT'],
        ['guardians', 'children', '1 to 1..N', 'children.guardian_id', 'RESTRICT'],
        ['users', 'children (registered by)', '1 to 0..N', 'children.registered_by', 'RESTRICT'],
        ['children', 'measurements', '1 to 0..N', 'measurements.child_id', 'CASCADE'],
        ['users', 'measurements (recorded by)', '1 to 0..N', 'measurements.recorded_by', 'RESTRICT'],
        ['users', 'bmi_for_age_standards (updated by)', '0..1 to 0..N', 'bmi_for_age_standards.updated_by', 'RESTRICT'],
    ];
    return [
        h('3. DATABASE DESIGN: BUSINESS RULES & ERD', 1),
        h('3.1 Business Rules', 2),
        p('The business rules below describe the data the system keeps and how the records relate to one another. The last column shows where each rule is enforced: DB means the database itself, and App means the Laravel application.', { keepNext: true }),
        ...table(['#', 'Business rule', 'Enforced by'], RULES.map(([r, e], i) => [String(i + 1), r, e]), [0.4, 6.2, 1.8], 'Business rules'),
        h('3.2 Design Assumptions', 2),
        p('We made the following assumptions while designing the database:', { keepNext: true }),
        ...bullets([
            'The system covers only one province, Marinduque, so the province itself is not stored.',
            'A child\'s age is counted in completed months, from the birth date to the date of the measurement.',
            'The cut-offs come from the WHO Child Growth Standards 2006 for 0 to 60 months, and from the WHO Growth Reference 2007 for 61 to 144 months.',
            'The status labels follow DepEd Order No. 39, s. 2017: Severely Wasted, Wasted, Normal, Overweight and Obese.',
            'The tables that Laravel needs to run (sessions, cache, jobs and permissions) are not part of the data model.',
        ]),
        h('3.3 Entity & Attribute Summary', 2),
        p('The database has eight tables. Table 3 summarizes what each one stores and its most important attributes.', { keepNext: true }),
        ...table(
            ['Entity', 'Description', 'Key attributes'],
            [
                ['**municipalities**', 'The municipalities of Marinduque.', 'id (PK), name (unique)'],
                ['**barangays**', 'The barangays, each in one municipality.', 'id (PK), municipality_id (FK), name'],
                ['**users**', 'Administrators and health workers.', 'id (PK), email (unique), barangay_id (FK), is_active'],
                ['**guardians**', 'The parent or caregiver of a child.', 'id (PK), names, contact_number, residence_barangay_id (FK), barangay_id (FK)'],
                ['**children**', 'The child being monitored.', 'id (PK), child_code (unique), guardian_id (FK), sex, birth_date, registered_by (FK)'],
                ['**measurements**', 'One weigh-in of a child.', 'id (PK), child_id (FK), recorded_by (FK), measured_on, weight_kg, height_cm, bmi (generated)'],
                ['**nutritional_statuses**', 'The five statuses and how each is followed up.', 'id (PK), code (unique), label, needs_assistance, checkup_interval_days'],
                ['**bmi_for_age_standards**', 'The WHO cut-offs for each sex and age in months.', 'id (PK), sex + age_months (unique), severe_low, low, high, very_high, updated_by (FK)'],
            ],
            [2.1, 2.8, 4.5],
            'Entities',
        ),
        p('Note that nutritional_statuses is not linked to measurements by a foreign key. A measurement\'s status is looked up only when it is needed, by calling fn_classify_bmi(), since the status is computed and never stored.'),
        ...diagramPage(
            '3.4 Entity Relationship Diagram',
            null,
            path.join(HERE, 'erd.png'),
            'Logical Entity Relationship Diagram of Nutri Care (Chen notation)',
            760,
        ),
        p('', { newPage: true, after: 0 }),
        ...figure(path.join(HERE, 'erd-crowsfoot.png'), 'Logical Entity Relationship Diagram of Nutri Care (Crow\'s Foot notation)', 624, 800),
        p('Figures 1 and 2 show the same logical design of Nutri Care in two notations. In Figure 1 (Chen), entities are drawn as rectangles, attributes as ovals and relationships as diamonds, with the cardinality (1 or N) written beside each entity, and primary keys are underlined. Figure 2 (Crow\'s Foot) lists each entity\'s attributes in a box, marks the primary key (PK) and foreign keys (FK), and shows both cardinality and optionality at the ends of each line: a crow\'s foot means many, a bar means one, and a circle means the relationship is optional. In both, bmi is a derived attribute and the dashed "classified as" relationship is computed by fn_classify_bmi() rather than stored. Data types and timestamp columns are left out because they belong to the physical design (Section 5.1).', { newPage: true }),
        p('The relationships are listed in Table 4. Cardinality is read from the parent to the child. For example, "1 to 1..N" between guardians and children means that a guardian has at least one child, and every child has exactly one guardian.', { keepNext: true }),
        ...table(['Parent', 'Child', 'Cardinality', 'Foreign key', 'On delete'], rel, [1.7, 2.2, 1.55, 2.55, 1.4], 'Relationships'),
    ];
}

function normalization() {
    const [unf, nf1, child2, meas2, trans] = NORM;
    const relation = (t) =>
        `**${t}** (` +
        columns(t)
            .map((r) => {
                const c = plain(r[0]);
                return r[4] === 'PRI' ? `**${c}**` : r[5].startsWith('FK') ? `${c} (FK)` : c;
            })
            .join(', ') +
        ')';
    return [
        h('4. LOGICAL DESIGN: NORMALIZATION', 1),
        p('To normalize the database, we started from the masterlist that health workers already use and took it step by step to Third Normal Form. The sample rows come from our demo data: Rosa Reyes of Barangay Murallon, Boac, and her two children, Ana and Elijah.'),
        h('Unnormalized Form (UNF)', 3),
        p('On paper, each child takes one row, and every weigh-in adds more columns for the date, weight, height and status. Because the sheet is too wide for the page, Table 5 shows each child as a column instead.', { keepNext: true }),
        ...sampleTable(unf, 'The Operation Timbang masterlist (UNF)', (r) => plain(r[0])),
        p('The masterlist has the usual problems of unnormalized data. The weigh-ins are repeating groups, and the full name and the list of workers are not atomic. Rosa\'s details are repeated for each of her children, and the status is typed by hand, so nothing guarantees that it is correct.'),
        h('4.1 First Normal Form (1NF)', 2),
        p('To reach 1NF, we split the repeating weigh-ins into one row per child per weigh-in and made every value atomic. Each row is now identified by the child code and the date of the weigh-in, (child_code, measured_on).', { keepNext: true }),
        ...sampleTable(nf1, 'One row per child per weigh-in (1NF)', (r) => `${r[0]}<br>${r[1]}`),
        p('In this table we found the following functional dependencies:', { keepNext: true }),
        ...bullets([
            '(child_code, measured_on) → weight_kg, height_cm, recorded_by',
            'child_code → the child\'s and the guardian\'s details',
            'guardian → contact number and address, and barangay → municipality',
            '(weight_kg, height_cm) → bmi, (birth_date, measured_on) → age_months, and (sex, age_months, bmi) → status',
        ]),
        h('4.2 Second Normal Form (2NF)', 2),
        p('In 1NF, the child\'s and guardian\'s details depend only on child_code, which is just part of the key. We moved them into a separate CHILD table, while the data of each weigh-in stays in MEASUREMENT.', { keepNext: true }),
        ...sampleTable(child2, 'CHILD (key: child_code)', (r) => r[0]),
        ...table(meas2.headers, meas2.rows, [1.6, 1.4, 1, 1, 0.8, 0.9, 0.9, 1, 1.6], 'MEASUREMENT (key: child_code, measured_on)'),
        h('4.3 Third Normal Form (3NF)', 2),
        p('Some dependencies were still transitive. The guardian\'s details depend on the guardian rather than the child, and the municipality depends on the barangay. Computed values such as BMI, age and status were also still stored. Table 9 shows how each of these was removed.', { keepNext: true }),
        ...table(trans.headers, trans.rows, [1, 1.3], 'Transitive dependencies and how they were resolved'),
        p('After normalization, the database has the tables below, with primary keys in bold. We used surrogate id keys and kept the natural keys, such as child_code, as UNIQUE constraints.', { keepNext: true }),
        ...bullets(TABLES.map(relation)),
        p('As an example, Ana\'s first weigh-in gives a BMI of 12.50 at 75 months. This is below the low cut-off for her age (12.70) but not below the severe low cut-off (11.72), so she is classified as Wasted. Three months later her BMI is 12.89 and she is Normal. Neither status is saved: the view vw_measurement_assessments works it out from the stored weight, height, birth date and sex.', { before: 120 }),
    ];
}

function physical() {
    const out = [
        h('5. PHYSICAL DESIGN: DATABASE IMPLEMENTATION', 1),
        p('This section describes how the design was implemented in MySQL. The database, nutri_care, runs on MySQL 8.4 with the InnoDB engine and the utf8mb4 character set. Every table, constraint, trigger, function and view is created by Laravel migrations, so the whole database can be rebuilt with a single command (php artisan migrate --seed).'),
        ...diagramPage(
            '5.1 Physical Schema',
            'Figure 3 shows the tables as they are implemented, with their exact data types and keys.',
            path.join(HERE, 'physical-schema.png'),
            'Physical schema of the nutri_care database',
        ),
        p('Tables are named in plural snake_case, every primary key is called id, and foreign keys are named after the parent table, for example guardian_id. Constraints and other database objects use prefixes: fk_ for foreign keys, uq_ for unique keys, chk_ for checks, trg_ for triggers, vw_ for views and fn_ for functions.', { newPage: true, keepNext: true }),
        ...table(
            ['Table', 'Columns', 'Foreign keys'],
            TABLES.map((t) => {
                const rows = DD[t].table.rows;
                const fks = rows.filter((r) => r[5].startsWith('FK')).map((r) => `${plain(r[0])} → ${r[5].replace('FK → ', '')}`);
                return [`**${t}**`, String(rows.length), fks.join('<br>') || 'None'];
            }),
            [2.6, 1.25, 4.75],
            'Tables and their foreign keys',
        ),
        h('5.2 Data Dictionary', 2, true),
        p('The data dictionary was generated from MySQL\'s information_schema with a small Artisan command that we wrote (php artisan nutricare:data-dictionary), so it always matches the actual database. To keep the tables short, the timestamp columns are not listed: every table has created_at and updated_at, and the tables that can be archived also have deleted_at. In the Key column, PRI is a primary key, UNI is a unique key and MUL is an indexed column.'),
    ];
    for (const t of TABLES) {
        out.push(...table(DD[t].table.headers, columns(t), [1.7, 1.75, 0.7, 1.1, 0.85, 1.95, 1.95], t));
    }
    out.push(
        h('5.3 SQL Implementation', 2, true),
        p('The SQL below was taken from a schema export of the database (mysqldump) and from our view migrations. We removed the column comments, since they already appear in the data dictionary.'),
        h('Database and tables', 3),
        p('The tables are created parent first, so that every foreign key points to a table that already exists.', { keepNext: true }),
        ...code('CREATE DATABASE nutri_care CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\nUSE nutri_care;'),
        ...TABLES.flatMap((t) => code(SQL.createTable(t))),
        h('Stored function', 3),
        p('fn_classify_bmi() returns the status code for a child\'s sex, age in months and BMI, using the matching row in bmi_for_age_standards.', { keepNext: true }),
        ...code(SQL.fn),
        h('Triggers', 3),
        p('We used triggers for rules that a CHECK constraint cannot handle, such as comparing a date with today or checking other tables before a record is archived. Each trigger stops the change with SIGNAL SQLSTATE \'45000\' and a readable message.', { keepNext: true }),
        ...SQL.triggers.flatMap((tr) => code(tr)),
        h('Views', 3),
        p('The three views compute the derived data that the pages and reports read.', { keepNext: true }),
        ...SQL.views.flatMap((v) => code(v)),
        h('5.4 Advanced Queries', 2, true),
        p('The dashboards and reports run the ten queries below. The sample outputs come from our demo data, and only the first five rows of each are shown.'),
    );
    for (const q of AQ.queries) {
        out.push(
            h(`Query ${q.title}`, 3),
            label('Technique:', q.technique),
            label('Used for:', q.use),
            ...code(q.sql),
            ...table(q.output.headers, q.output.rows, undefined, `Output of query ${q.title.split('.')[0]}${q.output.note ? ' ' + q.output.note : ''}`),
        );
    }
    out.push(
        h('Transaction', 3),
        p('Registering a child together with a new guardian needs two inserts, so both run in one transaction. If the child cannot be saved, the new guardian is rolled back as well. In the failure example, the trigger trg_children_before_insert rejects a birth date in the future.', { keepNext: true }),
        ...code(AQ.txSql),
        ...table(AQ.txOut.headers, AQ.txOut.rows, undefined, 'Result after the rollback'),
    );
    return out;
}

function integrity() {
    const allConstraints = TABLES.flatMap((t) => DD[t].constraints);
    const count = (re) => allConstraints.filter((c) => re.test(c)).length;
    const allCols = TABLES.flatMap((t) => DD[t].table.rows);
    const notNull = allCols.filter((r) => r[2] === 'NO').length;
    const defaults = allCols.filter((r) => !['—', 'NULL', ''].includes(r[3])).length;
    const matrix = [
        ['PRIMARY KEY', String(TABLES.length), 'Every table has a surrogate id.'],
        ['FOREIGN KEY', String(count(/FOREIGN KEY/)), 'fk_children_guardian_id (RESTRICT), fk_measurements_child_id (CASCADE)'],
        ['UNIQUE', String(count(/: UNIQUE/)), 'uq_children_code, uq_measurements_child_date'],
        ['CHECK', String(count(/: CHECK/)), 'chk_measurements_weight (1 to 150), chk_guardians_contact (09 followed by 9 digits)'],
        ['NOT NULL', String(notNull), 'Names, dates, measurements and keys'],
        ['DEFAULT', String(defaults), 'users.is_active defaults to 1'],
        ['ENUM', '2', 'sex can only be \'male\' or \'female\''],
        ['GENERATED', '1', 'measurements.bmi'],
        ['TRIGGER', String(count(/trigger/)), 'Date rules and archive guards'],
        ['FUNCTION / VIEW', '1 / 3', 'fn_classify_bmi and the three vw_ views'],
    ];
    const tests = INTEGRITY.split(/^## /m)
        .slice(1, 6)
        .flatMap((s) => {
            const group = s.split('\n')[0].replace(/^\d+\.\s*/, '').replace(/\s*\(.*$/, '');
            const [tbl] = mdTables(s);
            const col = (re) => tbl.headers.findIndex((hd) => re.test(hd));
            const [rule, test, actual] = [col(/^Rule$/), col(/^Test case/), col(/^Actual$/)];
            return tbl.rows.map((r) => [r[0], group, r[rule], r[test], r[actual]]);
        });
    return [
        h('6. DATA ACCURACY & INTEGRITY', 1),
        h('6.1 Data Validation', 2),
        p('We validate data in two places. The database enforces every rule through constraints and triggers, so invalid data cannot be saved even if it somehow skips the application. The application checks the same rules first, so the user sees a clear message beside the field. When a trigger does reject something, its message is shown as a normal form error instead of an error page.', { keepNext: true }),
        ...table(
            ['Data', 'Database rule', 'Application rule'],
            [
                ['Weight and height', 'CHECK: 1 to 150 kg and 40 to 200 cm', 'between:1,150 and between:40,200'],
                ['Measurement date', 'Trigger: not in the future, not before birth, age 0 to 144 months', 'before_or_equal:today'],
                ['Birth date', 'Trigger: not in the future, at most 144 months old', 'before_or_equal:today'],
                ['Contact number', 'CHECK: must match ^09[0-9]{9}$', '"Use a mobile number like 09171234567."'],
                ['Duplicates', 'uq_measurements_child_date, uq_barangays_municipality_name', 'unique rule'],
                ['WHO cut-offs', 'chk_standards_order, chk_standards_range', 'Values must increase, and a reason is required'],
                ['Archiving a record in use', 'Archive triggers', 'A dialog explains why it is blocked'],
                ['Status, BMI and age', 'Computed by a generated column, the function and views', 'Not entered by the user'],
            ],
            [1.7, 3.8, 3.1],
            'Validation in the database and the application',
        ),
        p('The screenshots below show the system refusing invalid input.', { keepNext: true }),
        ...shot('10'), ...shot('12'), ...shot('29'), ...shot('28'),
        h('6.2 Integrity Constraints', 2, true),
        p(`Table ${tableNo + 1} counts the constraints used across the eight tables.`, { keepNext: true }),
        ...table(['Constraint', 'Count', 'Example'], matrix, [1.6, 0.8, 6], 'Integrity constraints'),
        p('All foreign keys use ON DELETE RESTRICT, except measurements.child_id, which uses CASCADE. Since records are archived instead of deleted, RESTRICT mainly works as a safety net.'),
        h('6.3 Testing', 2, true),
        p('We tested the integrity rules with automated tests written in Pest, running against MySQL. Most of them insert data directly into the database to prove that it rejects invalid data on its own. On the last run (November 29, 2026), 238 tests ran: 236 passed, 2 were skipped and none failed. The two skipped tests belong to two-factor authentication, which the system does not use. We also ran ten end-to-end browser tests with Playwright, and all of them passed.', { keepNext: true }),
        ...table(['#', 'Group', 'Rule', 'Test case', 'Result'], tests, [0.4, 1.5, 2.8, 2.8, 1.5], 'Integrity test cases'),
    ];
}

function ui() {
    return [
        h('7. USER INTERFACE / APPLICATION INTEGRATION', 1),
        h('7.1 Application Overview', 2),
        p('Nutri Care is a web application. Health workers can use it on a laptop or phone at the health centre, and administrators use it at the municipal nutrition office. Table ' + (tableNo + 1) + ' lists the technologies we used.', { keepNext: true }),
        ...table(
            ['Layer', 'Technology'],
            [
                ['Database', 'MySQL 8.4 (InnoDB)'],
                ['Back end', 'Laravel 13 on PHP 8.5'],
                ['Front end', 'React 19 with TypeScript, Inertia.js 3 and Tailwind CSS 4'],
                ['Authentication', 'Laravel Fortify and spatie/laravel-permission'],
                ['Testing', 'Pest 5 and Playwright'],
            ],
            [2, 6.4],
            'Technology stack',
        ),
        p('Each role sees its own menu:', { keepNext: true }),
        ...table(
            ['Role', 'Menu'],
            [
                ['Health worker', 'Dashboard, Children, Guardians, Record measurement, Follow-ups, Reports'],
                ['Administrator', 'Dashboard, Health workers, Municipalities, Barangays, Status settings, WHO reference, Reports'],
            ],
            [2, 6.4],
            'Menus for each role',
        ),
        h('7.2 User Interface', 2, true),
        p('The screenshots below were taken from the running system using our demo data.'),
        ...['01', '02', '06', '07', '09', '11', '13', '17', '20', '21', '23', '24', '25', '27', '32'].flatMap((n) => shot(n)),
        h('7.3 Database Integration', 2, true),
        p('The browser never connects to MySQL directly. When a user saves a form, Inertia sends the request to Laravel. A Form Request validates the input, a policy checks the user\'s role and barangay, and Eloquent saves the data, inside a transaction when more than one table is involved. MySQL then applies its own constraints and triggers. When a page needs computed data, such as a child\'s latest status, it reads it from the views through read-only models, and the reports run the advanced queries from Section 5.4.', { keepNext: true }),
        ...table(
            ['Feature', 'Database objects used'],
            [
                ['Status shown before saving a measurement', 'fn_classify_bmi()'],
                ['Children list, follow-ups and dashboards', 'vw_child_latest_status'],
                ['Child profile and growth chart', 'vw_measurement_assessments and bmi_for_age_standards'],
                ['Status by barangay', 'vw_barangay_status_summary'],
                ['Reports and CSV export', 'Queries 1 to 10'],
                ['Registering a child with a new guardian', 'A transaction on guardians and children'],
            ],
            [3.4, 5],
            'Features and the database objects they use',
        ),
        h('7.4 CRUD Operations', 2),
        p('Every record the users manage can be created, viewed, updated and deleted from the interface. Deleting a record archives it, so it can be restored later, while health worker accounts are deactivated instead.', { keepNext: true }),
        ...table(
            ['Entity', 'Create', 'Read', 'Update', 'Delete'],
            [
                ['Children', 'Register', 'List and profile', 'Edit', 'Archive or restore'],
                ['Guardians', 'Add', 'List', 'Edit', 'Archive or restore'],
                ['Measurements', 'Record', 'History and chart', 'Edit', 'Archive or restore'],
                ['Health workers', 'Invite', 'List', 'Edit', 'Deactivate'],
                ['Municipalities and barangays', 'Add', 'List', 'Rename', 'Archive or restore'],
                ['Statuses and WHO cut-offs', 'None', 'List', 'Edit', 'Reset (cut-offs)'],
            ],
            [2.2, 1.3, 1.7, 1.2, 2],
            'CRUD operations',
        ),
        p('For example, these are the statements behind the children page:', { keepNext: true }),
        ...code(`INSERT INTO children (child_code, guardian_id, first_name, last_name, sex, birth_date, registered_by)
VALUES ('NC-2026-0068', 1, 'Paulo', 'Dimaculangan', 'male', '2020-03-15', 2);
SELECT * FROM vw_child_latest_status WHERE barangay_id = 41;
UPDATE children SET first_name = 'Paolo' WHERE id = 68;
UPDATE children SET deleted_at = NOW() WHERE id = 68;  -- archive (restore: SET deleted_at = NULL)`),
    ];
}

function extras() {
    return [
        h('8. DOCUMENTATION, PRESENTATION & INNOVATION', 1),
        h('8.1 Code Annotation', 2),
        p('Every column in the database has a comment, and each query in advanced_queries.sql is annotated with what it does. Below are the parts of the application code that work most closely with the database.'),
        p('**Saving a child and a new guardian in one transaction** (ChildController::store)', { keepNext: true, after: 0 }),
        ...code(snippet('app/Http/Controllers/ChildController.php', /    public function store\(StoreChildRequest[\s\S]*?\n    }\n/)),
        p('**Showing the status before saving, using the stored function** (MeasurementController::preview)', { keepNext: true, after: 0 }),
        ...code(snippet('app/Http/Controllers/MeasurementController.php', /    public function preview\([\s\S]*?SQL, \[[\s\S]*?\]\);/)),
        p('**Turning a trigger error into a form error** (bootstrap/app.php)', { keepNext: true, after: 0 }),
        ...code(snippet('bootstrap/app.php', /\s*\/\/ Triggers SIGNAL[\s\S]*?: \$e\);/)),
        h('8.2 Team Collaboration', 2),
        p('The table below lists the members of the group and what each one worked on.', { keepNext: true }),
        ...table(
            ['Member', 'Role', 'Responsibilities', 'Contributions'],
            MEMBERS.map((name) => [name, '[Role]', '[Responsibilities]', '[Contributions]']),
            [1.6, 1.4, 2.7, 2.7],
            'Team members',
        ),
        h('8.3 Presentation', 2),
        p('During the demo, we plan to show the following:', { keepNext: true }),
        ...numbered([
            'A health worker registers a child with a new guardian and records a measurement. The status appears before the record is saved.',
            'The child appears under Priority children, with a check-up due in 30 days.',
            'An overdue child is measured and leaves the overdue list.',
            'The administrator invites a health worker, who sets a password and logs in. A deactivated account is refused.',
            'Archiving a barangay that is still in use is blocked, and the reports are exported to CSV.',
        ]),
        p('The screenshots below were taken from the running system while going through this demo flow.', { before: 120, keepNext: true }),
        ...shot('08'), ...shot('05'), ...shot('04'), ...shot('34'),
        h('8.4 Originality & Innovation', 2),
        p('These are the parts of Nutri Care that we think set it apart:', { keepNext: true }),
        ...bullets([
            'The classification lives in a single stored function that every page uses, so the numbers always agree. If an administrator corrects a WHO cut-off, all past measurements are classified again automatically.',
            'The WHO cut-offs come from the official tables. They can be corrected with a written reason and reset to the original values.',
            'Rules that a CHECK constraint cannot express are enforced by triggers, and their messages appear as friendly form errors.',
            'The reports use window functions (ROW_NUMBER and LAG) and a recursive CTE.',
            'Follow-up dates are calculated automatically, and each child\'s growth is drawn over the WHO bands.',
        ]),
    ];
}

function conclusion() {
    return [
        h('9. CONCLUSION AND RECOMMENDATIONS', 1),
        h('9.1 Conclusion', 2),
        p('Nutri Care replaces the paper masterlist with a normalized MySQL database. Its rules are enforced by keys, CHECK constraints, triggers, a stored function and views, and checked again by the application. Looking back at our objectives, all six were met:', { keepNext: true }),
        ...table(
            ['Objective', 'Result'],
            [
                ['1. Store the records in one normalized database', 'Eight tables in 3NF with nine foreign keys, and the integrity tests pass.'],
                ['2. Classify automatically', 'Every status comes from fn_classify_bmi() using the 290 WHO rows.'],
                ['3. Identify children who need assistance', 'They are flagged as soon as they are measured and listed as priority children.'],
                ['4. Schedule follow-ups', 'The next check-up and overdue flag are computed in vw_child_latest_status.'],
                ['5. Produce reports', 'Ten advanced queries power the dashboards, charts and CSV export.'],
                ['6. Control access', 'Two roles, invite-only accounts and barangay scoping.'],
            ],
            [3.2, 5.2],
            'Objectives and results',
        ),
        h('9.2 Recommendations', 2),
        p('For future versions of Nutri Care, we recommend the following:', { keepNext: true }),
        ...bullets([
            'Add height-for-age and weight-for-age, so that stunting and underweight are also screened.',
            'Send SMS reminders to guardians before a check-up is due.',
            'Allow offline data entry for barangays with a weak internet connection.',
            'Connect the system to eOPT/OPT Plus, so the monthly report does not have to be typed again.',
            'Add a feeding program module that links the help given to each child with their recovery.',
        ]),
    ];
}

// ---------------------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------------------

const headingStyle = (id, name, outline, before) => ({
    id, name, basedOn: 'Normal', next: 'Normal', quickFormat: true,
    run: { font: FONT, size: TITLE, bold: true, color: '000000' },
    paragraph: { spacing: { before, after: 200, line: TIGHT_LINE }, keepNext: true, keepLines: true, outlineLevel: outline },
});

const page = { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } };
const doc = new Document({
    creator: 'Nutri Care',
    title: 'Nutri Care: Advanced Database System Documentation',
    styles: {
        default: { document: { run: { font: FONT, size: BODY }, paragraph: { spacing: { line: BODY_LINE } } } },
        paragraphStyles: [
            headingStyle('Heading1', 'Heading 1', 0, 0),
            headingStyle('Heading2', 'Heading 2', 1, 480),
            headingStyle('Heading3', 'Heading 3', 2, 360),
        ],
    },
    numbering: {
        config: [
            { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
            { reference: 'numbers', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
        ],
    },
    sections: [
        { properties: { page }, children: titlePage() },
        {
            properties: { page: { ...page, pageNumbers: { start: 1 } } },
            footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT] })] })] }) },
            children: [...tocPage(), ...proposal(), ...design(), ...normalization(), ...physical(), ...integrity(), ...ui(), ...extras(), ...conclusion()],
        },
    ],
});

Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(OUT, buf);
    console.log(`Wrote ${OUT} (${tableNo} tables, ${figureNo} figures)`);
});
