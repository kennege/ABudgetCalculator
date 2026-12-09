// A sample income shown to first-time visitors so they see results before typing.

const EXAMPLE_MONTHLY = {
  JPY: 300000, KRW: 3000000, IDR: 8000000, INR: 60000, THB: 40000, PHP: 30000,
  MXN: 25000, ZAR: 30000, CNY: 12000, SEK: 35000, NOK: 40000, DKK: 30000,
  HKD: 30000, BRL: 6000,
};

export const DEFAULT_EXAMPLE_MONTHLY = 4000;

/** A typical take-home pay per month in the given currency. */
export function exampleMonthlyIncome(currency) {
  return EXAMPLE_MONTHLY[currency] ?? DEFAULT_EXAMPLE_MONTHLY;
}
