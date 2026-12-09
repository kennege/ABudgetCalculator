// Compound interest projection. Interest is added once a year; money paid in
// during a year starts earning from the following year.

export const FREQUENCIES = [
  { id: 'year', label: 'Annually', perYear: 1 },
  { id: 'month', label: 'Monthly', perYear: 12 },
  { id: 'fortnight', label: 'Fortnightly', perYear: 26 },
  { id: 'week', label: 'Weekly', perYear: 52 },
  { id: 'day', label: 'Daily', perYear: 365 },
];

export const LIMITS = { maxYears: 50, maxRate: 20 };

export const DEFAULTS = { initial: 10000, deposit: 1000, frequency: 'month', years: 10, rate: 5 };

const num = (v, fallback = 0) => {
  const n = Number.parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};

/** Turn raw form values into safe numbers within the allowed limits. */
export function normalizeInputs(raw) {
  const frequency = FREQUENCIES.some((f) => f.id === raw.frequency) ? raw.frequency : DEFAULTS.frequency;
  return {
    initial: Math.max(0, num(raw.initial)),
    deposit: Math.max(0, num(raw.deposit)),
    frequency,
    years: Math.min(LIMITS.maxYears, Math.max(1, Math.round(num(raw.years, DEFAULTS.years)))),
    rate: Math.min(LIMITS.maxRate, Math.max(0, num(raw.rate, DEFAULTS.rate))),
  };
}

/** One entry per year: cumulative deposits (excluding the initial deposit), interest earned and the balance. */
export function projectGrowth(raw) {
  const { initial, deposit, frequency, years, rate } = normalizeInputs(raw);
  const perYear = FREQUENCIES.find((f) => f.id === frequency).perYear;
  const yearlyDeposit = deposit * perYear;
  const out = [];
  let balance = initial;
  for (let year = 1; year <= years; year += 1) {
    balance = balance * (1 + rate / 100) + yearlyDeposit;
    const deposits = yearlyDeposit * year;
    out.push({ year, deposits, interest: balance - deposits - initial, total: balance });
  }
  return out;
}
