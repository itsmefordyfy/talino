# Talino analytics (PostHog)

Usage analytics for Talino, sent to the **one PostHog project** that all of the owner's apps share (US cloud, free plan). Every
event says which app it came from. Crash reporting is Sentry's job, not PostHog's. The shared rules are in the mobile-app-playbook
(`templates/analytics/analytics-policy.ts`, copied verbatim to `src/lib/analytics-policy.ts`).

Nothing here has been sent to PostHog yet: analytics are off in development, no store build has run with a project token, and
nothing was released.

## How it is wired

| Piece | Where |
|---|---|
| Token and host | `src/constants/analytics.ts` (`EXPO_PUBLIC_POSTHOG_KEY` in the gitignored `.env.production.local`; without it `posthog` is null and everything is a no-op) |
| Client, `track()`, `trackOnce()`, the region decision, person properties | `src/lib/analytics.ts` |
| Shared rules (`analyticsAllowed(region)`, environment, `is_activity`) | `src/lib/analytics-policy.ts` (shared file, do not edit here) |
| Person-property diffing (pure) | `src/lib/analytics-person.ts` |
| Keeps PostHog in step with the app (plan, screen views, RevenueCat link) | `features/analytics/components/analytics-sync.tsx`, mounted in `AppHosts` |
| RevenueCat bridge | `features/store/api/revenuecat.ts` (`setAnalyticsUserId`), `features/store/hooks/use-posthog-user-link.ts` |

The client is `disabled: __DEV__` (in development `track()` only prints `[analytics]` lines, including `is_activity`). It uses
`captureAppLifecycleEvents`, no feature flags, no surveys, **no session replay**, no PostHog error tracking, no autocapture. Sessions
are PostHog's own (`$session_id`, 30 minutes idle): there are no custom session events.

## Shared event properties

Registered when the client is made (and again after any `reset()`):

| Property | Value |
|---|---|
| `app` | `talino` |
| `app_id` | the bundle id / package (`com.fordytechsolutions.talino`) from `expo-application` |
| `platform` | `ios` or `android` |
| `app_version` | the store version (`nativeApplicationVersion`) |
| `environment` | `production` for a store build (the same marker Sentry uses, `isStoreBuild()`), else `preview` |
| `plan` | `free` or `pro`, once the store has answered |

Every event sent through `track()` also carries `is_activity` (true unless the event is in `PASSIVE_EVENTS`). Screen views and
PostHog's lifecycle events don't go through `track()`, so they carry no `is_activity`. DAU/WAU/MAU filter on `is_activity = true`.
There is **no `user_id` property**: identity is PostHog's distinct id.

## Where analytics run (region only, no setting)

Owner's decision, 2026-11-25, the same in all six apps: **there is no "Share usage data" setting, no banner and no Settings row.**

- `analyticsAllowed(regionCode)` (`src/lib/analytics-policy.ts`, the playbook's shared file) is **false** for the EU, EEA, UK and
  Switzerland and **true** everywhere else, and for an unknown region. The region is the phone's (`deviceRegion()` from
  `expo-localization`, never GPS), read once per launch when the client is made.
