import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { ar } from './ar';
import { en } from './en';

/** `dateLocale` pins Latin digits in Arabic so dates match request numbers and counts. */
export const LANGUAGES = {
  en: { name: 'English', dir: 'ltr', dateLocale: 'en-GB' },
  ar: { name: 'العربية', dir: 'rtl', dateLocale: 'ar-u-nu-latn' },
} as const;
export type Language = keyof typeof LANGUAGES;

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}

const STORAGE_KEY = 'hub.language';

// Storage can be blocked by browser settings; the switcher still works for the current page.
function storedLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored !== null && stored in LANGUAGES ? (stored as Language) : 'en';
  } catch {
    return 'en';
  }
}

function applyToDocument(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = LANGUAGES[language].dir;
  document.title = i18n.t('app.title');
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: storedLanguage(),
  fallbackLng: 'en',
  initAsync: false,
  interpolation: { escapeValue: false }, // React already escapes.
});
applyToDocument(i18n.language as Language);

i18n.on('languageChanged', (language) => {
  applyToDocument(language as Language);
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // See storedLanguage.
  }
});
