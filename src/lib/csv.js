// CSV export for the budget table.

import { COLUMNS, MAX_CATEGORIES, cleanName, parsePercent, newId, round2 } from './budget.js';
import { isSupportedCurrency } from './currency.js';

/** Quote a field if needed. Text that starts like a formula is neutralised so spreadsheets do not run it. */
export function csvField(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const money = (n) => (Number.isFinite(n) ? n.toFixed(2) : '0.00');

/**
 * Build the CSV text for a budget. `built` is the result of buildRows().
 * `horizonNote` is added to the over-time headings when growth settings apply.
 */
export function buildCsv(built, currency, horizonNote = '') {
  const header = ['Category', 'Share (%)', ...COLUMNS.map((c) => `${c.label} (${currency}${c.years && horizonNote ? `, ${horizonNote}` : ''})`)];
  const lines = [header.map(csvField).join(',')];
  for (const row of built.rows) {
    lines.push([row.name, String(row.pct), ...COLUMNS.map((c) => money(row.amounts[c.id]))].map(csvField).join(','));
  }
  lines.push(['Total', String(built.totals.pct), ...COLUMNS.map((c) => money(built.totals.amounts[c.id]))].map(csvField).join(','));
  return lines.join('\r\n') + '\r\n';
}

export const CSV_FILENAME = 'budget.csv';

/** Split CSV text into rows of fields. Handles quotes, escaped quotes, CRLF and a leading BOM. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const unescapeName = (s) => (/^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s);

/**
 * Read a CSV made by this site back into a budget.
 * Returns { ok: true, categories, currency, annual } or { ok: false, error }.
 */
export function importBudget(text) {
  const rows = parseCsv(String(text ?? '')).filter((r) => r.some((f) => f.trim() !== ''));
  const header = rows[0];
  if (!header || header[0]?.trim() !== 'Category' || !header[1]?.startsWith('Share')) {
    return { ok: false, error: 'This does not look like a CSV downloaded from this site. The first columns should be Category and Share (%).' };
  }
  const code = /\(([A-Z]{3})/.exec(header[2] ?? '')?.[1];
  const yearIdx = header.findIndex((h) => /^Yearly\b/.test(h));
  const categories = [];
  let total = null;
  for (const row of rows.slice(1)) {
    const name = unescapeName(row[0] ?? '').trim();
    if (name === 'Total') { total = row; break; }
    if (name === 'Unallocated') continue;
    const clean = cleanName(name);
    if (!clean) continue;
    categories.push({ id: newId(), name: clean, pct: parsePercent(row[1]) });
  }
  if (!categories.length) return { ok: false, error: 'No buckets were found in that file.' };
  if (categories.length > MAX_CATEGORIES) return { ok: false, error: `That file has more than ${MAX_CATEGORIES} buckets.` };
  let annual = null;
  if (total && yearIdx > 0) {
    const totalPct = Number.parseFloat(total[1]);
    const yearly = Number.parseFloat(total[yearIdx]);
    if (totalPct > 0 && yearly > 0) annual = round2(yearly / (totalPct / 100));
  }
  return { ok: true, categories, currency: isSupportedCurrency(code) ? code : null, annual };
}
