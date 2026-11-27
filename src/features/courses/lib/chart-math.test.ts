import { describe, expect, test } from '@jest/globals';

import { arcPath, chartDomain, formatCompact, formatNumber, formatPercent, formatTick, linearScale, niceScale, percentages, planLabels, polar, rectsOverlap, truncateLabel, valueLabel, withUnit } from './chart-math';

describe('niceScale', () => {
  test('rounds the ends to a round step that covers the data', () => {
    const scale = niceScale(0, 87);
    expect(scale.step).toBe(20);
    expect(scale.min).toBe(0);
    expect(scale.max).toBe(100);
    expect(scale.ticks).toEqual([0, 20, 40, 60, 80, 100]);
  });

  test('every tick is a multiple of the step and the data always fits', () => {
    for (const [min, max] of [[0, 1], [0, 7], [0, 12.5], [-3, 8], [-120, -10], [95, 105], [0, 999], [0, 4321], [0, 1e6], [0.001, 0.009], [1234, 98765]]) {
      const scale = niceScale(min, max);
      expect(scale.min).toBeLessThanOrEqual(min);
      expect(scale.max).toBeGreaterThanOrEqual(max);
      expect(scale.ticks[0]).toBe(scale.min);
      expect(scale.ticks[scale.ticks.length - 1]).toBe(scale.max);
      expect(scale.ticks.length).toBeGreaterThanOrEqual(3);
      expect(scale.ticks.length).toBeLessThanOrEqual(9);
      for (const tick of scale.ticks) expect(Math.abs(tick / scale.step - Math.round(tick / scale.step))).toBeLessThan(1e-9);
    }
  });

  test('steps are 1, 2 or 5 times a power of ten', () => {
    for (const max of [3, 6, 11, 23, 47, 130, 880, 2300, 76000]) {
      const { step } = niceScale(0, max);
      const mantissa = step / 10 ** Math.floor(Math.log10(step));
      expect([1, 2, 5]).toContain(Number(mantissa.toFixed(6)));
    }
  });

  test('handles negatives and a range across zero', () => {
    const scale = niceScale(-3, 8);
    expect(scale.ticks).toContain(0);
    expect(scale.min).toBeLessThanOrEqual(-3);
    expect(scale.max).toBeGreaterThanOrEqual(8);
  });

  test('does not accumulate floating point noise in small steps', () => {
    expect(niceScale(0, 0.7).ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });

  test('all zeros gets a usable axis, a single value gets room around it', () => {
    expect(niceScale(0, 0).ticks).toEqual([0, 1, 2, 3, 4]);
    const one = niceScale(5, 5);
    expect(one.min).toBeLessThan(5);
    expect(one.max).toBeGreaterThan(5);
    const big = niceScale(7e12, 7e12);
    expect(big.max).toBeGreaterThan(big.min);
  });

  test('never loops or returns NaN for odd input', () => {
    for (const [min, max] of [[Number.NaN, 5], [0, Number.POSITIVE_INFINITY], [5, 1], [1e300, 1e301], [-1e-300, 1e-300]]) {
      const scale = niceScale(min, max);
      expect(scale.ticks.length).toBeGreaterThanOrEqual(2);
      expect(scale.ticks.length).toBeLessThanOrEqual(12);
      for (const tick of scale.ticks) expect(Number.isFinite(tick)).toBe(true);
    }
  });
});

describe('chartDomain', () => {
  test('zero mode always includes zero', () => {
    expect(chartDomain([5, 9], 'zero')).toEqual([0, 9]);
    expect(chartDomain([-5, -2], 'zero')).toEqual([-5, 0]);
    expect(chartDomain([-5, 9], 'zero')).toEqual([-5, 9]);
  });

  test('auto mode starts at zero unless the values are all far from it', () => {
    expect(chartDomain([2, 10], 'auto')).toEqual([0, 10]);
    expect(chartDomain([98, 102, 100], 'auto')).toEqual([98, 102]);
    expect(chartDomain([-4, 6], 'auto')).toEqual([-4, 6]);
  });

  test('copes with an empty list', () => {
    expect(chartDomain([], 'zero')).toEqual([0, 0]);
  });
});

describe('number formatting', () => {
  test('puts thousands separators in whole numbers and trims decimals', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(1234567)).toBe('1,234,567');
    expect(formatNumber(-9876.5)).toBe('-9,876.5');
    expect(formatNumber(12.3456)).toBe('12.35');
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatNumber(2.0)).toBe('2');
  });

  test('negative zero and tiny rounding do not print "-0"', () => {
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(-0.0001)).toBe('0');
  });

  test('a very large number does not throw and stays readable', () => {
    expect(formatNumber(123456789012)).toBe('123,456,789,012');
    expect(() => formatNumber(1e25)).not.toThrow();
    expect(() => formatCompact(1e25)).not.toThrow();
    expect(formatNumber(Number.NaN)).toBe('0');
  });

  test('compact form uses K, M and B', () => {
    expect(formatCompact(0)).toBe('0');
    expect(formatCompact(950)).toBe('950');
    expect(formatCompact(12000)).toBe('12K');
    expect(formatCompact(12500)).toBe('12.5K');
    expect(formatCompact(1500000)).toBe('1.5M');
    expect(formatCompact(-2500000)).toBe('-2.5M');
    expect(formatCompact(3200000000)).toBe('3.2B');
  });

  test('compact form never prints 1000K', () => {
    expect(formatCompact(999999)).toBe('1M');
    expect(formatCompact(999999999)).toBe('1B');
  });

  test('axis ticks go compact above 10,000 and use the step to decide decimals below', () => {
    expect(formatTick(2500, 500, 5000)).toBe('2,500');
    expect(formatTick(0.5, 0.25, 1)).toBe('0.5');
    expect(formatTick(0.25, 0.25, 1)).toBe('0.25');
    expect(formatTick(30, 10, 100)).toBe('30');
    expect(formatTick(15000, 5000, 20000)).toBe('15K');
    expect(formatTick(10500, 500, 12000)).toBe('10.5K');
    expect(formatTick(0, 5000, 20000)).toBe('0');
    expect(formatTick(-20000, 10000, 20000)).toBe('-20K');
  });
});

