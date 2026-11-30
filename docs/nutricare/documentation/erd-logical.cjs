/**
 * Draws the logical ERD in Chen style (rectangles = entities, ovals = attributes, diamonds =
 * relationships, underlined = primary key, dashed = derived) and saves it as erd.png.
 * No data types: those belong to the physical schema (physical-schema.png).
 *
 * Run from the project root:  node docs/nutricare/documentation/erd-logical.cjs
 */
const path = require('path');
const { chromium } = require('@playwright/test');

/** name: [x, y, attributes, startAngle, endAngle, radius]; "*" = primary key, "~" = derived. Angles: 0 = right, 90 = down. */
const ENTITIES = {
    municipalities: [300, 300, ['*id', 'name'], 225, 315, 160],
    barangays: [900, 300, ['*id', 'name'], 235, 305, 160],
    bmi_for_age_standards: [1500, 300, ['*id', 'sex', 'age_months', 'severe_low', 'low', 'high', 'very_high', 'source', 'change_note'], 183, 407, 300],
    guardians: [900, 900, ['*id', 'first_name', 'last_name', 'contact_number', 'address_line'], 220, 140, 320],
    users: [1500, 900, ['*id', 'name', 'email', 'password', 'is_active', 'email_verified_at', 'last_login_at'], -62, 62, 290],
    children: [900, 1500, ['*id', 'child_code', 'first_name', 'middle_name', 'last_name', 'sex', 'birth_date'], 225, 135, 340],
    measurements: [1500, 1500, ['*id', 'measured_on', 'weight_kg', 'height_cm', '~bmi', 'notes'], -50, 45, 260],
    nutritional_statuses: [1500, 1960, ['*id', 'code', 'label', 'needs_assistance', 'checkup_interval_days', 'sort_order'], 0, 180, 310],
};

/** [label, x, y, entity A, cardinality A, entity B, cardinality B, dashed] — one relationship per pair of entities. */
const RELATIONSHIPS = [
    ['has', 600, 300, 'municipalities', '1', 'barangays', 'N'],
    ['has', 900, 600, 'barangays', '1', 'guardians', 'N'],
    ['works in', 1200, 600, 'barangays', '1', 'users', 'N'],
    ['updates', 1500, 600, 'users', '1', 'bmi_for_age_standards', 'N'],
    ['cares for', 900, 1200, 'guardians', '1', 'children', 'N'],
    ['registers', 1200, 1200, 'users', '1', 'children', 'N'],
    ['records', 1500, 1200, 'users', '1', 'measurements', 'N'],
    ['has', 1200, 1500, 'children', '1', 'measurements', 'N'],
    ['classified as', 1500, 1730, 'measurements', 'N', 'nutritional_statuses', '1', true],
];

