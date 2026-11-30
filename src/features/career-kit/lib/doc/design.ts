/**
 * How a career-kit document looks, apart from what it says: colours, type, heading and header styles, columns, spacing, margins and
 * paper. A theme is only a set of colours; everything else is set separately, so a learner can take Elegant's colours with Minimal's
 * layout. Every value is checked on the way in (`parseDesign`), so a stored design can never make a page the exporters can't print.
 * No native imports.
 */

export const THEME_IDS = ['professional', 'minimal', 'modern', 'creative', 'elegant', 'monochrome', 'corporate'] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export type ThemeChoice = ThemeId | 'custom';

export type KitColors = {
  /** The name, the header band, bars and the price table's header. */
  primary: string;
  /** Rules, dates and small marks. */
  accent: string;
  /** Body text. */
  text: string;
  /** The sidebar panel, tinted heading blocks and table stripes. */
  surface: string;
  /** The paper. */
  page: string;
};
export const COLOR_KEYS = ['primary', 'accent', 'text', 'surface', 'page'] as const satisfies readonly (keyof KitColors)[];

/** Ink and paper as they print: dark enough to read, and each pair passes `contrastRatio` for the text it carries. */
export const THEMES: Record<ThemeId, KitColors> = {
  professional: { primary: '#1E2A5A', accent: '#3B5BA9', text: '#1B2230', surface: '#EEF1F8', page: '#FFFFFF' },
  minimal: { primary: '#111827', accent: '#6B7280', text: '#1F2937', surface: '#F3F4F6', page: '#FFFFFF' },
  modern: { primary: '#5B3FD9', accent: '#0F766E', text: '#1F2430', surface: '#F1EEFD', page: '#FFFFFF' },
  creative: { primary: '#C2410C', accent: '#0E7490', text: '#1C1917', surface: '#FFF1E6', page: '#FFFFFF' },
  elegant: { primary: '#7F1D1D', accent: '#A16207', text: '#292524', surface: '#F5EFE6', page: '#FBF7F0' },
  monochrome: { primary: '#000000', accent: '#4B5563', text: '#111111', surface: '#EDEDED', page: '#FFFFFF' },
  corporate: { primary: '#0A4D8C', accent: '#475569', text: '#0F172A', surface: '#E8F0F8', page: '#FFFFFF' },
};

/** The swatches offered when picking a colour by hand: a spread of dark inks, brights and light tints. */
export const SWATCHES = [
  '#000000', '#1F2937', '#475569', '#6B7280', '#9CA3AF', '#FFFFFF',
  '#1E2A5A', '#0A4D8C', '#2563EB', '#0E7490', '#0F766E', '#15803D',
  '#4D7C0F', '#A16207', '#C2410C', '#B91C1C', '#9F1239', '#7F1D1D',
  '#5B3FD9', '#7E22CE', '#BE185D', '#292524', '#F3F4F6', '#EEF1F8',
  '#F1EEFD', '#E8F0F8', '#FFF1E6', '#F5EFE6', '#FBF7F0', '#E7F5EC',
] as const;

export const FONT_IDS = ['sans', 'serif', 'mono'] as const;
export type FontId = (typeof FONT_IDS)[number];
/** System fonts only: a print WebView and Word have none of the app's own. */
export const FONT_STACKS: Record<FontId, string> = {
  sans: "-apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif",
  serif: "Georgia, 'Times New Roman', Times, serif",
  mono: "'SF Mono', Menlo, Consolas, 'Courier New', monospace",
};
/** The same three, as Word names them. */
export const WORD_FONTS: Record<FontId, string> = { sans: 'Arial', serif: 'Georgia', mono: 'Courier New' };

/** Section headings: a thin rule under, capitals with a rule, a thick bar under, plain coloured text, or a tinted block behind. */
export const HEADING_STYLES = ['rule', 'caps', 'bar', 'plain', 'block'] as const;
export type HeadingStyle = (typeof HEADING_STYLES)[number];

/** The top of the page: left-aligned, centred, or on a filled band. */
export const HEADER_STYLES = ['left', 'center', 'band'] as const;
export type HeaderStyle = (typeof HEADER_STYLES)[number];

/** What closes the header. */
export const DIVIDERS = ['none', 'line', 'thick', 'dots'] as const;
export type Divider = (typeof DIVIDERS)[number];

