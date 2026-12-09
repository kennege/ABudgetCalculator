import { describe, it, expect } from 'vitest';
import {
  annualIncome, amountsFor, allocation, fillRemaining, weeklyEstimatePct, buildRows,
  parseAmount, parsePercent, round2, cleanName, COLUMNS, PERIODS,
} from '../src/lib/budget.js';

describe('parseAmount', () => {
  it('reads plain and formatted numbers', () => {
    expect(parseAmount('2000')).toBe(2000);
    expect(parseAmount('$1,234.50')).toBe(1234.5);
    expect(parseAmount(75)).toBe(75);
  });
  it('treats junk, empty and negative input as zero', () => {
    expect(parseAmount('')).toBe(0);
    expect(parseAmount('abc')).toBe(0);
    expect(parseAmount('-5')).toBe(0);
    expect(parseAmount(null)).toBe(0);
    expect(parseAmount(NaN)).toBe(0);
  });
});

describe('parsePercent', () => {
  it('clamps to 0..100 and rounds to two decimals', () => {
    expect(parsePercent('12.345')).toBe(12.35);
    expect(parsePercent('150')).toBe(100);
    expect(parsePercent('-4')).toBe(0);
    expect(parsePercent('25%')).toBe(25);
    expect(parsePercent('nope')).toBe(0);
  });
});

describe('annualIncome', () => {
  it.each([
    ['year', 1], ['month', 12], ['fortnight', 26], ['week', 52], ['day', 365],
  ])('converts %s pay to a yearly figure', (period, perYear) => {
    expect(annualIncome(100, period)).toBe(100 * perYear);
  });
  it('returns 0 for an unknown period or empty amount', () => {
    expect(annualIncome(100, 'decade')).toBe(0);
    expect(annualIncome('', 'month')).toBe(0);
  });
  it('lists every period once', () => {
    expect(new Set(PERIODS.map((p) => p.id)).size).toBe(PERIODS.length);
  });
});

describe('amountsFor', () => {
  it('splits a yearly figure across all columns', () => {
    const a = amountsFor(52000);
    expect(a.year).toBe(52000);
    expect(a.week).toBe(1000);
    expect(a.fortnight).toBe(2000);
    expect(a.y30).toBe(1560000);
    expect(a.month).toBeCloseTo(4333.33, 2);
    expect(a.day).toBeCloseTo(142.47, 2);
    expect(Object.keys(a)).toHaveLength(COLUMNS.length);
  });
  it('applies a share of the income', () => {
    expect(amountsFor(52000, 0.4).week).toBe(400);
  });
});

describe('allocation', () => {
  it('reports totals and what is left', () => {
    expect(allocation([{ pct: 50 }, { pct: 30 }])).toEqual({ total: 80, remaining: 20, over: false, complete: false });
  });
  it('flags a complete budget', () => {
    expect(allocation([{ pct: 60 }, { pct: 40 }]).complete).toBe(true);
  });
  it('flags an over-allocated budget', () => {
    const a = allocation([{ pct: 70 }, { pct: 40 }]);
    expect(a.over).toBe(true);
    expect(a.remaining).toBe(-10);
  });
  it('avoids floating point drift', () => {
    expect(allocation([{ pct: 33.33 }, { pct: 33.33 }, { pct: 33.34 }]).complete).toBe(true);
    expect(allocation([{ pct: 0.1 }, { pct: 0.2 }]).total).toBe(0.3);
  });
  it('handles an empty list', () => {
    expect(allocation([]).remaining).toBe(100);
  });
});

describe('fillRemaining', () => {
  const cats = [{ id: 'a', name: 'A', pct: 50 }, { id: 'b', name: 'B', pct: 30 }];
  it('adds the unallocated share to one category', () => {
    expect(fillRemaining(cats, 'b')).toEqual([{ id: 'a', name: 'A', pct: 50 }, { id: 'b', name: 'B', pct: 50 }]);
  });
  it('does nothing when there is nothing left', () => {
    const full = [{ id: 'a', name: 'A', pct: 100 }];
    expect(fillRemaining(full, 'a')).toBe(full);
  });
  it('does not mutate its input', () => {
    fillRemaining(cats, 'a');
    expect(cats[0].pct).toBe(50);
  });
});

describe('weeklyEstimatePct', () => {
  it('turns weekly spending into a share of weekly income', () => {
    expect(weeklyEstimatePct(400, 52000)).toBe(40);
    expect(weeklyEstimatePct(150, 52000)).toBe(15);
  });
  it('returns 0 without income or spending', () => {
    expect(weeklyEstimatePct(400, 0)).toBe(0);
    expect(weeklyEstimatePct(0, 52000)).toBe(0);
  });
  it('caps at 100', () => {
    expect(weeklyEstimatePct(5000, 52000)).toBe(100);
  });
});

