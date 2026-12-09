import { describe, it, expect } from 'vitest';
import { sanitizeState, loadState, saveState, defaultState, loadCurrency, STORAGE_KEY, CURRENCY_KEY } from '../src/lib/storage.js';
import { MAX_CATEGORIES } from '../src/lib/budget.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}

describe('sanitizeState', () => {
  it('returns defaults for missing or invalid data', () => {
    expect(sanitizeState(null).period).toBe('fortnight');
    expect(sanitizeState('hello').categories.length).toBeGreaterThan(0);
  });
  it('keeps valid values', () => {
    const s = sanitizeState({ income: '2500', period: 'month', currency: 'AUD', categories: [{ name: 'Rent', pct: 40 }] });
    expect(s).toMatchObject({ income: '2500', period: 'month', currency: 'AUD' });
    expect(s.categories).toHaveLength(1);
    expect(s.categories[0]).toMatchObject({ name: 'Rent', pct: 40 });
    expect(s.categories[0].id).toBeTruthy();
  });
  it('rejects bad periods and currencies', () => {
    const s = sanitizeState({ period: 'hour', currency: 'ZZZ' }, 'EUR');
    expect(s.period).toBe('fortnight');
    expect(s.currency).toBe('EUR');
  });
  it('cleans categories', () => {
    const s = sanitizeState({ categories: [{ name: '  ', pct: 10 }, { name: ' A  b ', pct: 500 }, null] });
    expect(s.categories).toHaveLength(1);
    expect(s.categories[0]).toMatchObject({ name: 'A b', pct: 100 });
  });
  it('limits the number of categories', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ name: `C${i}`, pct: 1 }));
    expect(sanitizeState({ categories: many }).categories).toHaveLength(MAX_CATEGORIES);
  });
  it('drops an unusable income', () => {
    expect(sanitizeState({ income: 'abc' }).income).toBe('');
    expect(sanitizeState({ income: -4 }).income).toBe('');
  });
});

describe('load and save', () => {
  it('round-trips a budget', () => {
    const storage = fakeStorage();
    const state = { ...defaultState('AUD'), income: '3000', period: 'week' };
    saveState(storage, state);
    const loaded = loadState(storage);
    expect(loaded.income).toBe('3000');
    expect(loaded.period).toBe('week');
    expect(loaded.currency).toBe('AUD');
    expect(loaded.categories.map((c) => c.name)).toEqual(state.categories.map((c) => c.name));
  });
  it('survives corrupt JSON', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: '{not json' });
    expect(loadState(storage).period).toBe('fortnight');
  });
  it('survives storage that throws', () => {
    const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    expect(() => saveState(broken, defaultState())).not.toThrow();
    expect(loadState(broken).categories.length).toBeGreaterThan(0);
  });
  it('works with no storage at all', () => {
    expect(loadState(undefined).period).toBe('fortnight');
  });
  it('remembers the currency separately', () => {
    const storage = fakeStorage({ [CURRENCY_KEY]: 'CAD' });
    expect(loadCurrency(storage)).toBe('CAD');
    expect(loadCurrency(fakeStorage({ [CURRENCY_KEY]: 'nope' }), 'USD')).toBe('USD');
  });
});

describe('growth settings', () => {
  it('defaults to no growth', () => {
    expect(defaultState().growth).toEqual({ payRise: 0, inflation: 0, real: false });
  });
  it('keeps valid settings and cleans bad ones', () => {
    expect(sanitizeState({ growth: { payRise: 3, inflation: 2.5, real: true } }).growth).toEqual({ payRise: 3, inflation: 2.5, real: true });
    expect(sanitizeState({ growth: { payRise: 'x', inflation: 500 } }).growth).toEqual({ payRise: 0, inflation: 20, real: false });
  });
  it('treats old saved data without growth as no growth', () => {
    expect(sanitizeState({ income: '100', period: 'week', currency: 'USD', categories: [] }).growth.payRise).toBe(0);
  });
});
