import type { LessonBlock } from '../content/types';

export type ChartBlock = Extract<LessonBlock, { type: 'chart' }>;

/** The limits a `chart` block must stay inside so it stays readable on a phone. */
export const CHART_LIMITS = {
  titleMax: 80,
  summaryMin: 20,
  summaryMax: 400,
  categories: { min: 2, max: 14 },
  series: { min: 1, max: 3 },
  points: { min: 3, max: 60 },
  slices: { min: 2, max: 7 },
  labelMax: 40,
  unitMax: 12,
} as const;

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
/** Inline markup would be spoken and read aloud as symbols: a chart's title and summary are plain text. */
const hasMarkup = (text: string) => /\*\*|`/.test(text);

/** Everything wrong with a `chart` block, in plain words (empty: it can ship). Never throws, whatever the data looks like. */
export function chartProblems(block: ChartBlock): string[] {
  const problems: string[] = [];
  const { titleMax, summaryMin, summaryMax } = CHART_LIMITS;

  if (!isText(block.title)) problems.push('the chart has no title');
  else if (block.title.length > titleMax) problems.push(`the chart title is ${block.title.length} characters (at most ${titleMax})`);
  if (!isText(block.summary) || block.summary.trim().length < summaryMin || block.summary.length > summaryMax) {
    problems.push(`the chart summary needs ${summaryMin} to ${summaryMax} characters: say what it shows and its main takeaway`);
  }
  if ((isText(block.title) && hasMarkup(block.title)) || (isText(block.summary) && hasMarkup(block.summary))) {
    problems.push('the chart title and summary are plain text (no ** or `), because a screen reader and Listen say them as written');
  }
  for (const key of ['caption', 'xLabel', 'yLabel'] as const) {
    const value: unknown = block[key];
    if (value !== undefined && !isText(value)) problems.push(`the chart ${key} is empty: leave it out instead`);
    else if (typeof value === 'string' && key !== 'caption' && value.length > CHART_LIMITS.labelMax) problems.push(`the chart ${key} is longer than ${CHART_LIMITS.labelMax} characters`);
  }
  const unit: unknown = block.unit;
  if (unit !== undefined && (!isText(unit) || unit.length > CHART_LIMITS.unitMax)) problems.push(`the chart unit must be 1 to ${CHART_LIMITS.unitMax} characters, such as "₱", "%" or "units"`);

  const kind: unknown = block.kind;
  if (kind === 'bar' || kind === 'line') problems.push(...categoryProblems(block as Extract<ChartBlock, { kind: 'bar' | 'line' }>));
  else if (kind === 'scatter') problems.push(...scatterProblems(block as Extract<ChartBlock, { kind: 'scatter' }>));
  else if (kind === 'pie') problems.push(...pieProblems(block as Extract<ChartBlock, { kind: 'pie' }>));
  else problems.push(`the chart kind "${String(kind)}" is not bar, line, scatter or pie`);
  return problems;
}

function categoryProblems(block: Extract<ChartBlock, { kind: 'bar' | 'line' }>): string[] {
  const problems: string[] = [];
  const { categories: limit, series: seriesLimit } = CHART_LIMITS;
  const categories: unknown = block.categories;
  const series: unknown = block.series;
  const categoryCount = Array.isArray(categories) ? categories.length : 0;

  if (!Array.isArray(categories) || categoryCount < limit.min || categoryCount > limit.max) problems.push(`the chart needs ${limit.min} to ${limit.max} categories, has ${categoryCount}`);
  else if (categories.some((category) => !isText(category))) problems.push('a chart category is empty');

  if (!Array.isArray(series) || series.length < seriesLimit.min || series.length > seriesLimit.max) {
    problems.push(`the chart needs ${seriesLimit.min} to ${seriesLimit.max} series, has ${Array.isArray(series) ? series.length : 0}`);
    return problems;
  }
  const seen = new Set<string>();
  for (const entry of series as unknown[]) {
    const item = (entry ?? {}) as { name?: unknown; values?: unknown };
    if (!isText(item.name)) problems.push('a chart series has no name');
    else {
      const key = item.name.trim().toLowerCase();
      if (seen.has(key)) problems.push(`two chart series have the same name ("${item.name}")`);
      seen.add(key);
    }
    const label = isText(item.name) ? `series "${item.name}"` : 'a series';
    if (!Array.isArray(item.values)) problems.push(`${label} has no values`);
    else {
      if (item.values.length !== categoryCount) problems.push(`${label} has ${item.values.length} values for ${categoryCount} categories`);
      if (item.values.some((value) => !isNumber(value))) problems.push(`${label} has a value that is not a finite number`);
    }
  }
  return problems;
}

function scatterProblems(block: Extract<ChartBlock, { kind: 'scatter' }>): string[] {
  const problems: string[] = [];
  const { points: limit } = CHART_LIMITS;
  const points: unknown = block.points;
  if (!Array.isArray(points) || points.length < limit.min || points.length > limit.max) {
    return [`the chart needs ${limit.min} to ${limit.max} points, has ${Array.isArray(points) ? points.length : 0}`];
  }
  (points as unknown[]).forEach((entry, index) => {
    const point = (entry ?? {}) as { x?: unknown; y?: unknown; label?: unknown };
    if (!isNumber(point.x) || !isNumber(point.y)) problems.push(`point ${index + 1} needs a finite number for x and for y`);
    else if (point.label !== undefined && !isText(point.label)) problems.push(`point ${index + 1} has an empty label: leave it out instead`);
  });
  return problems;
}

function pieProblems(block: Extract<ChartBlock, { kind: 'pie' }>): string[] {
  const problems: string[] = [];
  const { slices: limit } = CHART_LIMITS;
  const slices: unknown = block.slices;
  if (!Array.isArray(slices) || slices.length < limit.min || slices.length > limit.max) {
    return [`the chart needs ${limit.min} to ${limit.max} slices, has ${Array.isArray(slices) ? slices.length : 0}`];
  }
  (slices as unknown[]).forEach((entry, index) => {
    const slice = (entry ?? {}) as { label?: unknown; value?: unknown };
    if (!isText(slice.label)) problems.push(`slice ${index + 1} has no label`);
    if (!isNumber(slice.value) || slice.value <= 0) problems.push(`slice ${index + 1} must have a value above zero`);
  });
  return problems;
}

/**
 * What Listen reads for a chart, and what `lessonScript` carries: the title, then the summary, as one group. The title gets a full stop unless
 * it already ends in a mark, so the two never run together. English only on purpose: it adds no words of its own to translate.
 */
export function chartNarration(block: Pick<ChartBlock, 'title' | 'summary'>): string {
  const title = block.title.trim();
  return `${/[.!?…:;]$/.test(title) ? title : `${title}.`} ${block.summary.trim()}`;
}
