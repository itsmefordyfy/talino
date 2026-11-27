/**
 * The pure maths behind the `chart` lesson block (`components/chart-block.tsx`): round axis values, scales, number text, label thinning and
 * pie percentages. No React, no native imports, so it is tested on its own (`chart-math.test.ts`).
 */

export type Scale = { min: number; max: number; step: number; ticks: number[] };

const finite = (value: number) => (Number.isFinite(value) ? value : 0);
/** Drops the float noise of `k * step` (0.1 * 3 = 0.30000000000000004) without changing a real value. */
const clean = (value: number) => Number(value.toPrecision(12));

/**
 * An axis from `min` to `max` rounded outward to a round step (1, 2 or 5 times a power of ten) with about five ticks, so the data always
 * fits and every tick is a tidy number. All zeros gets 0 to 4; a single value gets room on both sides.
 */
export function niceScale(min: number, max: number, target = 5): Scale {
  let lo = finite(min);
  let hi = finite(max);
  if (lo > hi) [lo, hi] = [hi, lo];
  if (lo === hi) {
    if (lo === 0) return { min: 0, max: 4, step: 1, ticks: [0, 1, 2, 3, 4] };
    const room = Math.abs(lo) / 2;
    lo -= room;
    hi += room;
  }
  const raw = (hi - lo) / Math.max(1, target - 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  const ratio = raw / power;
  // Rounded to the nearest of 1, 2, 5, 10 on a log scale (the thresholds are the geometric midpoints).
  const step = (ratio >= Math.sqrt(50) ? 10 : ratio >= Math.sqrt(10) ? 5 : ratio >= Math.sqrt(2) ? 2 : 1) * power;
  const first = Math.floor(lo / step + 1e-9);
  const last = Math.ceil(hi / step - 1e-9);
  const ticks: number[] = [];
  for (let k = first; k <= last && ticks.length < 12; k += 1) {
    const tick = clean(k * step);
    if (ticks[ticks.length - 1] !== tick) ticks.push(tick);
  }
  if (ticks.length < 2) return { min: lo - 1, max: hi + 1, step: 1, ticks: [lo - 1, hi + 1] };
  return { min: ticks[0], max: ticks[ticks.length - 1], step, ticks };
}

/**
 * The range a chart's value axis has to cover. `zero` always includes zero (bars: their length is the value). `auto` includes zero unless
 * every value sits far from it (a line of 98 to 102 would be a flat line on a 0 to 100 axis), so the trend stays visible.
 */
export function chartDomain(values: readonly number[], mode: 'zero' | 'auto'): [number, number] {
  const numbers = values.filter(Number.isFinite);
  if (numbers.length === 0) return [0, 0];
  const lo = Math.min(...numbers);
  const hi = Math.max(...numbers);
  if (mode === 'zero') return [Math.min(lo, 0), Math.max(hi, 0)];
  if (lo >= 0) return lo <= hi / 2 ? [0, hi] : [lo, hi];
  if (hi <= 0) return hi >= lo / 2 ? [lo, 0] : [lo, hi];
  return [lo, hi];
}

/** `1,234,567.5`: thousands separators, at most `maxDecimals` decimals, no trailing zeros, never "-0". Never throws. */
export function formatNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Number(value.toFixed(maxDecimals));
  if (rounded === 0) return '0';
  const text = String(rounded);
  if (!/^-?\d+(\.\d+)?$/.test(text)) return text;
  const [whole, fraction] = text.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction ? `${grouped}.${fraction}` : grouped;
}

const COMPACT_UNITS = [
  { suffix: 'B', size: 1e9 },
  { suffix: 'M', size: 1e6 },
  { suffix: 'K', size: 1e3 },
] as const;

/** `12K`, `1.5M`, `3.2B`; under a thousand it is the plain number. A value that would round up to "1000K" is written as "1M". */
export function formatCompact(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  for (let i = 0; i < COMPACT_UNITS.length; i += 1) {
    const { suffix, size } = COMPACT_UNITS[i];
    if (abs < size) continue;
    const scaled = Number((value / size).toFixed(maxDecimals));
    if (Math.abs(scaled) >= 1000 && i > 0) {
      const bigger = COMPACT_UNITS[i - 1];
      return `${formatNumber(value / bigger.size, maxDecimals)}${bigger.suffix}`;
    }
    return `${formatNumber(scaled, maxDecimals)}${suffix}`;
  }
  return formatNumber(value, maxDecimals);
}

/** Axis tick text: compact (K, M, B) once the axis reaches 10,000, otherwise with as many decimals as the step needs (0.25, 0.5, 2,500). */
export function formatTick(value: number, step: number, axisMax: number): string {
  if (Math.abs(axisMax) >= 10000 || Math.abs(value) >= 10000) return formatCompact(value);
  let decimals = 0;
  while (decimals < 3 && Math.abs(step * 10 ** decimals - Math.round(step * 10 ** decimals)) > 1e-6) decimals += 1;
  return formatNumber(value, decimals);
}

/**
 * Puts the author's `unit` on a formatted number. A currency symbol (₱, $, €, US$) goes in front, after any minus sign; a unit that starts
 * with a symbol (%, °C) follows the number directly; a word (units, kg) follows it after a space.
 */
