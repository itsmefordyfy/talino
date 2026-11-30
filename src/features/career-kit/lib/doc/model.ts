/**
 * A career-kit document as the learner edits it: a header and an ordered list of sections, in one validated shape. Stored as JSON in
 * `kit_documents.content`, read back through `parseKitDoc`, which accepts anything and returns something safe. The look (colours, type,
 * layout) is a separate `KitDesign` (`design.ts`), so changing a template or a theme never touches the words. No native imports: tests
 * and the exporters use it as it is.
 */

export const SECTION_TYPES = ['text', 'list', 'entries', 'facts', 'pricing'] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export type Column = 'main' | 'side';

/** One job, project, step or feature: a title line with dates, a place or role under it, a paragraph, bullets and a link. */
export type KitEntry = { id: string; title: string; subtitle: string; dates: string; text: string; bullets: string[]; link: string };
/** A label and its value ("Invoice no." / "0001"). */
export type KitFact = { id: string; label: string; value: string };
/** One line of a price table. `price` is in whole currency units (pesos), at most two decimals. */
export type KitRow = { id: string; label: string; detail: string; qty: number; price: number };

type Base = { id: string; title: string; visible: boolean; column: Column };
export type KitSection = Base &
  (
    | { type: 'text'; text: string }
    | { type: 'list'; items: string[]; /** Printed on one line, separated by dots, instead of as bullets. */ inline: boolean }
    | { type: 'entries'; entries: KitEntry[] }
    | { type: 'facts'; facts: KitFact[] }
    | { type: 'pricing'; rows: KitRow[]; currency: string }
  );

export type KitHeader = { title: string; subtitle: string; /** Contact or sender lines, one per line. */ details: string[] };
export type KitDoc = { header: KitHeader; sections: KitSection[] };

export const LIMITS = { title: 120, subtitle: 200, detail: 200, details: 8, sectionTitle: 60, sections: 24, text: 4000, items: 40, item: 400, bullets: 20, entries: 20, facts: 12, label: 120, rows: 30, qty: 9999, price: 99_999_999, currency: 4, link: 300 } as const;

export function isSectionType(value: unknown): value is SectionType {
  return (SECTION_TYPES as readonly unknown[]).includes(value);
}

