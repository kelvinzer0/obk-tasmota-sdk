# Rumah Pintar — Smart Home React Native (Expo)

Aplikasi smart home lokal-first untuk perangkat **OpenBeken** dan **Tasmota**, dibangun dengan
React Native (Expo managed + TypeScript) di atas SDK [`obk-tasmota-mqtt`](../../README.md).

> **Penting — SDK dan aplikasi ini membutuhkan broker MQTT eksternal.** Repo ini bukan broker MQTT.
> Sebelum aplikasi bisa terhubung, harus ada broker MQTT yang sudah berjalan dan dapat dijangkau
> perangkat (misalnya Mosquitto, EMQX, atau Aedes), serta perangkat Tasmota/OpenBeken yang
> tersambung ke broker yang sama. Tanpa broker, aplikasi tidak bisa mengontrol perangkat.

## Fitur utama

- **Onboarding lokal tanpa login wajib** — radar animasi mencari broker MQTT di jaringan lokal
  (gateway/subnet port `1883`) dan perangkat lewat `tasmota/discovery/+/config` serta
  `+/connected`. Ada opsi broker cloud/manual. Modal username/password hanya muncul jika broker
  menolak koneksi anonim.
- **Pairing 2 langkah** — pilih perangkat hasil discovery berdasarkan topic, lalu isi nama,
  ruangan, dan ikon, kemudian tekan **Selesai**.
- **Beranda** — nama rumah, sapaan + jam, cuaca terkini berdasarkan koordinat pengguna
  (Open-Meteo tanpa API key, butuh izin lokasi; fallback ke suhu sensor bila lokasi/jaringan tidak
  tersedia), total daya aktif, tab ruangan horizontal, dan kartu perangkat 2 kolom dengan status
  live (`Nyala • 45W` / `Mati` / `Offline`) serta toggle cepat.
- **Optimistic UI** — tombol langsung berubah dan mengirim perintah MQTT; jika perangkat tidak
  mengonfirmasi dalam **5 detik**, status otomatis di-rollback dan ditampilkan **Tidak merespons**.
- **Detail perangkat** — tombol daya besar dengan gradien perak saat menyala + haptic feedback,
  monitor Smart Plug V/A/W, grafik pemakaian kWh **harian/mingguan** beserta perkiraan biaya, timer
  hitung mundur yang ditulis ke firmware, jadwal rutin, serta pengaturan lanjutan di balik ikon gear
  (Power-On State, kalibrasi `PowerCal`/`VoltageCal`/`CurrentCal`, nama/ruangan via bottom sheet,
  info IP/MAC/firmware/topic/broker).
- **Otomasi** — skenario Tap-to-Run (mis. “Mode Tidur”), jadwal rutin, timer aktif, dan aturan
  **JIKA–MAKA** dengan pemicu waktu, sunset (perkiraan pukul 18:00 lokal), ambang daya (di atas /
  di bawah), perubahan status perangkat, atau deteksi selesai (daya rendah beberapa menit); aksi
  berupa kontrol perangkat atau notifikasi lokal sistem.
- **Saya** — konfigurasi broker MQTT (lokal/cloud, TCP atau WebSocket) dalam lembar edit, nama rumah,
  pilihan **bahasa aplikasi (31 bahasa)** & **mata uang ISO 4217**, tarif listrik & batas daya VA, QR
  berbagi akses, cadangkan/pulihkan file JSON atau QR dengan ringkasan dan konfirmasi, serta reset
  data lokal. Input host/port/akun tervalidasi dan alamat broker disusun otomatis.
- **Tab bawah 3 menu** — Beranda, Otomasi, Saya dengan ikon Lucide (`House`, `Timer`, `User`) dan
  padding aman untuk navigation bar Android.
- **Tampilan hitam/perak** — latar `#000000`, kartu `#101113`, border `#26282C`, aksen gradien
  perak hanya untuk tombol utama, perangkat menyala, dan angka total daya. Ikon memakai
  `lucide-react-native`; tidak ada emoji di UI (kunci emoji lama tetap tersimpan agar skenario
  lama tidak rusak).

## Lokalisasi (31 bahasa) & mata uang

UI aplikasi tersedia dalam **31 bahasa** yang dibundel sebagai katalog JSON datar di
`src/i18n/locales/`:

