/** The public certificate page (/c/<id>): who earned which course, when, and the reviewed projects. */

import { SIGNATURE_DATA_URI, SIGNER_NAME, SIGNER_TITLE } from '@/features/certificates/lib/signature';
import { SAMPLE_CERTIFICATE_ID } from '@/features/certificates/lib/verification';
import { htmlPage, notFoundPage } from '@/lib/server/page';
import { escapeHtml, table, TableUnavailableError } from '@/lib/server/table';

/** What `/c/sample` shows: a made-up learner, so the Developer group and the demo data have a real page to open. Never a stored row. */
const SAMPLE = { learnerName: 'Ford Sample', courseTitle: 'Starter: Your First Steps in Tech', issued: 'November 20, 2026', projects: ['Introduce yourself in a short professional message'] };

function certificateBody(input: { learnerName: string; courseTitle: string; master: boolean; issued: string; id: string; projects: string[]; sample: boolean }): string {
  const { master, sample, projects } = input;
  return `
<section class="hero">
  <div class="eyebrow">${sample ? 'Sample certificate' : 'Certificate of completion'}</div>
  <h1>${escapeHtml(input.learnerName)}</h1>
  <p>${master ? 'completed every Talino career course and earned' : 'completed'} <strong>${escapeHtml(input.courseTitle)}</strong></p>
</section>
<div class="card">
  ${sample ? '<p class="muted"><strong>This is a sample page.</strong> It shows what a Talino verification link looks like. It isn’t issued to a real learner.</p>' : '<p class="ok">✓ Verified by Talino</p>'}
  <p class="muted">Issued ${escapeHtml(input.issued)} · Certificate number ${escapeHtml(input.id)}</p>
  ${
    projects.length > 0
      ? `<h2>${master ? 'Courses completed' : 'Projects reviewed'}</h2><ul>${projects.map((project) => `<li>${escapeHtml(project)}</li>`).join('')}</ul>`
      : ''
  }
  <div class="signed"><img src="${SIGNATURE_DATA_URI}" alt="Signature of ${SIGNER_NAME}"><div class="who">${SIGNER_NAME}</div><div class="role">${SIGNER_TITLE}</div></div>
  <p class="muted">${master ? '' : 'Every lesson and quiz was completed, and each project was reviewed against its rubric before this certificate was issued.'}</p>
</div>`;
}

export async function GET(_request: Request, { id }: Record<string, string>): Promise<Response> {
  if (id === SAMPLE_CERTIFICATE_ID) {
    return htmlPage('Sample certificate · Talino', certificateBody({ ...SAMPLE, master: false, id: SAMPLE_CERTIFICATE_ID, sample: true }), { noindex: true, description: 'A sample Talino verification page.' });
  }
  if (!/^[a-z2-9]{6,16}$/.test(id ?? '')) return notFoundPage('This certificate link isn’t valid.');
  try {
    const [row] = await table('talino_certificates').select({ id }, { limit: 1 });
    if (!row) return notFoundPage('No Talino certificate has this number.');
    const issued = new Date(String(row.issued_at)).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' });
    const projects = Array.isArray(row.projects) ? (row.projects as unknown[]) : [];
    const master = row.course_id === 'master';
    const body = certificateBody({ learnerName: String(row.learner_name), courseTitle: String(row.course_title), master, issued, id: String(row.id), projects: projects.map(String), sample: false });
    return htmlPage(`${row.learner_name} · ${row.course_title} · Talino`, body, { description: `${row.learner_name} completed ${row.course_title} on Talino.` });
  } catch (error) {
    if (error instanceof TableUnavailableError) return new Response('Certificates are unavailable right now.', { status: 503 });
    throw error;
  }
}
