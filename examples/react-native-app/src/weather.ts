import { t } from './i18n';

export type WeatherIconKind =
  | 'sun'
  | 'moon'
  | 'cloud'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'rain'
  | 'drizzle'
  | 'snow'
  | 'storm'
  | 'fog';

export interface WeatherSummary {
  icon: WeatherIconKind;
  label: string;
  labelKey: string;
  temp: string | null;
  tempC?: number;
  source: 'open-meteo' | 'fallback' | 'loading';
  updatedAt?: number;
}

export interface WeatherCoordinates {
  latitude: number;
  longitude: number;
}

interface OpenMeteoCurrent {
  temperature_2m?: unknown;
  weather_code?: unknown;
  is_day?: unknown;
}

interface OpenMeteoResponse {
  current?: OpenMeteoCurrent;
  // Fallback untuk format lama `current_weather=true`.
  current_weather?: {
    temperature?: unknown;
    weathercode?: unknown;
    is_day?: unknown;
  };
}

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const DEFAULT_TIMEOUT_MS = 8_000;

const formatTemp = (tempC?: number) =>
  tempC !== undefined && Number.isFinite(tempC) ? `${Math.round(tempC)}°C` : null;

export function loadingWeatherSummary(): WeatherSummary {
  return {
    icon: 'cloud',
    label: t('weather_loading'),
    labelKey: 'weather_loading',
    temp: null,
    source: 'loading',
  };
}

export function fallbackWeatherSummary(tempC?: number): WeatherSummary {
  return {
    icon: 'cloud',
    label: t('weather_unavailable'),
    labelKey: 'weather_unavailable',
    temp: formatTemp(tempC),
    tempC,
    source: 'fallback',
  };
}

const condition = (
  icon: WeatherIconKind,
  labelKey: string,
): { icon: WeatherIconKind; label: string; labelKey: string } => ({
  icon,
  labelKey,
  label: t(labelKey),
});

/** Petakan kode cuaca WMO Open-Meteo ke label & ikon yang ditampilkan aplikasi. */
export function weatherConditionFromCode(
  code: number,
  isDay: boolean,
): { icon: WeatherIconKind; label: string; labelKey: string } {
  if (!Number.isFinite(code)) return condition('cloud', 'weather_unknown');
  switch (Math.trunc(code)) {
    case 0:
      return isDay
        ? condition('sun', 'weather_clear')
        : condition('moon', 'weather_clear_night');
    case 1:
      return isDay
        ? condition('partly-cloudy-day', 'weather_mostly_clear')
        : condition('partly-cloudy-night', 'weather_mostly_clear_night');
    case 2:
      return isDay
        ? condition('partly-cloudy-day', 'weather_partly_cloudy')
        : condition('partly-cloudy-night', 'weather_partly_cloudy_night');
    case 3:
      return condition('cloud', 'weather_cloudy');
    case 45:
    case 48:
      return condition('fog', 'weather_fog');
    case 51:
      return condition('drizzle', 'weather_light_drizzle');
    case 53:
      return condition('drizzle', 'weather_drizzle');
    case 55:
      return condition('drizzle', 'weather_dense_drizzle');
    case 56:
    case 57:
      return condition('drizzle', 'weather_freezing_drizzle');
    case 61:
      return condition('rain', 'weather_slight_rain');
    case 63:
      return condition('rain', 'weather_moderate_rain');
    case 65:
      return condition('rain', 'weather_heavy_rain');
    case 66:
    case 67:
      return condition('rain', 'weather_freezing_rain');
    case 71:
      return condition('snow', 'weather_slight_snow');
    case 73:
      return condition('snow', 'weather_moderate_snow');
    case 75:
      return condition('snow', 'weather_heavy_snow');
    case 77:
      return condition('snow', 'weather_snow_grains');
    case 80:
      return condition('rain', 'weather_light_showers');
    case 81:
      return condition('rain', 'weather_moderate_showers');
    case 82:
      return condition('rain', 'weather_violent_showers');
    case 85:
      return condition('snow', 'weather_slight_snow_showers');
    case 86:
      return condition('snow', 'weather_heavy_snow_showers');
    case 95:
      return condition('storm', 'weather_thunderstorm');
    case 96:
    case 99:
      return condition('storm', 'weather_thunderstorm_hail');
    default:
      return condition('cloud', 'weather_unknown');
  }
}

export function weatherSummaryFromReading(
  code: number,
  isDay: boolean,
  tempC: number,
  updatedAt = Date.now(),
): WeatherSummary {
  const condition = weatherConditionFromCode(code, isDay);
  return {
    ...condition,
    temp: formatTemp(tempC),
    tempC,
    source: 'open-meteo',
    updatedAt,
  };
}

export function weatherUrlForCoordinates(latitude: number, longitude: number): string {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new RangeError(t('weather_invalid_coordinates'));
  }
  const lat = Number(latitude.toFixed(4));
  const lon = Number(longitude.toFixed(4));
  return `${OPEN_METEO_URL}?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&timezone=auto`;
}

const numberOf = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

/** Ambil cuaca terkini berdasarkan koordinat pengguna (Open-Meteo, tanpa API key). */
export async function fetchWeatherByCoordinates(
  coordinates: WeatherCoordinates,
  options: { fetcher?: typeof fetch; timeoutMs?: number; now?: number } = {},
): Promise<WeatherSummary> {
  const url = weatherUrlForCoordinates(coordinates.latitude, coordinates.longitude);
  const fetcher = options.fetcher ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetcher(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(t('weather_fetch_failed', { status: response.status }));
    const data = (await response.json()) as OpenMeteoResponse;
    const current = data.current ?? {};
    const legacy = data.current_weather ?? {};
    const tempC = numberOf(current.temperature_2m) ?? numberOf(legacy.temperature);
    const code = numberOf(current.weather_code) ?? numberOf(legacy.weathercode);
    if (tempC === undefined || code === undefined) {
      throw new Error(t('weather_incomplete_response'));
    }
    const dayValue = numberOf(current.is_day) ?? numberOf(legacy.is_day) ?? 1;
    return weatherSummaryFromReading(code, dayValue === 1, tempC, options.now ?? Date.now());
  } finally {
    clearTimeout(timeout);
  }
}
