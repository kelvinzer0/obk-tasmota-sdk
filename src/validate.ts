import type { Firmware } from './commands.js';

export type SpecGroup = 'power' | 'light' | 'timer' | 'rule' | 'energy' | 'sensor' | 'mqtt' | 'wifi';

export const SPEC_GROUPS: Record<SpecGroup, string> = {
  power: 'Power & Relay',
  light: 'Lampu & Warna',
  timer: 'Timer',
  rule: 'Rule & Variabel',
  energy: 'Energi & Power Monitoring',
  sensor: 'Sensor',
  mqtt: 'MQTT',
  wifi: 'WiFi & Jaringan',
};

export interface CommandSpec {
  /** Nama tampilan, mis. `Power<x>` */
  syntax: string;
  group: SpecGroup;
  /** Sintaks argumen yang diterima */
  args: string;
  /** Nilai/arti parameter */
  values: string;
  description: string;
  /** Rentang indeks jika perintah memakai akhiran angka, mis. Timer1..16 */
  index?: [min: number, max: number];
  /** Mengembalikan pesan error, atau null jika valid. Payload kosong = query (selalu valid). */
  validate?: (payload: string) => string | null;
}

type Check = (p: string) => string | null;

const intIn = (min: number, max: number, label = 'nilai'): Check => (p) => {
  const s = p.trim();
  if (!/^-?\d+$/.test(s)) return `${label} harus bilangan bulat ${min}..${max}`;
  const n = Number(s);
  return n < min || n > max ? `${label} harus ${min}..${max}` : null;
};

const numIn = (min: number, max: number, label = 'nilai'): Check => (p) => {
  const s = p.trim();
  if (!/^-?\d+(\.\d+)?$/.test(s)) return `${label} harus angka ${min}..${max}`;
  const n = Number(s);
  return n < min || n > max ? `${label} harus ${min}..${max}` : null;
};

const oneOf = (list: string[], label = 'nilai'): Check => {
  const low = list.map((v) => v.toLowerCase());
  return (p) => {
    const s = p.trim().toLowerCase();
    return low.includes(s) ? null : `${label} harus salah satu dari: ${list.join(', ')}`;
  };
};

const nonNeg: Check = (p) => {
  const s = p.trim();
  if (!/^\d+(\.\d+)?$/.test(s)) return 'nilai harus angka >= 0';
  return null;
};

const bool010 = (p: string) => {
  const s = p.trim();
  return /^(0|1|on|off|true|false)$/i.test(s) ? null : 'nilai harus 0/1 (atau on/off)';
};

const checkDim = (p: string): string | null => {
  const s = p.trim();
  if (s === '' || /^[<>!]$/.test(s) || /^[+-]\d*$/.test(s)) return null;
  return intIn(0, 100, 'dimmer')(s);
};

const checkPower = (p: string): string | null =>
  /^(0|1|2|3|4|on|off|true|false|toggle|blink|blinkoff)$/i.test(p.trim())
    ? null
    : 'aksi harus ON/OFF/TOGGLE/BLINK/BLINKOFF atau 0..4';

const checkColor = (p: string): string | null => {
  const s = p.trim();
  if (/^[+-]$/.test(s)) return null;
  if (/^([1-9]|1[0-2])$/.test(s)) return null;
  if (/^#?[0-9a-f]{6}([0-9a-f]{2}){0,2}=?$/i.test(s)) return null;
  const m = /^(\d{1,3}),(\d{1,3}),(\d{1,3})$/.exec(s);
  if (m && m.slice(1).every((v) => Number(v) <= 255)) return null;
  return 'warna harus #RRGGBB / r,g,b (0..255) / 1..12 / + / -';
};

const checkHsb = (p: string): string | null => {
  const m = /^(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/.exec(p.trim());
  if (!m) return 'format harus <hue>,<sat>,<bri>';
  const [h, s, b] = m.slice(1).map(Number);
  if (h > 360) return 'hue harus 0..360';
  if (s > 100 || b > 100) return 'saturation dan brightness harus 0..100';
  return null;
};

const checkTimerPayload = (p: string): string | null => {
  const s = p.trim();
  if (s === '0') return null;
  if (/^\d+$/.test(s)) return intIn(1, 16, 'timer tujuan')(s);
  if (!s.startsWith('{')) return 'harus 0, 1..16, atau objek JSON timer';
  try {
    const v = JSON.parse(s);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return 'JSON timer harus berupa objek';
    if (v.Time !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v.Time)))
      return 'Time harus berformat HH:MM';
    if (v.Days !== undefined && !/^[01]{7}$/.test(String(v.Days)))
      return 'Days harus 7 digit 0/1 (SMTWTFS)';
    return null;
  } catch {
    return 'JSON timer tidak valid';
  }
};

const checkRule = (p: string): string | null => {
  const s = p.trim();
  if (/^-?\d+$/.test(s))
    return ['0', '1', '2', '4', '5', '6', '8', '9', '10'].includes(s)
      ? null
      : 'nilai numerik Rule harus 0,1,2,4,5,6,8,9,10';
  return null;
};

