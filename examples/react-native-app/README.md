# Contoh React Native (Expo) — obk-tasmota-mqtt

Aplikasi contoh React Native (Expo managed, TypeScript) untuk mengontrol perangkat **Tasmota** dan
**OpenBeken** lewat MQTT over WebSocket memakai SDK `obk-tasmota-mqtt` di repo ini.

## Fitur demo

- Form koneksi broker WebSocket (`ws://` / `wss://`, username/password opsional)
- Deteksi perangkat (`discover()`) lewat `tasmota/discovery/+/config` dan `+/connected`, atau tambah
  topic manual
- Toggle relay/power per channel, kontrol dimmer (preset 0–100%), channel OpenBeken (`setChannel`)
- Konsol perintah manual lewat `d.run()` (validasi katalog + parameter Tasmota)
- Preview state perangkat secara real-time (`online`, `power`, `channels`, `values`, `sensors`)

## Prasyarat

- Node.js 18+ dan npm
- [Expo Go](https://expo.dev/go) di HP **atau** emulator Android/iOS
- Broker MQTT dengan listener **WebSocket** aktif (React Native tidak bisa TCP MQTT langsung)

Contoh konfigurasi Mosquitto (`mosquitto.conf`):

```conf
listener 1883
listener 9001
protocol websockets
allow_anonymous false
password_file /etc/mosquitto/passwd
```

Restart Mosquitto lalu pastikan port 9001 bisa diakses dari perangkat/emulator. Untuk emulator
Android yang broker-nya di komputer yang sama, gunakan `ws://10.0.2.2:9001`; untuk HP fisik pakai
IP LAN komputer, mis. `ws://192.168.1.10:9001`.

## Menjalankan

Dari root repo, build SDK terlebih dahulu (SDK di-link lewat `file:../..`):

```bash
npm install
npm run build
```

Lalu jalankan aplikasi:

```bash
cd examples/react-native-app
npm install
npm start
```

Scan QR code dengan Expo Go, atau tekan `a` (Android) / `i` (iOS). Untuk cek tipe saja:

```bash
npm run typecheck
```

> Entry `package.json` di app memakai dependency `"obk-tasmota-mqtt": "file:../.."` sehingga perubahan
> di `src/` SDK cukup di-build ulang (`npm run build` di root) lalu reload Metro.

## Struktur

- `App.tsx` — layar utama: koneksi, discovery, daftar perangkat
- `src/useTasmotaDevices.ts` — hook state SDK (`TasmotaClient`, `Device`, event `change`, `discover`,
  `detect`, `run`)
- `src/components/ConnectionCard.tsx` — form broker & status koneksi
- `src/components/DeviceCard.tsx` — kartu perangkat: power, dimmer, channel OpenBeken, konsol perintah
- `src/components/ui.tsx`, `src/theme.ts` — komponen dasar dan palet warna

## Catatan keamanan

Kredensial broker yang ditulis di aplikasi mobile bisa dibaca dari perangkat. Untuk produksi, pakai
akun MQTT dengan ACL terbatas atau lewatkan perintah sensitif melalui backend.