`af`, `ar`, `ca`, `cs`, `da`, `de`, `el`, `en`, `es-ES`, `fi`, `fr`, `he`, `hu`, `id`, `it`, `ja`,
`ko`, `nl`, `no`, `pl`, `pt-BR`, `pt-PT`, `ro`, `ru`, `sr`, `sv-SE`, `tr`, `uk`, `vi`, `zh-CN`,
`zh-TW`.

Semua katalog memiliki 647 kunci yang sama dengan sumber `en.json` (termasuk placeholder
`%{name}`). Saat runtime, `src/i18n/index.ts` memakai `expo-localization` untuk mendeteksi locale
perangkat (dengan alias seperti `in`→`id`, `iw`→`he`, `nb`/`nn`→`no`, serta pemetaan region untuk
`pt-BR`/`pt-PT` dan `zh-CN`/`zh-TW`), lalu jatuh kembali ke English bila tidak dikenali.

Pengguna dapat mengganti bahasa kapan saja lewat **Saya → Bahasa & Mata Uang → Bahasa**. Perubahan
langsung diterapkan tanpa restart (store eksternal + hook `useLocale()`), dan pilihan disimpan di
AsyncStorage pada kunci `@obk-tasmota/locale/v1`. Semua teks UI melalui `t()`; `roomLabel()`,
`weekdayLabel()`, dan `iconLabel()` melokalkan tampilan tanpa mengubah data tersimpan.

### Format mata uang semua ISO 4217

Aplikasi tidak lagi terbatas pada Rupiah. **Saya → Bahasa & Mata Uang → Mata uang** menampilkan
seluruh **166 mata uang ISO 4217** yang dapat dicari berdasarkan kode atau nama lokal. Kode mata uang
terpilih disimpan sebagai `preferences.currency` (opsional; default `IDR` untuk kompatibilitas data
lama), divalidasi saat impor backup/QR, dan disanitasi saat memuat konfigurasi.

Format angka memakai `dinero.js` + data `dinero.js/currencies` untuk satuan minor ISO, lalu
`Intl.NumberFormat` dengan locale tag bahasa yang dipilih untuk simbol, desimal, dan pemisah ribuan
(mendukung mata uang 0 desimal seperti JPY, 3 desimal seperti KWD, hingga non-desimal seperti MGA/MRU;
ada fallback string bila `Intl` tidak tersedia). Tarif per kWh, kartu biaya harian perangkat, serta
perkiraan biaya harian/bulanan di layar detail memakai formatter yang sama.

Kompatibilitas data lama tetap dijaga:

- Nama ruangan bawaan yang tersimpan tetap memakai nilai kanonik (`Ruang Tamu`, `Kamar Tidur`, dst.)
  dan hanya diterjemahkan saat ditampilkan.
- Hari jadwal tetap disimpan sebagai kode hari (`0`–`6`), bukan teks terjemahan.
- Kunci ikon/emoji skenario dan perangkat tidak berubah; label UI diambil lewat pemetaan locale.

### Sinkronisasi Crowdin lewat CI

Proyek Crowdin: <https://crowdin.com/project/openbeken-tasmota-sdk> (ID `967639`), dengan source
language `en` dan 30 bahasa target (total 31 katalog dibundel di aplikasi). Pemetaan file ada di
`crowdin.yml`:

```yaml
files:
  - source: /examples/react-native-app/src/i18n/locales/en.json
    translation: /examples/react-native-app/src/i18n/locales/%two_letters_code%.json
```

Workflow `.github/workflows/crowdin.yml` berjalan saat `en.json`, `crowdin.yml`, atau workflow
berubah di `main`, serta terjadwal harian dan bisa dijalankan manual:

- Mengunggah `en.json` sebagai source Crowdin.
- Mengunduh terjemahan target `id` dari Crowdin ke `id.json` dan membuka/memperbarui PR di branch
  `l10n_crowdin_translations`. Katalog 29 bahasa lain saat ini adalah snapshot terjemahan Crowdin
  yang dibundel di repo; CI belum mengunduh ulang semuanya otomatis.
