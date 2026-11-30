import { itemId, textsOf, type Column, type KitDoc, type KitEntry, type KitSection } from './model';

/**
 * The first content of a new document: the learner's own name, headline, skills and best project where Talino knows them, and clearly
 * sample text everywhere else. Sample text is what `sampleLeft` counts so the export can say "3 parts still have sample text". No
 * invented prices, dates of employment or figures anywhere: a price row is a description with 0, never a number someone might send.
 * Each section has a fixed semantic id (`summary`, `skills`...), which the looks use to say what sits in the sidebar.
 */
export type SeedValues = {
  name?: string | null;
  headline?: string | null;
  /** "A, B and C", as the templates feature words them. */
  skills?: string | null;
  topProject?: string | null;
  topProjectLink?: string | null;
  portfolioLink?: string | null;
  course?: string | null;
};

type Make = (values: SeedValues) => KitDoc;

const text = (id: string, title: string, body: string, column: Column = 'main'): KitSection => ({ id, type: 'text', title, text: body, visible: true, column });
const list = (id: string, title: string, items: string[], inline = false, column: Column = 'main'): KitSection => ({ id, type: 'list', title, items, inline, visible: true, column });
const entries = (id: string, title: string, items: Partial<KitEntry>[], column: Column = 'main'): KitSection => ({
  id,
  type: 'entries',
  title,
  visible: true,
  column,
  entries: items.map((item, index) => ({ id: `${id}-${index + 1}`, title: '', subtitle: '', dates: '', text: '', bullets: [], link: '', ...item })),
});
const facts = (id: string, title: string, rows: [string, string][], column: Column = 'main'): KitSection => ({ id, type: 'facts', title, visible: true, column, facts: rows.map(([label, value], index) => ({ id: `${id}-${index + 1}`, label, value })) });
const pricing = (id: string, title: string, rows: string[], column: Column = 'main'): KitSection => ({ id, type: 'pricing', title, visible: true, column, currency: '₱', rows: rows.map((label, index) => ({ id: `${id}-${index + 1}`, label, detail: '', qty: 1, price: 0 })) });

/** "A, B and C" back into a list. */
export function splitSkills(value: string | null | undefined): string[] {
  return (value ?? '')
    .split(/,| and /)
    .map((skill) => skill.trim())
    .filter(Boolean);
}

const SAMPLE_SKILLS = ['JavaScript', 'TypeScript', 'React Native', 'Node.js', 'SQL', 'Git'];

const named = (values: SeedValues) => values.name?.trim() || 'Your Name';