describe('buildRows', () => {
  const cats = [{ id: 'a', name: 'Basics', pct: 40 }, { id: 'b', name: 'Fun', pct: 20 }];
  it('adds an unallocated row so totals match the income', () => {
    const { rows, totals } = buildRows(cats, 52000);
    expect(rows.map((r) => r.name)).toEqual(['Basics', 'Fun', 'Unallocated']);
    expect(rows[2].pct).toBe(40);
    expect(totals.pct).toBe(100);
    expect(totals.amounts.year).toBe(52000);
  });
  it('has no unallocated row for a complete budget', () => {
    const { rows } = buildRows([{ id: 'a', name: 'All', pct: 100 }], 1000);
    expect(rows).toHaveLength(1);
  });
  it('totals only what is allocated when over 100%', () => {
    const { totals } = buildRows([{ id: 'a', name: 'A', pct: 80 }, { id: 'b', name: 'B', pct: 40 }], 1000);
    expect(totals.pct).toBe(120);
    expect(totals.amounts.year).toBe(1200);
  });
  it('gives zero amounts when there is no income', () => {
    expect(buildRows(cats, 0).rows[0].amounts.year).toBe(0);
  });
});

describe('helpers', () => {
  it('round2 rounds to cents', () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(2.5)).toBe(2.5);
  });
  it('cleanName trims, collapses spaces and limits length', () => {
    expect(cleanName('  House   deposit ')).toBe('House deposit');
    expect(cleanName('x'.repeat(100))).toHaveLength(40);
    expect(cleanName(undefined)).toBe('');
  });
});

import { splitAmount, horizonFactor, cumulativeFactor, sanitizeGrowth, growthActive, DEFAULT_GROWTH } from '../src/lib/budget.js';

describe('growth', () => {
  it('leaves figures unchanged by default', () => {
    expect(horizonFactor(30)).toBe(30);
    expect(amountsFor(52000).y30).toBe(1560000);
  });
  it('adds up pay rises over time', () => {
    // 1 + 1.1 + 1.21 = 3.31 years of income after 3 years of 10% rises
    expect(horizonFactor(3, { payRise: 10, inflation: 0, real: false })).toBeCloseTo(3.31, 6);
  });
  it('converts to todays dollars using inflation', () => {
    const f = horizonFactor(2, { payRise: 0, inflation: 10, real: true });
    expect(f).toBeCloseTo(1 + 1 / 1.1, 6);
  });
  it('treats equal pay rise and inflation as flat in real terms', () => {
    expect(horizonFactor(10, { payRise: 3, inflation: 3, real: true })).toBeCloseTo(10, 6);
  });
  it('ignores inflation when not showing todays dollars', () => {
    expect(horizonFactor(5, { payRise: 0, inflation: 8, real: false })).toBe(5);
  });
  it('does not change per-period columns', () => {
    const a = amountsFor(52000, 1, { payRise: 10, inflation: 5, real: true });
    expect(a.week).toBe(1000);
    expect(a.year).toBe(52000);
    expect(a.y5).not.toBe(260000);
  });
  it('flows through buildRows', () => {
    const g = { payRise: 5, inflation: 0, real: false };
    const { rows, totals } = buildRows([{ id: 'a', name: 'A', pct: 100 }], 1000, g);
    expect(rows[0].amounts.y2).toBeCloseTo(2050, 6);
    expect(totals.amounts.y2).toBeCloseTo(2050, 6);
  });
  it('cumulativeFactor handles zero rate', () => {
    expect(cumulativeFactor(7, 0)).toBe(7);
  });
  it('sanitizes growth settings', () => {
    expect(sanitizeGrowth({ payRise: '3', inflation: 99, real: 'yes' })).toEqual({ payRise: 3, inflation: 20, real: false });
    expect(sanitizeGrowth(undefined)).toEqual(DEFAULT_GROWTH);
    expect(sanitizeGrowth({ payRise: -4, real: true }).payRise).toBe(0);
  });
  it('knows when growth is active', () => {
    expect(growthActive(DEFAULT_GROWTH)).toBe(false);
    expect(growthActive({ payRise: 1, inflation: 0, real: false })).toBe(true);
  });
});

describe('splitAmount', () => {
  it('adds up exactly even when shares do not divide evenly', () => {
    const parts = splitAmount(100, [33.33, 33.33, 33.34]);
    expect(Math.round(parts.reduce((a, b) => a + b, 0) * 100) / 100).toBe(100);
  });
  it('hands the spare cent to the largest remainder', () => {
    expect(splitAmount(1000.01, [50, 50])).toEqual([500.01, 500]);
  });
  it('works with whole-unit currencies', () => {
    const parts = splitAmount(1001, [50, 50], 0);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(1001);
    expect(parts.every(Number.isInteger)).toBe(true);
  });
  it('only splits the assigned share when under 100%', () => {
    const parts = splitAmount(1000, [30, 20]);
    expect(parts).toEqual([300, 200]);
  });
  it('handles zero totals and empty lists', () => {
    expect(splitAmount(0, [50, 50])).toEqual([0, 0]);
    expect(splitAmount(100, [])).toEqual([]);
  });
});
