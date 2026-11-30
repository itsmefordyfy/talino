import { defineStrings } from '@/lib/i18n';

/** The verification link under a certificate. English only (owner's standing rule: no Filipino text), so `fil` copies it. */
const en = {
  title: 'Verification link',
  pending: 'Creating your verification link…',
  detail: 'Anyone with this link can check that Talino issued this certificate to you. It shows your name, the course, the date and the projects Tali reviewed.',
  copy: 'Copy link',
  copied: 'Link copied',
  open: 'Open the page',
  retry: 'Try again',
  reviews: 'The link needs your project reviews. Open each project and ask Tali to review it again, then come back.',
  courses: 'Talino Master’s link needs every career course certificate. Open each one first, then come back.',
  course: 'The link needs this course on your plan. Restore your purchase or see plans, then come back.',
  network: 'No connection, so the link couldn’t be made. Your certificate still works. Try again when you’re online.',
  unavailable: 'The link couldn’t be made right now. Your certificate still works. Try again in a moment.',
  sample: 'Sample link (development build): it opens a made-up certificate, to show what the page looks like.',
  numberLabel: 'CERTIFICATE NO.',
  downloadPdf: 'Download PDF',
  downloadPng: 'Download PNG',
  pngFailed: 'The image couldn’t be made. Try again, or download the PDF.',
};

export const verificationStrings = defineStrings({ en, fil: en });
