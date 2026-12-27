import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Firmware } from 'obk-tasmota-mqtt';
import {
  ROOMS,
  defaultConfig,
  type AppConfig,
  type AutomationRule,
  type BrokerConfig,
  type DeviceIconKey,
  type DeviceTimer,
  type EnergyPoint,
  type PairedDevice,
  type ScheduleRule,
  type Scene,
} from './types';

const STORAGE_KEY = '@obk-tasmota/smart-home/v1';
const SHARE_TYPE = 'obk-smart-home-share';

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

const asString = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const asNumber = (v: unknown, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const asBoolean = (v: unknown, fallback = false) => (typeof v === 'boolean' ? v : fallback);

const sanitizeBroker = (value: unknown, fallback: BrokerConfig): BrokerConfig => {
  const b = asRecord(value);
  if (!b) return fallback;
  return {
    mode: b.mode === 'cloud' ? 'cloud' : 'local',
    url: asString(b.url, '').trim(),
    username: asString(b.username, ''),
    password: asString(b.password, ''),
  };
};

const sanitizeDevice = (value: unknown): PairedDevice | null => {
  const d = asRecord(value);
  if (!d) return null;
  const topic = asString(d.topic).trim();
  if (!topic) return null;
  const firmware: Firmware | undefined =
    d.firmware === 'tasmota' || d.firmware === 'openbeken'
      ? (d.firmware as Firmware)
      : undefined;
  const icon = asString(d.icon, 'plug') as DeviceIconKey;
  const room = asString(d.room, 'Lainnya');
  return {
    topic,
    fullTopic: asString(d.fullTopic) || undefined,
    firmware,
    name: asString(d.name, topic),
    room: (ROOMS as readonly string[]).includes(room) ? room : 'Lainnya',
    icon,
    createdAt: asNumber(d.createdAt, Date.now()),
    powerOnState: ['0', '1', '2', '3'].includes(asString(d.powerOnState))
      ? (asString(d.powerOnState) as PairedDevice['powerOnState'])
      : undefined,
    powerCal: asString(d.powerCal) || undefined,
    voltageCal: asString(d.voltageCal) || undefined,
    currentCal: asString(d.currentCal) || undefined,
  };
};

const sanitizeScene = (value: unknown): Scene | null => {
  const s = asRecord(value);
  if (!s) return null;
  const id = asString(s.id) || `scene_${Date.now()}`;
  const actions = Array.isArray(s.actions)
    ? s.actions
        .map((item) => {
          const a = asRecord(item);
          if (!a) return null;
          const action = a.action === 'ON' || a.action === 'OFF' || a.action === 'TOGGLE' ? a.action : null;
          const deviceTopic = asString(a.deviceTopic).trim();
          if (!action || !deviceTopic) return null;
          return { deviceTopic, action } as const;
        })
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
    : [];
  return {
    id,
    name: asString(s.name, 'Skenario'),
    emoji: asString(s.emoji, '⚡'),
    actions,
  };
};

const sanitizeSchedule = (value: unknown): ScheduleRule | null => {
  const s = asRecord(value);
  if (!s) return null;
  const deviceTopic = asString(s.deviceTopic).trim();
  const time = asString(s.time);
  if (!deviceTopic || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const days = /^[01]{7}$/.test(asString(s.days)) ? asString(s.days) : '1111111';
  return {
    id: asString(s.id) || `schedule_${Date.now()}`,
    deviceTopic,
    time,
    days,
    action: s.action === 'ON' ? 'ON' : 'OFF',
    enabled: asBoolean(s.enabled, true),
    firmwareStored: asBoolean(s.firmwareStored, false),
    firmwareIndex: typeof s.firmwareIndex === 'number' ? s.firmwareIndex : undefined,
    createdAt: asNumber(s.createdAt, Date.now()),
  };
};

const sanitizeTimer = (value: unknown): DeviceTimer | null => {
  const t = asRecord(value);
  if (!t) return null;
  const deviceTopic = asString(t.deviceTopic).trim();
  const endsAt = asNumber(t.endsAt, 0);
  if (!deviceTopic || !endsAt) return null;
  return {
    id: asString(t.id) || `timer_${Date.now()}`,
    deviceTopic,
    action: t.action === 'ON' ? 'ON' : 'OFF',
    minutes: asNumber(t.minutes, 1),
    endsAt,
  };
};

const sanitizeAutomation = (value: unknown): AutomationRule | null => {
  const a = asRecord(value);
  if (!a) return null;
  const tr = asRecord(a.trigger);
  const ac = asRecord(a.action);
  if (!tr || !ac) return null;

  let trigger: AutomationRule['trigger'] | null = null;
  if (tr.type === 'time' && typeof tr.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(tr.time)) {
    trigger = { type: 'time', time: tr.time };
  } else if (tr.type === 'sunset') {
    trigger = { type: 'sunset' };
  } else if (tr.type === 'power') {
    const deviceTopic = asString(tr.deviceTopic).trim();
    const threshold = asNumber(tr.threshold, NaN);
    if (deviceTopic && Number.isFinite(threshold)) {
      trigger = {
        type: 'power',
        deviceTopic,
        operator: tr.operator === 'below' ? 'below' : 'above',
        threshold,
      };
    }
  } else if (tr.type === 'state') {
    const deviceTopic = asString(tr.deviceTopic).trim();
    const state = tr.state === 'ON' ? 'ON' : tr.state === 'OFF' ? 'OFF' : null;
    if (deviceTopic && state) trigger = { type: 'state', deviceTopic, state };
  }
  if (!trigger) return null;

  let action: AutomationRule['action'] | null = null;
  if (ac.type === 'notify') {
    action = { type: 'notify', message: asString(ac.message, 'Notifikasi rumah pintar') };
  } else if (ac.type === 'device') {
    const deviceTopic = asString(ac.deviceTopic).trim();
    const kind = ac.action === 'ON' || ac.action === 'OFF' || ac.action === 'TOGGLE' ? ac.action : null;
    if (deviceTopic && kind) action = { type: 'device', deviceTopic, action: kind };
  }
  if (!action) return null;

  return {
    id: asString(a.id) || `automation_${Date.now()}`,
    name: asString(a.name, 'Otomasi'),
    enabled: asBoolean(a.enabled, true),
    trigger,
    action,
  };
};

const sanitizeEnergy = (value: unknown): Record<string, EnergyPoint[]> => {
  const src = asRecord(value);
  const out: Record<string, EnergyPoint[]> = {};
  if (!src) return out;
  for (const [topic, list] of Object.entries(src)) {
    if (!Array.isArray(list)) continue;
    out[topic] = list
      .map((item) => {
        const p = asRecord(item);
        if (!p || typeof p.date !== 'string') return null;
        const kwh = asNumber(p.kwh, 0);
        return { date: p.date, kwh: Math.max(0, kwh) };
      })
      .filter((p): p is EnergyPoint => Boolean(p))
      .slice(-180);
  }
  return out;
};

export function normalizeConfig(raw: unknown, fallback?: Partial<AppConfig>): AppConfig {
  const base = defaultConfig({
    brokerUrl: fallback?.broker?.url ?? '',
    username: fallback?.broker?.username ?? '',
    password: fallback?.broker?.password ?? '',
  });
  const root = asRecord(raw);
  if (!root) return { ...base, ...fallback };

  const devices = Array.isArray(root.devices)
    ? root.devices.map(sanitizeDevice).filter((d): d is PairedDevice => Boolean(d))
    : [];
  const scenes = Array.isArray(root.scenes)
    ? root.scenes.map(sanitizeScene).filter((s): s is Scene => Boolean(s))
    : base.scenes;
  const schedules = Array.isArray(root.schedules)
    ? root.schedules.map(sanitizeSchedule).filter((s): s is ScheduleRule => Boolean(s))
    : [];
  const timers = Array.isArray(root.timers)
    ? root.timers.map(sanitizeTimer).filter((t): t is DeviceTimer => Boolean(t))
    : [];
  const automations = Array.isArray(root.automations)
    ? root.automations.map(sanitizeAutomation).filter((a): a is AutomationRule => Boolean(a))
    : [];

  return {
    version: 1,
    houseName: asString(root.houseName, base.houseName).trim() || base.houseName,
    broker: sanitizeBroker(root.broker, fallback?.broker ?? base.broker),
    devices,
    scenes,
    schedules,
    timers,
    automations,
    energyHistory: sanitizeEnergy(root.energyHistory),
  };
}

export async function loadConfig(fallback: { brokerUrl: string; username: string; password: string }) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultConfig(fallback);
    }
    return normalizeConfig(JSON.parse(raw), defaultConfig(fallback));
  } catch {
    return defaultConfig(fallback);
  }
}

