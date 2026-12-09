// Savings goal maths, using the same yearly compounding as the compound interest calculator.

import { cumulativeFactor } from './budget.js';
import { FREQUENCIES, LIMITS, normalizeInputs, projectGrowth } from './compound.js';

export const GOAL_DEFAULTS = { goal: 50000, initial: 5000, frequency: 'month', years: 5, rate: 4 };

const num = (v) => {
  const n = Number.parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** What you need to put aside each period to reach `goal` in `years`. */
export function requiredDeposit(raw) {
  const { initial, frequency, years, rate } = normalizeInputs(raw);
  const goal = num(raw.goal);
  const perYear = FREQUENCIES.find((f) => f.id === frequency).perYear;
  const r = rate / 100;
  const need = goal - initial * (1 + r) ** years;
  const yearlyDeposit = need > 0 ? need / cumulativeFactor(years, r) : 0;
  const paidIn = yearlyDeposit * years;
  return {
    goal,
    perPeriod: yearlyDeposit / perYear,
    perYear: yearlyDeposit,
    paidIn: initial + paidIn,
    interest: goal > 0 ? Math.max(0, goal - initial - paidIn) : 0,
    alreadyThere: goal > 0 && need <= 0,
  };
}

/** First whole year in which a regular deposit reaches the goal, or null if it takes more than 50 years. */
export function yearsToReach(raw) {
  const goal = num(raw.goal);
  const { initial } = normalizeInputs(raw);
  if (goal <= 0 || initial >= goal) return goal > 0 ? 0 : null;
  const data = projectGrowth({ ...raw, years: LIMITS.maxYears });
  const hit = data.find((d) => d.total >= goal - 0.005);
  return hit ? hit.year : null;
}
