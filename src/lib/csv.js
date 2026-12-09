// CSV export for the budget table.

import { COLUMNS } from './budget.js';

/** Quote a field if needed. Text that starts like a formula is neutralised so spreadsheets do not run it. */
export function csvField(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const money = (n) => (Number.isFinite(n) ? n.toFixed(2) : '0.00');

/** Build the CSV text for a budget. `built` is the result of buildRows(). */
export function buildCsv(built, currency) {
  const header = ['Category', 'Share (%)', ...COLUMNS.map((c) => `${c.label} (${currency})`)];
  const lines = [header.map(csvField).join(',')];
  for (const row of built.rows) {
    lines.push([row.name, String(row.pct), ...COLUMNS.map((c) => money(row.amounts[c.id]))].map(csvField).join(','));
  }
  lines.push(['Total', String(built.totals.pct), ...COLUMNS.map((c) => money(built.totals.amounts[c.id]))].map(csvField).join(','));
  return lines.join('\r\n') + '\r\n';
}

export const CSV_FILENAME = 'budget.csv';
