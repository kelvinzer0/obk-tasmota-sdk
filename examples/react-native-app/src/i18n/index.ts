import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18n } from 'i18n-js';
import { getLocales } from 'expo-localization';
import af from './locales/af.json';
import ar from './locales/ar.json';
import ca from './locales/ca.json';
import cs from './locales/cs.json';
import da from './locales/da.json';
import de from './locales/de.json';
import el from './locales/el.json';
import en from './locales/en.json';
import esES from './locales/es-ES.json';
import fi from './locales/fi.json';
import fr from './locales/fr.json';
import he from './locales/he.json';
import hu from './locales/hu.json';
import id from './locales/id.json';
import it from './locales/it.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import nl from './locales/nl.json';
import no from './locales/no.json';
import pl from './locales/pl.json';
import ptBR from './locales/pt-BR.json';
import ptPT from './locales/pt-PT.json';
import ro from './locales/ro.json';
import ru from './locales/ru.json';
import sr from './locales/sr.json';
import svSE from './locales/sv-SE.json';
import tr from './locales/tr.json';
import uk from './locales/uk.json';
import vi from './locales/vi.json';
import zhCN from './locales/zh-CN.json';
import zhTW from './locales/zh-TW.json';

export const SUPPORTED_LOCALES = {
  af,
  ar,
  ca,
  cs,
  da,
  de,
  el,
  en,
  'es-ES': esES,
  fi,
  fr,
  he,
  hu,
  id,
  it,
  ja,
  ko,
  nl,
  no,
  pl,
  'pt-BR': ptBR,
  'pt-PT': ptPT,
  ro,
  ru,
  sr,
  'sv-SE': svSE,
  tr,
  uk,
  vi,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
} as const;

export type SupportedLocale = keyof typeof SUPPORTED_LOCALES;

export interface LocaleOption {
  code: SupportedLocale;
  /** Native language name shown in the language picker. */
  label: string;
  /** BCP-47 locale tag passed to Intl formatters. */
  tag: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { code: 'af', label: 'Afrikaans', tag: 'af-ZA' },
  { code: 'ar', label: 'العربية', tag: 'ar-SA' },
  { code: 'ca', label: 'Català', tag: 'ca-ES' },
  { code: 'cs', label: 'Čeština', tag: 'cs-CZ' },
  { code: 'da', label: 'Dansk', tag: 'da-DK' },
  { code: 'de', label: 'Deutsch', tag: 'de-DE' },
  { code: 'el', label: 'Ελληνικά', tag: 'el-GR' },
  { code: 'en', label: 'English', tag: 'en-US' },
  { code: 'es-ES', label: 'Español (España)', tag: 'es-ES' },
  { code: 'fi', label: 'Suomi', tag: 'fi-FI' },
  { code: 'fr', label: 'Français', tag: 'fr-FR' },
  { code: 'he', label: 'עברית', tag: 'he-IL' },
  { code: 'hu', label: 'Magyar', tag: 'hu-HU' },
  { code: 'id', label: 'Bahasa Indonesia', tag: 'id-ID' },
  { code: 'it', label: 'Italiano', tag: 'it-IT' },
  { code: 'ja', label: '日本語', tag: 'ja-JP' },
  { code: 'ko', label: '한국어', tag: 'ko-KR' },
  { code: 'nl', label: 'Nederlands', tag: 'nl-NL' },
  { code: 'no', label: 'Norsk', tag: 'nb-NO' },
  { code: 'pl', label: 'Polski', tag: 'pl-PL' },
  { code: 'pt-BR', label: 'Português (Brasil)', tag: 'pt-BR' },
  { code: 'pt-PT', label: 'Português (Portugal)', tag: 'pt-PT' },
  { code: 'ro', label: 'Română', tag: 'ro-RO' },
  { code: 'ru', label: 'Русский', tag: 'ru-RU' },
  { code: 'sr', label: 'Српски', tag: 'sr-RS' },
  { code: 'sv-SE', label: 'Svenska', tag: 'sv-SE' },
  { code: 'tr', label: 'Türkçe', tag: 'tr-TR' },
  { code: 'uk', label: 'Українська', tag: 'uk-UA' },
  { code: 'vi', label: 'Tiếng Việt', tag: 'vi-VN' },
  { code: 'zh-CN', label: '简体中文', tag: 'zh-CN' },
  { code: 'zh-TW', label: '繁體中文', tag: 'zh-TW' },
];

const LOCALE_TAGS: Record<SupportedLocale, string> = LOCALE_OPTIONS.reduce(
  (acc, option) => {
    acc[option.code] = option.tag;
    return acc;
  },
  {} as Record<SupportedLocale, string>,
);

const LOCALE_STORAGE_KEY = '@obk-tasmota/locale/v1';
const normalizedLocaleCodes = LOCALE_OPTIONS.map((option) => ({
  code: option.code,
  normalized: option.code.toLowerCase(),
  primary: option.code.toLowerCase().split('-')[0],
}));

