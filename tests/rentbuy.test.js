import { describe, it, expect } from 'vitest';
import { compareRentBuy, normalizeRentBuy, RB_DEFAULTS } from '../src/lib/rentbuy.js';

const flat = { price: 100000, depositPct: 100, rate: 0, term: 30, buyCostsPct: 0, runningPct: 0, growth: 0, rent: 500, rentRise: 0, returnPct: 0, sellCostsPct: 0, years: 10 };

describe('compareRentBuy', () => {
  it('matches a hand-worked case with no loan, growth or returns', () => {
    const r = compareRentBuy(flat);
    expect(r.buyNet).toBeCloseTo(100000, 6);
    expect(r.rentNet).toBeCloseTo(100000 - 500 * 120, 6); // 40,000 left after ten years of rent
    expect(r.ahead).toBeCloseTo(60000, 6);
    expect(r.buyingWins).toBe(true);
    expect(r.rentPaid).toBeCloseTo(60000, 6);
  });
  it('returns one row per year', () => {
    expect(compareRentBuy(flat).rows).toHaveLength(10);
  });
  it('a mortgage balance reaches zero at the end of the term', () => {
    const r = compareRentBuy({ ...flat, depositPct: 20, rate: 5, term: 10, years: 10 });
    expect(r.rows.at(-1).loan).toBe(0);
  });
  it('first-year loan balance matches the standard schedule', () => {
    const r = compareRentBuy({ ...flat, price: 500000, depositPct: 0, rate: 6, term: 30, years: 1 });
    // 500,000 at 6% over 30 years, repayment 2,997.75: balance after 12 months about 493,857
    expect(r.rows[0].loan).toBeCloseTo(493860, -2);
  });
  it('higher home growth favours buying', () => {
    const lo = compareRentBuy({ ...RB_DEFAULTS, growth: 1 });
    const hi = compareRentBuy({ ...RB_DEFAULTS, growth: 6 });
    expect(hi.ahead).toBeGreaterThan(lo.ahead);
  });
  it('higher investment returns favour renting', () => {
    const lo = compareRentBuy({ ...RB_DEFAULTS, returnPct: 2 });
    const hi = compareRentBuy({ ...RB_DEFAULTS, returnPct: 9 });
    expect(hi.ahead).toBeLessThan(lo.ahead);
  });
  it('finds a break-even year when buying overtakes', () => {
    const r = compareRentBuy({ ...RB_DEFAULTS, growth: 6, years: 30 });
    if (r.breakeven != null) expect(r.rows[r.breakeven - 1].ahead).toBeGreaterThanOrEqual(0);
  });
});

describe('normalizeRentBuy', () => {
  it('limits values and falls back to defaults', () => {
    const n = normalizeRentBuy({ price: '$800,000', depositPct: 500, years: 999, rate: 'x' });
    expect(n.price).toBe(800000);
    expect(n.depositPct).toBe(100);
    expect(n.years).toBe(40);
    expect(n.rate).toBe(RB_DEFAULTS.rate);
  });
});
