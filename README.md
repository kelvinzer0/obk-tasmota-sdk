# obk-tasmota-mqtt

![obk-tasmota-mqtt banner](https://github.com/kelvinzer0/obk-tasmota-sdk/raw/main/assets/banner.svg)

[![CI](https://github.com/kelvinzer0/obk-tasmota-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/kelvinzer0/obk-tasmota-sdk/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/language-TypeScript-38bdf8?logo=typescript&logoColor=white)](https://github.com/kelvinzer0/obk-tasmota-sdk/tree/main/src)
[![MQTT](https://img.shields.io/badge/protocol-MQTT%20v5-8b5cf6?logo=mqtt&logoColor=white)](https://www.mosquitto.org/)
[![Node.js](https://img.shields.io/badge/runtime-Node.js%2018%2B-33a7fc?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-GPL--3.0-459e6c?logo=gnu&logoColor=white)](https://github.com/kelvinzer0/obk-tasmota-sdk/blob/main/LICENSE)

SDK TypeScript untuk mengontrol **OpenBeken** dan **Tasmota** lewat MQTT, di Node.js (18+) atau browser.

> **Penting — SDK ini membutuhkan broker MQTT.** `obk-tasmota-mqtt` adalah *client* MQTT, **bukan broker**. Agar bisa dipakai harus ada broker MQTT yang sudah berjalan dan dapat dijangkau (mis. Mosquitto, EMQX, atau Aedes), serta perangkat Tasmota/OpenBeken yang terhubung ke broker yang sama. Tanpa broker, `TasmotaClient.connect()` tidak bisa menyambung dan tidak ada perangkat yang bisa dikontrol.

## Prasyarat broker MQTT

- **Node.js**: gunakan broker TCP/TLS, mis. `mqtt://192.168.1.10:1883` atau `mqtts://...`.
- **Browser / Expo Go**: wajib WebSocket, mis. `ws://192.168.1.10:9001` atau `wss://...`; aktifkan listener WebSocket di broker (contoh konfigurasi Mosquitto ada di bagian [Browser (Mosquitto)](#browser-mosquitto)).
- **Aplikasi React Native APK/dev build** di `examples/react-native-app` mendukung MQTT TCP langsung (`mqtt://` port 1883 / `mqtts://` 8883) lewat adapter `react-native-tcp-socket` + `mqtt.js`, dengan `ws://`/`wss://` sebagai fallback. Expo Go tetap hanya WebSocket.
- **Broker hanya membuka TCP 1883?** Untuk development/browser bisa pakai bridge yang disediakan repo: `node examples/ws-bridge.mjs` (konfigurasi lewat `.env` root; detail di [README app React Native](examples/react-native-app/README.md)). Bridge meneruskan MQTT over WebSocket ke broker TCP.
- SDK tidak membuat/menjalankan broker, tidak menyimpan antrian pesan saat offline, dan tidak mengatur auth/ACL/topics broker — semua itu tetap konfigurasi broker dan perangkat.

Fitur utama:

- Client MQTT ringan untuk Node.js dan browser (WebSocket)
- Kontrol perangkat: `power`, `dimmer`, `color`, `setChannel`, `command`
- Deteksi firmware otomatis (`tasmota` / `openbeken`)
- API lapisan cerdas: `light`, `energy`, `timers`, `automation`, `system`
- Katalog perintah lengkap dengan pencarian `searchCommands()`
- Zero-config discovery perangkat di jaringan MQTT

📖 Referensi lengkap semua perintah yang tersedia ada di [docs.md](docs.md) — Tasmota (dengan ringkasan dari dokumentasi resmi + tipe/validasi parameter untuk perintah umum) dan OpenBeken (beserta format argumen).

## Instalasi
    npm install
    npm test        # build + tes dengan broker lokal

Pakai di proyek lain langsung dari repo GitHub:

    npm install github:kelvinzer0/obk-tasmota-sdk

atau lewat URL git:

    npm install git+https://github.com/kelvinzer0/obk-tasmota-sdk.git

## Pemakaian
```ts
const client = await TasmotaClient.connect('mqtt://192.168.1.10:1883', { username, password });
const d = await client.device('obk_lampu');
d.on('change', (s) => console.log(s.online, s.power, s.channels));

await d.power(true, 1);          // cmnd/obk_lampu/POWER1 ON
await d.setChannel(1, 0);        // obk_lampu/1/set 0 (khusus OpenBeken)
await d.dimmer(60);
await d.color('#ff8800');
await d.command('Status', 0);    // perintah konsol apa pun
```

`request()` menunggu balasan di `stat/<topic>/RESULT`. Jika firmware/perintahmu tidak
membalas di sana, pakai `command()` dan dengarkan `change`.

## Browser (Mosquitto)
Browser dan React Native tidak bisa TCP MQTT, jadi broker **harus** membuka listener WebSocket di `mosquitto.conf`:

    listener 9001
    protocol websockets
    allow_anonymous false
    password_file /etc/mosquitto/passwd

Lalu sambungkan ke `ws://IP_BROKER:9001`. Halaman HTTPS wajib memakai `wss://`. Jika broker hanya TCP 1883, pakai bridge dev di atas atau aktifkan listener websockets di broker.

**Keamanan:** kredensial di kode frontend bisa dibaca siapa saja. Untuk aplikasi publik,
beri tiap pengguna akun broker dengan ACL terbatas, atau lewatkan perintah melalui backend.

## Catatan
- Nomor `power()` mengikuti Tasmota (mulai 1). `channels` mengikuti channel OpenBeken.
- Telemetri `tele/...` di OpenBeken bergantung pada versi dan flag konfigurasi.
- `discover()` untuk OpenBeken mengandalkan `<topic>/connected`; jika tidak retained,
  perangkat baru terlihat saat ia mengirim pesan selama jendela pencarian.

## Lapisan cerdas
```ts
await d.detect();                       // 'tasmota' | 'openbeken'
await d.run('Dimmer', 50);              // autocomplete + validasi nama
await d.light.colorTemp(300);
await d.energy.read();
await d.timers.set(1, { time: '18:00', action: 1 });        // Tasmota
await d.automation.every(60, 'POWER TOGGLE');               // OpenBeken
await d.system.restart({ confirm: true });
searchCommands('energy', 'tasmota');    // cari perintah
```
Katalog dibuat dari source code. Perbarui dengan:
`python3 scripts/gen-catalog.py <path Tasmota> <path OpenBK7231T_App>`

Keberadaan perintah di katalog tidak menjamin firmware di perangkatmu memuatnya
(tergantung build dan driver). Yang divalidasi adalah nama, bukan semua parameter.
Tasmota berlisensi GPL-3.0; katalog hanya memuat nama perintah (dan format argumen
OpenBeken). Periksa lisensi keduanya sebelum mendistribusikan secara komersial.

## Dokumentasi
- [docs.md](docs.md) — daftar lengkap perintah Tasmota & OpenBeken
- [examples/react-native-app](examples/react-native-app) — aplikasi Smart Home React Native (Expo): onboarding lokal-first, dashboard, detail perangkat, otomasi, QR/backup, MQTT TCP langsung di APK + fallback WebSocket; APK release dibangun otomatis oleh workflow [Android APK Example](.github/workflows/android-apk.yml) dan diunggah sebagai artifact `obk-tasmota-example-apk`

## Lisensi
Proyek ini berlisensi [GPL-3.0](LICENSE).
