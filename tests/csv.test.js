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
