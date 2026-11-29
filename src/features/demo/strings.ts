import { defineStrings } from '@/lib/i18n';

/** Settings → Developer (development builds only). English only (owner's standing rule: no Filipino text), so `fil` copies it. */
const en = {
  demoData: 'Demo data',
  demoDataDetail: 'Development builds only. Fills the whole app with Ford’s sample from Naga City, Philippines: Home’s journey and streak, courses, badges and a certificate, Career, résumés, the profile and the portfolio. Your own data isn’t changed; turning it off removes only the sample and puts your name back.',
  sampleVerification: 'Sample verification link',
  sampleVerificationDetail: 'Development builds only. Opens the public page a certificate’s verification link leads to (a made-up learner, never stored). The demo data’s certificates carry this link too.',
  sampleVerificationUnavailable: 'This build knows no server address, so the sample page can’t be opened.',
};

export const demoStrings = defineStrings({ en, fil: en });
