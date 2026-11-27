import { describe, expect, test } from '@jest/globals';

import type { LessonBlock } from '../content/types';
import { CHART_LIMITS, chartNarration, chartProblems, type ChartBlock } from './chart-rules';
import { lessonScript } from './plain-text';
import { lessonSegments } from './speech-segments';

const base = { type: 'chart' as const, title: 'Monthly sales', summary: 'Sales grew every month, from 12 units in January to 30 in March.' };

const bar: ChartBlock = { ...base, kind: 'bar', categories: ['Jan', 'Feb', 'Mar'], series: [{ name: 'Units', values: [12, 20, 30] }] };
const line: ChartBlock = { ...base, kind: 'line', categories: ['Jan', 'Feb'], series: [{ name: 'Profit', values: [-5, 8] }] };
const scatter: ChartBlock = { ...base, kind: 'scatter', points: [{ x: 1, y: 2 }, { x: 2, y: 4.5, label: 'B' }, { x: 3, y: 5 }] };
const pie: ChartBlock = { ...base, kind: 'pie', slices: [{ label: 'North', value: 3 }, { label: 'South', value: 1 }] };

const cats = (n: number) => Array.from({ length: n }, (_, i) => `C${i + 1}`);
const nums = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('chartProblems: shared fields', () => {
  test('a well-formed chart of each kind has no problems', () => {
    for (const block of [bar, line, scatter, pie]) expect(chartProblems(block)).toEqual([]);
  });

  test('negative values are fine in a line chart and in a bar chart', () => {
    expect(chartProblems(line)).toEqual([]);
    expect(chartProblems({ ...bar, series: [{ name: 'Units', values: [-3, 0, 4] }] })).toEqual([]);
  });

  test('the title is required and at most 80 characters', () => {
    expect(chartProblems({ ...bar, title: '  ' })).toEqual(['the chart has no title']);
    expect(chartProblems({ ...bar, title: 'x'.repeat(CHART_LIMITS.titleMax + 1) })[0]).toContain('title');
    expect(chartProblems({ ...bar, title: 'x'.repeat(CHART_LIMITS.titleMax) })).toEqual([]);
  });

  test('the summary needs 20 to 400 characters', () => {
    expect(chartProblems({ ...bar, summary: '' })[0]).toContain('summary');
    expect(chartProblems({ ...bar, summary: 'Too short.' })[0]).toContain('summary');
    expect(chartProblems({ ...bar, summary: 'x'.repeat(401) })[0]).toContain('summary');
    expect(chartProblems({ ...bar, summary: 'x'.repeat(20) })).toEqual([]);
    expect(chartProblems({ ...bar, summary: 'x'.repeat(400) })).toEqual([]);
  });

  test('the title and summary are plain text, because a screen reader and Listen say them as written', () => {
    expect(chartProblems({ ...bar, title: 'Sales **up**' })[0]).toContain('plain text');
    expect(chartProblems({ ...bar, summary: 'Sales rose, see `units` for the count.' })[0]).toContain('plain text');
  });

  test('optional labels may be left out but not left empty', () => {
    expect(chartProblems({ ...bar, caption: 'Source: the shop', xLabel: 'Month', yLabel: 'Units', unit: 'units' })).toEqual([]);
    expect(chartProblems({ ...bar, caption: ' ' })[0]).toContain('caption');
    expect(chartProblems({ ...bar, xLabel: '' })[0]).toContain('xLabel');
    expect(chartProblems({ ...bar, unit: ' ' })[0]).toContain('unit');
    expect(chartProblems({ ...bar, unit: 'x'.repeat(13) })[0]).toContain('unit');
  });

  test('an unknown kind is reported, not crashed on', () => {
    expect(chartProblems({ ...base, kind: 'radar' } as unknown as ChartBlock)[0]).toContain('radar');
  });
});

describe('chartProblems: bar and line', () => {
  test('2 to 14 categories', () => {
    expect(chartProblems({ ...bar, categories: ['Jan'], series: [{ name: 'Units', values: [1] }] })[0]).toContain('categories');
    expect(chartProblems({ ...bar, categories: cats(14), series: [{ name: 'Units', values: nums(14) }] })).toEqual([]);
    expect(chartProblems({ ...bar, categories: cats(15), series: [{ name: 'Units', values: nums(15) }] })[0]).toContain('categories');
  });

  test('categories are non-empty text', () => {
    expect(chartProblems({ ...bar, categories: ['Jan', ' ', 'Mar'] })[0]).toContain('category');
  });

  test('1 to 3 series', () => {
    expect(chartProblems({ ...bar, series: [] })[0]).toContain('series');
    const three = [1, 2, 3].map((n) => ({ name: `S${n}`, values: [1, 2, 3] }));
    expect(chartProblems({ ...bar, series: three })).toEqual([]);
    expect(chartProblems({ ...bar, series: [...three, { name: 'S4', values: [1, 2, 3] }] })[0]).toContain('series');
  });

  test('every series has a distinct name and one value per category', () => {
    expect(chartProblems({ ...bar, series: [{ name: '', values: [1, 2, 3] }] })[0]).toContain('name');
    expect(chartProblems({ ...bar, series: [{ name: 'A', values: [1, 2, 3] }, { name: 'a', values: [1, 2, 3] }] })[0]).toContain('same name');
    expect(chartProblems({ ...bar, series: [{ name: 'A', values: [1, 2] }] })[0]).toContain('2 values for 3 categories');
  });

  test('values are finite numbers', () => {
    expect(chartProblems({ ...line, series: [{ name: 'A', values: [1, Number.NaN] }] })[0]).toContain('finite');
    expect(chartProblems({ ...line, series: [{ name: 'A', values: [Number.POSITIVE_INFINITY, 1] }] })[0]).toContain('finite');
    expect(chartProblems({ ...line, series: [{ name: 'A', values: ['1', 2] as unknown as number[] }] })[0]).toContain('finite');
  });

  test('malformed data is reported, not thrown', () => {
    expect(chartProblems({ ...base, kind: 'bar' } as unknown as ChartBlock).length).toBeGreaterThan(0);
  });
});

