import { describe, it, expect } from 'vitest';
import { monthlyRepayment, compareOffset, normalizeOffsetInputs, describeMonths, OFFSET_LIMITS } from '../src/lib/offset.js';

describe('monthlyRepayment', () => {
  it('matches the standard loan formula', () => {
    expect(monthlyRepayment(500000, 6, 30)).toBeCloseTo(2997.75, 2);
    expect(monthlyRepayment(300000, 5, 25)).toBeCloseTo(1753.77, 2);
  });
  it('divides evenly at 0%', () => {
    expect(monthlyRepayment(120000, 0, 10)).toBeCloseTo(1000, 6);
  });
  it('is zero with no loan', () => {
    expect(monthlyRepayment(0, 6, 30)).toBe(0);
  });
});

describe('compareOffset', () => {
  const base = { loan: 500000, rate: 6, years: 30, offset: 50000, monthlyAdd: 0 };
  it('without an offset balance, nothing changes', () => {
    const r = compareOffset({ ...base, offset: 0 });
    expect(r.interestSaved).toBeCloseTo(0, 6);
    expect(r.monthsSaved).toBe(0);
    expect(r.monthsWithout).toBe(360);
  });
  it('total interest without an offset matches payments minus loan', () => {
    const r = compareOffset({ ...base, offset: 0 });
    expect(r.interestWithout).toBeCloseTo(r.payment * 360 - 500000, 0);
  });
  it('an offset saves interest and shortens the loan', () => {
    const r = compareOffset(base);
    expect(r.interestSaved).toBeGreaterThan(0);
    expect(r.monthsSaved).toBeGreaterThan(0);
    expect(r.monthsWith).toBeLessThan(360);
  });
  it('a bigger offset saves more', () => {
    const small = compareOffset({ ...base, offset: 20000 });
    const big = compareOffset({ ...base, offset: 100000 });
    expect(big.interestSaved).toBeGreaterThan(small.interestSaved);
  });
  it('adding to the offset each month saves more again', () => {
    const flat = compareOffset(base);
    const adding = compareOffset({ ...base, monthlyAdd: 500 });
    expect(adding.interestSaved).toBeGreaterThan(flat.interestSaved);
  });
  it('an offset equal to the loan means no interest is charged', () => {
    const r = compareOffset({ ...base, offset: 500000 });
    expect(r.interestWith).toBeCloseTo(0, 6);
    expect(r.monthsWith).toBe(Math.ceil(500000 / r.payment));
  });
  it('year-by-year balances end at zero', () => {
    const r = compareOffset(base);
    expect(r.rows.at(-1).balanceWithout).toBe(0);
    expect(r.rows.at(-1).balanceWith).toBe(0);
    expect(r.rows[0].balanceWith).toBeLessThan(r.rows[0].balanceWithout);
  });
  it('handles a 0% rate', () => {
    const r = compareOffset({ ...base, rate: 0 });
    expect(r.interestSaved).toBeCloseTo(0, 6);
  });
});

describe('normalizeOffsetInputs', () => {
  it('applies limits and reads formatted numbers', () => {
    const n = normalizeOffsetInputs({ loan: '$500,000', rate: 99, years: 99, offset: -5, monthlyAdd: 'x' });
    expect(n.loan).toBe(500000);
    expect(n.rate).toBe(OFFSET_LIMITS.maxRate);
    expect(n.years).toBe(OFFSET_LIMITS.maxYears);
    expect(n.offset).toBe(0);
    expect(n.monthlyAdd).toBe(0);
  });
});

describe('describeMonths', () => {
  it('words years and months', () => {
    expect(describeMonths(0)).toBe('0 months');
    expect(describeMonths(13)).toBe('1 year 1 month');
    expect(describeMonths(360)).toBe('30 years');
  });
});
