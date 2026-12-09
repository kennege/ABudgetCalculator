// Budget maths. Pure functions only, so everything here is unit tested.

export const PERIODS = [
  { id: 'year', label: 'Yearly', perYear: 1 },
  { id: 'month', label: 'Monthly', perYear: 12 },
  { id: 'fortnight', label: 'Fortnightly', perYear: 26 },
  { id: 'week', label: 'Weekly', perYear: 52 },
  { id: 'day', label: 'Daily', perYear: 365 },
];

/** Every column shown in the results, as a fraction of one year's income. */
export const COLUMNS = [
  { id: 'day', label: 'Daily', factor: 1 / 365 },
  { id: 'week', label: 'Weekly', factor: 1 / 52 },
  { id: 'fortnight', label: 'Fortnightly', factor: 1 / 26 },
  { id: 'month', label: 'Monthly', factor: 1 / 12 },
  { id: 'year', label: 'Yearly', factor: 1 },
  { id: 'y2', label: '2 years', factor: 2 },
  { id: 'y5', label: '5 years', factor: 5 },
  { id: 'y10', label: '10 years', factor: 10 },
  { id: 'y20', label: '20 years', factor: 20 },
  { id: 'y30', label: '30 years', factor: 30 },
];

export const MAX_CATEGORIES = 10;
export const MAX_NAME_LENGTH = 40;

export function periodById(id) {
  return PERIODS.find((p) => p.id === id);
}

/** Parse user input such as "1,200.50" or "$ 1200". Returns 0 for anything unusable. */
export function parseAmount(input) {
  if (typeof input === 'number') return Number.isFinite(input) && input > 0 ? input : 0;
  const cleaned = String(input ?? '').replace(/[^0-9.\-]/g, '');
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Parse a percentage, clamped to 0..100 and rounded to two decimals. */
export function parsePercent(input) {
  const n = Number.parseFloat(String(input ?? '').replace('%', ''));
  if (!Number.isFinite(n)) return 0;
  return round2(Math.min(100, Math.max(0, n)));
}

export function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Income entered for a pay period, converted to a yearly figure. */
export function annualIncome(amount, periodId) {
  const period = periodById(periodId);
  if (!period) return 0;
  return parseAmount(amount) * period.perYear;
}

/** Amounts for each result column for a given share (0..1) of yearly income. */
export function amountsFor(annual, share = 1) {
  const out = {};
  for (const col of COLUMNS) out[col.id] = annual * share * col.factor;
  return out;
}

/** How much of the income has been given a home. */
export function allocation(categories) {
  const total = round2(categories.reduce((sum, c) => sum + c.pct, 0));
  const remaining = round2(100 - total);
  return {
    total,
    remaining,
    over: remaining < 0,
    complete: remaining === 0,
  };
}

/** Add whatever is unallocated to one category. */
export function fillRemaining(categories, id) {
  const { remaining } = allocation(categories);
  if (remaining <= 0) return categories;
  return categories.map((c) => (c.id === id ? { ...c, pct: round2(c.pct + remaining) } : c));
}

/** Percentage of income that a weekly spending estimate represents. */
export function weeklyEstimatePct(weeklyTotal, annual) {
  const weeklyIncome = annual / 52;
  if (!(weeklyIncome > 0) || !(weeklyTotal > 0)) return 0;
  return parsePercent((weeklyTotal / weeklyIncome) * 100);
}

/**
 * Rows for the results tables. Includes an "Unallocated" row when part of the
 * income has not been assigned, so the total always matches the income.
 */
export function buildRows(categories, annual) {
  const rows = categories.map((c) => ({
    id: c.id,
    name: c.name,
    pct: c.pct,
    amounts: amountsFor(annual, c.pct / 100),
  }));
  const { remaining, total } = allocation(categories);
  if (remaining > 0) {
    rows.push({ id: 'unallocated', name: 'Unallocated', pct: remaining, amounts: amountsFor(annual, remaining / 100), muted: true });
  }
  const totalPct = remaining > 0 ? 100 : total;
  return { rows, totals: { pct: totalPct, amounts: amountsFor(annual, totalPct / 100) } };
}

let counter = 0;
export function newId() {
  counter += 1;
  return `c${Date.now().toString(36)}${counter}`;
}

export function cleanName(input) {
  return String(input ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
}