function draw(entities, relationships) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.querySelector('svg');
    const el = (tag, attrs, parent) => {
        const e = document.createElementNS(NS, tag);
        Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
        parent.appendChild(e);
        return e;
    };
    const lines = el('g', { stroke: '#222', 'stroke-width': 2, fill: 'none' }, svg);
    const shapes = el('g', {}, svg);
    const label = (x, y, text, size, extra = {}, parent = shapes) => {
        const t = el('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'central', ...extra }, parent);
        t.textContent = text;
        return t;
    };
    const width = (text, size, weight = 'normal') => {
        const t = el('text', { 'font-size': size, 'font-weight': weight }, svg);
        t.textContent = text;
        const w = t.getComputedTextLength();
        t.remove();
        return w;
    };
    const EW = 334;
    const EH = 70;
    const stroke = { fill: '#fff', stroke: '#222', 'stroke-width': 2 };

    for (const [name, [x, y, attrs, a0, a1, r]] of Object.entries(entities)) {
        attrs.forEach((raw, i) => {
            const angle = ((a0 + ((a1 - a0) * (attrs.length === 1 ? 0.5 : i / (attrs.length - 1)))) * Math.PI) / 180;
            const ax = x + r * Math.cos(angle);
            const ay = y + r * Math.sin(angle);
            const text = raw.replace(/^[*~]/, '');
            el('line', { x1: x, y1: y, x2: ax, y2: ay }, lines);
            el('ellipse', { cx: ax, cy: ay, rx: width(text, 25) / 2 + 20, ry: 28, ...stroke, 'stroke-dasharray': raw[0] === '~' ? '7 5' : 'none' }, shapes);
            label(ax, ay, text, 25, raw[0] === '*' ? { 'text-decoration': 'underline' } : {});
        });
        el('rect', { x: x - EW / 2, y: y - EH / 2, width: EW, height: EH, ...stroke, 'stroke-width': 2.5 }, shapes);
        label(x, y, name, 27, { 'font-weight': 'bold' });
    }

    for (const [text, x, y, a, ca, b, cb, dashed] of relationships) {
        const hw = width(text, 25, 'bold') / 2 + 44;
        const dash = dashed ? '9 6' : 'none';
        for (const [ent, card] of [[a, ca], [b, cb]]) {
            const [ex, ey] = entities[ent];
            el('line', { x1: x, y1: y, x2: ex, y2: ey, 'stroke-dasharray': dash }, lines);
            // Cardinality just outside the entity's border, beside the line.
            const len = Math.hypot(x - ex, y - ey);
            const [ux, uy] = [(x - ex) / len, (y - ey) / len];
            const exit = Math.min(ux ? EW / 2 / Math.abs(ux) : Infinity, uy ? EH / 2 / Math.abs(uy) : Infinity);
            // On diagonal lines, push the label to the side facing away from the entity so it clears the border.
            const side = ux && uy ? Math.sign(ux * uy) : 1;
            const out = ux && uy ? exit + 34 : exit + 26;
            label(ex + ux * out - side * uy * 20, ey + uy * out + side * ux * 20, card, 26, { 'font-weight': 'bold' });
        }
        el('polygon', { points: `${x - hw},${y} ${x},${y - 44} ${x + hw},${y} ${x},${y + 44}`, ...stroke, 'stroke-dasharray': dash }, shapes);
        label(x, y, text, 25, { 'font-weight': 'bold' });
    }

    // Legend, bottom left.
    const legend = el('g', {}, svg);
    const lx = 60;
    const ly = 1900;
    label(lx, ly - 50, 'Legend', 24, { 'font-weight': 'bold', 'text-anchor': 'start' }, legend);
    [['rect', 'Entity'], ['ellipse', 'Attribute'], ['polygon', 'Relationship'], ['u', 'Primary key (underlined)'], ['dash', 'Derived (computed, not stored)'], ['card', 'Cardinality: 1 = one, N = many']].forEach(([kind, text], i) => {
        const cy = ly + i * 44;
        if (kind === 'rect') el('rect', { x: lx, y: cy - 13, width: 50, height: 26, ...stroke }, legend);
        if (kind === 'ellipse') el('ellipse', { cx: lx + 25, cy, rx: 25, ry: 13, ...stroke }, legend);
        if (kind === 'polygon') el('polygon', { points: `${lx},${cy} ${lx + 25},${cy - 14} ${lx + 50},${cy} ${lx + 25},${cy + 14}`, ...stroke }, legend);
        if (kind === 'u') label(lx + 25, cy, 'id', 20, { 'text-decoration': 'underline' }, legend);
        if (kind === 'dash') el('ellipse', { cx: lx + 25, cy, rx: 25, ry: 13, ...stroke, 'stroke-dasharray': '6 4' }, legend);
        if (kind === 'card') label(lx + 25, cy, '1 N', 20, { 'font-weight': 'bold' }, legend);
        label(lx + 66, cy, text, 23, { 'text-anchor': 'start' }, legend);
    });

    const box = svg.getBBox();
    const pad = 28;
    svg.setAttribute('viewBox', `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`);
    svg.setAttribute('width', box.width + 2 * pad);
    svg.setAttribute('height', box.height + 2 * pad);
}

(async () => {
    const browser = await chromium.launch();
    const page = await (await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 2400, height: 2700 } })).newPage();
    await page.setContent(
        '<!doctype html><html><body style="margin:0;background:#fff"><svg xmlns="http://www.w3.org/2000/svg" width="2400" height="2700" style="font-family:Arial,Helvetica,sans-serif"></svg></body></html>',
    );
    await page.evaluate(`(${draw})(${JSON.stringify(ENTITIES)}, ${JSON.stringify(RELATIONSHIPS)})`);
    const out = path.join(__dirname, process.argv[2] || 'erd.png');
    await page.locator('svg').screenshot({ path: out });
    await browser.close();
    console.log(`Wrote ${out}`);
})();
