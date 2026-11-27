import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { LessonBlock } from '../content/types';
import { arcPath, chartDomain, formatNumber, formatPercent, formatTick, linearScale, niceScale, percentages, planLabels, rectsOverlap, truncateLabel, valueLabel, withUnit, type Rect as Box } from '../lib/chart-math';

type ChartSpec = Extract<LessonBlock, { type: 'chart' }>;
type CategorySpec = Extract<ChartSpec, { kind: 'bar' | 'line' }>;
type ScatterSpec = Extract<ChartSpec, { kind: 'scatter' }>;
type PieSpec = Extract<ChartSpec, { kind: 'pie' }>;

export type ChartBlockProps = {
  block: ChartSpec;
};

/** Series colours, in order. Bars are told apart by position and the legend, lines also by marker shape and dash, so colour is never the only cue. */
const SERIES_COLORS: readonly ThemeColor[] = ['primary', 'statusOk', 'statusWarn'];
const SERIES_SHAPES = ['circle', 'square', 'diamond'] as const;
const SERIES_DASH = [undefined, '7 4', '2 4'] as const;
/** Pie slices: seven apart tones of the theme, read clockwise from 12 o'clock in the same order as the legend. */
const SLICE_COLORS: readonly ThemeColor[] = ['primary', 'statusOk', 'statusWarn', 'secondary', 'statusDanger', 'textSecondary', 'success'];

const CARD_PADDING = Spacing.three;
const BASE_HEIGHT = 220;
const MARKER = 4.5;

/**
 * A data chart for a lesson (bar, line, scatter or pie) drawn with react-native-svg from the numbers in the block: no network, no image, theme
 * tokens only. The whole card is one accessible image whose label is the title and the summary (the same words Listen reads).
 */
