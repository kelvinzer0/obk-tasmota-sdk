<p align="center">
  <img src="../../assets/logo-oprek.svg" alt="Oprek logo" width="112" height="112" />
</p>

# Rumah Pintar — Smart Home React Native (Expo)

A local-first smart home app for **OpenBeken** and **Tasmota** devices, built with
React Native (Expo managed + TypeScript) on top of the [`obk-tasmota-sdk`](../../README.md) SDK.

> **Important — this SDK and app require an external MQTT broker.** This repo is not an MQTT broker.
> Before the app can connect, there must be a running MQTT broker that the devices can reach
> (for example Mosquitto, EMQX, or Aedes), plus Tasmota/OpenBeken devices connected to the same
> broker. Without a broker, the app cannot control any devices.

## Demo

![Animated preview of the React Native example app demo](../../assets/demo-v2-preview.webp)

40-second walkthrough — [open the WebM directly](../../assets/demo-v2-landscape.webm).

## Key features

- **Local-first onboarding without a mandatory login** — an animated radar searches for MQTT brokers
  on the local network (gateway/subnet port `1883`) and for devices via `tasmota/discovery/+/config`
  and `+/connected`. A cloud/manual broker option is available. The username/password modal only
  appears if the broker rejects anonymous connections.
- **2-step pairing** — select a discovered device by topic, then enter its name, room, and icon,
  and tap **Done**.
- **Home** — home name, greeting + clock, current weather based on the user's coordinates
  (Open-Meteo without an API key, requires location permission; falls back to sensor temperature
  when location/network is unavailable), total active power, horizontal room tabs, and 2-column
  device cards with live status (`On • 45W` / `Off` / `Offline`) plus quick toggles.
- **Optimistic UI** — buttons update immediately and send the MQTT command; if the device does not
  confirm within **5 seconds**, the state automatically rolls back and shows **Not responding**.
- **Device details** — large power button with a silver gradient when on + haptic feedback,
  Smart Plug V/A/W monitor, **daily/weekly** kWh usage chart with cost estimates, countdown timer
  written to firmware, routine schedules, and advanced settings behind a gear icon (Power-On State,
  `PowerCal`/`VoltageCal`/`CurrentCal` calibration, name/room via bottom sheet,
  IP/MAC/firmware/topic/broker info).
- **Automation** — Tap-to-Run scenes (e.g. “Sleep Mode”), routine schedules, active timers, and
  **If–Then** rules with time triggers, sunset (estimated at 18:00 local time), power thresholds
  (above/below), device state changes, or completion detection (low power for several minutes);
  actions are device controls or local system notifications.
- **Me** — MQTT broker configuration (local/cloud, TCP or WebSocket) in an edit sheet, home name,
  **app language (31 languages)** & **ISO 4217 currency** selectors, electricity tariff & VA power
  limit, share-access QR, backup/restore JSON files or QR codes with a summary and confirmation,
  and local data reset. Host/port/account inputs are validated and the broker address is composed
  automatically.
- **Bottom 3-tab bar** — Home, Automation, Me with Lucide icons (`House`, `Timer`, `User`) and safe
  area padding for the Android navigation bar.
- **Black/silver theme** — `#000000` background, `#101113` cards, `#26282C` borders, silver gradient
  accents only for primary buttons, powered-on devices, and total power figures. Icons use
  `lucide-react-native`; there are no emoji in the UI (legacy emoji keys are preserved so old
  scenarios keep working).
- **Oprek brand logo** — `assets/logo-oprek.svg` is used for the app icon, Android adaptive and
  monochrome icons, splash screen, and web favicon; the in-app UI keeps its existing icon system.

## FOSS & F-Droid architecture

Rumah Pintar is built as a 100% FOSS Android app with no Google Play Services, Firebase, ML Kit,
install-referrer library, or proprietary tracking:

