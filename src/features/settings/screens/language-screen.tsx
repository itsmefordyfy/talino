import { OptionList } from '@/components/ui/option-list';
import { Screen } from '@/components/ui/screen';
import { useLocalized } from '@/hooks/use-strings';
import { isLanguage, LANGUAGE_LABELS, SHOWN_LANGUAGES } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

import { languageChanged, selectLanguage } from '../settings-slice';
import { settingsStrings } from '../strings';

/** The app, the coach and the lessons switch language together; reached from Settings only while there is more than one to choose (`TAGALOG_ENABLED`). */
export function LanguageScreen() {
  const strings = useLocalized(settingsStrings);
  const dispatch = useAppDispatch();
  const language = useAppSelector(selectLanguage);

  return (
    <Screen>
      <OptionList
        options={SHOWN_LANGUAGES.map((code) => ({ value: code, title: LANGUAGE_LABELS[code], icon: 'translate' as const }))}
        value={language}
        onChange={(value) => {
          if (isLanguage(value)) dispatch(languageChanged(value));
        }}
        footer={strings.languageFooter}
      />
    </Screen>
  );
}