export function ChartBlock({ block }: ChartBlockProps) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  // SVG text does not follow the phone's text size by itself: this scales it (and the plot's height) a little, never past 1.4x.
  const text = Math.min(Math.max(fontScale, 1), 1.4);
  const inner = Math.max(0, Math.floor(width) - CARD_PADDING * 2);
  const height = Math.round(BASE_HEIGHT * (1 + (text - 1) * 0.5));

  return (
    <View style={styles.root}>
      <View
        style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${block.title}. ${block.summary}`}>
        <ThemedText type="cardTitle">{block.title}</ThemedText>
        {inner === 0 ? (
          <View style={{ height }} />
        ) : block.kind === 'pie' ? (
          <PieChart block={block} width={inner} text={text} />
        ) : block.kind === 'scatter' ? (
          <ScatterChart block={block} width={inner} height={height} text={text} />
        ) : (
          <CategoryChart block={block} width={inner} height={height} text={text} />
        )}
      </View>
      {block.caption ? (
        <ThemedText type="secondary" themeColor="textSecondary">
          {block.caption}
        </ThemedText>
      ) : null}
    </View>
  );
}

type FrameProps = { width: number; height: number; text: number };

/** The plot rectangle inside the SVG once room is kept for the tick labels and the axis titles. */
function frameOf({ width, height, text }: FrameProps, tickLabels: readonly string[], hasXTitle: boolean, hasYTitle: boolean, xTickRoom: boolean) {
  const fontSize = 11 * text;
  const charWidth = fontSize * 0.6;
  const widest = Math.max(1, ...tickLabels.map((label) => label.length));
  const left = widest * charWidth + 10 + (hasYTitle ? fontSize + 6 : 0);
  const right = 10;
  const top = fontSize + 6;
  const bottom = (xTickRoom ? fontSize + 10 : 6) + (hasXTitle ? fontSize + 6 : 0);
  return { fontSize, charWidth, left, right, top, bottom, x0: left, x1: width - right, y0: top, y1: height - bottom };
}

type Frame = ReturnType<typeof frameOf>;

/** Grid lines, y tick labels and the axis titles shared by the bar, line and scatter charts. */
function Axes({ frame, ticks, labels, y, zeroAt, xTitle, yTitle, height }: { frame: Frame; ticks: readonly number[]; labels: readonly string[]; y: (value: number) => number; zeroAt: number | null; xTitle?: string; yTitle?: string; height: number }) {
  const theme = useTheme();
  const { fontSize } = frame;
  const middleY = (frame.y0 + frame.y1) / 2;
  return (
    <>
      {ticks.map((tick, index) => (
        <G key={index}>
          <Line x1={frame.x0} x2={frame.x1} y1={y(tick)} y2={y(tick)} stroke={theme.border} strokeWidth={1} />
          <SvgText x={frame.x0 - 6} y={y(tick) + fontSize * 0.35} fontSize={fontSize} fontFamily={Fonts.sans} fill={theme.textSecondary} textAnchor="end">
            {labels[index]}
          </SvgText>
        </G>
      ))}
      {zeroAt !== null ? <Line x1={frame.x0} x2={frame.x1} y1={zeroAt} y2={zeroAt} stroke={theme.textTertiary} strokeWidth={1.5} /> : null}
      {xTitle ? (
        <SvgText x={(frame.x0 + frame.x1) / 2} y={height - 3} fontSize={fontSize} fontFamily={Fonts.sans} fill={theme.textSecondary} textAnchor="middle">
          {xTitle}
        </SvgText>
      ) : null}
      {yTitle ? (
        <G rotation={-90} origin={`${fontSize}, ${middleY}`}>
          <SvgText x={fontSize} y={middleY + fontSize * 0.35} fontSize={fontSize} fontFamily={Fonts.sans} fill={theme.textSecondary} textAnchor="middle">
            {yTitle}
          </SvgText>
        </G>
      ) : null}
      <Line x1={frame.x0} x2={frame.x1} y1={frame.y1} y2={frame.y1} stroke={theme.textTertiary} strokeWidth={1} />
    </>
  );
}

function Marker({ shape, x, y, color, ring }: { shape: (typeof SERIES_SHAPES)[number]; x: number; y: number; color: string; ring: string }) {
  if (shape === 'square') return <Rect x={x - MARKER} y={y - MARKER} width={MARKER * 2} height={MARKER * 2} fill={color} stroke={ring} strokeWidth={1.5} />;
  if (shape === 'diamond') {
    const r = MARKER + 1.5;
    return <Polygon points={`${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`} fill={color} stroke={ring} strokeWidth={1.5} />;
  }
  return <Circle cx={x} cy={y} r={MARKER} fill={color} stroke={ring} strokeWidth={1.5} />;
}

function CategoryChart({ block, width, height, text }: { block: CategorySpec } & FrameProps) {
  const theme = useTheme();
  const isBar = block.kind === 'bar';
  const { categories, series } = block;
  const all = series.flatMap((entry) => entry.values);
  const [lo, hi] = chartDomain(all, isBar ? 'zero' : 'auto');
  const scale = niceScale(lo, hi);
  const axisMax = Math.max(Math.abs(scale.min), Math.abs(scale.max));
  const labels = scale.ticks.map((tick) => withUnit(formatTick(tick, scale.step, axisMax), block.unit));
  const frame = frameOf({ width, height, text }, labels, !!block.xLabel, !!block.yLabel, true);
  const y = linearScale(scale.min, scale.max, frame.y1, frame.y0);
  const slot = (frame.x1 - frame.x0) / categories.length;
  const plan = planLabels(categories, slot, frame.charWidth);
  const zeroAt = scale.min < 0 && scale.max > 0 ? y(0) : null;
  const base = y(Math.max(scale.min, Math.min(0, scale.max)));
  const groupWidth = slot * 0.72;
  const barWidth = Math.max(2, (groupWidth - (series.length - 1) * 2) / series.length);
  const showValues = isBar && categories.length * series.length <= 8;
  const colorOf = (index: number) => theme[SERIES_COLORS[index]];

  return (
    <View style={styles.stack}>
      <Svg width={width} height={height}>
        <Axes frame={frame} ticks={scale.ticks} labels={labels} y={y} zeroAt={zeroAt} xTitle={block.xLabel} yTitle={block.yLabel} height={height} />
        {categories.map((category, index) => {
          if (index % plan.every !== 0) return null;
          const shown = truncateLabel(category, plan.maxChars);
          const centre = frame.x0 + slot * (index + 0.5);
          const half = (shown.length * frame.charWidth) / 2;
          // A wide label on the first or last category could poke out of the picture: anchor it to the edge instead.
          const anchor = centre - half < 0 ? 'start' : centre + half > width ? 'end' : 'middle';
          const at = anchor === 'start' ? 0 : anchor === 'end' ? width : centre;
          return (
            <SvgText key={index} x={at} y={frame.y1 + frame.fontSize + 4} fontSize={frame.fontSize} fontFamily={Fonts.sans} fill={theme.textSecondary} textAnchor={anchor}>
              {shown}
            </SvgText>
          );
        })}
        {isBar
          ? series.map((entry, seriesIndex) =>
              entry.values.map((value, index) => {
                const x = frame.x0 + slot * index + (slot - groupWidth) / 2 + seriesIndex * (barWidth + 2);
                const top = Math.min(y(value), base);
                const bar = Math.abs(y(value) - base);
                const label = showValues ? valueLabel(value, block.unit, Math.max(slot - 4, barWidth + 2), frame.charWidth) : null;
                return (
                  <G key={`${seriesIndex}-${index}`}>
                    {bar > 0 ? <Rect x={x} y={top} width={barWidth} height={bar} rx={Math.min(3, barWidth / 2)} fill={colorOf(seriesIndex)} /> : null}
                    {label ? (
                      <SvgText x={x + barWidth / 2} y={value < 0 ? top + bar + frame.fontSize + 1 : top - 4} fontSize={frame.fontSize} fontFamily={Fonts.sans} fill={theme.text} textAnchor="middle">
                        {label}
                      </SvgText>
                    ) : null}
                  </G>
                );
              }),
            )
          : series.map((entry, seriesIndex) => {
              const points = entry.values.map((value, index) => ({ x: frame.x0 + slot * (index + 0.5), y: y(value) }));
              const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join('');
              return (
                <G key={seriesIndex}>
                  <Path d={path} fill="none" stroke={colorOf(seriesIndex)} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={SERIES_DASH[seriesIndex]} />
                  {points.map((point, index) => (
                    <Marker key={index} shape={SERIES_SHAPES[seriesIndex]} x={point.x} y={point.y} color={colorOf(seriesIndex)} ring={theme.backgroundElement} />
                  ))}
                </G>
              );
            })}
      </Svg>
      {series.length > 1 ? (
        <View style={styles.legend}>
          {series.map((entry, index) => (
            <View key={index} style={styles.legendItem}>
              <Svg width={28} height={14}>
                {isBar ? (
                  <Rect x={7} y={2} width={14} height={10} rx={3} fill={colorOf(index)} />
                ) : (
                  <>
                    <Line x1={0} x2={28} y1={7} y2={7} stroke={colorOf(index)} strokeWidth={2.5} strokeDasharray={SERIES_DASH[index]} />
                    <Marker shape={SERIES_SHAPES[index]} x={14} y={7} color={colorOf(index)} ring={theme.backgroundElement} />
                  </>
                )}
              </Svg>
              <ThemedText type="secondary" themeColor="textSecondary">
                {entry.name}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function ScatterChart({ block, width, height, text }: { block: ScatterSpec } & FrameProps) {
  const theme = useTheme();
  const { points } = block;
  const [xLo, xHi] = chartDomain(points.map((point) => point.x), 'auto');
  const [yLo, yHi] = chartDomain(points.map((point) => point.y), 'auto');
  const xScale = niceScale(xLo, xHi);
  const yScale = niceScale(yLo, yHi);
  const yAxisMax = Math.max(Math.abs(yScale.min), Math.abs(yScale.max));
  const xAxisMax = Math.max(Math.abs(xScale.min), Math.abs(xScale.max));
  const yLabels = yScale.ticks.map((tick) => withUnit(formatTick(tick, yScale.step, yAxisMax), block.unit));
  const xLabels = xScale.ticks.map((tick) => formatTick(tick, xScale.step, xAxisMax));
  const frame = frameOf({ width, height, text }, yLabels, !!block.xLabel, !!block.yLabel, true);
  const x = linearScale(xScale.min, xScale.max, frame.x0, frame.x1);
  const y = linearScale(yScale.min, yScale.max, frame.y1, frame.y0);
  // Tick labels along the bottom: every other one (or fewer) when they would touch.
  const spacing = (frame.x1 - frame.x0) / Math.max(1, xScale.ticks.length - 1);
  const widest = Math.max(1, ...xLabels.map((label) => label.length)) * frame.charWidth;
  const every = Math.max(1, Math.ceil((widest * 1.4) / spacing));
  const placed: Box[] = [];
  const named = points.length <= 8;

  return (
    <Svg width={width} height={height}>
      <Axes frame={frame} ticks={yScale.ticks} labels={yLabels} y={y} zeroAt={null} xTitle={block.xLabel} yTitle={block.yLabel} height={height} />
      {xScale.ticks.map((tick, index) =>
        index % every === 0 ? (
          <SvgText key={index} x={x(tick)} y={frame.y1 + frame.fontSize + 4} fontSize={frame.fontSize} fontFamily={Fonts.sans} fill={theme.textSecondary} textAnchor={index === 0 ? 'start' : index === xScale.ticks.length - 1 ? 'end' : 'middle'}>
            {xLabels[index]}
          </SvgText>
        ) : null,
      )}
      {points.map((point, index) => (
        <Circle key={index} cx={x(point.x)} cy={y(point.y)} r={MARKER} fill={theme.primary} fillOpacity={0.85} stroke={theme.backgroundElement} strokeWidth={1.5} />
      ))}
      {named
        ? points.map((point, index) => {
            if (!point.label) return null;
            const label = truncateLabel(point.label, 14);
            const labelWidth = label.length * frame.charWidth;
            const px = x(point.x);
            const py = y(point.y);
            const flip = px + 8 + labelWidth > width;
            const box: Box = { x: flip ? px - 8 - labelWidth : px + 8, y: py - frame.fontSize / 2 - 2, width: labelWidth, height: frame.fontSize + 4 };
            // A label that would sit on another label is left off: the dot still shows, and the summary names what matters.
            if (placed.some((other) => rectsOverlap(other, box))) return null;
            placed.push(box);
            return (
              <SvgText key={index} x={flip ? px - 8 : px + 8} y={py + frame.fontSize * 0.35} fontSize={frame.fontSize} fontFamily={Fonts.sans} fill={theme.text} textAnchor={flip ? 'end' : 'start'}>
                {label}
              </SvgText>
            );
          })
        : null}
    </Svg>
  );
}

function PieChart({ block, width, text }: { block: PieSpec; width: number; text: number }) {
  const theme = useTheme();
  const { slices } = block;
  // Slices run clockwise from 12 o'clock in the legend's order.
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const shares = percentages(slices.map((slice) => slice.value));
  const size = Math.round(Math.min(width, 200 * text));
  const r = size / 2 - 2;
  const wedges = slices.map((_, index) => {
    const before = slices.slice(0, index).reduce((sum, slice) => sum + slice.value, 0);
    return { index, start: (before / total) * Math.PI * 2, end: ((before + slices[index].value) / total) * Math.PI * 2 };
  });

  return (
    <View style={styles.stack}>
      <View style={styles.pie}>
        <Svg width={size} height={size}>
          {wedges.map((wedge) => (
            <Path key={wedge.index} d={arcPath(size / 2, size / 2, r, wedge.start, wedge.end)} fill={theme[SLICE_COLORS[wedge.index]]} stroke={theme.backgroundElement} strokeWidth={2} strokeLinejoin="round" />
          ))}
        </Svg>
      </View>
      <View style={styles.pieLegend}>
        {slices.map((slice, index) => (
          <View key={index} style={styles.pieRow}>
            <View style={[styles.swatch, { backgroundColor: theme[SLICE_COLORS[index]] }]} />
            <ThemedText type="secondary" style={styles.pieLabel}>
              {slice.label}
            </ThemedText>
            <ThemedText type="secondary" themeColor="textSecondary" tabular>
              {withUnit(formatNumber(slice.value), block.unit)}
            </ThemedText>
            <ThemedText type="secondarySemiBold" tabular style={styles.percent}>
              {formatPercent(shares[index])}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.two,
  },
  card: {
    gap: Spacing.two,
    padding: CARD_PADDING,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.medium,
    borderCurve: 'continuous',
  },
  stack: {
    gap: Spacing.two,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
    rowGap: Spacing.one,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  pie: {
    alignItems: 'center',
  },
  pieLegend: {
    gap: Spacing.one,
  },
  pieRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
    borderCurve: 'continuous',
  },
  pieLabel: {
    flex: 1,
  },
  percent: {
    minWidth: 40,
    textAlign: 'right',
  },
});
