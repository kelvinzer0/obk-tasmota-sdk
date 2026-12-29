import type { DeviceView } from './useTasmotaDevices';

export interface DeviceMetrics {
  powerW: number;
  voltageV: number;
  currentA: number;
  /** undefined = data tidak tersedia; 0 adalah nilai asli dari perangkat. */
  energyTodayKwh?: number;
  energyTotalKwh?: number;
  energyYesterdayKwh?: number;
  /** indeks 0 = hari ini, 1 = kemarin, 2 = 2 hari lalu, 3 = 3 hari lalu. */
  energyHistoryKwh: (number | undefined)[];
  hasPower: boolean;
  hasVoltage: boolean;
  hasCurrent: boolean;
  hasEnergy: boolean;
  /** false bila perangkat mengirim Time tetapi jamnya belum sinkron (tahun < 2024). */
  energyClockValid: boolean;
}

export interface DeviceClock {
  present: boolean;
  valid: boolean;
  raw?: string;
  /** YYYY-MM-DD menurut jam perangkat bila valid. */
  date?: string;
}

const normalizeKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');

function numericValue(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(',', '.').replace(/[^0-9.+-]/g, '');
    if (!cleaned) return undefined;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

function findNumeric(
  source: unknown,
  aliases: string[],
  depth = 0,
  seen = new Set<unknown>(),
): number | undefined {
  if (!source || typeof source !== 'object' || depth > 4 || seen.has(source)) return undefined;
  seen.add(source);
  const obj = source as Record<string, unknown>;
  const entries = Object.entries(obj);
  const normalized = entries.map(([k, v]) => [normalizeKey(k), v] as const);

  for (const alias of aliases) {
    const found = normalized.find(([k]) => k === alias);
    if (found) {
      const n = numericValue(found[1]);
      if (n !== undefined) return n;
    }
  }
  for (const [, value] of entries) {
    if (value && typeof value === 'object') {
      const n = findNumeric(value, aliases, depth + 1, seen);
      if (n !== undefined) return n;
    }
  }
  return undefined;
}

function findString(source: unknown, aliases: string[], depth = 0): string | undefined {
  if (!source || typeof source !== 'object' || depth > 4) return undefined;
  const entries = Object.entries(source as Record<string, unknown>);
  for (const alias of aliases) {
    const found = entries.find(([k]) => normalizeKey(k) === alias);
    if (found && typeof found[1] === 'string') return found[1];
  }
  for (const [, value] of entries) {
    if (value && typeof value === 'object') {
      const s = findString(value, aliases, depth + 1);
      if (s !== undefined) return s;
    }
  }
  return undefined;
}

const ENERGY_CONTAINER_KEY = 'energy';
const ENERGY_IN_KWH_KEYS = new Set([
  'energyinkwh',
  'energycounterinkwh',
  'energycounterkwh',
  'energyunitkwh',
  'energycounterunit',
  'energyunit',
]);
const OPENBEKEN_LIVE_KEYS = new Set([
  'power',
  'apparentpower',
  'reactivepower',
  'factor',
  'powerfactor',
  'voltage',
  'current',
  'frequency',
]);

function parseFlagValue(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
    return undefined;
  }
  if (typeof value !== 'string') return undefined;
  const lower = value.trim().toLowerCase();
  if (!lower) return undefined;
  if (lower === 'kwh') return true;
  if (lower === 'wh') return false;
  if (['1', 'true', 'on', 'yes', 'ya'].includes(lower)) return true;
  if (['0', 'false', 'off', 'no', 'tidak'].includes(lower)) return false;
  return undefined;
}

function findEnergyInKwhFlag(
  source: unknown,
  depth = 0,
  seen = new Set<unknown>(),
): boolean | undefined {
  if (!source || typeof source !== 'object' || depth > 4 || seen.has(source)) return undefined;
  seen.add(source);
  const entries = Object.entries(source as Record<string, unknown>);
  for (const [key, value] of entries) {
    const normalized = normalizeKey(key);
    if (!ENERGY_IN_KWH_KEYS.has(normalized)) continue;
    if (normalized.endsWith('unit')) {
      if (typeof value === 'string') {
        const lower = value.toLowerCase();
        if (lower.includes('kwh')) return true;
        if (lower.includes('wh')) return false;
      }
    }
    const flag = parseFlagValue(value);
    if (flag !== undefined) return flag;
  }
  for (const [, value] of entries) {
    if (value && typeof value === 'object') {
      const flag = findEnergyInKwhFlag(value, depth + 1, seen);
      if (flag !== undefined) return flag;
    }
  }
  return undefined;
}