let counter = 0;
/** An id unique within one document (sections, entries and rows are addressed by it). */
export function itemId(): string {
  counter += 1;
  return `k${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** One line: whitespace collapsed, trimmed, cut to `max`. Anything that isn't a string is empty. */
export function oneLine(value: unknown, max: number = LIMITS.subtitle): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

/** Several lines: each trimmed, runs of blank lines folded into one, cut to `max`. Line breaks are kept. */
export function multiLine(value: unknown, max: number = LIMITS.text): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

/** Non-blank one-line texts, kept in order. Repeats are allowed here (two bullets may start alike), unlike the résumé's skills. */
export function lineList(value: unknown, maxItems: number, maxLength: number): string[] {
  const result: string[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const line = oneLine(item, maxLength);
    if (line) result.push(line);
    if (result.length >= maxItems) break;
  }
  return result;
}

const record = (value: unknown): Record<string, unknown> | null => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null);

/** A number in `0..max` with at most two decimals; anything else is 0. */
export function amount(value: unknown, max: number): number {
  const number = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.replace(/,/g, '')) : NaN;
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.round(Math.min(number, max) * 100) / 100;
}

function uniqueId(raw: unknown, seen: Set<string>, makeId: () => string): string {
  let id = oneLine(raw, 64);
  if (!id || seen.has(id)) id = makeId();
  seen.add(id);
  return id;
}

function parseEntries(value: unknown, makeId: () => string): KitEntry[] {
  const seen = new Set<string>();
  const result: KitEntry[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const raw = record(item);
    if (!raw) continue;
    result.push({
      id: uniqueId(raw.id, seen, makeId),
      title: oneLine(raw.title, LIMITS.label),
      subtitle: oneLine(raw.subtitle),
      dates: oneLine(raw.dates, 60),
      text: multiLine(raw.text, 1500),
      bullets: lineList(raw.bullets, LIMITS.bullets, LIMITS.item),
      link: oneLine(raw.link, LIMITS.link),
    });
    if (result.length >= LIMITS.entries) break;
  }
  return result;
}

function parseFacts(value: unknown, makeId: () => string): KitFact[] {
  const seen = new Set<string>();
  const result: KitFact[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const raw = record(item);
    if (!raw) continue;
    result.push({ id: uniqueId(raw.id, seen, makeId), label: oneLine(raw.label, 60), value: oneLine(raw.value) });
    if (result.length >= LIMITS.facts) break;
  }
  return result;
}

function parseRows(value: unknown, makeId: () => string): KitRow[] {
  const seen = new Set<string>();
  const result: KitRow[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const raw = record(item);
    if (!raw) continue;
    result.push({ id: uniqueId(raw.id, seen, makeId), label: oneLine(raw.label, LIMITS.label), detail: oneLine(raw.detail), qty: Math.round(amount(raw.qty, LIMITS.qty) * 100) / 100, price: amount(raw.price, LIMITS.price) });
    if (result.length >= LIMITS.rows) break;
  }
  return result;
}

export function parseSection(value: unknown, makeId: () => string = itemId): KitSection | null {
  const raw = record(value);
  if (!raw || !isSectionType(raw.type)) return null;
  const base = { id: oneLine(raw.id, 64) || makeId(), title: oneLine(raw.title, LIMITS.sectionTitle), visible: raw.visible !== false, column: raw.column === 'side' ? ('side' as const) : ('main' as const) };
  switch (raw.type) {
    case 'text':
      return { ...base, type: 'text', text: multiLine(raw.text) };
    case 'list':
      return { ...base, type: 'list', items: lineList(raw.items, LIMITS.items, LIMITS.item), inline: raw.inline === true };
    case 'entries':
      return { ...base, type: 'entries', entries: parseEntries(raw.entries, makeId) };
    case 'facts':
      return { ...base, type: 'facts', facts: parseFacts(raw.facts, makeId) };
    default:
      return { ...base, type: 'pricing', rows: parseRows(raw.rows, makeId), currency: oneLine(raw.currency, LIMITS.currency) || '₱' };
  }
}

export function emptyDoc(): KitDoc {
  return { header: { title: '', subtitle: '', details: [] }, sections: [] };
}

/** Accepts anything (stored JSON, a damaged row) and returns a valid document; two sections never share an id. */
export function parseKitDoc(value: unknown, makeId: () => string = itemId): KitDoc {
  const raw = record(value);
  if (!raw) return emptyDoc();
  const header = record(raw.header) ?? {};
  const sections: KitSection[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(raw.sections) ? raw.sections : []) {
    const section = parseSection(item, makeId);
    if (!section) continue;
    if (seen.has(section.id)) section.id = makeId();
    seen.add(section.id);
    sections.push(section);
    if (sections.length >= LIMITS.sections) break;
  }
  return { header: { title: oneLine(header.title, LIMITS.title), subtitle: oneLine(header.subtitle), details: lineList(header.details, LIMITS.details, LIMITS.detail) }, sections };
}

export function parseKitDocJson(text: string | null): KitDoc {
  try {
    return parseKitDoc(JSON.parse(text ?? 'null'));
  } catch {
    return emptyDoc();
  }
}

/** Whether a section has anything to print. */
export function sectionHasContent(section: KitSection): boolean {
  switch (section.type) {
    case 'text':
      return section.text !== '';
    case 'list':
      return section.items.length > 0;
    case 'entries':
      return section.entries.some((entry) => entry.title !== '' || entry.text !== '' || entry.bullets.length > 0);
    case 'facts':
      return section.facts.some((fact) => fact.label !== '' || fact.value !== '');
    default:
      return section.rows.some((row) => row.label !== '');
  }
}

// ---- Editing the structure: each returns a new document and never touches the words. ----

const swapIn = <T,>(list: readonly T[], from: number, to: number): T[] => {
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
};

/**
 * Puts the sections named in `ids` (in that order) into the places those sections already hold in the document. The ids may be one
 * column or all of them, so a drag in a sidebar list never disturbs the main column. Unknown ids and repeats are ignored.
 */
export function reorder(doc: KitDoc, ids: readonly string[]): KitDoc {
  const unique = [...new Set(ids)].filter((id) => doc.sections.some((section) => section.id === id));
  const slots = doc.sections.flatMap((section, index) => (unique.includes(section.id) ? [index] : []));
  if (slots.length !== unique.length) return doc;
  const byId = new Map(doc.sections.map((section) => [section.id, section]));
  const next = [...doc.sections];
  slots.forEach((slot, position) => {
    next[slot] = byId.get(unique[position]) as KitSection;
  });
  return { ...doc, sections: next };
}

/** The sections a list shows: all of them, or one column's. */
export function sectionsOf(doc: KitDoc, column?: Column): KitSection[] {
  return column ? doc.sections.filter((section) => section.column === column) : doc.sections;
}

/** Moves a section one place up or down among `within` (a column, or everything); a move past either end changes nothing. */
export function moveSection(doc: KitDoc, id: string, direction: -1 | 1, within?: Column): KitDoc {
  const ids = sectionsOf(doc, within).map((section) => section.id);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= ids.length) return doc;
  return reorder(doc, swapIn(ids, from, to));
}

export function updateSection(doc: KitDoc, id: string, change: (section: KitSection) => KitSection): KitDoc {
  return { ...doc, sections: doc.sections.map((section) => (section.id === id ? change(section) : section)) };
}

export function toggleSection(doc: KitDoc, id: string): KitDoc {
  return updateSection(doc, id, (section) => ({ ...section, visible: !section.visible }));
}

/** Sends a section to the other column, last in it. Nothing else moves. */
export function setColumn(doc: KitDoc, id: string, column: Column): KitDoc {
  const section = doc.sections.find((item) => item.id === id);
  if (!section || section.column === column) return doc;
  const rest = doc.sections.filter((item) => item.id !== id);
  const lastOfColumn = rest.map((item) => item.column).lastIndexOf(column);
  const at = lastOfColumn < 0 ? rest.length : lastOfColumn + 1;
  return { ...doc, sections: [...rest.slice(0, at), { ...section, column }, ...rest.slice(at)] };
}

const emptySection = (type: SectionType, id: string, title: string, column: Column): KitSection => {
  const base = { id, title, visible: true, column };
  switch (type) {
    case 'text':
      return { ...base, type, text: '' };
    case 'list':
      return { ...base, type, items: [], inline: false };
    case 'entries':
      return { ...base, type, entries: [] };
    case 'facts':
      return { ...base, type, facts: [] };
    default:
      return { ...base, type: 'pricing', rows: [], currency: '₱' };
  }
};

/** A new empty section at the end of its column. Returns the document and the new section's id; at the section limit it changes nothing. */
export function addSection(doc: KitDoc, type: SectionType, title: string, column: Column = 'main', makeId: () => string = itemId): { doc: KitDoc; id: string | null } {
  if (doc.sections.length >= LIMITS.sections) return { doc, id: null };
  const id = makeId();
  const section = emptySection(type, id, oneLine(title, LIMITS.sectionTitle), column);
  const lastOfColumn = doc.sections.map((item) => item.column).lastIndexOf(column);
  const at = lastOfColumn < 0 ? doc.sections.length : lastOfColumn + 1;
  return { doc: { ...doc, sections: [...doc.sections.slice(0, at), section, ...doc.sections.slice(at)] }, id };
}

export function removeSection(doc: KitDoc, id: string): KitDoc {
  return { ...doc, sections: doc.sections.filter((section) => section.id !== id) };
}

/** A copy right after the original, with fresh ids inside; at the section limit it changes nothing. */
export function duplicateSection(doc: KitDoc, id: string, makeId: () => string = itemId): { doc: KitDoc; id: string | null } {
  const index = doc.sections.findIndex((section) => section.id === id);
  if (index < 0 || doc.sections.length >= LIMITS.sections) return { doc, id: null };
  const copy = parseSection({ ...doc.sections[index], id: makeId() }, makeId);
  if (!copy) return { doc, id: null };
  // Entries, facts and rows are re-addressed, so editing one copy never touches the other.
  const fresh = { ...copy, ...('entries' in copy ? { entries: copy.entries.map((entry) => ({ ...entry, id: makeId() })) } : {}), ...('facts' in copy ? { facts: copy.facts.map((fact) => ({ ...fact, id: makeId() })) } : {}), ...('rows' in copy ? { rows: copy.rows.map((row) => ({ ...row, id: makeId() })) } : {}) } as KitSection;
  return { doc: { ...doc, sections: [...doc.sections.slice(0, index + 1), fresh, ...doc.sections.slice(index + 1)] }, id: fresh.id };
}

/** The money total of a price table, in hundredths so adding never drifts: 3 × 0.1 is 30, not 30.000000000000004. */
export function pricingTotalCents(rows: readonly KitRow[]): number {
  return rows.reduce((sum, row) => sum + Math.round(row.qty * Math.round(row.price * 100)), 0);
}

/** "₱12,345.50": the currency symbol, thousands separated by commas, always two decimals. Written by hand: no Intl on every phone. */
export function formatMoney(cents: number, currency: string): string {
  const safe = Math.max(0, Math.round(cents));
  const whole = Math.floor(safe / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${currency}${whole}.${(safe % 100).toString().padStart(2, '0')}`;
}

/** A quantity as printed: "2", "1.5", never "2.00". */
export function formatQty(qty: number): string {
  return String(qty);
}

/**
 * The text of every string field in a document. With `structure: false` the words that only name a part (section titles and fact
 * labels) are left out, which is what "sample text" comparisons want: a learner who keeps the heading "Skills" has not left sample text.
 */
export function textsOf(doc: KitDoc, options: { structure?: boolean } = {}): string[] {
  const structure = options.structure !== false;
  const texts = [doc.header.title, doc.header.subtitle, ...doc.header.details];
  for (const section of doc.sections) {
    if (structure) texts.push(section.title);
    if (section.type === 'text') texts.push(section.text);
    else if (section.type === 'list') texts.push(...section.items);
    else if (section.type === 'entries') for (const entry of section.entries) texts.push(entry.title, entry.subtitle, entry.dates, entry.text, ...entry.bullets, entry.link);
    else if (section.type === 'facts') for (const fact of section.facts) texts.push(...(structure ? [fact.label] : []), fact.value);
    else for (const row of section.rows) texts.push(row.label, row.detail);
  }
  return texts.filter(Boolean);
}