export function withUnit(text: string, unit?: string): string {
  const mark = unit?.trim();
  if (!mark) return text;
  if (/\p{Sc}/u.test(mark)) return text.startsWith('-') ? `-${mark}${text.slice(1)}` : `${mark}${text}`;
  return /^[\p{L}\p{N}]/u.test(mark) ? `${text} ${mark}` : `${text}${mark}`;
}

/**
 * A number written on a chart mark (a bar's value) that fits in `maxWidth`: with separators if there is room, else compact (12.5K), else null
 * so the caller leaves the label off rather than let it run into its neighbour.
 */
export function valueLabel(value: number, unit: string | undefined, maxWidth: number, charWidth: number): string | null {
  for (const text of [withUnit(formatNumber(value), unit), withUnit(formatCompact(value, 1), unit)]) {
    if (text.length * charWidth <= maxWidth) return text;
  }
  return null;
}

/** How the x labels are drawn so they never overlap: show every `every`-th one, each cut to `maxChars` characters. */
export type LabelPlan = { every: number; maxChars: number };

const LABEL_FILL = 0.92;
const LABEL_CAP = 18;
/** A label is cut (with an ellipsis) at this length before labels are skipped instead: "North…" still tells categories apart. */
const MIN_CUT = 6;

/**
 * Decides how to fit `labels` along an axis where each category has `slot` pixels and a character takes `charWidth`: all of them in full if
 * they fit, else cut a little if that leaves a readable word, else show every 2nd, 3rd... label (a skipped label's room goes to its
 * neighbour). The longest label drawn always fits the room between two drawn labels.
 */
export function planLabels(labels: readonly string[], slot: number, charWidth: number): LabelPlan {
  const count = labels.length;
  if (count === 0) return { every: 1, maxChars: 1 };
  const fullChars = Math.min(LABEL_CAP, Math.max(1, ...labels.map((label) => label.trim().length)));
  const room = (every: number) => Math.max(1, Math.floor((every * slot * LABEL_FILL) / charWidth));
  if (room(1) >= fullChars) return { every: 1, maxChars: fullChars };
  if (room(1) >= Math.min(fullChars, MIN_CUT)) return { every: 1, maxChars: room(1) };
  for (let every = 2; every <= count; every += 1) {
    if (room(every) >= fullChars) return { every, maxChars: fullChars };
  }
  return { every: count, maxChars: Math.min(fullChars, room(count)) };
}

/** `Northwest` at 6 is `North…`: the result is never longer than `maxChars`. */
export function truncateLabel(label: string, maxChars: number): string {
  const text = label.trim();
  if (text.length <= maxChars) return text;
  if (maxChars <= 1) return '…';
  return `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

/** Whole percentages of `values` that add up to exactly 100 (largest remainder: the spare points go to the biggest fractions, the earliest on a tie). */
export function percentages(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + (Number.isFinite(value) && value > 0 ? value : 0), 0);
  if (values.length === 0 || total <= 0) return values.map(() => 0);
  const exact = values.map((value) => (Number.isFinite(value) && value > 0 ? (value * 100) / total : 0));
  const result = exact.map(Math.floor);
  let spare = 100 - result.reduce((sum, value) => sum + value, 0);
  const order = exact.map((value, index) => ({ index, fraction: value - Math.floor(value) })).sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const { index } of order) {
    if (spare <= 0) break;
    result[index] += 1;
    spare -= 1;
  }
  return result;
}

/** A slice too small to round to 1% reads "<1%", never "0%" beside a slice that exists. */
export const formatPercent = (percent: number) => (percent <= 0 ? '<1%' : `${percent}%`);

/** Maps a number in `[d0, d1]` onto `[r0, r1]` (either direction). A flat domain maps to the middle of the range. */
export function linearScale(d0: number, d1: number, r0: number, r1: number): (value: number) => number {
  if (d1 === d0) return () => (r0 + r1) / 2;
  return (value) => r0 + ((value - d0) / (d1 - d0)) * (r1 - r0);
}

/** A point on a circle; the angle runs clockwise from 12 o'clock, in radians. */
export const polar = (cx: number, cy: number, r: number, angle: number) => ({ x: cx + r * Math.sin(angle), y: cy - r * Math.cos(angle) });

const round2 = (value: number) => String(Math.round(value * 100) / 100);

/** The SVG path of a pie wedge from `start` to `end` (radians, clockwise from 12 o'clock). A whole circle is cut a hair short so it still draws. */
export function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const sweep = Math.min(end - start, Math.PI * 2 - 1e-4);
  const from = polar(cx, cy, r, start);
  const to = polar(cx, cy, r, start + sweep);
  return `M${round2(cx)} ${round2(cy)}L${round2(from.x)} ${round2(from.y)}A${round2(r)} ${round2(r)} 0 ${sweep > Math.PI ? 1 : 0} 1 ${round2(to.x)} ${round2(to.y)}Z`;
}

export type Rect = { x: number; y: number; width: number; height: number };

export const rectsOverlap = (a: Rect, b: Rect) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
