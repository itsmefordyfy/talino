import { useEffect } from 'react';

import { analyticsDistinctId, onAnalyticsIdentityChange, posthog } from '@/lib/analytics';

import { setAnalyticsUserId } from '../api/purchases';

/**
 * Keeps RevenueCat's `$posthogUserId` attribute equal to PostHog's id for this install while analytics are on (its PostHog
 * integration is enabled in the RevenueCat dashboard), and clears it while they are off. Runs after RevenueCat is configured and again
 * whenever the id may have changed. Failures are swallowed: this never blocks a purchase.
 */
export function usePostHogUserLink(analyticsOn: boolean): void {
  useEffect(() => {
    let cancelled = false;
    const link = () => {
      void (async () => {
        try {
          await posthog?.ready();
          if (!cancelled) await setAnalyticsUserId(analyticsOn ? analyticsDistinctId() : null);
        } catch {
          // Best effort.
        }
      })();
    };
    link();
    const stop = onAnalyticsIdentityChange(link);
    return () => {
      cancelled = true;
      stop();
    };
  }, [analyticsOn]);
}
