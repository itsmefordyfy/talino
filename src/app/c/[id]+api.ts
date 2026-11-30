/**
 * The public certificate page (/c/<id>), the page a verification link opens (owner, 2026-11-30: white, the Talino logo, the certificate
 * itself shown as a picture, its number). It shows the certificate in the same design as the app card and the PDF (the PDF's HTML in a
 * frame, scaled to the page's width), then who earned it, which course, when, its number and the projects reviewed. `/c/sample` is a
 * made-up learner for the Developer group and the demo data; it says so and never claims to be verified.
 */

import { TALINO_ICON_DATA_URI } from '@/features/certificates/lib/brand-icon';
import { certificateHtml } from '@/features/certificates/lib/certificate-html';
import { JOURNEY_CERTIFICATE_ID, JOURNEY_CERTIFICATE_LEVELS, JOURNEY_CERTIFICATE_PROGRAM, JOURNEY_CERTIFICATE_TITLE, JOURNEY_LEVEL_NAMES } from '@/features/certificates/lib/journey-certificate';
import { journeyCertificateHtml } from '@/features/certificates/lib/journey-certificate-html';
import { formatCertificateNumber, SAMPLE_CERTIFICATE_NUMBER, SAMPLE_CERTIFICATES } from '@/features/certificates/lib/verification';
import { CAREER_COURSE_INDEX } from '@/features/courses/content/course-index';
import { htmlPage, notFoundPage } from '@/lib/server/page';
import { escapeHtml, table, TableUnavailableError } from '@/lib/server/table';

type Kind = 'course' | 'master' | 'journey';

type Shown = { learnerName: string; courseTitle: string; kind: Kind; issued: string; id: string; projects: string[]; sample: boolean };

/** What the sample pages show: made-up learners, never stored rows. All print the sample number (SAMPL-E0001), which no real certificate can have. */
const SAMPLE_BASE = { learnerName: 'Ford Sample', issued: 'November 20, 2026', id: SAMPLE_CERTIFICATE_NUMBER, sample: true } as const;
const SAMPLES: Record<string, Shown> = {
  sample: { ...SAMPLE_BASE, courseTitle: 'AI Basics for Tech', kind: 'course', projects: ['Introduce yourself in a short professional message'] },
  'sample-master': { ...SAMPLE_BASE, courseTitle: 'Talino Master', kind: 'master', projects: CAREER_COURSE_INDEX.map((career) => career.title) },
  'sample-engineer': { ...SAMPLE_BASE, courseTitle: JOURNEY_CERTIFICATE_TITLE, kind: 'journey', projects: JOURNEY_CERTIFICATE_LEVELS.map((level) => JOURNEY_LEVEL_NAMES[level]) },
};

/** The certificate's own design is the PDF's A4 landscape page: 1123 x 794 px, scaled by a few lines of script to the page's width. */
const STYLES = `
:root { --bg:#FFFFFF; }
.vh { font-size: 26px; line-height: 1.25; margin: 14px 0 4px; letter-spacing: -.01em; }
.pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 99px; font-size: 14px; font-weight: 700; }
.pill.ok { background: #E8F7EE; color: #15803D; }
.pill.sample { background: #FEF3C7; color: #92400E; }
.cert-wrap { position: relative; width: 100%; aspect-ratio: 297 / 210; margin-top: 18px; border: 1px solid var(--border); border-radius: 14px; overflow: hidden; background: #fff; box-shadow: 0 10px 30px -14px rgba(46, 35, 132, .35); }
.cert-wrap iframe { position: absolute; left: 0; top: 0; width: 1123px; height: 794px; border: 0; transform-origin: 0 0; pointer-events: none; }
.facts dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px 24px; margin: 0; }
.facts dt { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
.facts dd { margin: 2px 0 0; font-weight: 700; font-size: 17px; overflow-wrap: anywhere; }
.facts .num { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .06em; }
.facts h2 { margin-top: 20px; }
`;

const FIT = `<script>(function(){var w=document.querySelector('.cert-wrap'),f=w&&w.querySelector('iframe');if(!f)return;function fit(){f.style.transform='scale('+(w.clientWidth/1123)+')'}fit();addEventListener('resize',fit);})();</script>`;