/** One column, or a narrow column (the sidebar) on the left or right of the main one. */
export const COLUMN_LAYOUTS = ['one', 'left', 'right'] as const;
export type ColumnLayout = (typeof COLUMN_LAYOUTS)[number];

export const SPACINGS = ['compact', 'comfortable', 'relaxed'] as const;
export type Spacing = (typeof SPACINGS)[number];
export const MARGINS = ['narrow', 'normal', 'wide'] as const;
export type Margins = (typeof MARGINS)[number];

/** Letter is the Philippine "short bond" and the US standard. */
export const PAPERS = ['letter', 'a4'] as const;
export type Paper = (typeof PAPERS)[number];
/** In points (1/72 inch), the unit the print module takes. */
export const PAPER_POINTS: Record<Paper, { width: number; height: number }> = { letter: { width: 612, height: 792 }, a4: { width: 595, height: 842 } };
/** The same pages in twips (1/20 point), exactly as Word defines them. */
export const PAPER_TWIPS: Record<Paper, { width: number; height: number }> = { letter: { width: 12240, height: 15840 }, a4: { width: 11906, height: 16838 } };

export const SCALE = { min: 0.85, max: 1.3, step: 0.05 } as const;

export type KitDesign = {
  theme: ThemeChoice;
  colors: KitColors;
  font: FontId;
  /** Multiplies every type size: 1 is the template's own. */
  scale: number;
  heading: HeadingStyle;
  header: HeaderStyle;
  divider: Divider;
  columns: ColumnLayout;
  spacing: Spacing;
  margins: Margins;
  paper: Paper;
  /** A thin line around the page, in the accent colour. */
  border: boolean;
};

export const DEFAULT_DESIGN: KitDesign = { theme: 'professional', colors: THEMES.professional, font: 'sans', scale: 1, heading: 'rule', header: 'left', divider: 'line', columns: 'one', spacing: 'comfortable', margins: 'normal', paper: 'letter', border: false };

// ---- Colours ----

const HEX = /^#[0-9a-f]{6}$/i;

/** "#aBc" and "abc" become "#AABBCC"; anything that isn't a colour is null. */
export function normalizeHex(value: string): string | null {
  const text = value.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(text)) return `#${text.replace(/./g, (char) => char + char)}`.toUpperCase();
  return /^[0-9a-f]{6}$/i.test(text) ? `#${text}`.toUpperCase() : null;
}

export const isHex = (value: unknown): value is string => typeof value === 'string' && HEX.test(value);

