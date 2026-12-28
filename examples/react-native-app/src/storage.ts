import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Firmware } from 'obk-tasmota-mqtt';
import {
  ROOMS,
  defaultConfig,
  type AppConfig,
  type AppPreferences,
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
  const lastTotalKwh =
    typeof d.lastTotalKwh === 'number' &&
    Number.isFinite(d.lastTotalKwh) &&
    d.lastTotalKwh >= 0
      ? d.lastTotalKwh
      : undefined;
  const lastSyncAt =
    typeof d.lastSyncAt === 'number' && Number.isFinite(d.lastSyncAt) && d.lastSyncAt > 0
      ? d.lastSyncAt
      : undefined;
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
    lastTotalKwh,
    lastSyncAt,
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

const positiveInt = (value: unknown, min: number, max: number): number | undefined => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  const n = Math.round(value);
  return n >= min && n <= max ? n : undefined;
};

const sanitizeTimer = (value: unknown): DeviceTimer | null => {
  const t = asRecord(value);
  if (!t) return null;
  const deviceTopic = asString(t.deviceTopic).trim();
  const endsAt = asNumber(t.endsAt, 0);
  if (!deviceTopic || !endsAt) return null;
  const firmware =
    t.firmware === 'tasmota' || t.firmware === 'openbeken'
      ? (t.firmware as DeviceTimer['firmware'])
      : undefined;
  return {
    id: asString(t.id) || `timer_${Date.now()}`,
    deviceTopic,
    action: t.action === 'ON' ? 'ON' : 'OFF',
    minutes: asNumber(t.minutes, 1),
    endsAt,
    channel: positiveInt(t.channel, 1, 32) ?? 1,
    firmwareStored: asBoolean(t.firmwareStored, false),
    firmware,
    ruleSlot: positiveInt(t.ruleSlot, 1, 3),
    timerIndex: positiveInt(t.timerIndex, 1, 8),
    repeatingId: positiveInt(t.repeatingId, 1, 1_000_000),
    uptimeAtStart:
      typeof t.uptimeAtStart === 'number' && Number.isFinite(t.uptimeAtStart) && t.uptimeAtStart >= 0
        ? t.uptimeAtStart
        : undefined,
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
  } else if (tr.type === 'completion') {
    const deviceTopic = asString(tr.deviceTopic).trim();
    const threshold = asNumber(tr.threshold, NaN);
    const minutes = asNumber(tr.minutes, NaN);
    if (deviceTopic && Number.isFinite(threshold) && threshold >= 0 && Number.isFinite(minutes) && minutes >= 1) {
      trigger = {
        type: 'completion',
        deviceTopic,
        threshold,
        minutes: Math.min(1440, Math.round(minutes)),
      };
    }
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

const sanitizePreferences = (value: unknown): AppPreferences => {
  const p = asRecord(value);
  if (!p) return {};
  const tariff = asNumber(p.tariffPerKwh, NaN);
  const limit = asNumber(p.powerLimitVa, NaN);
  const out: AppPreferences = {};
  if (Number.isFinite(tariff) && tariff > 0) out.tariffPerKwh = tariff;
  if (Number.isFinite(limit) && limit > 0) out.powerLimitVa = limit;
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
    preferences: sanitizePreferences(root.preferences),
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
    energyHistory: config.energyHistory,
    preferences: config.preferences,
  });
}

