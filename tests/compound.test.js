import { describe, it, expect } from 'vitest';
import { projectGrowth, normalizeInputs, LIMITS, DEFAULTS } from '../src/lib/compound.js';

describe('projectGrowth', () => {
  const base = { initial: 10000, deposit: 1000, frequency: 'month', years: 10, rate: 5 };

  it('returns one entry per year', () => {
    const out = projectGrowth(base);
    expect(out).toHaveLength(10);
    expect(out[0].year).toBe(1);
    expect(out[9].year).toBe(10);
  });
  it('matches hand-worked figures', () => {
    const out = projectGrowth(base);
    expect(out[0].total).toBeCloseTo(22500, 2); // 10000 * 1.05 + 12000
    expect(out[1].total).toBeCloseTo(35625, 2); // 22500 * 1.05 + 12000
    expect(out[0].deposits).toBe(12000);
    expect(out[0].interest).toBeCloseTo(500, 2);
  });
  it('balance equals initial + deposits + interest every year', () => {
    for (const y of projectGrowth(base)) {
      expect(y.total).toBeCloseTo(10000 + y.deposits + y.interest, 6);
    }
  });
  it('earns no interest at 0%', () => {
    const out = projectGrowth({ ...base, rate: 0 });
    expect(out[9].interest).toBeCloseTo(0, 6);
    expect(out[9].total).toBeCloseTo(10000 + 120000, 6);
  });
  it('works with no deposits', () => {
    const out = projectGrowth({ ...base, deposit: 0, years: 2 });
    expect(out[1].total).toBeCloseTo(10000 * 1.05 * 1.05, 6);
    expect(out[1].deposits).toBe(0);
  });
  it.each([
    ['year', 1], ['month', 12], ['fortnight', 26], ['week', 52], ['day', 365],
  ])('uses %s deposits correctly', (frequency, perYear) => {
    const out = projectGrowth({ initial: 0, deposit: 10, frequency, years: 1, rate: 0 });
    expect(out[0].total).toBe(10 * perYear);
  });
});

describe('normalizeInputs', () => {
  it('applies the documented limits', () => {
    const n = normalizeInputs({ initial: -5, deposit: '-1', years: 999, rate: 99, frequency: 'month' });
    expect(n.initial).toBe(0);
    expect(n.deposit).toBe(0);
    expect(n.years).toBe(LIMITS.maxYears);
    expect(n.rate).toBe(LIMITS.maxRate);
  });
  it('rounds years and enforces a minimum of one', () => {
    expect(normalizeInputs({ years: '0' }).years).toBe(1);
    expect(normalizeInputs({ years: '7.6' }).years).toBe(8);
  });
  it('falls back to defaults for junk', () => {
    const n = normalizeInputs({ years: 'abc', rate: '', frequency: 'hourly' });
    expect(n.years).toBe(DEFAULTS.years);
    expect(n.rate).toBe(DEFAULTS.rate);
    expect(n.frequency).toBe(DEFAULTS.frequency);
  });
  it('reads formatted numbers', () => {
    expect(normalizeInputs({ initial: '$10,000' }).initial).toBe(10000);
  });
});
