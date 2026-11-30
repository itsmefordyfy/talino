import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ListRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { SettingsGroup } from '@/components/ui/settings-group';
import { Toggle } from '@/components/ui/toggle';
import { Spacing } from '@/constants/theme';
import { useDbMutation } from '@/db/use-db-mutation';
import { backupStrings, clearLocalSnapshots, createBackupContext } from '@/features/backup';
import { sampleVerificationUrl } from '@/features/certificates';
import { useDemoData } from '@/features/demo';
import { publicUrl } from '@/lib/api';
import { demoStrings } from '@/features/demo/strings';
import { CompanionPicker } from '@/features/companion/components/companion-picker';
import { onboardingStrings } from '@/features/onboarding';
import { PlanCard, useMockStoreControls } from '@/features/store';
import { useLocalized } from '@/hooks/use-strings';
import { appVersion } from '@/lib/app-version';
import { LANGUAGE_LABELS, SHOWN_LANGUAGES } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

import { deleteAllData } from '../api/reset';
import {
  selectLanguage,
  selectAppearance,
  selectCareerReminders,
  selectDailyReminder,
  settingsReset,
  devUnlockAllToggled,
  selectDevUnlockAll,
} from '../settings-slice';
import { settingsStrings } from '../strings';

export function SettingsScreen() {
  const strings = useLocalized(settingsStrings);
  const learningProfile = useLocalized(onboardingStrings);
  const backup = useLocalized(backupStrings);
  const db = useSQLiteContext();
  const dispatch = useAppDispatch();
  const unlockAll = useAppSelector(selectDevUnlockAll);
  const daily = useAppSelector(selectDailyReminder);
  const career = useAppSelector(selectCareerReminders);
  // How many reminders are on, for the Notifications row's value.
  const remindersOn = Number(daily) + Number(career);
  const appearance = useAppSelector(selectAppearance);
  const language = useAppSelector(selectLanguage);
  const mock = useMockStoreControls();
  const demo = useDemoData();
  const demoText = useLocalized(demoStrings);
  const wipe = useDbMutation((database) => deleteAllData(database));

  // Development builds only: the public sample page a verification link opens (this build's own server, else the hosted one).
  const openSample = (id: string) => void Linking.openURL(sampleVerificationUrl(publicUrl(`/c/${id}`), id));
  const confirmDelete = () =>
    Alert.alert(strings.deleteTitle, strings.deleteBody, [
      { text: strings.cancel, style: 'cancel' },
      {
        text: strings.delete,
        style: 'destructive',
        onPress: async () => {
          await wipe.mutateAsync();
          // The snapshots on the phone are the learner's data too (and Android's own backup would carry them back).
          await clearLocalSnapshots(createBackupContext(db)).catch(() => undefined);
          await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
          dispatch(settingsReset());
          router.replace('/');
        },
      },
    ]);

  const value = (text: string) => (
    <ThemedText type="secondary" themeColor="textSecondary" numberOfLines={1}>
      {text}
    </ThemedText>
  );

  return (
    <Screen>
      {/* The plan card leads, as CarMind's: the upgrade card on Free, the plan and Manage for a subscriber. */}
      <PlanCard />

      {/* The coach stays right under the plan, as before (owner, 2026-11-27): Tali or Tala, picked in place. */}
      <SettingsGroup title={strings.coach}>
        <View style={styles.padded}>
          <CompanionPicker />
        </View>
      </SettingsGroup>

      <SettingsGroup title={strings.learning}>
        <ListRow title={learningProfile.settingsRow} subtitle={learningProfile.settingsRowDetail} icon="tune" onPress={() => router.push('/learning-profile')} />
        <ListRow title={learningProfile.seeFullPlan} icon="route" onPress={() => router.push('/my-plan')} />
        <ListRow
          title={strings.notifications}
          icon="notifications"
          trailing={value(remindersOn === 0 ? strings.notificationsOff : strings.notificationsOn(remindersOn))}
          onPress={() => router.push('/settings/notifications')}
        />
      </SettingsGroup>

      <SettingsGroup title={strings.preferences}>
        {/* Only when there is a language to choose: Tagalog is switched off for now (`TAGALOG_ENABLED`). */}
        {SHOWN_LANGUAGES.length > 1 && <ListRow title={strings.language} icon="translate" trailing={value(LANGUAGE_LABELS[language])} onPress={() => router.push('/settings/language')} />}
        <ListRow title={strings.appearance} icon="contrast" trailing={value(strings.appearances[appearance])} onPress={() => router.push('/settings/appearance')} />
      </SettingsGroup>

      <SettingsGroup title={strings.data}>
        <ListRow title={backup.settingsRow} subtitle={backup.settingsRowDetail} icon="cloud_sync" onPress={() => router.push('/settings/backup')} />
      </SettingsGroup>

      {/* One About row (value: the version): help, feedback, the legal pages, the other apps and the version live on its page, the same
          layout as Pawfetti, CarMind, Ulamin and Bubblie, so this home stays short. */}
      <SettingsGroup>
        <ListRow title={strings.aboutApp} icon="info" trailing={value(`${strings.version} ${appVersion()}`)} onPress={() => router.push('/settings/about')} />
      </SettingsGroup>

      {__DEV__ && (
        <SettingsGroup title={strings.developer}>
          {mock.usesMockStore && <ListRow title={strings.grantAllAccess} icon="workspace_premium" onPress={mock.grantAllAccess} />}
          {mock.usesMockStore && <ListRow title={strings.resetStore} icon="remove_shopping_cart" onPress={mock.reset} />}
          <ListRow title={strings.unlockAll} titleLines={2} subtitle={strings.unlockAllDetail} icon="lock_open" trailing={<Toggle value={unlockAll} onValueChange={(on) => dispatch(devUnlockAllToggled(on))} accessibilityLabel={strings.unlockAll} />} />
          <ListRow title={demoText.demoData} titleLines={2} subtitle={demoText.demoDataDetail} icon="dataset" trailing={<Toggle value={demo.on} onValueChange={demo.setOn} disabled={demo.toggling} accessibilityLabel={demoText.demoData} />} />
          <ListRow title={demoText.sampleVerification} titleLines={2} subtitle={demoText.sampleVerificationDetail} icon="verified" onPress={() => openSample('sample')} />
          <ListRow title={demoText.sampleVerificationMaster} titleLines={2} icon="emoji_events" onPress={() => openSample('sample-master')} />
          <ListRow title={demoText.sampleVerificationEngineer} titleLines={2} icon="workspace_premium" onPress={() => openSample('sample-engineer')} />
          <ListRow title={strings.deleteAll} icon="delete" iconColor="danger" iconBackground="statusDangerSoft" onPress={confirmDelete} />
          <ListRow
            title={strings.resetWelcome}
            icon="replay"
            onPress={() => {
              dispatch(settingsReset());
              router.replace('/');
            }}
          />
        </SettingsGroup>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  padded: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
});