export function buildBackupJson(
  config: AppConfig,
  options: { includePassword?: boolean } = {},
): string {
  const output: AppConfig = {
    ...config,
    broker: {
      ...config.broker,
      password: options.includePassword ? config.broker.password : '',
    },
  };
  return JSON.stringify(output, null, 2);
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
  let configRoot = isShare && asRecord(root.config) ? asRecord(root.config) : root;
  if (!configRoot) throw new Error('Struktur file backup tidak dikenali');

  const invalid = (message: string): never => {
    throw new Error(message);
  };

  // Backup dari aplikasi selalu memuat konfigurasi broker dan daftar perangkat.
  if (!('broker' in configRoot) || !('devices' in configRoot)) {
    invalid('File bukan backup rumah pintar yang valid: broker atau perangkat tidak ditemukan');
  }
  if ('houseName' in configRoot && typeof configRoot.houseName !== 'string') {
    invalid('Nama rumah pada backup harus berupa teks');
  }
  if ('preferences' in configRoot && !asRecord(configRoot.preferences)) {
    invalid('Preferensi pada backup tidak valid');
  }
  if ('energyHistory' in configRoot && !asRecord(configRoot.energyHistory)) {
    invalid('Riwayat energi pada backup tidak valid');
  }

  const rawBroker = asRecord(configRoot.broker);
  if (!rawBroker) invalid('Konfigurasi broker pada backup tidak valid');
  if (rawBroker) {
    if (rawBroker.mode !== undefined && rawBroker.mode !== 'local' && rawBroker.mode !== 'cloud') {
      invalid('Mode broker pada backup tidak valid');
    }
    if (typeof rawBroker.url !== 'string') invalid('Alamat broker pada backup harus berupa teks');
    for (const key of ['username', 'password'] as const) {
      if (key in rawBroker && typeof rawBroker[key] !== 'string') {
        invalid(`Kolom ${key} broker pada backup harus berupa teks`);
      }
    }
  }

  for (const key of ['devices', 'scenes', 'schedules', 'timers', 'automations'] as const) {
    if (!(key in configRoot)) continue;
    const list = configRoot[key];
    if (!Array.isArray(list)) invalid(`Bagian "${key}" pada backup harus berupa daftar`);
    for (const item of list as unknown[]) {
      if (!asRecord(item)) invalid(`Isi daftar "${key}" pada backup tidak valid`);
    }
  }

  const devices = configRoot.devices as unknown[] | undefined;
  if (devices) {
    for (const item of devices) {
      const device = asRecord(item)!;
      if (typeof device.topic !== 'string' || !device.topic.trim()) {
        invalid('Setiap perangkat pada backup harus memiliki topic');
      }
      if ('name' in device && typeof device.name !== 'string') {
        invalid('Nama perangkat pada backup harus berupa teks');
      }
      if (
        device.firmware !== undefined &&
        device.firmware !== 'tasmota' &&
        device.firmware !== 'openbeken'
      ) {
        invalid('Firmware perangkat pada backup tidak dikenal');
      }
      if (
        device.lastTotalKwh !== undefined &&
        (typeof device.lastTotalKwh !== 'number' ||
          !Number.isFinite(device.lastTotalKwh) ||
          device.lastTotalKwh < 0)
      ) {
        invalid('Total kWh terakhir pada backup tidak valid');
      }
      if (
        device.lastSyncAt !== undefined &&
        (typeof device.lastSyncAt !== 'number' ||
          !Number.isFinite(device.lastSyncAt) ||
          device.lastSyncAt <= 0)
      ) {
        invalid('Waktu sinkronisasi terakhir pada backup tidak valid');
      }
    }
  }

  if (Array.isArray(configRoot.scenes)) {
    for (const item of configRoot.scenes) {
      const scene = asRecord(item)!;
      if (
        typeof scene.id !== 'string' ||
        !scene.id.trim() ||
        typeof scene.name !== 'string' ||
        !Array.isArray(scene.actions)
      ) {
        invalid('Skenario pada backup tidak valid');
      }
      if ('emoji' in scene && typeof scene.emoji !== 'string') {
        invalid('Emoji skenario pada backup harus berupa teks');
      }
      for (const actionItem of scene.actions as unknown[]) {
        const action = asRecord(actionItem);
        if (
          !action ||
          typeof action.deviceTopic !== 'string' ||
          !action.deviceTopic.trim() ||
          (action.action !== 'ON' && action.action !== 'OFF' && action.action !== 'TOGGLE')
        ) {
          invalid('Aksi skenario pada backup tidak valid');
        }
      }
    }
  }

  if (Array.isArray(configRoot.schedules)) {
    for (const item of configRoot.schedules) {
      const schedule = asRecord(item)!;
      if (
        typeof schedule.id !== 'string' ||
        !schedule.id.trim() ||
        typeof schedule.deviceTopic !== 'string' ||
        !schedule.deviceTopic.trim() ||
        typeof schedule.time !== 'string' ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.time) ||
        (schedule.action !== 'ON' && schedule.action !== 'OFF')
      ) {
        invalid('Jadwal pada backup tidak valid');
      }
      if ('days' in schedule && (typeof schedule.days !== 'string' || !/^[01]{7}$/.test(schedule.days))) {
        invalid('Hari jadwal pada backup tidak valid');
      }
      if ('enabled' in schedule && typeof schedule.enabled !== 'boolean') {
        invalid('Status jadwal pada backup tidak valid');
      }
      if ('firmwareStored' in schedule && typeof schedule.firmwareStored !== 'boolean') {
        invalid('Status firmware jadwal pada backup tidak valid');
      }
      if (
        schedule.firmwareIndex !== undefined &&
        (typeof schedule.firmwareIndex !== 'number' ||
          !Number.isInteger(schedule.firmwareIndex) ||
          schedule.firmwareIndex < 1 ||
          schedule.firmwareIndex > 16)
      ) {
        invalid('Indeks timer firmware jadwal pada backup tidak valid');
      }
    }
  }

  if (Array.isArray(configRoot.timers)) {
    for (const item of configRoot.timers) {
      const timer = asRecord(item)!;
      if (
        typeof timer.id !== 'string' ||
        !timer.id.trim() ||
        typeof timer.deviceTopic !== 'string' ||
        !timer.deviceTopic.trim() ||
        typeof timer.endsAt !== 'number' ||
        !Number.isFinite(timer.endsAt) ||
        timer.endsAt <= 0 ||
        (timer.action !== 'ON' && timer.action !== 'OFF') ||
        typeof timer.minutes !== 'number' ||
        !Number.isFinite(timer.minutes) ||
        timer.minutes <= 0
      ) {
        invalid('Timer pada backup tidak valid');
      }
      if (
        timer.channel !== undefined &&
        (typeof timer.channel !== 'number' || !Number.isInteger(timer.channel) || timer.channel < 1 || timer.channel > 32)
      ) {
        invalid('Channel timer pada backup tidak valid');
      }
      if (
        timer.firmware !== undefined &&
        timer.firmware !== 'tasmota' &&
        timer.firmware !== 'openbeken'
      ) {
        invalid('Firmware timer pada backup tidak dikenal');
      }
      if ('firmwareStored' in timer && typeof timer.firmwareStored !== 'boolean') {
        invalid('Status firmware timer pada backup tidak valid');
      }
      if (
        timer.ruleSlot !== undefined &&
        (typeof timer.ruleSlot !== 'number' || !Number.isInteger(timer.ruleSlot) || timer.ruleSlot < 1 || timer.ruleSlot > 3)
      ) {
        invalid('Slot rule timer pada backup tidak valid');
      }
      if (
        timer.timerIndex !== undefined &&
        (typeof timer.timerIndex !== 'number' || !Number.isInteger(timer.timerIndex) || timer.timerIndex < 1 || timer.timerIndex > 8)
      ) {
        invalid('Indeks RuleTimer pada backup tidak valid');
      }
      if (
        timer.repeatingId !== undefined &&
        (typeof timer.repeatingId !== 'number' ||
          !Number.isInteger(timer.repeatingId) ||
          timer.repeatingId < 1 ||
          timer.repeatingId > 1_000_000)
      ) {
        invalid('ID repeating event pada backup tidak valid');
      }
      if (
        timer.uptimeAtStart !== undefined &&
        (typeof timer.uptimeAtStart !== 'number' ||
          !Number.isFinite(timer.uptimeAtStart) ||
          timer.uptimeAtStart < 0)
      ) {
        invalid('Uptime timer pada backup tidak valid');
      }
    }
  }

  if (Array.isArray(configRoot.automations)) {
    for (const item of configRoot.automations) {
      const automation = asRecord(item)!;
      const trigger = asRecord(automation.trigger);
      const action = asRecord(automation.action);
      if (
        typeof automation.id !== 'string' ||
        !automation.id.trim() ||
        typeof automation.name !== 'string' ||
        !trigger ||
        !action
      ) {
        invalid('Otomasi pada backup tidak valid');
      }
      if ('enabled' in automation && typeof automation.enabled !== 'boolean') {
        invalid('Status otomasi pada backup tidak valid');
      }
      if (!trigger || !action) invalid('Otomasi pada backup tidak valid');
      const tr: Record<string, unknown> = trigger!;
      const ac: Record<string, unknown> = action!;
      let validTrigger = false;
      if (tr.type === 'time') {
        validTrigger = typeof tr.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(tr.time);
      } else if (tr.type === 'sunset') {
        validTrigger = true;
      } else if (tr.type === 'power') {
        validTrigger =
          typeof tr.deviceTopic === 'string' &&
          tr.deviceTopic.trim().length > 0 &&
          (tr.operator === 'above' || tr.operator === 'below') &&
          typeof tr.threshold === 'number' &&
          Number.isFinite(tr.threshold);
      } else if (tr.type === 'state') {
        validTrigger =
          typeof tr.deviceTopic === 'string' &&
          tr.deviceTopic.trim().length > 0 &&
          (tr.state === 'ON' || tr.state === 'OFF');
      } else if (tr.type === 'completion') {
        validTrigger =
          typeof tr.deviceTopic === 'string' &&
          tr.deviceTopic.trim().length > 0 &&
          typeof tr.threshold === 'number' &&
          Number.isFinite(tr.threshold) &&
          tr.threshold >= 0 &&
          typeof tr.minutes === 'number' &&
          Number.isFinite(tr.minutes) &&
          tr.minutes >= 1;
      }
      if (!validTrigger) invalid('Pemicu otomasi pada backup tidak valid');

      let validAction = false;
      if (ac.type === 'notify') {
        validAction = ac.message === undefined || typeof ac.message === 'string';
      } else if (ac.type === 'device') {
        validAction =
          typeof ac.deviceTopic === 'string' &&
          ac.deviceTopic.trim().length > 0 &&
          (ac.action === 'ON' || ac.action === 'OFF' || ac.action === 'TOGGLE');
      }
      if (!validAction) invalid('Aksi otomasi pada backup tidak valid');
    }
  }

  const energyHistory = asRecord(configRoot.energyHistory);
  if (energyHistory) {
    for (const points of Object.values(energyHistory)) {
      if (!Array.isArray(points)) invalid('Riwayat energi pada backup harus berupa daftar');
      for (const pointItem of points as unknown[]) {
        const point = asRecord(pointItem);
        if (!point || typeof point.date !== 'string' || typeof point.kwh !== 'number') {
          invalid('Data riwayat energi pada backup tidak valid');
        }
      }
    }
  }

  const preferences = asRecord(configRoot.preferences);
  if (preferences) {
    for (const key of ['tariffPerKwh', 'powerLimitVa'] as const) {
      if (key in preferences) {
        const value = preferences[key];
        if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
          invalid('Preferensi energi pada backup tidak valid');
        }
      }
    }
  }

  if (rawBroker && !asString(rawBroker.password).trim() && fallback?.broker?.password) {
    // File tanpa password tidak menghapus password yang sudah tersimpan.
    configRoot = {
      ...configRoot,
      broker: { ...rawBroker, password: fallback.broker.password },
    };
  }

  const config = normalizeConfig(configRoot, fallback);
  if (isShare && !config.broker.url) {
    throw new Error('QR/backup tidak memiliki konfigurasi broker MQTT');
  }
  return config;
}
