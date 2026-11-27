import { describe, expect, jest, test } from '@jest/globals';
import { act } from 'react';
import { Provider } from 'react-redux';
import { createRoot, type TestInstance } from 'test-renderer';

import { languageChanged } from '@/features/settings/settings-slice';
import { store } from '@/store';

import type { LessonBlock } from '../content/types';
import { chartProblems, type ChartBlock as ChartSpec } from '../lib/chart-rules';
import { ChartBlock } from './chart-block';
import { LessonBlocks } from './lesson-blocks';

// The native pieces the shared components draw with have no Jest implementation; stand-ins keep the tree real.
jest.mock('expo-glass-effect', () => ({ GlassView: 'GlassView', isLiquidGlassAvailable: () => false, isGlassEffectAPIAvailable: () => false }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-haptics', () => ({ impactAsync: async () => {}, notificationAsync: async () => {}, ImpactFeedbackStyle: { Light: 'light' }, NotificationFeedbackType: { Success: 'success' } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));
jest.mock('@/lib/clipboard', () => ({ copyText: async () => true }));
jest.mock('react-native-svg', () => ({ __esModule: true, default: 'Svg', Svg: 'Svg', Circle: 'Circle', G: 'G', Line: 'Line', Path: 'Path', Polygon: 'Polygon', Rect: 'Rect', Text: 'SvgText' }));
store.dispatch(languageChanged('en'));

const base = { type: 'chart' as const, title: 'Monthly sales', summary: 'Sales grew every month, from 12 units in January to 30 in March.' };

const bar: ChartSpec = { ...base, kind: 'bar', categories: ['Jan', 'Feb', 'Mar'], series: [{ name: 'Units', values: [12, 20, 30] }], yLabel: 'Units sold', xLabel: 'Month', caption: 'Source: the shop.' };
const groupedBar: ChartSpec = { ...base, kind: 'bar', unit: '₱', categories: ['North', 'South'], series: [{ name: '2025', values: [1200, 900] }, { name: '2026', values: [1500, 1100] }] };
const line: ChartSpec = { ...base, kind: 'line', unit: '%', categories: ['Q1', 'Q2', 'Q3'], series: [{ name: 'Margin', values: [-5, 3, 8] }, { name: 'Target', values: [2, 2, 2] }, { name: 'Last year', values: [1, 2, 4] }] };
const scatter: ChartSpec = { ...base, kind: 'scatter', xLabel: 'Ad spend', yLabel: 'Sales', points: [{ x: 1, y: 2, label: 'A' }, { x: 2, y: 4.5, label: 'B' }, { x: 3, y: 5 }, { x: 4, y: 7 }] };
const pie: ChartSpec = { ...base, kind: 'pie', unit: '$', slices: [{ label: 'North', value: 1 }, { label: 'South', value: 1 }, { label: 'East', value: 1 }] };

// The shapes that tend to break a chart's maths: nothing to draw, one value, negatives, huge numbers, many categories, crowded points.
const edges: ChartSpec[] = [
  { ...bar, series: [{ name: 'Units', values: [0, 0, 0] }] },
  { ...bar, series: [{ name: 'Units', values: [0, 7, 0] }] },
  { ...bar, series: [{ name: 'Units', values: [-4, 0, 9] }] },
  { ...bar, unit: '₱', series: [{ name: 'Units', values: [1234567, 98765432, 5] }] },
  { ...bar, categories: Array.from({ length: 14 }, (_, i) => `Category number ${i + 1}`), series: [{ name: 'Units', values: Array.from({ length: 14 }, (_, i) => i * 3) }] },
  { ...line, series: [{ name: 'Flat', values: [1e9, 1e9, 1e9] }] },
  { ...line, series: [{ name: 'Down', values: [-5, -3, -9] }] },
  { ...scatter, points: [{ x: 3, y: 3, label: 'Same' }, { x: 3, y: 3, label: 'Place' }, { x: 3, y: 3 }] },
  { ...scatter, points: Array.from({ length: 60 }, (_, i) => ({ x: i, y: (i * 7) % 13 })) },
  { ...pie, slices: [{ label: 'Big', value: 1e9 }, { label: 'Tiny', value: 0.0001 }] },
  { ...pie, slices: Array.from({ length: 7 }, (_, i) => ({ label: `Slice ${i + 1}`, value: i + 1 })) },
];

const textOf = (node: TestInstance | string): string => (typeof node === 'string' ? node : node.children.map((child) => textOf(child)).join(''));

/** Draws the block, gives it a width the way a real layout would, and returns what a screen reader and the picture contain. */
async function draw(block: LessonBlock, width = 320) {
  const renderer = createRoot();
  await act(async () => {
    renderer.render(
      <Provider store={store}>
        <LessonBlocks blocks={[block]} />
      </Provider>,
    );
  });
  const [card] = renderer.container.queryAll((node) => node.props.accessibilityRole === 'image');
  await act(async () => {
    (card.props.onLayout as (event: unknown) => void)({ nativeEvent: { layout: { width, height: 300, x: 0, y: 0 } } });
  });
  return { renderer, card: renderer.container.queryAll((node) => node.props.accessibilityRole === 'image')[0] };
}

describe('the chart block', () => {
  test('every fixture is a valid chart, so the tests below draw what authors may write', () => {
    for (const block of [bar, groupedBar, line, scatter, pie, ...edges]) expect(chartProblems(block)).toEqual([]);
  });

  test.each([
    ['bar', bar],
    ['grouped bar', groupedBar],
    ['line', line],
    ['scatter', scatter],
    ['pie', pie],
  ])('a %s chart is one image for a screen reader: the title and the summary', async (_name, block) => {
    const { renderer, card } = await draw(block);
    expect(renderer.container.queryAll((node) => node.props.accessibilityRole === 'image')).toHaveLength(1);
    expect(card.props.accessibilityLabel).toBe(`${block.title}. ${block.summary}`);
    expect(card.props.accessible).toBe(true);
    expect(textOf(renderer.container)).toContain(block.title);
    await act(async () => renderer.unmount());
  });

  test('draws bars, lines, dots and wedges for the data', async () => {
    const counts = async (block: LessonBlock, tag: string) => {
      const { renderer } = await draw(block);
      const found = renderer.container.queryAll((node) => node.type === tag).length;
      await act(async () => renderer.unmount());
      return found;
    };
    // Three bars (the plot has no other rect).
    expect(await counts(bar, 'Rect')).toBe(3);
    // Three series: three paths, and a marker per value.
    expect(await counts(line, 'Path')).toBe(3);
    expect(await counts(scatter, 'Circle')).toBe(4);
    expect(await counts(pie, 'Path')).toBe(3);
  });

  test('says the unit in the axis ticks and the value labels', async () => {
    const { renderer } = await draw(groupedBar);
    const shown = textOf(renderer.container);
    expect(shown).toContain('₱1,200');
    expect(shown).toContain('₱1,500');
    await act(async () => renderer.unmount());
  });

  test('a legend names every series of a multi-series chart, and a single series has none', async () => {
    const multi = await draw(line);
    for (const name of ['Margin', 'Target', 'Last year']) expect(textOf(multi.renderer.container)).toContain(name);
    await act(async () => multi.renderer.unmount());
    const single = await draw(bar);
    // "Units" is the series' name: it appears once, in the y axis title ("Units sold"), and not again as a legend entry.
    expect(textOf(single.renderer.container).match(/Units/g)).toHaveLength(1);
    await act(async () => single.renderer.unmount());
  });

  test('the pie legend gives each slice its value and a percentage, and the percentages add up to 100', async () => {
    const { renderer } = await draw(pie);
    const shown = textOf(renderer.container);
    expect(shown).toContain('34%');
    expect(shown.match(/33%/g)).toHaveLength(2);
    for (const label of ['North', 'South', 'East']) expect(shown).toContain(label);
    expect(shown).toContain('$1');
    await act(async () => renderer.unmount());
  });

  test('shows the caption outside the image, and the axis titles inside it', async () => {
    const { renderer } = await draw(bar);
    expect(textOf(renderer.container)).toContain('Source: the shop.');
    expect(textOf(renderer.container)).toContain('Units sold');
    expect(textOf(renderer.container)).toContain('Month');
    await act(async () => renderer.unmount());
  });

  test('does not throw on empty, single-value, negative, huge, crowded or overlapping data, at any width', async () => {
    for (const width of [120, 320, 700]) {
      for (const block of edges) {
        const { renderer, card } = await draw(block, width);
        expect(card.props.accessibilityLabel).toContain(block.title);
        expect(textOf(renderer.container)).not.toMatch(/NaN|undefined|Infinity/);
        await act(async () => renderer.unmount());
      }
    }
  });

  test('before it has a width it draws only its title (no NaN-sized picture)', async () => {
    const renderer = createRoot();
    await act(async () => {
      renderer.render(
        <Provider store={store}>
          <ChartBlock block={bar} />
        </Provider>,
      );
    });
    expect(renderer.container.queryAll((node) => node.type === 'Svg')).toHaveLength(0);
    expect(textOf(renderer.container)).toContain(bar.title);
    await act(async () => renderer.unmount());
  });
});