function channel(value: number): number {
  const unit = value / 255;
  return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a `#RRGGBB` colour. */
export function luminance(hex: string): number {
  const number = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((number >> 16) & 255) + 0.7152 * channel((number >> 8) & 255) + 0.0722 * channel(number & 255);
}

/** WCAG contrast ratio, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** White or near-black, whichever reads better on `background`: the text on a filled band. */
export function readableOn(background: string): string {
  return contrastRatio('#FFFFFF', background) >= contrastRatio('#111111', background) ? '#FFFFFF' : '#111111';
}

export type DesignWarning = 'text' | 'primary' | 'accent';

/** The colour pairs that would be hard to read on the page: body text under 4.5:1, the name and headings under 3:1, small dates and rules under 3:1. */
export function designWarnings(colors: KitColors): DesignWarning[] {
  const warnings: DesignWarning[] = [];
  if (contrastRatio(colors.text, colors.page) < 4.5) warnings.push('text');
  if (contrastRatio(colors.primary, colors.page) < 3) warnings.push('primary');
  if (contrastRatio(colors.accent, colors.page) < 3) warnings.push('accent');
  return warnings;
}

// ---- Choosing and checking ----

const pick = <T extends string>(ids: readonly T[], value: unknown, fallback: T): T => (ids.includes(value as T) ? (value as T) : fallback);

export function clampScale(value: unknown): number {
  const number = typeof value === 'number' && Number.isFinite(value) ? value : 1;
  const stepped = Math.round(number / SCALE.step) * SCALE.step;
  return Math.round(Math.min(SCALE.max, Math.max(SCALE.min, stepped)) * 100) / 100;
}

export function parseColors(value: unknown, fallback: KitColors = THEMES.professional): KitColors {
  const raw = typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const color = (key: keyof KitColors) => {
    const normalized = typeof raw[key] === 'string' ? normalizeHex(raw[key]) : null;
    return normalized ?? fallback[key];
  };
  return { primary: color('primary'), accent: color('accent'), text: color('text'), surface: color('surface'), page: color('page') };
}

const sameColors = (a: KitColors, b: KitColors) => COLOR_KEYS.every((key) => a[key] === b[key]);

/** The named theme these colours are exactly, else custom: a theme is never stored separately from the colours it names, so the two can't disagree. */
export const themeOf = (colors: KitColors): ThemeChoice => THEME_IDS.find((id) => sameColors(colors, THEMES[id])) ?? 'custom';

/** A stored design, checked: unknown values fall back to `base`'s, and the theme is whichever named theme the colours are exactly (else custom). */
export function parseDesign(value: unknown, base: KitDesign = DEFAULT_DESIGN): KitDesign {
  const raw = typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const colors = parseColors(raw.colors, base.colors);
  return {
    theme: themeOf(colors),
    colors,
    font: pick(FONT_IDS, raw.font, base.font),
    scale: clampScale(raw.scale ?? base.scale),
    heading: pick(HEADING_STYLES, raw.heading, base.heading),
    header: pick(HEADER_STYLES, raw.header, base.header),
    divider: pick(DIVIDERS, raw.divider, base.divider),
    columns: pick(COLUMN_LAYOUTS, raw.columns, base.columns),
    spacing: pick(SPACINGS, raw.spacing, base.spacing),
    margins: pick(MARGINS, raw.margins, base.margins),
    paper: pick(PAPERS, raw.paper, base.paper),
    border: typeof raw.border === 'boolean' ? raw.border : base.border,
  };
}

/** The theme's colours, or the design as it is when `theme` is custom (picking Custom keeps the colours on screen so they can be edited). */
export function applyTheme(design: KitDesign, theme: ThemeChoice): KitDesign {
  return theme === 'custom' ? { ...design, theme: 'custom' } : { ...design, theme, colors: THEMES[theme] };
}

/** Changes one colour; the design is then custom, unless the result is exactly a named theme. */
export function setColor(design: KitDesign, key: keyof KitColors, hex: string): KitDesign {
  const normalized = normalizeHex(hex);
  if (!normalized) return design;
  const colors = { ...design.colors, [key]: normalized };
  return { ...design, colors, theme: themeOf(colors) };
}

// ---- Measures ----

type SpaceRow = { body: number; line: number; section: number; entry: number };
/** Type size (points), line height and the gaps between sections and entries, by spacing. Multiplied by the design's scale where it is size. */
export const SPACE: Record<Spacing, SpaceRow> = {
  compact: { body: 9.5, line: 1.3, section: 9, entry: 4 },
  comfortable: { body: 10.5, line: 1.4, section: 13, entry: 7 },
  relaxed: { body: 11, line: 1.5, section: 17, entry: 10 },
};
/** Page margin on every side, in points. */
export const MARGIN_POINTS: Record<Margins, number> = { narrow: 32, normal: 46, wide: 62 };

/** Every number the three renderers share, so a point on the preview is a point in the PDF and in Word. */
export type Resolved = {
  design: KitDesign;
  colors: KitColors;
  body: number;
  line: number;
  section: number;
  entry: number;
  margin: number;
  pageWidth: number;
  pageHeight: number;
  /** Text width inside the margins, in points. */
  textWidth: number;
  /** Text on the header band. */
  bandInk: string;
  /** Heading text on a tinted block: primary if it reads on the surface, else the body text colour. */
  blockInk: string;
  /** The sidebar's width as a share of the text width. */
  sideShare: number;
};

export function resolveDesign(design: KitDesign): Resolved {
  const space = SPACE[design.spacing];
  const margin = MARGIN_POINTS[design.margins];
  const { width, height } = PAPER_POINTS[design.paper];
  const colors = design.colors;
  return {
    design,
    colors,
    body: Math.round(space.body * design.scale * 100) / 100,
    line: space.line,
    section: Math.round(space.section * design.scale * 100) / 100,
    entry: Math.round(space.entry * design.scale * 100) / 100,
    margin,
    pageWidth: width,
    pageHeight: height,
    textWidth: width - 2 * margin,
    bandInk: readableOn(colors.primary),
    blockInk: contrastRatio(colors.primary, colors.surface) >= 4.5 ? colors.primary : colors.text,
    sideShare: 0.3,
  };
}
