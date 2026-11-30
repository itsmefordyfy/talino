import { useState } from 'react';
import { Linking, Share, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLocalized } from '@/hooks/use-strings';
import { copyText } from '@/lib/clipboard';

import { portfolioStrings } from '../strings';

export type PortfolioLinkProps = {
  url: string;
  /** Opening the page failed (no browser, a bad address). */
  onOpenFailed: () => void;
};

/** The address without "https://", which is what a person reads and types. */
const shown = (url: string) => url.replace(/^https?:\/\//, '');

/**
 * The published page's address: the link in a soft box with a copy button at its end, and below it View page (the main action) and Share,
 * side by side at one height. (A row of three small buttons of different widths read as cramped, owner 2026-11-30.)
 */
export function PortfolioLink({ url, onOpenFailed }: PortfolioLinkProps) {
  const strings = useLocalized(portfolioStrings);
  const theme = useTheme();
  const [copied, setCopied] = useState(false);

  return (
    <View style={styles.wrap}>
      <View style={[styles.box, { backgroundColor: theme.backgroundSelected }]}>
        <ThemedText type="bodySemiBold" themeColor="primaryText" numberOfLines={2} selectable style={styles.url}>
          {shown(url)}
        </ThemedText>
        <IconButton
          icon={copied ? 'check' : 'content_copy'}
          accessibilityLabel={copied ? strings.copied : strings.copyLink}
          onPress={() => void copyText(url).then((ok) => setCopied(ok))}
        />
      </View>
      <View style={styles.row}>
        <Button title={strings.view} icon="open_in_new" style={styles.flex} onPress={() => void Linking.openURL(url).catch(onOpenFailed)} />
        <Button title={strings.share} icon="share" variant="secondary" style={styles.flex} onPress={() => void Share.share({ message: strings.shareMessage(url), url })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    borderRadius: Radius.input,
    borderCurve: 'continuous',
  },
  url: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