describe('withUnit', () => {
  test('a currency symbol goes in front, after any minus sign', () => {
    expect(withUnit('1,200', '₱')).toBe('₱1,200');
    expect(withUnit('-1,200', '$')).toBe('-$1,200');
    expect(withUnit('5K', '€')).toBe('€5K');
    expect(withUnit('5', 'US$')).toBe('US$5');
  });

  test('a percent sign sits right after the number', () => {
    expect(withUnit('45', '%')).toBe('45%');
  });

  test('a word goes after the number with a space', () => {
    expect(withUnit('30', 'units')).toBe('30 units');
    expect(withUnit('30', 'kg')).toBe('30 kg');
  });

  test('no unit leaves the text alone', () => {
    expect(withUnit('30')).toBe('30');
    expect(withUnit('30', '')).toBe('30');
    expect(withUnit('30', '  ')).toBe('30');
  });
});

describe('valueLabel', () => {
  test('uses the full number when it fits, the compact one when it does not, and nothing when neither fits', () => {
    expect(valueLabel(12345, '₱', 100, 6)).toBe('₱12,345');
    expect(valueLabel(12345, '₱', 40, 6)).toBe('₱12.3K');
    expect(valueLabel(12345, '₱', 20, 6)).toBeNull();
    expect(valueLabel(0, undefined, 10, 6)).toBe('0');
  });
});

describe('planLabels', () => {
  const char = 6;

  test('shows every label when they fit', () => {
    expect(planLabels(['Jan', 'Feb', 'Mar'], 60, char)).toEqual({ every: 1, maxChars: 3 });
  });

  test('shortens a label that is a little too long rather than dropping labels', () => {
    const plan = planLabels(['Northern', 'Southern', 'Eastern'], 50, char);
    expect(plan.every).toBe(1);
    expect(plan.maxChars).toBeGreaterThanOrEqual(6);
    expect(plan.maxChars).toBeLessThan(8);
  });

  test('skips every nth label when there is no room for even a short one', () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const plan = planLabels(months, 18, char);
    expect(plan.every).toBeGreaterThan(1);
    expect(plan.maxChars).toBe(3);
  });

  test('what it picks never overlaps: the room per shown label always holds the characters', () => {
    const sets = [
      ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'],
      ['Customer support', 'Engineering', 'Marketing', 'Finance', 'Sales', 'Operations'],
      ['A', 'B'],
      ['2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'],
    ];
    for (const labels of sets) {
      for (const slot of [10, 18, 30, 44, 60, 90, 140]) {
        const plan = planLabels(labels, slot, char);
        const longest = Math.min(Math.max(...labels.map((label) => label.length)), plan.maxChars);
        expect(plan.every).toBeGreaterThanOrEqual(1);
        expect(plan.maxChars).toBeGreaterThanOrEqual(1);
        // The longest label that is drawn fits in the room between two shown labels.
        expect(longest * char).toBeLessThanOrEqual(plan.every * slot + 1e-9);
      }
    }
  });

  test('empty input is a plain default', () => {
    expect(planLabels([], 50, char)).toEqual({ every: 1, maxChars: 1 });
  });
});

