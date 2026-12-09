// Home-build cost estimator. Every amount is something the visitor types in; the starting
// figures are placeholders to be replaced with real quotes.

export const BUILD_LINES = [
  { id: 'siteworks', label: 'Site works and excavation', hint: 'Clearing, levelling, retaining walls, rock, drainage', fallback: 35000 },
  { id: 'design', label: 'Design, plans and engineering', hint: 'Architect or designer, structural and soil reports, survey', fallback: 20000 },
  { id: 'approvals', label: 'Approvals and fees', hint: 'Development application, construction certificate, certifier, levies', fallback: 15000 },
  { id: 'services', label: 'Services and connections', hint: 'Water, sewer or septic, power, internet, gas, tank', fallback: 25000 },
  { id: 'outdoors', label: 'Driveway, landscaping and fencing', hint: 'Often left out of a builder\'s contract', fallback: 30000 },
  { id: 'finance', label: 'Finance, insurance and legal', hint: 'Loan costs, builder\'s warranty, home insurance, solicitor', fallback: 12000 },
];

export const BUILD_DEFAULTS = { area: 180, rate: 3200, quote: '', contingency: 10 };
export const BUILD_LIMITS = { maxContingency: 50 };

const num = (v, fallback = 0) => {
  const n = Number.parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : fallback;
};

export function normalizeBuildInputs(raw) {
  const lines = {};
  for (const l of BUILD_LINES) lines[l.id] = Math.max(0, num(raw.lines?.[l.id], l.fallback));
  return {
    area: Math.max(0, num(raw.area, BUILD_DEFAULTS.area)),
    rate: Math.max(0, num(raw.rate, BUILD_DEFAULTS.rate)),
    quote: Math.max(0, num(raw.quote)),
    contingency: Math.min(BUILD_LIMITS.maxContingency, Math.max(0, num(raw.contingency, BUILD_DEFAULTS.contingency))),
    lines,
  };
}

/** Totals for the whole build. A builder's quote, when given, replaces floor area times rate. */
export function estimateBuild(raw) {
  const inputs = normalizeBuildInputs(raw);
  const usingQuote = inputs.quote > 0;
  const construction = usingQuote ? inputs.quote : inputs.area * inputs.rate;
  const items = [
    { id: 'construction', label: usingQuote ? 'Builder\'s quoted price' : 'Construction (floor area × rate)', amount: construction },
    ...BUILD_LINES.map((l) => ({ id: l.id, label: l.label, amount: inputs.lines[l.id] })),
  ];
  const subtotal = items.reduce((s, i) => s + i.amount, 0);
  const contingency = (subtotal * inputs.contingency) / 100;
  const total = subtotal + contingency;
  return {
    inputs,
    usingQuote,
    items: items.map((i) => ({ ...i, share: total > 0 ? (i.amount / total) * 100 : 0 })),
    subtotal,
    contingency,
    total,
    perArea: inputs.area > 0 ? total / inputs.area : 0,
    outsideContract: total - construction,
  };
}