- **Location** — `react-native-get-location` (MIT) uses Android's native `LocationManager`. The app
  requests only `ACCESS_COARSE_LOCATION` for the optional Open-Meteo weather estimate.
- **Notifications** — local Expo module [`modules/local-notifications`](modules/local-notifications)
  uses Android `NotificationManager`/`NotificationChannel` directly; `expo-notifications`,
  `expo-location`, and the transitive `expo-application`/install-referrer dependency are not used.
- **QR scanning** — `expo-camera` is used only for camera preview and still-photo capture.
  `patches/expo-camera+58.0.15.patch` removes its Google ML Kit/GMS barcode scanner dependency;
  QR decoding runs in JavaScript with `jsqr` + `jpeg-js` + `base64-js` ([`src/qrDecode.ts`](src/qrDecode.ts)).
- **Patches & prebuilt AARs** — `npm ci` runs `scripts/apply-patches.mjs` via `postinstall`. It
  applies the expo-camera patch idempotently and removes npm-shipped `local-maven-repo` prebuilt
  AAR directories. `expo.autolinking.android.buildFromSource` in `package.json` is set to `[".*"]`
  so Expo/Gradle compiles every native module from the patched source tree instead of using
  prebuilt AARs shipped by npm.
- **Permissions** — `app.json` declares only INTERNET, network/Wi-Fi state, CAMERA (added by the
  camera plugin), COARSE location, POST_NOTIFICATIONS, and legacy storage permissions with
  `maxSdkVersion="32"` from Expo modules. `SYSTEM_ALERT_WINDOW` is explicitly blocked.
- **F-Droid metadata** — upstream Fastlane metadata (title, descriptions, changelogs, 512×512 icon,
  13 phone screenshots at 1080×2340) lives at the repository root in
  [`fastlane/metadata/android/en-US`](../../fastlane/metadata/android/en-US) so F-Droid's scanner
  finds it for the `android/app` Gradle subdir. The ready-to-submit build metadata for `fdroiddata`
  is at [`../../fdroid/com.obktasmota.example.yml`](../../fdroid/com.obktasmota.example.yml).
- **Compliance check** — run `npm run check:fdroid` after `npm ci` to verify forbidden packages/
  native references, patched expo-camera, autolinking configuration, permissions, Fastlane metadata,
  and screenshot dimensions.

## Localization (31 languages) & currency

The app UI is available in **31 languages**, bundled as flat JSON catalogs in
`src/i18n/locales/`:

`af`, `ar`, `ca`, `cs`, `da`, `de`, `el`, `en`, `es-ES`, `fi`, `fr`, `he`, `hu`, `id`, `it`, `ja`,
`ko`, `nl`, `no`, `pl`, `pt-BR`, `pt-PT`, `ro`, `ru`, `sr`, `sv-SE`, `tr`, `uk`, `vi`, `zh-CN`,
`zh-TW`.

All catalogs have the same 650 keys as the `en.json` source (including `%{name}` placeholders).
At runtime, `src/i18n/index.ts` uses `expo-localization` to detect the device locale (with aliases
such as `in`→`id`, `iw`→`he`, `nb`/`nn`→`no`, plus region mapping for `pt-BR`/`pt-PT` and
`zh-CN`/`zh-TW`), then falls back to English when unrecognized.

Users can change the language at any time via **Me → Language & Currency → Language**. Changes are
applied immediately without a restart (external store + `useLocale()` hook), and the choice is
stored in AsyncStorage under the key `@obk-tasmota/locale/v1`. All UI text goes through `t()`;
`roomLabel()`, `weekdayLabel()`, and `iconLabel()` localize the display without changing stored data.

### ISO 4217 currency formatting

The app is no longer limited to Rupiah. **Me → Language & Currency → Currency** shows all
**166 ISO 4217 currencies**, searchable by code or localized name. The selected currency code is
stored as `preferences.currency` (optional; defaults to `IDR` for backward compatibility),
validated when importing backups/QR codes, and sanitized when loading configuration.