describe('truncateLabel', () => {
  test('keeps a short label and cuts a long one with an ellipsis within the limit', () => {
    expect(truncateLabel('North', 8)).toBe('North');
    expect(truncateLabel('Northwest', 6)).toBe('North…');
    expect(truncateLabel('Northwest', 6).length).toBe(6);
    expect(truncateLabel('Northwest', 1)).toBe('…');
    expect(truncateLabel('  Pad  ', 8)).toBe('Pad');
  });
});

describe('percentages', () => {
  test('always add up to exactly 100 when rounded (largest remainder)', () => {
    for (const values of [[1, 1, 1], [1, 1, 1, 1, 1, 1], [3, 3, 3, 1], [33, 33, 34], [5, 3, 2], [1, 2], [7, 11, 13, 17, 19, 23, 29], [0.1, 0.2, 0.3]]) {
      const result = percentages(values);
      expect(result.reduce((sum, value) => sum + value, 0)).toBe(100);
      for (const value of result) expect(Number.isInteger(value)).toBe(true);
    }
  });

  test('gives the spare points to the largest remainders, earliest first on a tie', () => {
    expect(percentages([1, 1, 1])).toEqual([34, 33, 33]);
    expect(percentages([1, 2])).toEqual([33, 67]);
    expect(percentages([50, 30, 20])).toEqual([50, 30, 20]);
  });

  test('a tiny slice is 0 and never takes points from big ones', () => {
    expect(percentages([1000, 1])).toEqual([100, 0]);
  });

  test('copes with a zero total', () => {
    expect(percentages([0, 0])).toEqual([0, 0]);
    expect(percentages([])).toEqual([]);
  });

  test('formats a percentage, with "<1%" for a slice that rounds to nothing', () => {
    expect(formatPercent(34)).toBe('34%');
    expect(formatPercent(0)).toBe('<1%');
  });
});

describe('geometry', () => {
  test('linearScale maps a domain onto a range, either direction', () => {
    const y = linearScale(0, 100, 200, 0);
    expect(y(0)).toBe(200);
    expect(y(100)).toBe(0);
    expect(y(25)).toBe(150);
  });

  test('a flat domain maps to the middle of the range instead of dividing by zero', () => {
    expect(linearScale(5, 5, 0, 100)(5)).toBe(50);
  });

  test('polar angles run clockwise from 12 o\'clock', () => {
    const top = polar(100, 100, 50, 0);
    expect(top.x).toBeCloseTo(100);
    expect(top.y).toBeCloseTo(50);
    const right = polar(100, 100, 50, Math.PI / 2);
    expect(right.x).toBeCloseTo(150);
    expect(right.y).toBeCloseTo(100);
    const bottom = polar(100, 100, 50, Math.PI);
    expect(bottom.y).toBeCloseTo(150);
  });

  test('a pie slice path is a wedge, with the large-arc flag for a slice over half', () => {
    expect(arcPath(100, 100, 50, 0, Math.PI / 2)).toBe('M100 100L100 50A50 50 0 0 1 150 100Z');
    expect(arcPath(100, 100, 50, 0, Math.PI * 1.5)).toContain('A50 50 0 1 1');
  });

  test('a slice that is nearly the whole circle still draws', () => {
    const path = arcPath(100, 100, 50, 0, Math.PI * 2);
    expect(path).toContain('A50 50 0 1 1');
    expect(path).not.toContain('NaN');
  });

  test('rectsOverlap', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    expect(rectsOverlap(a, { x: 5, y: 5, width: 10, height: 10 })).toBe(true);
    expect(rectsOverlap(a, { x: 10, y: 0, width: 5, height: 5 })).toBe(false);
    expect(rectsOverlap(a, { x: 20, y: 20, width: 5, height: 5 })).toBe(false);
  });
});
