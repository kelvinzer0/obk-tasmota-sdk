import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import GetLocation from 'react-native-get-location';
import { t } from './i18n';
import {
  fallbackWeatherSummary,
  fetchWeatherByCoordinates,
  loadingWeatherSummary,
  type WeatherSummary,
} from './weather';

const WEATHER_REFRESH_MS = 15 * 60 * 1000;
const LOCATION_TIMEOUT_MS = 8_000;
const LAST_LOCATION_MAX_AGE_MS = 10 * 60 * 1000;

interface CachedCoordinates {
  latitude: number;
  longitude: number;
  at: number;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(t('weather_location_timeout'))), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function ensureLocationPermission(requestPermission: boolean): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const permission = PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION;
    if (await PermissionsAndroid.check(permission)) return true;
    if (!requestPermission) return false;
    const result = await PermissionsAndroid.request(permission);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

/**
 * Cuaca terkini berdasarkan koordinat pengguna.
 * Memakai LocationManager native (tanpa Google Play Services), meminta izin lokasi
 * foreground saat dibutuhkan, lalu mengambil cuaca Open-Meteo dan memperbaruinya
 * berkala / saat app aktif kembali.
 */
export function useWeather(enabled = true): WeatherSummary {
  const [weather, setWeather] = useState<WeatherSummary>(() => loadingWeatherSummary());
  const inFlightRef = useRef(false);
  const lastSuccessAtRef = useRef(0);
  const lastCoordinatesRef = useRef<CachedCoordinates | null>(null);
  const generationRef = useRef(0);
  const requestRef = useRef(0);

  const refresh = useCallback(async (requestPermission: boolean) => {
    if (inFlightRef.current) return;
    if (!requestPermission && lastSuccessAtRef.current > 0) {
      if (Date.now() - lastSuccessAtRef.current < WEATHER_REFRESH_MS) return;
    }
    inFlightRef.current = true;
    const requestId = ++requestRef.current;
    const generation = generationRef.current;
    try {
      if (!(await ensureLocationPermission(requestPermission))) {
        if (requestId === requestRef.current && generation === generationRef.current) {
          setWeather((previous) =>
            previous.source === 'open-meteo' ? previous : fallbackWeatherSummary(previous.tempC),
          );
        }
        return;
      }

      let coordinates = lastCoordinatesRef.current;
      if (!coordinates || Date.now() - coordinates.at > LAST_LOCATION_MAX_AGE_MS) {
        const position = await withTimeout(
          GetLocation.getCurrentPosition({
            enableHighAccuracy: false,
            timeout: LOCATION_TIMEOUT_MS,
          }),
          LOCATION_TIMEOUT_MS + 1_000,
        );
        coordinates = {
          latitude: position.latitude,
          longitude: position.longitude,
          at: Date.now(),
        };
        lastCoordinatesRef.current = coordinates;
      }
      if (requestId !== requestRef.current || generation !== generationRef.current) {
        return;
      }

      const summary = await fetchWeatherByCoordinates({
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      });
      if (requestId !== requestRef.current || generation !== generationRef.current) return;
      lastSuccessAtRef.current = Date.now();
      setWeather(summary);
    } catch {
      if (requestId === requestRef.current && generation === generationRef.current) {
        setWeather((previous) =>
          previous.source === 'open-meteo' ? previous : fallbackWeatherSummary(previous.tempC),
        );
      }
    } finally {
      if (requestId === requestRef.current) inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void refresh(true);
    const timer = setInterval(() => void refresh(false), WEATHER_REFRESH_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh(false);
    });
    return () => {
      generationRef.current += 1;
      requestRef.current += 1;
      inFlightRef.current = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [enabled, refresh]);

  return weather;
}
