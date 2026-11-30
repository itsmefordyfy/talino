import * as Application from 'expo-application';
import PostHog from 'posthog-react-native';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import { ANALYTICS_APP, POSTHOG_HOST, POSTHOG_KEY } from '@/constants/analytics';
import { isStoreBuild } from '@/constants/monitoring';
import { deviceRegion } from '@/lib/region';

import { analyticsAllowed, analyticsEnvironment, isActivityEvent } from './analytics-policy';
import { parseSavedPerson, personUpdate, type PersonSnapshot } from './analytics-person';

/**
 * Every event the app sends, with its properties. Properties say what kind of thing happened
 * (a course's catalog id, a step's name, how a request ended), never what the learner entered:
 * no names, emails, résumé or CV content, job titles, employers, pay, links, notes, interview
 * answers, coach messages or any other typed text leave the phone this way.
 * Event names shared with the owner's other apps (paywall_viewed, purchase_*, purchases_restored)
 * are spelled the same, so a dashboard can be cloned across apps.
 */
export type AnalyticsEvents = {
  /** The first onboarding screen showed, once per install. */
  onboarding_started: undefined;
  /** An optional onboarding step skipped, by its step name. */
  onboarding_step_skipped: { step: string };
  /** The notification question in onboarding. */
  onboarding_reminders: { choice: 'allowed' | 'denied' | 'not_now' };
  /** The learner finished onboarding and landed on Home. */
  onboarding_completed: { goal_count: number; experience: string | null; chose_paid_course: boolean };
  /** A lesson's quiz submitted; `completed_lesson` is true the first time it passes. */
  quiz_submitted: { course_id: string; passed: boolean; completed_lesson: boolean };
  /** A course project sent to Tali for review. */
  project_reviewed: { course_id: string; verdict: 'passed' | 'needs_work' };
  /** A question sent to the coach and answered. */
  coach_question_asked: { mode: string; new_conversation: boolean };
  coach_error: { error_code: string };
  /** A mock interview started (the interviewer's opening was received). */
  interview_started: { type: string; level: string; difficulty: string; style: string; length: string; with_job_description: boolean; use_profile: boolean };
  interview_report_generated: { outcome: 'ready' | 'too_short' | 'error'; error_code?: string };
  roleplay_started: undefined;
  roleplay_finished: { too_short: boolean };
  message_reviewed: { too_short: boolean };
  /** One live run of a prompt lab; `run_number` is 1-based. */
  prompt_lab_run: { run_number: number };
  /** A course or journey certificate issued. */
  certificate_earned: { kind: 'course' | 'journey' };
  /** A certificate's verification link was made (the app does it by itself, so passive). */
  certificate_verified: { kind: 'course' | 'master' | 'journey' };
  resume_created: { has_target: boolean };
  job_application_saved: { kind: string; stage: string; is_new: boolean };
  backup_created: undefined;
  backup_restored: { mode: string };
  paywall_viewed: { reason: string };
  purchase_started: { package_type: string };
  purchase_completed: { package_type: string };
  purchase_cancelled: { package_type: string };
  purchase_pending: { package_type: string };
  purchase_failed: { package_type: string };
  purchases_restored: { found: boolean };
  /**
   * The rating prompt's funnel (features/review, rules in its lib/rating-engine). `trigger_name` is the accomplishment that set it off
   * and `milestone_name` the milestone it reached (the strong milestone itself, or `count_<n>`). A native review request is only a
   * request: the stores never say whether a review was written, so nothing here claims one was. No text the learner typed is ever a property.
   */
  rating_trigger_detected: { trigger_name: string; milestone_name: string; strong: boolean };
  rating_prompt_eligible: { trigger_name: string; milestone_name: string; accomplishments: number; sessions: number };
  rating_prompt_shown: { trigger_name: string; milestone_name: string; prompt_number: number };
  /** Closed without an answer (`closed`) or "Not now" (`not_now`). */
  rating_prompt_dismissed: { trigger_name: string; milestone_name: string; how: 'closed' | 'not_now' };
  rating_positive_response: { trigger_name: string; milestone_name: string };
  /** The store's own sheet was asked for. `outcome` says whether the call went through; never whether a review was left. */
  native_review_requested: { trigger_name: string; milestone_name: string; outcome: 'requested' | 'unavailable' | 'error' };
  /** A fixed reason from the list, never text; `with_note` is true when the learner went on to write an email. */
  rating_feedback_submitted: { trigger_name: string; milestone_name: string; sentiment: 'okay' | 'not_really'; reason: string; with_note: boolean };
  /** `days` is how long the prompt now stays away; left out when it never comes back. */
  rating_cooldown_applied: { trigger_name: string; milestone_name: string; outcome: string; days?: number };
};

