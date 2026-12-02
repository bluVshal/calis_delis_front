import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import en from './en.js'
import fr from './fr.js'

export const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'fr', label: 'FR', name: 'Français' },
]

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, fr: { translation: fr } },
    fallbackLng: 'en',
    supportedLngs: LANGUAGES.map((l) => l.code),
    nonExplicitSupportedLngs: true, // fr-FR, fr-MU… → fr
    interpolation: { escapeValue: false }, // React already escapes
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'calis.lang',
      caches: ['localStorage'],
    },
    react: { transKeepBasicHtmlNodesFor: ['br', 'strong', 'em'] },
  })

// Keep <html lang> in step, for screen readers and hyphenation.
const syncLang = (lng) => { document.documentElement.lang = lng?.startsWith('fr') ? 'fr' : 'en' }
syncLang(i18n.resolvedLanguage)
i18n.on('languageChanged', syncLang)

/** The Intl locale for the current language. */
export const locale = () => (i18n.resolvedLanguage === 'fr' ? 'fr-FR' : 'en-GB')

export default i18n
