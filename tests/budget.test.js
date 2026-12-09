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
