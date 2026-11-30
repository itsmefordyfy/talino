import { makeZip, xmlText } from '@/lib/zip';

import { PAPER_TWIPS, WORD_FONTS, type Resolved } from './design';
import { isTintedPage } from './html';
import type { KitView, ViewBlock, ViewEntry, ViewNode } from './view';

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const TWIPS = 20;
const hex = (color: string) => color.replace('#', '').toUpperCase();

type RunLook = { bold?: boolean; italic?: boolean; size?: number; color?: string; caps?: boolean; spacing?: number };

/** `size` is in points; Word counts half-points. */
function run(text: string, look: RunLook = {}): string {
  const props = [look.bold ? '<w:b/>' : '', look.italic ? '<w:i/>' : '', look.caps ? '<w:caps/>' : '', look.color ? `<w:color w:val="${hex(look.color)}"/>` : '', look.spacing ? `<w:spacing w:val="${Math.round(look.spacing * TWIPS)}"/>` : '', look.size ? `<w:sz w:val="${Math.round(look.size * 2)}"/><w:szCs w:val="${Math.round(look.size * 2)}"/>` : ''].join('');
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${xmlText(text)}</w:t></w:r>`;
}
const tab = () => '<w:r><w:tab/></w:r>';

type ParaLook = {
  align?: 'center' | 'right';
  before?: number;
  after?: number;
  keepNext?: boolean;
  keepLines?: boolean;
  bottom?: { color: string; size: number; style?: 'single' | 'dotted' };
  fill?: string;
  /** A coloured bar down the left edge (the "block" heading). */
  leftBar?: { color: string; size: number };
  tabAt?: number;
  bullet?: boolean;
  indent?: number;
  line?: number;
};

/** Spacing is in points. */
function para(runs: string, look: ParaLook = {}): string {
  const borders =
    look.bottom || look.leftBar
      ? `<w:pBdr>${look.leftBar ? `<w:left w:val="single" w:sz="${look.leftBar.size}" w:space="6" w:color="${hex(look.leftBar.color)}"/>` : ''}${look.bottom ? `<w:bottom w:val="${look.bottom.style ?? 'single'}" w:sz="${look.bottom.size}" w:space="1" w:color="${hex(look.bottom.color)}"/>` : ''}</w:pBdr>`
      : '';
  const props = [
    look.keepNext ? '<w:keepNext/>' : '',
    look.keepLines ? '<w:keepLines/>' : '',
    look.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : '',
    borders,
    look.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(look.fill)}"/>` : '',
    look.tabAt ? `<w:tabs><w:tab w:val="right" w:pos="${look.tabAt}"/></w:tabs>` : '',
    `<w:spacing w:before="${Math.round((look.before ?? 0) * TWIPS)}" w:after="${Math.round((look.after ?? 2) * TWIPS)}"${look.line ? ` w:line="${Math.round(look.line * 240)}" w:lineRule="auto"` : ''}/>`,
    look.indent ? `<w:ind w:left="${look.indent}"/>` : '',
    look.align ? `<w:jc w:val="${look.align}"/>` : '',
  ].join('');
  return `<w:p><w:pPr>${props}</w:pPr>${runs}</w:p>`;
}