function findEnergyContainers(device: DeviceView): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  for (const source of [device.sensors, device.telemetry]) {
    if (!source || typeof source !== 'object') continue;
    for (const [key, value] of Object.entries(source)) {
      if (normalizeKey(key) !== ENERGY_CONTAINER_KEY) continue;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        out.push(value as Record<string, unknown>);
      }
    }
  }
  return out;
}

export function getDeviceClock(device?: DeviceView): DeviceClock {
  if (!device) return { present: false, valid: false };
  const raw =
    findString(device.sensors, ['time', 'localtime']) ??
    findString(device.telemetry, ['time', 'localtime']) ??
    findString(device.values, ['time', 'localtime']);
  if (!raw) return { present: false, valid: false };
  const match = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return { present: false, valid: false, raw };
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  const validDate =
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day;
  if (!validDate || year < 2024) return { present: true, valid: false, raw };
  return {
    present: true,
    valid: true,
    raw,
    date: `${match[1]}-${match[2]}-${match[3]}`,
  };
}

export function getDeviceMetrics(device?: DeviceView): DeviceMetrics {
  if (!device) {
    return {
      powerW: 0,
      voltageV: 0,
      currentA: 0,
      energyTodayKwh: undefined,
      energyTotalKwh: undefined,
      energyYesterdayKwh: undefined,
      energyHistoryKwh: [undefined, undefined, undefined, undefined],
      hasPower: false,
      hasVoltage: false,
      hasCurrent: false,
      hasEnergy: false,
      energyClockValid: false,
    };
  }
  const sources = [device.sensors, device.values, device.telemetry].filter(Boolean);
  const pick = (aliases: string[]) => {
    for (const source of sources) {
      const n = findNumeric(source, aliases);
      if (n !== undefined) return n;
    }
    return undefined;
  };
  // Topik live OpenBeken (<topic>/current/get, <topic>/power/get, ...) ada di values
  // dan harus menang atas snapshot Status 8/SENSOR yang bisa tertinggal.
  const liveSources = [device.values, device.sensors, device.telemetry].filter(Boolean);
  const pickLive = (aliases: string[]) => {
    for (const source of liveSources) {
      const n = findNumeric(source, aliases);
      if (n !== undefined) return n;
    }
    return undefined;
  };

  const power = pickLive(['power', 'powerw', 'watt', 'watts', 'activepower', 'realpower', 'apower']);
  const voltage = pickLive(['voltage', 'volt', 'voltagev']);
  let current = pickLive(['current', 'ampere', 'amp', 'currenta']);
  // Sebagian firmware melaporkan arus dalam mA.
  if (current !== undefined && current > 100) current = current / 1000;

  let totalKwh: number | undefined;
  let historyKwh: (number | undefined)[] = [undefined, undefined, undefined, undefined];

  // 1. OpenBeken: nilai dari topik <topic>/energycounter*/get ada di device.values.
  // Default OpenBeken memakai Wh; kalau flag "energy in kWh" aktif, nilai sudah kWh.
  const openInKwh =
    findEnergyInKwhFlag(device.values) ??
    findEnergyInKwhFlag(device.sensors) ??
    findEnergyInKwhFlag(device.telemetry) ??
    false;
  const openScale = openInKwh ? 1 : 0.001;
  const openTotal = findNumeric(device.values, ['energycounter']);
  const openToday = findNumeric(device.values, ['energycountertoday']);
  const openYesterday = findNumeric(device.values, ['energycounteryesterday']);
  const open2Days = findNumeric(device.values, ['energycounter2daysago']);
  const open3Days = findNumeric(device.values, ['energycounter3daysago']);
  if (openTotal !== undefined) totalKwh = openTotal * openScale;
  if (openToday !== undefined) historyKwh[0] = openToday * openScale;
  if (openYesterday !== undefined) historyKwh[1] = openYesterday * openScale;
  if (open2Days !== undefined) historyKwh[2] = open2Days * openScale;
  if (open3Days !== undefined) historyKwh[3] = open3Days * openScale;

  // 2. Status 8 / tele/SENSOR.
  const containers = findEnergyContainers(device);
  for (const container of containers) {
    const consumptionTotal = findNumeric(container, ['consumptiontotal']);
    if (consumptionTotal !== undefined) {
      // Ciri OpenBeken: semua field ENERGY dalam Wh.
      if (totalKwh === undefined) totalKwh = consumptionTotal * 0.001;
      const statusYesterday = findNumeric(container, ['yesterday']);
      if (historyKwh[1] === undefined && statusYesterday !== undefined) {
        historyKwh[1] = statusYesterday * 0.001;
      }
      const statusToday = findNumeric(container, ['today', 'consumptiontoday']);
      if (historyKwh[0] === undefined && statusToday !== undefined) {
        historyKwh[0] = statusToday * 0.001;
      }
      continue;
    }

    // Tasmota: ENERGY.Total, Today, Yesterday sudah dalam kWh.
    const tasmotaTotal = findNumeric(container, ['total', 'energytotal']);
    const tasmotaToday = findNumeric(container, ['today', 'energytoday']);
    const tasmotaYesterday = findNumeric(container, ['yesterday', 'energyyesterday']);
    if (tasmotaTotal !== undefined) totalKwh = tasmotaTotal;
    if (tasmotaToday !== undefined) historyKwh[0] = tasmotaToday;
    if (tasmotaYesterday !== undefined) historyKwh[1] = tasmotaYesterday;
  }

  // 3. Cadangan format datar untuk firmware lain yang kompatibel (dianggap kWh).
  const hasAnyHistory: boolean = historyKwh.some((value) => value !== undefined);
  if (totalKwh === undefined && !hasAnyHistory) {
    const today = pick(['today', 'energytoday', 'todaykwh', 'daily', 'dailypower']);
    const total = pick(['total', 'energytotal', 'totalpower', 'powertotal', 'energy']);
    const yesterday = pick(['yesterday', 'energyyesterday', 'yesterdaykwh']);
    if (today !== undefined) historyKwh[0] = today;
    if (yesterday !== undefined) historyKwh[1] = yesterday;
    if (total !== undefined) totalKwh = total;
  }

  const clock = getDeviceClock(device);
  const clockUsable = !clock.present || clock.valid;
  if (!clockUsable) {
    // Jangan tampilkan data harian dari jam perangkat yang belum sinkron.
    historyKwh = [undefined, undefined, undefined, undefined];
  }

  const clean = (value: number | undefined) =>
    value !== undefined && Number.isFinite(value) ? Math.max(0, value) : undefined;
  totalKwh = clean(totalKwh);
  historyKwh = historyKwh.map(clean);
  const energyTodayKwh = historyKwh[0];
  const energyYesterdayKwh = historyKwh[1];
  const hasEnergy =
    totalKwh !== undefined || historyKwh.some((value) => value !== undefined);

  return {
    powerW: Math.max(0, power ?? 0),
    voltageV: Math.max(0, voltage ?? 0),
    currentA: Math.max(0, current ?? 0),
    energyTodayKwh,
    energyTotalKwh: totalKwh,
    energyYesterdayKwh,
    energyHistoryKwh: historyKwh,
    hasPower: power !== undefined,
    hasVoltage: voltage !== undefined,
    hasCurrent: current !== undefined,
    hasEnergy,
    energyClockValid: clockUsable,
  };
}

