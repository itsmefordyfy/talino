import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import {
  hydrateRatingState,
  initialRatingState,
  recordAccomplishment,
  recordError,
  recordForeground,
  recordOutcome,
  recordPromptShown,
  type Accomplishment,
  type ISODate,
  type RatingOutcome,
  type RatingState,
} from './lib/rating-engine';

/**
 * What the rating prompt's rules need to remember, kept on the phone only and never synced or backed up (lib/rating-engine
 * decides; nothing the learner typed is ever in it). Saved under `review:v1` by the store, without telling the backup.
 */
export type ReviewState = RatingState;

export const initialReviewState: ReviewState = initialRatingState;

export const reviewSlice = createSlice({
  name: 'review',
  initialState: initialReviewState,
  reducers: {
    /** The app came to the front: counts the day and, after a long enough absence, a new session. */
    appForeground(state, action: PayloadAction<{ today: ISODate; now: number }>) {
      return recordForeground(state, action.payload.today, action.payload.now);
    },
    /** An accomplishment (a lesson finished, a course completed...). The same keyed record is counted once. */
    accomplishmentNoted(state, action: PayloadAction<Accomplishment>) {
      return recordAccomplishment(state, action.payload).state;
    },
    /** A caught error was reported: repeated ones hold the prompt back. */
    errorNoted(state, action: PayloadAction<ISODate>) {
      return recordError(state, action.payload);
    },
    /** The prompt appeared. Saved at once, so a restart before an answer still counts as asked. */
    promptShown(state, action: PayloadAction<ISODate>) {
      return recordPromptShown(state, action.payload);
    },
    /** The learner answered, or closed the prompt. */
    outcomeRecorded(state, action: PayloadAction<{ outcome: RatingOutcome; today: ISODate; version: string }>) {
      return recordOutcome(state, action.payload.outcome, action.payload.today, action.payload.version);
    },
  },
});

export const { appForeground, accomplishmentNoted, errorNoted, promptShown, outcomeRecorded } = reviewSlice.actions;

/** A saved state, checked: anything malformed starts over as on a fresh install. */
export function hydrateReviewState(stored: unknown): ReviewState {
  return hydrateRatingState(stored);
}
