import { useSegments } from 'expo-router';
import { useEffect } from 'react';

import { useAccess, usePostHogUserLink } from '@/features/store';
import { analyticsActive, posthog, setAnalyticsPlan, syncPersonProperties } from '@/lib/analytics';

/**
 * The screen's route pattern, e.g. `/lesson/[id]` or `/settings`, without route groups. Patterns,
 * not paths, so every lesson counts as one screen and no ids are sent.
 */
function screenName(segments: readonly string[]): string {
  return `/${segments.filter((segment) => !segment.startsWith('(') && segment !== 'index').join('/')}`;
}

/**
 * Headless component mounted once at the root. Keeps PostHog in step with the app: the plan on every event and on the person, and a screen view on each navigation (Expo
 * Router screens aren't tracked automatically). Talino has no accounts, so nobody is identified: PostHog's own anonymous id
 * stands for the install, and nothing about the learner is sent.
 */
export function AnalyticsSync() {
  const { allAccess, known } = useAccess();
  // Fixed for the launch: the phone's region decides (off in the EU, EEA, UK and Switzerland), and there is no setting.
  const on = analyticsActive();
  const screen = screenName(useSegments());
  const plan = allAccess ? 'pro' : 'free';

  useEffect(() => {
    // Sent with every event, so numbers can split Free from Pro. Left out until the store has answered.
    if (known) setAnalyticsPlan(plan);
  }, [plan, known]);

  useEffect(() => {
    // Once per launch, and only if something changed since the last one this phone sent.
    if (known && on) syncPersonProperties({ plan });
  }, [known, on, plan]);

  // Lets RevenueCat's own PostHog integration land its renewal and cancellation events on this person (unverified end to end).
  usePostHogUserLink(on);

  useEffect(() => {
    if (analyticsActive()) void posthog?.screen(screen);
  }, [screen, on]);

  return null;
}