export function isLiveEnergyField(key: string): boolean {
  return OPENBEKEN_LIVE_KEYS.has(normalizeKey(key));
}

export function devicePowerState(device: DeviceView | undefined, channel = 1): boolean {
  if (!device) return false;
  const direct = device.power[channel];
  if (typeof direct === 'boolean') return direct;
  // Beberapa perangkat OpenBeken mengirim relay di channel 0 / values.
  if (channel === 1) {
    const channelKeys = Object.keys(device.channels)
      .map(Number)
      .sort((a, b) => a - b);
    if (channelKeys.length > 0) {
      const first = device.channels[channelKeys[0]];
      if (first === 1) return true;
      if (first === 0) return false;
    }
    for (const key of ['POWER', 'Power', 'power', 'relay', 'Relay', 'state']) {
      const raw = device.values[key];
      if (raw !== undefined) {
        const lower = raw.trim().toLowerCase();
        if (['on', '1', 'true', 'nyala'].includes(lower)) return true;
        if (['off', '0', 'false', 'mati'].includes(lower)) return false;
      }
    }
  }
  return false;
}

export function devicePowerChannels(device: DeviceView | undefined): number[] {
  if (!device) return [1];
  const keys = new Set<number>();
  for (const key of Object.keys(device.power)) {
    const n = Number(key);
    if (Number.isFinite(n)) keys.add(n);
  }
  for (const key of Object.keys(device.channels)) {
    const n = Number(key);
    if (Number.isFinite(n)) keys.add(n + 1);
  }
  if (keys.size === 0) keys.add(1);
  return [...keys].sort((a, b) => a - b);
}

