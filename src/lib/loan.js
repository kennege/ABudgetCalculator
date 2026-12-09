// Loan repayment maths with optional extra repayments. Interest is worked out each pay period
// at the yearly rate divided by the number of periods. Real lenders usually work it out daily.

export const LOAN_FREQUENCIES = [
  { id: 'month', label: 'Monthly', perYear: 12 },
  { id: 'fortnight', label: 'Fortnightly', perYear: 26 },
  { id: 'week', label: 'Weekly', perYear: 52 },
];
export const LOAN_LIMITS = { maxYears: 40, maxRate: 20 };
export const LOAN_DEFAULTS = { loan: 400000, rate: 6, years: 30, frequency: 'month', extra: 200 };

const num = (v, fallback = 0) => {
  const n = Number.parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};

export function normalizeLoanInputs(raw) {
  return {
    loan: Math.max(0, num(raw.loan)),
    rate: Math.min(LOAN_LIMITS.maxRate, Math.max(0, num(raw.rate, LOAN_DEFAULTS.rate))),
    years: Math.min(LOAN_LIMITS.maxYears, Math.max(1, Math.round(num(raw.years, LOAN_DEFAULTS.years)))),
    frequency: LOAN_FREQUENCIES.some((f) => f.id === raw.frequency) ? raw.frequency : LOAN_DEFAULTS.frequency,
    extra: Math.max(0, num(raw.extra)),
  };
}

/** Standard repayment per period for a loan over `years`. */
export function periodRepayment(loan, rate, years, perYear) {
  const n = years * perYear;
  const r = rate / 100 / perYear;
  if (loan <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - (1 + r) ** -n);
}

function run({ loan, rate, years }, perYear, extra) {
  const base = periodRepayment(loan, rate, years, perYear);
  const r = rate / 100 / perYear;
  const pay = base + extra;
  let balance = loan;
  let interest = 0;
  let periods = 0;
  const yearEnd = [];
  const cap = years * perYear + 1;
  while (balance > 0.005 && periods < cap) {
    const charged = balance * r;
    interest += charged;
    balance = balance + charged - pay;
    if (balance < 0.005) balance = 0;
    periods += 1;
    if (periods % perYear === 0 || balance === 0) yearEnd.push({ year: Math.ceil(periods / perYear), balance });
  }
  return { base, pay, periods, interest, yearEnd };
}

export function compareExtra(raw) {
  const inputs = normalizeLoanInputs(raw);
  const perYear = LOAN_FREQUENCIES.find((f) => f.id === inputs.frequency).perYear;
  const plain = run(inputs, perYear, 0);
  const faster = run(inputs, perYear, inputs.extra);
  const n = Math.max(plain.yearEnd.length, faster.yearEnd.length);
  const rows = [];
  for (let i = 0; i < n; i += 1) {
    rows.push({ year: i + 1, balancePlain: plain.yearEnd[i]?.balance ?? 0, balanceExtra: faster.yearEnd[i]?.balance ?? 0 });
  }
  return {
    inputs,
    perYear,
    repayment: plain.base,
    repaymentWithExtra: faster.pay,
    totalPaid: plain.base * plain.periods,
    interestPlain: plain.interest,
    interestExtra: faster.interest,
    interestSaved: plain.interest - faster.interest,
    periodsPlain: plain.periods,
    periodsExtra: faster.periods,
    monthsSaved: Math.round(((plain.periods - faster.periods) / perYear) * 12),
    monthsExtra: Math.round((faster.periods / perYear) * 12),
    monthsPlain: Math.round((plain.periods / perYear) * 12),
    rows,
  };
}
