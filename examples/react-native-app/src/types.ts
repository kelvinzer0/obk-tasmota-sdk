import type { Firmware } from 'obk-tasmota-mqtt';
import { t } from './i18n';

export const ROOMS = [
  'Ruang Tamu',
  'Kamar Tidur',
  'Dapur',
  'Kamar Mandi',
  'Garasi',
  'Lainnya',
] as const;

export const WEEKDAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

export type DeviceIconKey = 'switch' | 'plug' | 'light' | 'freezer' | 'ac' | 'sensor' | 'tv' | 'other';

export const ICON_OPTIONS: { key: DeviceIconKey; label: string }[] = [
  { key: 'switch', label: t('icon_switch') },
  { key: 'plug', label: t('icon_plug') },
  { key: 'light', label: t('icon_light') },
  { key: 'freezer', label: t('icon_freezer') },
  { key: 'ac', label: t('icon_ac') },
  { key: 'tv', label: t('icon_tv') },
  { key: 'sensor', label: t('icon_sensor') },
  { key: 'other', label: t('icon_other') },
];

export type PowerOnState = '0' | '1' | '2' | '3';

export interface PairedDevice {
  topic: string;
  fullTopic?: string;
  firmware?: Firmware;
  name: string;
  room: string;
  icon: DeviceIconKey;
  createdAt: number;
  powerOnState?: PowerOnState;
  powerCal?: string;
  voltageCal?: string;
  currentCal?: string;
  /** Total kWh perangkat pada checkpoint sinkronisasi terakhir. */
  lastTotalKwh?: number;
  /** Waktu (epoch ms) checkpoint sinkronisasi terakhir. */
  lastSyncAt?: number;
}

export type SceneActionKind = 'ON' | 'OFF' | 'TOGGLE';

export interface SceneAction {
  /** `*` berarti semua perangkat yang terpasang. */
  deviceTopic: string;
  action: SceneActionKind;
}

export interface Scene {
  id: string;
  name: string;
  emoji: string;
  actions: SceneAction[];
}

export interface ScheduleRule {
  id: string;
  deviceTopic: string;
  /** HH:MM 24 jam. */
  time: string;
  /** 7 digit 0/1 format Tasmota: SMTWTFS (Minggu..Sabtu). */
  days: string;
  action: 'ON' | 'OFF';
  enabled: boolean;
  /** true jika rutinitas sudah ditulis ke memori perangkat (Tasmota Timer). */
  firmwareStored: boolean;
  firmwareIndex?: number;
  createdAt: number;
}

export interface DeviceTimer {
  id: string;
  deviceTopic: string;
  action: 'ON' | 'OFF';
  minutes: number;
  endsAt: number;
  /** Channel relay yang dikendalikan (default 1). */
  channel?: number;
  /** true jika timer sudah diprogram ke firmware perangkat. */
  firmwareStored?: boolean;
  firmware?: Firmware;
  /** Slot Rule Tasmota (1..3). */
  ruleSlot?: number;
  /** Slot RuleTimer Tasmota (1..8). */
  timerIndex?: number;
  /** ID addRepeatingEventID OpenBeken. */
  repeatingId?: number;
  /** Uptime perangkat saat timer dibuat, untuk mendeteksi restart. */
  uptimeAtStart?: number;
}

export type AutomationTrigger =
  | { type: 'time'; time: string }
  | { type: 'sunset' }
  | { type: 'power'; deviceTopic: string; operator: 'above' | 'below'; threshold: number }
  | { type: 'state'; deviceTopic: string; state: 'ON' | 'OFF' }
  | { type: 'completion'; deviceTopic: string; threshold: number; minutes: number };

export type AutomationAction =
  | { type: 'device'; deviceTopic: string; action: SceneActionKind }
  | { type: 'notify'; message: string };

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  action: AutomationAction;
}

export interface BrokerConfig {
  mode: 'local' | 'cloud';
  url: string;
  username: string;
  password: string;
}

export interface EnergyPoint {
  /** YYYY-MM-DD */
  date: string;
  kwh: number;
}

export interface AppPreferences {
  /** Tarif listrik dalam Rupiah per kWh (opsional). */
  tariffPerKwh?: number;
  /** Batas daya rumah dalam VA untuk peringatan perkiraan (opsional). */
  powerLimitVa?: number;
}

export interface AppConfig {
  version: 1;
  houseName: string;
  broker: BrokerConfig;
  devices: PairedDevice[];
  scenes: Scene[];
  schedules: ScheduleRule[];
  timers: DeviceTimer[];
  automations: AutomationRule[];
  energyHistory: Record<string, EnergyPoint[]>;
  /** Preferensi tambahan; field opsional agar data lama tetap terbaca. */
  preferences: AppPreferences;
}

export const makeId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function defaultConfig(seed: {
  brokerUrl: string;
  username: string;
  password: string;
}): AppConfig {
  return {
    version: 1,
    houseName: t('default_house_name'),
    broker: {
      mode: 'local',
      url: seed.brokerUrl,
      username: seed.username,
      password: seed.password,
    },
    devices: [],
    scenes: [
      {
        id: 'scene_sleep',
        name: t('default_scene_sleep_name'),
        emoji: '🌙',
        actions: [{ deviceTopic: '*', action: 'OFF' }],
      },
    ],
    schedules: [],
    timers: [],
    automations: [],
    energyHistory: {},
    preferences: {},
  };
}

export function dateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(key: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return key;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(
    date.getUTCDate(),
  ).padStart(2, '0')}`;
}

export function dateFromKey(key: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function inferDeviceIcon(name: string, topic: string): DeviceIconKey {
  const text = `${name} ${topic}`.toLowerCase();
  if (/freezer|kulkas|fridge|chiller|pendingin/.test(text)) return 'freezer';
  if (/\bac\b|air conditioner|pendingin ruang/.test(text)) return 'ac';
  if (/tv|televisi/.test(text)) return 'tv';
  if (/sensor|meter|monitor/.test(text)) return 'sensor';
  if (/plug|stopkontak|colokan|charger/.test(text)) return 'plug';
  if (/lampu|lamp|light|strip|bulb|teras/.test(text)) return 'light';
  if (/saklar|switch|relay|kamar|dapur|ruang/.test(text)) return 'switch';
  return 'plug';
}
