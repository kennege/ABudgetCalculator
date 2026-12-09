// Currency list, locale detection and money formatting.

export const CURRENCIES = [
  { code: 'AUD', name: 'Australian dollar' },
  { code: 'USD', name: 'US dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British pound' },
  { code: 'CAD', name: 'Canadian dollar' },
  { code: 'NZD', name: 'New Zealand dollar' },
  { code: 'JPY', name: 'Japanese yen' },
  { code: 'CNY', name: 'Chinese yuan' },
  { code: 'INR', name: 'Indian rupee' },
  { code: 'SGD', name: 'Singapore dollar' },
  { code: 'HKD', name: 'Hong Kong dollar' },
  { code: 'CHF', name: 'Swiss franc' },
  { code: 'SEK', name: 'Swedish krona' },
  { code: 'NOK', name: 'Norwegian krone' },
  { code: 'DKK', name: 'Danish krone' },
  { code: 'ZAR', name: 'South African rand' },
  { code: 'BRL', name: 'Brazilian real' },
  { code: 'MXN', name: 'Mexican peso' },
  { code: 'THB', name: 'Thai baht' },
  { code: 'IDR', name: 'Indonesian rupiah' },
  { code: 'PHP', name: 'Philippine peso' },
  { code: 'KRW', name: 'South Korean won' },
];

export const DEFAULT_CURRENCY = 'USD';

const REGION_TO_CURRENCY = {
  AU: 'AUD', US: 'USD', GB: 'GBP', CA: 'CAD', NZ: 'NZD', JP: 'JPY', CN: 'CNY',
  IN: 'INR', SG: 'SGD', HK: 'HKD', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK',
  ZA: 'ZAR', BR: 'BRL', MX: 'MXN', TH: 'THB', ID: 'IDR', PH: 'PHP', KR: 'KRW',
  DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', IE: 'EUR', PT: 'EUR',
  AT: 'EUR', BE: 'EUR', FI: 'EUR', GR: 'EUR',
};

export function isSupportedCurrency(code) {
  return CURRENCIES.some((c) => c.code === code);
}

/** Pick a sensible default currency from a locale tag such as "en-AU". */
export function currencyForLocale(locale) {
  const region = /[-_]([A-Za-z]{2})\b/.exec(locale || '')?.[1]?.toUpperCase();
  return REGION_TO_CURRENCY[region] ?? DEFAULT_CURRENCY;
}

const formatters = new Map();

function formatterFor(currency, decimals, locale) {
  const key = `${locale}|${currency}|${decimals}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    formatters.set(key, f);
  }
  return f;
}

/**
 * Format an amount of money. `decimals` defaults to the currency's own
 * convention (for example 0 for yen); pass a number to force it.
 */
export function formatMoney(value, currency = DEFAULT_CURRENCY, { decimals, locale } = {}) {
  const safe = Number.isFinite(value) ? value : 0;
  const loc = locale ?? (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
  const d = decimals ?? new Intl.NumberFormat(loc, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  return formatterFor(currency, d, loc).format(safe);
}

/** Currency symbol only, for input prefixes. */
export function currencySymbol(currency, locale) {
  const loc = locale ?? (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
  const part = new Intl.NumberFormat(loc, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
    .find((p) => p.type === 'currency');
  return part ? part.value : currency;
}

/** Number of decimal places the currency uses (0 for yen, 2 for most). */
export function currencyDecimals(currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
}
