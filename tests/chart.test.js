import { describe, it, expect } from 'vitest';
import { niceTicks, shortNumber, labelYears } from '../src/lib/chart.js';

describe('niceTicks', () => {
  it('rounds to friendly steps and covers the max', () => {
    const { ticks, top } = niceTicks(456390, 4);
    expect(ticks[0]).toBe(0);
    expect(top).toBeGreaterThanOrEqual(456390);
    expect(ticks.at(-1)).toBe(top);
    expect(ticks).toEqual([0, 200000, 400000, 600000]);
  });
  it('handles small and zero values', () => {
    expect(niceTicks(0).top).toBe(1);
    expect(niceTicks(7, 4).ticks).toEqual([0, 2, 4, 6, 8]);
  });
});

describe('shortNumber', () => {
  it('abbreviates thousands, millions and billions', () => {
    expect(shortNumber(800)).toBe('800');
    expect(shortNumber(1500)).toBe('1.5k');
    expect(shortNumber(450000)).toBe('450k');
    expect(shortNumber(1200000)).toBe('1.2M');
    expect(shortNumber(2e9)).toBe('2B');
  });
});

describe('labelYears', () => {
  it('labels every year when there are few', () => {
    expect(labelYears(5)).toEqual([1, 2, 3, 4, 5]);
  });
  it('thins labels for long projections and includes the last year', () => {
    const l = labelYears(50);
    expect(l.length).toBeLessThanOrEqual(12);
    expect(l.at(-1)).toBe(50);
    expect(l[0]).toBe(1);
  });
});
