import { Image } from 'expo-image';

import { type CompanionId } from '@/features/companion/lib/companions';
import { selectCompanion } from '@/features/settings/settings-slice';
import { useAppSelector } from '@/store/hooks';

/**
 * Tali's poses (2026-11-27, the fourth look; replaces the character-sheet art of 2026-11-14): a young developer with short wavy purple
 * hair and round glasses in a violet hoodie, at a desk with an open laptop (the Talino logo on its lid), a plant and a mug. Each file is
 * a Gemini image (`gemini-3-pro-image`) edited from the approved "happy" picture (`docs/brand/tali-happy.png`) by
 * `scripts/mascot/make-poses.py`, then `scripts/mascot/cutout.py` makes the white background transparent (the edge given the art's own
 * colour, so no pale halo shows on dark screens) and crops every pose to one shared square, so changing the expression never makes
 * Tali jump. Lossless WebP, 1024 px, named after the mood.
 *
 * - `happy`: an open hand and a smile; the default, welcomes.
 * - `excited`: fists up, laughing; a right answer, a good result.
 * - `curious`: a hand on the chin and a question mark; questions, empty screens.
 * - `thinking`: looking up, hand on the chin; Tali writing an answer, weighing something.
 * - `surprised`: an open mouth and exclamation marks.
 * - `confident`: arms crossed, a calm smirk; the store, tips.
 * - `focused`: eyes on the laptop, typing; heads-down work.
 * - `coding`: typing, with floating code symbols.
 * - `learning`: reading a book; nothing started yet.
 * - `explaining`: an open hand and a speech bubble; hints, suggestions, "ask Tali".
 * - `teaching`: pointing at a small chart board.
 * - `celebrating`: both fists in the air; a passed quiz, a new badge.
 * - `encouraging`: a thumbs up; try again, keep going.
 * - `supportive`: both hands open and a small heart; invites, thanks.
 * - `determined`: a fist and a flame; work that needs another pass.
 * - `tired`: a yawn; a limit reached for today.
 * - `confused`: scratching the head; a wrong answer.
 * - `proud`: a hand on the chest, eyes closed and a gold star; a passed review.
 * - `inspired`: a light bulb; ideas, interests.
 * - `accomplished`: holding a trophy; a finished course.
 */
const POSES = {
  happy: require('@/assets/images/tali/happy.webp'),
  excited: require('@/assets/images/tali/excited.webp'),
  curious: require('@/assets/images/tali/curious.webp'),
  thinking: require('@/assets/images/tali/thinking.webp'),
  surprised: require('@/assets/images/tali/surprised.webp'),
  confident: require('@/assets/images/tali/confident.webp'),
  focused: require('@/assets/images/tali/focused.webp'),
  coding: require('@/assets/images/tali/coding.webp'),
  learning: require('@/assets/images/tali/learning.webp'),
  explaining: require('@/assets/images/tali/explaining.webp'),
  teaching: require('@/assets/images/tali/teaching.webp'),
  celebrating: require('@/assets/images/tali/celebrating.webp'),
  encouraging: require('@/assets/images/tali/encouraging.webp'),
  supportive: require('@/assets/images/tali/supportive.webp'),
  determined: require('@/assets/images/tali/determined.webp'),
  tired: require('@/assets/images/tali/tired.webp'),
  confused: require('@/assets/images/tali/confused.webp'),
  proud: require('@/assets/images/tali/proud.webp'),
  inspired: require('@/assets/images/tali/inspired.webp'),
  accomplished: require('@/assets/images/tali/accomplished.webp'),
} as const;

/**
 * Tala, the female version of the coach: the same scene and the same twenty poses in `assets/images/tala` (long wavy purple hair, round
 * glasses, one pair of headphones around her neck), made the same way from `docs/brand/tala-happy.png`. The learner picks Tali or Tala in
 * the welcome (`settings.companion`).
 */
const TALA_POSES: Record<TaliMood, number> = {
  happy: require('@/assets/images/tala/happy.webp'),
  excited: require('@/assets/images/tala/excited.webp'),
  curious: require('@/assets/images/tala/curious.webp'),
  thinking: require('@/assets/images/tala/thinking.webp'),
  surprised: require('@/assets/images/tala/surprised.webp'),
  confident: require('@/assets/images/tala/confident.webp'),
  focused: require('@/assets/images/tala/focused.webp'),
  coding: require('@/assets/images/tala/coding.webp'),
  learning: require('@/assets/images/tala/learning.webp'),
  explaining: require('@/assets/images/tala/explaining.webp'),
  teaching: require('@/assets/images/tala/teaching.webp'),
  celebrating: require('@/assets/images/tala/celebrating.webp'),
  encouraging: require('@/assets/images/tala/encouraging.webp'),
  supportive: require('@/assets/images/tala/supportive.webp'),
  determined: require('@/assets/images/tala/determined.webp'),
  tired: require('@/assets/images/tala/tired.webp'),
  confused: require('@/assets/images/tala/confused.webp'),
  proud: require('@/assets/images/tala/proud.webp'),
  inspired: require('@/assets/images/tala/inspired.webp'),
  accomplished: require('@/assets/images/tala/accomplished.webp'),
};

export type TaliMood = keyof typeof POSES;

/** Every pose Tali has, in the order the tests list them. */
export const TALI_MOODS = Object.keys(POSES) as TaliMood[];

/**
 * `tight` draws the picture in a box this much of `size` tall (the picture is square and fitted whole). The old art had empty canvas above
 * the figure that `tight` cropped away; the 2026-11-27 pictures fill their square, so nothing is cropped and the box is just shorter.
 */
const TIGHT_HEIGHT = 0.88;

export type TaliProps = {
  size?: number;
  /** A slightly shorter box (the figure is `size * 0.88` across, fitted whole, nothing cropped), for heroes and empty states where a full square leaves dead space. */
  tight?: boolean;
  mood?: TaliMood;
  /** Which coach to draw; by default the one the learner chose (`settings.companion`). The welcome passes one to show both. */
  companion?: CompanionId;
  /** Read by screen readers when the picture carries meaning; decorative by default. */
  accessibilityLabel?: string;
};

/**
 * Tali, Talino's coach (the business plan's mascot). Pick the pose that matches the moment (see `POSES`). Never animated: the owner asked for a still mascot (2026-11-13).
 * The picture is always fitted whole inside a `size` square (`contain`), whatever its shape, so no ear or chin is ever cropped.
 */
export function Tali({ size = 64, mood = 'happy', tight = false, companion, accessibilityLabel }: TaliProps) {
  const chosen = useAppSelector(selectCompanion);
  const who = companion ?? chosen;
  const source = who === 'tala' ? TALA_POSES[mood] : POSES[mood];
  if (tight) {
    return <Image source={source} style={{ width: size, height: Math.round(size * TIGHT_HEIGHT) }} contentFit="contain" contentPosition="bottom" accessible={!!accessibilityLabel} accessibilityLabel={accessibilityLabel} />;
  }
  return <Image source={source} style={{ width: size, height: size }} contentFit="contain" accessible={!!accessibilityLabel} accessibilityLabel={accessibilityLabel} />;
}
