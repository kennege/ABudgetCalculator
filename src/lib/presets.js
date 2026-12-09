// Starting points for a budget. Percentages in each preset add up to 100.

export const PRESETS = [
  {
    id: '50-30-20',
    name: '50/30/20',
    description: 'Half for needs, 30% for wants, 20% for saving.',
    categories: [
      { name: 'Needs', pct: 50 },
      { name: 'Wants', pct: 30 },
      { name: 'Savings', pct: 20 },
    ],
  },
  {
    id: '70-20-10',
    name: '70/20/10',
    description: 'Live on 70%, save 20% and give or pay down debt with 10%.',
    categories: [
      { name: 'Living', pct: 70 },
      { name: 'Savings', pct: 20 },
      { name: 'Giving or debt', pct: 10 },
    ],
  },
  {
    id: 'pay-yourself-first',
    name: 'Save first',
    description: 'Move 20% to savings first and spend the rest.',
    categories: [
      { name: 'Savings', pct: 20 },
      { name: 'Spending', pct: 80 },
    ],
  },
  {
    id: 'six-jars',
    name: 'Six jars',
    description: 'Necessities, long-term savings, education, play and giving.',
    categories: [
      { name: 'Necessities', pct: 55 },
      { name: 'Long-term savings', pct: 10 },
      { name: 'Financial freedom', pct: 10 },
      { name: 'Education', pct: 10 },
      { name: 'Play', pct: 10 },
      { name: 'Giving', pct: 5 },
    ],
  },
];

/** Suggested names offered as one-tap chips when adding a category. */
export const SUGGESTIONS = [
  'Basics', 'Splurge', 'Emergencies', 'Retirement', 'House deposit', 'Travel',
  'Investing', 'New vehicle', 'Giving', 'Debt',
];

export function presetById(id) {
  return PRESETS.find((p) => p.id === id);
}
