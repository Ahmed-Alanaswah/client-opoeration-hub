import { useTranslation } from 'react-i18next';
import { LANGUAGES, type Language } from '../../i18n';
import { setTheme, THEMES, useTheme, type Theme } from '../../lib/theme';
import { Icon, type IconName } from '../ui/Icon';
import { SegmentedControl } from './SegmentedControl';

export const THEME_ICONS: Record<Theme, IconName> = { light: 'sun', dark: 'moon', system: 'monitor' };

/** Choices that belong to this browser rather than to the data: theme and language. */
export function Preferences() {
  const { t, i18n } = useTranslation();
  return (
    <div className="space-y-2">
      <SegmentedControl
        label={t('app.theme')}
        value={useTheme()}
        onChange={setTheme}
        options={THEMES.map((theme) => ({
          value: theme,
          label: t(`app.themes.${theme}`),
          content: <Icon name={THEME_ICONS[theme]} className="size-4.5" />,
        }))}
      />
      <SegmentedControl
        label={t('app.language')}
        value={i18n.language}
        onChange={(language) => void i18n.changeLanguage(language)}
        options={(Object.keys(LANGUAGES) as Language[]).map((code) => ({
          value: code,
          lang: code,
          content: LANGUAGES[code].name,
        }))}
      />
    </div>
  );
}
