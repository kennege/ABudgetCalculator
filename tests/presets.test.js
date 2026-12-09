import { describe, it, expect } from 'vitest';
import { PRESETS, presetById, SUGGESTIONS } from '../src/lib/presets.js';
import { MAX_CATEGORIES } from '../src/lib/budget.js';

describe('presets', () => {
  it.each(PRESETS.map((p) => [p.name, p]))('%s adds up to exactly 100%%', (_n, preset) => {
    const sum = preset.categories.reduce((s, c) => s + c.pct, 0);
    expect(Math.round(sum * 100) / 100).toBe(100);
  });
  it('stays within the category limit and has unique names', () => {
    for (const p of PRESETS) {
      expect(p.categories.length).toBeLessThanOrEqual(MAX_CATEGORIES);
      expect(new Set(p.categories.map((c) => c.name)).size).toBe(p.categories.length);
    }
  });
  it('has unique ids and can be looked up', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    expect(presetById('50-30-20').name).toBe('50/30/20');
    expect(presetById('nope')).toBeUndefined();
  });
  it('offers suggestions', () => {
    expect(SUGGESTIONS.length).toBeGreaterThan(3);
  });
});
