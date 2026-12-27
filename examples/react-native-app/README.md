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

## Konfigurasi default (opsional, lewat `.env`)

Form koneksi bisa diisi otomatis dari file `.env` di folder app (file ini di-ignore git; contoh di
`.env.example`):

```dotenv
EXPO_PUBLIC_MQTT_WS_URL=ws://192.168.1.10:9001
EXPO_PUBLIC_MQTT_USERNAME=user
EXPO_PUBLIC_MQTT_PASSWORD=rahasia
EXPO_PUBLIC_DEVICE_TOPICS=saklar1,saklar2
```

- `EXPO_PUBLIC_MQTT_WS_URL`, `EXPO_PUBLIC_MQTT_USERNAME`, `EXPO_PUBLIC_MQTT_PASSWORD` mengisi form
  koneksi.
- `EXPO_PUBLIC_DEVICE_TOPICS` (pisahkan dengan koma) hanya opsional: jika diisi, topic tersebut
  langsung ditambahkan setelah tersambung. **Jika tidak diisi**, app otomatis menjalankan
  `discover()` setelah tersambung — perangkat OpenBeken ditemukan lewat retained `<topic>/connected`
  dan perangkat Tasmota lewat `tasmota/discovery/+/config`. Tombol **Cari perangkat (3 detik)** juga
  bisa dipakai kapan saja.
- Discovery bergantung pada pesan discovery yang di-retain/published perangkat. Jika perangkat tidak
  mengirim pesan discovery (mis. `<topic>/connected` tidak retained), tambahkan topic-nya manual
  atau isi `EXPO_PUBLIC_DEVICE_TOPICS`.
- Variabel `EXPO_PUBLIC_*` di-inline Expo saat bundling; restart Metro (`npm start -- --clear`) setelah
  mengubah `.env`. Jangan commit kredensial asli.

## Broker hanya TCP 1883? Pakai bridge WebSocket

Kalau broker MQTT hanya membuka port TCP 1883 (tanpa listener WebSocket), jalankan bridge dev dari
root repo — script `examples/ws-bridge.mjs` meneruskan MQTT over WebSocket ke broker TCP:

```bash
# isi .env di root repo (diabaikan git)
cat > .env <<'EOF'
MQTT_URL=mqtt://192.168.80.1:1883
MQTT_USERNAME=user
MQTT_PASSWORD=rahasia
WS_HOST=0.0.0.0
WS_PORT=9001
# opsional; defaultnya sama dengan kredensial upstream
WS_USERNAME=user
WS_PASSWORD=rahasia
EOF

node examples/ws-bridge.mjs
```

Lalu arahkan `EXPO_PUBLIC_MQTT_WS_URL` di app ke `ws://IP_KOMPUTER:9001` (IP LAN komputer yang
menjalankan bridge, mis. `192.168.80.242`), dan pastikan firewall mengizinkan port 9001. HP/emulator
harus berada di jaringan yang bisa menjangkau komputer tersebut. Bridge ini untuk development; untuk
produksi lebih baik aktifkan listener WebSocket langsung di broker.

## Build APK otomatis (GitHub Actions)

Workflow `.github/workflows/android-apk.yml` membangun APK Android secara otomatis di GitHub Actions
(tidak perlu build Gradle di komputer lokal). Workflow berjalan saat push/PR yang menyentuh app atau
SDK, dan bisa dipicu manual lewat tab **Actions → Android APK Example → Run workflow**.

- Hasil build diunggah sebagai artifact **`obk-tasmota-example-apk`** berisi
  `obk-tasmota-example-release.apk`.
- Download lewat UI Actions, atau dengan GitHub CLI:
  ```bash
  gh run download -n obk-tasmota-example-apk
  ```
- APK memakai skema release (JS bundle sudah tertanam, tidak butuh Metro) dan ditandatangani debug
  keystore hasil `expo prebuild` — cocok untuk testing, bukan untuk Play Store.
- File `.env` tidak ikut di-commit, jadi APK dari CI tidak membawa kredensial broker; isi URL/kredensial
  broker langsung di form aplikasi.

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

- `App.tsx` — layar utama: koneksi, discovery, daftar perangkat, auto-attach topic default
- `src/useTasmotaDevices.ts` — hook state SDK (`TasmotaClient`, `Device`, event `change`, `discover`,
  `detect`, `run`)
- `src/defaults.ts` — pembaca `EXPO_PUBLIC_*` dari `.env`
- `src/components/ConnectionCard.tsx` — form broker & status koneksi
- `src/components/DeviceCard.tsx` — kartu perangkat: power, dimmer, channel OpenBeken, konsol perintah
- `src/components/ui.tsx`, `src/theme.ts` — komponen dasar dan palet warna

## Catatan keamanan

Kredensial broker yang ditulis di aplikasi mobile bisa dibaca dari perangkat. Untuk produksi, pakai
akun MQTT dengan ACL terbatas atau lewatkan perintah sensitif melalui backend.
