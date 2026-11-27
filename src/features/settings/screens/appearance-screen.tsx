import { OptionList } from '@/components/ui/option-list';
import { Screen } from '@/components/ui/screen';
import { useLocalized } from '@/hooks/use-strings';
import type { AppearancePreference } from '@/lib/appearance';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

import { appearanceChanged, selectAppearance } from '../settings-slice';
import { settingsStrings } from '../strings';

const ICONS = { system: 'contrast', light: 'light_mode', dark: 'dark_mode' } as const;
const ORDER: readonly AppearancePreference[] = ['system', 'light', 'dark'];

/** Auto, Light or Dark: applies the moment it's tapped (the Settings home shows the choice as the row's value). */
export function AppearanceScreen() {
  const strings = useLocalized(settingsStrings);
  const dispatch = useAppDispatch();
  const appearance = useAppSelector(selectAppearance);

  return (
    <Screen>
      <OptionList
        options={ORDER.map((value) => ({ value, title: strings.appearances[value], subtitle: strings.appearanceHints[value], icon: ICONS[value] }))}
        value={appearance}
        onChange={(value) => dispatch(appearanceChanged(value))}
      />
    </Screen>
  );
}
