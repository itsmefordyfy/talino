import { resolveDesign, type KitDesign, type Resolved } from './design';
import { formatMoney, formatQty, pricingTotalCents, sectionHasContent, type Column, type KitDoc, type KitSection } from './model';

/**
 * The one thing the preview, the PDF and the Word file all read: the document's visible, non-empty sections in order, split into the
 * columns the design asks for, with money worked out and every number the page needs (`Resolved`). Because all three renderers draw
 * from this list, what is previewed is what is exported; a test checks the order, the hidden sections and the columns here, once.
 */
export type ViewEntry = { id: string; title: string; subtitle: string; dates: string; paragraphs: string[]; bullets: string[]; link: string };

export type ViewNode =
  | { t: 'paragraphs'; lines: string[] }
  | { t: 'bullets'; items: string[] }
  | { t: 'inline'; items: string[] }
  | { t: 'entries'; entries: ViewEntry[] }
  | { t: 'facts'; rows: { label: string; value: string }[] }
  | { t: 'pricing'; currency: string; rows: { id: string; label: string; detail: string; qty: string; price: string; amount: string }[]; total: string };

export type ViewBlock = { id: string; title: string; node: ViewNode };

export type KitView = {
  resolved: Resolved;
  header: { title: string; subtitle: string; details: string[] };
  /** The only column when the design has one column; the wide one beside a sidebar. */
  main: ViewBlock[];
  /** Empty unless the design has a sidebar. */
  side: ViewBlock[];
  sidebar: 'none' | 'left' | 'right';
};

/** A paragraph block's text as one entry per line, so a Word file and a page break on the same lines. */
const linesOf = (value: string): string[] => value.split('\n').map((line) => line.trim()).filter(Boolean);

function nodeOf(section: KitSection): ViewNode {
  switch (section.type) {
    case 'text':
      return { t: 'paragraphs', lines: linesOf(section.text) };
    case 'list':
      return section.inline ? { t: 'inline', items: section.items } : { t: 'bullets', items: section.items };
    case 'entries':
      return {
        t: 'entries',
        entries: section.entries
          .filter((entry) => entry.title !== '' || entry.text !== '' || entry.bullets.length > 0)
          .map((entry) => ({ id: entry.id, title: entry.title, subtitle: entry.subtitle, dates: entry.dates, paragraphs: linesOf(entry.text), bullets: entry.bullets, link: entry.link })),
      };
    case 'facts':
      return { t: 'facts', rows: section.facts.filter((fact) => fact.label !== '' || fact.value !== '').map((fact) => ({ label: fact.label, value: fact.value })) };
    default:
      return {
        t: 'pricing',
        currency: section.currency,
        rows: section.rows
          .filter((row) => row.label !== '')
          .map((row) => ({ id: row.id, label: row.label, detail: row.detail, qty: formatQty(row.qty), price: formatMoney(Math.round(row.price * 100), section.currency), amount: formatMoney(Math.round(row.qty * Math.round(row.price * 100)), section.currency) })),
        total: formatMoney(pricingTotalCents(section.rows.filter((row) => row.label !== '')), section.currency),
      };
  }
}

/** Visible sections with something to print, in the document's order. */
export function printable(doc: KitDoc): KitSection[] {
  return doc.sections.filter((section) => section.visible && sectionHasContent(section));
}

export function buildView(doc: KitDoc, design: KitDesign): KitView {
  const blocks = (column?: Column): ViewBlock[] => printable(doc).filter((section) => !column || section.column === column).map((section) => ({ id: section.id, title: section.title, node: nodeOf(section) }));
  // A sidebar with nothing in it (or nothing beside it) isn't drawn: the one column that has content takes the page.
  const split = design.columns !== 'one' && blocks('side').length > 0 && blocks('main').length > 0;
  const sidebar = split ? design.columns : 'none';
  return {
    resolved: resolveDesign(design),
    header: { title: doc.header.title, subtitle: doc.header.subtitle, details: doc.header.details },
    main: sidebar === 'none' ? blocks() : blocks('main'),
    side: sidebar === 'none' ? [] : blocks('side'),
    sidebar,
  };
}

/** Whether the document would print anything at all. */
export const viewIsEmpty = (view: KitView): boolean => view.header.title === '' && view.header.subtitle === '' && view.header.details.length === 0 && view.main.length === 0 && view.side.length === 0;

/** The document as plain text, in the view's order: what an AI or a paste into an application form would carry. */
export function plainText(view: KitView): string {
  const out: string[] = [view.header.title, view.header.subtitle, ...view.header.details].filter(Boolean);
  for (const block of [...view.main, ...view.side]) {
    out.push('', block.title.toUpperCase());
    const node = block.node;
    if (node.t === 'paragraphs') out.push(...node.lines);
    else if (node.t === 'bullets') out.push(...node.items.map((item) => `- ${item}`));
    else if (node.t === 'inline') out.push(node.items.join(', '));
    else if (node.t === 'facts') out.push(...node.rows.map((row) => `${row.label}: ${row.value}`));
    else if (node.t === 'entries')
      for (const entry of node.entries) out.push(`- ${[entry.title, entry.subtitle, entry.dates].filter(Boolean).join(', ')}`, ...entry.paragraphs.map((line) => `    ${line}`), ...entry.bullets.map((line) => `    - ${line}`), ...(entry.link ? [`    ${entry.link}`] : []));
    else out.push(...node.rows.map((row) => `${row.label}${row.detail ? ` (${row.detail})` : ''}: ${row.qty} x ${row.price} = ${row.amount}`), `Total: ${node.total}`);
  }
  return out.join('\n').trim();
}
