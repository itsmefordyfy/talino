import { escapeHtml } from '@/lib/html';

import { FONT_STACKS, PAPER_POINTS, type Resolved } from './design';
import type { ViewBlock, ViewEntry, ViewNode, KitView } from './view';

/** A page whose paper isn't plain white (a cream or a dark page) has to colour the whole sheet, margins included. */
export const isTintedPage = (resolved: Resolved): boolean => resolved.colors.page.toUpperCase() !== '#FFFFFF';

/**
 * The page the print module should use. On a white page the margins are the print module's own (iOS ignores CSS `@page` margins). On a
 * tinted page they are zero and the document makes its own margins (see `kitHtml`), so the colour reaches the edge of the sheet.
 */
export function printPage(resolved: Resolved): { width: number; height: number; margins: { top: number; right: number; bottom: number; left: number } } {
  const { width, height } = PAPER_POINTS[resolved.design.paper];
  const m = isTintedPage(resolved) ? 0 : resolved.margin;
  return { width, height, margins: { top: m, right: m, bottom: m, left: m } };
}

const pt = (value: number) => `${Math.round(value * 100) / 100}pt`;

function headingCss(r: Resolved): string {
  const { colors, body } = r;
  const common = `margin: ${pt(r.section)} 0 ${pt(r.entry)}; font-weight: 700; break-after: avoid; page-break-after: avoid;`;
  switch (r.design.heading) {
    case 'caps':
      return `h2 { ${common} font-size: ${pt(body * 1.02)}; text-transform: uppercase; letter-spacing: 1.3pt; color: ${colors.accent}; }`;
    case 'bar':
      return `h2 { ${common} font-size: ${pt(body * 1.12)}; text-transform: uppercase; letter-spacing: 0.5pt; color: ${colors.primary}; border-bottom: 2.5pt solid ${colors.primary}; padding-bottom: 2pt; }`;
    case 'plain':
      return `h2 { ${common} font-size: ${pt(body * 1.4)}; color: ${colors.primary}; }`;
    case 'block':
      return `h2 { ${common} font-size: ${pt(body * 1.1)}; color: ${r.blockInk}; background: ${colors.surface}; border-left: 3.5pt solid ${colors.primary}; border-radius: 3pt; padding: 3pt 8pt; }`;
    default:
      return `h2 { ${common} font-size: ${pt(body * 1.25)}; color: ${colors.primary}; border-bottom: 1pt solid ${colors.accent}; padding-bottom: 2pt; }`;
  }
}

function dividerCss(r: Resolved): string {
  const { colors } = r;
  switch (r.design.divider) {
    case 'line':
      return `border-bottom: 1pt solid ${colors.accent};`;
    case 'thick':
      return `border-bottom: 3pt solid ${colors.primary};`;
    case 'dots':
      return `border-bottom: 2pt dotted ${colors.accent};`;
    default:
      return '';
  }
}

function entryHtml(entry: ViewEntry): string {
  const dates = entry.dates ? `<span class="dates">${escapeHtml(entry.dates)}</span>` : '';
  const head = entry.title || entry.dates ? `<div class="entry-head"><strong>${escapeHtml(entry.title)}</strong>${dates}</div>` : '';
  const sub = entry.subtitle ? `<p class="sub">${escapeHtml(entry.subtitle)}</p>` : '';
  const text = entry.paragraphs.map((line) => `<p>${escapeHtml(line)}</p>`).join('');
  const bullets = entry.bullets.length > 0 ? `<ul>${entry.bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>` : '';
  const link = entry.link ? `<p class="link">${escapeHtml(entry.link)}</p>` : '';
  return `<div class="entry">${head}${sub}${text}${bullets}${link}</div>`;
}

