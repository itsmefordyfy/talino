/**
 * The only screens the rating prompt may open on: Home (the learning journey), Courses and Me. A whitelist, not a list of
 * exceptions, so a lesson or quiz, a practice session, the interview, Tali's chat, a project being built, onboarding, the paywall,
 * a certificate, the career tracker and every sheet are excluded by construction (they are other routes, or not these ones).
 * Compared with Expo Router's `usePathname()`, where Home is `/`.
 */
export const CALM_PATHS: readonly string[] = ['/', '/courses', '/me'];

/** What must hold for the prompt to open right now (everything is read by the host). */
export type CalmInputs = {
  pathname: string;
  /** The welcome is behind the learner (onboarding takes the tabs' place on `/` until then). */
  onboarded: boolean;
  appActive: boolean;
  /** An overlay is open: a sheet, a picker, the new-badge card (`lib/overlay-signal`). */
  overlayShowing: boolean;
  /** The Talino Pro celebration is playing. */
  celebrating: boolean;
};

export function isCalm({ pathname, onboarded, appActive, overlayShowing, celebrating }: CalmInputs): boolean {
  return onboarded && appActive && !overlayShowing && !celebrating && CALM_PATHS.includes(pathname);
}