- Allowed: the client is made with `defaultOptIn: true` and everything below runs. Not allowed: `defaultOptIn: false`, the SDK is
  told `optOut()` at launch (so an old saved opt-in can't win), a `before_send` gate drops anything the SDK would send by itself
  (lifecycle, screen events), and `track()`, `trackOnce()`, screen views, person properties and the RevenueCat `$posthogUserId` all
  send nothing (the RevenueCat attribute is cleared with null as before). `resetAnalytics()` (not called today: Talino has no
  accounts) re-applies the opt state and the shared properties after `reset()`.
- A build from before this decision may have saved the old `analyticsChoice` setting: reading saved settings ignores and drops it
  (`hydrateSettingsState`), so it can't crash or change anything.
- **Limit:** someone in one of those countries whose phone is set to another region is not caught: the phone's region is the only
  signal used.
- **Owner to do before shipping:** the privacy policy and the store privacy answers (App Store "Usage Data / Analytics", not linked to
  identity; Play Data safety) must say that analytics are collected, and that they are not collected in the EU, EEA, UK and
  Switzerland.

## Identity

Anonymous per install: PostHog's own distinct id. Talino has no accounts, so nobody is identified and `identify` is never called.
Person profiles stay PostHog's default (`identified_only`); the single `$set` event below creates one profile per active install.
Deleting all data does not reset the id.

### Person properties

At most **one extra `$set` event per launch**, and usually none: after the store has answered and only if analytics are on, the app
compares `{platform, app_version, plan}` with what this phone last sent (kept in the key-value store, `analytics:person:v1`) and
sends only if something differs.

- `$set`: `platform`, `app_version`, `plan`
- `$set_once`: `first_app` (`talino`), `first_seen_date` (`YYYY-MM-DD`, UTC)

A plan change during a launch (a purchase) reaches the person on the next launch; the `plan` event property and the purchase events
are current immediately. No résumé, job, goal or typed value is ever a person property.

### RevenueCat bridge (UNVERIFIED end to end)

After RevenueCat is configured, and whenever the PostHog id may change, `Purchases.setAttributes({ $posthogUserId: <distinct id> })`
is called, so RevenueCat's server-side PostHog integration (enabled by the owner in the RevenueCat dashboard) puts renewal,
cancellation, expiration and trial events on the same person. It runs only when analytics are allowed; when not (an off region), the attribute is cleared (set to null). The last value sent is remembered, so an unchanged id isn't sent again. Every
call is in try/catch and reported to Sentry on failure; it never blocks a purchase. Not run against a real RevenueCat account.

## Event catalog

`active` means the event counts toward active users (`is_activity: true`); `passive` means it does not.

| Event | Trigger | Properties | Type | Purpose |
|---|---|---|---|---|
| `onboarding_started` | The first onboarding screen shows, once per install (a flag in the key-value store, set only when actually sent) | none | passive | Top of the onboarding funnel |
| `onboarding_step_skipped` | An optional onboarding step skipped | `step` | passive | Where onboarding is skipped |
| `onboarding_reminders` | The notification question in onboarding | `choice` (allowed, denied, not_now) | passive | Permission rate |
| `onboarding_completed` | Onboarding finished, learner lands on Home | `goal_count`, `experience`, `chose_paid_course` | active | Onboarding completion, who picks a paid course |
| `quiz_submitted` | A lesson's quiz submitted | `course_id`, `passed`, `completed_lesson` | active | **Activation**, course progress |
| `project_reviewed` | A course project sent to Tali for review | `course_id`, `verdict` | active | Project engagement |
| `certificate_earned` | A course or journey certificate issued | `kind` | active | Completion |
| `certificate_verified` | A certificate's verification link was made by the app | `kind` | passive | Reliability of verification |
| `coach_question_asked` | A question sent to the coach and answered | `mode`, `new_conversation` | active | Coach use |
| `coach_error` | The coach failed | `error_code` | passive | Reliability |
| `interview_started` | A mock interview started | `type`, `level`, `difficulty`, `style`, `length`, `with_job_description`, `use_profile` | active | Interview use and setup mix |
| `interview_report_generated` | An interview's report finished | `outcome` (ready, too_short, error), `error_code?` | active | Interview completion |
| `roleplay_started` | A roleplay practice started | none | active | Practice use |
| `roleplay_finished` | A roleplay's report | `too_short` | active | Practice completion |
| `message_reviewed` | A message review | `too_short` | active | Practice use |
| `prompt_lab_run` | One live run of a prompt lab | `run_number` | active | Lab use |
| `resume_created` | A résumé created | `has_target` | active | Career tool use |
| `job_application_saved` | A job application saved | `kind`, `stage`, `is_new` | active | Career tracker use |
| `backup_created` | A backup file created | none | active | Backup use |
| `backup_restored` | A backup restored | `mode` | active | Backup use |
| `paywall_viewed` | The paywall or the onboarding Pro step shown | `reason` | passive | Paywall funnel |
| `purchase_started` / `purchase_completed` / `purchase_cancelled` / `purchase_pending` / `purchase_failed` | Purchase flow outcomes | `package_type` | passive | Conversion funnel |
| `purchases_restored` | Restore on the paywall or Plan screen | `found` | passive | Restore use |
| `rating_trigger_detected` | An accomplishment counted for the rating prompt (a lesson, course, project, journey, streak milestone, interview report, résumé or portfolio) | `trigger_name`, `milestone_name`, `strong` | passive | Which wins feed the prompt |
| `rating_prompt_eligible` | The rules allow the prompt after a win (it still waits for a calm screen) | `trigger_name`, `milestone_name`, `accomplishments`, `sessions` | passive | Eligibility |
| `rating_prompt_shown` | The "Enjoying Talino?" card appeared | `trigger_name`, `milestone_name`, `prompt_number` | passive | Prompt reach |
| `rating_prompt_dismissed` | Closed (`closed`) or "Not now" (`not_now`) | `trigger_name`, `milestone_name`, `how` | passive | Dismissal rate |
| `rating_positive_response` | "Yes, I love it!" | `trigger_name`, `milestone_name` | passive | Sentiment |
| `native_review_requested` | The store's own review sheet was asked for. **Not a review**: neither store says whether one was written | `trigger_name`, `milestone_name`, `outcome` (requested, unavailable, error) | passive | Store hand-off; real reviews come from App Store Connect / Play Console |
| `rating_feedback_submitted` | "It's okay" / "Not really" answered | `trigger_name`, `milestone_name`, `sentiment`, `reason` (a fixed id, never text), `with_note` (the learner went on to the email) | passive | What could be better |
| `rating_cooldown_applied` | The answer set a cooldown | `trigger_name`, `milestone_name`, `outcome`, `days?` | passive | Prompt pacing |
| screen views (`$screen`) | A route pattern shown (`/lesson/[id]`, never ids) | `$screen_name` | not through `track()` | Navigation |
| PostHog lifecycle (Application Installed, Updated, Opened, Became Active, Backgrounded) | Automatic | PostHog's own | not through `track()` | Installs, retention |
| `$set` | Person properties, at most once per launch (above) | `$set`, `$set_once` | not through `track()` | Person attributes |

Events shared with the owner's other apps keep the same names (`paywall_viewed`, `purchase_*`, `purchases_restored`).

## Activation milestone and feature map

**Activation = the first `quiz_submitted` with `completed_lesson = true`**: the learner finished a lesson. (Onboarding completion is
the step before it; `onboarding_completed` then `quiz_submitted` with `completed_lesson` is the activation funnel.) No new event was needed.

| Tier | Features | Events |
|---|---|---|
| Core | Lessons and quizzes, projects, certificates | `quiz_submitted`, `project_reviewed`, `certificate_earned` |
| Secondary | The coach, mock interviews, roleplay and message practice, prompt labs, résumés, the job tracker, backups | `coach_question_asked`, `interview_started`, `interview_report_generated`, `roleplay_*`, `message_reviewed`, `prompt_lab_run`, `resume_created`, `job_application_saved`, `backup_*` |
| Premium | Talino Pro (the first lesson of every course is free, the rest is Pro) | `paywall_viewed`, `purchase_*`, `purchases_restored`, and the `plan` property |

Deliberately not added: generic `feature_used` or `feature_viewed` events (six apps share one quota; screen views and the specific
events above already cover it), plan-change events, custom session events.

## What is NOT sent

Names, emails, résumé or CV content, job titles, employers, pay, links, notes, interview answers, coach or practice text, goals,
or any typed text. Properties are kinds, counts, booleans, catalog ids and error codes. `*_error` events carry `error_code` only (no
messages, URLs or bodies). No session replay, no PostHog error tracking, no autocapture, no per-request or per-render events, no
location, no advertising id.

## Not verified

- Any event reaching PostHog (nothing was sent), the screen views in a release build, the `$set` event and the person profile it creates.
- That `before_send`, `defaultOptIn` and the launch `optOut()` stop the launch's lifecycle events on a phone set to an off region
  (reasoned from the SDK code and its types; not run on a device).
- The RevenueCat attribute and the dashboard integration (the owner enables it); `$posthogUserId` landing on the same person.
- The region rule on a phone set to an EU region (unit-tested only as a function).
- The release archive was checked only with `expo export:embed` and a dummy token.
- `PASSIVE_EVENTS` has no unit test against the live event map beyond the type check (names are `keyof AnalyticsEvents`).