const MAKERS: Record<string, Make> = {
  'developer-resume': (values) => {
    const skills = splitSkills(values.skills);
    return {
      header: { title: named(values), subtitle: values.headline?.trim() || 'Software developer', details: ['you@email.com', '+63 900 000 0000', 'City, Country', values.portfolioLink?.trim() || 'github.com/yourname'] },
      sections: [
        text('summary', 'Summary', 'Developer who builds reliable apps and cares about clear code. Write two or three sentences about the work you do and the value you bring.'),
        list('skills', 'Skills', skills.length > 0 ? skills : SAMPLE_SKILLS, true),
        entries('experience', 'Experience', [{ title: 'Job title', subtitle: 'Company · City', dates: 'Month Year – Present', bullets: ['What you built, and the result it had.', 'A problem you solved, and how.'] }]),
        entries('projects', 'Projects', [
          values.topProject
            ? { title: values.topProject, subtitle: 'Personal project', text: 'One sentence on what it does and what you used.', link: values.topProjectLink?.trim() || '' }
            : { title: 'Project name', subtitle: 'Personal project', text: 'One sentence on what it does and what you used.', link: 'github.com/yourname/project' },
        ]),
        entries('education', 'Education', [{ title: 'Degree or course', subtitle: 'School', dates: 'Year – Year' }]),
      ],
    };
  },
  'portfolio-sheet': (values) => {
    const skills = splitSkills(values.skills);
    return {
      header: { title: named(values), subtitle: values.headline?.trim() || 'Developer and problem solver', details: [] },
      sections: [
        text('about', 'About me', 'A short introduction: who you are, what you build and the kind of work you are looking for.'),
        entries('projects', 'Featured projects', [
          values.topProject
            ? { title: values.topProject, subtitle: 'Your role', text: 'What it is, who it is for and what you did.', bullets: ['The result or what you learned.'], link: values.topProjectLink?.trim() || '' }
            : { title: 'Project name', subtitle: 'Your role', text: 'What it is, who it is for and what you did.', bullets: ['The result or what you learned.'], link: 'yourproject.com' },
          { title: 'Second project', subtitle: 'Your role', text: 'What it is, who it is for and what you did.', bullets: [], link: '' },
        ]),
        list('skills', 'Skills', skills.length > 0 ? skills : SAMPLE_SKILLS, true),
        facts('contact', 'Contact', [
          ['Email', 'you@email.com'],
          ['Portfolio', values.portfolioLink?.trim() || 'yourname.com'],
          ['LinkedIn', 'linkedin.com/in/yourname'],
        ]),
      ],
    };
  },
  'case-study-deck': (values) => ({
    header: { title: values.topProject?.trim() || 'Project name', subtitle: `Case study · ${named(values)}`, details: [values.topProjectLink?.trim() || 'yourproject.com'] },
    sections: [
      text('overview', 'Overview', 'One paragraph: what the project is, who it is for and your role in it.'),
      text('problem', 'The problem', 'What was not working, and for whom? Say how you knew.'),
      text('approach', 'My approach', 'How you worked it out: what you tried, what you chose and why.'),
      entries('solution', 'What I built', [
        { title: 'Feature or part', text: 'What it does and why it matters.' },
        { title: 'Another feature or part', text: 'What it does and why it matters.' },
      ]),
      list('results', 'Results', ['What changed because of it, with a real figure if you have one.', 'What people said, or what you learned.']),
      list('stack', 'Tools used', ['React Native', 'TypeScript', 'SQLite'], true),
    ],
  }),
  'client-proposal': (values) => ({
    header: { title: 'Project proposal', subtitle: `Prepared by ${named(values)}`, details: ['you@email.com', values.portfolioLink?.trim() || 'yourname.com'] },
    sections: [
      facts('details', 'Details', [
        ['Prepared for', 'Client name'],
        ['Date', 'Month Day, Year'],
        ['Valid until', 'Month Day, Year'],
      ]),
      text('overview', 'Overview', 'What the client needs, in your words, and how you will help. Show that you listened.'),
      list('scope', 'Scope of work', ['What is included, one deliverable per line.', 'Another deliverable.', 'What is not included.']),
      entries('timeline', 'Timeline', [
        { title: 'Phase one', dates: 'Week 1', text: 'What happens and what the client gets.' },
        { title: 'Phase two', dates: 'Week 2', text: 'What happens and what the client gets.' },
      ]),
      pricing('pricing', 'Investment', ['Phase one', 'Phase two']),
      text('terms', 'Terms', 'Payment schedule, revisions included and how changes are handled.'),
      text('next', 'Next steps', 'How to say yes, and what you will do the day you hear back.'),
    ],
  }),
  'freelance-invoice': (values) => ({
    header: { title: 'Invoice', subtitle: named(values), details: ['you@email.com', 'Your address'] },
    sections: [
      facts('details', 'Invoice details', [
        ['Invoice no.', '0001'],
        ['Issue date', 'Month Day, Year'],
        ['Due date', 'Month Day, Year'],
      ]),
      text('billto', 'Bill to', 'Client name\nCompany\nAddress'),
      pricing('items', 'Items', ['Description of work']),
      text('payment', 'Payment details', 'How to pay: bank, e-wallet or other details.'),
      text('notes', 'Notes', 'Thank you for your business.'),
    ],
  }),
};

/** The ids of a template's own sections, which its looks place in columns. */
export function knownSectionIds(templateId: string): string[] {
  return (MAKERS[templateId]?.({}) ?? { sections: [] }).sections.map((section) => section.id);
}

/** A new document for a template: the learner's own details where known, sample text elsewhere. Sections are new objects each call. */
export function seedDoc(templateId: string, values: SeedValues = {}): KitDoc {
  const make = MAKERS[templateId];
  if (!make) return { header: { title: '', subtitle: '', details: [] }, sections: [] };
  return make(values);
}

const STRUCTURAL_TITLES = ['Invoice', 'Project proposal'];

/**
 * How many pieces of text in the document are still the template's sample text, so Export can say so. A piece counts only if it is
 * exactly the sample text; the learner's own words, even close to it, never count.
 */
export function sampleLeft(doc: KitDoc, templateId: string): number {
  const sample = new Set(textsOf(seedDoc(templateId), { structure: false }));
  // The page's own title ("Invoice") is the document's name, not something to replace.
  for (const title of STRUCTURAL_TITLES) sample.delete(title);
  return textsOf(doc, { structure: false }).filter((line) => sample.has(line)).length;
}

export { itemId };
