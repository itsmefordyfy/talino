import { Linking, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { Spacing } from '@/constants/theme';
import { useLocalized } from '@/hooks/use-strings';
import { copyText } from '@/lib/clipboard';

import type { VerificationProblem } from '../lib/verification';
import { verificationStrings } from '../verification-strings';

export type VerificationCardProps = {
  /** The public address, once the server has recorded the certificate. */
  url: string | null;
  /** The certificate is being sent to the server. */
  pending: boolean;
  problem: VerificationProblem | null;
  /** The address is the sample page (development builds, demo data): a note says so. */
  sample?: boolean;
  onRetry: () => void;
};

/** The verification link under a certificate: being made, ready to copy or open, or why it couldn't be made (the certificate itself always works). */
export function VerificationCard({ url, pending, problem, sample = false, onRetry }: VerificationCardProps) {
  const strings = useLocalized(verificationStrings);
  const [copied, setCopied] = useState(false);
  // Nothing to show (no link, not being made, no problem): no empty card with only a title.
  if (!url && !pending && !problem) return null;

  return (
    <Card style={styles.card}>
      <ThemedText type="cardTitle">{strings.title}</ThemedText>
      {url ? (
        <>
          <ThemedText type="secondary" themeColor="textSecondary">
            {sample ? strings.sample : strings.detail}
          </ThemedText>
          <ThemedText type="bodySemiBold" selectable numberOfLines={2}>
            {url}
          </ThemedText>
          <View style={styles.row}>
            <Button
              title={copied ? strings.copied : strings.copy}
              icon={copied ? 'check' : 'content_copy'}
              variant="secondary"
              onPress={() => void copyText(url).then((ok) => setCopied(ok))}
            />
            <Button title={strings.open} icon="open_in_new" variant="secondary" onPress={() => void Linking.openURL(url)} />
          </View>
        </>
      ) : pending ? (
        <ThemedText type="secondary" themeColor="textSecondary">
          {strings.pending}
        </ThemedText>
      ) : problem ? (
        <>
          <Notice tone="warning" message={strings[problem]} />
          <Button title={strings.retry} icon="refresh" variant="secondary" onPress={onRetry} />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  row: {
    gap: Spacing.two,
  },
});
