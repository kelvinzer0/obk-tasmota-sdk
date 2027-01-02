<p align="center">
  <img src="assets/logo-oprek.svg" alt="Oprek logo" width="144" height="144" />
</p>

# obk-tasmota-sdk

![obk-tasmota-sdk banner](assets/banner.svg)

[![CI](https://github.com/kelvinzer0/obk-tasmota-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/kelvinzer0/obk-tasmota-sdk/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/language-TypeScript-38bdf8?logo=typescript&logoColor=white)](https://github.com/kelvinzer0/obk-tasmota-sdk/tree/main/src)
[![MQTT](https://img.shields.io/badge/protocol-MQTT%20v5-8b5cf6?logo=mqtt&logoColor=white)](https://www.mosquitto.org/)
[![Node.js](https://img.shields.io/badge/runtime-Node.js%2018%2B-33a7fc?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-GPL--3.0-459e6c?logo=gnu&logoColor=white)](https://github.com/kelvinzer0/obk-tasmota-sdk/blob/main/LICENSE)

TypeScript SDK for controlling **OpenBeken** and **Tasmota** devices over MQTT, on Node.js (18+) or in the browser.

> **Important — this SDK requires an MQTT broker.** `obk-tasmota-sdk` is an MQTT *client*, **not a broker**. To use it, you need a running, reachable MQTT broker (e.g. Mosquitto, EMQX, or Aedes) and Tasmota/OpenBeken devices connected to the same broker. Without a broker, `TasmotaClient.connect()` cannot connect and no devices can be controlled.

## Demo

![Animated preview of the React Native example app demo](assets/demo-v2-preview.webp)

40-second walkthrough of the React Native example app in [`examples/react-native-app`](examples/react-native-app) — [open the WebM directly](assets/demo-v2-landscape.webm).

## F-Droid

The React Native example app **Rumah Pintar** (`com.obktasmota.example`) is prepared for the F-Droid
main repository with a 100% FOSS dependency graph and no Google Play Services, Firebase, ML Kit, or
proprietary tracking:

- Upstream Fastlane metadata: [`fastlane/metadata/android/en-US`](fastlane/metadata/android/en-US)
  (title, descriptions, changelogs, 512×512 icon, 13 phone screenshots at 1080×2340).
- F-Droid build recipe draft: [`fdroid/com.obktasmota.example.yml`](fdroid/com.obktasmota.example.yml)
  (ABI splits for `armeabi-v7a`/`arm64-v8a`, versionCodes `11`/`12`, builds Expo modules from patched
  source, Java 21 toolchain, Node 22+).
- Location uses `react-native-get-location`; local notifications use the bundled
  `modules/local-notifications` Expo module; QR scanning uses `expo-camera` preview/photo capture
  with pure-JS `jsqr` decoding after the ML Kit patch in `patches/expo-camera+58.0.15.patch`.
- Run `npm run check:fdroid` in `examples/react-native-app` for the compliance check.

See the [React Native app README](examples/react-native-app/README.md#foss--f-droid-architecture) for
architecture, build steps, and submission instructions.

## MQTT broker prerequisites

- **Node.js**: use a TCP/TLS broker, e.g. `mqtt://192.168.1.10:1883` or `mqtts://...`.
- **Browser / Expo Go**: WebSocket is required, e.g. `ws://192.168.1.10:9001` or `wss://...`; enable the WebSocket listener on the broker (an example Mosquitto configuration is in the [Browser (Mosquitto)](#browser-mosquitto) section).
- **React Native APK/development build** in `examples/react-native-app` supports direct MQTT TCP (`mqtt://` port 1883 / `mqtts://` 8883) via the `react-native-tcp-socket` + `mqtt.js` adapter, with `ws://`/`wss://` as a fallback. Expo Go remains WebSocket-only.
- **Broker only exposes TCP 1883?** For development/browser use, you can use the bridge provided in this repo: `node examples/ws-bridge.mjs` (configured via the root `.env`; see the [React Native app README](examples/react-native-app/README.md) for details). The bridge forwards MQTT over WebSocket to a TCP broker.
- The SDK does not create or run a broker, does not queue messages while offline, and does not manage broker auth/ACL/topics — all of that remains broker and device configuration.

Key features:

- Lightweight MQTT client for Node.js and browsers (WebSocket)
- Device control: `power`, `dimmer`, `color`, `setChannel`, `command`
- Automatic firmware detection (`tasmota` / `openbeken`)
- Smart layer API: `light`, `energy`, `timers`, `automation`, `system`
- Full command catalog with `searchCommands()`
- Zero-config device discovery on the MQTT network

📖 A complete reference of all available commands is in [docs.md](docs.md) — Tasmota (with summaries from the official documentation + parameter types/validation for common commands) and OpenBeken (including argument formats).

## Installation

```bash
npm install
npm test        # build + tests with a local broker
```

Use it in another project directly from the GitHub repo:

```bash
npm install github:kelvinzer0/obk-tasmota-sdk
```

Or via the git URL:

```bash
npm install git+https://github.com/kelvinzer0/obk-tasmota-sdk.git
```

## Usage

```ts
const client = await TasmotaClient.connect('mqtt://192.168.1.10:1883', { username, password });
const d = await client.device('obk_lampu');
d.on('change', (s) => console.log(s.online, s.power, s.channels));

await d.power(true, 1);          // cmnd/obk_lampu/POWER1 ON
await d.setChannel(1, 0);        // obk_lampu/1/set 0 (OpenBeken only)
await d.dimmer(60);
await d.color('#ff8800');
await d.command('Status', 0);    // any console command
```

`request()` waits for a reply on `stat/<topic>/RESULT`. If your firmware/command does not
reply there, use `command()` and listen for `change`.

## Browser (Mosquitto)

Browsers and React Native cannot use MQTT over raw TCP, so the broker **must** expose a WebSocket listener in `mosquitto.conf`:

```conf
listener 9001
protocol websockets
allow_anonymous false
password_file /etc/mosquitto/passwd
```

Then connect to `ws://BROKER_IP:9001`. HTTPS pages must use `wss://`. If the broker only exposes TCP 1883, use the development bridge above or enable the WebSocket listener on the broker.

**Security:** credentials in frontend code can be read by anyone. For public applications, give each user a broker account with limited ACLs, or route commands through a backend.

## Notes

- `power()` numbers follow Tasmota (starting at 1). `channels` follow OpenBeken channels.
- `tele/...` telemetry in OpenBeken depends on the firmware version and configuration flags.
- `discover()` for OpenBeken relies on `<topic>/connected`; if it is not retained, new devices are only seen while they send a message during the search window.

## Smart layer

```ts
await d.detect();                       // 'tasmota' | 'openbeken'
await d.run('Dimmer', 50);              // autocomplete + command name validation
await d.light.colorTemp(300);
await d.energy.read();
await d.timers.set(1, { time: '18:00', action: 1 });        // Tasmota
await d.automation.every(60, 'POWER TOGGLE');               // OpenBeken
await d.system.restart({ confirm: true });
searchCommands('energy', 'tasmota');    // search commands
```

The catalog is generated from source code. Refresh it with:
`python3 scripts/gen-catalog.py <path-to-Tasmota> <path-to-OpenBK7231T_App>`

A command being present in the catalog does not guarantee that the firmware on your device includes it (it depends on the build and drivers). Only names are validated, not all parameters. Tasmota is GPL-3.0 licensed; the catalog only contains command names (and OpenBeken argument formats). Check both licenses before distributing commercially.

## Documentation

- [docs.md](docs.md) — complete list of Tasmota & OpenBeken commands
- [examples/react-native-app](examples/react-native-app) — Smart Home React Native (Expo) app: local-first onboarding, dashboard, device details, automation, QR/backup, direct MQTT TCP in the APK + WebSocket fallback; release APKs are built automatically by the [Android APK Example](.github/workflows/android-apk.yml) workflow and uploaded as the `obk-tasmota-example-apk` artifact

## License

This project is licensed under [GPL-3.0](LICENSE).
