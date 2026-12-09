// Keeps the budget in the browser so nothing leaves the visitor's device.

import { PERIODS, MAX_CATEGORIES, DEFAULT_GROWTH, cleanName, parseAmount, parsePercent, newId, sanitizeGrowth } from './budget.js';
import { DEFAULT_CURRENCY, isSupportedCurrency } from './currency.js';

export const STORAGE_KEY = 'abc:v2';
export const CURRENCY_KEY = 'abc:currency';

export function defaultState(currency = DEFAULT_CURRENCY) {
  return {
    income: '',
    period: 'fortnight',
    currency,
    growth: { ...DEFAULT_GROWTH },
    categories: [
      { id: newId(), name: 'Needs', pct: 50 },
      { id: newId(), name: 'Wants', pct: 30 },
      { id: newId(), name: 'Savings', pct: 20 },
    ],
  };
}

/** Accept only well-formed saved data; anything else falls back to defaults. */
export function sanitizeState(raw, fallbackCurrency = DEFAULT_CURRENCY) {
  const base = defaultState(fallbackCurrency);
  if (!raw || typeof raw !== 'object') return base;
  const period = PERIODS.some((p) => p.id === raw.period) ? raw.period : base.period;
  const currency = isSupportedCurrency(raw.currency) ? raw.currency : fallbackCurrency;
  const income = parseAmount(raw.income) > 0 ? String(parseAmount(raw.income)) : '';
  let categories = base.categories;
  if (Array.isArray(raw.categories)) {
    categories = raw.categories
      .map((c) => ({ id: newId(), name: cleanName(c?.name), pct: parsePercent(c?.pct) }))
      .filter((c) => c.name)
      .slice(0, MAX_CATEGORIES);
  }
  return { income, period, currency, categories, growth: sanitizeGrowth(raw.growth) };
}

export function loadState(storage, fallbackCurrency = DEFAULT_CURRENCY) {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    return sanitizeState(text ? JSON.parse(text) : null, loadCurrency(storage, fallbackCurrency));
  } catch {
    return defaultState(fallbackCurrency);
  }
}

export function saveState(storage, state) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    storage?.setItem(CURRENCY_KEY, state.currency);
  } catch {
    /* storage can be full or blocked; the app still works without it */
  }
}

export function loadCurrency(storage, fallback = DEFAULT_CURRENCY) {
  try {
    const c = storage?.getItem(CURRENCY_KEY);
    return isSupportedCurrency(c) ? c : fallback;
  } catch {
    return fallback;
  }
}

export function saveCurrency(storage, code) {
  try {
    storage?.setItem(CURRENCY_KEY, code);
  } catch {
    /* ignore */
  }
}