function nodeHtml(node: ViewNode): string {
  switch (node.t) {
    case 'paragraphs':
      return node.lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('');
    case 'bullets':
      return `<ul>${node.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    case 'inline':
      return `<p class="inline">${node.items.map(escapeHtml).join('<span class="dot"> · </span>')}</p>`;
    case 'entries':
      return node.entries.map(entryHtml).join('');
    case 'facts':
      return `<table class="facts">${node.rows.map((row) => `<tr><th>${escapeHtml(row.label)}</th><td>${escapeHtml(row.value)}</td></tr>`).join('')}</table>`;
    default: {
      const head = '<tr><th class="l">Description</th><th>Qty</th><th>Price</th><th>Amount</th></tr>';
      const rows = node.rows.map((row) => `<tr><td class="l"><strong>${escapeHtml(row.label)}</strong>${row.detail ? `<br><span class="sub">${escapeHtml(row.detail)}</span>` : ''}</td><td>${escapeHtml(row.qty)}</td><td>${escapeHtml(row.price)}</td><td>${escapeHtml(row.amount)}</td></tr>`).join('');
      return `<table class="pricing">${head}${rows}<tr class="total"><td class="l" colspan="3">Total</td><td>${escapeHtml(node.total)}</td></tr></table>`;
    }
  }
}

const blockHtml = (block: ViewBlock): string => `<section>${block.title ? `<h2>${escapeHtml(block.title)}</h2>` : ''}${nodeHtml(block.node)}</section>`;

function headerHtml(view: KitView): string {
  const { header } = view;
  if (!header.title && !header.subtitle && header.details.length === 0) return '';
  const align = view.resolved.design.header === 'center' ? ' class="center"' : '';
  const band = view.resolved.design.header === 'band' ? ' class="band"' : align;
  return `<header${band}>${header.title ? `<h1>${escapeHtml(header.title)}</h1>` : ''}${header.subtitle ? `<p class="role">${escapeHtml(header.subtitle)}</p>` : ''}${header.details.length > 0 ? `<p class="details">${header.details.map(escapeHtml).join(' | ')}</p>` : ''}</header>`;
}

/**
 * The document as a printable page. Same blocks, order, colours, type sizes and spacing as the on-screen preview and the Word file,
 * because all three read the one `KitView`. Columns are a table (WebKit breaks tables across pages; it does not break flex rows), entries
 * and price rows never split across a page, and colours are told to print exactly.
 */
export function kitHtml(view: KitView, title: string): string {
  const r = view.resolved;
  const { colors } = r;
  const tinted = isTintedPage(r);
  const sideWidth = Math.round(r.sideShare * 100);
  const sidebarLeft = view.sidebar === 'left';
  const main = view.main.map(blockHtml).join('\n');
  const side = view.side.map(blockHtml).join('\n');
  const body =
    view.sidebar === 'none'
      ? main
      : `<table class="cols"><tr>${sidebarLeft ? `<td class="side" style="width:${sideWidth}%">${side}</td><td class="gutter"></td>` : ''}<td class="main">${main}</td>${sidebarLeft ? '' : `<td class="gutter"></td><td class="side" style="width:${sideWidth}%">${side}</td>`}</tr></table>`;
  const content = `${r.design.border ? `<div class="sheet">` : ''}${headerHtml(view)}${body}${r.design.border ? '</div>' : ''}`;
  // A tinted page makes its own margins with a repeating top and bottom spacer, so every printed page has them and the colour is full-bleed.
  const framed = tinted ? `<table class="frame"><thead><tr><td class="gap"></td></tr></thead><tfoot><tr><td class="gap"></td></tr></tfoot><tbody><tr><td class="inner">${content}</td></tr></tbody></table>` : content;
  const { width, height } = PAPER_POINTS[r.design.paper];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  @page { size: ${pt(width)} ${pt(height)}; margin: ${tinted ? '0' : pt(r.margin)}; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html { background: ${colors.page}; }
  body { font-family: ${FONT_STACKS[r.design.font]}; font-size: ${pt(r.body)}; line-height: ${r.line}; color: ${colors.text}; background: ${colors.page}; margin: 0; }
  ${tinted ? `table.frame { width: 100%; border-collapse: collapse; } td.gap { height: ${pt(r.margin)}; padding: 0; } td.inner { padding: 0 ${pt(r.margin)}; vertical-align: top; }` : ''}
  .sheet { border: 1pt solid ${colors.accent}; border-radius: 4pt; padding: ${pt(r.body * 1.4)}; }
  header { padding-bottom: ${pt(r.entry + 4)}; margin-bottom: ${pt(r.entry)}; ${dividerCss(r)} }
  header.center { text-align: center; }
  header.band { background: ${colors.primary}; color: ${r.bandInk}; border-radius: 6pt; padding: ${pt(r.body * 1.3)} ${pt(r.body * 1.6)}; margin-bottom: ${pt(r.section * 0.6)}; border-bottom: 0; }
  h1 { font-size: ${pt(r.body * 2.3)}; line-height: 1.15; letter-spacing: -0.2pt; margin: 0; color: ${colors.primary}; }
  header.band h1, header.band .role, header.band .details { color: ${r.bandInk}; }
  .role { font-size: ${pt(r.body * 1.2)}; font-weight: 600; margin: 3pt 0 4pt; }
  .details { font-size: ${pt(r.body - 1)}; margin: 0; opacity: 0.9; }
  ${headingCss(r)}
  p { margin: 2pt 0; }
  ul { margin: 2pt 0 0 14pt; padding: 0; }
  li { margin: 1.5pt 0; }
  .inline .dot { color: ${colors.accent}; }
  .entry { margin: 0 0 ${pt(r.entry + 2)}; break-inside: avoid; page-break-inside: avoid; }
  .entry-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12pt; }
  .sub { opacity: 0.8; font-style: italic; }
  .dates { color: ${colors.accent}; white-space: nowrap; font-size: ${pt(r.body - 0.5)}; font-weight: 600; }
  .link { font-size: ${pt(r.body - 1)}; color: ${colors.accent}; }
  table.cols { width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; }
  table.cols td { vertical-align: top; padding: 0; }
  td.gutter { width: ${pt(r.body * 1.6)}; }
  td.side { background: ${colors.surface}; border-radius: 6pt; padding: ${pt(r.body * 1.1)} ${pt(r.body * 1.2)} !important; word-wrap: break-word; }
  td.side h2 { margin-top: 0; }
  td.side section + section h2 { margin-top: ${pt(r.section)}; }
  table.facts { border-collapse: collapse; width: 100%; }
  table.facts th { text-align: left; font-weight: 600; color: ${colors.primary}; padding: 1.5pt 10pt 1.5pt 0; white-space: nowrap; vertical-align: top; }
  table.facts td { padding: 1.5pt 0; }
  table.pricing { border-collapse: collapse; width: 100%; margin-top: 2pt; }
  table.pricing th { background: ${colors.primary}; color: ${r.bandInk}; text-align: right; font-size: ${pt(r.body - 0.5)}; padding: 4pt 6pt; }
  table.pricing td { text-align: right; padding: 4pt 6pt; border-bottom: 0.75pt solid ${colors.surface}; vertical-align: top; }
  table.pricing tr:nth-child(even) td { background: ${colors.surface}; }
  table.pricing .l { text-align: left; }
  table.pricing tr { break-inside: avoid; page-break-inside: avoid; }
  table.pricing tr.total td { font-weight: 700; border-top: 1.5pt solid ${colors.primary}; border-bottom: 0; background: transparent; font-size: ${pt(r.body * 1.1)}; }
</style>
</head>
<body>
${framed}
</body>
</html>`;
}