Number formatting uses `dinero.js` + `dinero.js/currencies` data for ISO minor units, then
`Intl.NumberFormat` with the selected language locale tag for symbols, decimals, and thousands
separators (supporting 0-decimal currencies such as JPY, 3-decimal currencies such as KWD, and
non-decimal currencies such as MGA/MRU; there is a string fallback when `Intl` is unavailable).
Per-kWh tariffs, device daily cost cards, and daily/monthly cost estimates on the detail screen use
the same formatter.

Backward compatibility with existing data is preserved:

- Stored default room names keep their canonical values (`Ruang Tamu`, `Kamar Tidur`, etc.) and are
  only translated when displayed.
- Schedule days remain stored as day codes (`0`–`6`), not translated text.
- Scenario and device icon/emoji keys do not change; UI labels are resolved through locale mappings.

### Crowdin synchronization via CI

Crowdin project: <https://crowdin.com/project/openbeken-tasmota-sdk> (ID `967639`), with source
language `en` and 30 target languages (31 catalogs bundled in the app in total). The file mapping is
in `crowdin.yml`:

```yaml
files:
  - source: /examples/react-native-app/src/i18n/locales/en.json
    translation: /examples/react-native-app/src/i18n/locales/%two_letters_code%.json
```

Workflow `.github/workflows/crowdin.yml` runs when `en.json`, `crowdin.yml`, or the workflow
changes on `main`, as well as on a daily schedule and via manual dispatch:

- Uploads `en.json` as the Crowdin source.
- Downloads the `id` target translation from Crowdin to `id.json` and opens/updates a PR on branch
  `l10n_crowdin_translations`. The other 29 language catalogs are currently Crowdin translation
  snapshots bundled in the repo; CI does not yet re-download all of them automatically.
- `workflow_dispatch` provides an `upload_translations` input to seed/upload the existing `id.json`
  to Crowdin before the next synchronization. For normal operations, leave this option off so
  translator changes in Crowdin are not overwritten by the older repo file.
- New keys for the language & currency selectors (`settings_general_*`, `settings_language_*`,
  `settings_currency_*`) have been added to `en.json` and all catalogs; their translations can be
  refined further through manual QA in Crowdin.

The CI workflow uses project ID `967639` and requires the GitHub Actions secret
`CROWDIN_PERSONAL_TOKEN`; **do not** commit tokens or `.env` files. The APK build (`android-apk.yml`)
does not fetch data directly from Crowdin during the build — the APK only bundles locale files already
committed to the repo. After a Crowdin translation PR is merged to `main`, the next APK build
automatically uses the latest catalogs.

## MQTT connection: direct TCP vs WebSocket

The app uses `mqtt.js` + the `obk-tasmota-sdk` SDK. In Android builds (APK/development build),
`mqtt://` and `mqtts://` use a native TCP adapter (`react-native-tcp-socket`) that sends raw MQTT
bytes directly to the broker port (1883/8883) without requiring a WebSocket listener on the broker.
The `ws://` / `wss://` protocols remain supported as a fallback.

| Environment | `mqtt://` / `mqtts://` (direct TCP) | `ws://` / `wss://` |
| --- | --- | --- |
| Release APK / development build | ✅ Supported | ✅ Supported |
| Expo Go | ❌ Native TCP module not available | ✅ Supported |

Because of this:

- For brokers that **only** expose TCP `1883` (common on Mosquitto/routers), use the **APK from
  GitHub Actions** or a development build (`npx expo run:android`), not Expo Go.
- If using Expo Go, the broker must have a WebSocket listener (`ws://IP:9001`), or run the
  development bridge from the repo root (`node examples/ws-bridge.mjs` with the bridge `.env`).
- The app shows a clear message if `mqtt://` is tried in Expo Go.

Example Mosquitto listener with TCP + WebSocket:

```conf
listener 1883
listener 9001
protocol websockets
allow_anonymous false
password_file /etc/mosquitto/passwd
```

## Initial configuration (optional, via `.env`)

All settings can be entered from the app. For development, copy `.env.example` to `.env`
(the `.env` file is git-ignored — **do not commit real credentials**):

```dotenv
EXPO_PUBLIC_MQTT_URL=mqtt://192.168.1.10:1883
EXPO_PUBLIC_MQTT_WS_URL=ws://192.168.1.10:9001
EXPO_PUBLIC_MQTT_USERNAME=
EXPO_PUBLIC_MQTT_PASSWORD=
```

- `EXPO_PUBLIC_MQTT_URL` (optional) sets the default TCP broker address. Leave it empty so
  onboarding automatically searches for a local broker.
- `EXPO_PUBLIC_MQTT_WS_URL` is used as a fallback when `EXPO_PUBLIC_MQTT_URL` is empty.
- `EXPO_PUBLIC_MQTT_USERNAME` / `EXPO_PUBLIC_MQTT_PASSWORD` set initial credentials; the auth modal
  still appears if the broker requests authentication.
- `EXPO_PUBLIC_*` variables are inlined by Expo at bundle time; restart Metro with `--clear` after
  changing `.env`. The CI APK does not include `.env`, so no broker credentials are present in the
  repo/artifact.

## Running locally

Prerequisites: Node.js **22+** (matching Expo 58), npm, and Android Studio/SDK if you want a local
native build. From the repo root:

```bash
npm ci
npm run build

cd examples/react-native-app
npm ci
npm run typecheck
npm run check:fdroid
```

- **Android development build (direct TCP):**
  ```bash
  npx expo prebuild --platform android --no-install
  npx expo run:android
  ```
  `expo prebuild` regenerates `android/` from the Expo template (including `android/app/build.gradle`).
  For a local signed release build, run `node scripts/configure-release-signing.mjs` after prebuild and
  provide `keystoreFile`, `keyAlias`, `storePassword`, and `keyPassword` as Gradle `-P` properties.
  F-Droid builds do not run that script; their metadata strips `signingConfig` lines so F-Droid signs
  the unsigned APK itself.
- **Expo Go (WebSocket `ws://` / `wss://` only):**
  ```bash
  npm start
  ```
  then scan the QR code with Expo Go.
- **Check the production bundle without Gradle:**
  ```bash
  npx expo export --platform android --output-dir /tmp/expo-export-app --clear
  ```

The `package.json` entry uses the dependency `"obk-tasmota-sdk": "file:../.."`, so after changing
the SDK `src/` run `npm run build` at the root (the app scripts already do this for `typecheck`/start).

## Onboarding flow & local data

1. On first launch, the app loads configuration from `AsyncStorage` and automatically tries a stored
   broker (if there is a `.env` default).
2. Without a broker, the user can open Discovery: the radar searches for local brokers, connects
   (asking for username/password only if the broker rejects anonymous access), then scans for
   devices.
3. Select a device → enter name, room, icon → **Done**. The device is stored locally and its status
   is monitored immediately.
4. Configuration (devices, scenes, schedules, automations, energy history, broker credentials) is
   stored only in the device's local storage. There is no built-in backend/cloud account.

### Schedules, timers, energy, and automation

- **Tasmota schedules** are written to the firmware's Timer memory (slots 1–16) via the SDK if the
  device supports it; schedules keep running on the device even when the app is closed. If writing
  fails, the schedule is stored locally as a fallback.
- **OpenBeken schedules** (and Tasmota schedules that failed to write to firmware) are stored and
  evaluated locally — they only run while the app is open/connected.
- **Countdown timers** are written to device firmware and keep running even when the app is closed.
  Tasmota uses `Rule` slots (1–3) + `RuleTimer` (1–8) with `Power1`/`Power2` commands; OpenBeken
  uses `addRepeatingEventID`/`cancelRepeatingEvent`. The app only displays the remaining time and
  notifies you if the device restarts (firmware timers are lost after a restart).