type CellLook = { width: number; fill?: string; margin?: number; valign?: 'top' | 'center' };
function cell(content: string, look: CellLook): string {
  const m = Math.round((look.margin ?? 0) * TWIPS);
  const props = `<w:tcW w:w="${look.width}" w:type="dxa"/>${look.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(look.fill)}"/>` : ''}<w:tcMar><w:top w:w="${m}" w:type="dxa"/><w:left w:w="${m}" w:type="dxa"/><w:bottom w:w="${m}" w:type="dxa"/><w:right w:w="${m}" w:type="dxa"/></w:tcMar>${look.valign ? `<w:vAlign w:val="${look.valign}"/>` : ''}`;
  // A cell must end in a paragraph.
  return `<w:tc><w:tcPr>${props}</w:tcPr>${content || '<w:p/>'}</w:tc>`;
}

type TableLook = { widths: number[]; borders?: 'none' | 'rows'; rowColor?: string; header?: boolean };
function table(rows: string[], look: TableLook): string {
  const borders =
    look.borders === 'rows' ? `<w:tblBorders><w:insideH w:val="single" w:sz="4" w:space="0" w:color="${hex(look.rowColor ?? 'DDDDDD')}"/></w:tblBorders>` : '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
  const total = look.widths.reduce((sum, width) => sum + width, 0);
  return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/>${borders}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${look.widths.map((width) => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
}
const row = (cells: string[], header = false) => `<w:tr>${header ? '<w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>'}${cells.join('')}</w:tr>`;

class Writer {
  constructor(private r: Resolved) {}

  private ink = (size?: number) => ({ color: this.r.colors.text, size: size ?? this.r.body });

  heading(title: string, inSide: boolean): string {
    const r = this.r;
    const { colors, body } = r;
    const base = { before: inSide ? r.entry : r.section, after: r.entry, keepNext: true };
    switch (r.design.heading) {
      case 'caps':
        return para(run(title, { bold: true, caps: true, size: body * 1.02, color: colors.accent, spacing: 1.3 }), base);
      case 'bar':
        return para(run(title, { bold: true, caps: true, size: body * 1.12, color: colors.primary, spacing: 0.5 }), { ...base, bottom: { color: colors.primary, size: 18 } });
      case 'plain':
        return para(run(title, { bold: true, size: body * 1.4, color: colors.primary }), base);
      case 'block':
        return para(run(title, { bold: true, size: body * 1.1, color: r.blockInk }), { ...base, fill: colors.surface, leftBar: { color: colors.primary, size: 24 } });
      default:
        return para(run(title, { bold: true, size: body * 1.25, color: colors.primary }), { ...base, bottom: { color: colors.accent, size: 8 } });
    }
  }

  entry(entry: ViewEntry, width: number, indent = 0): string {
    const { colors, body } = this.r;
    const out: string[] = [];
    const more = entry.subtitle || entry.paragraphs.length > 0 || entry.bullets.length > 0 || entry.link;
    if (entry.title || entry.dates) {
      out.push(para(run(entry.title, { bold: true, ...this.ink() }) + (entry.dates ? tab() + run(entry.dates, { bold: true, size: body - 0.5, color: colors.accent }) : ''), { tabAt: width, keepNext: Boolean(more), before: this.r.entry, after: 0 }));
    }
    if (entry.subtitle) out.push(para(run(entry.subtitle, { italic: true, ...this.ink() }), { keepNext: entry.paragraphs.length + entry.bullets.length > 0, after: 1 }));
    for (const line of entry.paragraphs) out.push(para(run(line, this.ink())));
    for (const line of entry.bullets) out.push(para(run(line, this.ink()), { bullet: true, after: 1, indent }));
    if (entry.link) out.push(para(run(entry.link, { size: body - 1, color: colors.accent })));
    return out.join('');
  }

  node(node: ViewNode, width: number): string {
    const { colors, body } = this.r;
    switch (node.t) {
      case 'paragraphs':
        return node.lines.map((line) => para(run(line, this.ink()))).join('');
      case 'bullets':
        return node.items.map((item) => para(run(item, this.ink()), { bullet: true, after: 1 })).join('');
      case 'inline':
        return para(node.items.map((item, index) => (index > 0 ? run('  ·  ', { color: colors.accent, size: body }) : '') + run(item, this.ink())).join(''));
      case 'entries':
        return node.entries.map((entry) => this.entry(entry, width)).join('');
      case 'facts': {
        const label = Math.min(Math.round(width * 0.38), 2600);
        return table(
          node.rows.map((fact) => row([cell(para(run(fact.label, { bold: true, size: body, color: colors.primary }), { after: 1 }), { width: label }), cell(para(run(fact.value, this.ink()), { after: 1 }), { width: width - label })])),
          { widths: [label, width - label] },
        );
      }
      default: {
        const amount = 1500;
        const small = 700;
        const price = 1500;
        const desc = width - amount - small - price;
        const head = row(
          [['Description', desc, undefined], ['Qty', small, 'right' as const], ['Price', price, 'right' as const], ['Amount', amount, 'right' as const]].map(([title, w, align]) =>
            cell(para(run(title as string, { bold: true, size: body - 0.5, color: this.r.bandInk }), { align: align as 'right' | undefined, after: 0 }), { width: w as number, fill: colors.primary, margin: 4 }),
          ),
          true,
        );
        const rows = node.rows.map((line, index) => {
          const fill = index % 2 === 1 ? colors.surface : undefined;
          const text = para(run(line.label, { bold: true, ...this.ink() }), { after: 0 }) + (line.detail ? para(run(line.detail, { italic: true, size: body - 1, color: colors.text }), { after: 0 }) : '');
          return row([cell(text, { width: desc, fill, margin: 4 }), ...[line.qty, line.price, line.amount].map((value, i) => cell(para(run(value, this.ink()), { align: 'right', after: 0 }), { width: [small, price, amount][i], fill, margin: 4 }))]);
        });
        const total = row([cell(para(run('Total', { bold: true, size: body * 1.1, color: colors.text }), { align: 'right', after: 0 }), { width: desc + small + price, margin: 4 }), cell(para(run(node.total, { bold: true, size: body * 1.1, color: colors.primary }), { align: 'right', after: 0 }), { width: amount, margin: 4 })]);
        return table([head, ...rows, total], { widths: [desc, small, price, amount], borders: 'rows', rowColor: colors.surface });
      }
    }
  }

  block(block: ViewBlock, width: number, inSide: boolean): string {
    return (block.title ? this.heading(block.title, inSide) : '') + this.node(block.node, width);
  }

  header(view: KitView, width: number): string {
    const r = this.r;
    const { colors, body } = r;
    const { header } = view;
    if (!header.title && !header.subtitle && header.details.length === 0) return '';
    const band = r.design.header === 'band';
    const align = r.design.header === 'center' ? ('center' as const) : undefined;
    const ink = band ? r.bandInk : undefined;
    const divider = r.design.divider;
    const last = header.details.length > 0 ? 'details' : header.subtitle ? 'subtitle' : 'title';
    const closing = (part: string) => (!band && part === last && divider !== 'none' ? { bottom: divider === 'thick' ? { color: colors.primary, size: 24 } : divider === 'dots' ? { color: colors.accent, size: 16, style: 'dotted' as const } : { color: colors.accent, size: 8 } } : {});
    const parts = [
      header.title ? para(run(header.title, { bold: true, size: body * 2.3, color: ink ?? colors.primary }), { align, after: 1, ...closing('title') }) : '',
      header.subtitle ? para(run(header.subtitle, { bold: true, size: body * 1.2, color: ink ?? colors.text }), { align, after: 2, ...closing('subtitle') }) : '',
      header.details.length > 0 ? para(run(header.details.join(' | '), { size: body - 1, color: ink ?? colors.text }), { align, after: 4, ...closing('details') }) : '',
    ].join('');
    if (!band) return parts + para('', { after: r.entry });
    return table([row([cell(parts, { width, fill: colors.primary, margin: 12 })])], { widths: [width] }) + para('', { after: r.entry });
  }
}

/** The Word file: the same view as the preview and the PDF, in real paragraphs and tables a person can keep editing in Word, Pages or Google Docs. */
export function buildKitDocx(view: KitView): Uint8Array {
  const r = view.resolved;
  const { colors } = r;
  const writer = new Writer(r);
  const { width: pageWidth, height: pageHeight } = PAPER_TWIPS[r.design.paper];
  const margin = Math.round(r.margin * TWIPS);
  const textWidth = pageWidth - 2 * margin;

  let body = writer.header(view, textWidth);
  if (view.sidebar === 'none') {
    body += view.main.map((block) => writer.block(block, textWidth, false)).join('');
  } else {
    const gutter = Math.round(r.body * 1.6 * TWIPS);
    const sideWidth = Math.round((textWidth - gutter) * r.sideShare);
    const mainWidth = textWidth - gutter - sideWidth;
    const inner = Math.round(r.body * 1.1 * TWIPS);
    const sideCell = cell(view.side.map((block) => writer.block(block, sideWidth - 2 * inner, true)).join(''), { width: sideWidth, fill: colors.surface, margin: r.body * 1.1 });
    const mainCell = cell(view.main.map((block) => writer.block(block, mainWidth, false)).join(''), { width: mainWidth });
    const gap = cell('', { width: gutter });
    const cells = view.sidebar === 'left' ? [sideCell, gap, mainCell] : [mainCell, gap, sideCell];
    const widths = view.sidebar === 'left' ? [sideWidth, gutter, mainWidth] : [mainWidth, gutter, sideWidth];
    body += table([row(cells)], { widths });
  }

  const border = r.design.border ? `<w:pgBorders w:offsetFrom="page"><w:top w:val="single" w:sz="6" w:space="24" w:color="${hex(colors.accent)}"/><w:left w:val="single" w:sz="6" w:space="24" w:color="${hex(colors.accent)}"/><w:bottom w:val="single" w:sz="6" w:space="24" w:color="${hex(colors.accent)}"/><w:right w:val="single" w:sz="6" w:space="24" w:color="${hex(colors.accent)}"/></w:pgBorders>` : '';
  const tinted = isTintedPage(r);
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}>${tinted ? `<w:background w:color="${hex(colors.page)}"/>` : ''}<w:body>${body}<w:sectPr><w:pgSz w:w="${pageWidth}" w:h="${pageHeight}"/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="${Math.round(margin / 2)}" w:footer="${Math.round(margin / 2)}" w:gutter="0"/>${border}</w:sectPr></w:body></w:document>`;
  const font = WORD_FONTS[r.design.font];
  const half = Math.round(r.body * 2);
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/><w:color w:val="${hex(colors.text)}"/><w:sz w:val="${half}"/><w:szCs w:val="${half}"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="${Math.round(r.line * 240)}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
  const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="260"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;
  // `displayBackgroundShape` is what makes Word show the page colour on screen (the printed colour needs "print background colours" in Word's options).
  const settings = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ${NS}>${tinted ? '<w:displayBackgroundShape/>' : ''}</w:settings>`;
  const encoder = new TextEncoder();
  const file = (name: string, text: string) => ({ name, data: encoder.encode(text) });
  return makeZip([
    file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>'),
    file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/></Relationships>'),
    file('word/document.xml', document),
    file('word/styles.xml', styles),
    file('word/numbering.xml', numbering),
    file('word/settings.xml', settings),
  ]);
}
