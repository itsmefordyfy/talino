/**
 * Person properties for PostHog, worked out without touching the SDK (pure, so it is unit tested). They describe the install
 * (platform, app version, plan) and when and where it first appeared; never anything the learner typed or chose in the app.
 */

export type PersonSnapshot = { platform: string; app_version: string | null; plan: 'free' | 'pro' };

/** What the phone remembers of the last update it sent, so an unchanged launch sends nothing. */
export type SavedPerson = PersonSnapshot & { first_seen_date: string };

export type PersonUpdate = {
  set: Record<string, string>;
  setOnce: Record<string, string>;
  /** Saved on the phone once the update has been handed to the SDK. */
  saved: SavedPerson;
};

/** `YYYY-MM-DD` in UTC, the same day for everyone who installs at the same moment. */
export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The saved value read back from storage, or null when it is missing or damaged. */
export function parseSavedPerson(raw: string | null): SavedPerson | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<SavedPerson> | null;
    if (!value || typeof value.platform !== 'string' || (value.plan !== 'free' && value.plan !== 'pro') || typeof value.first_seen_date !== 'string') return null;
    return { platform: value.platform, app_version: typeof value.app_version === 'string' ? value.app_version : null, plan: value.plan, first_seen_date: value.first_seen_date };
  } catch {
    return null;
  }
}

/**
 * The update to send, or null when nothing changed since the last one saved. `first_seen_date` and `first_app` are set once, so they
 * are repeated harmlessly (PostHog keeps the first value) and the date never moves once saved.
 */
export function personUpdate(previous: SavedPerson | null, current: PersonSnapshot, app: string, today: Date): PersonUpdate | null {
  if (previous && previous.platform === current.platform && previous.app_version === current.app_version && previous.plan === current.plan) return null;
  const firstSeen = previous?.first_seen_date ?? isoDay(today);
  const set: Record<string, string> = { platform: current.platform, plan: current.plan };
  if (current.app_version) set.app_version = current.app_version;
  return { set, setOnce: { first_app: app, first_seen_date: firstSeen }, saved: { ...current, first_seen_date: firstSeen } };
}
