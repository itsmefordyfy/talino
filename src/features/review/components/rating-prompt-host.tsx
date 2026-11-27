import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useSendFeedback } from '@/features/feedback';
import { selectOnboarded } from '@/features/settings/settings-slice';
import { useLocalized } from '@/hooks/use-strings';
import { useOverlayShowing } from '@/lib/overlay-signal';
import { useProCelebration } from '@/lib/pro-celebration';
import { useAppSelector } from '@/store/hooks';

import { isCalm } from '../lib/calm-screens';
import { feedbackReasonOf } from '../lib/feedback-reasons';
import {
  beginRatingPrompt,
  clearPendingRating,
  finishRatingPrompt,
  RATING_CONFIG,
  reportRatingFeedback,
  requestStoreReview,
  storeReviewAvailable,
  usePendingRating,
  type PendingRating,
} from '../lib/rating-flow';
import { ratingStrings } from '../strings';
import { RatingPrompt, type RatingAnswer } from './rating-prompt';

/** Long enough for the closing question to be gone before the store's sheet or the mail composer takes the screen. */
const HANDOFF_MS = 600;

function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => setActive(next === 'active'));
    return () => subscription.remove();
  }, []);
  return active;
}

/**
 * Shows Talino's "Enjoying Talino?" question once an accomplishment has queued it (lib/rating-flow) and the screen is calm: Home,
 * Courses or Me in front (`lib/calm-screens`), the welcome done, the app active, no sheet, picker, new-badge card or Pro celebration,
 * and still nothing for `settleDelayMs`. The rules are checked again just before it shows. Mounted once with the other hosts.
 */
export function RatingPromptHost() {
  const strings = useLocalized(ratingStrings);
  const pending = usePendingRating();
  const pathname = usePathname();
  const onboarded = useAppSelector(selectOnboarded);
  const overlayShowing = useOverlayShowing();
  const celebrating = useProCelebration() > 0;
  const appActive = useAppActive();
  const { send } = useSendFeedback();
  const [prompt, setPrompt] = useState<PendingRating | null>(null);
  const calm = isCalm({ pathname, onboarded, appActive, overlayShowing, celebrating });

  useEffect(() => {
    if (!pending || prompt || !calm) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      // No question about the store when the store can't be asked (an older build, no Play services).
      if (!(await storeReviewAvailable())) {
        if (!cancelled) clearPendingRating();
        return;
      }
      if (cancelled) return;
      const begun = beginRatingPrompt();
      if (begun) setPrompt(begun);
    }, RATING_CONFIG.settleDelayMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pending, prompt, calm]);

  const answer = (given: RatingAnswer) => {
    const shown = prompt;
    if (!shown) return;
    setPrompt(null);
    switch (given.kind) {
      case 'love':
        // Recorded first: the store may or may not show its sheet, and a restart must not ask again.
        finishRatingPrompt(shown, 'positive');
        setTimeout(() => void requestStoreReview(shown), HANDOFF_MS);
        return;
      case 'later':
        finishRatingPrompt(shown, 'later');
        return;
      case 'closed':
        finishRatingPrompt(shown, 'dismissed');
        return;
      case 'feedback': {
        finishRatingPrompt(shown, given.sentiment === 'okay' ? 'neutral' : 'negative');
        const reason = given.reason === 'none' ? 'none' : feedbackReasonOf(given.reason);
        if (!given.write) {
          reportRatingFeedback(shown, given.sentiment, reason, false);
          return;
        }
        // The note is an email the learner writes and sends from the phone's mail composer (what the Feedback screen does), so
        // nothing they type is stored or sent by the app itself. Opened once the question has closed.
        setTimeout(() => {
          void send({ kind: 'improvement', message: strings.emailMessage, photos: [] }).then((result) => reportRatingFeedback(shown, given.sentiment, reason, result === 'sent'));
        }, HANDOFF_MS);
        return;
      }
    }
  };

  return <RatingPrompt visible={prompt !== null} onAnswer={answer} />;
}
