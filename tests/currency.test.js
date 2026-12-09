import { describe, it, expect } from 'vitest';
import { formatMoney, currencyForLocale, isSupportedCurrency, currencySymbol, CURRENCIES, DEFAULT_CURRENCY } from '../src/lib/currency.js';

describe('formatMoney', () => {
  it('formats with the right symbol and grouping', () => {
    expect(formatMoney(1234.5, 'USD', { locale: 'en-US' })).toBe('$1,234.50');
    expect(formatMoney(1234.5, 'GBP', { locale: 'en-GB' })).toBe('£1,234.50');
  });
  it('uses zero decimals for yen by default', () => {
    expect(formatMoney(1234.5, 'JPY', { locale: 'en-US' })).toBe('¥1,235');
  });
  it('lets the caller force decimals', () => {
    expect(formatMoney(1234.5, 'USD', { locale: 'en-US', decimals: 0 })).toBe('$1,235');
  });
  it('treats non-finite values as zero', () => {
    expect(formatMoney(NaN, 'USD', { locale: 'en-US' })).toBe('$0.00');
  });
  it('formats every supported currency without throwing', () => {
    for (const c of CURRENCIES) expect(() => formatMoney(10, c.code, { locale: 'en-US' })).not.toThrow();
  });
});

describe('currency detection', () => {
  it('maps regions to currencies', () => {
    expect(currencyForLocale('en-AU')).toBe('AUD');
    expect(currencyForLocale('en-GB')).toBe('GBP');
    expect(currencyForLocale('de-DE')).toBe('EUR');
    expect(currencyForLocale('en_NZ')).toBe('NZD');
  });
  it('falls back to the default', () => {
    expect(currencyForLocale('en')).toBe(DEFAULT_CURRENCY);
    expect(currencyForLocale('')).toBe(DEFAULT_CURRENCY);
    expect(currencyForLocale(undefined)).toBe(DEFAULT_CURRENCY);
  });
  it('validates codes', () => {
    expect(isSupportedCurrency('AUD')).toBe(true);
    expect(isSupportedCurrency('XXX')).toBe(false);
  });
  it('returns a symbol', () => {
    expect(currencySymbol('USD', 'en-US')).toBe('$');
  });
  it('has no duplicate codes', () => {
    expect(new Set(CURRENCIES.map((c) => c.code)).size).toBe(CURRENCIES.length);
  });
});

import { currencyDecimals } from '../src/lib/currency.js';
describe('currencyDecimals', () => {
  it('uses the right number of decimals', () => {
    expect(currencyDecimals('USD')).toBe(2);
    expect(currencyDecimals('JPY')).toBe(0);
    expect(currencyDecimals('KRW')).toBe(0);
  });
});
