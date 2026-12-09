// The list of calculators. Adding an entry here puts it in the Calculators menu, on the home
// page, in the footer and in the sitemap. See "Adding a calculator" in README.md for the other steps.

export const CATEGORIES = [
  { id: 'budget', name: 'Budgeting', blurb: 'Decide where your pay goes.' },
  { id: 'saving', name: 'Saving and investing', blurb: 'See how money grows and how long it takes.' },
  { id: 'property', name: 'Loans and property', blurb: 'Borrow, repay and build with your eyes open.' },
];

export const CALCULATORS = [
  { path: '/personal-budget-calculator/', name: 'Personal budget', category: 'budget',
    summary: 'Split your income into buckets by percentage and see each one by day, month, year and over 30 years. Includes presets and a CSV download.' },
  { path: '/savings-goal/', name: 'Savings goal', category: 'saving',
    summary: 'Find out how much to put aside each pay to reach a target by a date.' },
  { path: '/compound-interest/', name: 'Compound interest', category: 'saving',
    summary: 'See how a starting amount and regular deposits grow, year by year.' },
  { path: '/mortgage-offset-calculator/', name: 'Mortgage offset', category: 'property',
    summary: 'See how much interest an offset account saves and how much sooner the loan ends. Includes an Excel template.' },
  { path: '/loan-repayment-calculator/', name: 'Loan repayment', category: 'property',
    summary: 'Work out repayments, then see what extra repayments save in interest and time.' },
  { path: '/home-build-cost-calculator/', name: 'Home build cost', category: 'property',
    summary: 'Add up the whole cost of building a house, not just the builder\'s quote. Includes an Excel template.' },
  { path: '/rent-vs-buy-calculator/', name: 'Rent vs buy', category: 'property',
    summary: 'Compare buying a home with renting and investing the difference over any number of years.' },
];

/** Folder name for a calculator, which is also the key used for its build entry. */
export const dirOf = (c) => c.path.replace(/^\/|\/$/g, '');
