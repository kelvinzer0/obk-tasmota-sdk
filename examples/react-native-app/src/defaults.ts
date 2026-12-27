// Nilai awal opsional dari file .env (variabel EXPO_PUBLIC_* di-inline oleh Expo saat bundle).
// File .env tidak ikut di-commit; lihat .env.example.
export const defaultBrokerUrl =
  process.env.EXPO_PUBLIC_MQTT_URL ?? process.env.EXPO_PUBLIC_MQTT_WS_URL ?? '';
export const defaultUsername = process.env.EXPO_PUBLIC_MQTT_USERNAME ?? '';
export const defaultPassword = process.env.EXPO_PUBLIC_MQTT_PASSWORD ?? '';
