import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { SettingsGroup } from '@/components/ui/settings-group';
import { feedbackStrings } from '@/features/feedback';
import { whatsNewStrings } from '@/features/whats-new/strings';
import { useLocalized } from '@/hooks/use-strings';
import { appVersion } from '@/lib/app-version';
import { tapFeedback } from '@/lib/haptics';
import { openFacebookPage, openLegalPage } from '@/lib/legal';

import { aboutStrings } from '../about-strings';
import { OtherAppsGroup } from '../components/other-apps-group';
import { openStoreReview, storeReviewUrl } from '../lib/store-review';
import { settingsStrings } from '../strings';

/**
 * About Talino: everything that isn't a setting, off the Settings home so that stays short (owner's request, 2026-11-27, laid out like
 * Ulamin's): help and feedback, the legal pages and community, the other apps, the version. The same rows and behaviour as when
 * they sat on the home.
 */
export function AboutScreen() {
  const strings = useLocalized(settingsStrings);
  const about = useLocalized(aboutStrings);
  const whatsNew = useLocalized(whatsNewStrings);
  const feedback = useLocalized(feedbackStrings);
  // Null until the store page is set in app.json, and in a build without the review module: the row hides.
  const reviewUrl = storeReviewUrl();
  const external = <Icon name="open_in_new" size={18} color="textTertiary" />;

  return (
    <Screen>
      <SettingsGroup title={strings.helpGroup}>
        <ListRow title={feedback.title} subtitle={feedback.rowHint} icon="feedback" onPress={() => router.push('/settings/feedback')} />
        {reviewUrl && (
          <ListRow
            title={about.rate}
            subtitle={about.rateHint}
            icon="star"
            trailing={external}
            showChevron={false}
            onPress={() => {
              tapFeedback();
              void openStoreReview(reviewUrl);
            }}
          />
        )}
        <ListRow title={whatsNew.title} icon="new_releases" onPress={() => router.push('/whats-new')} />
      </SettingsGroup>

      <SettingsGroup title={strings.communityGroup}>
        <ListRow title={strings.terms} icon="description" trailing={external} showChevron={false} onPress={() => void openLegalPage('terms')} />
        <ListRow title={strings.privacy} icon="privacy_tip" trailing={external} showChevron={false} onPress={() => void openLegalPage('privacy')} />
        <ListRow title={about.facebook} icon="thumb_up" trailing={external} showChevron={false} onPress={() => void openFacebookPage()} />
      </SettingsGroup>

      <OtherAppsGroup />

      <SettingsGroup footer={strings.aboutFooter}>
        <ListRow
          title={strings.version}
          icon="info"
          showChevron={false}
          trailing={
            <ThemedText type="secondary" themeColor="textSecondary" selectable>
              {appVersion()}
            </ThemedText>
          }
        />
      </SettingsGroup>
    </Screen>
  );
}
