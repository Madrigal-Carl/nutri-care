/**
 * Draws the logical ERD in Crow's Foot notation (entity boxes listing attributes with PK/FK,
 * line ends showing cardinality and optionality) and saves it as erd-crowsfoot.png. No data
 * types or timestamps: those belong to the physical schema (physical-schema.png).
 *
 * Run from the project root:  node docs/nutricare/documentation/erd-crowsfoot.cjs
 */
const path = require('path');
const { chromium } = require('@playwright/test');

/** name: [left, top, rows]; a row is "PK name", "FK name", "~name" (derived) or "name". */
const ENTITIES = {
    municipalities: [40, 60, ['PK id', 'name']],
    barangays: [560, 60, ['PK id', 'FK municipality_id', 'name']],
    bmi_for_age_standards: [1100, 40, ['PK id', 'sex', 'age_months', 'severe_low', 'low', 'high', 'very_high', 'source', 'change_note', 'FK updated_by']],
    guardians: [560, 420, ['PK id', 'first_name', 'last_name', 'contact_number', 'FK residence_barangay_id', 'address_line', 'FK barangay_id']],
    users: [1100, 560, ['PK id', 'FK barangay_id', 'name', 'email', 'password', 'is_active', 'email_verified_at', 'last_login_at']],
    children: [560, 820, ['PK id', 'child_code', 'FK guardian_id', 'first_name', 'middle_name', 'last_name', 'sex', 'birth_date', 'FK registered_by']],
    measurements: [1100, 1000, ['PK id', 'FK child_id', 'FK recorded_by', 'measured_on', 'weight_kg', 'height_cm', '~bmi', 'notes']],
    nutritional_statuses: [1100, 1440, ['PK id', 'code', 'label', 'needs_assistance', 'checkup_interval_days', 'sort_order']],
};

/**
 * [points, start end, finish end, label, dashed]. Points run from the parent box edge to the child box edge.
 * Ends: one (exactly one), zeroOne, oneMany, zeroMany.
 */
const RELATIONSHIPS = [
    [[[360, 130], [560, 130]], 'one', 'oneMany', 'has'],
    [[[650, 206], [650, 420]], 'one', 'zeroMany', 'manages'],
    [[[790, 206], [790, 420]], 'one', 'zeroMany', 'lives in'],
    [[[880, 150], [1000, 150], [1000, 660], [1100, 660]], 'zeroOne', 'zeroMany', 'works in'],
    [[[1260, 560], [1260, 424]], 'zeroOne', 'zeroMany', 'updates'],
    [[[720, 702], [720, 820]], 'one', 'oneMany', 'cares for'],
    [[[1100, 850], [960, 850], [960, 940], [880, 940]], 'one', 'zeroMany', 'registers'],
    [[[1260, 876], [1260, 1000]], 'one', 'zeroMany', 'records'],
    [[[880, 1100], [1100, 1100]], 'one', 'zeroMany', 'has'],
    [[[1260, 1316], [1260, 1440]], 'zeroMany', 'zeroOne', 'classified as', true],
];

