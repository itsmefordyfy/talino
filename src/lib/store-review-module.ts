import { requireOptionalNativeModule } from 'expo';
import type * as StoreReviewModule from 'expo-store-review';

/**
 * expo-store-review, when this build has its native side: the store's own review sheet (StoreKit on iPhone, Google Play In-App
 * Review on Android) and the store page's address. A development build made before the package was added doesn't have it
 * (importing it there throws), so it is only loaded when the native module is there: without it nothing asks for a review and
 * Settings → Rate Talino hides. Shared by the rating prompt (`features/review`) and Settings.
 */
export const StoreReview: typeof StoreReviewModule | null =
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  requireOptionalNativeModule('ExpoStoreReview') ? (require('expo-store-review') as typeof StoreReviewModule) : null;
