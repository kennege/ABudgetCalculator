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
    const page = readFileSync(resolve(root, 'site/50-30-20-budget-calculator/index.html'), 'utf8');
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

describe('calculators list', () => {
  const read = (rel) => readFileSync(resolve(root, rel), 'utf8');
  const sitemap = read('public/sitemap.xml');
  const home = read('site/index.html');

  it('has unique paths, a known category, a page and a summary for each calculator', async () => {
    const { CALCULATORS, CATEGORIES } = await import('../src/content/calculators.js');
    expect(new Set(CALCULATORS.map((c) => c.path)).size).toBe(CALCULATORS.length);
    for (const c of CALCULATORS) {
      expect(CATEGORIES.map((k) => k.id)).toContain(c.category);
      expect(c.summary.length).toBeGreaterThan(20);
      expect(() => read(`site${c.path}index.html`)).not.toThrow();
    }
  });

  it('shows every calculator on the home page, in the sitemap and in the menu of every page', async () => {
    const { CALCULATORS } = await import('../src/content/calculators.js');
    const pages = generate().map(([rel]) => rel).filter((rel) => rel.endsWith('.html') && !rel.startsWith('public/'));
    for (const c of CALCULATORS) {
      expect(home).toContain(`class="calc-card" href="${c.path}"`);
      expect(sitemap).toContain(c.path);
    }
    for (const rel of pages) {
      const html = read(rel);
      for (const c of CALCULATORS) expect(html, `${rel} menu`).toContain(`<li><a href="${c.path}"`);
    }
  });

  it('marks the current calculator in the menu, and none on the home page', async () => {
    const { CALCULATORS } = await import('../src/content/calculators.js');
    expect(home.match(/<header[\s\S]*?<\/header>/)[0]).not.toContain('aria-current');
    for (const c of CALCULATORS) {
      const header = read(`site${c.path}index.html`).match(/<header[\s\S]*?<\/header>/)[0];
      expect(header.match(/aria-current="page"/g)).toHaveLength(1);
      expect(header).toContain(`<a href="${c.path}" aria-current="page">`);
      expect(header).toContain('menu-btn current');
    }
  });

  it('keeps the search console verification on the home page only as the site root', () => {
    expect(home).toContain('google-site-verification');
    expect(home).toContain('<link rel="canonical" href="https://abudgetcalculator.com/">');
  });
});