function draw(entities, relationships) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.querySelector('svg');
    const el = (tag, attrs, parent = svg) => {
        const e = document.createElementNS(NS, tag);
        Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
        parent.appendChild(e);
        return e;
    };
    const text = (x, y, value, attrs = {}, parent = svg) => {
        const t = el('text', { x, y, 'font-size': 21, 'dominant-baseline': 'central', ...attrs }, parent);
        t.textContent = value;
        return t;
    };
    const W = 320;
    const HEAD = 44;
    const ROW = 34;
    const KEY = 58;
    const stroke = { stroke: '#222', 'stroke-width': 2 };

    for (const [name, [x, y, rows]] of Object.entries(entities)) {
        const h = HEAD + rows.length * ROW;
        el('rect', { x, y, width: W, height: h, fill: '#fff', ...stroke, 'stroke-width': 2.5 });
        text(x + W / 2, y + HEAD / 2, name, { 'font-weight': 'bold', 'font-size': 23, 'text-anchor': 'middle' });
        el('line', { x1: x, y1: y + HEAD, x2: x + W, y2: y + HEAD, ...stroke });
        el('line', { x1: x + KEY, y1: y + HEAD, x2: x + KEY, y2: y + h, ...stroke, 'stroke-width': 1.2 });
        rows.forEach((row, i) => {
            const cy = y + HEAD + i * ROW + ROW / 2;
            const [, key, attr] = row.match(/^(PK |FK )?(.*)$/);
            if (key) text(x + KEY / 2, cy, key.trim(), { 'font-weight': 'bold', 'text-anchor': 'middle', 'font-size': 19 });
            const derived = attr.startsWith('~');
            text(x + KEY + 12, cy, derived ? `${attr.slice(1)} (derived)` : attr, {
                'font-style': derived ? 'italic' : 'normal',
                'text-decoration': key === 'PK ' ? 'underline' : 'none',
            });
        });
    }

    /** Crow's Foot symbol at point p, where d points from the line into the box. */
    const end = ([px, py], [dx, dy], kind, g) => {
        const [nx, ny] = [-dy, dx];
        const at = (back, side = 0) => [px - dx * back + nx * side, py - dy * back + ny * side];
        const bar = (back) => {
            const [a, b] = [at(back, 12), at(back, -12)];
            el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], ...stroke }, g);
        };
        const circle = (back) => {
            const [cx, cy] = at(back);
            el('circle', { cx, cy, r: 8, fill: '#fff', ...stroke }, g);
        };
        const crow = () => {
            const q = at(22);
            for (const side of [12, 0, -12]) {
                const t = at(0, side);
                el('line', { x1: q[0], y1: q[1], x2: t[0], y2: t[1], ...stroke }, g);
            }
        };
        if (kind === 'one') { bar(10); bar(20); }
        if (kind === 'zeroOne') { bar(10); circle(28); }
        if (kind === 'oneMany') { crow(); bar(30); }
        if (kind === 'zeroMany') { crow(); circle(36); }
    };

    for (const [points, startKind, finishKind, label, dashed] of relationships) {
        const g = el('g', {});
        el('polyline', { points: points.map((pt) => pt.join(',')).join(' '), fill: 'none', ...stroke, 'stroke-dasharray': dashed ? '9 6' : 'none' }, g);
        const unit = ([ax, ay], [bx, by]) => {
            const len = Math.hypot(bx - ax, by - ay);
            return [(bx - ax) / len, (by - ay) / len];
        };
        end(points[0], unit(points[1], points[0]), startKind, g);
        end(points.at(-1), unit(points.at(-2), points.at(-1)), finishKind, g);

        // Label on the longest segment, on a white patch so the line doesn't run through it.
        let best = 0;
        points.slice(1).forEach((pt, i) => {
            const len = Math.hypot(pt[0] - points[i][0], pt[1] - points[i][1]);
            if (len > Math.hypot(points[best + 1][0] - points[best][0], points[best + 1][1] - points[best][1])) best = i;
        });
        const [a, b] = [points[best], points[best + 1]];
        const vertical = a[0] === b[0];
        const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const t = text(vertical ? mx + 10 : mx, vertical ? my : my - 16, label, { 'font-style': 'italic', 'font-size': 19, 'text-anchor': vertical ? 'start' : 'middle' }, g);
        const box = t.getBBox();
        g.insertBefore(el('rect', { x: box.x - 3, y: box.y - 1, width: box.width + 6, height: box.height + 2, fill: '#fff' }, g), t);
    }

    // Legend, under municipalities.
    const lx = 40;
    const ly = 320;
    text(lx, ly, 'Legend', { 'font-weight': 'bold', 'font-size': 20 });
    [['one', 'Exactly one'], ['zeroOne', 'Zero or one'], ['oneMany', 'One or many'], ['zeroMany', 'Zero or many']].forEach(([kind, label], i) => {
        const y = ly + 40 + i * 40;
        const g = el('g', {});
        el('line', { x1: lx, y1: y, x2: lx + 80, y2: y, ...stroke }, g);
        end([lx + 80, y], [1, 0], kind, g);
        text(lx + 96, y, label, { 'font-size': 19 });
    });
    const y = ly + 40 + 4 * 40;
    el('line', { x1: lx, y1: y, x2: lx + 80, y2: y, ...stroke, 'stroke-dasharray': '9 6' });
    text(lx + 96, y, 'Derived, not stored', { 'font-size': 19 });
    text(lx, y + 40, 'PK primary key (underlined), FK foreign key', { 'font-size': 19 });

    const bbox = svg.getBBox();
    const pad = 24;
    svg.setAttribute('viewBox', `${bbox.x - pad} ${bbox.y - pad} ${bbox.width + 2 * pad} ${bbox.height + 2 * pad}`);
    svg.setAttribute('width', bbox.width + 2 * pad);
    svg.setAttribute('height', bbox.height + 2 * pad);
}

(async () => {
    const browser = await chromium.launch();
    const page = await (await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 2000, height: 2200 } })).newPage();
    await page.setContent(
        '<!doctype html><html><body style="margin:0;background:#fff"><svg xmlns="http://www.w3.org/2000/svg" width="2000" height="2200" style="font-family:Arial,Helvetica,sans-serif"></svg></body></html>',
    );
    await page.evaluate(`(${draw})(${JSON.stringify(ENTITIES)}, ${JSON.stringify(RELATIONSHIPS)})`);
    const out = path.join(__dirname, process.argv[2] || 'erd-crowsfoot.png');
    await page.locator('svg').screenshot({ path: out });
    await browser.close();
    console.log(`Wrote ${out}`);
})();