describe('chartProblems: scatter', () => {
  test('3 to 60 points', () => {
    expect(chartProblems({ ...scatter, points: scatter.kind === 'scatter' ? scatter.points.slice(0, 2) : [] })[0]).toContain('points');
    const many = (n: number) => nums(n).map((i) => ({ x: i, y: i * 2 }));
    expect(chartProblems({ ...scatter, points: many(60) })).toEqual([]);
    expect(chartProblems({ ...scatter, points: many(61) })[0]).toContain('points');
  });

  test('x and y are finite numbers, and a label is not empty', () => {
    const points = [{ x: 1, y: 1 }, { x: Number.NaN, y: 1 }, { x: 2, y: Number.POSITIVE_INFINITY }, { x: 3, y: 3, label: ' ' }];
    const problems = chartProblems({ ...scatter, points });
    expect(problems).toHaveLength(3);
    expect(problems.join(' ')).toContain('point 2');
    expect(problems.join(' ')).toContain('point 3');
    expect(problems.join(' ')).toContain('point 4');
  });
});

describe('chartProblems: pie', () => {
  test('2 to 7 slices', () => {
    expect(chartProblems({ ...pie, slices: [{ label: 'A', value: 1 }] })[0]).toContain('slices');
    const slices = (n: number) => nums(n).map((i) => ({ label: `S${i}`, value: i + 1 }));
    expect(chartProblems({ ...pie, slices: slices(7) })).toEqual([]);
    expect(chartProblems({ ...pie, slices: slices(8) })[0]).toContain('slices');
  });

  test('every value is above zero and finite, and every label has text', () => {
    expect(chartProblems({ ...pie, slices: [{ label: 'A', value: 0 }, { label: 'B', value: 2 }] })[0]).toContain('above zero');
    expect(chartProblems({ ...pie, slices: [{ label: 'A', value: -1 }, { label: 'B', value: 2 }] })[0]).toContain('above zero');
    expect(chartProblems({ ...pie, slices: [{ label: 'A', value: Number.NaN }, { label: 'B', value: 2 }] })[0]).toContain('above zero');
    expect(chartProblems({ ...pie, slices: [{ label: ' ', value: 1 }, { label: 'B', value: 2 }] })[0]).toContain('label');
  });
});

describe('chartNarration and Listen', () => {
  test('says the title, then the summary, as one sentence group', () => {
    expect(chartNarration(bar)).toBe('Monthly sales. Sales grew every month, from 12 units in January to 30 in March.');
  });

  test('a title that already ends in punctuation does not get a second full stop', () => {
    expect(chartNarration({ ...bar, title: 'Did sales grow?' })).toBe('Did sales grow? Sales grew every month, from 12 units in January to 30 in March.');
    expect(chartNarration({ ...bar, title: 'Sales by month: 2026.' })).toBe('Sales by month: 2026. Sales grew every month, from 12 units in January to 30 in March.');
  });

  const lesson = (body: LessonBlock[]) => ({ title: 'Reading charts', summary: 'How to read a chart.', body });
  const paragraph: LessonBlock = { type: 'paragraph', text: 'Charts show numbers as shapes.' };

  test('the lesson script and Listen segments both carry exactly that text', () => {
    const body: LessonBlock[] = [paragraph, bar];
    expect(lessonScript(lesson(body)).split('\n\n')).toContain(chartNarration(bar));
    const segments = lessonSegments(lesson(body));
    const chart = segments.filter((segment) => segment.unit === 'b1');
    expect(chart).toHaveLength(1);
    expect(chart[0].text).toBe(chartNarration(bar));
    expect(chart[0].sentence).toBeNull();
  });

  test('a lesson without a chart reads exactly as before', () => {
    const body: LessonBlock[] = [paragraph, { type: 'table', headers: ['A', 'B'], rows: [['1', '2']] }];
    expect(lessonScript(lesson(body))).toBe(['Reading charts', 'How to read a chart.', 'Charts show numbers as shapes.', 'There is a table on screen.'].join('\n\n'));
  });
});
