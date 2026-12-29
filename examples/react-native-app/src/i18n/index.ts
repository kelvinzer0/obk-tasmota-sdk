import { I18n } from 'i18n-js';
import { getLocales } from 'expo-localization';
import en from './locales/en.json';
import id from './locales/id.json';

export const SUPPORTED_LOCALES = { en, id } as const;
export type SupportedLocale = keyof typeof SUPPORTED_LOCALES;

/** Resolve the device language to a locale bundled with the app. */
export function resolveLocale(languageCode?: string | null): SupportedLocale {
  const code = languageCode?.toLowerCase() ?? '';
  if (code === 'id' || code === 'in') return 'id';
  return 'en';
}

const i18n = new I18n(SUPPORTED_LOCALES);
i18n.defaultLocale = 'en';
i18n.enableFallback = true;

const deviceLocale = getLocales()[0];
const deviceLanguage = deviceLocale?.languageCode?.toLowerCase() ?? '';
export const locale: SupportedLocale = resolveLocale(deviceLanguage);
export const localeTag =
  locale === 'id'
    ? deviceLocale?.languageTag ?? 'id-ID'
    : deviceLanguage === 'en'
      ? deviceLocale?.languageTag ?? 'en-US'
      : 'en-US';
i18n.locale = locale;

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