type AnalyticsEvent = keyof AnalyticsEvents;

/**
 * Events that are not someone using the product, so they never count toward active users (`is_activity` is false on them): the
 * paywall and purchases, restore, errors, and answers to the permission and skip questions in onboarding. Everything else (lessons,
 * quizzes, the coach, interviews, practice, résumés, applications, backups, finishing onboarding) is the learner doing something.
 */
export const PASSIVE_EVENTS: ReadonlySet<string> = new Set<AnalyticsEvent>([
  'onboarding_started',
  'onboarding_step_skipped',
  'onboarding_reminders',
  'paywall_viewed',
  'purchase_started',
  'purchase_completed',
  'purchase_cancelled',
  'purchase_pending',
  'purchase_failed',
  'purchases_restored',
  'coach_error',
  'certificate_verified',
  // The rating prompt is the app asking, not the learner using it.
  'rating_trigger_detected',
  'rating_prompt_eligible',
  'rating_prompt_shown',
  'rating_prompt_dismissed',
  'rating_positive_response',
  'native_review_requested',
  'rating_feedback_submitted',
  'rating_cooldown_applied',
]);

/**
 * Whether analytics may send: only the phone's region decides (never GPS), and there is no setting. Off in the EU, EEA, UK and
 * Switzerland (owner's call, 2026-11-25), on everywhere else. Decided once per launch, before the client exists, so the launch's own
 * events (Application Opened and the rest) already obey it.
 */
const enabled = POSTHOG_KEY ? analyticsAllowed(deviceRegion().region) : false;
let plan: 'free' | 'pro' | null = null;

/** The PostHog client, or null when no project token was built in (analytics off). */
export const posthog = POSTHOG_KEY
  ? new PostHog(POSTHOG_KEY, {
      host: POSTHOG_HOST,
      // Release builds only, as with Sentry: development sessions never reach the numbers.
      disabled: __DEV__,
      // Application Installed, Updated, Opened and Backgrounded, for retention and session counts.
      captureAppLifecycleEvents: true,
      // Talino doesn't use feature flags or surveys: no extra requests at launch.
      preloadFeatureFlags: false,
      disableSurveys: true,
      // Off regions start opted out; `applyOptState` below also writes the opt-out explicitly, so an old saved opt-in can't win.
      defaultOptIn: enabled,
      // Whatever the SDK's own state, nothing leaves the phone where analytics aren't allowed.
      before_send: (event) => (enabled ? event : null),
    })
  : null;

/** What every event carries (Application, platform and release facts); the plan joins once the store has answered. */
function sharedProperties(): Record<string, string> {
  return {
    app: ANALYTICS_APP,
    ...(Application.applicationId ? { app_id: Application.applicationId } : {}),
    platform: Platform.OS,
    ...(Application.nativeApplicationVersion ? { app_version: Application.nativeApplicationVersion } : {}),
    environment: analyticsEnvironment(isStoreBuild()),
    ...(plan ? { plan } : {}),
  };
}

// Several apps share one PostHog project: `app` tells them apart. `register()` sets event properties only; reset() clears them,
// so `resetAnalytics` registers them again.
void posthog?.register(sharedProperties());

