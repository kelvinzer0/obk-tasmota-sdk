import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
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

/**
 * Cuaca terkini berdasarkan koordinat pengguna.
 * Meminta izin lokasi foreground sekali, memakai lokasi terakhir bila masih segar,
 * lalu mengambil cuaca Open-Meteo dan memperbaruinya berkala / saat app aktif kembali.
 */
export function useWeather(enabled = true): WeatherSummary {
  const [weather, setWeather] = useState<WeatherSummary>(() => loadingWeatherSummary());
  const inFlightRef = useRef(false);
  const lastSuccessAtRef = useRef(0);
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
      let permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted && requestPermission && permission.canAskAgain) {
        permission = await Location.requestForegroundPermissionsAsync();
      }
      if (!permission.granted) {
        if (requestId === requestRef.current && generation === generationRef.current) {
          setWeather((previous) =>
            previous.source === 'open-meteo' ? previous : fallbackWeatherSummary(previous.tempC),
          );
        }
        return;
      }

      let coordinates = (
        await Location.getLastKnownPositionAsync({
          maxAge: LAST_LOCATION_MAX_AGE_MS,
          requiredAccuracy: 5_000,
        }).catch(() => null)
      )?.coords;
      if (!coordinates) {
        const position = await withTimeout(
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          LOCATION_TIMEOUT_MS,
        );
        coordinates = position.coords;
      }
      if (!coordinates || requestId !== requestRef.current || generation !== generationRef.current) {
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