- `workflow_dispatch` menyediakan input `upload_translations` untuk seed/unggah awal `id.json` yang
  sudah ada ke Crowdin sebelum sinkronisasi berikutnya. Untuk operasi normal biarkan opsi ini mati
  agar perubahan translator di Crowdin tidak tertimpa file repo lama.
- Kunci baru untuk pemilih bahasa & mata uang (`settings_general_*`, `settings_language_*`,
  `settings_currency_*`) sudah ditambahkan ke `en.json` dan seluruh katalog; terjemahannya dapat
  disesuaikan lebih lanjut lewat QA manual di Crowdin.

Workflow CI memakai ID proyek `967639` dan membutuhkan secret GitHub Actions
`CROWDIN_PERSONAL_TOKEN`; **jangan** commit token atau file `.env`. Build APK (`android-apk.yml`) tidak
mengambil data langsung dari Crowdin saat build — APK hanya mem-bundle file locale yang sudah
di-commit di repo. Setelah PR terjemahan Crowdin digabung ke `main`, build APK berikutnya otomatis
memakai katalog terbaru.

## Koneksi MQTT: TCP langsung vs WebSocket

Aplikasi memakai `mqtt.js` + SDK `obk-tasmota-mqtt`. Di build Android (APK/dev build), protokol
`mqtt://` dan `mqtts://` memakai adapter TCP native (`react-native-tcp-socket`) yang mengirim byte
MQTT mentah langsung ke port broker (1883/8883) tanpa membutuhkan listener WebSocket di broker.
Protokol `ws://` / `wss://` tetap didukung sebagai fallback.

| Lingkungan | `mqtt://` / `mqtts://` (TCP langsung) | `ws://` / `wss://` |
| --- | --- | --- |
| APK release / development build | ✅ Didukung | ✅ Didukung |
| Expo Go | ❌ Modul TCP native tidak tersedia | ✅ Didukung |

Karena itu:

- Untuk broker yang **hanya** membuka TCP `1883` (umum pada Mosquitto/router), gunakan **APK dari
  GitHub Actions** atau development build (`npx expo run:android`), bukan Expo Go.
- Jika memakai Expo Go, broker harus memiliki listener WebSocket (`ws://IP:9001`), atau jalankan
  bridge development dari root repo (`node examples/ws-bridge.mjs` dengan `.env` bridge).
- Aplikasi akan menampilkan pesan yang jelas jika `mqtt://` dicoba di Expo Go.

Contoh listener Mosquitto dengan TCP + WebSocket:

```conf
listener 1883
listener 9001
protocol websockets
allow_anonymous false
password_file /etc/mosquitto/passwd
```

## Konfigurasi awal (opsional, lewat `.env`)

Semua pengaturan bisa diisi dari aplikasi. Untuk development, salin `.env.example` menjadi `.env`
(file `.env` sudah di-ignore git — **jangan commit kredensial asli**):

```dotenv
EXPO_PUBLIC_MQTT_URL=mqtt://192.168.1.10:1883
EXPO_PUBLIC_MQTT_WS_URL=ws://192.168.1.10:9001
EXPO_PUBLIC_MQTT_USERNAME=
EXPO_PUBLIC_MQTT_PASSWORD=
```

- `EXPO_PUBLIC_MQTT_URL` (opsional) mengisi default alamat broker TCP. Kosongkan agar onboarding
  mencari broker lokal otomatis.
- `EXPO_PUBLIC_MQTT_WS_URL` dipakai sebagai fallback jika `EXPO_PUBLIC_MQTT_URL` kosong.
- `EXPO_PUBLIC_MQTT_USERNAME` / `EXPO_PUBLIC_MQTT_PASSWORD` mengisi kredensial awal; modal auth
  tetap muncul jika broker meminta autentikasi.
- Variabel `EXPO_PUBLIC_*` di-inline Expo saat bundling; restart Metro dengan `--clear` setelah
  mengubah `.env`. APK CI tidak membawa `.env`, sehingga tidak ada kredensial broker di repo/artifact.

## Menjalankan secara lokal

Prasyarat: Node.js **22+** (sesuai Expo 58), npm, dan Android Studio/SDK jika ingin build native
lokal. Dari root repo:

```bash
npm ci
npm run build

cd examples/react-native-app
npm install
npm run typecheck
```

