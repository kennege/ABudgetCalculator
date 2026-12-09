import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generate, howItWorksNumbers } from '../tools/generate-pages.mjs';
import { RULES } from '../src/content/rules.js';
import { PRESETS } from '../src/lib/presets.js';
import { CURRENCIES } from '../src/lib/currency.js';
import { exampleMonthlyIncome, DEFAULT_EXAMPLE_MONTHLY } from '../src/lib/example.js';

const root = resolve(import.meta.dirname, '..');

describe('generated pages', () => {
  it.each(generate().map(([rel, text]) => [rel, text]))('%s is up to date (run `npm run pages`)', (rel, text) => {
    expect(readFileSync(resolve(root, rel), 'utf8')).toBe(text);
  });

  it('has a page for every preset, each with a unique slug and title', () => {
    expect(RULES.map((r) => r.presetId).sort()).toEqual(PRESETS.map((p) => p.id).sort());
    expect(new Set(RULES.map((r) => r.slug)).size).toBe(RULES.length);
    expect(new Set(RULES.map((r) => r.title)).size).toBe(RULES.length);
  });

  it('lists every page in the sitemap', () => {
    const sitemap = readFileSync(resolve(root, 'public/sitemap.xml'), 'utf8');
    for (const r of RULES) expect(sitemap).toContain(`/${r.slug}/`);
    expect(sitemap).toContain('/how-it-works/');
  });

  it('shows worked examples that add up to the example income', () => {
    const page = readFileSync(resolve(root, '50-30-20-budget-calculator/index.html'), 'utf8');
    expect(page).toContain('$2,000.00');
    expect(page).toContain('$1,200.00');
    expect(page).toContain('$800.00');
    expect(page).toContain('$4,000.00');
  });
});

describe('how it works numbers', () => {
  it('match the calculators', () => {
    const n = howItWorksNumbers();
    expect(Math.round(n.year1.total)).toBe(22500);
    expect(Math.round(n.year10.total)).toBe(167224);
    expect(n.goal.perPeriod).toBeCloseTo(675.69, 2);
    expect(n.rise10).toBeCloseTo(11.46, 2);
  });
});

describe('example income', () => {
  it('has a positive figure for every currency', () => {
    for (const c of CURRENCIES) expect(exampleMonthlyIncome(c.code)).toBeGreaterThan(0);
    expect(exampleMonthlyIncome('USD')).toBe(DEFAULT_EXAMPLE_MONTHLY);
  });
});
