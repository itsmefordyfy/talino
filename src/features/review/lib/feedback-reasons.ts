/** The fixed reasons a learner can pick after "It's okay" or "Not really": ids only, so what is learned never needs anything they typed. */
export const FEEDBACK_REASON_IDS = ['bugs', 'content', 'confusing', 'slow', 'other'] as const;

export type FeedbackReason = (typeof FEEDBACK_REASON_IDS)[number];

/** A reason id from anywhere (a saved value, a stray string), or `other` for anything not in the list. */
export function feedbackReasonOf(value: string): FeedbackReason {
  return (FEEDBACK_REASON_IDS as readonly string[]).includes(value) ? (value as FeedbackReason) : 'other';
}
