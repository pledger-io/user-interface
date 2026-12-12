import i18nRepository, { SupportedLocales } from "../core/repositories/i18n-repository";
import { addLocale, localeOption } from "primereact/api";
import financialHealthMessages from "./financial-health-messages";

function getLocale(): SupportedLocales {
  const locale = localStorage.getItem('language')
  if (locale) return locale.replaceAll('"', '') as SupportedLocales
  return 'en'
}

export const i10n = (key: string): string => {
  return localeOption(key, getLocale()) ||
    `_missing_localization_${ key }_${ getLocale() }_`
}

// Preload all languages into the web-application
const _ = async () => {
  for (const language of Object.keys(financialHealthMessages) as SupportedLocales[]) {
    const response = await i18nRepository.get(language)
    addLocale(language, { ...financialHealthMessages[language], ...response })
  }
}

export default _
