import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Tali } from '@/components/brand/tali';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { ChipSelect, type ChipOption } from '@/components/ui/chip-select';
import { ModalSafeArea, useModalPadding } from '@/components/ui/modal-safe-area';
import { Radius, Spacing } from '@/constants/theme';
import { useLocalized } from '@/hooks/use-strings';
import { useTheme } from '@/hooks/use-theme';
import { tapFeedback } from '@/lib/haptics';

import { FEEDBACK_REASON_IDS, type FeedbackReason } from '../lib/feedback-reasons';
import { ratingStrings } from '../strings';

export type RatingAnswer =
  | { kind: 'love' }
  | { kind: 'later' }
  | { kind: 'closed' }
  | { kind: 'feedback'; sentiment: 'okay' | 'not_really'; reason: FeedbackReason | 'none'; write: boolean };

export type RatingPromptProps = {
  visible: boolean;
  onAnswer: (answer: RatingAnswer) => void;
};

type PickedReason = FeedbackReason | 'none';

/**
 * Talino's own question, drawn in the app's style (never made to look like the store's review sheet): "Enjoying Talino?" and
 * three honest answers. Only "Yes, I love it!" goes on to the store's real review sheet (the host asks for it); "It's okay" and
 * "Not really" ask what could be better, optionally, and never push a public review. Closing it any way is a dismissal.
 */
export function RatingPrompt({ visible, onAnswer }: RatingPromptProps) {
  const strings = useLocalized(ratingStrings);
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [sentiment, setSentiment] = useState<'okay' | 'not_really' | null>(null);
  const [reason, setReason] = useState<PickedReason>('none');

  const reasonOptions: readonly ChipOption<PickedReason>[] = FEEDBACK_REASON_IDS.map((id) => ({ value: id, label: strings.reasons[id] }));

  const answer = (next: RatingAnswer) => {
    tapFeedback();
    onAnswer(next);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => answer({ kind: 'closed' })}>
      <Pressable accessibilityRole="button" accessibilityLabel={strings.close} onPress={() => answer({ kind: 'closed' })} style={[StyleSheet.absoluteFill, { backgroundColor: theme.overlay }]} />
      <ModalSafeArea>
        <Frame>
          <View accessibilityViewIsModal style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            {sentiment === null ? (
              <>
                <View style={styles.header}>
                  <Tali size={56} mood="happy" />
                  <ThemedText type="section" accessibilityRole="header" style={styles.title}>
                    {strings.title}
                  </ThemedText>
                </View>
                <ThemedText themeColor="textSecondary">{strings.body}</ThemedText>
                <View style={styles.actions}>
                  <Button title={strings.love} material="solid" onPress={() => answer({ kind: 'love' })} />
                  <Button title={strings.okay} variant="secondary" material="solid" onPress={() => { tapFeedback(); setSentiment('okay'); }} />
                  <Button title={strings.notReally} variant="secondary" material="solid" onPress={() => { tapFeedback(); setSentiment('not_really'); }} />
                  <Button title={strings.later} variant="ghost" onPress={() => answer({ kind: 'later' })} />
                </View>
              </>
            ) : (
              <>
                <ThemedText type="section" accessibilityRole="header">
                  {sentiment === 'okay' ? strings.feedbackTitleOkay : strings.feedbackTitleNot}
                </ThemedText>
                <ChipSelect options={reasonOptions} value={reason} onChange={setReason} wrap />
                <ThemedText type="secondary" themeColor="textSecondary">
                  {strings.feedbackHint}
                </ThemedText>
                <View style={styles.actions}>
                  <Button title={strings.write} icon="mail" material="solid" onPress={() => answer({ kind: 'feedback', sentiment, reason, write: true })} />
                  <Button title={strings.skip} variant="ghost" onPress={() => answer({ kind: 'feedback', sentiment, reason, write: false })} />
                </View>
              </>
            )}
          </View>
        </Frame>
      </ModalSafeArea>
    </Modal>
  );
}

/** Centered in the window's safe area, never wider than a dialog, never taller than the window. */
function Frame({ children }: { children: React.ReactNode }) {
  const padding = useModalPadding();
  return (
    <View pointerEvents="box-none" style={[styles.frame, padding]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 8px 28px rgba(0, 0, 0, 0.16)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  title: {
    flex: 1,
  },
  actions: {
    gap: Spacing.two,
  },
});
