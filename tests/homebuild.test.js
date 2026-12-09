import { describe, it, expect } from 'vitest';
import { estimateBuild, normalizeBuildInputs, BUILD_LINES, BUILD_LIMITS } from '../src/lib/homebuild.js';

describe('estimateBuild', () => {
  const base = { area: 200, rate: 3000, quote: '', contingency: 10, lines: Object.fromEntries(BUILD_LINES.map((l) => [l.id, 10000])) };
  it('adds construction, extras and contingency', () => {
    const r = estimateBuild(base);
    expect(r.items[0].amount).toBe(600000);
    expect(r.subtotal).toBe(600000 + 6 * 10000);
    expect(r.contingency).toBeCloseTo(66000, 6);
    expect(r.total).toBeCloseTo(726000, 6);
    expect(r.perArea).toBeCloseTo(3630, 6);
    expect(r.outsideContract).toBeCloseTo(126000, 6);
  });
  it('uses a builder quote instead of area times rate', () => {
    const r = estimateBuild({ ...base, quote: '$550,000' });
    expect(r.usingQuote).toBe(true);
    expect(r.items[0].amount).toBe(550000);
    expect(r.subtotal).toBe(610000);
  });
  it('shares add up to 100%', () => {
    const r = estimateBuild(base);
    const sum = r.items.reduce((s, i) => s + i.share, 0) + (r.contingency / r.total) * 100;
    expect(sum).toBeCloseTo(100, 6);
  });
  it('works with zero contingency', () => {
    const r = estimateBuild({ ...base, contingency: 0 });
    expect(r.total).toBe(r.subtotal);
  });
  it('does not divide by zero with no floor area', () => {
    expect(estimateBuild({ ...base, area: 0 }).perArea).toBe(0);
  });
});

describe('normalizeBuildInputs', () => {
  it('limits contingency, clamps negatives and falls back to placeholders', () => {
    const n = normalizeBuildInputs({ area: -1, rate: 'x', contingency: 999, lines: { siteworks: -5 } });
    expect(n.area).toBe(0);
    expect(n.rate).toBe(3200);
    expect(n.contingency).toBe(BUILD_LIMITS.maxContingency);
    expect(n.lines.siteworks).toBe(0);
    expect(n.lines.design).toBe(20000);
  });
});
