import { defineStrings } from '@/lib/i18n';

/** Everything the rating prompt says. English only (owner's standing rule: no Filipino text), so `fil` copies it. */
const en = {
  title: 'Enjoying Talino?',
  body: 'Great job on your learning journey! Enjoying Talino? We’d appreciate your feedback to help us improve the learning experience.',
  love: 'Yes, I love it!',
  okay: 'It’s okay',
  notReally: 'Not really',
  later: 'Not now',
  feedbackTitleOkay: 'Thanks for telling us. What could be better?',
  feedbackTitleNot: 'Sorry to hear that. What could be better?',
  feedbackHint: 'Optional. This stays between us: it is never posted as a review.',
  write: 'Write to us',
  skip: 'No thanks',
  close: 'Close',
  reasons: {
    bugs: 'Something doesn’t work',
    content: 'I want different courses or lessons',
    confusing: 'It’s hard to figure out',
    slow: 'It’s slow',
    other: 'Something else',
  },
  /** The start of the email "Write to us" opens: the learner writes and sends the rest from their mail app. */
  emailMessage: 'Tell us what could be better:\n\n',
};

export const ratingStrings = defineStrings({ en, fil: en });
