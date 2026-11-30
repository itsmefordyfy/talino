import { applyTheme, COLOR_KEYS, DEFAULT_DESIGN, themeOf, type KitColors, type KitDesign } from './design';
import type { KitDoc } from './model';

/**
 * What each of the kit's 15 looks sets. A look is a starting design (colours, headings, header, columns, spacing) plus which sections sit
 * in the sidebar. Picking another look later keeps the learner's own colours, font, size, spacing, margins and paper (`applyLook`), and
 * never touches what they wrote. Keys are `<template id>/<look id>`; a test checks that every look in `content.ts` has one.
 */
export type LookSpec = {
  design: Partial<KitDesign>;
  /** Ids of the sections (the semantic ids `seed.ts` gives them) that sit in the sidebar when the look has one. */
  side: readonly string[];
};

const DARK: KitColors = { primary: '#FFD166', accent: '#9AA4B2', text: '#E8EAF0', surface: '#1F232D', page: '#14161C' };

export const LOOKS: Record<string, LookSpec> = {
  'developer-resume/sidebar': { design: { theme: 'professional', heading: 'caps', header: 'left', divider: 'none', columns: 'left', spacing: 'compact' }, side: ['skills', 'education'] },
  'developer-resume/header': { design: { theme: 'modern', heading: 'bar', header: 'band', divider: 'none', columns: 'one' }, side: [] },
  'developer-resume/minimal': { design: { theme: 'minimal', heading: 'rule', header: 'left', divider: 'line', columns: 'one', spacing: 'relaxed' }, side: [] },
  'portfolio-sheet/spotlight': { design: { theme: 'modern', heading: 'block', header: 'band', divider: 'none', columns: 'one' }, side: [] },
  'portfolio-sheet/grid': { design: { theme: 'creative', heading: 'plain', header: 'center', divider: 'dots', columns: 'right' }, side: ['skills', 'contact'] },
  'portfolio-sheet/story': { design: { theme: 'professional', heading: 'rule', header: 'left', divider: 'thick', columns: 'left', font: 'serif' }, side: ['skills', 'contact'] },
  'case-study-deck/bold': { design: { theme: 'modern', heading: 'block', header: 'band', divider: 'none', columns: 'one' }, side: [] },
  'case-study-deck/clean': { design: { theme: 'minimal', heading: 'rule', header: 'left', divider: 'line', columns: 'one', spacing: 'relaxed' }, side: [] },
  'case-study-deck/dark': { design: { theme: 'custom', colors: DARK, heading: 'plain', header: 'left', divider: 'thick', columns: 'one' }, side: [] },
  'client-proposal/tiers': { design: { theme: 'modern', heading: 'bar', header: 'band', divider: 'none', columns: 'one' }, side: [] },
  'client-proposal/one-page': { design: { theme: 'professional', heading: 'caps', header: 'left', divider: 'line', columns: 'right', spacing: 'compact' }, side: ['details', 'terms'] },
  'client-proposal/letter': { design: { theme: 'elegant', heading: 'caps', header: 'center', divider: 'line', columns: 'one', font: 'serif' }, side: [] },
  'freelance-invoice/classic': { design: { theme: 'professional', heading: 'rule', header: 'left', divider: 'thick', columns: 'one' }, side: [] },
  'freelance-invoice/modern': { design: { theme: 'modern', heading: 'plain', header: 'band', divider: 'none', columns: 'left' }, side: ['details', 'billto'] },
  'freelance-invoice/compact': { design: { theme: 'monochrome', heading: 'caps', header: 'left', divider: 'line', columns: 'one', spacing: 'compact' }, side: [] },
};

export function lookSpec(templateId: string, lookId: string): LookSpec | undefined {
  return LOOKS[`${templateId}/${lookId}`];
}

/** The design a look starts from: the defaults, then the look's own choices. */
export function lookDesign(templateId: string, lookId: string): KitDesign {
  const spec = lookSpec(templateId, lookId);
  const base = { ...DEFAULT_DESIGN, ...spec?.design };
  const withTheme = spec?.design.theme && spec.design.theme !== 'custom' ? applyTheme(base, spec.design.theme) : base;
  return { ...withTheme, theme: themeOf(withTheme.colors) };
}

const KEYS = ['font', 'scale', 'heading', 'header', 'divider', 'columns', 'spacing', 'margins', 'paper', 'border'] as const;

/**
 * Picks another look on a design the learner has already shaped. Each setting the learner left as the old look had it takes the new
 * look's value; each one they changed themselves stays theirs (their own colours, a different font, a bigger size, wider margins...).
 * So switching looks never throws away a choice, and never leaves a setting stuck on the old look's.
 */
export function applyLook(current: KitDesign, templateId: string, fromLookId: string, toLookId: string): KitDesign {
  const old = lookDesign(templateId, fromLookId);
  const fresh = lookDesign(templateId, toLookId);
  const next: KitDesign = { ...fresh };
  for (const key of KEYS) {
    if (current[key] !== old[key]) (next as Record<string, unknown>)[key] = current[key];
  }
  const colorsChanged = COLOR_KEYS.some((key) => current.colors[key] !== old.colors[key]);
  next.colors = colorsChanged ? current.colors : fresh.colors;
  next.theme = themeOf(next.colors);
  return next;
}

/** Puts each of the template's own sections in the column the look gives it. Sections the learner added keep theirs. */
export function applyLookColumns(doc: KitDoc, templateId: string, lookId: string, known: readonly string[]): KitDoc {
  const side = lookSpec(templateId, lookId)?.side ?? [];
  return { ...doc, sections: doc.sections.map((section) => (known.includes(section.id) ? { ...section, column: side.includes(section.id) ? ('side' as const) : ('main' as const) } : section)) };
}