/** Whether analytics may send on this phone (its region, fixed for the launch). */
export const analyticsActive = (): boolean => enabled;

/** Writes the region's decision into the SDK (remembered there as an opt in / opt out). Not allowed means opted out, whatever was saved. */
function applyOptState(): void {
  if (!posthog) return;
  void (enabled ? posthog.optIn() : posthog.optOut());
}

applyOptState();

/** The plan joins every event after it (and the person's `plan`); unknown until the store answers. */
export function setAnalyticsPlan(next: 'free' | 'pro'): void {
  plan = next;
  void posthog?.register({ plan: next });
}

const identityListeners = new Set<() => void>();

/** Calls back whenever the PostHog id may have changed (after `resetAnalytics`), e.g. to tell RevenueCat the new id. */
export function onAnalyticsIdentityChange(listener: () => void): () => void {
  identityListeners.add(listener);
  return () => identityListeners.delete(listener);
}

/**
 * The one way to reset the identity. PostHog's `reset()` forgets the opt-out and the registered properties as well, so both are put
 * back at once. Nothing calls it today (Talino has no accounts, so the id never changes); a future sign-out must use this, not `reset()`.
 */
export function resetAnalytics(): void {
  if (!posthog) return;
  posthog.reset();
  applyOptState();
  void posthog.register(sharedProperties());
  for (const listener of identityListeners) listener();
}

/** The anonymous id PostHog keeps for this install, or null when analytics are off or the SDK has none yet. */
export function analyticsDistinctId(): string | null {
  if (!posthog || !enabled) return null;
  const id = posthog.getDistinctId();
  return id ? id : null;
}

const PERSON_KEY = 'analytics:person:v1';

/**
 * Person properties, at most once per launch and only when the platform, version or plan differ from what this phone last sent (one
 * `$set` event; none on most launches). Nothing the learner typed or chose is in them.
 */
let personSentThisLaunch = false;
export function syncPersonProperties(current: Pick<PersonSnapshot, 'plan'>): void {
  if (!posthog || __DEV__ || !enabled || personSentThisLaunch) return;
  personSentThisLaunch = true;
  try {
    const update = personUpdate(
      parseSavedPerson(Storage.getItemSync(PERSON_KEY)),
      { platform: Platform.OS, app_version: Application.nativeApplicationVersion, plan: current.plan },
      ANALYTICS_APP,
      new Date(),
    );
    if (!update) return;
    // No feature flags are used, so nothing is reloaded.
    posthog.setPersonProperties(update.set, update.setOnce, false);
    Storage.setItemSync(PERSON_KEY, JSON.stringify(update.saved));
  } catch {
    // Analytics never get in the way; the next launch tries again.
  }
}

/** Sends an event. In development it's printed instead, so new events can be checked in the console. */
export function track<E extends AnalyticsEvent>(
  event: E,
  ...[properties]: AnalyticsEvents[E] extends undefined ? [] : [AnalyticsEvents[E]]
): void {
  const withActivity = { ...properties, is_activity: isActivityEvent(event, PASSIVE_EVENTS) };
  if (__DEV__) {
    console.log('[analytics]', event, withActivity);
    return;
  }
  if (!enabled) return;
  posthog?.capture(event, withActivity);
}

/** Sends an event the first time only on this install (marked once it was actually sent, so an opt-out then opt-in doesn't lose it). */
export function trackOnce<E extends AnalyticsEvent>(event: E, ...args: AnalyticsEvents[E] extends undefined ? [] : [AnalyticsEvents[E]]): void {
  const key = `analytics:once:${event}`;
  try {
    if (Storage.getItemSync(key) !== null) return;
    if (!__DEV__ && (!posthog || !enabled)) return;
    track(event, ...args);
    // Development only prints, so it never marks: the line shows again on the next run.
    if (!__DEV__) Storage.setItemSync(key, '1');
  } catch {
    // Storage trouble just means the event may be sent again later.
  }
}
