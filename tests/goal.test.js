import { describe, it, expect } from 'vitest';
import { requiredDeposit, yearsToReach } from '../src/lib/goal.js';
import { projectGrowth } from '../src/lib/compound.js';

describe('requiredDeposit', () => {
  it('splits the goal evenly at 0% interest', () => {
    const r = requiredDeposit({ goal: 120000, initial: 0, years: 10, rate: 0, frequency: 'month' });
    expect(r.perYear).toBeCloseTo(12000, 6);
    expect(r.perPeriod).toBeCloseTo(1000, 6);
  });
  it('reaches the goal when the answer is fed back into the projection', () => {
    const input = { goal: 50000, initial: 5000, years: 5, rate: 4, frequency: 'fortnight' };
    const r = requiredDeposit(input);
    const final = projectGrowth({ ...input, deposit: r.perPeriod }).at(-1).total;
    expect(final).toBeCloseTo(50000, 4);
  });
  it('needs nothing when the starting balance already gets there', () => {
    const r = requiredDeposit({ goal: 10000, initial: 9000, years: 10, rate: 5, frequency: 'month' });
    expect(r.alreadyThere).toBe(true);
    expect(r.perPeriod).toBe(0);
  });
  it('needs less with more time or more interest', () => {
    const base = { goal: 50000, initial: 0, years: 5, rate: 3, frequency: 'month' };
    expect(requiredDeposit({ ...base, years: 10 }).perPeriod).toBeLessThan(requiredDeposit(base).perPeriod);
    expect(requiredDeposit({ ...base, rate: 6 }).perPeriod).toBeLessThan(requiredDeposit(base).perPeriod);
  });
  it('reports interest as the part of the goal you do not pay in', () => {
    const r = requiredDeposit({ goal: 50000, initial: 0, years: 10, rate: 5, frequency: 'month' });
    expect(r.paidIn + r.interest).toBeCloseTo(50000, 6);
  });
  it('handles an empty goal', () => {
    const r = requiredDeposit({ goal: '', initial: 0, years: 5, rate: 4, frequency: 'month' });
    expect(r.perPeriod).toBe(0);
  });
});

describe('yearsToReach', () => {
  it('finds the first year the goal is reached', () => {
    expect(yearsToReach({ goal: 24000, initial: 0, deposit: 1000, frequency: 'month', rate: 0 })).toBe(2);
  });
  it('is 0 when already there', () => {
    expect(yearsToReach({ goal: 1000, initial: 5000, deposit: 0, frequency: 'month', rate: 0 })).toBe(0);
  });
  it('returns null when it takes more than 50 years', () => {
    expect(yearsToReach({ goal: 1e9, initial: 0, deposit: 10, frequency: 'month', rate: 0 })).toBeNull();
  });
  it('returns null with no goal', () => {
    expect(yearsToReach({ goal: 0, initial: 0, deposit: 10, frequency: 'month', rate: 0 })).toBeNull();
  });
});
