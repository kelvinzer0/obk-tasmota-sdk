import {
  WEEKDAY_LABELS,
  type AutomationAction,
  type AutomationRule,
  type AutomationTrigger,
  type PairedDevice,
  type ScheduleRule,
  type Scene,
  type SceneActionKind,
} from './types';

export function nameForTopic(devices: PairedDevice[], topic: string): string {
  if (topic === '*') return 'Semua perangkat';
  return devices.find((d) => d.topic === topic)?.name ?? topic;
}

export function actionLabel(action: SceneActionKind): string {
  if (action === 'ON') return 'Nyalakan';
  if (action === 'OFF') return 'Matikan';
  return 'Balikkan status';
}

export function actionShort(action: SceneActionKind): string {
  if (action === 'ON') return 'ON';
  if (action === 'OFF') return 'OFF';
  return 'TOGGLE';
}

export function formatDays(days: string): string {
  if (days === '1111111') return 'Setiap hari';
  if (days === '0111110') return 'Senin–Jumat';
  if (days === '0000011' || days === '1000001') return 'Akhir pekan';
  const chosen = WEEKDAY_LABELS.filter((_, index) => days[index] === '1');
  return chosen.length ? chosen.join(', ') : 'Tidak ada hari';
}

export function describeSchedule(schedule: ScheduleRule, devices: PairedDevice[]): string {
  return `${nameForTopic(devices, schedule.deviceTopic)} → ${
    schedule.action === 'ON' ? 'Nyala' : 'Mati'
  } • ${formatDays(schedule.days)}`;
}

export function describeTrigger(trigger: AutomationTrigger, devices: PairedDevice[]): string {
  switch (trigger.type) {
    case 'time':
      return `Setiap hari pukul ${trigger.time}`;
    case 'sunset':
      return 'Saat matahari terbenam (±18:00)';
    case 'power':
      return `Daya ${nameForTopic(devices, trigger.deviceTopic)} ${
        trigger.operator === 'above' ? 'di atas' : 'di bawah'
      } ${trigger.threshold} W`;
    case 'state':
      return `${nameForTopic(devices, trigger.deviceTopic)} ${
        trigger.state === 'ON' ? 'menyala' : 'mati'
      }`;
    case 'completion':
      return `Daya ${nameForTopic(devices, trigger.deviceTopic)} di bawah ${trigger.threshold} W selama ${trigger.minutes} menit`;
    default:
      return '';
  }
}

export function describeAction(action: AutomationAction, devices: PairedDevice[]): string {
  if (action.type === 'notify') return `Kirim notifikasi: “${action.message}”`;
  return `${actionLabel(action.action)} ${nameForTopic(devices, action.deviceTopic)}`;
}

export function describeAutomation(rule: AutomationRule, devices: PairedDevice[]): string {
  return `JIKA ${describeTrigger(rule.trigger, devices)} → MAKA ${describeAction(
    rule.action,
    devices,
  )}`;
}

export function describeScene(scene: Scene, devices: PairedDevice[]): string {
  if (scene.actions.length === 0) return 'Belum ada aksi';
  return scene.actions
    .map((action) => `${actionShort(action.action)} ${nameForTopic(devices, action.deviceTopic)}`)
    .join(' • ');
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}j ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}d`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return 'Belum ada data';
  const diff = Date.now() - timestamp;
  if (diff < 60_000) return 'Baru saja';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} menit lalu`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} jam lalu`;
  return new Date(timestamp).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeGreeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function localWeatherSummary(tempC?: number): {
  icon: 'sun' | 'moon';
  label: string;
  temp: string | null;
} {
  const hour = new Date().getHours();
  const icon = hour >= 6 && hour < 18 ? 'sun' : 'moon';
  const label = hour >= 6 && hour < 18 ? 'Cerah berawan' : 'Malam cerah';
  const temp = tempC !== undefined ? `${Math.round(tempC)}°C` : null;
  return { icon, label, temp };
}


export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rp 0';
  const rounded = Math.round(Math.max(0, amount));
  return `Rp ${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}
