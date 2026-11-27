import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { StyleSheet } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { SettingsGroup } from '@/components/ui/settings-group';
import { Radius } from '@/constants/theme';
import { useLocalized } from '@/hooks/use-strings';
import { tapFeedback } from '@/lib/haptics';
import { reportError } from '@/lib/monitoring';

import { otherAppsStrings } from '../other-apps-strings';

/** The company's other apps, with their official icons (144 px WebP copies of their icon.png) and their sites (fordytech-marketing). */
const OTHER_APPS = [
  { key: 'pawfetti', name: 'Pawfetti', icon: require('@/assets/images/other-apps/pawfetti.webp'), url: 'https://pawfetti.fordytechsolutions.com' },
  { key: 'carmind', name: 'CarMind', icon: require('@/assets/images/other-apps/carmind.webp'), url: 'https://carmind.fordytechsolutions.com' },
  { key: 'ulamin', name: 'Ulamin', icon: require('@/assets/images/other-apps/ulamin.webp'), url: 'https://ulamin.fordytechsolutions.com' },
  { key: 'bubblie', name: 'Bubblie', icon: require('@/assets/images/other-apps/bubblie.webp'), url: 'https://bubblie.fordytechsolutions.com' },
  { key: 'everus', name: 'EverUs', icon: require('@/assets/images/other-apps/everus.webp'), url: 'https://everus.fordytechsolutions.com' },
] as const;

async function openOtherApp(url: string): Promise<void> {
  tapFeedback();
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch (error) {
    reportError(error, 'app', { step: 'other_app' });
  }
}

/** Each row opens that app's page on the marketing website in the in-app browser; the same for Free and Pro, never tied to the plan. */
export function OtherAppsGroup() {
  const strings = useLocalized(otherAppsStrings);
  return (
    <SettingsGroup title={strings.title}>
      {OTHER_APPS.map((app) => (
        <ListRow
          key={app.key}
          title={app.name}
          subtitle={strings.descriptions[app.key]}
          leading={<Image source={app.icon} style={styles.appIcon} accessibilityIgnoresInvertColors contentFit="cover" />}
          trailing={<Icon name="open_in_new" size={18} color="textTertiary" />}
          showChevron={false}
          accessibilityLabel={`${app.name}, ${strings.descriptions[app.key]}. ${strings.openWebsite}`}
          onPress={() => void openOtherApp(app.url)}
        />
      ))}
    </SettingsGroup>
  );
}

const styles = StyleSheet.create({
  // An app icon's own rounded square, at a list row's icon size.
  appIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.medium - 2,
    borderCurve: 'continuous',
  },
});