- **Development build Android (TCP langsung):**
  ```bash
  npx expo prebuild --platform android --no-install
  npx expo run:android
  ```
- **Expo Go (hanya WebSocket `ws://` / `wss://`):**
  ```bash
  npm start
  ```
  lalu scan QR dengan Expo Go.
- **Cek bundle produksi tanpa Gradle:**
  ```bash
  npx expo export --platform android --output-dir /tmp/expo-export-app --clear
  ```

Entry `package.json` memakai dependency `"obk-tasmota-mqtt": "file:../.."`, jadi setelah mengubah
`src/` SDK jalankan `npm run build` di root (script app sudah melakukannya untuk `typecheck`/start).

## Alur onboarding & data lokal

1. Saat pertama buka, aplikasi memuat konfigurasi dari `AsyncStorage` dan otomatis mencoba broker
   tersimpan (jika ada default `.env`).
2. Tanpa broker, pengguna dapat membuka Discovery: radar mencari broker lokal, menghubungkan diri
   (meminta username/password hanya jika broker menolak anonim), lalu memindai perangkat.
3. Pilih perangkat → isi nama, ruangan, ikon → **Selesai**. Perangkat disimpan lokal dan langsung
   dipantau statusnya.
4. Konfigurasi (perangkat, skenario, jadwal, otomasi, riwayat energi, kredensial broker) disimpan
   hanya di penyimpanan lokal perangkat. Tidak ada backend/akun cloud bawaan.

### Jadwal, timer, energi, dan otomasi

- **Jadwal Tasmota** ditulis ke memori Timer firmware (slot 1–16) lewat SDK jika perangkat
  mendukung; jadwal tetap berjalan di perangkat meski aplikasi tertutup. Jika penulisan gagal,
  jadwal disimpan lokal sebagai fallback.
- **Jadwal OpenBeken** (dan jadwal Tasmota yang gagal ditulis ke firmware) disimpan dan dievaluasi
  lokal — hanya berjalan saat aplikasi terbuka/tersambung.
- **Timer hitung mundur** ditulis ke firmware perangkat dan tetap berjalan meski aplikasi ditutup.
  Tasmota memakai slot `Rule` (1–3) + `RuleTimer` (1–8) dengan perintah `Power1`/`Power2`; OpenBeken
  memakai `addRepeatingEventID`/`cancelRepeatingEvent`. Aplikasi hanya menampilkan sisa waktu dan
  memberi tahu jika perangkat restart (timer firmware hilang setelah restart).
- **Energi kWh & biaya** diambil langsung dari counter perangkat, bukan akumulasi watt di aplikasi.
  OpenBeken dibaca dari topik `energycounter`, `energycounter_today`, `energycounter_yesterday`,
  `energycounter_2_days_ago`, `energycounter_3_days_ago` (nilai Wh dikonversi ke kWh; flag
  “energy in kWh” dihormati), dengan cadangan `Status 8` (`ENERGY.ConsumptionTotal` dan
  `ENERGY.Yesterday`). Tasmota memakai `ENERGY.Total`, `Today`, dan `Yesterday` yang sudah kWh.
  Nilai per tanggal ditimpa saat data baru masuk; hari tanpa data ditampilkan `-`, bukan `0`.
  Riwayat harian hanya ditulis bila `Time` perangkat valid (tahun ≥ 2024); data harian yang jamnya
  belum sinkron dilewati. Perangkat menyimpan `lastTotalKwh`/`lastSyncAt`; saat aplikasi dibuka
  kembali setelah lama, selisih total ditampilkan sebagai pemakaian satu periode dan tidak dibagi
  rata per hari. Selisih negatif dianggap counter direset (tidak ditampilkan, total baru disimpan).
  Tarif listrik opsional di **Saya → Rumah** dipakai untuk perkiraan biaya harian/bulanan per
  perangkat. Batas daya VA menampilkan peringatan saat perkiraan pemakaian perangkat terpantau
  mencapai 80%; angka ini perkiraan dan bukan pengganti MCB.

### Sinkronisasi jam perangkat (NTP)

