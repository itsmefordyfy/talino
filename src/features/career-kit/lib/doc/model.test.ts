import { describe, expect, test } from '@jest/globals';

import { KIT_TEMPLATES } from '../../content';
import { applyLook, applyLookColumns, lookDesign, LOOKS } from './looks';
import { addSection, duplicateSection, emptyDoc, formatMoney, moveSection, parseKitDoc, pricingTotalCents, removeSection, reorder, sectionHasContent, setColumn, toggleSection, updateSection, type KitDoc } from './model';
import { knownSectionIds, sampleLeft, seedDoc, splitSkills } from './seed';

const ids = (doc: KitDoc, column?: 'main' | 'side') => doc.sections.filter((section) => !column || section.column === column).map((section) => section.id);
let n = 0;
const makeId = () => `id${(n += 1)}`;

describe('parsing', () => {
  test('anything becomes a valid document and unknown things are dropped', () => {
    expect(parseKitDoc(null)).toEqual(emptyDoc());
    expect(parseKitDoc('x')).toEqual(emptyDoc());
    const doc = parseKitDoc({ header: { title: '  Ana   Cruz ', details: ['a', '', 5, 'b'] }, sections: [{ type: 'bogus' }, { id: 's', type: 'text', title: 'About', text: 'one\r\n\r\n\r\n\r\ntwo', visible: false, column: 'side' }, 7] });
    expect(doc.header).toEqual({ title: 'Ana Cruz', subtitle: '', details: ['a', 'b'] });
    expect(doc.sections).toHaveLength(1);
    expect(doc.sections[0]).toMatchObject({ id: 's', type: 'text', text: 'one\n\ntwo', visible: false, column: 'side' });
  });

  test('two sections never share an id and prices are clamped to money', () => {
    const doc = parseKitDoc({ sections: [{ id: 'a', type: 'text' }, { id: 'a', type: 'text' }, { id: 'p', type: 'pricing', rows: [{ id: 'r', label: 'Work', qty: '2', price: '1,234.567' }, { id: 'r', label: 'Bad', qty: -3, price: 'abc' }] }] }, makeId);
    expect(new Set(doc.sections.map((section) => section.id)).size).toBe(3);
    const pricing = doc.sections[2];
    expect(pricing.type === 'pricing' && pricing.rows.map((row) => [row.qty, row.price])).toEqual([[2, 1234.57], [0, 0]]);
    expect(pricing.type === 'pricing' && new Set(pricing.rows.map((row) => row.id)).size).toBe(2);
  });

  test('a document survives a round trip through JSON unchanged', () => {
    const doc = seedDoc('developer-resume', { name: 'Ana', skills: 'React, SQL and Git' });
    expect(parseKitDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  test('money is added in hundredths and printed with commas', () => {
    expect(pricingTotalCents([{ id: 'a', label: 'x', detail: '', qty: 3, price: 0.1 }])).toBe(30);
    expect(formatMoney(123456789, '₱')).toBe('₱1,234,567.89');
    expect(formatMoney(5, '$')).toBe('$0.05');
  });
});

describe('structure edits keep every word', () => {
  const doc = seedDoc('developer-resume');
  const before = JSON.stringify(Object.fromEntries(doc.sections.map((section) => [section.id, { ...section, column: 0, visible: 0 }])));
  const same = (next: KitDoc) => JSON.stringify(Object.fromEntries(next.sections.map((section) => [section.id, { ...section, column: 0, visible: 0 }])));

  test('moving a section one place up or down swaps neighbours, and not past either end', () => {
    const down = moveSection(doc, 'summary', 1);
    expect(ids(down).slice(0, 2)).toEqual(['skills', 'summary']);
    expect(moveSection(doc, 'summary', -1)).toBe(doc);
    expect(moveSection(down, 'summary', 1).sections[2].id).toBe('summary');
    expect(same(down)).toBe(before);
  });

  test('reordering one column leaves the other column exactly where it was', () => {
    const split = applyLookColumns(doc, 'developer-resume', 'sidebar', knownSectionIds('developer-resume'));
    expect(ids(split, 'side')).toEqual(['skills', 'education']);
    const main = ids(split, 'main');
    const next = reorder(split, [...main].reverse());
    expect(ids(next, 'main')).toEqual([...main].reverse());
    expect(ids(next, 'side')).toEqual(['skills', 'education']);
    expect(ids(next).filter((id) => ids(split, 'side').includes(id))).toEqual(ids(split, 'side'));
    expect(same(next)).toBe(before);
  });

  test('a reorder with an unknown id or a repeat changes nothing wrong', () => {
    expect(reorder(doc, ['nope', 'summary'])).toEqual(reorder(doc, ['summary']));
    expect(ids(reorder(doc, ['skills', 'skills', 'summary'])).slice(0, 2)).toEqual(['skills', 'summary']);
  });

  test('moving to the other column puts the section last there; hide and restore keep its place', () => {
    const next = setColumn(doc, 'summary', 'side');
    expect(next.sections.find((section) => section.id === 'summary')?.column).toBe('side');
    expect(ids(next, 'side')).toEqual(['summary']);
    const hidden = toggleSection(doc, 'skills');
    expect(hidden.sections.find((section) => section.id === 'skills')?.visible).toBe(false);
    expect(ids(toggleSection(hidden, 'skills'))).toEqual(ids(doc));
  });

  test('add, duplicate and remove sections; ids stay unique and a duplicate is independent', () => {
    const added = addSection(doc, 'list', 'Languages', 'main', makeId);
    expect(added.id).not.toBeNull();
    expect(added.doc.sections.at(-1)).toMatchObject({ type: 'list', title: 'Languages', items: [] });
    const copy = duplicateSection(doc, 'experience', makeId);
    const copied = copy.doc.sections.find((section) => section.id === copy.id);
    const original = copy.doc.sections.find((section) => section.id === 'experience');
    expect(copied?.type === 'entries' && original?.type === 'entries' && copied.entries[0].id !== original.entries[0].id).toBe(true);
    const edited = updateSection(copy.doc, copy.id as string, (section) => (section.type === 'entries' ? { ...section, entries: [{ ...section.entries[0], title: 'Changed' }] } : section));
    expect(edited.sections.find((section) => section.id === 'experience')).toEqual(original);
    expect(ids(removeSection(doc, 'summary'))).not.toContain('summary');
  });

  test('there is a limit on sections', () => {
    let big = emptyDoc();
    for (let i = 0; i < 30; i += 1) big = addSection(big, 'text', `S${i}`, 'main', makeId).doc;
    expect(big.sections).toHaveLength(24);
    expect(addSection(big, 'text', 'x', 'main', makeId).id).toBeNull();
  });

  test('empty sections have nothing to print', () => {
    expect(sectionHasContent(addSection(emptyDoc(), 'entries', 'x', 'main', makeId).doc.sections[0])).toBe(false);
  });
});

describe('templates, looks and sample text', () => {
  test('every look in the kit has a design, and every template seeds a document', () => {
    for (const template of KIT_TEMPLATES) {
      expect(knownSectionIds(template.id).length).toBeGreaterThan(2);
      expect(seedDoc(template.id).header.title).not.toBe('');
      for (const look of template.styles) expect(LOOKS[`${template.id}/${look.id}`]).toBeDefined();
    }
    expect(Object.keys(LOOKS)).toHaveLength(KIT_TEMPLATES.flatMap((template) => template.styles).length);
  });

  test("a look's sidebar sections exist in its template", () => {
    for (const template of KIT_TEMPLATES) {
      const known = knownSectionIds(template.id);
      for (const look of template.styles) for (const id of LOOKS[`${template.id}/${look.id}`].side) expect(known).toContain(id);
    }
  });

  test("the learner's own details go in; a template puts no price or date of its own", () => {
    const doc = seedDoc('developer-resume', { name: 'Ana Cruz', headline: 'Mobile developer', skills: 'React, SQL and Git', topProject: 'Recime', topProjectLink: 'recime.app' });
    expect(doc.header.title).toBe('Ana Cruz');
    expect(JSON.stringify(doc)).toContain('Recime');
    expect(splitSkills('React, SQL and Git')).toEqual(['React', 'SQL', 'Git']);
    for (const id of ['client-proposal', 'freelance-invoice']) {
      const priced = seedDoc(id).sections.flatMap((section) => (section.type === 'pricing' ? section.rows : []));
      expect(priced.length).toBeGreaterThan(0);
      expect(priced.every((row) => row.price === 0)).toBe(true);
    }
  });

  test('sample text left is counted only while it is exactly the sample', () => {
    const fresh = seedDoc('developer-resume');
    expect(sampleLeft(fresh, 'developer-resume')).toBeGreaterThan(8);
    const own = seedDoc('developer-resume', { name: 'Ana Cruz', headline: 'Mobile developer', skills: 'React, SQL and Git' });
    expect(sampleLeft(own, 'developer-resume')).toBeLessThan(sampleLeft(fresh, 'developer-resume'));
    const edited = updateSection(fresh, 'summary', (section) => (section.type === 'text' ? { ...section, text: 'My own words.' } : section));
    expect(sampleLeft(edited, 'developer-resume')).toBe(sampleLeft(fresh, 'developer-resume') - 1);
    expect(sampleLeft(seedDoc('freelance-invoice', { name: 'Ana' }), 'freelance-invoice')).toBeGreaterThan(0);
  });

  test('switching look keeps what the learner changed and updates what they did not', () => {
    const base = lookDesign('developer-resume', 'sidebar');
    const mine = { ...base, font: 'serif' as const, scale: 1.1, margins: 'wide' as const, colors: { ...base.colors, primary: '#FF0000' }, theme: 'custom' as const };
    const next = applyLook(mine, 'developer-resume', 'sidebar', 'header');
    expect(next).toMatchObject({ font: 'serif', scale: 1.1, margins: 'wide', theme: 'custom', header: 'band', heading: 'bar', columns: 'one' });
    expect(next.colors.primary).toBe('#FF0000');
    const untouched = applyLook(base, 'developer-resume', 'sidebar', 'header');
    expect(untouched).toEqual(lookDesign('developer-resume', 'header'));
  });
});