function certificateBody(c: Shown): string {
  const number = formatCertificateNumber(c.id);
  const html =
    c.kind === 'journey'
      ? journeyCertificateHtml({ learnerName: c.learnerName, issued: c.issued, number })
      : certificateHtml({ learnerName: c.learnerName, courseTitle: c.courseTitle, issued: c.issued, master: c.kind === 'master', number });
  const heading = c.kind === 'journey' ? `${c.courseTitle}, ${JOURNEY_CERTIFICATE_PROGRAM}` : c.courseTitle;
  const listTitle = c.kind === 'master' ? 'Courses completed' : c.kind === 'journey' ? 'Levels completed' : 'Projects reviewed';
  const note =
    c.sample
      ? '<strong>This is a sample page.</strong> It shows what a Talino verification link looks like. It isn’t issued to a real learner.'
      : c.kind === 'journey'
        ? 'Completed every level of the Talino AI Builder Journey, from Beginner to Expert.'
        : c.kind === 'master'
          ? ''
          : 'Every lesson and quiz was completed, and each project was reviewed against its rubric before this certificate was issued.';
  return `
<div><span class="pill ${c.sample ? 'sample' : 'ok'}">${c.sample ? 'Sample page' : '✓ Verified by Talino'}</span></div>
<h1 class="vh">${escapeHtml(c.learnerName)} · ${escapeHtml(heading)}</h1>
<p class="muted">${c.sample ? 'A made-up certificate, drawn the way every real one is.' : 'This is Talino’s record of the certificate below.'}</p>
<div class="cert-wrap"><iframe title="The certificate" scrolling="no" srcdoc="${escapeHtml(html)}"></iframe></div>
<div class="card facts">
  <dl>
    <div><dt>Awarded to</dt><dd>${escapeHtml(c.learnerName)}</dd></div>
    <div><dt>Certificate</dt><dd>${escapeHtml(c.courseTitle)}</dd></div>
    <div><dt>Issued</dt><dd>${escapeHtml(c.issued)}</dd></div>
    <div><dt>Certificate number</dt><dd class="num">${escapeHtml(number)}</dd></div>
  </dl>
  ${c.projects.length > 0 ? `<h2>${listTitle}</h2><ul>${c.projects.map((project) => `<li>${escapeHtml(project)}</li>`).join('')}</ul>` : ''}
  ${note ? `<p class="muted">${note}</p>` : ''}
</div>
${FIT}`;
}

export async function GET(_request: Request, { id }: Record<string, string>): Promise<Response> {
  const sample = SAMPLE_CERTIFICATES.some((entry) => entry.id === id) ? SAMPLES[id] : undefined;
  if (sample) {
    return htmlPage('Sample certificate · Talino', certificateBody(sample), { noindex: true, description: 'A sample Talino verification page.', brandIcon: TALINO_ICON_DATA_URI, css: STYLES, maxWidth: 960 });
  }
  if (!/^[a-z2-9]{6,16}$/.test(id ?? '')) return notFoundPage('This certificate link isn’t valid.');
  try {
    const [row] = await table('talino_certificates').select({ id }, { limit: 1 });
    if (!row) return notFoundPage('No Talino certificate has this number.');
    const issued = new Date(String(row.issued_at)).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' });
    const projects = Array.isArray(row.projects) ? (row.projects as unknown[]).map(String) : [];
    const kind: Kind = row.course_id === 'master' ? 'master' : row.course_id === JOURNEY_CERTIFICATE_ID ? 'journey' : 'course';
    const shown: Shown = { learnerName: String(row.learner_name), courseTitle: String(row.course_title), kind, issued, id: String(row.id), projects, sample: false };
    return htmlPage(`${shown.learnerName} · ${shown.courseTitle} · Talino`, certificateBody(shown), { description: `${shown.learnerName} completed ${shown.courseTitle} on Talino.`, brandIcon: TALINO_ICON_DATA_URI, css: STYLES, maxWidth: 960 });
  } catch (error) {
    if (error instanceof TableUnavailableError) return new Response('Certificates are unavailable right now.', { status: 503 });
    throw error;
  }
}