Agar counter harian OpenBeken/Tasmota rollover dengan benar di tengah malam dan `Time` valid untuk
riwayat aplikasi, aplikasi mengonfigurasi NTP otomatis saat perangkat tersambung (`attach`) atau
saat aplikasi kembali aktif (`AppState active`) **jika jam perangkat belum valid** (`Time` kosong,
`0000-00-00...`, atau tahun < 2024). Perangkat dengan jam valid tidak diubah.

Perintah otomatis yang dikirim:

- OpenBeken: `startDriver NTP`, `ntp_setServer 192.168.80.1`, `ntp_timeZoneOfs 7`
- Tasmota: `NtpServer1 192.168.80.1`, `Timezone 7`

Setelah mengirim konfigurasi, aplikasi meminta ulang `Status 8` untuk mengambil `Time` dan kWh
terbaru. Konfigurasi yang gagal tidak dikirim berulang lebih cepat dari 30 detik, dan hanya dicoba
lagi saat aplikasi tersambung/kembali aktif. Target default dapat diubah lewat `.env`:
`EXPO_PUBLIC_NTP_SERVER` (default `192.168.80.1`) dan `EXPO_PUBLIC_NTP_TIMEZONE_OFFSET`
(default `7` untuk WIB).

Jika ingin mengatur manual di firmware:

OpenBeken — tambahkan ke `autoexec.bat`:

```text
startDriver NTP
ntp_setServer 192.168.80.1
ntp_timeZoneOfs 7
```

Tasmota — kirim lewat konsol:

```text
NtpServer1 192.168.80.1
Timezone 7
```

Ganti `192.168.80.1` dengan alamat server NTP/router Anda dan `7` dengan offset zona waktu
(Indonesia WIB = `7`). Pastikan router/server tersebut benar-benar melayani NTP. Perangkat dengan
`Time` `0000-00-00...` atau tahun < 2024 akan dilewati untuk riwayat harian sampai jamnya
tersinkron.
- **Sunset** memakai perkiraan pukul **18:00 waktu lokal** (belum memakai API astronomi).
- **Notifikasi** aturan otomasi memakai toast + notifikasi lokal sistem (izin notifikasi diminta
  saat diperlukan). Pemicu “deteksi selesai” memantau daya rendah beberapa menit dan hanya berjalan
  saat aplikasi terbuka & terhubung; untuk pemantauan selalu aktif diperlukan rule perangkat atau
  server kecil di sebelah broker.

## Berbagi via QR & backup

- Menu **Saya → Tampilkan QR Berbagi** selalu menampilkan peringatan keamanan lebih dulu; QR baru
  dibuat dan ditampilkan setelah pengguna menekan **Tampilkan QR**. QR berisi JSON konfigurasi
  lokal: nama rumah, **kredensial broker**, daftar perangkat, skenario, jadwal, dan otomasi.
- **Saya → Backup → Pulihkan** menyediakan **Pilih file** atau **Pindai QR**. File/QR divalidasi,
  diringkas, lalu baru ditimpa setelah konfirmasi; file rusak tidak mengubah data yang ada. Jika
  backup tidak berisi password broker, password tersimpan dipertahankan atau pengguna diminta
  mengisinya.
- **Saya → Backup → Cadangkan** membuat file `rumah-YYYY-MM-DD.json` (termasuk riwayat energi) untuk
  disimpan/dibagikan. Sakelar “Sertakan password broker” default mati. Alat JSON teks (lihat, salin,
  tempel) berada di bagian **Lanjutan** yang terlipat.
- ⚠️ **Keamanan:** QR selalu memuat username/password broker dalam teks biasa; file backup hanya
  memuat password jika sakelar dinyalakan. Bagikan hanya kepada orang yang dipercaya, dan gunakan
  akun MQTT dengan ACL terbatas. Untuk produksi, pertimbangkan kredensial per-perangkat atau backend
  perantara.
- Kredensial di perangkat dapat dibaca dari penyimpanan aplikasi; jangan gunakan akun broker
  admin/global. Hapus semua data lokal lewat menu Saya jika perangkat berpindah tangan.

## Build APK otomatis (GitHub Actions)

Workflow `.github/workflows/android-apk.yml` membangun APK Android otomatis di GitHub Actions tanpa
perlu Gradle/Android SDK di komputer lokal. Workflow dipicu oleh push/PR yang menyentuh app/SDK dan
dapat dijalankan manual di **Actions → Android APK Example → Run workflow**.

