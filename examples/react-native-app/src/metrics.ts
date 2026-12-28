import type { DeviceView } from './useTasmotaDevices';

export interface DeviceMetrics {
  powerW: number;
  voltageV: number;
  currentA: number;
  energyTodayKwh: number;
  energyTotalKwh: number;
  hasPower: boolean;
  hasVoltage: boolean;
  hasCurrent: boolean;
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

export function getDeviceMetrics(device?: DeviceView): DeviceMetrics {
  if (!device) {
    return {
      powerW: 0,
      voltageV: 0,
      currentA: 0,
      energyTodayKwh: 0,
      energyTotalKwh: 0,
      hasPower: false,
      hasVoltage: false,
      hasCurrent: false,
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

  const power = pick(['power', 'powerw', 'watt', 'watts', 'activepower', 'realpower', 'apower']);
  const voltage = pick(['voltage', 'volt', 'voltagev']);
  let current = pick(['current', 'ampere', 'amp', 'currenta']);
  // Sebagian firmware melaporkan arus dalam mA.
  if (current !== undefined && current > 100) current = current / 1000;
  const today = pick(['today', 'energytoday', 'todaykwh', 'daily', 'dailypower']);
  const total = pick([
    'total',
    'energytotal',
    'totalstarttime',
    'totalpower',
    'powertotal',
    'energy',
  ]);

  return {
    powerW: Math.max(0, power ?? 0),
    voltageV: Math.max(0, voltage ?? 0),
    currentA: Math.max(0, current ?? 0),
    energyTodayKwh: Math.max(0, today ?? 0),
    energyTotalKwh: Math.max(0, total ?? 0),
    hasPower: power !== undefined,
    hasVoltage: voltage !== undefined,
    hasCurrent: current !== undefined,
  };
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

export function formatKwh(kwh: number): string {
  if (!Number.isFinite(kwh)) return '0 kWh';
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
