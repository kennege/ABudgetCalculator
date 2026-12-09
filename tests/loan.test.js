import { describe, it, expect } from 'vitest';
import { periodRepayment, compareExtra, normalizeLoanInputs, LOAN_LIMITS } from '../src/lib/loan.js';

describe('periodRepayment', () => {
  it('matches the standard formula', () => {
    expect(periodRepayment(300000, 5, 25, 12)).toBeCloseTo(1753.77, 2);
  });
  it('is zero with no loan and even at 0%', () => {
    expect(periodRepayment(0, 5, 25, 12)).toBe(0);
    expect(periodRepayment(120000, 0, 10, 12)).toBeCloseTo(1000, 6);
  });
});

describe('compareExtra', () => {
  const base = { loan: 300000, rate: 5, years: 25, frequency: 'month', extra: 0 };
  it('with no extra, nothing changes and the loan runs its term', () => {
    const r = compareExtra(base);
    expect(r.interestSaved).toBeCloseTo(0, 6);
    expect(r.periodsPlain).toBe(300);
    expect(r.interestPlain).toBeCloseTo(r.repayment * 300 - 300000, 0);
  });
  it('extra repayments save interest and time', () => {
    const r = compareExtra({ ...base, extra: 200 });
    expect(r.interestSaved).toBeGreaterThan(0);
    expect(r.periodsExtra).toBeLessThan(300);
    expect(r.monthsSaved).toBeGreaterThan(0);
    expect(r.repaymentWithExtra).toBeCloseTo(r.repayment + 200, 6);
  });
  it('more extra saves more', () => {
    expect(compareExtra({ ...base, extra: 500 }).interestSaved).toBeGreaterThan(compareExtra({ ...base, extra: 100 }).interestSaved);
  });
  it('year rows end at zero', () => {
    const r = compareExtra({ ...base, extra: 200 });
    expect(r.rows.at(-1).balancePlain).toBe(0);
    expect(r.rows.at(-1).balanceExtra).toBe(0);
  });
  it.each([['fortnight', 26], ['week', 52]])('works %sly', (frequency, perYear) => {
    const r = compareExtra({ ...base, frequency });
    expect(r.perYear).toBe(perYear);
    expect(r.periodsPlain).toBe(25 * perYear);
  });
});

describe('normalizeLoanInputs', () => {
  it('applies limits, formats and bad frequency', () => {
    const n = normalizeLoanInputs({ loan: '$300,000', rate: 99, years: 99, frequency: 'hourly', extra: -4 });
    expect(n.loan).toBe(300000);
    expect(n.rate).toBe(LOAN_LIMITS.maxRate);
    expect(n.years).toBe(LOAN_LIMITS.maxYears);
    expect(n.frequency).toBe('month');
    expect(n.extra).toBe(0);
  });
});