const isSupportedLocale = (value: unknown): value is SupportedLocale =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(SUPPORTED_LOCALES, value);

/** Resolve a device language or locale tag to one of the 31 bundled languages. */
export function resolveLocale(
  languageCode?: string | null,
  languageTag?: string | null,
): SupportedLocale {
  const rawTag = (languageTag ?? languageCode ?? '').trim().replace(/_/g, '-').toLowerCase();
  const rawLang = (languageCode ?? rawTag.split('-')[0] ?? '').trim().toLowerCase();
  if (!rawLang) return 'en';

  if (rawLang === 'in' || rawLang === 'id') return 'id';
  if (rawLang === 'iw' || rawLang === 'he') return 'he';
  if (rawLang === 'nb' || rawLang === 'nn' || rawLang === 'no') return 'no';
  if (rawLang === 'zh') {
    return /hant|tw|hk|mo/.test(rawTag) ? 'zh-TW' : 'zh-CN';
  }
  if (rawLang === 'pt') {
    if (/br/.test(rawTag)) return 'pt-BR';
    return 'pt-PT';
  }
  if (rawLang === 'es') return 'es-ES';
  if (rawLang === 'sv') return 'sv-SE';

  const exact = normalizedLocaleCodes.find((entry) => entry.normalized === rawTag);
  if (exact) return exact.code;
  const primary = normalizedLocaleCodes.find((entry) => entry.primary === rawLang);
  return primary?.code ?? 'en';
}

const i18n = new I18n(SUPPORTED_LOCALES);
i18n.defaultLocale = 'en';
i18n.enableFallback = true;

const initialDeviceLocale = getLocales()[0];
let currentLocale: SupportedLocale = resolveLocale(
  initialDeviceLocale?.languageCode,
  initialDeviceLocale?.languageTag,
);
i18n.locale = currentLocale;

const localeListeners = new Set<() => void>();

export function getLocale(): SupportedLocale {
  return currentLocale;
}

export function getLocaleTag(locale: SupportedLocale = currentLocale): string {
  return LOCALE_TAGS[locale] ?? 'en-US';
}

export function localeLabel(locale: SupportedLocale = currentLocale): string {
  return LOCALE_OPTIONS.find((option) => option.code === locale)?.label ?? locale;
}

export function setLocale(next: SupportedLocale): void {
  if (!isSupportedLocale(next) || next === currentLocale) return;
  currentLocale = next;
  i18n.locale = next;
  for (const listener of localeListeners) listener();
}

export function subscribeLocale(listener: () => void): () => void {
  localeListeners.add(listener);
  return () => {
    localeListeners.delete(listener);
  };
}

/** Subscribe a component to language changes. */
export function useLocale(): SupportedLocale {
  return useSyncExternalStore(subscribeLocale, getLocale, getLocale);
}

/** Apply and persist the user's selected app language. */
export function changeLocale(next: SupportedLocale): void {
  setLocale(next);
  void AsyncStorage.setItem(LOCALE_STORAGE_KEY, next).catch(() => undefined);
}

/** Load the persisted language preference, if the user has chosen one. */
export async function loadSavedLocale(): Promise<SupportedLocale | null> {
  try {
    const saved = await AsyncStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(saved)) {
      setLocale(saved);
      return saved;
    }
  } catch {
    // Ignore storage read errors and keep the device language.
  }
  return null;
}

/** Translate a key from the bundled locale files. */
export function t(key: string, options: Record<string, unknown> = {}): string {
  return i18n.t(key, options);
}

/** Translate the stable room keys used in stored config without changing stored values. */
export function roomLabel(room: string): string {
  switch (room) {
    case 'Ruang Tamu':
      return t('room_living_room');
    case 'Kamar Tidur':
      return t('room_bedroom');
    case 'Dapur':
      return t('room_kitchen');
    case 'Kamar Mandi':
      return t('room_bathroom');
    case 'Garasi':
      return t('room_garage');
    case 'Lainnya':
      return t('room_other');
    default:
      return room;
  }
}

/** Translate weekday labels while keeping the stored 7-digit schedule format stable. */
export function weekdayLabel(index: number): string {
  const keys = [
    'weekday_short_sun',
    'weekday_short_mon',
    'weekday_short_tue',
    'weekday_short_wed',
    'weekday_short_thu',
    'weekday_short_fri',
    'weekday_short_sat',
  ];
  return t(keys[index] ?? keys[0]);
}

/** Translate device icon labels while keeping icon keys stable. */
export function iconLabel(key: string): string {
  switch (key) {
    case 'switch':
      return t('icon_switch');
    case 'plug':
      return t('icon_plug');
    case 'light':
      return t('icon_light');
    case 'freezer':
      return t('icon_freezer');
    case 'ac':
      return t('icon_ac');
    case 'tv':
      return t('icon_tv');
    case 'sensor':
      return t('icon_sensor');
    default:
      return t('icon_other');
  }
}