- **Energy kWh & cost** are read directly from the device counters, not accumulated from wattage in
  the app. OpenBeken is read from the `energycounter`, `energycounter_today`, `energycounter_yesterday`,
  `energycounter_2_days_ago`, and `energycounter_3_days_ago` topics (Wh values are converted to kWh;
  the “energy in kWh” flag is respected), with a fallback to `Status 8` (`ENERGY.ConsumptionTotal`
  and `ENERGY.Yesterday`). Tasmota uses `ENERGY.Total`, `Today`, and `Yesterday`, which are already
  in kWh. Values per date are overwritten when new data arrives; days without data are shown as `-`,
  not `0`. Daily history is only written when the device `Time` is valid (year ≥ 2024); daily data
  with an unsynchronized clock is skipped. Devices store `lastTotalKwh`/`lastSyncAt`; when the app is
  reopened after a long time, the total difference is shown as usage for one period and is not
  split evenly per day. A negative difference is treated as a counter reset (not displayed; the new
  total is stored). The optional electricity tariff in **Me → Home** is used for estimated
  daily/monthly costs per device. The VA power limit shows a warning when estimated monitored device
  usage reaches 80%; this figure is an estimate and not a replacement for an MCB.
- **Sunset** uses an estimated **18:00 local time** (not yet using an astronomy API).
- **Automation notifications** use a toast + local system notification (notification permission is
  requested when needed). The “completion detection” trigger monitors low power for several minutes
  and only runs while the app is open & connected; always-on monitoring requires a device rule or a
  small server next to the broker.

### Device clock synchronization (NTP)

So that OpenBeken/Tasmota daily counters roll over correctly at midnight and `Time` is valid for app
history, the app configures NTP automatically when a device connects (`attach`) or when the app
becomes active (`AppState active`) **if the device clock is not valid** (`Time` empty,
`0000-00-00...`, or year < 2024). Devices with a valid clock are left unchanged.

Commands sent automatically:

- OpenBeken: `startDriver NTP`, `ntp_setServer 192.168.80.1`, `ntp_timeZoneOfs 7`
- Tasmota: `NtpServer1 192.168.80.1`, `Timezone 7`

After sending the configuration, the app requests `Status 8` again to fetch the latest `Time` and
kWh. A failed configuration is not resent sooner than 30 seconds, and is only retried when the app
connects/becomes active. The default targets can be changed via `.env`:
`EXPO_PUBLIC_NTP_SERVER` (default `192.168.80.1`) and `EXPO_PUBLIC_NTP_TIMEZONE_OFFSET`
(default `7` for WIB).

To configure it manually in firmware:

OpenBeken — add to `autoexec.bat`:

```text
startDriver NTP
ntp_setServer 192.168.80.1
ntp_timeZoneOfs 7
```

Tasmota — send via the console:

```text
NtpServer1 192.168.80.1
Timezone 7
```

Replace `192.168.80.1` with your router/NTP server address and `7` with the timezone offset
(Indonesia WIB = `7`). Make sure that router/server actually serves NTP. Devices with `Time`
`0000-00-00...` or year < 2024 are skipped for daily history until their clock is synchronized.

## QR sharing & backup

- The **Me → Show Share QR** menu always shows a security warning first; the QR code is generated
  and displayed only after the user taps **Show QR**. The QR contains local configuration JSON:
  home name, **broker credentials**, device list, scenes, schedules, and automations.
- **Me → Backup → Restore** provides **Choose file** or **Scan QR**. The file/QR is validated,
  summarized, and only overwritten after confirmation; corrupted files do not change existing data.
  If the backup does not contain a broker password, the stored password is kept or the user is asked
  to enter it.
