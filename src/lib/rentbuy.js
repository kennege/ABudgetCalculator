// Rent versus buy. Both paths start with the same cash. Buying spends the deposit and buying
// costs, then pays the mortgage and running costs. Renting invests that upfront cash, and each
// month invests (or draws down) the difference between what buying would cost and the rent.
// At the end, buying is worth the home less selling costs less the loan; renting is the investments.

export const RB_LIMITS = { maxYears: 40, maxRate: 20 };
export const RB_DEFAULTS = {
  price: 800000, depositPct: 20, rate: 6, term: 30, buyCostsPct: 5, runningPct: 1.5,
  growth: 3, rent: 3000, rentRise: 3, returnPct: 5, sellCostsPct: 2.5, years: 10,
};

const num = (v, fallback = 0) => {
  const n = Number.parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function normalizeRentBuy(raw) {
  const d = RB_DEFAULTS;
  return {
    price: Math.max(0, num(raw.price)),
    depositPct: clamp(num(raw.depositPct, d.depositPct), 0, 100),
    rate: clamp(num(raw.rate, d.rate), 0, RB_LIMITS.maxRate),
    term: clamp(Math.round(num(raw.term, d.term)), 1, RB_LIMITS.maxYears),
    buyCostsPct: clamp(num(raw.buyCostsPct, d.buyCostsPct), 0, 20),
    runningPct: clamp(num(raw.runningPct, d.runningPct), 0, 10),
    growth: clamp(num(raw.growth, d.growth), -10, 15),
    rent: Math.max(0, num(raw.rent)),
    rentRise: clamp(num(raw.rentRise, d.rentRise), 0, 15),
    returnPct: clamp(num(raw.returnPct, d.returnPct), -5, 20),
    sellCostsPct: clamp(num(raw.sellCostsPct, d.sellCostsPct), 0, 15),
    years: clamp(Math.round(num(raw.years, d.years)), 1, RB_LIMITS.maxYears),
  };
}

const monthly = (annualPct) => (1 + annualPct / 100) ** (1 / 12) - 1;

export function compareRentBuy(raw) {
  const p = normalizeRentBuy(raw);
  const deposit = (p.price * p.depositPct) / 100;
  const loan0 = p.price - deposit;
  const upfront = deposit + (p.price * p.buyCostsPct) / 100;
  const n = p.term * 12;
  const mr = p.rate / 100 / 12;
  const pay = loan0 <= 0 ? 0 : mr === 0 ? loan0 / n : (loan0 * mr) / (1 - (1 + mr) ** -n);
  const gm = monthly(p.growth);
  const im = monthly(p.returnPct);

  let loan = loan0;
  let value = p.price;
  let portfolio = upfront;
  let rentPaid = 0;
  let buyPaid = upfront;
  const rows = [];
  for (let m = 1; m <= p.years * 12; m += 1) {
    let mortgage = 0;
    if (loan > 0.005) {
      const interest = loan * mr;
      mortgage = Math.min(pay, loan + interest);
      loan = loan + interest - mortgage;
      if (loan < 0.005) loan = 0;
    }
    const running = (value * p.runningPct) / 100 / 12;
    const buyOutflow = mortgage + running;
    const rent = p.rent * (1 + p.rentRise / 100) ** Math.floor((m - 1) / 12);
    portfolio = portfolio * (1 + im) + (buyOutflow - rent);
    value *= 1 + gm;
    rentPaid += rent;
    buyPaid += buyOutflow;
    if (m % 12 === 0) {
      const buyNet = value * (1 - p.sellCostsPct / 100) - loan;
      rows.push({ year: m / 12, homeValue: value, loan, buyNet, rentNet: portfolio, ahead: buyNet - portfolio });
    }
  }
  const last = rows.at(-1);
  const breakeven = rows.find((r) => r.ahead >= 0)?.year ?? null;
  return {
    inputs: p,
    deposit,
    upfront,
    repayment: pay,
    rows,
    buyNet: last.buyNet,
    rentNet: last.rentNet,
    ahead: last.ahead,
    buyingWins: last.ahead >= 0,
    breakeven,
    rentPaid,
    buyPaid,
  };
}