- Artifact: **`obk-tasmota-example-apk`** berisi `obk-tasmota-example-release.apk`.
- Unduh lewat UI Actions atau:
  ```bash
  gh run download -n obk-tasmota-example-apk
  ```
- APK memakai skema release (JS bundle tertanam, tidak butuh Metro) dan ditandatangani **debug
  keystore** hasil `expo prebuild` — cocok untuk testing/sideload, **bukan** untuk Play Store.
  Untuk rilis publik, ganti dengan signing keystore produksi milikmu.
- Workflow memakai Node 22, JDK 17, Android SDK/NDK yang di-cache, cache npm, dan Gradle build
  cache agar build berulang lebih cepat.
- `.env` tidak ikut di-commit sehingga APK CI bersih dari kredensial; isi broker di aplikasi saat
  pertama kali dijalankan atau gunakan QR/backup.

## Struktur singkat

- `App.tsx` — orkestrasi state (hydrate/save, auto-connect, attach/detach, mesin otomasi & timer,
  sinkronisasi kWh dari perangkat, checkpoint periode energi, optimistic action, toast, modal).
- `src/useTasmotaDevices.ts` — hook SDK: koneksi MQTT/TCP, attach/detach, optimistic toggle dengan
  rollback 5 detik, refresh `Status 8` saat tersambung/AppState `active`, auto-konfigurasi NTP
  untuk jam belum sinkron, timer firmware Tasmota/OpenBeken.
- `src/notifications.ts` — izin, channel Android, dan notifikasi lokal sistem.
- `src/useWeather.ts` / `src/weather.ts` — izin lokasi foreground, pengambilan koordinat pengguna,
  dan pemetaan kode cuaca WMO Open-Meteo ke ikon/label yang dilokalkan.
- `src/i18n/index.ts` / `src/i18n/locales/*.json` — katalog 31 bahasa, resolver locale perangkat,
  store bahasa aktif (`useLocale()`, `changeLocale()`, persistensi AsyncStorage), dan helper
  terjemahan.
- `src/currency.ts` — metadata 166 mata uang ISO 4217 via `dinero.js/currencies`, validasi kode,
  normalisasi, dan nama mata uang lokal (`Intl.DisplayNames` dengan fallback kode).
- `src/mqttTcp.ts` — adapter fake-WebSocket di atas TCP native, parsing URL broker, probe broker
  lokal (`findLocalBroker`).
- `src/screens/` — `HomeScreen`, `DetailScreen`, `AutomationScreen`, `SettingsScreen`.
- `src/components/` — `DiscoveryModal`, `AuthModal`, `Radar`, `FormModals`, `DeviceCard`,
  `PickerSheet`, `TabBar`, `GradientText`, `ui`.
- `src/theme.ts` — token warna hitam/perak, gradien perak, radius (kartu 24, input 16, tombol pil),
  spacing, dan shadow.
- `src/icons.tsx` — pemetaan ikon Lucide untuk skenario (kunci emoji lama tetap didukung sebagai
  data tersimpan), perangkat, dan cuaca. Emoji tidak lagi dirender sebagai UI.
- `src/storage.ts` — validasi/sanitasi konfigurasi (termasuk `preferences.currency`), backup JSON,
  payload QR.
- `src/metrics.ts` / `src/types.ts` / `src/format.ts` — pembacaan metrik `ENERGY`, tipe data, format
  tampilan & `formatCurrency()` berbasis `dinero.js` + `Intl.NumberFormat`.
- `src/defaults.ts` — pembaca `EXPO_PUBLIC_*`.

## Catatan pengujian

- `npm run typecheck` dan `npx expo export --platform android` memastikan TypeScript serta bundle
  Metro valid.
- Adapter TCP (`mqttTcp.ts`) sudah diuji di Node terhadap broker Aedes untuk connect, publish, dan
  subscribe.
- Build APK native dan uji runtime di perangkat Android nyata (termasuk kompatibilitas modul TCP
  dengan arsitektur React Native terbaru) diverifikasi lewat workflow GitHub Actions; belum ada
  emulator/perangkat di lingkungan pengembangan ini.