export async function saveConfig(config: AppConfig): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export async function clearConfigStorage(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

/**
 * Payload QR berisi konfigurasi lokal lengkap (perangkat + broker + kredensial)
 * supaya ponsel lain bisa memulihkannya lewat menu Backup & Pulihkan tanpa cloud.
 */
export function buildSharePayload(config: AppConfig): string {
  return JSON.stringify({
    type: SHARE_TYPE,
    version: 1,
    sharedAt: new Date().toISOString(),
    houseName: config.houseName,
    broker: config.broker,
    devices: config.devices,
    scenes: config.scenes,
    schedules: config.schedules,
    timers: config.timers,
    automations: config.automations,
  });
}

export function buildBackupJson(config: AppConfig): string {
  return JSON.stringify(config, null, 2);
}

export function parseImportedConfig(raw: string, fallback?: Partial<AppConfig>): AppConfig {
  const text = raw.trim();
  if (!text) throw new Error('Data kosong');
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Format JSON tidak valid');
  }
  const root = asRecord(parsed);
  if (!root) throw new Error('Backup harus berupa objek JSON');
  const isShare = root.type === SHARE_TYPE;
  const configRoot = isShare && asRecord(root.config) ? asRecord(root.config) : root;
  const config = normalizeConfig(configRoot, fallback);
  if (isShare && !config.broker.url) {
    throw new Error('QR/backup tidak memiliki konfigurasi broker MQTT');
  }
  return config;
}