const checkIpv4 = (p: string): string | null => {
  const s = p.trim();
  if (s === '0.0.0.0') return null;
  const parts = s.split('.');
  if (parts.length !== 4 || !parts.every((x) => /^\d{1,3}$/.test(x) && Number(x) <= 255))
    return 'harus alamat IPv4 yang valid atau 0.0.0.0 (DHCP)';
  return null;
};

const checkHostname = (p: string): string | null => {
  const s = p.trim();
  if (s === '1') return null;
  if (s.length > 32) return 'hostname maksimal 32 karakter';
  return /^[A-Za-z0-9-]+$/.test(s) ? null : 'hostname hanya boleh huruf, angka, dan tanda hubung';
};

const checkTopic = (p: string): string | null => {
  const s = p.trim();
  if (s === '1') return null;
  if (/\s/.test(s)) return 'topic tidak boleh memuat spasi';
  if (/[+#]/.test(s)) return 'topic tidak boleh memuat wildcard + atau #';
  return s.length > 0 ? null : 'topic tidak boleh kosong';
};

const specs: Record<string, CommandSpec> = {
  // ---------------- Power & Relay ----------------
  power: {
    syntax: 'Power<x>',
    group: 'power',
    args: 'ON | OFF | TOGGLE | BLINK | BLINKOFF | 0..4',
    values: '0/off/false = OFF, 1/on/true = ON, 2/toggle, 3/blink, 4/blinkoff; x = 0 (semua) atau 1..32',
    description: 'Kontrol relay/power output. Tanpa argumen = baca status.',
    index: [0, 32],
    validate: checkPower,
  },
  poweronstate: {
    syntax: 'PowerOnState',
    group: 'power',
    args: '0..5 | OFF | ON | TOGGLE',
    values: '0=OFF saat boot, 1=ON, 2=TOGGLE, 3=state terakhir (default), 4=ON terkunci, 5=inverted PulseTime',
    description: 'Status power saat perangkat dinyalakan.',
    validate: oneOf(['0', '1', '2', '3', '4', '5', 'OFF', 'ON', 'TOGGLE']),
  },
  pulsetime: {
    syntax: 'PulseTime<x>',
    group: 'power',
    args: '0 | OFF | 1..64900',
    values: '0/OFF = nonaktif; 1..111 = 0.1 detik; 112..64900 = offset 100 + detik',
    description: 'Durasi relay ON otomatis kembali OFF.',
    index: [1, 32],
    validate: (p) => {
      const s = p.trim();
      if (/^off$/i.test(s) || s === '0') return null;
      return intIn(1, 64900, 'PulseTime')(s);
    },
  },
  powerlock: {
    syntax: 'PowerLock<x>',
    group: 'power',
    args: '0 | 1',
    values: '0 = tidak terkunci (default), 1 = terkunci',
    description: 'Kunci status power agar tidak bisa diubah.',
    index: [0, 32],
    validate: intIn(0, 1),
  },
  blinkcount: {
    syntax: 'BlinkCount',
    group: 'power',
    args: '0..32000',
    values: '0 = blink sampai dibatalkan; 1..32000 = jumlah kedipan (default 10)',
    description: 'Jumlah kedipan untuk aksi blink.',
    validate: intIn(0, 32000),
  },
  blinktime: {
    syntax: 'BlinkTime',
    group: 'power',
    args: '2..3600',
    values: 'Durasi dalam 0.1 detik (2 = 0.2 dtk)',
    description: 'Interval kedipan relay.',
    validate: intIn(2, 3600),
  },
  interlock: {
    syntax: 'Interlock',
    group: 'power',
    args: '0 | 1 <grup relay...>',
    values: '0 = nonaktif; 1,2 3,4 = grup interlock (dipisah spasi)',
    description: 'Mode interlock relay (saling mengunci).',
  },
  backlog: {
    syntax: 'Backlog',
    group: 'power',
    args: '<cmd1>; <cmd2>; ...',
    values: 'Maksimal 30 perintah dipisah `;`. Backlog0 tanpa jeda, Backlog2/3 tanpa publish hasil.',
    description: 'Jalankan beberapa perintah berurutan.',
  },

  // ---------------- Lampu & Warna ----------------
  dimmer: {
    syntax: 'Dimmer',
    group: 'light',
    args: '0..100 | +n | -n | < | > | !',
    values: '0..100 = persen; + / - = naik/turun (DimmerStep); < / > = min/maks; ! = stop fade',
    description: 'Atur kecerahan lampu.',
    validate: checkDim,
  },
  dimmerstep: {
    syntax: 'DimmerStep',
    group: 'light',
    args: '1..50',
    values: 'Langkah untuk Dimmer + / - (default 10)',
    description: 'Besar langkah kecerahan.',
    validate: intIn(1, 50),
  },
  dimmerrange: {
    syntax: 'DimmerRange',
    group: 'light',
    args: '<min>,<max>',
    values: 'Rentang internal 0..255',
    description: 'Batas bawah/atas output dimmer.',
    validate: (p) => {
      const m = /^(\d+),(\d+)$/.exec(p.trim());
      if (!m) return 'format harus <min>,<max>';
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (a > 255 || b > 255 || a > b) return 'nilai harus 0..255 dan min <= max';
      return null;
    },
  },
  ct: {
    syntax: 'CT',
    group: 'light',
    args: '153..500 | + | -',
    values: '153 = paling dingin, 500 = paling hangat; + / - = langkah 34',
    description: 'Suhu warna (mired).',
    validate: (p) => {
      const s = p.trim();
      if (/^[+-]$/.test(s)) return null;
      return intIn(153, 500, 'CT')(s);
    },
  },
  ctrange: {
    syntax: 'CTRange',
    group: 'light',
    args: '<min>,<max>',
    values: 'Rentang 153..500 mired (default 153,500)',
    description: 'Rentang kerja CT lampu.',
    validate: (p) => {
      const m = /^(\d+),(\d+)$/.exec(p.trim());
      if (!m) return 'format harus <min>,<max>';
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (a < 153 || b > 500 || a > b) return 'nilai harus 153..500 dan min <= max';
      return null;
    },
  },
  color: {
    syntax: 'Color',
    group: 'light',
    args: 'r,g,b | #RRGGBB[WW...] | 1..12 | + | -',
    values: 'r,g,b (0..255); hex #RRGGBB / #RRGGBBWW / #RRGGBBCWWW; 1..12 = preset warna; + / - = warna berikut/sebelumnya',
    description: 'Atur warna lampu RGB/RGBW.',
    index: [1, 6],
    validate: checkColor,
  },
  hsbcolor: {
    syntax: 'HSBColor',
    group: 'light',
    args: '<hue>,<sat>,<bri>',
    values: 'hue 0..360, saturation 0..100, brightness 0..100',
    description: 'Atur warna dengan HSB.',
    validate: checkHsb,
  },
  white: {
    syntax: 'White',
    group: 'light',
    args: '0..100',
    values: 'Kecerahan channel putih (persen)',
    description: 'Atur channel white pada lampu RGBW/CCT.',
    validate: intIn(0, 100, 'White'),
  },
  whiteblend: {
    syntax: 'WhiteBlend',
    group: 'light',
    args: '0 | 1',
    values: '0 = nonaktif (default), 1 = aktif',
    description: 'Mode white blend.',
    validate: intIn(0, 1),
  },
  fade: {
    syntax: 'Fade',
    group: 'light',
    args: '0 | 1',
    values: '0 = tanpa fade (default), 1 = aktif',
    description: 'Aktifkan efek fade.',
    validate: intIn(0, 1),
  },
  speed: {
    syntax: 'Speed',
    group: 'light',
    args: '1..40 | + | -',
    values: '1 = cepat, 40 = sangat lambat (0.5 detik per unit)',
    description: 'Kecepatan fade.',
    validate: (p) => (/^[+-]$/.test(p.trim()) ? null : intIn(1, 40, 'Speed')(p)),
  },
  scheme: {
    syntax: 'Scheme',
    group: 'light',
    args: '0..13 | + | -',
    values: '0 = warna tunggal, 1 = wakeup, 2..4 = siklus warna, 5 = clock, 6..13 = efek LED',
    description: 'Pilih efek/pola lampu.',
    validate: (p) => (/^[+-]$/.test(p.trim()) ? null : intIn(0, 13, 'Scheme')(p)),
  },
  pwm: {
    syntax: 'PWM<x>',
    group: 'light',
    args: '0..1023',
    values: 'Nilai PWM channel (maks mengikuti PWMRange)',
    description: 'Atur output PWM channel.',
    index: [1, 32],
    validate: intIn(0, 1023, 'PWM'),
  },
  pwmrange: {
    syntax: 'PWMRange',
    group: 'light',
    args: '1 | 255 | 511 | 1023',
    values: '1 = reset ke 1023; 255/511/1023 = nilai maksimum',
    description: 'Rentang maksimum PWM.',
    validate: oneOf(['1', '255', '511', '1023'], 'PWMRange'),
  },
  pwmfrequency: {
    syntax: 'PWMFrequency',
    group: 'light',
    args: '<freq> [, <channel>]',
    values: '1 = reset 223Hz; 40..4000 (ESP82xx) / 2..50000 (ESP32) Hz',
    description: 'Frekuensi PWM.',
    validate: (p) => {
      const m = /^(\d+)(?:\s*,\s*(\d+))?$/.exec(p.trim());
      if (!m) return 'format harus <frekuensi> [, <channel>]';
      const f = Number(m[1]);
      if (f !== 1 && (f < 2 || f > 50000)) return 'frekuensi harus 1 (reset) atau 2..50000 Hz';
      if (m[2] !== undefined && (Number(m[2]) < 1 || Number(m[2]) > 32))
        return 'channel harus 1..32';
      return null;
    },
  },
  channel: {
    syntax: 'Channel<x>',
    group: 'light',
    args: '0..100 | + | -',
    values: 'Persen kecerahan channel PWM (mode SetOption68)',
    description: 'Atur channel PWM individual.',
    index: [1, 32],
    validate: (p) => (/^[+-]$/.test(p.trim()) ? null : intIn(0, 100, 'Channel')(p)),
  },
  ledstate: {
    syntax: 'LedState',
    group: 'light',
    args: '0..8',
    values: '0=mati, 1=status power (default), 2..7=indikator MQTT, 8=WiFi+MQTT terhubung',
    description: 'Perilaku LED status.',
    validate: intIn(0, 8),
  },
  ledpower: {
    syntax: 'LedPower',
    group: 'light',
    args: '0..2',
    values: '0=OFF, 1=ON, 2=toggle',
    description: 'Kontrol LED power.',
    validate: intIn(0, 2),
  },
  ledmask: {
    syntax: 'LedMask',
    group: 'light',
    args: '0..65535 | 0x0000..0xFFFF',
    values: 'Bitmask relay yang mengontrol LED (default 0xFFFF)',
    description: 'Pilih relay yang memengaruhi LED.',
    validate: (p) => {
      const s = p.trim();
      if (!/^(0x[0-9a-f]+|\d+)$/i.test(s)) return 'harus angka desimal atau hex 0x....';
      const n = Number(s);
      return n < 0 || n > 65535 ? 'mask harus 0..65535' : null;
    },
  },

  // ---------------- Timer ----------------
  timers: {
    syntax: 'Timers',
    group: 'timer',
    args: '0 | 1 | 2',
    values: '0 = matikan semua, 1 = nyalakan semua, 2 = toggle',
    description: 'Aktif/nonaktifkan seluruh timer.',
    validate: intIn(0, 2),
  },
  timer: {
    syntax: 'Timer<x>',
    group: 'timer',
    args: '0 | 1..16 | { JSON }',
    values: '0 = hapus timer; 1..16 = salin dari timer lain; JSON = {Enable,Mode,Time,Window,Days,Repeat,Output,Action}',
    description: 'Atur timer ke-x (x = 1..16).',
    index: [1, 16],
    validate: checkTimerPayload,
  },

  // ---------------- Rule & Variabel ----------------
  rule: {
    syntax: 'Rule<x>',
    group: 'rule',
    args: '0..10 | <definisi rule> | +<rule> | "',
    values: '0=disable, 1=enable, 2=toggle, 4/5/6=one-shot off/on/toggle, 8/9/10=stop-on-error off/on/toggle; teks = definisi rule; " = hapus',
    description: 'Definisi dan kontrol Rule (x = 1..3, 0 = semua).',
    index: [0, 3],
    validate: checkRule,
  },
  ruletimer: {
    syntax: 'RuleTimer<x>',
    group: 'rule',
    args: '0..65535',
    values: 'Detik countdown; RuleTimer0 0 = stop & hapus semua timer',
    description: 'Timer countdown untuk rule (x = 0..8).',
    index: [0, 8],
    validate: intIn(0, 65535, 'RuleTimer'),
  },
  var: {
    syntax: 'Var<x>',
    group: 'rule',
    args: '<string> | "',
    values: 'Simpan nilai string; " = hapus',
    description: 'Variabel rule di memori (x = 1..16).',
    index: [1, 16],
  },
  mem: {
    syntax: 'Mem<x>',
    group: 'rule',
    args: '<string> | "',
    values: 'Simpan nilai string di flash; " = hapus',
    description: 'Variabel rule tersimpan (x = 1..16).',
    index: [1, 16],
  },
  event: {
    syntax: 'Event',
    group: 'rule',
    args: '<nama event>',
    values: 'Memicu event rule, mis. Event Start',
    description: 'Jalankan event untuk memicu rule.',
  },

  // ---------------- Energi & Power Monitoring ----------------
  teleperiod: {
    syntax: 'TelePeriod',
    group: 'energy',
    args: '0 | 1 | 10..3600',
    values: '0 = nonaktif; 1 = reset ke default; 10..3600 = interval detik (default 300)',
    description: 'Periode kirim telemetri STATE/SENSOR.',
    validate: (p) => {
      const s = p.trim();
      if (s === '0' || s === '1') return null;
      return intIn(10, 3600, 'TelePeriod')(s);
    },
  },
  status: {
    syntax: 'Status',
    group: 'energy',
    args: '0..13',
    values: '0=semua, 1=parameter, 2=firmware, 3=logging, 4=memori, 5=network, 6=MQTT, 7=waktu, 8=sensor, 9=threshold, 10=sensor baru, 11=TelePeriod, 12=stack, 13=shutter',
    description: 'Minta laporan status perangkat.',
    validate: intIn(0, 13, 'Status'),
  },
  energyres: {
    syntax: 'EnergyRes',
    group: 'energy',
    args: '0..5',
    values: 'Jumlah desimal untuk nilai energi',
    description: 'Resolusi telemetri energi.',
    validate: intIn(0, 5, 'EnergyRes'),
  },
  voltres: {
    syntax: 'VoltRes',
    group: 'energy',
    args: '0..3',
    values: 'Jumlah desimal tegangan',
    description: 'Resolusi telemetri tegangan.',
    validate: intIn(0, 3, 'VoltRes'),
  },
  ampres: {
    syntax: 'AmpRes',
    group: 'energy',
    args: '0..3',
    values: 'Jumlah desimal arus',
    description: 'Resolusi telemetri arus.',
    validate: intIn(0, 3, 'AmpRes'),
  },
  wattres: {
    syntax: 'WattRes',
    group: 'energy',
    args: '0..3',
    values: 'Jumlah desimal daya',
    description: 'Resolusi telemetri daya.',
    validate: intIn(0, 3, 'WattRes'),
  },
  maxpower: {
    syntax: 'MaxPower',
    group: 'energy',
    args: '0 | <watt>',
    values: '0 = nonaktif; <watt> = batas daya maksimum',
    description: 'Batas daya sebelum relay diputus.',
    validate: nonNeg,
  },
  powerdelta: {
    syntax: 'PowerDelta<x>',
    group: 'energy',
    args: '0..32000',
    values: '0 = nonaktif; 1..100 = persen perubahan; 101..32000 = delta absolut (W)',
    description: 'Kirim telemetri saat daya berubah.',
    index: [1, 3],
    validate: intIn(0, 32000, 'PowerDelta'),
  },
  powerlow: {
    syntax: 'PowerLow',
    group: 'energy',
    args: '0 | <watt>',
    values: '0 = nonaktif; batas bawah daya untuk memicu pesan',
    description: 'Threshold daya rendah.',
    validate: nonNeg,
  },
  powerhigh: {
    syntax: 'PowerHigh',
    group: 'energy',
    args: '0 | <watt>',
    values: '0 = nonaktif; batas atas daya untuk memicu pesan',
    description: 'Threshold daya tinggi.',
    validate: nonNeg,
  },
  voltagelow: {
    syntax: 'VoltageLow',
    group: 'energy',
    args: '0 | <volt>',
    values: '0 = nonaktif; batas bawah tegangan',
    description: 'Threshold tegangan rendah.',
    validate: nonNeg,
  },
  voltagehigh: {
    syntax: 'VoltageHigh',
    group: 'energy',
    args: '0 | <volt>',
    values: '0 = nonaktif; batas atas tegangan',
    description: 'Threshold tegangan tinggi.',
    validate: nonNeg,
  },
  currentlow: {
    syntax: 'CurrentLow',
    group: 'energy',
    args: '0 | <mA>',
    values: '0 = nonaktif; batas bawah arus (mA)',
    description: 'Threshold arus rendah.',
    validate: nonNeg,
  },
  currenthigh: {
    syntax: 'CurrentHigh',
    group: 'energy',
    args: '0 | <mA>',
    values: '0 = nonaktif; batas atas arus (mA)',
    description: 'Threshold arus tinggi.',
    validate: nonNeg,
  },

  // ---------------- Sensor ----------------
  tempoffset: {
    syntax: 'TempOffset',
    group: 'sensor',
    args: '-12.6..12.6',
    values: 'Offset kalibrasi suhu (semua sensor)',
    description: 'Koreksi pembacaan suhu.',
    validate: numIn(-12.6, 12.6, 'TempOffset'),
  },
  humoffset: {
    syntax: 'HumOffset',
    group: 'sensor',
    args: '-10.0..10.0',
    values: 'Offset kalibrasi kelembapan (semua sensor)',
    description: 'Koreksi pembacaan kelembapan.',
    validate: numIn(-10, 10, 'HumOffset'),
  },
  tempres: {
    syntax: 'TempRes',
    group: 'sensor',
    args: '0..3',
    values: 'Jumlah desimal suhu',
    description: 'Resolusi telemetri suhu.',
    validate: intIn(0, 3, 'TempRes'),
  },
  humres: {
    syntax: 'HumRes',
    group: 'sensor',
    args: '0..3',
    values: 'Jumlah desimal kelembapan',
    description: 'Resolusi telemetri kelembapan.',
    validate: intIn(0, 3, 'HumRes'),
  },
  pressres: {
    syntax: 'PressRes',
    group: 'sensor',
    args: '0..3',
    values: 'Jumlah desimal tekanan',
    description: 'Resolusi telemetri tekanan.',
    validate: intIn(0, 3, 'PressRes'),
  },
  freqres: {
    syntax: 'FreqRes',
    group: 'sensor',
    args: '0..3',
    values: 'Jumlah desimal frekuensi',
    description: 'Resolusi telemetri frekuensi.',
    validate: intIn(0, 3, 'FreqRes'),
  },
  weightres: {
    syntax: 'WeightRes',
    group: 'sensor',
    args: '0..3',
    values: 'Jumlah desimal berat',
    description: 'Resolusi sensor berat/load cell.',
    validate: intIn(0, 3, 'WeightRes'),
  },
  globaltemp: {
    syntax: 'GlobalTemp',
    group: 'sensor',
    args: '-50.0..100.0',
    values: 'Suhu global yang dipakai beberapa sensor',
    description: 'Set suhu global.',
    validate: numIn(-50, 100, 'GlobalTemp'),
  },
  globalhum: {
    syntax: 'GlobalHum',
    group: 'sensor',
    args: '0.0..100.0',
    values: 'Kelembapan global yang dipakai beberapa sensor',
    description: 'Set kelembapan global.',
    validate: numIn(0, 100, 'GlobalHum'),
  },
  speedunit: {
    syntax: 'SpeedUnit',
    group: 'sensor',
    args: '1..6',
    values: '1=m/s, 2=km/h, 3=kn, 4=mph, 5=ft/s, 6=yd/s',
    description: 'Satuan kecepatan angin.',
    validate: intIn(1, 6, 'SpeedUnit'),
  },
  sunrise: {
    syntax: 'Sunrise',
    group: 'sensor',
    args: '0..3',
    values: '0=normal, 1=civil, 2=nautical, 3=astronomical',
    description: 'Jenis waktu sunrise/sunset.',
    validate: intIn(0, 3, 'Sunrise'),
  },

  // ---------------- MQTT ----------------
  mqtthost: {
    syntax: 'MqttHost',
    group: 'mqtt',
    args: '0 | 1 | <host/IP>',
    values: '0 = kosongkan (mDNS), 1 = reset default, <host> = alamat broker (jangan pakai .local)',
    description: 'Alamat broker MQTT (butuh restart).',
    validate: (p) => {
      const s = p.trim();
      if (s === '0' || s === '1') return null;
      if (/\s/.test(s)) return 'host tidak boleh memuat spasi';
      if (/\.local$/i.test(s)) return 'jangan gunakan alamat .local untuk MqttHost';
      return null;
    },
  },
  mqttport: {
    syntax: 'MqttPort',
    group: 'mqtt',
    args: '1 | 2..32766',
    values: '1 = reset default, 2..32766 = port broker',
    description: 'Port broker MQTT (butuh restart).',
    validate: (p) => {
      const s = p.trim();
      if (s === '1') return null;
      return intIn(2, 32766, 'MqttPort')(s);
    },
  },
  mqttuser: {
    syntax: 'MqttUser',
    group: 'mqtt',
    args: '0 | 1 | <username>',
    values: '0 = kosongkan, 1 = reset default, <username> = user broker',
    description: 'Username MQTT (butuh restart).',
    validate: (p) => (/^(0|1)$/.test(p.trim()) || !/\s/.test(p.trim()) ? null : 'username tidak boleh memuat spasi'),
  },
  mqttpassword: {
    syntax: 'MqttPassword',
    group: 'mqtt',
    args: '0 | 1 | <password>',
    values: '0 = kosongkan, 1 = reset default, <password> minimal 5 karakter',
    description: 'Password MQTT (butuh restart).',
    validate: (p) => {
      const s = p.trim();
      if (s === '0' || s === '1') return null;
      if (s.length < 5) return 'password MQTT minimal 5 karakter';
      if (/\s/.test(s)) return 'password tidak boleh memuat spasi';
      return null;
    },
  },
  mqttclient: {
    syntax: 'MqttClient',
    group: 'mqtt',
    args: '1 | <client id>',
    values: '1 = reset default, <id> = client id (mendukung %06X)',
    description: 'Client ID MQTT (butuh restart).',
    validate: (p) => (p.trim() === '1' || !/\s/.test(p.trim()) ? null : 'client id tidak boleh memuat spasi'),
  },
  mqttkeepalive: {
    syntax: 'MqttKeepAlive',
    group: 'mqtt',
    args: '1..100',
    values: 'Interval keep-alive dalam detik (default 30)',
    description: 'Keep-alive MQTT.',
    validate: intIn(1, 100, 'MqttKeepAlive'),
  },
  mqttretry: {
    syntax: 'MqttRetry',
    group: 'mqtt',
    args: '10..32000',
    values: 'Jeda retry koneksi dalam detik (default 10)',
    description: 'Interval reconnect MQTT.',
    validate: intIn(10, 32000, 'MqttRetry'),
  },
  mqtttimeout: {
    syntax: 'MqttTimeout',
    group: 'mqtt',
    args: '1..100',
    values: 'Socket timeout dalam detik (default 4)',
    description: 'Timeout socket MQTT.',
    validate: intIn(1, 100, 'MqttTimeout'),
  },
  mqttwifitimeout: {
    syntax: 'MqttWifiTimeout',
    group: 'mqtt',
    args: '100..20000',
    values: 'Timeout koneksi WiFi-MQTT dalam milidetik (default 200)',
    description: 'Batas waktu tunggu koneksi.',
    validate: intIn(100, 20000, 'MqttWifiTimeout'),
  },
  mqttlog: {
    syntax: 'MqttLog',
    group: 'mqtt',
    args: '0..4',
    values: '0=off, 1=error, 2=error+info, 3=+debug, 4=+more debug',
    description: 'Level log via MQTT.',
    validate: intIn(0, 4, 'MqttLog'),
  },
  topic: {
    syntax: 'Topic',
    group: 'mqtt',
    args: '1 | <topic>',
    values: '1 = reset default; <topic> = topic perangkat (butuh restart)',
    description: 'Topic MQTT perangkat.',
    validate: checkTopic,
  },
  fulltopic: {
    syntax: 'FullTopic',
    group: 'mqtt',
    args: '1 | <format>',
    values: '1 = reset default; mendukung %prefix%, %topic%, %hostname%, %id%',
    description: 'Format topik lengkap MQTT.',
    validate: checkTopic,
  },
  grouptopic: {
    syntax: 'GroupTopic<x>',
    group: 'mqtt',
    args: '1 | <topic>',
    values: '1 = reset default; <topic> = topic grup (butuh restart)',
    description: 'Topic grup untuk broadcast.',
    index: [1, 4],
    validate: checkTopic,
  },
  prefix: {
    syntax: 'Prefix<x>',
    group: 'mqtt',
    args: '1 | <prefix>',
    values: 'x=1 cmnd, 2 stat, 3 tele; 1 = reset default',
    description: 'Prefix topic MQTT.',
    index: [1, 3],
    validate: checkTopic,
  },
  publish: {
    syntax: 'Publish',
    group: 'mqtt',
    args: '<topic> [payload]',
    values: 'Kirim MQTT ke topic bebas; Publish2 = retain, Publish3 = payload hex',
    description: 'Publish pesan MQTT.',
    validate: (p) => (/\s/.test(p.trim().split(/\s+/)[0]!) ? 'topic tidak boleh memuat spasi' : null),
  },
  powerretain: {
    syntax: 'PowerRetain',
    group: 'mqtt',
    args: '0 | 1 | on | off',
    values: '0/off = nonaktif, 1/on = retain status power',
    description: 'Retain pesan status power.',
    validate: bool010,
  },
  buttonretain: {
    syntax: 'ButtonRetain',
    group: 'mqtt',
    args: '0 | 1',
    values: '0 = nonaktif, 1 = retain pesan button',
    description: 'Retain pesan button.',
    validate: bool010,
  },
  switchretain: {
    syntax: 'SwitchRetain',
    group: 'mqtt',
    args: '0 | 1',
    values: '0 = nonaktif, 1 = retain pesan switch',
    description: 'Retain pesan switch.',
    validate: bool010,
  },
  stateretain: {
    syntax: 'StateRetain',
    group: 'mqtt',
    args: '0 | 1',
    values: '0 = nonaktif, 1 = retain tele/STATE',
    description: 'Retain pesan STATE.',
    validate: bool010,
  },
  sensorretain: {
    syntax: 'SensorRetain',
    group: 'mqtt',
    args: '0 | 1',
    values: '0 = nonaktif, 1 = retain tele/SENSOR',
    description: 'Retain pesan SENSOR.',
    validate: bool010,
  },
  inforetain: {
    syntax: 'InfoRetain',
    group: 'mqtt',
    args: '0 | 1',
    values: '0 = nonaktif, 1 = retain tele/INFO',
    description: 'Retain pesan INFO.',
    validate: bool010,
  },
  statusretain: {
    syntax: 'StatusRetain',
    group: 'mqtt',
    args: '0 | 1',
    values: '0 = nonaktif, 1 = retain stat/STATUS',
    description: 'Retain pesan STATUS.',
    validate: bool010,
  },

  // ---------------- WiFi & Jaringan ----------------
  ssid: {
    syntax: 'SSId<x>',
    group: 'wifi',
    args: '0 | 1 | <ssid>',
    values: 'x=1..2; 0 = kosongkan, 1 = reset default, <ssid> maks 32 karakter tanpa spasi/karakter khusus',
    description: 'Nama WiFi AP<x> (butuh restart).',
    index: [1, 2],
    validate: (p) => {
      const s = p.trim();
      if (s === '0' || s === '1') return null;
      if (s.length > 32) return 'SSID maksimal 32 karakter';
      return /\s/.test(s) ? 'SSID tidak boleh memuat spasi' : null;
    },
  },
  password: {
    syntax: 'Password<x>',
    group: 'wifi',
    args: '1 | <password>',
    values: 'x=1..2; 1 = reset default; password maks 64 karakter tanpa spasi/karakter khusus',
    description: 'Password WiFi AP<x> (butuh restart).',
    index: [1, 2],
    validate: (p) => {
      const s = p.trim();
      if (s === '1') return null;
      if (s.length > 64) return 'password WiFi maksimal 64 karakter';
      if (/\s/.test(s)) return 'password WiFi tidak boleh memuat spasi';
      return null;
    },
  },
  ipaddress: {
    syntax: 'IPAddress<x>',
    group: 'wifi',
    args: '0.0.0.0 | <IPv4>',
    values: 'x=1 IP perangkat, 2 gateway, 3 subnet mask, 4 DNS, 5 DNS sekunder; 0.0.0.0 = DHCP',
    description: 'Alamat IP statis (ikuti dengan Restart 1).',
    index: [1, 5],
    validate: checkIpv4,
  },
  bssid: {
    syntax: 'BSSId<x>',
    group: 'wifi',
    args: '0 | 1 | <MAC>',
    values: 'x=1..2; 0 = kosongkan, 1 = reset default, MAC format 11:22:33:44:55:66',
    description: 'BSSID WiFi AP<x> (butuh restart).',
    index: [1, 2],
    validate: (p) => {
      const s = p.trim();
      if (s === '0' || s === '1') return null;
      return /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(s) ? null : 'MAC harus format 11:22:33:44:55:66';
    },
  },
  hostname: {
    syntax: 'Hostname',
    group: 'wifi',
    args: '1 | <hostname>',
    values: '1 = reset default; maks 32 karakter, huruf/angka/tanda hubung',
    description: 'Hostname perangkat (butuh restart).',
    validate: checkHostname,
  },
  ap: {
    syntax: 'Ap',
    group: 'wifi',
    args: '0 | 1 | 2',
    values: '0 = pindah AP, 1 = AP1, 2 = AP2',
    description: 'Pilih WiFi access point.',
    validate: intIn(0, 2, 'Ap'),
  },
  wifi: {
    syntax: 'Wifi',
    group: 'wifi',
    args: '0..4',
    values: '0=off, 1=on (default), 2..4=mode 802.11b/bg/bgn (ESP8266)',
    description: 'Kontrol radio WiFi.',
    validate: intIn(0, 4, 'Wifi'),
  },
  wificonfig: {
    syntax: 'WifiConfig',
    group: 'wifi',
    args: '0..7',
    values: '0=nonaktifkan manager, 1=SmartConfig, 2=WiFi Manager, 3=WPS, 4..7=mode lainnya (lihat docs)',
    description: 'Metode konfigurasi WiFi.',
    validate: intIn(0, 7, 'WifiConfig'),
  },
  wifipower: {
    syntax: 'WifiPower',
    group: 'wifi',
    args: '0 | 1 | 2..20.5',
    values: '0 = dinamis berdasarkan RSSI, 1 = reset default (17 dBm), angka = daya pancar dBm',
    description: 'Daya pancar WiFi.',
    validate: (p) => {
      const s = p.trim();
      if (s === '0' || s === '1') return null;
      return numIn(2, 20.5, 'WifiPower')(s);
    },
  },
  wifiscan: {
    syntax: 'WiFiScan',
    group: 'wifi',
    args: '1',
    values: '1 = mulai scan jaringan (hasil dikirim sebagai JSON)',
    description: 'Scan WiFi sekitar.',
    validate: oneOf(['1'], 'WiFiScan'),
  },
  sleep: {
    syntax: 'Sleep',
    group: 'wifi',
    args: '0 | 1..250',
    values: '0 = nonaktif, 1..250 = durasi sleep (ms), default 50',
    description: 'Mode hemat daya.',
    validate: intIn(0, 250, 'Sleep'),
  },
  deepsleeptime: {
    syntax: 'DeepSleepTime',
    group: 'wifi',
    args: '0 | 11..86400',
    values: '0 = nonaktif, 11..86400 = interval deep sleep (detik)',
    description: 'Interval deep sleep.',
    validate: (p) => {
      const s = p.trim();
      if (s === '0') return null;
      return intIn(11, 86400, 'DeepSleepTime')(s);
    },
  },
};

export const TASMOTA_SPECS: Record<string, CommandSpec> = specs;

function splitName(name: string): { base: string; index?: number } {
  const m = /^(.*?)(\d+)$/.exec(name.toLowerCase());
  return m ? { base: m[1]!, index: Number(m[2]) } : { base: name.toLowerCase() };
}

export function getCommandSpec(name: string): CommandSpec | undefined {
  return TASMOTA_SPECS[splitName(name).base];
}

/** Validasi parameter perintah Tasmota. Mengembalikan pesan error atau null. */
export function validateTasmotaCommand(name: string, payload: string | number): string | null {
  const { base, index } = splitName(name);
  const spec = TASMOTA_SPECS[base];
  if (!spec) return null;
  if (index !== undefined && spec.index) {
    const [min, max] = spec.index;
    if (index < min || index > max) return `indeks ${name} harus ${min}..${max}`;
  }
  const raw = String(payload).trim();
  if (raw === '') return null; // tanpa argumen = query status
  return spec.validate ? spec.validate(raw) : null;
}

/** Validasi perintah sesuai firmware (baru Tasmota yang punya spesifikasi). */
export function validateCommand(name: string, payload: string | number, fw?: Firmware): string | null {
  if (fw && fw !== 'tasmota') return null;
  return validateTasmotaCommand(name, payload);
}
