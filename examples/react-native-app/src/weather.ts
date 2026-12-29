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
  return { icon: 'cloud', label: 'Memuat cuaca...', temp: null, source: 'loading' };
}

export function fallbackWeatherSummary(tempC?: number): WeatherSummary {
  return {
    icon: 'cloud',
    label: 'Cuaca tidak tersedia',
    temp: formatTemp(tempC),
    tempC,
    source: 'fallback',
  };
}

/** Petakan kode cuaca WMO Open-Meteo ke label & ikon yang ditampilkan aplikasi. */
export function weatherConditionFromCode(
  code: number,
  isDay: boolean,
): { icon: WeatherIconKind; label: string } {
  if (!Number.isFinite(code)) return { icon: 'cloud', label: 'Cuaca tidak diketahui' };
  switch (Math.trunc(code)) {
    case 0:
      return isDay
        ? { icon: 'sun', label: 'Cerah' }
        : { icon: 'moon', label: 'Malam cerah' };
    case 1:
      return isDay
        ? { icon: 'partly-cloudy-day', label: 'Cerah berawan' }
        : { icon: 'partly-cloudy-night', label: 'Malam cerah berawan' };
    case 2:
      return isDay
        ? { icon: 'partly-cloudy-day', label: 'Berawan sebagian' }
        : { icon: 'partly-cloudy-night', label: 'Malam berawan sebagian' };
    case 3:
      return { icon: 'cloud', label: 'Berawan' };
    case 45:
    case 48:
      return { icon: 'fog', label: 'Berkabut' };
    case 51:
      return { icon: 'drizzle', label: 'Gerimis ringan' };
    case 53:
      return { icon: 'drizzle', label: 'Gerimis' };
    case 55:
      return { icon: 'drizzle', label: 'Gerimis lebat' };
    case 56:
    case 57:
      return { icon: 'drizzle', label: 'Gerimis beku' };
    case 61:
      return { icon: 'rain', label: 'Hujan ringan' };
    case 63:
      return { icon: 'rain', label: 'Hujan sedang' };
    case 65:
      return { icon: 'rain', label: 'Hujan lebat' };
    case 66:
    case 67:
      return { icon: 'rain', label: 'Hujan beku' };
    case 71:
      return { icon: 'snow', label: 'Salju ringan' };
    case 73:
      return { icon: 'snow', label: 'Salju sedang' };
    case 75:
      return { icon: 'snow', label: 'Salju lebat' };
    case 77:
      return { icon: 'snow', label: 'Butiran salju' };
    case 80:
      return { icon: 'rain', label: 'Hujan lokal ringan' };
    case 81:
      return { icon: 'rain', label: 'Hujan lokal sedang' };
    case 82:
      return { icon: 'rain', label: 'Hujan lokal lebat' };
    case 85:
      return { icon: 'snow', label: 'Hujan salju ringan' };
    case 86:
      return { icon: 'snow', label: 'Hujan salju lebat' };
    case 95:
      return { icon: 'storm', label: 'Badai petir' };
    case 96:
    case 99:
      return { icon: 'storm', label: 'Badai petir dengan hujan es' };
    default:
      return { icon: 'cloud', label: 'Cuaca tidak diketahui' };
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
    throw new RangeError('Koordinat lokasi tidak valid');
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
    if (!response.ok) throw new Error(`Cuaca gagal dimuat (${response.status})`);
    const data = (await response.json()) as OpenMeteoResponse;
    const current = data.current ?? {};
    const legacy = data.current_weather ?? {};
    const tempC = numberOf(current.temperature_2m) ?? numberOf(legacy.temperature);
    const code = numberOf(current.weather_code) ?? numberOf(legacy.weathercode);
    if (tempC === undefined || code === undefined) {
      throw new Error('Respons cuaca tidak lengkap');
    }
    const dayValue = numberOf(current.is_day) ?? numberOf(legacy.is_day) ?? 1;
    return weatherSummaryFromReading(code, dayValue === 1, tempC, options.now ?? Date.now());
  } finally {
    clearTimeout(timeout);
  }
}
