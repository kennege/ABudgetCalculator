// Mortgage offset maths. Interest is worked out monthly on (loan balance minus offset balance).
// The repayment is held at the normal repayment for the loan with no offset, so the offset
// shows up as a loan that finishes sooner and costs less interest. Real lenders usually
// work interest out daily, so their figures will differ slightly.

export const OFFSET_LIMITS = { maxYears: 40, maxRate: 20 };
export const OFFSET_DEFAULTS = { loan: 500000, rate: 6, years: 30, offset: 50000, monthlyAdd: 0 };

const num = (v, fallback = 0) => {
  const n = Number.parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};

export function normalizeOffsetInputs(raw) {
  return {
    loan: Math.max(0, num(raw.loan)),
    rate: Math.min(OFFSET_LIMITS.maxRate, Math.max(0, num(raw.rate, OFFSET_DEFAULTS.rate))),
    years: Math.min(OFFSET_LIMITS.maxYears, Math.max(1, Math.round(num(raw.years, OFFSET_DEFAULTS.years)))),
    offset: Math.max(0, num(raw.offset)),
    monthlyAdd: Math.max(0, num(raw.monthlyAdd)),
  };
}

/** Standard monthly repayment for a loan over `years` at a yearly `rate` (percent). */
export function monthlyRepayment(loan, rate, years) {
  const n = years * 12;
  const r = rate / 100 / 12;
  if (loan <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - (1 + r) ** -n);
}

function run({ loan, rate, years, offset, monthlyAdd }, useOffset) {
  const payment = monthlyRepayment(loan, rate, years);
  const r = rate / 100 / 12;
  const maxMonths = years * 12 * 2; // safety cap; the loan always ends sooner than this
  let balance = loan;
  let off = useOffset ? offset : 0;
  let interest = 0;
  const yearEnd = [];
  let months = 0;
  while (balance > 0.005 && months < maxMonths) {
    const charged = Math.max(0, balance - Math.min(off, balance)) * r;
    interest += charged;
    balance = balance + charged - payment;
    if (balance < 0.005) balance = 0;
    if (useOffset) off += monthlyAdd;
    months += 1;
    if (months % 12 === 0 || balance === 0) yearEnd.push({ year: Math.ceil(months / 12), balance, offset: off });
  }
  return { payment, months, interest, yearEnd };
}

/** Compare the loan with and without the offset account. */
export function compareOffset(raw) {
  const inputs = normalizeOffsetInputs(raw);
  const without = run(inputs, false);
  const withOffset = run(inputs, true);
  const rows = [];
  const lastYear = Math.max(without.yearEnd.length, withOffset.yearEnd.length);
  for (let i = 0; i < lastYear; i += 1) {
    const a = without.yearEnd[i];
    const b = withOffset.yearEnd[i];
    rows.push({
      year: i + 1,
      balanceWithout: a ? a.balance : 0,
      balanceWith: b ? b.balance : 0,
      offset: b ? b.offset : (withOffset.yearEnd.at(-1)?.offset ?? 0),
    });
  }
  return {
    inputs,
    payment: without.payment,
    interestWithout: without.interest,
    interestWith: withOffset.interest,
    interestSaved: without.interest - withOffset.interest,
    monthsWithout: without.months,
    monthsWith: withOffset.months,
    monthsSaved: without.months - withOffset.months,
    rows,
  };
}

/** "4 years 3 months" style label. */
export function describeMonths(m) {
  const years = Math.floor(m / 12);
  const months = m % 12;
  const y = `${years} ${years === 1 ? 'year' : 'years'}`;
  const mo = `${months} ${months === 1 ? 'month' : 'months'}`;
  if (years === 0) return mo;
  return months === 0 ? y : `${y} ${mo}`;
}