export function deviceIp(device?: DeviceView): string | undefined {
  if (!device) return undefined;
  return findString(device.values, ['ipaddress', 'ip', 'ipaddr', 'ipv4']) ?? findString(device.sensors, ['ipaddress', 'ip']);
}

export function formatWattParts(w: number): { value: string; unit: string } {
  if (!Number.isFinite(w)) return { value: '0', unit: 'W' };
  if (w >= 1000) return { value: (w / 1000).toFixed(2), unit: 'kW' };
  return {
    value: `${w >= 100 ? Math.round(w) : Math.round(w * 10) / 10}`,
    unit: 'W',
  };
}

export function formatWatt(w: number): string {
  const parts = formatWattParts(w);
  return `${parts.value} ${parts.unit}`;
}

export function formatKwh(kwh?: number): string {
  if (kwh === undefined || !Number.isFinite(kwh)) return '-';
  if (kwh < 0.01 && kwh > 0) return `${kwh.toFixed(4)} kWh`;
  return `${kwh.toFixed(2)} kWh`;
}

export function deviceSensorTemperature(device?: DeviceView): number | undefined {
  if (!device) return undefined;
  return findNumeric(device.sensors, ['temperature', 'temp', 'temperaturec']);
}

export function stateTone(device: DeviceView | undefined): 'online' | 'offline' | 'pending' {
  if (!device) return 'offline';
  if (device.online === false) return 'offline';
  if (device.online === true) return 'online';
  if (device.lastSeen) return 'online';
  return 'pending';
}

/** Uptime perangkat dalam detik, dipakai untuk mendeteksi restart. */
export function deviceUptimeSeconds(device?: DeviceView): number | undefined {
  if (!device) return undefined;
  const sources = [device.telemetry, device.sensors, device.values].filter(Boolean) as Record<
    string,
    unknown
  >[];
  for (const source of sources) {
    for (const [key, value] of Object.entries(source)) {
      const k = normalizeKey(key);
      if (k === 'uptimesec' || k === 'uptimeseconds') {
        const n = numericValue(value);
        if (n !== undefined && n >= 0) return n;
      }
      if (k === 'uptime' && typeof value === 'string') {
        const match = value.match(/(\d+)T(\d+):(\d+):(\d+)/i);
        if (match) {
          return (
            Number(match[1]) * 86400 +
            Number(match[2]) * 3600 +
            Number(match[3]) * 60 +
            Number(match[4])
          );
        }
        const n = numericValue(value);
        if (n !== undefined && n >= 0) return n;
      }
    }
  }
  return undefined;
}

/** Perkiraan daya semu (VA) hanya untuk perangkat yang punya data terpantau. */
export function deviceApparentVA(device?: DeviceView): number | undefined {
  const metrics = getDeviceMetrics(device);
  if (metrics.hasVoltage && metrics.hasCurrent) {
    return metrics.voltageV * metrics.currentA;
  }
  if (metrics.hasPower) return metrics.powerW / 0.9;
  return undefined;
}
