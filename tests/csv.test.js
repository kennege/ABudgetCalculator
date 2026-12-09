import { describe, it, expect } from 'vitest';
import { buildCsv, csvField } from '../src/lib/csv.js';
import { buildRows } from '../src/lib/budget.js';

describe('csvField', () => {
  it('leaves simple text alone', () => {
    expect(csvField('Basics')).toBe('Basics');
  });
  it('quotes commas, quotes and newlines', () => {
    expect(csvField('Food, rent')).toBe('"Food, rent"');
    expect(csvField('Say "hi"')).toBe('"Say ""hi"""');
    expect(csvField('a\nb')).toBe('"a\nb"');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(csvField('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvField('+1')).toBe("'+1");
    expect(csvField('@cmd')).toBe("'@cmd");
    expect(csvField('-2')).toBe("'-2");
  });
});

describe('buildCsv', () => {
  const built = buildRows([{ id: 'a', name: 'Basics', pct: 60 }, { id: 'b', name: 'Fun, games', pct: 40 }], 52000);
  const lines = buildCsv(built, 'AUD').trimEnd().split('\r\n');

  it('has a header naming the currency', () => {
    expect(lines[0]).toBe('Category,Share (%),Daily (AUD),Weekly (AUD),Fortnightly (AUD),Monthly (AUD),Yearly (AUD),2 years (AUD),5 years (AUD),10 years (AUD),20 years (AUD),30 years (AUD)');
  });
  it('has one row per category plus a total', () => {
    expect(lines).toHaveLength(4);
    expect(lines[1].startsWith('Basics,60,')).toBe(true);
    expect(lines[2].startsWith('"Fun, games",40,')).toBe(true);
    expect(lines[3].startsWith('Total,100,')).toBe(true);
  });
  it('writes amounts with two decimals', () => {
    const cells = lines[1].split(',');
    expect(cells[3]).toBe('600.00'); // weekly: 52000/52 * 60%
    expect(cells[6]).toBe('31200.00'); // yearly
  });
  it('ends with a line break', () => {
    expect(buildCsv(built, 'USD').endsWith('\r\n')).toBe(true);
  });
});

import { parseCsv, importBudget } from '../src/lib/csv.js';

describe('parseCsv', () => {
  it('reads quoted fields, escaped quotes and mixed line endings', () => {
    expect(parseCsv('a,"b,c","d ""e"""\r\nx,y,z\n')).toEqual([['a', 'b,c', 'd "e"'], ['x', 'y', 'z']]);
  });
  it('strips a leading byte order mark', () => {
    expect(parseCsv('﻿a,b')).toEqual([['a', 'b']]);
  });
  it('keeps newlines inside quotes', () => {
    expect(parseCsv('"a\nb",c')).toEqual([['a\nb', 'c']]);
  });
});

describe('importBudget', () => {
  const built = buildRows([{ id: 'a', name: 'Basics', pct: 60 }, { id: 'b', name: 'Fun, games', pct: 30 }], 52000);
  const csv = buildCsv(built, 'AUD');

  it('round-trips a downloaded budget', () => {
    const r = importBudget(csv);
    expect(r.ok).toBe(true);
    expect(r.categories.map((c) => [c.name, c.pct])).toEqual([['Basics', 60], ['Fun, games', 30]]);
    expect(r.currency).toBe('AUD');
    expect(r.annual).toBe(52000);
  });
  it('ignores the Unallocated row', () => {
    expect(importBudget(csv).categories.some((c) => c.name === 'Unallocated')).toBe(false);
  });
  it('accepts a file with a byte order mark', () => {
    expect(importBudget('﻿' + csv).ok).toBe(true);
  });
  it('restores names that were protected against formulas', () => {
    const b = buildRows([{ id: 'a', name: '=Rent', pct: 100 }], 1000);
    expect(importBudget(buildCsv(b, 'USD')).categories[0].name).toBe('=Rent');
  });
  it('still reads the income when growth notes are in the headings', () => {
    const r = importBudget(buildCsv(built, 'AUD', 'today\'s dollars'));
    expect(r.ok).toBe(true);
    expect(r.annual).toBe(52000);
  });
  it('works out income when the budget is over 100%', () => {
    const over = buildRows([{ id: 'a', name: 'A', pct: 80 }, { id: 'b', name: 'B', pct: 40 }], 52000);
    expect(importBudget(buildCsv(over, 'USD')).annual).toBe(52000);
  });
  it('rejects other files with a clear message', () => {
    const r = importBudget('name,age\nBob,4');
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Category/);
    expect(importBudget('').ok).toBe(false);
  });
  it('rejects a file with no buckets', () => {
    expect(importBudget('Category,Share (%)\r\n').ok).toBe(false);
  });
  it('rejects too many buckets', () => {
    const lines = ['Category,Share (%),Daily (USD)'];
    for (let i = 0; i < 11; i += 1) lines.push(`B${i},5,1.00`);
    expect(importBudget(lines.join('\r\n')).ok).toBe(false);
  });
  it('leaves income null when there is no total row', () => {
    const r = importBudget('Category,Share (%),Daily (USD)\r\nA,50,1.00\r\n');
    expect(r.ok).toBe(true);
    expect(r.annual).toBeNull();
  });
  it('ignores unknown currencies', () => {
    expect(importBudget('Category,Share (%),Daily (ZZZ)\r\nA,50,1\r\n').currency).toBeNull();
  });
  it('cleans and clamps values', () => {
    const r = importBudget('Category,Share (%)\r\n  Big   one ,500\r\n');
    expect(r.categories[0]).toMatchObject({ name: 'Big one', pct: 100 });
  });
});
