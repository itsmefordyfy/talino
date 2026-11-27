import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/ui/list-row';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { SettingsGroup } from '@/components/ui/settings-group';
import { TimeField } from '@/components/ui/time-field';
import { Toggle } from '@/components/ui/toggle';
import { Spacing } from '@/constants/theme';
import { requestNotificationPermission } from '@/features/notifications';
import { useLocalized } from '@/hooks/use-strings';
import { parseTime } from '@/lib/dates';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

import {
  careerRemindersToggled,
  dailyReminderTimeChanged,
  dailyReminderToggled,
  selectCareerReminders,
  selectDailyReminder,
  selectDailyReminderTime,
} from '../settings-slice';
import { settingsStrings } from '../strings';

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Every reminder in one place (owner's request, 2026-11-27): the daily lesson reminder with its time, and the career follow-up and
 * interview reminders. Turning one on asks for the phone's notification permission first; if it is refused the switch stays off and
 * a notice says how to allow it.
 */
export function NotificationsScreen() {
  const strings = useLocalized(settingsStrings);
  const dispatch = useAppDispatch();
  const daily = useAppSelector(selectDailyReminder);
  const time = useAppSelector(selectDailyReminderTime);
  const career = useAppSelector(selectCareerReminders);
  const [notice, setNotice] = useState<string | null>(null);

  const turnOn = async (on: boolean, apply: (value: boolean) => void) => {
    if (!on) {
      apply(false);
      return;
    }
    const granted = await requestNotificationPermission();
    apply(granted);
    setNotice(granted ? null : strings.remindersOff);
  };

  return (
    <Screen>
      {notice && <Notice tone="info" message={notice} />}

      <SettingsGroup title={strings.learning}>
        <ListRow
          title={strings.dailyReminder}
          icon="notifications"
          trailing={<Toggle value={daily} onValueChange={(on) => void turnOn(on, (value) => dispatch(dailyReminderToggled(value)))} accessibilityLabel={strings.dailyReminder} />}
        />
        {daily && (
          <View style={styles.padded}>
            <TimeField
              label={strings.reminderTime}
              value={`${pad(time.hour)}:${pad(time.minute)}`}
              placeholder="19:00"
              onChange={(value) => {
                const parsed = parseTime(value);
                if (parsed) dispatch(dailyReminderTimeChanged(parsed));
              }}
            />
          </View>
        )}
      </SettingsGroup>

      <SettingsGroup title={strings.career}>
        <ListRow
          title={strings.careerReminders}
          titleLines={2}
          icon="event"
          trailing={<Toggle value={career} onValueChange={(on) => void turnOn(on, (value) => dispatch(careerRemindersToggled(value)))} accessibilityLabel={strings.careerReminders} />}
        />
      </SettingsGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  padded: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
});