- **Me → Backup → Back up** creates a `rumah-YYYY-MM-DD.json` file (including energy history) for
  saving/sharing. The “Include broker password” toggle is off by default. The plain-text JSON tool
  (view, copy, paste) is in the collapsible **Advanced** section.
- ⚠️ **Security:** the QR always contains the broker username/password in plain text; backup files
  only contain the password if the toggle is enabled. Share only with people you trust, and use MQTT
  accounts with limited ACLs. For production, consider per-device credentials or a mediating backend.
- Credentials on the device can be read from the app's storage; do not use an admin/global broker
  account. Clear all local data via the Me menu if the device changes hands.

## Automatic APK build (GitHub Actions)

Workflow `.github/workflows/android-apk.yml` builds the Android APK automatically on GitHub Actions
without needing Gradle/Android SDK on your local machine. The workflow is triggered by pushes/PRs
that touch the app/SDK and can be run manually via **Actions → Android APK Example → Run workflow**.

- Artifact: **`obk-tasmota-example-apk`** contains `obk-tasmota-example-release.apk`.
- Download it via the Actions UI or:
  ```bash
  gh run download -n obk-tasmota-example-apk
  ```
- The workflow runs `npm ci` (which applies the expo-camera patch and removes prebuilt
  `local-maven-repo` directories), `npm run check:fdroid`, and typecheck; then prebuilds Android,
  restores the release signing config with `node scripts/configure-release-signing.mjs`, and builds
  the release APK from source (`expo.autolinking.android.buildFromSource: [".*"]`).
- The APK uses the release scheme (JS bundle embedded, no Metro required) and is signed with the
  CI-generated release keystore (or the configured release signing properties) — suitable for
  testing/sideloading, **not** for the Play Store. For public releases, provide your own production
  signing keystore via secrets/Gradle properties.
- The workflow uses Node 22, JDK 17, a cached Android SDK/CMake/NDK, npm cache, and Gradle build
  cache to make repeated builds faster.
- `.env` is not committed, so CI APKs are free of credentials; enter the broker details in the app
  on first launch or use QR/backup.

## F-Droid metadata & submission

Upstream metadata is committed at the repository root under `fastlane/metadata/android/en-US/`
(so F-Droid picks it up even though the Gradle build `subdir` is `android/app`):

- `title.txt`, `short_description.txt` (<80 characters, no trailing period), `full_description.txt`
- `changelogs/1.txt` (also copied to `11.txt` and `12.txt` for the ABI-split version codes)
- `images/icon.png` (512×512) and `images/phoneScreenshots/1.jpg`…`13.jpg` (1080×2340)

The F-Droid build recipe draft is stored at
[`../../fdroid/com.obktasmota.example.yml`](../../fdroid/com.obktasmota.example.yml). It builds two
ABI-split APKs from the `v1.0.0` tag:

- `armeabi-v7a` → versionCode `11` (`10 * 1 + 1`)
- `arm64-v8a` → versionCode `12` (`10 * 1 + 2`)

