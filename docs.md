# Referensi Perintah Tasmota & OpenBeken

Daftar lengkap perintah yang dikenali SDK ini, dihasilkan otomatis dari source code firmware
dan dokumentasi resmi Tasmota ([tasmota/docs — Commands](https://github.com/tasmota/docs/blob/master/docs/Commands.md)).

- **Tasmota** — 968 perintah (commit `6876b3a`, 2026-12-26); 537 punya dokumentasi resmi
- **OpenBeken** — 467 perintah (commit `e7b73ac`, 2026-12-24)
- **93 perintah umum** punya spesifikasi tipe + validasi parameter di SDK

Cara pakai di kode:

```ts
await d.run('Dimmer', 50);            // validasi nama + parameter + kirim (Tasmota)
await d.run('Power1', 'ON');          // ON/OFF/TOGGLE/0..4
await d.run('Timer1', '{"Time":"18:00","Action":1}');
await d.setChannel(1, 0);             // helper OpenBeken
await d.command('Status', 0);         // perintah apa pun tanpa validasi
searchCommands('energy', 'tasmota');  // cari nama perintah
validateTasmotaCommand('CT', 600);    // cek parameter tanpa mengirim -> pesan error
commandArgs('AddChannel');            // format argumen OpenBeken
```

> `d.run()` memvalidasi parameter perintah Tasmota yang ada di tabel **Perintah umum** di bawah
> (setelah `detect()` atau jika `firmware: 'tasmota'`). Payload kosong selalu valid karena berarti query status.
> Keberadaan perintah di katalog tidak menjamin firmware di perangkatmu memuatnya
> (tergantung build dan driver).

## Perintah umum Tasmota (tipe & validasi)

Dikelompokkan berdasarkan kategori pemakaian sehari-hari. Kolom **Nilai** menjelaskan arti parameter;
validator menolak nilai di luar rentang/format yang didokumentasikan.

### Power & Relay

| Perintah | Argumen | Nilai | Keterangan |
|---|---|---|---|
| `Backlog` | `<cmd1>; <cmd2>; ...` | Maksimal 30 perintah dipisah `;`. Backlog0 tanpa jeda, Backlog2/3 tanpa publish hasil. | Jalankan beberapa perintah berurutan. |
| `BlinkCount` | `0..32000` | 0 = blink sampai dibatalkan; 1..32000 = jumlah kedipan (default 10) | Jumlah kedipan untuk aksi blink. |
| `BlinkTime` | `2..3600` | Durasi dalam 0.1 detik (2 = 0.2 dtk) | Interval kedipan relay. |
| `Interlock` | `0 \| 1 <grup relay...>` | 0 = nonaktif; 1,2 3,4 = grup interlock (dipisah spasi) | Mode interlock relay (saling mengunci). |
| `Power<x>` | `ON \| OFF \| TOGGLE \| BLINK \| BLINKOFF \| 0..4` | 0/off/false = OFF, 1/on/true = ON, 2/toggle, 3/blink, 4/blinkoff; x = 0 (semua) atau 1..32 | Kontrol relay/power output. Tanpa argumen = baca status. |
| `PowerLock<x>` | `0 \| 1` | 0 = tidak terkunci (default), 1 = terkunci | Kunci status power agar tidak bisa diubah. |
| `PowerOnState` | `0..5 \| OFF \| ON \| TOGGLE` | 0=OFF saat boot, 1=ON, 2=TOGGLE, 3=state terakhir (default), 4=ON terkunci, 5=inverted PulseTime | Status power saat perangkat dinyalakan. |
| `PulseTime<x>` | `0 \| OFF \| 1..64900` | 0/OFF = nonaktif; 1..111 = 0.1 detik; 112..64900 = offset 100 + detik | Durasi relay ON otomatis kembali OFF. |

### Lampu & Warna

| Perintah | Argumen | Nilai | Keterangan |
|---|---|---|---|
| `Channel<x>` | `0..100 \| + \| -` | Persen kecerahan channel PWM (mode SetOption68) | Atur channel PWM individual. |
| `Color` | `r,g,b \| #RRGGBB[WW...] \| 1..12 \| + \| -` | r,g,b (0..255); hex #RRGGBB / #RRGGBBWW / #RRGGBBCWWW; 1..12 = preset warna; + / - = warna berikut/sebelumnya | Atur warna lampu RGB/RGBW. |
| `CT` | `153..500 \| + \| -` | 153 = paling dingin, 500 = paling hangat; + / - = langkah 34 | Suhu warna (mired). |
| `CTRange` | `<min>,<max>` | Rentang 153..500 mired (default 153,500) | Rentang kerja CT lampu. |
| `Dimmer` | `0..100 \| +n \| -n \| < \| > \| !` | 0..100 = persen; + / - = naik/turun (DimmerStep); &lt; / &gt; = min/maks; ! = stop fade | Atur kecerahan lampu. |
| `DimmerRange` | `<min>,<max>` | Rentang internal 0..255 | Batas bawah/atas output dimmer. |
| `DimmerStep` | `1..50` | Langkah untuk Dimmer + / - (default 10) | Besar langkah kecerahan. |
| `Fade` | `0 \| 1` | 0 = tanpa fade (default), 1 = aktif | Aktifkan efek fade. |
| `HSBColor` | `<hue>,<sat>,<bri>` | hue 0..360, saturation 0..100, brightness 0..100 | Atur warna dengan HSB. |
| `LedMask` | `0..65535 \| 0x0000..0xFFFF` | Bitmask relay yang mengontrol LED (default 0xFFFF) | Pilih relay yang memengaruhi LED. |
| `LedPower` | `0..2` | 0=OFF, 1=ON, 2=toggle | Kontrol LED power. |
| `LedState` | `0..8` | 0=mati, 1=status power (default), 2..7=indikator MQTT, 8=WiFi+MQTT terhubung | Perilaku LED status. |
| `PWM<x>` | `0..1023` | Nilai PWM channel (maks mengikuti PWMRange) | Atur output PWM channel. |
| `PWMFrequency` | `<freq> [, <channel>]` | 1 = reset 223Hz; 40..4000 (ESP82xx) / 2..50000 (ESP32) Hz | Frekuensi PWM. |
| `PWMRange` | `1 \| 255 \| 511 \| 1023` | 1 = reset ke 1023; 255/511/1023 = nilai maksimum | Rentang maksimum PWM. |
| `Scheme` | `0..13 \| + \| -` | 0 = warna tunggal, 1 = wakeup, 2..4 = siklus warna, 5 = clock, 6..13 = efek LED | Pilih efek/pola lampu. |
| `Speed` | `1..40 \| + \| -` | 1 = cepat, 40 = sangat lambat (0.5 detik per unit) | Kecepatan fade. |
| `White` | `0..100` | Kecerahan channel putih (persen) | Atur channel white pada lampu RGBW/CCT. |
| `WhiteBlend` | `0 \| 1` | 0 = nonaktif (default), 1 = aktif | Mode white blend. |

### Timer

| Perintah | Argumen | Nilai | Keterangan |
|---|---|---|---|
| `Timer<x>` | `0 \| 1..16 \| { JSON }` | 0 = hapus timer; 1..16 = salin dari timer lain; JSON = {Enable,Mode,Time,Window,Days,Repeat,Output,Action} | Atur timer ke-x (x = 1..16). |
| `Timers` | `0 \| 1 \| 2` | 0 = matikan semua, 1 = nyalakan semua, 2 = toggle | Aktif/nonaktifkan seluruh timer. |

### Rule & Variabel

| Perintah | Argumen | Nilai | Keterangan |
|---|---|---|---|
| `Event` | `<nama event>` | Memicu event rule, mis. Event Start | Jalankan event untuk memicu rule. |
| `Mem<x>` | `<string> \| "` | Simpan nilai string di flash; " = hapus | Variabel rule tersimpan (x = 1..16). |
| `Rule<x>` | `0..10 \| <definisi rule> \| +<rule> \| "` | 0=disable, 1=enable, 2=toggle, 4/5/6=one-shot off/on/toggle, 8/9/10=stop-on-error off/on/toggle; teks = definisi rule; " = hapus | Definisi dan kontrol Rule (x = 1..3, 0 = semua). |
| `RuleTimer<x>` | `0..65535` | Detik countdown; RuleTimer0 0 = stop & hapus semua timer | Timer countdown untuk rule (x = 0..8). |
| `Var<x>` | `<string> \| "` | Simpan nilai string; " = hapus | Variabel rule di memori (x = 1..16). |

### Energi & Power Monitoring

| Perintah | Argumen | Nilai | Keterangan |
|---|---|---|---|
| `AmpRes` | `0..3` | Jumlah desimal arus | Resolusi telemetri arus. |
| `CurrentHigh` | `0 \| <mA>` | 0 = nonaktif; batas atas arus (mA) | Threshold arus tinggi. |
| `CurrentLow` | `0 \| <mA>` | 0 = nonaktif; batas bawah arus (mA) | Threshold arus rendah. |
| `EnergyRes` | `0..5` | Jumlah desimal untuk nilai energi | Resolusi telemetri energi. |
| `MaxPower` | `0 \| <watt>` | 0 = nonaktif; &lt;watt&gt; = batas daya maksimum | Batas daya sebelum relay diputus. |
| `PowerDelta<x>` | `0..32000` | 0 = nonaktif; 1..100 = persen perubahan; 101..32000 = delta absolut (W) | Kirim telemetri saat daya berubah. |
| `PowerHigh` | `0 \| <watt>` | 0 = nonaktif; batas atas daya untuk memicu pesan | Threshold daya tinggi. |
| `PowerLow` | `0 \| <watt>` | 0 = nonaktif; batas bawah daya untuk memicu pesan | Threshold daya rendah. |
| `Status` | `0..13` | 0=semua, 1=parameter, 2=firmware, 3=logging, 4=memori, 5=network, 6=MQTT, 7=waktu, 8=sensor, 9=threshold, 10=sensor baru, 11=TelePeriod, 12=stack, 13=shutter | Minta laporan status perangkat. |
| `TelePeriod` | `0 \| 1 \| 10..3600` | 0 = nonaktif; 1 = reset ke default; 10..3600 = interval detik (default 300) | Periode kirim telemetri STATE/SENSOR. |
| `VoltageHigh` | `0 \| <volt>` | 0 = nonaktif; batas atas tegangan | Threshold tegangan tinggi. |
| `VoltageLow` | `0 \| <volt>` | 0 = nonaktif; batas bawah tegangan | Threshold tegangan rendah. |
| `VoltRes` | `0..3` | Jumlah desimal tegangan | Resolusi telemetri tegangan. |
| `WattRes` | `0..3` | Jumlah desimal daya | Resolusi telemetri daya. |

### Sensor

| Perintah | Argumen | Nilai | Keterangan |
|---|---|---|---|
| `FreqRes` | `0..3` | Jumlah desimal frekuensi | Resolusi telemetri frekuensi. |
| `GlobalHum` | `0.0..100.0` | Kelembapan global yang dipakai beberapa sensor | Set kelembapan global. |
| `GlobalTemp` | `-50.0..100.0` | Suhu global yang dipakai beberapa sensor | Set suhu global. |
| `HumOffset` | `-10.0..10.0` | Offset kalibrasi kelembapan (semua sensor) | Koreksi pembacaan kelembapan. |
| `HumRes` | `0..3` | Jumlah desimal kelembapan | Resolusi telemetri kelembapan. |
| `PressRes` | `0..3` | Jumlah desimal tekanan | Resolusi telemetri tekanan. |
| `SpeedUnit` | `1..6` | 1=m/s, 2=km/h, 3=kn, 4=mph, 5=ft/s, 6=yd/s | Satuan kecepatan angin. |
| `Sunrise` | `0..3` | 0=normal, 1=civil, 2=nautical, 3=astronomical | Jenis waktu sunrise/sunset. |
| `TempOffset` | `-12.6..12.6` | Offset kalibrasi suhu (semua sensor) | Koreksi pembacaan suhu. |
| `TempRes` | `0..3` | Jumlah desimal suhu | Resolusi telemetri suhu. |
| `WeightRes` | `0..3` | Jumlah desimal berat | Resolusi sensor berat/load cell. |

### MQTT

| Perintah | Argumen | Nilai | Keterangan |
|---|---|---|---|
| `ButtonRetain` | `0 \| 1` | 0 = nonaktif, 1 = retain pesan button | Retain pesan button. |
| `FullTopic` | `1 \| <format>` | 1 = reset default; mendukung %prefix%, %topic%, %hostname%, %id% | Format topik lengkap MQTT. |
| `GroupTopic<x>` | `1 \| <topic>` | 1 = reset default; &lt;topic&gt; = topic grup (butuh restart) | Topic grup untuk broadcast. |
| `InfoRetain` | `0 \| 1` | 0 = nonaktif, 1 = retain tele/INFO | Retain pesan INFO. |
| `MqttClient` | `1 \| <client id>` | 1 = reset default, &lt;id&gt; = client id (mendukung %06X) | Client ID MQTT (butuh restart). |
| `MqttHost` | `0 \| 1 \| <host/IP>` | 0 = kosongkan (mDNS), 1 = reset default, &lt;host&gt; = alamat broker (jangan pakai .local) | Alamat broker MQTT (butuh restart). |
| `MqttKeepAlive` | `1..100` | Interval keep-alive dalam detik (default 30) | Keep-alive MQTT. |
| `MqttLog` | `0..4` | 0=off, 1=error, 2=error+info, 3=+debug, 4=+more debug | Level log via MQTT. |
| `MqttPassword` | `0 \| 1 \| <password>` | 0 = kosongkan, 1 = reset default, &lt;password&gt; minimal 5 karakter | Password MQTT (butuh restart). |
| `MqttPort` | `1 \| 2..32766` | 1 = reset default, 2..32766 = port broker | Port broker MQTT (butuh restart). |
| `MqttRetry` | `10..32000` | Jeda retry koneksi dalam detik (default 10) | Interval reconnect MQTT. |
| `MqttTimeout` | `1..100` | Socket timeout dalam detik (default 4) | Timeout socket MQTT. |
| `MqttUser` | `0 \| 1 \| <username>` | 0 = kosongkan, 1 = reset default, &lt;username&gt; = user broker | Username MQTT (butuh restart). |
| `MqttWifiTimeout` | `100..20000` | Timeout koneksi WiFi-MQTT dalam milidetik (default 200) | Batas waktu tunggu koneksi. |
| `PowerRetain` | `0 \| 1 \| on \| off` | 0/off = nonaktif, 1/on = retain status power | Retain pesan status power. |
| `Prefix<x>` | `1 \| <prefix>` | x=1 cmnd, 2 stat, 3 tele; 1 = reset default | Prefix topic MQTT. |
| `Publish` | `<topic> [payload]` | Kirim MQTT ke topic bebas; Publish2 = retain, Publish3 = payload hex | Publish pesan MQTT. |
| `SensorRetain` | `0 \| 1` | 0 = nonaktif, 1 = retain tele/SENSOR | Retain pesan SENSOR. |
| `StateRetain` | `0 \| 1` | 0 = nonaktif, 1 = retain tele/STATE | Retain pesan STATE. |
| `StatusRetain` | `0 \| 1` | 0 = nonaktif, 1 = retain stat/STATUS | Retain pesan STATUS. |
| `SwitchRetain` | `0 \| 1` | 0 = nonaktif, 1 = retain pesan switch | Retain pesan switch. |
| `Topic` | `1 \| <topic>` | 1 = reset default; &lt;topic&gt; = topic perangkat (butuh restart) | Topic MQTT perangkat. |

### WiFi & Jaringan

| Perintah | Argumen | Nilai | Keterangan |
|---|---|---|---|
| `Ap` | `0 \| 1 \| 2` | 0 = pindah AP, 1 = AP1, 2 = AP2 | Pilih WiFi access point. |
| `BSSId<x>` | `0 \| 1 \| <MAC>` | x=1..2; 0 = kosongkan, 1 = reset default, MAC format 11:22:33:44:55:66 | BSSID WiFi AP&lt;x&gt; (butuh restart). |
| `DeepSleepTime` | `0 \| 11..86400` | 0 = nonaktif, 11..86400 = interval deep sleep (detik) | Interval deep sleep. |
| `Hostname` | `1 \| <hostname>` | 1 = reset default; maks 32 karakter, huruf/angka/tanda hubung | Hostname perangkat (butuh restart). |
| `IPAddress<x>` | `0.0.0.0 \| <IPv4>` | x=1 IP perangkat, 2 gateway, 3 subnet mask, 4 DNS, 5 DNS sekunder; 0.0.0.0 = DHCP | Alamat IP statis (ikuti dengan Restart 1). |
| `Password<x>` | `1 \| <password>` | x=1..2; 1 = reset default; password maks 64 karakter tanpa spasi/karakter khusus | Password WiFi AP&lt;x&gt; (butuh restart). |
| `Sleep` | `0 \| 1..250` | 0 = nonaktif, 1..250 = durasi sleep (ms), default 50 | Mode hemat daya. |
| `SSId<x>` | `0 \| 1 \| <ssid>` | x=1..2; 0 = kosongkan, 1 = reset default, &lt;ssid&gt; maks 32 karakter tanpa spasi/karakter khusus | Nama WiFi AP&lt;x&gt; (butuh restart). |
| `Wifi` | `0..4` | 0=off, 1=on (default), 2..4=mode 802.11b/bg/bgn (ESP8266) | Kontrol radio WiFi. |
| `WifiConfig` | `0..7` | 0=nonaktifkan manager, 1=SmartConfig, 2=WiFi Manager, 3=WPS, 4..7=mode lainnya (lihat docs) | Metode konfigurasi WiFi. |
| `WifiPower` | `0 \| 1 \| 2..20.5` | 0 = dinamis berdasarkan RSSI, 1 = reset default (17 dBm), angka = daya pancar dBm | Daya pancar WiFi. |
| `WiFiScan` | `1` | 1 = mulai scan jaringan (hasil dikirim sebagai JSON) | Scan WiFi sekitar. |

## Semua perintah Tasmota

968 perintah, dikelompokkan per huruf. Ringkasan diambil dari dokumentasi resmi Tasmota;
perintah tanpa ringkasan belum ada di halaman Commands resmi atau tidak cocok dengan katalog.

### A

- `AdcGpio` — ADC analog input tuning parameters, x is the gpio number and following 4 parameters are configration values for the type of sensor. &lt;param1&gt;, &lt;param2&gt;, &lt;param3&gt;, &lt;param4&gt; See… ([docs](https://tasmota.github.io/docs/Commands/#adcgpio))
- `AdcParam` — ADC deprecated old command for setting analog input tuning parameters. On ESP32 x is channel 1..8 &lt;sensor&gt;, &lt;param1&gt;, &lt;param2&gt;, &lt;param3&gt;, &lt;param4&gt; complete… ([docs](https://tasmota.github.io/docs/Commands/#adcparam))
- `Add` — &lt;value&gt; = add value to Var&lt;x&gt; (example) ([docs](https://tasmota.github.io/docs/Commands/#add))
- `AlexaCTRange` — Reduce the CT range from 153..500 to 200..380 to accommodate with Alexa range 0 = CT ranges from 153 to 500 (default) 1 = CT ranges from 200 to 380 (although you can still set in from 153 to 500) ([docs](https://tasmota.github.io/docs/Commands/#alexactrange))
- `Altitude` — -30000..30000 = altitude in meters. Also part of Location ([docs](https://tasmota.github.io/docs/Commands/#altitude))
- `AmpRes` — Current sensor resolution 0..3 = maximum number of decimal places ([docs](https://tasmota.github.io/docs/Commands/#ampres))
- `Ap` — 0 = switch to other Wi-Fi Access Point 1= select Wi-Fi Access Point 1 2= select Wi-Fi Access Point 2 ([docs](https://tasmota.github.io/docs/Commands/#ap))
- `ArtNet` — Start, On, or 1: Start ArtNet mode, listen to UDP port 6454 and force SetOption148 1 for autorun at restart Stop, Off or 0: Stop ArtNet mode, close UDP port and force SetOption148 0 to disable ArtNet… ([docs](https://tasmota.github.io/docs/Commands/#artnet))
- `ArtNetAutorun`
- `ArtNetConfig` — Example ArtNetConfig {"Rows":5, "Cols":5, "Offset":0, "Alternate":false, "Universe":0} There are two modes for ArtNet configuration: simple light or adressable leds. In simple Light mode, "cols" is… ([docs](https://tasmota.github.io/docs/Commands/#artnetconfig))

### B

- `Backlog` — List of commands to be executed in sequence separated by ; See Using Backlog for examples. ([docs](https://tasmota.github.io/docs/Commands/#backlog))
- `BatteryPercentage` — &lt;value&gt; 0..101 (default = 101= disabled) Set the current battery level as a percentage reported by STATE and STATUS11. This can be used to monitor e.g. in Home Automation" the battery lifetime.… ([docs](https://tasmota.github.io/docs/Commands/#batterypercentage))
- `Baudrate` — 1 = set hardware serial bridge to default baud rate of 115200 bps &lt;value&gt; = set baud rate. The set rate will be a multiple of 300. The maximum baud rate possible is 19,660,500. ([docs](https://tasmota.github.io/docs/Commands/#baudrate))
- `Bh1750MTime` — BH1750 Measurement Time value. x = BH1750 sensor number (1..2) 30..255 = set Measurement Time value. Not persistent after reboot. (default = 69) ([docs](https://tasmota.github.io/docs/Commands/#bh1750mtime))
- `Bh1750Resolution` — BH1750 resolution mode. x = BH1750 sensor number (1..2) 0..2 = choose sensor resolution (0 = high (default), 1 = high2, 2 = low) ([docs](https://tasmota.github.io/docs/Commands/#bh1750resolution))
- `BLEAddrFilter` — Set BLE Address type filter. BLEAddrFilter = show filter level BLEAddrFilter n = set BLE address type filter 0..3 - default 3. Ignores BLE address types &gt; filter value. Set 0 to ONLY see public… ([docs](https://tasmota.github.io/docs/Commands/#bleaddrfilter))
- `BLEAdv`
- `BLEAlias` — Set Alias names for devices. A device may be referred to by its alias in subsequent commands BLEAlias mac=alias mac=alias ... = set one or more aliases from devices. BLEAlias2 = clear all aliases. ([docs](https://tasmota.github.io/docs/Commands/#blealias))
- `BLEConnTimeout` — Set the connection timeout for new connections &lt;value&gt; = set timeout in seconds (default 15) ([docs](https://tasmota.github.io/docs/Commands/#bleconntimeout))
- `BLEDebug` — Set BLE debug log level - omit the parameter to display current setting BLEDebug0 &lt;loglevel&gt; = set log level for all messages (default 0 -&gt; off) BLEDebug1 &lt;loglevel&gt; = set log level… ([docs](https://tasmota.github.io/docs/Commands/#bledebug))
- `BLEDetails` — Display details about received adverts BLEDetails0 = disable showing of details. BLEDetails1 mac/alias = show the next advert from device mac/alias BLEDetails2 mac/alias = show all advert from device… ([docs](https://tasmota.github.io/docs/Commands/#bledetails))
- `BLEDevices` — Cause a list of known devices to be sent on MQTT, or Empty the list of known devices. BLEDevices0 = clear the known devices list. BLEDevices = Cause the known devices list to be published on… ([docs](https://tasmota.github.io/docs/Commands/#bledevices))
- `BLEEnableUnsaved`
- `BLEFilterNames`
- `BLEMaxAge` — Set the timeout for device adverts. BLEMaxAge n = set the devices timeout to n seconds. BLEMaxAge = display the device timeout. ([docs](https://tasmota.github.io/docs/Commands/#blemaxage))
- `BLEMinRssiLevel`
- `BLEMode` — Change the operational mode of the BLE driver. BLEMode0 = disable regular BLE scans. BLEMode1 = BLE scan on command only. BLEMode2 = regular BLE scanning (default). ([docs](https://tasmota.github.io/docs/Commands/#blemode))
- `BLEName` — Read or write the name of a BLE device. BLEName mac\|alias = read the name of a device using 1800/2A00. BLEName mac\|alias = write the name of a device using 1800/2A00 - many devices are read only. ([docs](https://tasmota.github.io/docs/Commands/#blename))
- `BLEOp` — Perform a simple active BLE operation (read/write/notify). see separate description in source code ([docs](https://tasmota.github.io/docs/Commands/#bleop))
- `BLEPair` — Authenticate and pair with a protected BLE device. BLEPair &lt;mac or blealias&gt; &lt;PIN&gt; = send the 6-digit PIN to pair with the device ([docs](https://tasmota.github.io/docs/Commands/#blepair))
- `BLEPeriod` — Set the period for publish of BLE data &lt;value&gt; = set interval in seconds ([docs](https://tasmota.github.io/docs/Commands/#bleperiod))
- `BLEScan` — Cause/Configure BLE a scan BLEScan0 0..1 = enable or disable Active scanning. (an active scan will gather extra data from devices, including name) BLEScan = Trigger a 20s scan now if in BLEMode1… ([docs](https://tasmota.github.io/docs/Commands/#blescan))
- `BlinkCount` — Number of relay toggles (blinks) (does not control the status LED) 0 = blink many times before restoring power state 1..32000 = set number of blinks (default = 10) ([docs](https://tasmota.github.io/docs/Commands/#blinkcount))
- `BlinkTime` — 2..3600 set duration, in 0.1 second increments, to blink aka toggle Power (does not control the status LED) ([docs](https://tasmota.github.io/docs/Commands/#blinktime))
- `BriPreset`
- `BrRestart` — Restart the Berry VM. read more... ([docs](https://tasmota.github.io/docs/Commands/#brrestart))
- `BSSId` — &lt;x&gt; = 1..2 &lt;value&gt; = set AP&lt;x&gt; Wi-Fi BSSID in format 11:22:33:44:55:66 and restart 1 = reset AP&lt;x&gt; Wi-Fi BSSID to firmware default (AP_BSSID1 or AP_BSSID2) and restart 0 =… ([docs](https://tasmota.github.io/docs/Commands/#bssid))
- `ButtonDebounce` — User control over button debounce timing 40..1000 = set button debounce time in milliseconds (default = 50) ([docs](https://tasmota.github.io/docs/Commands/#buttondebounce))
- `ButtonRetain` — 0 = disable use of MQTT retain flag (default) 1 = enable MQTT retain flag on button press ([docs](https://tasmota.github.io/docs/Commands/#buttonretain))
- `ButtonTopic` — &lt;value&gt; = set MQTT button topic 0 = disable use of MQTT button topic 1 = set MQTT button topic to device %topic% 2 = reset MQTT button topic to firmware default (MQTT_BUTTON_TOPIC) (default =… ([docs](https://tasmota.github.io/docs/Commands/#buttontopic))
- `BuzzerActive` — iFan03 Buzzer control 0 = disable Sonoff iFan03 buzzer (default) 1 = enable Sonoff iFan03 buzzer ([docs](https://tasmota.github.io/docs/Commands/#buzzeractive))
- `BuzzerPwm` — 0 = (default) 1 = use frequency output for buzzer pin instead of on/off signal, for piezo buzzers ([docs](https://tasmota.github.io/docs/Commands/#buzzerpwm))

### C

- `CalcRes` — Current calculation resolution 0..7 = set number of decimal places to be used for arithmetic expressions in rules, and the Add, Sub, Mult and Scale commands. ([docs](https://tasmota.github.io/docs/Commands/#calcres))
- `CanSend`
- `CCS811Baseline`
- `CCS811FWApp`
- `CCS811HW`
- `CfgDump`
- `CfgPeek`
- `CfgPoke`
- `CfgXor`
- `Channel` — 0..100 = set PWM channel dimmer value from 0 to 100% + = increase by 10 - = decrease by 10 When SetOption68 is set to 1 Channel&lt;x&gt; will follow Power&lt;x&gt; numbering with Relays first then… ([docs](https://tasmota.github.io/docs/Commands/#channel))
- `ChannelRemap` — Color remapping for led channels, also provides an option for allowing independent handling of RGB and white channels. Setting changes require a device reboot. 0 = disable 1..119 = according to this… ([docs](https://tasmota.github.io/docs/Commands/#channelremap))
- `ClientReset`
- `ClientSend`
- `ClimateModeSet` — Sets the climate mode 0 = Heating mode (default) 1 = Cooling mode ([docs](https://tasmota.github.io/docs/Commands/#climatemodeset))
- `Color` — x = 1..6 1 = Set color 2 = Set color adjusted to current Dimmer value 3 = Set clock seconds hand color (Scheme 5 only) 4 = Set clock minutes hand color (Scheme 5 only) 5 = Set clock hour hand color… ([docs](https://tasmota.github.io/docs/Commands/#color))
- `ControllerModeSet` — Sets the controller mode (used for thermostat in automatic mode) 0 = Hybrid controller (Predictive ramp-up controller and PI, default) 1 = PI controller 2 = Predictive ramp-up controller ([docs](https://tasmota.github.io/docs/Commands/#controllermodeset))
- `CORS`
- `CounterDebounce` — 0 = turn off counter debounce 1..32000 = set counter debounce time in milliseconds. ([docs](https://tasmota.github.io/docs/Commands/#counterdebounce))
- `CounterDebounceHigh` — 0 = turn off counter debounce high 1..32000 = set additonal debounce time for rising edge in milliseconds. CounterDebounceHigh is independent of CounterDebounce and is also checked before… ([docs](https://tasmota.github.io/docs/Commands/#counterdebouncehigh))
- `CounterDebounceLow` — 0 = turn off counter debounce low 1..32000 = set additonal debounce time for falling edge in milliseconds. CounterDebounceLow is independent of CounterDebounce and is also checked before… ([docs](https://tasmota.github.io/docs/Commands/#counterdebouncelow))
- `CounterType` — 0 = set Counter&lt;x&gt; as pulse Counter 1 = set Counter&lt;x&gt; as pulse Timer ([docs](https://tasmota.github.io/docs/Commands/#countertype))
- `CpuChk`
- `CpuFrequency`
- `CT` — 153..500 = set color temperature from 153 (cold) to 500 (warm) for CT lights + = increase CT value by 34 - = decrease CT value by 34 ([docs](https://tasmota.github.io/docs/Commands/#ct))
- `CTRange` — Specify CT range of the bulb. The slider will still allow to set CT from 153 to 500, but the rendering will be done within the new range. &lt;ct_min&gt;,&lt;ct_max&gt; = set color temperature from… ([docs](https://tasmota.github.io/docs/Commands/#ctrange))
- `CtrDutyCycleRead` — Returns the duty cycle of the controller 0..100 = value in % ([docs](https://tasmota.github.io/docs/Commands/#ctrdutycycleread))
- `CurrentCal` — &lt;value&gt; 1000..32000 (default = 3500) Set calibration offset ry Allows finer calibration for energy monitoring devices ([docs](https://tasmota.github.io/docs/Commands/#currentcal))
- `CurrentHigh` — 0 = disable current high threshold (default) &lt;value&gt; = set current high threshold value in milliamps ([docs](https://tasmota.github.io/docs/Commands/#currenthigh))
- `CurrentLow` — 0 = disable current low threshold (default) &lt;value&gt; = set current low threshold value in milliamps ([docs](https://tasmota.github.io/docs/Commands/#currentlow))
- `CurrentSet` — &lt;value&gt; = calibrate current to target value in mA x = 1 or 2 indicating phase ([docs](https://tasmota.github.io/docs/Commands/#currentset))

### D

- `DaliBind`
- `DaliBS`
- `DaliChannels`
- `DaliDevice`
- `DaliDeviceScan`
- `DaliDimmer`
- `DaliGear`
- `DaliGroup`
- `DaliGroupSliders`
- `DaliLight`
- `DaliPower`
- `DaliQuery`
- `DaliRetry`
- `DaliScan`
- `DaliSend`
- `DaliTarget`
- `DeepSleepTime` — Time to enter deep sleep mode 0 = disable deep sleep mode (default) 11..86400 = set deep sleep mode time period in seconds ([docs](https://tasmota.github.io/docs/Commands/#deepsleeptime))
- `Delay` — 2..3600 = set a delay between two backlog commands with 0.1 second increment -1 = increments to the next second tick 1 = increments with default intercommand delay of 200ms (changeable with… ([docs](https://tasmota.github.io/docs/Commands/#delay))
- `DevGroupName` — 0 = clear device group &lt;x&gt; name and restart &lt;value&gt; = set device group &lt;x&gt; name and restart. If a device group name is not set for a group, the MQTT group topic (GroupTopic) is used… ([docs](https://tasmota.github.io/docs/Commands/#devgroupname))
- `DevGroupSend` — &lt;item&gt; = &lt;value&gt;[ ...] = send an update to device group &lt;x&gt;. The device group name must have been previously set with DevGroupName&lt;x&gt;. Multiple item/value pairs can be… ([docs](https://tasmota.github.io/docs/Commands/#devgroupsend))
- `DevGroupShare` — &lt;in&gt;,&lt;out&gt; = set incoming and outgoing shared items (default = 0xffffffff,0xffffffff) &lt;in&gt; and &lt;out&gt; are bit masks where each mask is the sum of the values for the categories… ([docs](https://tasmota.github.io/docs/Commands/#devgroupshare))
- `DevGroupStatus` — Show the status of device group &lt;x&gt; including a list of the currently known members. ([docs](https://tasmota.github.io/docs/Commands/#devgroupstatus))
- `DevGroupTie` — &lt;relay&gt; = Tie the relay to the device group &lt;x&gt;. Only applies when option 88 is enabled. ([docs](https://tasmota.github.io/docs/Commands/#devgrouptie))
- `DeviceName` — Device name displayed in the webUI and used for HA autodiscovery. &lt;value&gt; = set device name (default = FriendlyName1 value) ([docs](https://tasmota.github.io/docs/Commands/#devicename))
- `DhtDelay` — &lt;low_delay&gt;,&lt;high_delay&gt; = set delay for sensor &lt;x&gt; 1 = reset sensor &lt;x&gt; to default ([docs](https://tasmota.github.io/docs/Commands/#dhtdelay))
- `DiagnosticModeSet` — Enables/disables the diagnostics flag 0 = Diagnostics disabled 1 = Diagnostics enabled (default) ([docs](https://tasmota.github.io/docs/Commands/#diagnosticmodeset))
- `Dimmer` — 0..100 = set dimmer value from 0 to 100% + = increase by DimmerStep value (default = 10) +step = increase by step value - = decrease by DimmerStep value (default =10) -step = decrease by step Use of… ([docs](https://tasmota.github.io/docs/Commands/#dimmer))
- `DimmerRange` — Change dimming range. &lt;dimmerMin&gt;,&lt;dimmerMax&gt; = set the internal dimming range from minimum to maximum value (0..255, 0..255) Does not change Dimmer command behavior ([docs](https://tasmota.github.io/docs/Commands/#dimmerrange))
- `DimmerStep` — 1..50 - set Dimmer +/- step value. (default =10) ([docs](https://tasmota.github.io/docs/Commands/#dimmerstep))
- `DiscoverButton`
- `DiscoverOff`
- `DiscoverSwitch`
- `DisplayAddress` — 0..255 Set display module address ([docs](https://tasmota.github.io/docs/Commands/#displayaddress))
- `DisplayBatch`
- `DisplayBlinkrate`
- `DisplayChar` — &lt;slot&gt; &lt;b0&gt;,&lt;b1&gt;,&lt;b2&gt;,&lt;b3&gt;,&lt;b4&gt;,&lt;b5&gt;,&lt;b6&gt; Define a custom 5x7 character in CGRAM for HD44780 LCDs (requires #define USE_DISPLAY_LCD_CHARS) &lt;slot&gt;… ([docs](https://tasmota.github.io/docs/Commands/#displaychar))
- `DisplayClear` — Clears the display. See TM163x or TM1650 for details. ([docs](https://tasmota.github.io/docs/Commands/#displayclear))
- `DisplayClock` — Displays a clock. 1 = displays a clock in 12-hour format. 2 = displays a clock in 24-hour format. 0 = turns off the clock and clears the display See TM163x or TM1650 for details. ([docs](https://tasmota.github.io/docs/Commands/#displayclock))
- `DisplayCols` — 1..44 Set number of display columns (for display modes&gt;0) ([docs](https://tasmota.github.io/docs/Commands/#displaycols))
- `DisplayDimmer` — 0 = Turn the display off 1..100 = Set display luminosity (only on 8x8 Dot-Matrix displays) 13..100 maps to 1..7 levels of brightness for TM1637, TM1638 and MAX7219 or TM1650 seven-segment display… ([docs](https://tasmota.github.io/docs/Commands/#displaydimmer))
- `DisplayFloat` — num[, position[, precision[, length[, alignment]]]] Clears and then displays float (with decimal point). precision can be 0 to NUM_DIGITS (default), length can be 1 to NUM_DIGITS (4 or 6), position… ([docs](https://tasmota.github.io/docs/Commands/#displayfloat))
- `DisplayFloatNC` — num[, position[, precision[, length[, alignment]]]] Displays float (with decimal point) as above, but without clearing first. Usage same as above. See TM163x or TM1650 for details. ([docs](https://tasmota.github.io/docs/Commands/#displayfloatnc))
- `DisplayFont` — Specify the current font 0 use classic GFX font 1 = 12 2 = 24 3 = 8 (opt) 7 use RA8876 internal font ([docs](https://tasmota.github.io/docs/Commands/#displayfont))
- `DisplayHeight` — Specify the display height in pixels (SSD1306 only) ([docs](https://tasmota.github.io/docs/Commands/#displayheight))
- `DisplayInvert` — 1 - Invert display where implemented. More info... ([docs](https://tasmota.github.io/docs/Commands/#displayinvert))
- `DisplayLevel` — 0..100 Display a horizontal bar graph. See TM163x or TM1650 for details. ([docs](https://tasmota.github.io/docs/Commands/#displaylevel))
- `DisplayMode` — 0..5 Set to display predefined content according to display type 0..3 for TM1637, TM1638 and MAX7219 or TM1650 seven-segment display modules ([docs](https://tasmota.github.io/docs/Commands/#displaymode))
- `DisplayModel` — Set display model: 1 = I2C LCD Display (default addresses 0x27, 0x3F) 2 = SSD1306 OLED 128x32/128x64/68x48 (default I2C addresses 0x3C, 0x3D) 3 = HT16K33 8x8 Dot-Matrix 4 = ILI9341 TFT LCD 5 = 2.9… ([docs](https://tasmota.github.io/docs/Commands/#displaymodel))
- `DisplayNumber` — num [, position[, leading_zeros[, length]]] Clears and then displays number num without decimal. leading zeros can be 1 or 0 (default), length can be 1 to NUM_DIGITS (4 or 6), position can be 0… ([docs](https://tasmota.github.io/docs/Commands/#displaynumber))
- `DisplayNumberNC` — num [, position[, leading_zeros[, length]]] Display integer number as above, but without clearing first. Usage is same as above. See TM163x or TM1650 for details. ([docs](https://tasmota.github.io/docs/Commands/#displaynumbernc))
- `DisplayRaw` — position, length, num1 [, num2[, num3[, num4[, ...upto NUM_DIGITS numbers]]...] Takes upto NUM_DIGITS comma-separated integers (0-255) and displays raw segments. length can be 1 to NUM_DIGITS (4 or… ([docs](https://tasmota.github.io/docs/Commands/#displayraw))
- `DisplayRefresh` — 1..7 Set time in seconds to update predefined content when using DisplayMode ≠ 0 ([docs](https://tasmota.github.io/docs/Commands/#displayrefresh))
- `Displayreinit`
- `DisplayRotate` — Set rotation angle 0 = 0° 1 = 90° 2 = 180° 3 = 270° ([docs](https://tasmota.github.io/docs/Commands/#displayrotate))
- `DisplayRows` — 1..32 Set number of display rows (for display modes&gt;0) ([docs](https://tasmota.github.io/docs/Commands/#displayrows))
- `DisplayScrollDelay` — 0..15 Sets the speed of text scroll. Smaller delay implies faster scrolling. See TM163x or TM1650 for details. ([docs](https://tasmota.github.io/docs/Commands/#displayscrolldelay))
- `DisplayScrollText` — text [, num_iterations] Displays scrolling text, upto 50 characters. If num_iterations is not specified, it scrolls indefinitely, until another Display- command is issued. Optionally, specifying… ([docs](https://tasmota.github.io/docs/Commands/#displayscrolltext))
- `DisplaySevensegText`
- `DisplaySevensegTextNC`
- `DisplaySize` — 1..4 Set display scale-up size (SSD1306 and ILI9341 only) ([docs](https://tasmota.github.io/docs/Commands/#displaysize))
- `DisplayText` — &lt;value&gt; = See DisplayText use For TM1637, TM1638 and MAX7219 or TM1650, see below ([docs](https://tasmota.github.io/docs/Commands/#displaytext))
- `DisplayTextNC` — text[, position[, length]] Clears first, then displays text. Usage is same as above. See TM163x or TM1650 for details. ([docs](https://tasmota.github.io/docs/Commands/#displaytextnc))
- `DisplayType` — Select display sub-modules. More info... For usage of this command with TM163x or TM1650, see TM163x or TM1650 for details. ([docs](https://tasmota.github.io/docs/Commands/#displaytype))
- `DisplayWidth` — Specify the display width in pixels (SSD1306 only) -or- Specify number of digits in TM163x seven-segment display module ([docs](https://tasmota.github.io/docs/Commands/#displaywidth))
- `DnsTimeout`
- `Driver` — [TBC] for PCA9685 ([docs](https://tasmota.github.io/docs/Commands/#driver15))
- `DrvText`
- `DS18Alias` — List DS18x20 sensors with full IDs &lt;sensor ID&gt;,&lt;n&gt; = set sensor alias (number) &lt;sensor ID&gt;,0 = remove alias ([docs](https://tasmota.github.io/docs/Commands/#ds18alias))
- `DS18Rescan`
- `DS18RetryRead`
- `DspLine` — For POWR3 Elite and THR3 Elite &lt;index&gt;,&lt;unit&gt;,&lt;index&gt;,&lt;unit&gt;,... = select message(s) on display ([docs](https://tasmota.github.io/docs/Commands/#dspline))
- `DspSpeed` — For POWR3 Elite and THR3 Elite 2..127 = control message rotation speed on display ([docs](https://tasmota.github.io/docs/Commands/#dspspeed))
- `DspTest`
- `DzIdx` — Show Domoticz Relay idx &lt;x&gt; (x = 1..4) 0 = disable use of Relay idx &lt;x&gt; (default) &lt;value&gt; = Show Relay idx &lt;x&gt; ([docs](https://tasmota.github.io/docs/Commands/#dzidx))
- `DzKeyIdx` — Show Domoticz Key idx &lt;x&gt; (x = 1..4) 0 = disable use of Key idx &lt;x&gt; (default) &lt;value&gt; = Show Key idx &lt;x&gt; (to use enable ButtonTopic) ([docs](https://tasmota.github.io/docs/Commands/#dzkeyidx))
- `DzSend` — send values or state to Domoticz &lt;index&gt;,&lt;value1(;value2)\|state&gt; ([docs](https://tasmota.github.io/docs/Commands/#dzsend))
- `DzSensorIdx` — Show Domoticz Sensor idx &lt;x&gt; (x = 1..5) 0 = disable use of Sensor idx &lt;x&gt; (default) &lt;value&gt; = Show Sensor idx &lt;x&gt; ([docs](https://tasmota.github.io/docs/Commands/#dzsensoridx))
- `DzSwitchIdx` — Show Domoticz Switch idx &lt;x&gt; (x = 1..4) 0 = disable use of Switch idx &lt;x&gt; (default) &lt;value&gt; = Show Switch idx &lt;x&gt; (to use enable SwitchTopic) ([docs](https://tasmota.github.io/docs/Commands/#dzswitchidx))
- `DzUpdateTimer` — Show current update timer value in seconds 0 = disable sending interim Domoticz status (default) 1..3600 = send status to Domoticz in defined intervals ([docs](https://tasmota.github.io/docs/Commands/#dzupdatetimer))

### E

- `Emulation` — 0 = disable emulation (default) 1 = enable Belkin WeMo emulation for Alexa 2 = enable Hue Bridge emulation for Alexa 3 = enable Shelly Gen2 Pro 2PM emulation (ESP32 only, requires #define… ([docs](https://tasmota.github.io/docs/Commands/#emulation))
- `EnableOutputSet` — Enables or disables the physical output 0 = Output disabled 1 = Output enabled (default) ([docs](https://tasmota.github.io/docs/Commands/#enableoutputset))
- `EnergyCols`
- `EnergyConfig`
- `EnergyDisplay`
- `EnergyExport` — Export energy values &lt;x&gt; = meter number (default is 1) ([docs](https://tasmota.github.io/docs/Commands/#energyexport))
- `EnergyExportActive` — ADE7880 only! Set/reset energy active values &lt;x&gt; = meter number (default is 1) ([docs](https://tasmota.github.io/docs/Commands/#energyexportactive))
- `EnergyRes` — Energy sensor resolution 0..5 = maximum number of decimal places ([docs](https://tasmota.github.io/docs/Commands/#energyres))
- `EnergyToday` — Get or set Energy Today values, parameters: &lt;x&gt; = meter number (default is 1) &lt;value&gt; = set new value in Wh, 0 for reset &lt;time&gt; = 0..4294967295 set StartTotalTime time as epoch… ([docs](https://tasmota.github.io/docs/Commands/#energytoday))
- `EnergyTotal` — Get or set Energy Total values, parameters: &lt;x&gt; = meter number (default is 1) &lt;value&gt; = set new value in Wh, 0 for reset &lt;time&gt; = 0..4294967295 set StartTotalTime time as epoch… ([docs](https://tasmota.github.io/docs/Commands/#energytotal))
- `EnergyUsage` — Set energy usage values, parameters: &lt;value&gt; = set energy usage value, 0 for reset ([docs](https://tasmota.github.io/docs/Commands/#energyusage))
- `EnergyYesterday` — Get or set Energy Yesterday values, parameters: &lt;x&gt; = meter number (default is 1) &lt;value&gt; = set new value in Wh, 0 for reset &lt;time&gt; = 0..4294967295 set StartTotalTime time as epoch… ([docs](https://tasmota.github.io/docs/Commands/#energyyesterday))
- `EthAddress` — 0..31 = PHYxx address ([docs](https://tasmota.github.io/docs/Commands/#ethaddress))
- `EthClockMode` — Ethernet clock mode, used only by RMII PHYs (not SPI). 0 = ETH_CLOCK_GPIO0_IN 1 = ETH_CLOCK_GPIO0_OUT 2 = ETH_CLOCK_GPIO16_OUT 3 = ETH_CLOCK_GPIO17_OUT (default) ([docs](https://tasmota.github.io/docs/Commands/#ethclockmode))
- `EthDNSServer` — Set DNS servers IP addresses Due to a limitation of the underlying LwIP library, only 2 DNS servers are supported. These are shared among all interfaces, including WiFi/Ethernet, IPv4/IPv6. ([docs](https://tasmota.github.io/docs/Commands/#ethdnsserver))
- `Ethernet` — Only for ESP32 boards with additional LAN chip 0 = disable Ethernet 1 = enable Ethernet (default) ([docs](https://tasmota.github.io/docs/Commands/#ethernet))
- `EthGateway` — Set gateway IP address ([docs](https://tasmota.github.io/docs/Commands/#ethgateway))
- `EthIPAddress` — Set device Ethernet IP address (for Wi-Fi, see IpAddress) - 0.0.0.0 = use dynamic IP address (DHCP) - XXX.XXX.XXX.XXX = set static IP address Follow any IP configuration commands with restart 1 to… ([docs](https://tasmota.github.io/docs/Commands/#ethipaddress))
- `EthSpiFreq` — 0 = default (20 MHz) (default) 1..63 = clock in MHz, rounded to the nearest clock the SoC can produce (e.g. 26 gives 26.7 MHz) SPI clock for SPI Ethernet PHYs (DM9051, W5500, KSZ8851), since… ([docs](https://tasmota.github.io/docs/Commands/#ethspifreq))
- `EthSubnetmask` — Set subnet mask ([docs](https://tasmota.github.io/docs/Commands/#ethsubnetmask))
- `EthType` — Ethernet type. 0 = ETH_PHY_LAN8720 (default) 1 = ETH_PHY_TLK110 2 = ETH_PHY_RTL8201 3 = ETH_PHY_DP83848 4 = ETH_PHY_DM9051 (SPI) 5 = ETH_PHY_KSZ8081 6= ETH_PHY_KSZ8041 7 = ETH_PHY_JL1101 8 =… ([docs](https://tasmota.github.io/docs/Commands/#ethtype))
- `Event` — Execute an event to trigger a rule as documented ([docs](https://tasmota.github.io/docs/Commands/#event))
- `Exception`
- `ExsChLock`
- `ExsDimm`
- `ExsDimms`
- `ExsDimmTbl`
- `ExsDimmVal`
- `ExsState`

### F

- `Fade` — 0 = do not use fade (default) 1 = use fade See also SetOption91 ([docs](https://tasmota.github.io/docs/Commands/#fade))
- `FanSpeed` — Fan speed control (iFan02/iFan03 only) 0 = turn fan OFF 1..3 = set fan speed + = increase fan speed - = decrease fan speed ([docs](https://tasmota.github.io/docs/Commands/#fanspeed))
- `FileDownload` — Download a file over MQTT in chunks with MD5 check. Start a session with a JSON payload, then repeat FileDownload without parameters until the reply contains Md5. Read more...… ([docs](https://tasmota.github.io/docs/Commands/#filedownload))
- `FileLog` — Enable logging to filesystem using up to 16 rotating log files of 100kB (#define FILE_LOG_SIZE 100) 0 = disable file logging (default) 1 = show only error messages 2 = show error and info messages 3… ([docs](https://tasmota.github.io/docs/Commands/#filelog))
- `FileUpload` — Upload a file over MQTT in chunks with MD5 check. Start a session with a JSON payload, send the data chunks, finish with the MD5. Read more...… ([docs](https://tasmota.github.io/docs/Commands/#fileupload))
- `FlashDump`
- `FlashMode`
- `FN`
- `FpCount`
- `FpDelete`
- `FpEnroll`
- `FramErase`
- `FramInfo`
- `FramRead`
- `FramReadFormat`
- `FramReadString`
- `FramWrite`
- `FramWriteString`
- `FreeMem`
- `FreqRes` — Frequency sensor resolution 0..3 = maximum number of decimal places ([docs](https://tasmota.github.io/docs/Commands/#freqres))
- `FrequencyCal`
- `FrequencySet` — &lt;value&gt; = calibrate frequency to a target value in Hz ([docs](https://tasmota.github.io/docs/Commands/#frequencyset))
- `FriendlyName` — 1 = Reset friendly name to firmware default &lt;value&gt; = set friendly name (32 char limit) ([docs](https://tasmota.github.io/docs/Commands/#friendlyname))
- `FullTopic` — 1 = reset MQTT fulltopic to firmware default (MQTT_FULLTOPIC) and restart &lt;value&gt; = set MQTT fulltopic and restart. Use of optional %prefix%, %topic%, %hostname%, and %id% substitution tokens… ([docs](https://tasmota.github.io/docs/Commands/#fulltopic))

### G

- `GaugePercent`
- `GaugeSet`
- `GaugeZero`
- `GlobalHum` — 0.0..100.0 = Set global Humidity for some Sensors that uses global Humidity. ([docs](https://tasmota.github.io/docs/Commands/#globalhum))
- `GlobalPress` — 1..250 = select Global Pressure source indexed from teleperiod occurrence data. ([docs](https://tasmota.github.io/docs/Commands/#globalpress2))
- `GlobalTemp` — -50.0..100.0 = Set global Temperature for some Sensors that uses global temperature. ([docs](https://tasmota.github.io/docs/Commands/#globaltemp))
- `GM861Dump`
- `GM861Reset`
- `GM861Save`
- `GM861Zone`
- `GPIO` — Show current component assignments of the Module's configurable GPIO 255 / All Show component assignments for all the devices available GPIO ([docs](https://tasmota.github.io/docs/Commands/#gpio))
- `GPIORead` — Perform a digitalRead on each configured GPIO to show input state ([docs](https://tasmota.github.io/docs/Commands/#gpioread))
- `GPIOs` — Show list of available components by name and index 255 / All Show list of all components by name and index ([docs](https://tasmota.github.io/docs/Commands/#gpios))
- `GroupTopic` — 1 = reset MQTT group &lt;x&gt; topic to firmware default (MQTT_GRPTOPIC) and restart &lt;value&gt; = set MQTT group &lt;x&gt; topic and restart ([docs](https://tasmota.github.io/docs/Commands/#grouptopic))
- `GVPort`
- `GVSampling`
- `GVUrl`
- `GVViewer`

### H

- `HdmiAddr`
- `HdmiSend`
- `HdmiSendRaw`
- `HdmiType`
- `Help`
- `historiquechanged`
- `historiquefull`
- `historiquelimit`
- `historiquenoraw`
- `historiqueskip`
- `historiquestandard`
- `historiquestats`
- `HM10AT` — &lt;command&gt; = send AT commands to HM-10. See list ([docs](https://tasmota.github.io/docs/Commands/#hm10at))
- `HM10Auto` — &lt;value&gt; = start an automatic discovery scan with an interval of &lt;value&gt; seconds to receive data in BLE advertisements periodically. This is an active scan and it should be used only if… ([docs](https://tasmota.github.io/docs/Commands/#hm10auto))
- `HM10Baud` — Show ESP8266 serial interface baudrate (Not HM-10 baudrate) &lt;value&gt; = set baudrate ([docs](https://tasmota.github.io/docs/Commands/#hm10baud))
- `HM10Beacon`
- `HM10Block`
- `HM10Option`
- `HM10Page`
- `HM10Period` — Show interval in seconds between sensor read cycles. Set to TelePeriod value at boot. \|&lt;value&gt; = set interval in seconds ([docs](https://tasmota.github.io/docs/Commands/#hm10period))
- `HM10Scan` — Start a new device discovery scan ([docs](https://tasmota.github.io/docs/Commands/#hm10scan))
- `HM10Time` — &lt;n&gt; = set time time of a LYWSD02 only sensor to Tasmota UTC time and time zone. &lt;n&gt; is the sensor number in order of discovery starting with 0 (topmost sensor in the webUI list). ([docs](https://tasmota.github.io/docs/Commands/#hm10time))
- `HostedLoad`
- `HostedOta`
- `Hostname` — 1 = reset hostname to MQTT_TOPIC-&lt;4digits&gt; and restart &lt;value&gt; = set hostname (32 char limit) and restart. If hostname contains % it will be reset to the default instead. See FAQ for… ([docs](https://tasmota.github.io/docs/Commands/#hostname))
- `HotPlug`
- `HSBColor` — &lt;hue&gt;,&lt;sat&gt;,&lt;bri&gt; = set color by hue, saturation and brightness ([docs](https://tasmota.github.io/docs/Commands/#hsbcolor))
- `HumOffset` — -10.0..10.0 = Set calibration offset value for reported humidity telemetry This setting affects all humidity sensors on the device. ([docs](https://tasmota.github.io/docs/Commands/#humoffset))
- `HumRes` — Humidity sensor resolution 0..3 = maximum number of decimal places ([docs](https://tasmota.github.io/docs/Commands/#humres))
- `HwDump` — ESP32&lt;x&gt; only, requires #define USE_HWDUMP Dump to the log the full hardware configuration of GPIO pads (IO_MUX, GPIO matrix routing, pulls, drive strength, levels) and peripherals (LEDC, RMT,… ([docs](https://tasmota.github.io/docs/Commands/#hwdump))

### I

- `I2CClock`
- `I2CDriver` — Enable / Disable I2C sensor drivers. Read more... ([docs](https://tasmota.github.io/docs/Commands/#i2cdriver))
- `I2CRead`
- `I2CScan` — Scan I2C bus and show addresses for found devices ([docs](https://tasmota.github.io/docs/Commands/#i2cscan))
- `I2CStretch`
- `I2CWrite`
- `I2SBridge`
- `I2SConfig`
- `I2SGain`
- `I2SLoop`
- `I2SMic`
- `I2SPause`
- `I2SPlay`
- `I2SRec`
- `I2SRtttl`
- `I2SSay`
- `I2SStop`
- `I2SStream`
- `I2STime`
- `I2SWR`
- `IBEACONclear` — Clears the list of iBeacon devices ([docs](https://tasmota.github.io/docs/Commands/#ibeaconclear))
- `IBEACONonlyaliased` — Shows or sets OnlyAliased for the iBeacon driver IBeaconOnlyAliased = Get current state IBeaconOnlyAliased 0 = enable iBeacon to hear ALL BLE devices IBeaconOnlyAliased 1 = enable iBeacon to hear… ([docs](https://tasmota.github.io/docs/Commands/#ibeacononlyaliased))
- `IBEACONperiod` — Displays or sets the period at which iBeacon data will be published. IBeaconPeriod = Get current interval (defaults to 10) IBeaconPeriod &lt;sec&gt; = Interval in seconds ([docs](https://tasmota.github.io/docs/Commands/#ibeaconperiod))
- `IBEACONtimeout` — Displays or sets the timeout after which iBeacon devices are automatically expunged from the iBeacon device list. IBeaconTimeout = Get current timeout (defaults to 30) IBeaconTimeout &lt;sec&gt; =… ([docs](https://tasmota.github.io/docs/Commands/#ibeacontimeout))
- `If`
- `IfxBucket` — &lt;value&gt; = set Influxdb V2 and bucket name ([docs](https://tasmota.github.io/docs/Commands/#ifxbucket))
- `IfxDatabase` — &lt;value&gt; = set Influxdb V1 and database name ([docs](https://tasmota.github.io/docs/Commands/#ifxdatabase))
- `IfxFeed`
- `IfxHost` — hostname or ip.address = set Influxdb host name or IP address (default to http access) https://hostname or https://ip.address = set https access (requires to set IfxPort 443) ([docs](https://tasmota.github.io/docs/Commands/#ifxhost))
- `IfxLog`
- `IfxOrg` — &lt;value&gt; = set Influxdb V2 and organization ([docs](https://tasmota.github.io/docs/Commands/#ifxorg))
- `IfxPassword` — &lt;value&gt; = set Influxdb V1 and password ([docs](https://tasmota.github.io/docs/Commands/#ifxpassword))
- `IfxPeriod` — &lt;value&gt; = 0 = use Teleperiod value as publication interval (default) 10..3600 = set a different publication interval Even when IfxPeriod 0 is used, publication is not necessarily performed at… ([docs](https://tasmota.github.io/docs/Commands/#ifxperiod))
- `IfxPort` — &lt;value&gt; = set Influxdb port (default to 8086). For https, port must be set to 443. ([docs](https://tasmota.github.io/docs/Commands/#ifxport))
- `IfxRP` — &lt;value&gt; = set Influxdb retention policy (optional) If blank, default is used as defined by the InfluxDB service. Retention policy must exist in InfluxDB, otherwise http post will fail. ([docs](https://tasmota.github.io/docs/Commands/#ifxrp))
- `IfxSensor` — Set Influxdb sensor logging 0 = off 1 = on ([docs](https://tasmota.github.io/docs/Commands/#ifxsensor))
- `IfxToken` — &lt;value&gt; = set Influxdb V2 and token ([docs](https://tasmota.github.io/docs/Commands/#ifxtoken))
- `IfxUser` — &lt;value&gt; = set Influxdb V1 and userid ([docs](https://tasmota.github.io/docs/Commands/#ifxuser))
- `IgnoreBeacon`
- `IgnoreChan`
- `IgnoreKey`
- `IgnoreMjyd2s`
- `IgnoreNlight`
- `IgnorePage`
- `IgnoreScan`
- `IgnoreUse`
- `Info`
- `InfoRetain` — 0 = disable use of info MQTT retain flag (default) 1 = enable MQTT retain flag on message tele/%topic%/INFO&lt;x&gt; ([docs](https://tasmota.github.io/docs/Commands/#inforetain))
- `InputSwitchSet` — Sets the number of the input used in case in manual control &lt;1..4&gt; = Number of the input (default 1) ([docs](https://tasmota.github.io/docs/Commands/#inputswitchset))
- `InputSwitchUse` — Switch to decide if the input shall be used to automatically switch to manual mode and assign it to the output (useful if using a serially connected wall thermostat) 0 = Input not used (default) 1 =… ([docs](https://tasmota.github.io/docs/Commands/#inputswitchuse))
- `Interlock` — Relay interlock mode and group selection. 0 = disable relay interlock for all relays (i.e., each relay is self-locking) (default) 1 = set interlock mode for selected relays Add up to 8 relays in 1 to… ([docs](https://tasmota.github.io/docs/Commands/#interlock))
- `IPAddress` — Set networking IP (XXX.XXX.XXX.XXX) addresses IPAddress1 to set device IP address - 0.0.0.0 to use dynamic IP address (DHCP) - XXX.XXX.XXX.XXX to set static IP addressIPAddress2 to set gateway IP… ([docs](https://tasmota.github.io/docs/Commands/#ipaddress))
- `IRHVAC` — Send HVAC IR remote control code as JSON payload IRHVAC {"Vendor":"Mitsubishi_Heavy_152", "Power":"On","Mode":"Hot","FanSpeed":3,"Temp":22.5} "Protocol" or "Vendor" (select one of the following):… ([docs](https://tasmota.github.io/docs/Commands/#irhvac))
- `IRSend` — Send an IR remote control code as a decimal or hexadecimal string in a JSON payload. In order to send IR data, you must configure at least one of the free device GPIOs as IRSend (8). GPIO01 nor… ([docs](https://tasmota.github.io/docs/Commands/#irsend))

### J

- `Json` — Input any command as valid JSON {&lt;Tasmota commands&gt;} example: cmnd/tasmota/json {"HSBColor":"360,100,100","Scheme": 1,"Dimmer": 10,"CT": 220} ([docs](https://tasmota.github.io/docs/Commands/#json))
- `JsonPP`

### K

- `KeeloqSendButton`
- `KeeloqSendRaw`
- `KeeloqSet`
- `Knx_CB` — Return the amount of Group Address to Receive Data/Commands configured ([docs](https://tasmota.github.io/docs/Commands/#knx_cb))
- `Knx_Enabled` — Status of KNX Communications 0 = set to Disable 1 = set to Enable ([docs](https://tasmota.github.io/docs/Commands/#knx_enabled))
- `Knx_Enhanced` — Status of Enhanced mode for KNX Communications 0 = set to Disable 1 = set to Enable ([docs](https://tasmota.github.io/docs/Commands/#knx_enhanced))
- `Knx_GA` — Return the amount of Group Address to Send Data/Commands configured ([docs](https://tasmota.github.io/docs/Commands/#knx_ga))
- `Knx_PA` — KNX Physical Address 0.0.0 = address not set x.x.x = set the device address (example 1.1.0) ([docs](https://tasmota.github.io/docs/Commands/#knx_pa))
- `KnxTx_Byte` — &lt;value&gt; = send 8 bits unsigned integer value (DPT 5) using slot &lt;x&gt; set in KNX Menu at KNX_TX ([docs](https://tasmota.github.io/docs/Commands/#knxtx_byte))
- `KnxTx_Cmnd` — 0 or 1 = send 1 bit command using slot &lt;x&gt; set in KNX Menu at KNX_TX ([docs](https://tasmota.github.io/docs/Commands/#knxtx_cmnd))
- `KnxTx_Double` — &lt;value&gt; = send 32 bits float value (DPT 14) using slot &lt;x&gt; set in KNX Menu at KNX_TX ([docs](https://tasmota.github.io/docs/Commands/#knxtx_double))
- `KnxTx_Float` — &lt;value&gt; = send 16 bits float value (DPT 9) using slot &lt;x&gt; set in KNX Menu at KNX_TX ([docs](https://tasmota.github.io/docs/Commands/#knxtx_float))
- `KnxTx_Scene` — &lt;value&gt; = send scene number to the GA set in KNX Menu ([docs](https://tasmota.github.io/docs/Commands/#knxtx_scene))
- `KnxTx_Val` — &lt;value&gt; = Alias for KnxTx_Double, send 32 float value (DPT 14) using slot &lt;x&gt; set in KNX Menu at KNX_TX ([docs](https://tasmota.github.io/docs/Commands/#knxtx_val))

### L

- `L1MusicSync` — Only for Sonoff L1 (Lite) and Spider Z LED controllers &lt;power,sensitivity,speed&gt; power = 0 - off, 1 - on, 2 - toggle sensitivity = 1..10 (default: 5) speed = 1..100 (default: 50) Can be used… ([docs](https://tasmota.github.io/docs/Commands/#l1musicsync))
- `Latitude` — &lt;value&gt; = set latitude in decimal degrees format, e.g. -33.893681. Also part of Location ([docs](https://tasmota.github.io/docs/Commands/#latitude))
- `LD2402_AutoGain`
- `LD2402_AutoUpdate`
- `LD2402_Follow`
- `LD2402_Help`
- `LD2402_Mode`
- `LD2402_ReRead`
- `LD2402_Save`
- `LD2402_SetCommon`
- `LD2402_SetMicro`
- `LD2402_SetMotion`
- `LD2402_Status`
- `LD2410Duration`
- `LD2410EngineeringEnd`
- `LD2410EngineeringStart`
- `LD2410Get`
- `LD2410MovingSens`
- `LD2410S_AutoUpdate`
- `LD2410S_Follow`
- `LD2410S_Help`
- `LD2410S_Out_Mode`
- `LD2410S_Parameters`
- `LD2410S_ReRead`
- `LD2410S_SetCommon`
- `LD2410S_SetHold`
- `LD2410S_SetTrigger`
- `LD2410StaticSens`
- `Ldo`
- `Led` — #RRGGBB = set hex color value where &lt;x&gt; is the pixel number of the LED. A blank-delimited list of colors sets multiple successive pixels. (applies only to addressable LEDs) ([docs](https://tasmota.github.io/docs/Commands/#led))
- `LedMask` — Set a bitmask#Masking_bits_to_1) specifying which relays control the LED indicator. Read more... &lt;bitmask&gt; = bitwise value representing each relay. Values may be entered as either hexadecimal… ([docs](https://tasmota.github.io/docs/Commands/#ledmask))
- `LedPower` — LED power state as on or off 0 = turn LED OFF and set LedState 0 1 = turn LED ON and set LedState 8 2 = toggle LED and set LedState 0 (Use Backlog LedPower 0; SetOption31 1 to disable LED even when… ([docs](https://tasmota.github.io/docs/Commands/#ledpower))
- `LedPwmMode` — Control status LED light mode (x = 0..4) 0 = digital on/off mode (default) 1 = PWM mode 2 = toggle between modes ([docs](https://tasmota.github.io/docs/Commands/#ledpwmmode))
- `LedPwmOff` — 0..255 = set LED brightness when OFF ([docs](https://tasmota.github.io/docs/Commands/#ledpwmoff))
- `LedPwmOn` — 0..255 = set LED brightness when ON ([docs](https://tasmota.github.io/docs/Commands/#ledpwmon))
- `LedState` — Manage LED state 0 = disable use of LED as much as possible 1 = show power state on LED (LED on when power on) (default) (inverted for Sonoff Touch/T1) 2 = show MQTT subscriptions as a LED blink 3 =… ([docs](https://tasmota.github.io/docs/Commands/#ledstate))
- `LedTable` — 0 = do not use LED gamma correction (default «6.5.0.9) 1 = use gamma correction (default »6.5.0.9) ([docs](https://tasmota.github.io/docs/Commands/#ledtable))
- `Location` — Show global anchor (Latitude, Longitude, Altitude) and local pose x,y,z = set local position (in meters when LocationScale is 3) x,y,z,alpha,beta,gamma = set local position and orientation in degrees ([docs](https://tasmota.github.io/docs/Commands/#location))
- `LocationClear` — Clear the local pose ([docs](https://tasmota.github.io/docs/Commands/#locationclear))
- `LocationRot` — alpha,beta,gamma = set orientation in degrees (yaw, pitch, roll in Z-Y-X order) ([docs](https://tasmota.github.io/docs/Commands/#locationrot))
- `LocationScale` — 0..6 = number of decimals for the local position (default 3 = millimeters). The position is kept when the scale changes. ([docs](https://tasmota.github.io/docs/Commands/#locationscale))
- `LogHost` — 1 = reset syslog host to firmware default (SYS_LOG_HOST) &lt;value&gt; = set syslog host ([docs](https://tasmota.github.io/docs/Commands/#loghost))
- `LogPort` — 1 = reset syslog port to firmware default (SYS_LOG_PORT) 2..32766 = set syslog port ([docs](https://tasmota.github.io/docs/Commands/#logport))
- `Longitude` — &lt;value&gt; = set longitude in decimal degrees format, e.g. 18.619954. Also part of Location ([docs](https://tasmota.github.io/docs/Commands/#longitude))
- `LoRaCommand`
- `LoRaConfig`
- `LoRaInit`
- `LoRaOption`
- `LoRaSend`
- `LoRaWanAppKey`
- `LoRaWanBridge`
- `LoRaWanDecoder`
- `LoRaWanName`
- `LoRaWanNode`
- `LoRaWanSend`

### M

- `MagicSwitchPulse`
- `MagicSwitchWindow`
- `Marbella`
- `MaxEnergy`
- `MaxEnergyStart`
- `MaxPower` — 0 = disable use maximum power monitoring &lt;value&gt; = set maximum allowed power in watts ([docs](https://tasmota.github.io/docs/Commands/#maxpower))
- `MaxPowerHold` — 1 = set default time to 10 seconds to stay over MaxPower before power off &lt;value&gt; = set time in seconds to stay over MaxPower before power off ([docs](https://tasmota.github.io/docs/Commands/#maxpowerhold))
- `MaxPowerWindow` — 1 = set default time to 30 seconds to stay power off before re-applying power up to 5 times &lt;value&gt; = set time in seconds to stay power off before re-applying power up to 5 times ([docs](https://tasmota.github.io/docs/Commands/#maxpowerwindow))
- `Mcp41NvWiper`
- `Mcp41Reset`
- `Mcp41Tcon`
- `Mcp41Wiper`
- `Mem` — Manage up to 16 variables stored on flash (x = 1..16) Mem returns all current values. Mem&lt;x&gt; returns the variable's current value. &lt;value&gt; = store a string value in a variable " = clear… ([docs](https://tasmota.github.io/docs/Commands/#mem))
- `MemDump`
- `MeshBroker`
- `MeshChannel`
- `MeshInterval`
- `MeshNode`
- `MeshPeer`
- `MI32Battery` — Trigger an active read of battery values. MI32Battery = request the driver read the battery from all sensors which have active battery read requirements. ([docs](https://tasmota.github.io/docs/Commands/#mi32battery))
- `MI32Block` — Block or unblock a sensor device. MI32Block = list blocked devices by mac. MI32Block &lt;mac or blealias&gt; = Block one mac/alias. ([docs](https://tasmota.github.io/docs/Commands/#mi32block))
- `MI32Key` — Add a decryption key. MI32Key hexkey = add a 44 character decryption key to the keys list. ([docs](https://tasmota.github.io/docs/Commands/#mi32key))
- `MI32Keys` — Add one or more decryption keys by mac or alias. MI32Keys = list keys. MI32Keys &lt;mac or blealias&gt;=&lt;bind_key&gt; &lt;mac or blealias&gt;=&lt;bind_key&gt; ... = add keys for MAC or ble_alias.… ([docs](https://tasmota.github.io/docs/Commands/#mi32keys))
- `MI32Option` — Set driver options at runtime x=0 - 0 -&gt; sends only recently received sensor data, 1 -&gt; aggregates all recent sensors data types x=1 - 0 -&gt; shows full sensor data at TELEPERIOD, 1 -&gt;… ([docs](https://tasmota.github.io/docs/Commands/#mi32option))
- `MI32Page` — Display/Set the sensors per page in the web view. MI32page = show sensors per page. MI32page n = Set sensors per page to n. ([docs](https://tasmota.github.io/docs/Commands/#mi32page))
- `MI32Period` — Display/Set the active scan and tele period for the MI32 driver. MI32Period = display the period in seconds. MI32Period n = Set the MI driver active read and tele period to n seconds. ([docs](https://tasmota.github.io/docs/Commands/#mi32period))
- `MI32Time` — Send the current system time of Tasmota to the specified BLE device. MI32Time &lt;mac or blealias or slot&gt; ([docs](https://tasmota.github.io/docs/Commands/#mi32time))
- `MI32Topic` — Topic to be used with Mi32Option6 &gt; 0 (default to tasmota_ble) ([docs](https://tasmota.github.io/docs/Commands/#mi32topic))
- `MI32Unit` — Toggle the temperature unit (Celsius / Fahrenheit) on the screen of the specified BLE device. MI32Unit &lt;mac or blealias or slot&gt; ([docs](https://tasmota.github.io/docs/Commands/#mi32unit))
- `ModbusBaudrate`
- `ModbusSend`
- `ModbusSerialConfig`
- `ModbusSerialTimeout`
- `ModbusTCPConnect`
- `ModbusTCPMqtt`
- `ModbusTCPStart`
- `Module` — Displays active module by name and index &lt;value&gt; = switch to module &lt;value&gt; and restart 0 = switch to defined template and restart ([docs](https://tasmota.github.io/docs/Commands/#module))
- `ModuleAddress` — Set the address of a PZEM module 1..3 = the last octet of the PZEM-004T serial address &lt;address&gt; = the last octet of the address on MODBUS PZEM energy monitoring modules Prior to setting the… ([docs](https://tasmota.github.io/docs/Commands/#moduleaddress))
- `Modules` — Show available modules by name and index ([docs](https://tasmota.github.io/docs/Commands/#modules))
- `MotorMIS` — 1,2,4,8,16 Set micro stepping increment - 1/1 (full steps) to 1/16 (default = 1) ([docs](https://tasmota.github.io/docs/Commands/#motormis))
- `MotorMove` — integer Move the motor the given number of steps (positive values: clockwise, negative values: counterclockwise) ([docs](https://tasmota.github.io/docs/Commands/#motormove))
- `MotorRotate` — integer Rotate the motor the given number of degrees (positive values: clockwise, negative values: counterclockwise) ([docs](https://tasmota.github.io/docs/Commands/#motorrotate))
- `MotorRPM` — 1..300 Set revolutions per minute (default = 30) ([docs](https://tasmota.github.io/docs/Commands/#motorrpm))
- `MotorSPR` — integer Set the number of steps the given motor needs for one revolution (default = 200) This is dependent on the type of motor and micro stepping. Most common motors are 1.8° per step. ([docs](https://tasmota.github.io/docs/Commands/#motorspr))
- `MotorTurn` — float Spin the motor the given number of turns (positive values: clockwise, negative values: counterclockwise) ([docs](https://tasmota.github.io/docs/Commands/#motorturn))
- `MqttClient` — 1 = reset MQTT client to firmware config (MQTT_CLIENT_ID) and restart &lt;value&gt; = set MQTT client and restart. You can use the %06X substitution token to replace with last six characters of MAC… ([docs](https://tasmota.github.io/docs/Commands/#mqttclient))
- `MqttDetachRelay`
- `MqttFingerprint` — TLS needs to be enabled in firmware for this command &lt;value&gt; = set current fingerprint as 20 space separated bytes (59 chars max) ([docs](https://tasmota.github.io/docs/Commands/#mqttfingerprint))
- `MqttHost` — 0 = clear MQTT host field and allow mDNS to find MQTT host 1 = reset MQTT host to firmware default (MQTT_HOST) and restart &lt;value&gt; = set MQTT host and restart (do NOT use .local) ([docs](https://tasmota.github.io/docs/Commands/#mqtthost))
- `MqttJSONOnly`
- `MqttKeepAlive` — 1..100 = set MQTT Keep Alive timer (default = 30) ([docs](https://tasmota.github.io/docs/Commands/#mqttkeepalive))
- `MqttLog` — 0 = disable logging via MQTT (default) 1 = show only error messages 2 = show error and info messages 3 = show error, info and debug messages 4 = show error, info and more debug messages ([docs](https://tasmota.github.io/docs/Commands/#mqttlog))
- `MqttNoRetain`
- `MqttPassword` — 0 = clear MQTT password 1 = reset MQTT password to firmware default (MQTT_PASS) and restart &lt;value&gt; = set MQTT password and restart (min 5 chars) ([docs](https://tasmota.github.io/docs/Commands/#mqttpassword))
- `MqttPort` — 1 = reset MQTT port to firmware default (MQTT_PORT) and restart &lt;value&gt; = set MQTT port between 2 and 32766 and restart ([docs](https://tasmota.github.io/docs/Commands/#mqttport))
- `MqttRetry` — 10..32000 = set MQTT connection retry timer in seconds (default = 10) ([docs](https://tasmota.github.io/docs/Commands/#mqttretry))
- `MqttTimeout` — 1..100 = set MQTT socket timeout (default = 4) ([docs](https://tasmota.github.io/docs/Commands/#mqtttimeout))
- `MqttTLS`
- `MqttTLSFingerprint`
- `MqttUser` — 0 = clear MQTT user name 1 = reset MQTT user name to firmware default (MQTT_USER) and restart &lt;value&gt; = set MQTT user name and restart ([docs](https://tasmota.github.io/docs/Commands/#mqttuser))
- `MqttWifiTimeout` — 100..20000 = set MQTT Wi-Fi connection timeout in milliseconds (default = 200) ([docs](https://tasmota.github.io/docs/Commands/#mqttwifitimeout))
- `Mult` — &lt;value&gt; = multiply value to Var&lt;x&gt; (example) ([docs](https://tasmota.github.io/docs/Commands/#mult))
- `MultiPWM` — Multi-channel PWM instead of a single light 0 = Treat PWM as a single light (default) 1 = Treat PWM as separate channels. In this mode, use Power&lt;x&gt; to turn lights on and off, and… ([docs](https://tasmota.github.io/docs/Commands/#multipwm))

### N

- `NPBit` — &lt;addr&gt; &lt;bit&gt;( &lt;data&gt;) Read/Write a single bit from device 16-bit register (addr = 0..0x06FF, bit = 0..15, data = 0\|1). Read if &lt;data&gt; is omitted, otherwise set single bit ([docs](https://tasmota.github.io/docs/Commands/#npbit))
- `NPBitL` — &lt;addr&gt; &lt;bit&gt;( &lt;data&gt;) Read/Write a single bit from device 32-bit register (addr = 0..0x06FF, bit = 0..31, data = 0\|1). Read if &lt;data&gt; is omitted, otherwise set single bit ([docs](https://tasmota.github.io/docs/Commands/#npbitl))
- `NPBoost` — &lt;mode&gt; Set hydrolysis/electrolysis boost mode (mode = 0..2 or OFF, ON, REDOX): - 0 or OFF - Boost off disables the boost mode - 1 or ON - Boost on enables the boost mode independent of the… ([docs](https://tasmota.github.io/docs/Commands/#npboost))
- `NPChlorine` — &lt;setpoint&gt; Set chlorine set point in ppm (setpoint = 0..10) Note: The command is only available if the free chlorine probe detector is installed. ([docs](https://tasmota.github.io/docs/Commands/#npchlorine))
- `NPCLRes` — &lt;resolution&gt; Set number of decimal places in results for CL value (resolution = 0..3). ([docs](https://tasmota.github.io/docs/Commands/#npclres))
- `NPControl` — Show information about system controls. ([docs](https://tasmota.github.io/docs/Commands/#npcontrol))
- `NPEscape` — Clears possible errors (like pump exceeded time etc.) ([docs](https://tasmota.github.io/docs/Commands/#npescape))
- `NPExec` — Take over changes without writing to EEPROM. This command is necessary e. g. on changes in Installer page (addr 0x0400..0x04EE). ([docs](https://tasmota.github.io/docs/Commands/#npexec))
- `NPFiltration` — &lt;state&gt;( &lt;speed&gt;) Set manual filtration (state = 0 or 1, speed = 1..3): - 0 - manual turn filtration pump off - 1 - manual turn filtration pump onOptional set filtration &lt;speed&gt;… ([docs](https://tasmota.github.io/docs/Commands/#npfiltration))
- `NPFiltrationmode` — &lt;mode&gt; Set filtration mode (mode = 0..4 or 13): - 0 - MANUAL allows to turn the filtration (and all other systems that depend on it) on and off - 1 - AUTO allows filtering to be turned on and… ([docs](https://tasmota.github.io/docs/Commands/#npfiltrationmode))
- `NPFiltrationspeed` — &lt;speed&gt; Set manual filtration speed (speed = 1..3): - 1 - Low - 2 - Mid - 3 - HighNote: The command is only available if filtration speed control is configured. ([docs](https://tasmota.github.io/docs/Commands/#npfiltrationspeed))
- `NPgPerh`
- `NPHydrolysis` — &lt;level&gt;( %) Set hydrolysis/electrolysis level: - 0..100 in % for systems configured to % - 0..&lt;max&gt; in g/h for systems configured to g/h (&lt;max&gt; depends on the value of the… ([docs](https://tasmota.github.io/docs/Commands/#nphydrolysis))
- `NPIonization` — &lt;level&gt; Set ionization target production level (level = 0..&lt;max&gt;, the upper limit &lt;max&gt; may vary depending on the MBF_PAR_ION_NOM register) Note: The command is only available if… ([docs](https://tasmota.github.io/docs/Commands/#npionization))
- `NPIONRes` — &lt;resolution&gt; Set number of decimal places in results for ION value (resolution = 0..3). ([docs](https://tasmota.github.io/docs/Commands/#npionres))
- `NPLight` — &lt;state&gt;( &lt;delay&gt;) Set light (state = 0..4, delay = 5..100 in 1/10 sec): - 0 - manual turn light off - 1 - manual turn light on - 2 - manual toggle light - 3 - switch light into auto mode… ([docs](https://tasmota.github.io/docs/Commands/#nplight))
- `NPOnError` — &lt;repeat&gt; Set the number of retries for Modbus read/write commands errors (repeat = 0..10): - 0 - disable auto-repeat on read/write error - 1..10 - repeat commands n times until ok ([docs](https://tasmota.github.io/docs/Commands/#nponerror))
- `NPpH` — &lt;ph&gt; Set pH upper limit (ph = 0..14) - alias for NPpHMax Note: The command is only available if the pH module is installed. ([docs](https://tasmota.github.io/docs/Commands/#npph))
- `NPpHMax` — &lt;ph&gt; Set pH upper limit (ph = 0..14) Note: The command is only available if the pH module is installed. ([docs](https://tasmota.github.io/docs/Commands/#npphmax))
- `NPpHMin` — &lt;ph&gt; Set pH lower limit (ph = 0..14) Note: The command is only available if the pH module is installed. ([docs](https://tasmota.github.io/docs/Commands/#npphmin))
- `NPPHRes` — &lt;resolution&gt; Set number of decimal places in results for PH value (resolution = 0..3). ([docs](https://tasmota.github.io/docs/Commands/#npphres))
- `NPRead` — &lt;addr&gt;( &lt;cnt&gt;) Read device 16-bit register (addr = 0..0x06FF, cnt = 1..30). &lt;cnt&gt; = 1 if omitted ([docs](https://tasmota.github.io/docs/Commands/#npread))
- `NPReadL` — &lt;addr&gt;( &lt;cnt&gt;) Read device 32-bit register (addr = 0..0x06FF, cnt = 1..15). &lt;cnt&gt; = 1 if omitted ([docs](https://tasmota.github.io/docs/Commands/#npreadl))
- `NPReadLSB` — &lt;addr&gt;( &lt;cnt&gt;) Read device LSB of 16-bit register (addr = 0..0x06FF, cnt = 1..30). &lt;cnt&gt; = 1 if omitted ([docs](https://tasmota.github.io/docs/Commands/#npreadlsb))
- `NPReadMSB` — &lt;addr&gt;( &lt;cnt&gt;) Read device MSB of 16-bit register (addr = 0..0x06FF, cnt = 1..30). &lt;cnt&gt; = 1 if omitted ([docs](https://tasmota.github.io/docs/Commands/#npreadmsb))
- `NPRedox` — &lt;setpoint&gt; Set redox set point in mV (setpoint = 0..1000) Note: The command is only available if the redox module is installed. ([docs](https://tasmota.github.io/docs/Commands/#npredox))
- `NPResult` — &lt;format&gt; Set addr/data result format for read/write commands (format = 0\|1): - 0 - output decimal numbers - 1 - output hexadecimal strings, this is the default ([docs](https://tasmota.github.io/docs/Commands/#npresult))
- `NPSave` — Write data permanently into EEPROM. During the EEPROM write procedure the NeoPool device may be unresponsive to MODBUS requests, this process always takes less than 1 second. Since this process is… ([docs](https://tasmota.github.io/docs/Commands/#npsave))
- `NPSetOption` — Sensor data min/max validation and correction (ESP32 only) 0 = disable correction 1 = enable correction (default). ([docs](https://tasmota.github.io/docs/Commands/#npsetoption0))
- `NPSO`
- `NPTelePeriod` — &lt;time&gt; Enables/disables auto telemetry message when NeoPool values change (time = 0 or 5..3600): - 0 - disable this function off (default), telemetry message are only reported depending on… ([docs](https://tasmota.github.io/docs/Commands/#npteleperiod))
- `NPTime` — &lt;time&gt; Set device time: - 0 - sync with Tasmota local time - 1 - sync with Tasmota utc time - 2..4294967295 - set time as epoch ([docs](https://tasmota.github.io/docs/Commands/#nptime))
- `NPWrite` — &lt;addr&gt; &lt;data&gt;( &lt;data&gt;...) Write device 16-bit register (addr = 0..0x06FF, data = 0..0xFFFF). Use of &lt;data&gt; max 20 times ([docs](https://tasmota.github.io/docs/Commands/#npwrite))
- `NPWriteL` — &lt;addr&gt; &lt;data&gt;( &lt;data&gt;...) Write device 32-bit register (addr = 0..0x06FF, data = 0..0xFFFFFFFF). Use of &lt;data&gt; max 10 times ([docs](https://tasmota.github.io/docs/Commands/#npwritel))
- `NPWriteLSB` — &lt;addr&gt; &lt;data&gt;( &lt;data&gt;...) Write device LSB 16-bit register (addr = 0..0x06FF, data = 0..0xFF). Use of &lt;data&gt; max 20 times ([docs](https://tasmota.github.io/docs/Commands/#npwritelsb))
- `NPWriteMSB` — &lt;addr&gt; &lt;data&gt;( &lt;data&gt;...) Write device MSB 16-bit register (addr = 0..0x06FF, data = 0..0xFF). Use of &lt;data&gt; max 20 times ([docs](https://tasmota.github.io/docs/Commands/#npwritemsb))
- `NtpServer` — NTP server setup (x= 1..3) 0 = clear NtpServer&lt;x&gt; settings 1 = reset NtpServer&lt;x&gt; settings to firmware defaults &lt;value&gt; = set NtpServer&lt;x&gt; host or IP address (32 char limit) ([docs](https://tasmota.github.io/docs/Commands/#ntpserver))

### O

- `ot_blor`
- `ot_ch`
- `ot_dhw`
- `ot_flags`
- `ot_report`
- `ot_save_setpoints`
- `ot_tboiler`
- `ot_twater`
- `OtaUrl` — Display current OTA URL 1 = Reset OtaUrl to firmware default url = set address for OTA (100 char limit) ([docs](https://tasmota.github.io/docs/Commands/#otaurl))
- `OutputRelaySet` — Sets the output switch to be used for the thermostat &lt;1..8&gt; = Number of the output (default 1) ([docs](https://tasmota.github.io/docs/Commands/#outputrelayset))

### P

- `Palette` — 0 = Clear color palette [ ...] = Set list of colors used by Color&lt;1,2&gt; and Scheme &lt;2,3,4&gt; commands with each color separated by a space. The palette setting is not saved to flash. Use a… ([docs](https://tasmota.github.io/docs/Commands/#palette))
- `Password` — &lt;x&gt; = 1..2 &lt;value&gt; = set AP&lt;x&gt; Wi-Fi password and restart 1 = reset AP&lt;x&gt; Wi-Fi password to firmware default (STA_PASS1 or STA_PASS2) and restart Passwords are limited to 64… ([docs](https://tasmota.github.io/docs/Commands/#password))
- `PDCurrent`
- `PDOutput`
- `PDVoltage`
- `PerfLevelAutotune`
- `PidAuto`
- `PidDSmooth`
- `PidInitint`
- `PidManualPower`
- `PidMaxInterval`
- `PidPb`
- `PidPv`
- `PidShutdown`
- `PidSp`
- `PidTd`
- `PidTi`
- `PidUpdateSecs`
- `Ping` — &lt;x&gt; = 0..8 = the number of ICMP packets to send, 0 uses the default (4) &lt;addr&gt; = address to send Ping, either in numerical format 192.168.1.200 or domain name tasmota.com (requires… ([docs](https://tasmota.github.io/docs/Commands/#ping))
- `PipSolarBaudRate`
- `PipSolarCUSTOM`
- `PipSolarDAT`
- `PipSolarPollValues`
- `PipSolarQED`
- `PipSolarQEH`
- `PipSolarQEM`
- `PipSolarQET`
- `PipSolarQEY`
- `PipSolarQFLAG`
- `PipSolarQPIRI`
- `PipSolarQT`
- `PipSolarSerialConfig`
- `Pixels` — 1..512 = set the number of pixels in strip or ring and reset Rotation (applies only to addressable LEDs) ESP32 only &lt;pixels&gt;[,&lt;reverse&gt;,&lt;height&gt;,&lt;alternate&gt;] pixels (1..512)… ([docs](https://tasmota.github.io/docs/Commands/#pixels))
- `PixelType` — (ESP32 only) Set the number of channels per led in the strip, and the color order 0 = use compile-time options, like on ESP8266 (default) 1 = GRB (typical for WS2812) 2 = RGB 3 = RBG 4 = BRG 5 = BGR… ([docs](https://tasmota.github.io/docs/Commands/#pixeltype))
- `Power` — Control the corresponding power state (also restarts PulseTime)&lt;x&gt; 0 / off / false = turn OFF 1 / on / true = turn ON 2 / toggle = if power state is ON switch to OFF and vice versa 3 / blink =… ([docs](https://tasmota.github.io/docs/Commands/#power))
- `powerautodisturber`
- `powerautonf`
- `powerautonfmax`
- `PowerCal` — &lt;value&gt; 1000..32000 (default = 12530) Set calibration offset value for reported Power telemetry reading Allows finer calibration for energy monitoring devices ([docs](https://tasmota.github.io/docs/Commands/#powercal))
- `powercalibrate`
- `powerdefault`
- `PowerDelta` — Set maximum delta of phase a&lt;x&gt; in energy monitoring devices to report on active power load change while the power is ON. PowerDelta will not report when the power turns off. 0 = disable… ([docs](https://tasmota.github.io/docs/Commands/#powerdelta))
- `powerdisttime`
- `powerdisturber`
- `powerdynamic`
- `powergain`
- `PowerHigh` — 0 = disable power high threshold (default) &lt;value&gt; = set power high threshold value in watts to send an MQTT telemetry message ([docs](https://tasmota.github.io/docs/Commands/#powerhigh))
- `powerinttime`
- `powerlightevent`
- `PowerLock` — Control to lock the current power state of a device and prevent further changes. Only PowerOnState and Interlock may change a device in locked state. '0' = unlocked (default) '1' = locked. Setting… ([docs](https://tasmota.github.io/docs/Commands/#powerlock))
- `PowerLow` — 0 = disable power low threshold (default) &lt;value&gt; = set power low threshold value in watts to send an MQTT telemetry message ([docs](https://tasmota.github.io/docs/Commands/#powerlow))
- `powernftime`
- `powernoirqevent`
- `PowerOnFade` — Enable Fade at boot and power on. By default fading is not enabled at boot because of stuttering caused by wi-fi connection 0 = don't Fade at startup (default) 1 = Fade at startup ([docs](https://tasmota.github.io/docs/Commands/#poweronfade))
- `PowerOnState` — Control power state when the device is powered up. More information 0 / OFF = keep power(s) OFF after power up 1 / ON = turn power(s) ON after power up 2 / TOGGLE = toggle power(s) from last saved… ([docs](https://tasmota.github.io/docs/Commands/#poweronstate))
- `powerpersist`
- `powerres`
- `PowerRetain` — MQTT power retain state 0 / off = disable MQTT power retain on status update (default) 1 / on = enable MQTT power retain on status update ([docs](https://tasmota.github.io/docs/Commands/#powerretain))
- `PowerSet` — x = 1 or 2 indicating phase &lt;value&gt; = calibrate power to a target value in watts &lt;value&gt;,&lt;voltage&gt; = calibrate both power AND current to a target value in watts and a current based… ([docs](https://tasmota.github.io/docs/Commands/#powerset))
- `powersetgain`
- `powersetminstage`
- `powersetml`
- `powersetnf`
- `powersetrej`
- `powersettings`
- `powersettunecaps`
- `powersetwdth`
- `Prefix` — 1 = reset MQTT command subscription prefix to firmware default (SUB_PREFIX) and restart &lt;value&gt; = set MQTT command subscription prefix and restart ([docs](https://tasmota.github.io/docs/Commands/#prefix1))
- `PressRes` — Pressure sensor resolution 0..3 = maximum number of decimal places ([docs](https://tasmota.github.io/docs/Commands/#pressres))
- `PropBandSet` — Sets the value of the proportional band of the PI controller 0..20 = value in degrees Celsius (default 4 degrees Celsius) ([docs](https://tasmota.github.io/docs/Commands/#propbandset))
- `Publish` — &lt;topic&gt; &lt;payload&gt; = MQTT publish any topic and optional payload ([docs](https://tasmota.github.io/docs/Commands/#publish))
- `PulseTime` — Display the amount of PulseTime remaining on the corresponding Relay&lt;x&gt;(x = 1..32) &lt;value&gt; Set the duration to keep Relay&lt;x&gt; ON when Power&lt;x&gt; ON command is issued. After this… ([docs](https://tasmota.github.io/docs/Commands/#pulsetime))
- `PWM` — 0..1023 = set PWM value for channel (NOTE see SetOption15) ([docs](https://tasmota.github.io/docs/Commands/#pwm))
- `PWMCT` — Alternative to Module 38: for Cold/Warm white bulbs, enable the second PWM as CT (Color Temp) instead of Warm White, as required for Philips-Xiaomi bulbs. 0 = normal Cold/Warm PWM (default) 1 =… ([docs](https://tasmota.github.io/docs/Commands/#pwmct))
- `PWMDimmerPWMs`
- `PWMFrequency` — &lt;frequency&gt; [, &lt;channel&gt;] 1 = reset PWM frequency to 223Hz 40..4000 or 2..50000 = set PWM frequency (40Hz to 4kHz on ESP 82xx / 2Hz to 50kHz on ESP32) PWM channel can only be selected on… ([docs](https://tasmota.github.io/docs/Commands/#pwmfrequency))
- `PWMRange` — 1 = reset maximum PWM range to 1023 255\|511\|1023 = set maximum PWM range ([docs](https://tasmota.github.io/docs/Commands/#pwmrange))

### R

- `RC522Reset`
- `RC522Status`
- `RC522Watchdog`
- `Reset` — 1 = reset device settings to firmware defaults and restart (see warning below) 2 = erase flash, reset device settings to firmware defaults and restart 3 = erase System Parameter Area in flash (Wi-Fi… ([docs](https://tasmota.github.io/docs/Commands/#reset))
- `Restart` — 1 = restart device with configuration saved to flash 2 = halt system (needs hardware reset or power cycle to restart) 3 = (ESP32 only) restart device into safeboot with configuration saved 9 = save… ([docs](https://tasmota.github.io/docs/Commands/#restart))
- `RfCode` — Show last sent 24-bit user code 1..8388607 = send 24-bit user code #1..#7FFFFF = send 24-bit hexadecimal user code using RfSync, RfLow and RfHigh timing ([docs](https://tasmota.github.io/docs/Commands/#rfcode))
- `RfHigh` — 1 = reset high pulse time to 840 microseconds 2..32767 = set high pulse time in microseconds #2..#7FFF = set high pulse time in hexadecimal microseconds ([docs](https://tasmota.github.io/docs/Commands/#rfhigh))
- `RfHost` — Show 16-bit host part of user code 1 = reset 16-bit host part of user code to 11802 (#2E1A) 2..32767 = set 16-bit host part of user code #2..7FFF = set 16-bit host part of user code in hexadecimal ([docs](https://tasmota.github.io/docs/Commands/#rfhost))
- `RfKey` — Send learned or default RF data for RfKey&lt;x&gt; (x = 1 – 16) 1 = send default RF data for RfKey&lt;x&gt; using RfSync, RfLow, RfHigh and RfHost parameters 2 = learn RF data for RfKey&lt;x&gt; 3 =… ([docs](https://tasmota.github.io/docs/Commands/#rfkey))
- `RfLow` — 1 = reset low pulse time to 270 microseconds 2..32767 = set low pulse time in microseconds #2..#7FFF = set low pulse time in hexadecimal microseconds ([docs](https://tasmota.github.io/docs/Commands/#rflow))
- `RfProtocol`
- `RfRaw` — This command only works when the firmware has been updated with Portisch firmware. Refer to the Portisch wiki for details. Learning and Decoding RF Codes with Portisch Firmware 0 = Set iTead default… ([docs](https://tasmota.github.io/docs/Commands/#rfraw))
- `RfSend` — &lt;value&gt; = code decimal or JSON. Data value is required and can be decimal or hexadecimal (using the 0x prefix), other values are optional. JSON… ([docs](https://tasmota.github.io/docs/Commands/#rfsend))
- `RfSync` — 1 = reset start sync pulse time to 8470 microseconds 2..32767 = set start sync pulse time in microseconds #2..#7FFF = set start sync pulse time in hexadecimal microseconds ([docs](https://tasmota.github.io/docs/Commands/#rfsync))
- `RfTimeout` — change timeout in RfReceive 100..60000 = disable duplicate RfReceive (default = 1000) ([docs](https://tasmota.github.io/docs/Commands/#rftimeout))
- `RGBWWTable` — Control light intensity of unbalanced PWM channels PWM1,PWM2,PWM3,PWM4,PWM5 = channel range with values 0..255 (default =255,255,255,255,255) Range adjustment is computed after Gamma correction. ([docs](https://tasmota.github.io/docs/Commands/#rgbwwtable))
- `RgxAddress`
- `RgxClients` — List range extender clients ([docs](https://tasmota.github.io/docs/Commands/#rgxclients))
- `RgxEthernet`
- `RgxNAPT`
- `RgxPassword`
- `RgxPort` — tcp\|udp, gateway_port, client_mac, client_port = range extender port forwarding ([docs](https://tasmota.github.io/docs/Commands/#rgxport))
- `RgxSSId`
- `RgxState`
- `RgxSubnet`
- `Rotation` — &lt;value&gt; = set amount of pixels to rotate (up to Pixels value) (applies only to addressable LEDs) ([docs](https://tasmota.github.io/docs/Commands/#rotation))
- `RtcDump`
- `RtcNtpServer` — Use Tasmota NTP server when enabled by define RTC_NTP_SERVER 0 = disabled 1 = enabled ([docs](https://tasmota.github.io/docs/Commands/#rtcntpserver))
- `Rule` — Rules. Read more... 0 = disable Rule&lt;x&gt; 1 = enable Rule&lt;x&gt; 2 = toggle Rule&lt;x&gt; 4 = disable one-shot detection (perform commands as long as trigger is met) 5 = enable one-shot (e.g.,… ([docs](https://tasmota.github.io/docs/Commands/#rule))
- `RuleTimer` — Up to eight timers to be used as countdown event (x = 1..8) 0..65535 = set countdown rule timer in seconds RuleTimer0 0 = stops and clear all timer simultaneously ([docs](https://tasmota.github.io/docs/Commands/#ruletimer))

### S

- `SaveData` — 0 = save parameter changes only manually, e.g. with Restart 1 1 = save parameter changes every second (default) 2..3600 = save parameter changes every x second ([docs](https://tasmota.github.io/docs/Commands/#savedata))
- `SBaudrate` — 1 = set software serial bridge to default baud rate of 9600 bps &lt;value&gt; = set baud rate. The set rate will be a multiple of 300. The maximum baud rate possible is 19,660,500. ([docs](https://tasmota.github.io/docs/Commands/#sbaudrate))
- `Scale` — Scale value from a low and high limit to another low and high limits and save in Var&lt;x&gt; (example) v = value: the number to scale fl = fromLow: the lower bound of the value’s current range fh =… ([docs](https://tasmota.github.io/docs/Commands/#scale))
- `Scd30Alt`
- `Scd30Auto`
- `Scd30Cal`
- `Scd30Int`
- `Scd30Pres`
- `Scd30TOff`
- `Scd40Alt`
- `Scd40Auto`
- `Scd40Cal`
- `Scd40Fact`
- `Scd40Pers`
- `Scd40Pres`
- `Scd40Rein`
- `Scd40Sing`
- `Scd40SRHT`
- `Scd40StLP`
- `Scd40Stop`
- `Scd40Strt`
- `Scd40Test`
- `Scd40TOff`
- `Scheme` — Light effects + = next scheme - = previous scheme 0 = single color for LED light (default) 1 = start wake up sequence (same as Wakeup) 2 = cycle up through colors using Speed option 3 = cycle down… ([docs](https://tasmota.github.io/docs/Commands/#scheme))
- `ScriptScriptSize`
- `ScriptSubscribe`
- `ScriptSUBTEST`
- `ScriptUnsubscribe`
- `SeeEncColor`
- `SeeEncSet`
- `SelectReset`
- `SelectScan`
- `SelectSet`
- `SelectSleep`
- `SelectWake`
- `Sen6xAlt`
- `Sen6xCal`
- `Sen6xClean`
- `Sen6xHeat`
- `Sen6xNoxTune`
- `Sen6xPres`
- `Sen6xTempAcc`
- `Sen6xTempOff`
- `Sen6xVocState`
- `Sen6xVocTune`
- `Sendmail`
- `Sensor`
- `SensorInputSet` — Sets the temperature sensor to be used 0 = MQTT (default) 1 = Local sensor (can be changed by define, default DS18B20) ([docs](https://tasmota.github.io/docs/Commands/#sensorinputset))
- `SensorRetain` — 0 = disable use of sensor MQTT retain flag (default) 1 = enable MQTT retain flag on message tele/%topic%/SENSOR ([docs](https://tasmota.github.io/docs/Commands/#sensorretain))
- `SequenceOffset`
- `SerBufSize`
- `SerialBuffer` — 256..520 = set the serial buffer size. This option will not be persisted, use a rule with a trigger like Power1#Boot when you want this to survive a reboot. Sometimes, serial buffer overruns can be… ([docs](https://tasmota.github.io/docs/Commands/#serialbuffer))
- `SerialConfig` — value = set serial protocol using data/parity/stop conventional notation (example: 8N1 or 702) 0..23 = set serial protocol (3 equals 8N1) ([docs](https://tasmota.github.io/docs/Commands/#serialconfig))
- `SerialDelimiter` — &lt;value&gt; = set serial delimiter to escape character code or ASCII character 1..127 = set serial delimiter to decimal ASCII 128 = only allow ASCII characters 32 to 127 in response text 254 =… ([docs](https://tasmota.github.io/docs/Commands/#serialdelimiter))
- `SerialLog` — Disable hardware serial bridge and 0 = disable serial logging 1 = show only error messages 2 = show error and info messages (default) 3 = show error, info and debug messages 4 = show error, info and… ([docs](https://tasmota.github.io/docs/Commands/#seriallog))
- `SerialSend` — &lt;string&gt; Disable serial logging and send using hardware serial x = 1..5 1 = send appending \n (newline) () 2 = send 3 = replace escape characters and send 4 = send as binary. Data in serial… ([docs](https://tasmota.github.io/docs/Commands/#serialsend))
- `SetOption`
- `SetSensor` — Enable / Disable individual sensor driver(x= 1..127) ([docs](https://tasmota.github.io/docs/Commands/#setsensor))
- `ShdLeadingEdge`
- `ShdWarmupBrightness`
- `ShdWarmupTime`
- `Shift595DeviceCount`
- `ShowHeap`
- `ShutterButton` — &lt;button&gt; &lt;func&gt; &lt;mqtt&gt; Assign a button to control the shutter. For more details please refer to Blinds and Shutters support. Here you can define exact positions (and tilt positions… ([docs](https://tasmota.github.io/docs/Commands/#shutterbutton))
- `ShutterCalibration` — Granular shutter position calibration. The measured opening position of the shutter at the 30, 50, 70, 90, and 100 percent opened locations. For example: ShutterCalibration&lt;x&gt; 23 38 56 74 82 ([docs](https://tasmota.github.io/docs/Commands/#shuttercalibration))
- `ShutterChange` — -100..100 Moves the shutter from the current position relatively in %. If the resulting position is below 0 or above 100 it will be capped. Command can also be executed during movement and will… ([docs](https://tasmota.github.io/docs/Commands/#shutterchange))
- `ShutterClose` — Engage the relay to close the shutter. This action can be requested at any time. Number of shutter can be the index or the argument ([docs](https://tasmota.github.io/docs/Commands/#shutterclose))
- `ShutterCloseDuration` — 1.0 ..240.0 (default = 10.0) time, in seconds, it takes to fully close the shutter. A fraction of a second can be specified (e.g. 45.7). ([docs](https://tasmota.github.io/docs/Commands/#shuttercloseduration))
- `ShutterCloseEndStopTime`
- `ShutterFrequency` — 0..10,000Hz (default = 1000) the maximum frequency at which the stepper motor can operate reliably. Typically this is up to 2,000Hz with a 12V power supply and up to 5,000Hz with a 24V power supply. ([docs](https://tasmota.github.io/docs/Commands/#shutterfrequency))
- `ShutterInvert` — 0 = use default shutter positioning (0 = Closed, 100 = Open) 1 = invert shutter positioning (100 = Closed, 0 = Open) (e.g., if used with KNX) ([docs](https://tasmota.github.io/docs/Commands/#shutterinvert))
- `ShutterInvertWebButtons` — 0 = use default button icons (▲ for open, ▼ for close) 1 = invert button icons (▼ for open, ▲ for close) (e.g., if used with horizontal awning: where open means rolling-down fabric material and close… ([docs](https://tasmota.github.io/docs/Commands/#shutterinvertwebbuttons))
- `ShutterLock` — 0 = unlock shutter positioning (default) 1 = lock shutter positioning ([docs](https://tasmota.github.io/docs/Commands/#shutterlock))
- `ShutterMode` — 1..7 (default = 1) Defines the mode the shutter will operates the relays, steppers and/or servos. 6=autodetect based on INTERLOCK and GPIO defined. STATUS 13 show the mode. 1 = normal two relay… ([docs](https://tasmota.github.io/docs/Commands/#shuttermode))
- `ShutterMotorDelay` — -12.75 .. 12.75 (default = 0) time, in seconds, it takes the motor to start moving once power is turned on; i.e., motor lag time. You can use negative numbers if your motor stops to late after power… ([docs](https://tasmota.github.io/docs/Commands/#shuttermotordelay))
- `ShutterMotorStop` — 0 .. 64000 (default = 500) time in milliseconds, one relay must be off before the other one can start. This control the OFF time on TOGGLE and POSITION change commands that require a TOGGLE. Also in… ([docs](https://tasmota.github.io/docs/Commands/#shuttermotorstop))
- `ShutterOpen` — Engage the relay to open the shutter. This action can be requested at any time. Number of shutter can be index or the argument ([docs](https://tasmota.github.io/docs/Commands/#shutteropen))
- `ShutterOpenDuration` — 1.0 ..240.0 (default = 10.0) time, in seconds, it takes to fully open the shutter. A fraction of a second can be specified (e.g. 45.7). ([docs](https://tasmota.github.io/docs/Commands/#shutteropenduration))
- `ShutterOpenEndStopTime`
- `ShutterPosition` — 0..100 &lt;optional add tilt position&gt;,-90..90, UP, OPEN, DOWN, CLOSE, STOP, TOGGLE, TOGGLEDIR, STOPOPEN, STOPCLOSE, A shutter position change can be requested at any time. The shutter will stop… ([docs](https://tasmota.github.io/docs/Commands/#shutterposition))
- `ShutterPWMRange` — 0..1023,0..1023 For servo motors the min and max position is defined by the length of the duty cycle signal. Because every servo is different the min and max PWM value must be set for each servo… ([docs](https://tasmota.github.io/docs/Commands/#shutterpwmrange))
- `ShutterRelay` — &lt;value&gt; 0 = disable this and all higher numbered shutters Relay&lt;value&gt; component used to open the shutter. This relay's mate, the next higher numbered relay, closes the shutter. Depending… ([docs](https://tasmota.github.io/docs/Commands/#shutterrelay))
- `ShutterSetClose` — shutter closed position. ShutterPosition will be reset to fully closed value (e.g., 0 when ShutterInvert = 0, 100 otherwise). This does not work with Servos. min and max of servos are always defined… ([docs](https://tasmota.github.io/docs/Commands/#shuttersetclose))
- `ShutterSetHalfway` — 0..100 (default = 50) Define shutter half open position (in percent) ([docs](https://tasmota.github.io/docs/Commands/#shuttersethalfway))
- `ShutterSetOpen` — shutter opened position. ShutterPosition will be reset to fully opened value (e.g., 100 when ShutterInvert = 0, 0 otherwise). This does not work with Servos. min and max of servos are always defined… ([docs](https://tasmota.github.io/docs/Commands/#shuttersetopen))
- `ShutterSetPosition`
- `ShutterSetup`
- `ShutterStop` — Disengage the relays to stop the shutter. Number of shutter can be the index or the argument ([docs](https://tasmota.github.io/docs/Commands/#shutterstop))
- `ShutterStopClose` — Stop the shutter when currently moving, close it otherwise ([docs](https://tasmota.github.io/docs/Commands/#shutterstopclose))
- `ShutterStopOpen` — Stop the shutter when currently moving, open it otherwise ([docs](https://tasmota.github.io/docs/Commands/#shutterstopopen))
- `ShutterStopPosition` — Stop the shutter when currently moving, set it to position 0..100, UP, DOWN, STOP, TOGGLE otherwise ([docs](https://tasmota.github.io/docs/Commands/#shutterstopposition))
- `ShutterStopRelay` — 0 = only for pulse relay the STOP will be send on the last triggered relay (default) 1 = STOP will be send to a THIRD relay (e.g. RELAY3) ([docs](https://tasmota.github.io/docs/Commands/#shutterstoprelay))
- `ShutterStopToggle` — Stop the shutter when currently moving, do ShutterToggle otherwise ([docs](https://tasmota.github.io/docs/Commands/#shutterstoptoggle))
- `ShutterStopToggleDir` — Stop the shutter when currently moving, do ShutterToggleDir otherwise ([docs](https://tasmota.github.io/docs/Commands/#shutterstoptoggledir))
- `ShutterTilt` — Set the tilt position &lt;value&gt; (between min and max), OPEN, CLOSE. Definition please see shuttertiltconfig ([docs](https://tasmota.github.io/docs/Commands/#shuttertilt))
- `ShutterTiltChange` — -100..100 Moves the shuttertilt from the current position relatively in %. If the resulting tilt is below min or above max it will be capped. Command can also be executed during movement and will… ([docs](https://tasmota.github.io/docs/Commands/#shuttertiltchange))
- `ShutterTiltConfig` — &lt;min&gt; &lt;max&gt; &lt;Tiltduration&gt; &lt;openposition&gt; &lt;closeposition&gt; (default = 0 0 0 0 0) Configure the tilt for venetian blinds. Min/man values must be in the range of -90° to… ([docs](https://tasmota.github.io/docs/Commands/#shuttertiltconfig))
- `ShutterToggle` — Toggle the shutter - close the shutter when its position is &gt;50, open it otherwise ([docs](https://tasmota.github.io/docs/Commands/#shuttertoggle))
- `ShutterToggleDir` — Toggle the shutter - close the shutter when it previously moved to open, open it otherwise ([docs](https://tasmota.github.io/docs/Commands/#shuttertoggledir))
- `ShutterUnitTest`
- `Sleep` — 0 = turn sleep off 1..250 = set sleep duration in milliseconds to enable energy saving (default = 50) ([docs](https://tasmota.github.io/docs/Commands/#sleep))
- `SO`
- `SOSet`
- `Speed` — 1..40 = set fade speed from fast 1 to very slow 40 + = increase speed - = decrease speed The Speed value represents the time in 0.5s to fade from 0 to 100% (or the reverse). Example: Speed 4 takes… ([docs](https://tasmota.github.io/docs/Commands/#speed))
- `SpeedUnit` — TX20/TX23 and WindMeter anemometer speed unit 1 = m/s 2= km/h 3 = kn 4 = mph 5 = ft/s 6 = yd/s ([docs](https://tasmota.github.io/docs/Commands/#speedunit))
- `SSerialBuffer` — 256..SERIAL_BRIDGE_BUFFER_SIZE = set the serial bridge buffer size. This option will not be persisted, use a rule with a trigger like Power1#Boot when you want this to survive a reboot ([docs](https://tasmota.github.io/docs/Commands/#sserialbuffer))
- `SSerialConfig` — value = set serial protocol using data/parity/stop conventional notation (example: 8N1 or 702) 0..23 = set serial protocol (3 equals 8N1) ([docs](https://tasmota.github.io/docs/Commands/#sserialconfig))
- `SSerialMode`
- `SSerialSend` — &lt;string&gt; Send using software serial protocol x = 1..5 1 = send appending \n (newline) () 2 = send 3 = replace escape characters and send 4 = send as binary data. Data in serial response… ([docs](https://tasmota.github.io/docs/Commands/#sserialsend))
- `SSId` — &lt;x&gt; = 1..2 &lt;value&gt; = set AP&lt;x&gt; Wi-Fi SSID and restart 1 = reset AP&lt;x&gt; Wi-Fi SSID to firmware default (STA_SSID1 or STA_SSID2) and restart 0 = Clear AP&lt;x&gt; Wi-Fi SSID to… ([docs](https://tasmota.github.io/docs/Commands/#ssid))
- `SSPMDisplay`
- `SSPMDump`
- `SSPMEnergy`
- `SSPMEnergyTotal`
- `SSPMEnergyYesterday`
- `SSPMHistory`
- `SSPMIamHere`
- `SSPMLog`
- `SSPMMap`
- `SSPMOverload`
- `SSPMPowerOnState`
- `SSPMReset`
- `SSPMScan`
- `SSPMSend`
- `SSPMSimulate`
- `State` — Display current device state and publish to %prefix%/%topic%/RESULT topic ([docs](https://tasmota.github.io/docs/Commands/#state))
- `StateEmergencySet` — Sets the thermostat emergency flag 0 = Emergency flag off (default) 1 = Emergency flag on (thermostat switches to off state) ([docs](https://tasmota.github.io/docs/Commands/#stateemergencyset))
- `StateRetain` — 0 = disable use of state MQTT retain flag (default) 1 = enable MQTT retain flag on message tele/%topic%/STATE ([docs](https://tasmota.github.io/docs/Commands/#stateretain))
- `StateText` — &lt;value&gt; = set state text (&lt;x&gt; = 1..4) 1 = OFF state text 2 = ON state text 3 = TOGGLE state text 4 = HOLD state text ([docs](https://tasmota.github.io/docs/Commands/#statetext))
- `Status` — = show abbreviated status information 0 = show all status information (1 - 11) 1 = show device parameters information 2 = show firmware information 3 = show logging and telemetry information 4 = show… ([docs](https://tasmota.github.io/docs/Commands/#status))
- `StatusRetainFileUpload`
- `StccCal`
- `StccPres`
- `StccReset`
- `StccRHT`
- `StepPixels` — (Scheme 5 only) &lt;value&gt; = define the number of LEDs in each step ([docs](https://tasmota.github.io/docs/Commands/#steppixels))
- `Sub` — &lt;value&gt; = subtract value to Var&lt;x&gt; (example) ([docs](https://tasmota.github.io/docs/Commands/#sub))
- `Subscribe` — Subscribes to an MQTT topic, append /# if not already present, and assigns an Event name to it. &lt;eventName&gt;, &lt;mqttTopic&gt; [, &lt;key&gt;] = Read more... = list all topics currently… ([docs](https://tasmota.github.io/docs/Commands/#subscribe))
- `Sunrise` — 0 = normal, the moment the sun becomes visible/disappears at the horizon (default) 1 = civil, when it begins to be and stops being possible to work outside without artificial light 2 = nautic, when… ([docs](https://tasmota.github.io/docs/Commands/#sunrise))
- `SwitchDebounce` — User control over switch debounce timing and method 40..1000 = set switch debounce time in milliseconds (default = 50). The granularity is 10 milliseconds, so the normally unnecessary last digit is… ([docs](https://tasmota.github.io/docs/Commands/#switchdebounce))
- `SwitchMode` — Switch mode. Index 0 applies to all switches. 0 = toggle (default) 1 = follow (0 = off, 1 = on) 2 = inverted follow (0 = on, 1 = off) 3 = pushbutton (default 1, 0 = toggle) 4 = inverted pushbutton… ([docs](https://tasmota.github.io/docs/Commands/#switchmode))
- `SwitchRetain` — 0 = disable use of MQTT retain flag (default) 1 = enable MQTT retain flag on switch press ([docs](https://tasmota.github.io/docs/Commands/#switchretain))
- `SwitchText` — Show current JSON label of Switch&lt;x&gt; (1..8). Only SwitchText shows value for all 8 switches &lt;text&gt; - replace default Switch&lt;x&gt; label in JSON messages with a custom text ([docs](https://tasmota.github.io/docs/Commands/#switchtext))
- `SwitchTopic` — &lt;value&gt; = set MQTT switch topic 0 = disable use of MQTT switch topic 1 = set MQTT switch topic to device %topic% 2 = reset MQTT switch topic to firmware default (MQTT_SWITCH_TOPIC) (default =… ([docs](https://tasmota.github.io/docs/Commands/#switchtopic))
- `SysLog` — 0 = disable syslog logging (default) 1 = show only error messages 2 = show error and info messages 3 = show error, info and debug messages 4 = show error, info and more debug messages ([docs](https://tasmota.github.io/docs/Commands/#syslog))

### T

- `Tariff` — P1 Smart Meter tariff configuration x = 1, 2, 9 1 STD,DST Start times for off-peak tariff 2 STD,DST End times for off-peak tariff 9 0/1 0 = use Start/End times also on weekends. 1 = use off-peak… ([docs](https://tasmota.github.io/docs/Commands/#tariff))
- `TCPBaudrate` — Requires GPIOs TCP Tx and TCP Rx and can work with hardware or software serial. 1200..115200 = set the baudrate for serial (only 8N1 mode) ([docs](https://tasmota.github.io/docs/Commands/#tcpbaudrate))
- `TCPConfig` — &lt;value&gt; = standard 3 characters mode such as 8N1, 7E1, etc ... ([docs](https://tasmota.github.io/docs/Commands/#tcpconfig))
- `TCPConnect` — &lt;port&gt;,&lt;ip_address&gt; &lt;port&gt; = Port used for connection &lt;ip_address&gt; = IP address to connect to ([docs](https://tasmota.github.io/docs/Commands/#tcpconnect))
- `TCPStart` — Requires GPIOs TCP Tx and TCP Rx and can work with hardware or software serial. Also works with ModBus Bridge &lt;port&gt;, [&lt;ipaddress&gt;] = Start listening to port. If &lt;ipaddress&gt; is… ([docs](https://tasmota.github.io/docs/Commands/#tcpstart))
- `TCPStatus`
- `TelePeriod` — See current value and force publish STATE and SENSOR message 0 = disable telemetry messages 1 = reset telemetry period to firmware default (TELE_PERIOD) 10..3600 = set telemetry period in seconds… ([docs](https://tasmota.github.io/docs/Commands/#teleperiod))
- `TelnetBuffer`
- `TelnetColor`
- `TempAntiWindupResetSet` — Sets the value of the delta between controlled temperature and setpoint above which the integral part of the PI controller will be set to 0, in degrees Celsius/Fahrenheit 0..10 = value in degrees… ([docs](https://tasmota.github.io/docs/Commands/#tempantiwindupresetset))
- `TempFormatSet` — Sets the temperature format 0 = Degrees Celsius (default) 1 = Degrees Fahrenheit ([docs](https://tasmota.github.io/docs/Commands/#tempformatset))
- `TempFrostProtectSet` — Sets the frost protection temperature. The controller, if in automatic mode, will never allow the temperature to sink below this value &lt;0..12&gt; = Temperature value in degrees Celsius/Fahrenheit… ([docs](https://tasmota.github.io/docs/Commands/#tempfrostprotectset))
- `TempHystSet` — Sets the value of the temperature hysteresis for the PI controller, in degrees Celsius/Fahrenheit -10..10 = value in degrees (default 0.1° Celsius) ([docs](https://tasmota.github.io/docs/Commands/#temphystset))
- `Template` — Show current Template 0 = create template from active module x = create template from a supported module 255 = merge current module and template settings into new template { ... } = store template in… ([docs](https://tasmota.github.io/docs/Commands/#template))
- `TempMeasuredGrdRead` — Returns the calculated temperature gradient &lt;value&gt; = Temperature gradient in degrees Celsius/Fahrenheit ([docs](https://tasmota.github.io/docs/Commands/#tempmeasuredgrdread))
- `TempMeasuredSet` — Sets the temperature measured by the sensor (for MQTT sensor mode) &lt;TempFrostProtectSet..100&gt; = Temperature (default 18.0° Celsius) ([docs](https://tasmota.github.io/docs/Commands/#tempmeasuredset))
- `TempOffset` — -12.6..12.6 = Set calibration offset value for reported temperature telemetry This setting affects all temperature sensors on the device. ([docs](https://tasmota.github.io/docs/Commands/#tempoffset))
- `TempRampupPiAccErrSet` — Sets the initial accumulated error when switching from ramp-up to the PI controller phase if the target temperature has not been reached (applicable just in Hybrid controller mode) 0..25 = value in… ([docs](https://tasmota.github.io/docs/Commands/#temprampuppiaccerrset))
- `TempRes` — Temperature sensor resolution 0..3 = maximum number of decimal places ([docs](https://tasmota.github.io/docs/Commands/#tempres))
- `TempRupDeltInSet` — Sets the minimum delta between controlled temperature and setpoint for the controller to switch to ramp-up controller phase (applicable just in Hybrid controller mode) 0..10 = value in degrees… ([docs](https://tasmota.github.io/docs/Commands/#temprupdeltinset))
- `TempRupDeltOutSet` — Sets the maximum delta between controlled temperature and setpoint for the controller to switch to the PI controller phase (applicable just in Hybrid controller mode) 0..10 = value in degrees… ([docs](https://tasmota.github.io/docs/Commands/#temprupdeltoutset))
- `TempTargetSet` — Sets the target temperature for the controller (setpoint) &lt;TempFrostProtectSet..100&gt; = Temperature (default 18.0° Celsius) ([docs](https://tasmota.github.io/docs/Commands/#temptargetset))
- `TeraTerm`
- `ThermostatModeSet` — Sets the thermostat mode 0 = Thermostat Off (controller inactive, default) 1 = Thermostat in automatic mode (controller active) 2 = Thermostat in manual mode (output switch follows the input switch,… ([docs](https://tasmota.github.io/docs/Commands/#thermostatmodeset))
- `Time` — 0 = enable NTP (default) 1 = format JSON message timestamp in ISO format 2 = format JSON message timestamp in both ISO and Epoch format 3 = format JSON message timestamp in Epoch format 4 = format… ([docs](https://tasmota.github.io/docs/Commands/#time))
- `TimeAllowRampupSet` — Sets the minimum time in minutes since the last control action to be able to switch to the predictive ramp-up controller phase (applicable just in case of Hybrid controller, used normally in case of… ([docs](https://tasmota.github.io/docs/Commands/#timeallowrampupset))
- `TimedPower` — Executes Power&lt;x&gt; [ON\\|1\\|OFF\\|0\\|TOGGLE\\|2\\|BLINK\\|3] and after &lt;value&gt; milliseconds executes inverted action Power&lt;x&gt; [OFF\\|ON\\|TOGGLE\\|BLINK_OFF] &lt;value&gt; should… ([docs](https://tasmota.github.io/docs/Commands/#timedpower))
- `TimeDst` — Set policies for the beginning of daylight saving time (DST) and return back to standard time (STD) Use the Tasmota timezone table to find the commands for your time zone. 0 = reset parameters to… ([docs](https://tasmota.github.io/docs/Commands/#timedst))
- `TimeManualToAutoSet` — Sets the time in manual mode after the last active input action (e.g., last action from serial connected wall thermostat) to switch to automatic mode 0..1440 = time in minutes (default 60 minutes) ([docs](https://tasmota.github.io/docs/Commands/#timemanualtoautoset))
- `TimeMaxActionSet` — Sets the maximum duty cycle of the PI controller in minutes 0..1440 = value in minutes (default 20 minutes) ([docs](https://tasmota.github.io/docs/Commands/#timemaxactionset))
- `TimeMinActionSet` — Sets the minimum duty cycle of the PI controller in minutes 0..1440 = value in minutes (default 4 minutes) ([docs](https://tasmota.github.io/docs/Commands/#timeminactionset))
- `TimeMinTurnoffActionSet` — Sets the minimum time in minutes within a cycle for the PI controller to switch off the output, below it, it will stay on 0..1440 = value in minutes (default 3 minutes) ([docs](https://tasmota.github.io/docs/Commands/#timeminturnoffactionset))
- `TimePiCycleSet` — Sets the value of the cycle for the PI controller 0..1440 = value in minutes (default 30 minutes) ([docs](https://tasmota.github.io/docs/Commands/#timepicycleset))
- `TimePiIntegrRead` — Returns the integral part of the PI controller calculation in seconds value = value in seconds ([docs](https://tasmota.github.io/docs/Commands/#timepiintegrread))
- `TimePiProportRead` — Returns the proportional part of the PI controller calculation in seconds value = value in seconds ([docs](https://tasmota.github.io/docs/Commands/#timepiproportread))
- `Timeprop_SetPower_`
- `TimepropSetCycleTime`
- `TimepropSetDeadTime`
- `TimepropSetFallbackPower`
- `TimepropSetMaxUpdateInterval`
- `TimepropSetOutputInvert`
- `Timer` — Parameters for Timer&lt;x&gt; where x = 1..16 0 = clear parameters for Timer&lt;x&gt; 1..16 = copy Timer&lt;y&gt; parameters to Timer&lt;x&gt; { "name":value ; .. } = set all or individual parameters… ([docs](https://tasmota.github.io/docs/Commands/#timer))
- `TimeRampupCycleSet` — Sets the value of the cycle for the ramp-up controller 1..1440 = value in minutes (default 30 minutes) ([docs](https://tasmota.github.io/docs/Commands/#timerampupcycleset))
- `TimeRampupMaxSet` — Sets the maximum time in minutes for the controller to stay in the ramp-up phase (applicable just in Hybrid controller mode 0..1440 = value in minutes (default 960 minutes) ([docs](https://tasmota.github.io/docs/Commands/#timerampupmaxset))
- `TimeResetSet` — Sets the value of the reset time of the PI controller 0..86400 = value in seconds (default 12000 seconds) ([docs](https://tasmota.github.io/docs/Commands/#timeresetset))
- `Timers` — Timers control 0 = disable all timers 1 = enable all timers 2 = toggle all timers ([docs](https://tasmota.github.io/docs/Commands/#timers))
- `TimeSensLostSet` — Sets the maximum time without a temperature sensor update to mark it as lost in minutes 0..1440 = value in minutes (default 30 minutes) ([docs](https://tasmota.github.io/docs/Commands/#timesenslostset))
- `TimeStd` — Set policies for the beginning of daylight saving time (DST) and return back to standard time (STD) Use the Tasmota timezone table to find the commands for your time zone. 0 = reset parameters to… ([docs](https://tasmota.github.io/docs/Commands/#timestd))
- `Timezone` — -13..+13 = set time zone offset from UTC in hours -13:00..+13:00 = set time zone offset from UTC in hours and minutes 99 = use time zone configured with TimeDst and TimeStd Use the Tasmota time zone… ([docs](https://tasmota.github.io/docs/Commands/#timezone))
- `TLSKey`
- `TmChatId`
- `TmFingerprint`
- `TmPoll`
- `TmSend`
- `TmState`
- `TmToken`
- `Topic` — 1 = reset MQTT topic to firmware default (MQTT_TOPIC) and restart &lt;value&gt; = set MQTT topic and ButtonTopic and restart. When using MQTT to issue this command, if it is used with the device… ([docs](https://tasmota.github.io/docs/Commands/#topic))
- `TouchCal`
- `TouchThres`
- `TrackDAC`
- `TrackDevice`
- `TrackEQ`
- `TrackFolder`
- `TrackPause`
- `TrackPlay`
- `TrackReset`
- `TrackStop`
- `TrackVolume`
- `TWAISend`

### U

- `UfsDelete` — Delete SD card or Flash FS file if only of them available ([docs](https://tasmota.github.io/docs/Commands/#ufsdelete))
- `UfsFree` — Filesystem free size in kb ([docs](https://tasmota.github.io/docs/Commands/#ufsfree))
- `UfsFTP` — 0 = FTP off 1 = FTP on SD card (when no SD card defaults to FFS) 2 = FTP on Flash file System ([docs](https://tasmota.github.io/docs/Commands/#ufsftp))
- `UfsList`
- `UfsRename` — Rename SD card or Flash FS file if only of them available ([docs](https://tasmota.github.io/docs/Commands/#ufsrename))
- `UfsRun` — Run file ([docs](https://tasmota.github.io/docs/Commands/#ufsrun))
- `UfsServe`
- `UfsSize` — Filesystem size in kb ([docs](https://tasmota.github.io/docs/Commands/#ufssize))
- `UfsType` — Get filesystem type 0 = none 1 = SD card 2 = Flash file 3 = LittleFS ([docs](https://tasmota.github.io/docs/Commands/#ufstype))
- `UNDOCA`
- `Unsubscribe` — Unsubscribe from topics subscribed to with Subscribe = unsubscribe all topics &lt;eventName&gt; = unsubscribe from a specific MQTT topic ([docs](https://tasmota.github.io/docs/Commands/#unsubscribe))
- `Upgrade` — 1 = download firmware from OtaUrl and restart 2 = (ESP32 only) download safeboot firmware based on OtaUrl and restart into safeboot &lt;value&gt; = download firmware from OtaUrl if &lt;value&gt; is… ([docs](https://tasmota.github.io/docs/Commands/#upgrade))
- `Upload` — 1 = download firmware from OtaUrl and restart 2 = (ESP32 only) download safeboot firmware based on OtaUrl and restart into safeboot &lt;value&gt; = download firmware from OtaUrl if &lt;value&gt; is… ([docs](https://tasmota.github.io/docs/Commands/#upload))

### V

- `Var` — Manage up to 16 variables stored in memory (x = 1..16) Var returns all current values. Var&lt;x&gt; returns the variable's current value. &lt;string&gt; = store a string value in a variable " = clear… ([docs](https://tasmota.github.io/docs/Commands/#var))
- `VirtualCT` — Precisely specify color rendering of the bulb for Color Temperature. Needs SetOption106 1 and works for 3, 4 or 5 channel lights… ([docs](https://tasmota.github.io/docs/Commands/#virtualct))
- `VoltageCal` — Set calibration offset value for reported Voltage telemetry reading &lt;value&gt; 1000..32000 (default = 1950) Allows finer calibration for energy monitoring devices ([docs](https://tasmota.github.io/docs/Commands/#voltagecal))
- `VoltageHigh` — 0 = disable voltage high threshold (default) &lt;value&gt; = set voltage high threshold value in V ([docs](https://tasmota.github.io/docs/Commands/#voltagehigh))
- `VoltageLow` — 0 = disable voltage low threshold (default) &lt;value&gt; = set voltage low threshold value in V ([docs](https://tasmota.github.io/docs/Commands/#voltagelow))
- `VoltageSet` — &lt;value&gt; = calibrate voltage to a target value in V x = 1 or 2 indicating phase ([docs](https://tasmota.github.io/docs/Commands/#voltageset))
- `VoltRes` — Voltage sensor resolution 0..3 = maximum number of decimal places ([docs](https://tasmota.github.io/docs/Commands/#voltres))
- `VRelay` — Add virtual POWER channels without requiring physical GPIOs to be used by Rules, Scripts, or Berry as triggers. Changing this setting triggers a restart. 0 = disable virtual relays (default) 1..32 =… ([docs](https://tasmota.github.io/docs/Commands/#vrelay))

### W

- `Wakeup` — Start wake up sequence from OFF to stored Dimmer value 0..100 = Start wake up sequence from OFF to provided Dimmer value ([docs](https://tasmota.github.io/docs/Commands/#wakeup))
- `WakeUpDuration` — 1..3000 = set wake up duration in seconds ([docs](https://tasmota.github.io/docs/Commands/#wakeupduration))
- `WattRes` — Power sensor resolution 0..3 = maximum number of decimal places ([docs](https://tasmota.github.io/docs/Commands/#wattres))
- `WCAEC` — 1 = enable auto exposure control (sensor), 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcaec))
- `WCAECDSP` — 1 = enable auto exposure control (DSP), 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcaecdsp))
- `WCAECValue` — 0..1024 = setauto exposure control value ([docs](https://tasmota.github.io/docs/Commands/#wcaecvalue))
- `WCAELevel` — -2..+2 = set auto exposure control level ([docs](https://tasmota.github.io/docs/Commands/#wcaelevel))
- `WCAGC` — 1 = enable auto gain control, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcagc))
- `WCAGCGain` — 0..30 = set auto gain control gain value ([docs](https://tasmota.github.io/docs/Commands/#wcagcgain))
- `WCAppendPic`
- `WCAuth` — 1 = enable basic Authentication for stream and screenshot urls, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcauth))
- `WCAWB` — 1 = enable Auto White Balance, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcawb))
- `WCAWBGain` — 1 = enable Auto White Balance Gain, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcawbgain))
- `WCBerryframes`
- `WCBPC` — 1 = enable Black Pixel Correct, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcbpc))
- `WCBrightness` — -2..+2 = set picture brightness ([docs](https://tasmota.github.io/docs/Commands/#wcbrightness))
- `WCClock` — 10..200 = set clock speed in MHz (default = 20) ([docs](https://tasmota.github.io/docs/Commands/#wcclock))
- `WCColorbar` — 1 = show colorbar, 0 = hide colorbar (default) ([docs](https://tasmota.github.io/docs/Commands/#wccolorbar))
- `WcConfig`
- `WCContrast` — -2..+2 = set picture contrast ([docs](https://tasmota.github.io/docs/Commands/#wccontrast))
- `WCConvertFrame`
- `WCDCW` — 1 = enable downscale, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcdcw))
- `WCFeature` — Extended features. Only boards with PSRAM should be used. 0 = off, 1 = reduce FPS and increase exposure time for better low light performance, 2 = nightmode, increase exposure time and lower the… ([docs](https://tasmota.github.io/docs/Commands/#wcfeature))
- `WCFlip` — 1 = enable flip camera image,0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcflip))
- `WCGainCeiling` — 0 .. 6 = set gain ceiling (0 = x2, 1 = x4, 2 = x8, 3 = x16, 4 = x32, 5 = x64, 6 = x128) ([docs](https://tasmota.github.io/docs/Commands/#wcgainceiling))
- `WCGammaCorrect` — 1 = enable auto gamma correct, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcgammacorrect))
- `WCGetframe`
- `WCGetMotionPixels`
- `WCGetpicstore`
- `WCInit` — Initialize camera ([docs](https://tasmota.github.io/docs/Commands/#wcinit))
- `WCInterrupt`
- `WCLensCorrect`
- `WCMenuVideoDisable`
- `WCMirror` — 1 = enable mirror camera image, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcmirror))
- `WCPoweroff`
- `WcQuality`
- `WcRes`
- `WCResolution` — Set camera resolution. Post v14.4.0: 0 = 96x96 (96x96) 1 = QQVGA (128x160) 2 = 128X128 (128x128) 3 = QCIF (176x144) 4 = HQVGA (240x176) 5 = 240X240 (240x240) 6 = QVGA (320x240) 7 = 320X320 (320x320… ([docs](https://tasmota.github.io/docs/Commands/#wcresolution))
- `WCRtsp` — (Requires defined ENABLE_RTSPSERVER) 1 = start RTSP server (forces restart) , 0 = stop server ([docs](https://tasmota.github.io/docs/Commands/#wcrtsp))
- `WCSaturation` — -2..+2 = set picture saturation ([docs](https://tasmota.github.io/docs/Commands/#wcsaturation))
- `WCSavePic`
- `WcSession`
- `WCSetDefaults`
- `WCSetmotiondetect`
- `WCSetOptions`
- `WCSetPicture`
- `WCSpecialEffect` — Set picture effect: 0 = off, 1 = Negative, 2 = Grayscale, 3 = Red Tint, 4 = Green Tint, 5 = Blue Tint, 6 = Sepia ([docs](https://tasmota.github.io/docs/Commands/#wcspecialeffect))
- `WCStarttask`
- `WCStats` — show statistics ([docs](https://tasmota.github.io/docs/Commands/#wcstats))
- `WcStatus`
- `WcStop`
- `WCStoptask`
- `WcStream`
- `WCStream` — 1 = start webcam stream at http://&lt;device_ip&gt;:81/stream or http://&lt;device_ip&gt;:81/cam.mjpeg 0 = stop stream ([docs](https://tasmota.github.io/docs/Commands/#wcstream))
- `WCWBMode` — White Balance Mode 0 = auto, 1 = Sunny, 2 = Cloudy, 3 = Office, 4 = Home ([docs](https://tasmota.github.io/docs/Commands/#wcwbmode))
- `WcWindow`
- `WCWPC` — 1 = enable White Pixel Correct, 0 = disable (default) ([docs](https://tasmota.github.io/docs/Commands/#wcwpc))
- `WebButton` — Change the name of the toggle buttons of the webUI. This command accepts spaces in the name ([docs](https://tasmota.github.io/docs/Commands/#webbutton))
- `WebCanvas` — Configure webUI canvas (background) using using a color, "url" or "gradient" CSS elements. Example: WebCanvas linear-gradient(#F02 7%,#F93,#FF4,#082,#00F,#708 93%) ([docs](https://tasmota.github.io/docs/Commands/#webcanvas))
- `WebColor` — Configure webUI colors (x = 1..19) #RRGGBB = Set color for WebColor&lt;x&gt; 1 = Global text (Black) 2 = Global background (White) 3 = Form background (Greyish) 4 = Input text (Black) 5 = Input… ([docs](https://tasmota.github.io/docs/Commands/#webcolor))
- `WebGetConfig` — &lt;url&gt; = pull a configuration .dmp file from a HTTP URL More information... ([docs](https://tasmota.github.io/docs/Commands/#webgetconfig))
- `WebLog` — 0 = disable web logging 1 = show only error messages 2 = show error and info messages (default) 3 = show error, info and debug messages 4 = show error, info and more debug messages ([docs](https://tasmota.github.io/docs/Commands/#weblog))
- `WebPassword` — Show current web server password 0 = disable use of password for webUI 1 = reset password to firmware default (WEB_PASSWORD) &lt;value&gt; = set webUI password (32 char limit) for user WEB_USERNAME… ([docs](https://tasmota.github.io/docs/Commands/#webpassword))
- `WebQuery` — Command for GET, POST, PUT, and PATCH HTTP queries, complete with Request Headers and request body (when applicable). &lt;url&gt; GET\|POST\|PUT\|PATCH [&lt;headers&gt;] &lt;body&gt; Note: If a… ([docs](https://tasmota.github.io/docs/Commands/#webquery))
- `WebRefresh` — Web page refresh 1000..10000 = set refresh time in milliseconds (default = 2345) ([docs](https://tasmota.github.io/docs/Commands/#webrefresh))
- `WebRun`
- `WebSend` — Send a command to Tasmota host over http. If a command starts with a / it will be used as a link. [&lt;host&gt;:&lt;port&gt;,&lt;user&gt;:&lt;password&gt;] &lt;command&gt; &lt;host&gt; = hostname or… ([docs](https://tasmota.github.io/docs/Commands/#websend))
- `WebSensor` — Control display of sensor telemetry in the webUI 0 = Do not display sensor's telemetry 1 = Display sensor's telemetry (default) &lt;x&gt; = number corresponding to the sensor - listed in the sns… ([docs](https://tasmota.github.io/docs/Commands/#websensor))
- `Webserver` — 0 = stop web server 1 = start web server in user mode 2 = start web server in admin mode ([docs](https://tasmota.github.io/docs/Commands/#webserver))
- `WebTime` — &lt;start_pos&gt;,&lt;end_pos&gt; = show part of date and/or time in webUI based on "2017-03-07T11:08:02-07:00" ([docs](https://tasmota.github.io/docs/Commands/#webtime))
- `WeightRes` — Load cell sensor resolution 0..3 = maximum number of decimal places (the default is 0) ([docs](https://tasmota.github.io/docs/Commands/#weightres))
- `WGConnect`
- `WGStop`
- `White` — 1..100 = set white channel brightness in single white channel lights (single W or RGBW lights) ([docs](https://tasmota.github.io/docs/Commands/#white))
- `WhiteBlend` — White Blend Mode 0 = disable (default) 1 = enable ([docs](https://tasmota.github.io/docs/Commands/#whiteblend))
- `Width` — x = 1..4 1 = 0..4 = LED group width (Scheme 6..12 only) 2 = 0..32 = seconds hand width (Scheme 5 only) 3 = 0..32 = minutes hand width (Scheme 5 only) 4 = 0..32 = hour hand width (Scheme 5 only) ([docs](https://tasmota.github.io/docs/Commands/#width))
- `WieAllReset`
- `WieBitTime`
- `WieInterBitTime`
- `WieSend`
- `WieTag`
- `WieTagGap`
- `WieTagSize`
- `WieTimeReset`
- `Wifi` — 0 = disable Wi-Fi 1 = enable Wi-Fi (default) ESP8266 only: 2 = Wi-Fi mode 802.11b 3 = Wi-Fi mode 802.11b/g 4 = Wi-Fi mode 802.11b/g/n When wifi is Off it is always returned On after a restart except… ([docs](https://tasmota.github.io/docs/Commands/#wifi))
- `WifiConfig` — 0 = disable Wi-Fi Manager and reboot (used with alternate AP) 2 = set Wi-Fi Manager as the current configuration tool and start Wi-Fi Manager (web server at 192.168.4.1) for 3 minutes, then reboot… ([docs](https://tasmota.github.io/docs/Commands/#wificonfig))
- `WifiNoSleep`
- `WifiPower` — set Wi-Fi transmit power level in decibel-milliwatts (dBm) (default = 17) 0 = enable dynamic Wi-Fi power based on RSSI 1 = restore default Wi-Fi power ([docs](https://tasmota.github.io/docs/Commands/#wifipower))
- `WiFiScan` — 1 = start a network scan. Results will be sent as a JSON payload. Read more... ([docs](https://tasmota.github.io/docs/Commands/#wifiscan))
- `WiFiTest` — Only available in AP mode. Test whether the Wi-Fi SSId and Password are correct and Tasmota can connect to the network. &lt;x&gt; = 0..3 0 = test credentials, if successful save them in SSID slot 1,… ([docs](https://tasmota.github.io/docs/Commands/#wifitest))
- `Wiper` — DS3502 contains a single potentiometer whose wiper position is controlled by the value in the Wiper Register (WR) represented by x = 0..3 POTI 0..127 = set POTI for wiper x STATUS = get wiper… ([docs](https://tasmota.github.io/docs/Commands/#wiper))

### X

- `XReceive`
- `XSend`

### Z

- `ZbAttrDump`
- `ZbBind` — Binds one Zigbee device to another device or to a group. This allows one device to directly send commands (e.g., a remote to a bulb) without any action on the coordinator. Command structure:… ([docs](https://tasmota.github.io/docs/Commands/#zbbind))
- `ZbBindState` — Asks the device for its internal binding states &lt;device&gt; the device to query &lt;n&gt; the start index for the request, 1 is the default. This is used to scan through all bindings. ([docs](https://tasmota.github.io/docs/Commands/#zbbindstate))
- `ZbCIE` — Configure on the ZigBee device the CIE address using the IEEE address of the ZigBee Bridge. The ZigBee Bridge will act as the CIE device for the ZigBee Network. See IAS Cluster in the ZigBee… ([docs](https://tasmota.github.io/docs/Commands/#zbcie))
- `ZbConfig` — display the current Zigbee configuration Example or result: {"ZbConfig":{"Channel":11,"PanID":"0x1A63","ExtPanID":"0xCCCCCCCCCCCCCCCC","KeyL":"0x0F0D0B0907050301","KeyH":"0x0D0C0A0806040200"}} ([docs](https://tasmota.github.io/docs/Commands/#zbconfig))
- `ZbData` — feature in development ([docs](https://tasmota.github.io/docs/Commands/#zbdata))
- `ZbDeviceTopic` — Configure MQTT topic for Zigbee devices (also see SensorRetain) 0 = single tele/%topic%/SENSOR topic (default) 1 = unique device topic based on Zigbee device ShortAddr Example:… ([docs](https://tasmota.github.io/docs/Commands/#zbdevicetopic))
- `ZbEmulation`
- `ZbEndpointSuffix` — Add Zigbee source endpoint as suffix to attributes 0 = disable (default) 1 = enable e.g. Power3 instead of Power if sent from endpoint 3. ([docs](https://tasmota.github.io/docs/Commands/#zbendpointsuffix))
- `ZbEndpointTopic` — Add the Zigbee endpoint as suffix in topic when using SetOption89 1 0 = disable (default) 1 = enable ([docs](https://tasmota.github.io/docs/Commands/#zbendpointtopic))
- `ZbEnroll` — Enroll the the ZigBee device to the ZigBee Bridge for reporting security sensors data, panels, etc. The ZigBee Bridge will act as the CIE device for the ZigBee Network. Usage: ZbEnroll… ([docs](https://tasmota.github.io/docs/Commands/#zbenroll))
- `ZbEZSPReceive` — (EZSP only) Simulates a received message &lt;x&gt;: 1=high-level EZSP command, 2=low-level EZSP frame, 3=low-level EZSP/ASH frame &lt;hex&gt; = hex string of the simulated message, same format as… ([docs](https://tasmota.github.io/docs/Commands/#zbezspreceive))
- `ZbEZSPSend` — (EZSP only) Send a raw EZSP message. This is a low-level command, and requires to manually build the ZCL parameters. Most common usage will be provided as high-level functions. &lt;x&gt;:… ([docs](https://tasmota.github.io/docs/Commands/#zbezspsend))
- `ZbForget` — Used for devices that are unused but still visible in ZbStatus &lt;device&gt; = Remove a device from the Tasmota flash memory. It does not un-pair the device nor deleting the device information in… ([docs](https://tasmota.github.io/docs/Commands/#zbforget))
- `ZbInfo` — &lt;device&gt; = display all information known about a device, equivalent to ZbStatus3 with a simpler JSON output ([docs](https://tasmota.github.io/docs/Commands/#zbinfo))
- `ZbLeave` — &lt;device&gt; = request a device to leave the network. If the device is offline or sleeping, this will have no effect. It is not 100% guaranteed that the device will never connect again ([docs](https://tasmota.github.io/docs/Commands/#zbleave))
- `ZbLight` — Sets or reads the light type to be emulated in Zigbee Hue Emulation with Alexa. &lt;device&gt;,&lt;light_type&gt; sets the light type using an integer 0..5 corresponding to the number of channels… ([docs](https://tasmota.github.io/docs/Commands/#zblight))
- `ZbListen` — (EZSP ZBBridge only)Listens to a multicast group address. By default EZSP will not report group messages unless you subscribe to the group. &lt;x&gt;: slot in the array of group addresses, 1..15… ([docs](https://tasmota.github.io/docs/Commands/#zblisten))
- `ZbLoad` — &lt;file&gt;.zb = load Zigbee definition file ([docs](https://tasmota.github.io/docs/Commands/#zbload))
- `ZbLoadDump` — &lt;file&gt;.zb = dump Zigbee definition file contents to console ([docs](https://tasmota.github.io/docs/Commands/#zbloaddump))
- `ZbMap` — Asks the device for its view of the Zigbee topology &lt;device&gt; the device to query &lt;n&gt; the start index for the request, 1 is the default. This is used to scan through all values since… ([docs](https://tasmota.github.io/docs/Commands/#zbmap))
- `ZbModelId` — Manually force the ModelId field of a Zigbee device. This is used to simulate devices not physically present on the network, for debugging only. &lt;device&gt;,&lt;modelid&gt; = set new ModelId… ([docs](https://tasmota.github.io/docs/Commands/#zbmodelid))
- `ZbName` — Sets or reads the Zigbee device friendly name (up to 32 characters). &lt;device&gt;,&lt;name&gt; sets the new friendly name &lt;device&gt;,&lt;friendlyname&gt;,&lt;ep&gt; sets a friendly name (up to… ([docs](https://tasmota.github.io/docs/Commands/#zbname))
- `ZbNameKey` — Uses Zigbee device friendly name instead of 16 bits short addresses as JSON key when reporting values and commands 0 = JSON key as short address 1 = JSON key as friendly name See ZbName… ([docs](https://tasmota.github.io/docs/Commands/#zbnamekey))
- `ZbNameTopic` — 0 = (default) 1 = use friendly name in Zigbee topic (use with ZbDeviceTopic) ([docs](https://tasmota.github.io/docs/Commands/#zbnametopic))
- `ZbNoAutoBind` — 0 = (default) 1 = disable Zigbee auto-binding and auto-attribute reporting when pairing a new device. Use only if you want to manually configure devices ([docs](https://tasmota.github.io/docs/Commands/#zbnoautobind))
- `ZbNoAutoQuery` — Zigbee Auto-query of lights and devices shortly after a light command is sent. 1 = disable Delay is 200ms for On/Off, 1050ms (1s) for lights levels, 10s for shutters. ([docs](https://tasmota.github.io/docs/Commands/#zbnoautoquery))
- `ZbNoPrefix` — remove Zigbee ZbReceived value from {"ZbReceived":{xxx:yyy}} JSON message 0 = disable (default) 1 = enable ([docs](https://tasmota.github.io/docs/Commands/#zbnoprefix))
- `ZbOccupancy` — Configure the time-out after "Occupancy":1 to send a synthetic "Occupancy":0 for Zigbee motion sensors &lt;device&gt;,&lt;x&gt; - set occupancy timeout for &lt;device&gt; Possible values for… ([docs](https://tasmota.github.io/docs/Commands/#zboccupancy))
- `ZbOmitDevice` — Remove device addr from JSON payload 0 = disable (default) 1 = enable ([docs](https://tasmota.github.io/docs/Commands/#zbomitdevice))
- `ZbPermitJoin` — Sets pairing mode for new device discovery 0 = disable pairing mode 1 = enable pairing mode for 60 seconds 99 = enable pairing until device reboots (CC2530 only) :rotating_light: Leaving Zigbee… ([docs](https://tasmota.github.io/docs/Commands/#zbpermitjoin))
- `ZbPing` — &lt;device&gt; = test availability of Zigbee device. If the device is connected and not sleeping, you should receive a ZbPing message within the next second. Example: ZbPing 0x5ADF responds with:… ([docs](https://tasmota.github.io/docs/Commands/#zbping))
- `ZbProbe` — &lt;device&gt;= probe a Zigbee device to get additional information including its IEEEaddress, vendor and model names, endpoints, and supported clusters per endpoint. Device probe is performed… ([docs](https://tasmota.github.io/docs/Commands/#zbprobe))
- `ZbReceivedTopic` — Move ZbReceived from JSON message into the subtopic replacing "SENSOR" default 0 = disable (default) 1 = enable ([docs](https://tasmota.github.io/docs/Commands/#zbreceivedtopic))
- `ZbReset` — 1 = perform a factory reset and reconfiguration of the CC2530 chip. :warning: You will need to re-pair all Zigbee devices ([docs](https://tasmota.github.io/docs/Commands/#zbreset))
- `ZbRestore` — Restores a device configuration previously dumped with ZbStatus2. This command does not pair a device, but lets you get back device configuration like ModelId or IEEEAddress. &lt;json&gt; = json… ([docs](https://tasmota.github.io/docs/Commands/#zbrestore))
- `ZbSave` — Forces saving the Zigbee device information to Flash. Auto-saving happens 10 seconds after a new Device parameter was changed, this command is normally not useful ([docs](https://tasmota.github.io/docs/Commands/#zbsave))
- `ZbScan` — Do an energy scan on each radio channel ([docs](https://tasmota.github.io/docs/Commands/#zbscan))
- `ZbSend` — Command structure: {"Device":"&lt;shortaddr&gt;", "Endpoint":"&lt;endpoint&gt;", "Manuf":&lt;manuf&gt;, "Send":{"&lt;sendcmd&gt;":&lt;sendparam&gt;}} &lt;shortaddr&gt; = short address of the Zigbee… ([docs](https://tasmota.github.io/docs/Commands/#zbsend))
- `ZbStatus` — Display Zigbee devices seen on the network since boot &lt;device&gt; (optional) = all devices This command provides three levels of increasing detail according to &lt;x&gt; ZbStatus1 Display Short… ([docs](https://tasmota.github.io/docs/Commands/#zbstatus))
- `ZbUnbind` — Unbinds one Zigbee device from another or from a group. {"Device":"&lt;device&gt;", "Endpoint":&lt;endpoint&gt;, "Cluster":&lt;cluster&gt;, "ToDevice":"&lt;to_device&gt;",… ([docs](https://tasmota.github.io/docs/Commands/#zbunbind))
- `ZbUnload` — &lt;file&gt;.zb = unload Zigbee definition file ([docs](https://tasmota.github.io/docs/Commands/#zbunload))
- `ZbZNPReceive` — (CC2530 only) Simulates a received message &lt;hex&gt; = hex string of the simulated message, same format as ZbZNPReceived debug logs ([docs](https://tasmota.github.io/docs/Commands/#zbznpreceive))
- `ZbZNPSend` — (CC2530 only) Send a raw ZCL message to a Zigbee device. This is a low-level command, and requires to manually build the ZCL parameters. Most common usage will be provided as high-level functions. ([docs](https://tasmota.github.io/docs/Commands/#zbznpsend))
- `ZCDimmerGateTime`
- `ZCDimmerSet`

## Semua perintah OpenBeken

Format argumen mengikuti `//cmddetail` di source code OpenBeken. Tanda `[]` berarti placeholder argumen; `—` berarti tanpa argumen.

OpenBeken juga menerima perintah kompatibilitas Tasmota seperti `POWER<n>`, `POWER1`, `Backlog`, dan `Status`.

### A

| Perintah | Argumen |
|---|---|
| `AB_Map` | `[int]` |
| `ACMode` | `[Mode]` |
| `ADCSmoother` | `[Pindex] [TotalSamples] [SampleIntervalMS] [TargetChannelADCValue] [MarginValue] [TargetChannel0or1]` |
| `add_dimmer` | `[Value][AddMode]` |
| `add_temperature` | `[DeltaValue][bWrapAroundInsteadOfHold]` |
| `AddChangeHandler` | `[Variable][Relation][Constant][Command]` |
| `AddChannel` | `[ChannelIndex][ValueToAdd][ClampMin][ClampMax][bWrapInsteadOfClamp]` |
| `addClockEvent` | `[TimerSeconds or Time or sunrise or sunset] [WeekDayFlags] [UniqueIDForRemoval][Command]` |
| `AddEventHandler` | `[EventName][EventArgument][CommandToRun]` |
| `addI2CDevice_ADS1115` | — |
| `addI2CDevice_LCD_PCF8574` | — |
| `addI2CDevice_LCM1602` | — |
| `addI2CDevice_MCP23017` | — |
| `addI2CDevice_TC74` | — |
| `addRepeatingEvent` | `[IntervalSeconds][RepeatsOr-1][CommandToRun]` |
| `addRepeatingEventID` | `[IntervalSeconds][RepeatsOr-1][UserID][CommandToRun]` |
| `addRepeatingEventUID` | `[IntervalSeconds][RepeatsOr-1][UserID][CommandToRun]` |
| `AHT2X_Calibrate` | `[DeltaTemp][DeltaHumidity]` |
| `AHT2X_Cycle` | `[IntervalSeconds]` |
| `AHT2X_Measure` | — |
| `AHT2X_Reinit` | — |
| `alias` | `[Alias][Command with spaces]` |
| `aliasMem` | — |
| `Anim` | `[AnimationIndex]` |
| `AnimSpeed` | `[Interval]` |

### B

| Perintah | Argumen |
|---|---|
| `backlog` | `[string of commands separated with ;]` |
| `Battery_cycle` | `[int]` |
| `Battery_Setup` | `[minbatt][maxbatt][V_divider][Vref][AD Bits]` |
| `berry` | `[Berry code]` |
| `BKAudioClose` | — |
| `BKAudioDump` | — |
| `BKAudioGain` | `[Gain]` |
| `BKAudioInfo` | — |
| `BKAudioOpen` | `[ModeBits][Rate]` |
| `BL0939_ClearEnergy` | `[a\|b\|all]` |
| `BL0939_ReadReg` | `[Register]` |
| `BL0939_SetCurrent` | `[a\|b] [Current]` |
| `BL0939_SetCurrentA` | `[Current]` |
| `BL0939_SetCurrentB` | `[Current]` |
| `BL0939_SetEnergy` | `[ImportA] [ExportA] [ImportB] [ExportB]` |
| `BL0939_SetPower` | `[a\|b] [Power]` |
| `BL0939_SetPowerA` | `[Power]` |
| `BL0939_SetPowerB` | `[Power]` |
| `BL0939_SetVoltage` | `[Voltage]` |
| `BL0939_Status` | — |
| `BL0939_WriteReg` | `[Register] [Value]` |
| `BL0942opts` | `opts` |
| `BMPI2C_Calibrate` | `[DeltaTemp][DeltaPressure][DeltaHumidity]` |
| `BMPI2C_Configure` | `[Mode][TempSampling][PressureSampling][HumSampling][IIRFilter][StandbyTime]` |
| `BMPI2C_Cycle` | `[IntervalSeconds]` |
| `BP1658CJ_Current` | `[MaxCurrentRGB][MaxCurrentCW]` |
| `BP1658CJ_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `BP1658CJ_RGBCW` | `[HexColor]` |
| `BP5758D_Current` | `[MaxCurrentRGB][MaxCurrentCW]` |
| `BP5758D_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `BP5758D_RGBCW` | `[HexColor]` |
| `BridgePulseLength` | `[FloatValue]` |
| `BTDeinit` | — |
| `BTFilterDuplicates` | `[isActive]` |
| `BTInit` | — |
| `BTProxyConnect` | `[MAC] [addrType]` |
| `BTProxyDisconnect` | — |
| `BTProxyLeds` | `[redChannel] [blueChannel]` |
| `BTProxyStatus` | — |
| `BTSetScanMode` | `[isActive]` |
| `BTSetWindowInterval` | `[window] [interval]` |
| `BTStartScan` | — |
| `BTStopScan` | — |
| `Buzzer` | `CMD_Buzzer` |

### C

| Perintah | Argumen |
|---|---|
| `CAM_Show_Timestamp` | `CMD_ShowTimestamp` |
| `cancelRepeatingEvent` | `[UserIDInteger]` |
| `Ch` | `[InputValue]` |
| `ChargeChannel` | `[ChannelIndex]` |
| `ChargeEnable` | `[0or1]` |
| `ChargeState` | — |
| `chart_add` | `[ntp_time][val1][val2]...[valN]` |
| `chart_addNow` | `[val1][val2]...[valN]` |
| `chart_create` | `[max_samples][num_vars][num_axes]` |
| `chart_setAxis` | `[axis_index][name][flags][label]` |
| `chart_setVar` | `[var_index][title][axis]` |
| `Choice` | `[IndexToExecute][Option0][Option1][Option2][OptionN][etc]` |
| `chSetupLimit` | `[limitChannelIndex] [maxAllowedLimitChannelDelta] [timeoutOr-1] [commandToRun]` |
| `CHT_Alert` | `[TempDiff][HumDiff][Freq][FQ]` |
| `CHT_Calibrate` | `[DeltaTemp][DeltaHumidity]` |
| `CHT_Cycle` | `[IntervalSeconds]` |
| `ClampChannel` | `[ChannelIndex][Min][Max]` |
| `clear_energy` | `TODO` |
| `clearAll` | — |
| `clearAllHandlers` | — |
| `clearClockEvents` | — |
| `clearConfig` | — |
| `clearIO` | — |
| `ClearNoPingTime` | — |
| `clearRepeatingEvents` | — |
| `clock_calcDST` | ` Depreciated! Only for backward compatibility! Please use 'TIME_setDST' in the future!` |
| `Color` | `[HexValue]` |
| `ConsumptionThreshold` | `[FloatValue]` |
| `crashNull` | — |
| `CT` | `[TempValue]` |
| `CTRange` | `[MinRange][MaxRange]` |
| `CurrentSet` | `Current` |

### D

| Perintah | Argumen |
|---|---|
| `DDP_Send` | `IPv4 pixelSize delayMs hexData` |
| `DeepSleep` | `[Seconds]` |
| `delay_ms` | `[ValueMS]` |
| `delay_s` | `[ValueSeconds]` |
| `DGR_SendBrightness` | `[GroupName][Brightness]` |
| `DGR_SendFixedColor` | `[GroupName][TasColorIndex]` |
| `DGR_SendPower` | `[GroupName][ChannelValues][ChannelsCount]` |
| `DGR_SendRGBCW` | `[GroupName][HexRGBCW]` |
| `Dimmer` | `[Value]` |
| `DimmerDelta` | `[DeltaValue]` |
| `Display` | `CMD_Display` |
| `DS1820_FULL_scansensors` | `-` |
| `DS1820_FULL_SetResolution` | `[int]` |
| `DS1820_FULL_setsensor` | `DS18B20-Addr GPIO name [channel]` |
| `DS1820_SetResolution` | `[int]` |
| `DS3231_GetEpoch` | `-` |
| `DS3231_GetTime` | `-` |
| `DS3231_SetEpoch` | `<epoch>` |
| `DS3231_SetTime` | `<hours> <minutes> <seconds> <day> <month> <year>` |
| `DSEdge` | `[edgeCode][optionalPinIndex]` |
| `DSTime` | `[timeSeconds][optionalAutoWakeUpTimeSeconds]` |

### E

| Perintah | Argumen |
|---|---|
| `echo` | `[Message]` |
| `EEPROM_Dump` | `TODO` |
| `EEPROM_Read` | `TODO` |
| `EEPROM_WriteHex` | `TODO` |
| `EnergyCntReset` | `[OptionalNewValue][sensorix]` |
| `exec` | `[Filename]` |
| `ExitSimulator` | — |

### F

| Perintah | Argumen |
|---|---|
| `fakeTuyaPacket` | `[HexString]` |
| `FANMode` | `CMD_FANMode` |
| `flags` | `[IntegerValue]` |
| `FriendlyName` | `[Name]` |
| `FullBootTime` | `[Value]` |

### G

| Perintah | Argumen |
|---|---|
| `Gen` | `Gen` |
| `GetChannel` | `[ChannelIndex]` |
| `getPin` | `string` |
| `GetReadings` | — |
| `GirierMCU_setBaudRate` | `TODO` |
| `goto` | `[LabelStr]` |

### H

| Perintah | Argumen |
|---|---|
| `HLW8112_a` | `TODO` |
| `HLW8112_c` | `TODO` |
| `HLW8112_print_coeff` | `TODO` |
| `HLW8112_read_reg` | `TODO` |
| `HLW8112_SetClock` | `TODO` |
| `HLW8112_SetEnergyStat` | `TODO` |
| `HLW8112_SetResistorGain` | `TODO` |
| `HLW8112_write_reg` | `TODO` |
| `HSBColor` | `[H][S][B]` |
| `HSBColor1` | `[Hue]` |
| `HSBColor2` | `[Saturation]` |
| `HSBColor3` | `[Brightness]` |
| `HT16K33_Blink` | `HT16K33_Blink` |
| `HT16K33_Brightness` | `HT16K33_Brightness` |
| `HT16K33_Char` | `HT16K33_Char` |
| `HT16K33_Print` | `HT16K33_Print` |
| `HT16K33_Raw` | `HT16K33_Raw` |
| `HT16K33_Test` | `HT16K33_Test` |

### I

| Perintah | Argumen |
|---|---|
| `if` | `[Condition]['then'][CommandA]['else'][CommandB]` |
| `IndexRefreshInterval` | `[Interval]` |

### J

| Perintah | Argumen |
|---|---|
| `Json` | `json array of commands` |
| `json_test` | — |

### K

| Perintah | Argumen |
|---|---|
| `KP18058_Current` | `[RGBLimit][CWLimit]` |
| `KP18058_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `KP18058_RGBCW` | `[HexColor]` |

### L

| Perintah | Argumen |
|---|---|
| `lcd_clear` | — |
| `lcd_clearAndGoto` | — |
| `lcd_goto` | — |
| `lcd_print` | — |
| `lcd_printFloat` | — |
| `lcd_printInt` | — |
| `led_basecolor_rgb` | `[HexValue]` |
| `led_basecolor_rgbcw` | `[HexValue]` |
| `led_colorBlendLimit` | `[Limit]` |
| `led_colorMult` | `[Value]` |
| `led_dimmer` | `[Value]` |
| `led_dimmerScale` | `[Scale]` |
| `led_enableAll` | `[1or0orToggle]` |
| `led_finishFullLerp` | — |
| `led_gammaCtrl` | `sub-cmd [par]` |
| `led_hue` | `[Value]` |
| `led_lerpSpeed` | `[LerpSpeed]` |
| `LED_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `led_nextColor` | — |
| `led_saturation` | `[Value]` |
| `led_saveInterval` | `[IntervalSeconds]` |
| `led_temperature` | `[TempValue]` |
| `lfs_append` | `[FileName][String]` |
| `lfs_appendFloat` | `[FileName][Float]` |
| `lfs_appendInt` | `[FileName][Int]` |
| `lfs_appendLine` | `[FileName][String]` |
| `lfs_format` | — |
| `lfs_mkdir` | `CMD_LFS_MakeDirectory` |
| `lfs_mount` | — |
| `lfs_remove` | `[FileName]` |
| `lfs_size` | `[MaxSize]` |
| `lfs_test1` | `[FileName]` |
| `lfs_test2` | `[FileName]` |
| `lfs_test3` | `[FileName]` |
| `lfs_unmount` | — |
| `lfs_write` | `[FileName][String]` |
| `lfs_writeLine` | `[FileName][String]` |
| `linkGirierMCUOutputToChannel` | `TODO` |
| `linkTuyaMCUOutputToChannel` | `[dpId][varType][channelID][obkFlags-Optional][mult-optional][bInverse-Optional][delta-Optional][delta2][delta3]` |
| `listClockEvents` | — |
| `listEventHandlers` | — |
| `listRepeatingEvents` | — |
| `listScripts` | — |
| `logdelay` | `[Value]` |
| `logfeature` | `[Index][1or0]` |
| `loglevel` | `[Value]` |
| `logport` | `[Index]` |
| `logStartup2lfs` | `[Seconds - default: 10s] [repetitions - default 1]` |
| `logtype` | `[TypeStr]` |
| `LTR_ALS` | `[gain] [integration] [repeat]` |
| `LTR_Cycle` | `[IntervalSeconds]` |
| `LTR_INT` | `[enable] [als_low] [als_high] [persistance]` |

### M

| Perintah | Argumen |
|---|---|
| `Map` | `[TargetChannel][InputValue][InMin][InMax][OutMin][OutMax]` |
| `MapRanges` | `[TargetChannel][InputValue][RangeVal0][RangeVal1][RangeValN]` |
| `MAX72XX_Clear` | `TODO` |
| `MAX72XX_Print` | `DRV_MAX72XX_Print` |
| `MAX72XX_refresh` | `TODO` |
| `MAX72XX_Scroll` | `DRV_MAX72XX_Scroll` |
| `MAX72XX_SetPixel` | `TODO` |
| `MAX72XX_Setup` | `[clk][cs][din][segments]` |
| `MAX72XXClock_Animate` | `TODO` |
| `MCP23017_MapPinToChannel` | — |
| `MCP9808_Adr` | `[HexAdr]` |
| `MCP9808_AlertMin` | `[MinT] [OptionalBActiveHigh]` |
| `MCP9808_AlertRange` | `[MinT] [MaxT] [OptionalBActiveHigh]` |
| `MCP9808_Calibrate` | `[DeltaTemperature]` |
| `MCP9808_Cycle` | `[DelayInSeconds]` |
| `mqtt_broadcastInterval` | `[ValueSeconds]` |
| `mqtt_broadcastItemsPerSec` | `[PublishCountPerSecond]` |
| `MqttClient` | `[ValueString]` |
| `MqttGroup` | `[ValueString]` |
| `MqttHost` | `[ValueString]` |
| `MqttPassword` | `[ValueString]` |
| `MqttUser` | `[ValueString]` |

### N

| Perintah | Argumen |
|---|---|
| `ntp_info` | — |
| `ntp_setLatLong` | `[Latlong]` |
| `ntp_setServer` | `[ServerIP]` |
| `ntp_timeZoneOfs` | `[Value]` |

### O

| Perintah | Argumen |
|---|---|
| `obkDeviceList` | — |
| `OpenAP` | — |
| `ota_http` | `[HTTP_URL]` |
| `owm_channels` | `[temperature][humidity][pressure]` |
| `owm_request` | — |
| `owm_setup` | `[lat][lng][api_key]` |

### P

| Perintah | Argumen |
|---|---|
| `Password1` | `[ValueString]` |
| `PinDeepSleep` | `[OptionalTimerForWakeup]` |
| `PingHost` | `[IPStr]` |
| `PingInterval` | `[IntegerSeconds]` |
| `power` | `[OnorOfforToggle]` |
| `powerAll` | — |
| `PowerMax` | `[MaxPowerInW]` |
| `PowerSave` | `[Optional 1 or 0, by default 1 is assumed]` |
| `PowerSave_WFI` | `[Optional 1 or 0, by default 1 is assumed]` |
| `PowerSet` | `Power` |
| `publish` | `[Topic][Value][bOptionalSkipPrefixAndSuffix]` |
| `publishAll` | — |
| `publishBenchmark` | — |
| `publishChannel` | `[ChannelIndex]` |
| `publishChannels` | — |
| `publishDriver` | `TODO` |
| `publishFile` | `[Topic][Value][bOptionalSkipPrefixAndSuffix]` |
| `publishFloat` | `[Topic][Value][bOptionalSkipPrefixAndSuffix]` |
| `publishInt` | `[Topic][Value][bOptionalSkipPrefixAndSuffix]` |
| `PWMFrequency` | `[FrequencyInHz]` |
| `PWMG_Raw` | — |
| `PWMG_Set` | `Duty1Percent Duty2Percent DeadTimePercent Frequency PinA PinB` |

### R

| Perintah | Argumen |
|---|---|
| `reboot` | — |
| `removeClockEvent` | `[ID]` |
| `resetSVM` | — |
| `restart` | — |
| `Result` | — |
| `return` | — |
| `RTCTime` | — |

### S

| Perintah | Argumen |
|---|---|
| `SafeMode` | `[OptionalDelayBeforeRestart]` |
| `scanI2C` | `[Soft/I2C1/I2C2]` |
| `scheduleHADiscovery` | `[Seconds]` |
| `SDCardDetectPin` | `[Pin][ActiveLow]` |
| `SDCardDump` | `[Offset]` |
| `SDCardFormat` | `[SectorCount]` |
| `SDCardFs` | `[Enable]` |
| `SDCardFsBase` | `[StartLBA]` |
| `SDCardInfo` | — |
| `SDCardMount` | — |
| `SDCardRead` | `[Block][Count]` |
| `SDCardUnmount` | — |
| `SDCardZero` | `[Block][Count]` |
| `sendGet` | `[TargetURL]` |
| `SendIR2` | `CMD_IR2_SendIR2` |
| `sendPOST` | `[TargetURL] [HTTP Port] [Content Type] [Post Content]` |
| `Sensor` | — |
| `setButtonColor` | `[ButtonIndex][Color]` |
| `setButtonCommand` | `[ButtonIndex][Command]` |
| `setButtonEnabled` | `[ButtonIndex][1or0]` |
| `setButtonHoldRepeat` | `[Value]` |
| `setButtonLabel` | `[ButtonIndex][Label]` |
| `setButtonTimes` | `[ValLongPress][ValShortPress][ValRepeat]` |
| `SetChannel` | `[ChannelIndex][ChannelValue]` |
| `SetChannelEnum` | `[ChannelIndex][Value:Title][Value:Title]` |
| `SetChannelFloat` | `[ChannelIndex][ChannelValue]` |
| `SetChannelLabel` | `[ChannelIndex][Str][bHideTogglePrefix]` |
| `SetChannelPrivate` | `[ChannelIndex][bPrivate]` |
| `setChannelType` | `[ChannelIndex][TypeString]` |
| `SetChannelVisible` | `[ChannelIndex][bVisible]` |
| `SetFlag` | `[FlagIndex][0or1]` |
| `SetFlash` | `[FlashIndex][FlashValue]` |
| `setMovingAvg` | `MovingAvg` |
| `setMutex` | `index channel delayMs pinDown pinUp` |
| `SetPinChannel` | `[PinIndex][ChannelIndex][optionalChannel2Index]` |
| `SetPinRole` | `[PinRole][RoleIndexOrName]` |
| `setStartupSSID` | `[Value]` |
| `setStartupSSIDChannel` | `[Value]` |
| `SetStartValue` | `[Channel][Value]` |
| `SetUARTPins` | `[rx pin] [tx pin] [rts pin] [cts pin]` |
| `SetupEnergyStats` | `[Enable1or0][SampleTime][SampleCount][JSonEnable]` |
| `SetupIR2` | `[myPeriodUs] [dutyOnFrac] [dutyOffFrac] [txPin]` |
| `SetupTestPower` | `[fakeVoltage] [FakeCurrent] [FakePower] [FakeFrequency] [bAllowRandom]` |
| `SGP_cycle` | `[int]` |
| `SGP_GetBaseline` | — |
| `SGP_GetVersion` | — |
| `SGP_SoftReset` | — |
| `ShortName` | `[Name]` |
| `showChannelValues` | — |
| `showgpi` | — |
| `SHT_Calibrate` | `[DeltaTemp][DeltaHumidity]` |
| `SHT_ClearStatus` | — |
| `SHT_cycle` | `[int]` |
| `SHT_GetStatus` | — |
| `SHT_Heater` | `[1or0]` |
| `SHT_LaunchPer` | `[msb][lsb]` |
| `SHT_Measure` | — |
| `SHT_MeasurePer` | — |
| `SHT_ReadAlert` | — |
| `SHT_SetAlert` | `[temp_high, temp_low, hum_high, hum_low]` |
| `SHT_StopPer` | — |
| `simonirtest` | — |
| `SimSaveArgs` | — |
| `SM16703P_Init` | `[NumberOfLEDs][ColorOrder]` |
| `SM16703P_SetPixel` | `[index/all] [R] [G] [B]` |
| `SM16703P_SetRaw` | `[bUpdate] [byteOfs] [HexData]` |
| `SM16703P_Start` | — |
| `SM2135_Current` | `[CWCode][RGBCode]` |
| `SM2135_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `SM2135_RGBCW` | `[HexColor]` |
| `SM2235_Current` | `[Value]` |
| `SM2235_Map` | `[Ch0][Ch1][Ch2][Ch3][Ch4]` |
| `SM2235_RGBCW` | `[HexColor]` |
| `SoftI2C_SetClkPeriod` | `[period]` |
| `SPC` | `[Index][RGB]` |
| `SPITestFlash_Erase` | `CMD_SPITestFlash_Erase` |
| `SPITestFlash_ReadData` | `CMD_SPITestFlash_ReadData` |
| `SPITestFlash_ReadID` | `CMD_SPITestFlash_ReadID` |
| `SPITestFlash_Test` | `CMD_SPITestFlash_TestPages` |
| `SPITestFlash_WriteStr` | `CMD_SPITestFlash_WriteStr` |
| `SSID1` | `[ValueString]` |
| `stackOverflow` | — |
| `startDriver` | `[DriverName]` |
| `startScript` | `[FileName][Label][UniqueID]` |
| `StartTest` | `Test_Cmd_Start` |
| `StartupCommand` | `[Command in quotation marks][bRunAfter]` |
| `State` | — |
| `Status` | — |
| `stopAllScripts` | — |
| `stopBerry` | `[Berry code]` |
| `stopDriver` | `[DriverName]` |
| `stopScript` | `[UniqueID]` |
| `SwingH` | `CMD_SwingH` |
| `SwingV` | `CMD_SwingV` |

### T

| Perintah | Argumen |
|---|---|
| `TargetTemperature` | `CMD_TargetTemperature` |
| `TasTeleInterval` | `[SensorInterval][StateInterval]` |
| `testArgs` | — |
| `testAtoi` | — |
| `TestChannelSetToExpression` | `CMD_TestChannelSetToExpression` |
| `testFloats` | — |
| `TestIPtoStr` | `CMD_TestIPtoStr` |
| `testJSON` | — |
| `testLog` | — |
| `testMallocFree` | — |
| `TestMemcmp` | `CMD_TestMemcmp` |
| `TestMemcpy` | `CMD_TestMemcpy` |
| `TestMemset` | `CMD_TestMemset` |
| `TestParseIP` | `CMD_TestParseIP` |
| `testRealloc` | — |
| `TestSprintfForFloat` | `CMD_TestSprintfForFloat` |
| `TestSprintfForHex` | `CMD_TestSprintfForHex` |
| `TestSprintfForInteger` | `CMD_TestSprintfForInteger` |
| `TestStrcat` | `CMD_TestStrcat` |
| `TestStrcmp` | `CMD_TestStrcmp` |
| `TestStrcpy` | `CMD_TestStrcpy` |
| `testStrdup` | — |
| `TestStrlen` | `CMD_TestStrlen` |
| `TestStrncpy` | `CMD_TestStrncpy` |
| `testus` | `pin <pause in us> <testval 1 in us> [<testval n in us>...]` |
| `time_setDST` | ` Rule# [1/2] nthWeek month day hour DSToffset [additional minutes _after_ this Point: <DST-Offset> for 'start' of DST, 0 for 'end' of DST]` |
| `time_setLatLong` | `[Latlong]` |
| `time_setTime` | `[Value]` |
| `time_setTZ` | `[Value]` |
| `TimeSize` | — |
| `TM1650_Test` | `CMD_TM1650_Test` |
| `TMGN_Brightness` | `[Brigthness0to7][bOn]` |
| `TMGN_Char` | `[CharIndex] [CharCode]` |
| `TMGN_Clear` | — |
| `TMGN_Map` | `[Map0][Map1, etc]` |
| `TMGN_Print` | `[StartOfs] [MaxLenOr0] [StringText] [optionalBClampWithZeroesForClock]` |
| `TMGN_Read` | — |
| `TMGN_SetBit` | `[CharIndex] [BitIndex] [BitValue]` |
| `TMGN_SetupButtons` | `[Interval]` |
| `TMGN_Test` | — |
| `ToggleChannel` | `[ChannelIndex]` |
| `toggler_channel` | `[ChannelIndex]` |
| `toggler_enable` | `[1or0]` |
| `toggler_name` | — |
| `toggler_set` | `[Value]` |
| `TS_Clear` | — |
| `TS_Print` | `[StartOfs] [MaxLenOr0] [StringText] [optionalBClampWithZeroesForClock]` |
| `tuyaMcu_defWiFiState` | — |
| `tuyaMcu_enableAutoSend` | `[0/1]` |
| `tuyaMcu_sendCmd` | `[CommandIndex] [HexPayloadNBytes]` |
| `tuyaMcu_sendColor` | `[dpID] [red01] [green01] [blue01] [tuyaRGBformat]` |
| `tuyaMcu_sendCurTime` | — |
| `tuyaMcu_sendHeartbeat` | — |
| `tuyaMcu_sendMCUConf` | — |
| `tuyaMcu_sendProductInformation` | — |
| `tuyaMcu_sendQueryState` | — |
| `tuyaMcu_sendRSSI` | — |
| `tuyaMcu_sendState` | `[dpID][dpType][dpValue]` |
| `tuyaMcu_setBatteryAckDelay` | `[ackDelay]` |
| `tuyaMcu_setBaudRate` | `[BaudValue]` |
| `tuyaMcu_setDimmerRange` | `[Min][Max]` |
| `tuyaMcu_setupLED` | `[dpIDColor] [TasFormat] [dpIDPower]` |
| `tuyaMcu_testSendTime` | — |

### U

| Perintah | Argumen |
|---|---|
| `uartFakeHex` | `[HexString]` |
| `uartInit` | `[BaudRate]` |
| `uartSendASCII` | `[AsciiString]` |
| `uartSendHex` | `[HexString]` |
| `UCS1912_Test` | — |

### V

| Perintah | Argumen |
|---|---|
| `VCPPrecision` | `[VoltageDigits][CurrentDigitsAmpers][PowerDigitsWats][EnergyDigitsWh][Frequency]` |
| `VCPPublishIntervals` | `[MinDelayBetweenPublishes][ForcedPublishInterval]` |
| `VCPPublishThreshold` | `[VoltageDeltaVolts][CurrentDeltaAmpers][PowerDeltaWats][EnergyDeltaWh][Frequency]` |
| `VKL060_Off` | — |
| `VKL060_On` | — |
| `VKL060_SetConnected` | `[0\|1]` |
| `VKL060_SetUnit` | `[C\|F\|N]` |
| `VKL060_ShowBattery` | `[0..100]` |
| `VKL060_ShowErr` | — |
| `VKL060_ShowHumidity` | `[percent]` |
| `VKL060_ShowReset` | — |
| `VKL060_ShowTemp` | `[x10]` |
| `VKL060_Test` | — |
| `VoltageSet` | `Voltage` |

### W

| Perintah | Argumen |
|---|---|
| `waitFor` | `[EventName] [Argument]` |
| `WebServer` | `[0 - Stop / 1 - Start]` |
| `widget_clearAll` | — |
| `widget_create` | `[LocationIndex][bAllowCache][FileName]` |

### X

| Perintah | Argumen |
|---|---|
| `XiaomiCompact4_ResetFilter` | — |
| `XiaomiCompact4_SetBrightness` | `[FULL/MID/ZERO or 0-2]` |
| `XiaomiCompact4_SetChildLock` | `[0/1]` |
| `XiaomiCompact4_SetFavSpeed` | `[0-100]` |
| `XiaomiCompact4_SetFilterLifespan` | `[1-365]` |
| `XiaomiCompact4_SetMode` | `[FAV/NIGHT/AUTO or 0-2]` |
| `XiaomiCompact4_SetNightSpeed` | `[0-100]` |
| `XiaomiCompact4_SetPFactor` | `[0.01-10.00]` |
| `XiaomiCompact4_SetPower` | `[0/1]` |

---

Dihasilkan oleh `scripts/gen-docs.py` dari `src/catalog.ts`, `src/validate.ts`,
dan dokumentasi resmi [Tasmota Commands](https://tasmota.github.io/docs/Commands/).
Regenerasi: `python3 scripts/gen-catalog.py <path Tasmota> <path OpenBK7231T_App>` -> `npm run docs`.