The recipe builds the root SDK (`npm ci && npm run build`), installs the app dependencies, runs
`expo prebuild`, patches Java 17 references to 21 for the F-Droid builder JDK, strips signing
configuration, injects ABI splits, and compiles all Expo native modules from patched source. To
submit it to the main F-Droid repository, fork `fdroiddata` on GitLab, copy the YAML file to
`metadata/com.obktasmota.example.yml`, update `CurrentVersionCode`/build blocks for future releases,
and open a merge request following the [F-Droid Quick Start Guide](https://f-droid.org/docs/Inclusion_How-To/).
No `.env`, token, or signing credential is part of the metadata or build recipe.

## Project structure

- `App.tsx` — state orchestration (hydrate/save, auto-connect, attach/detach, automation engine &
  timers, kWh sync from devices, energy period checkpointing, optimistic actions, toast, modals).
- `src/useTasmotaDevices.ts` — SDK hook: MQTT/TCP connection, attach/detach, optimistic toggle with
  a 5-second rollback, `Status 8` refresh on connect/AppState `active`, automatic NTP configuration
  for unsynchronized clocks, Tasmota/OpenBeken firmware timers.
- `src/notifications.ts` — permissions and local notifications backed by the local Expo module.
- `modules/local-notifications/` — Android native module using `NotificationManager`/`NotificationChannel`
  (no `expo-notifications`, Firebase, or GMS).
- `src/useWeather.ts` / `src/weather.ts` — coarse location via `react-native-get-location`, user
  coordinate lookup, and mapping Open-Meteo WMO weather codes to localized icons/labels.
- `src/qrDecode.ts` / `src/components/QrScannerModal.tsx` — camera preview/photo capture with
  `expo-camera` plus pure-JS QR decoding with `jsqr` + `jpeg-js` + `base64-js`.
- `patches/expo-camera+58.0.15.patch` — removes ML Kit/GMS barcode scanner from `expo-camera`.
- `scripts/apply-patches.mjs` — `postinstall` patch application and prebuilt AAR cleanup.
- `scripts/configure-release-signing.mjs` — restores release signing config after `expo prebuild`
  for CI/local release builds.
- `scripts/check-fdroid-compliance.mjs` — FOSS dependency, native source, permission, and Fastlane
  metadata/screenshot checks (`npm run check:fdroid`).
- `../../fastlane/metadata/android/en-US/` — F-Droid upstream listing metadata and screenshots at
  the repository root.
- `src/i18n/index.ts` / `src/i18n/locales/*.json` — 31-language catalogs, device locale resolver,
  active language store (`useLocale()`, `changeLocale()`, AsyncStorage persistence), and translation
  helpers.
- `src/currency.ts` — metadata for 166 ISO 4217 currencies via `dinero.js/currencies`, code
  validation, normalization, and localized currency names (`Intl.DisplayNames` with code fallback).
- `src/mqttTcp.ts` — fake-WebSocket adapter over native TCP, broker URL parsing, local broker probe
  (`findLocalBroker`).
- `src/screens/` — `HomeScreen`, `DetailScreen`, `AutomationScreen`, `SettingsScreen`.
- `src/components/` — `DiscoveryModal`, `AuthModal`, `Radar`, `FormModals`, `DeviceCard`,
  `PickerSheet`, `TabBar`, `GradientText`, `ui`.
- `src/theme.ts` — black/silver color tokens, silver gradients, radii (cards 24, inputs 16, pill
  buttons), spacing, and shadows.
- `src/icons.tsx` — Lucide icon mapping for scenarios (legacy emoji keys remain supported as stored
  data), devices, and weather. Emoji are no longer rendered as UI.
- `src/storage.ts` — configuration validation/sanitization (including `preferences.currency`), JSON
  backup, QR payloads.
- `src/metrics.ts` / `src/types.ts` / `src/format.ts` — `ENERGY` metric parsing, data types, display
  formatting, and `formatCurrency()` based on `dinero.js` + `Intl.NumberFormat`.
- `src/defaults.ts` — `EXPO_PUBLIC_*` reader.

## Testing notes

- `npm run typecheck` and `npx expo export --platform android` verify TypeScript and the Metro
  bundle.
- `npm run check:fdroid` runs the F-Droid compliance check (dependencies, native GMS/Firebase/ML Kit
  references, patched `expo-camera`, prebuilt `local-maven-repo` cleanup, permissions, autolinking
  `buildFromSource`, Fastlane metadata/changelogs, and screenshot dimensions).
- The TCP adapter (`mqttTcp.ts`) has been tested in Node against an Aedes broker for connect, publish,
  and subscribe.
- Native APK builds and runtime testing on real Android devices (including TCP module compatibility
  with the latest React Native architecture) are verified through the GitHub Actions workflow; there
  is no emulator/device in this development environment.
