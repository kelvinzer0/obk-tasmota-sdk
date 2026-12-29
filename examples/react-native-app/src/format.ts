import { localeTag, t, weekdayLabel } from './i18n';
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
  if (topic === '*') return t('format_all_devices');
  return devices.find((d) => d.topic === topic)?.name ?? topic;
}

export function actionLabel(action: SceneActionKind): string {
  if (action === 'ON') return t('action_turn_on');
  if (action === 'OFF') return t('action_turn_off');
  return t('action_toggle_status');
}

export function actionShort(action: SceneActionKind): string {
  if (action === 'ON') return 'ON';
  if (action === 'OFF') return 'OFF';
  return 'TOGGLE';
}

export function formatDays(days: string): string {
  if (days === '1111111') return t('days_every_day');
  if (days === '0111110') return t('days_weekdays');
  if (days === '0000011' || days === '1000001') return t('days_weekend');
  const chosen = WEEKDAY_LABELS.map((_, index) => (days[index] === '1' ? weekdayLabel(index) : null))
    .filter((label): label is string => label !== null);
  return chosen.length ? chosen.join(', ') : t('days_none');
}

export function describeSchedule(schedule: ScheduleRule, devices: PairedDevice[]): string {
  return t('schedule_summary', {
    device: nameForTopic(devices, schedule.deviceTopic),
    action: schedule.action === 'ON' ? t('state_on') : t('state_off'),
    days: formatDays(schedule.days),
  });
}

export function describeTrigger(trigger: AutomationTrigger, devices: PairedDevice[]): string {
  switch (trigger.type) {
    case 'time':
      return t('trigger_time_desc', { time: trigger.time });
    case 'sunset':
      return t('trigger_sunset_desc');
    case 'power':
      return t('trigger_power_desc', {
        device: nameForTopic(devices, trigger.deviceTopic),
        operator: trigger.operator === 'above' ? t('operator_above') : t('operator_below'),
        threshold: trigger.threshold,
      });
    case 'state':
      return t('trigger_state_desc', {
        device: nameForTopic(devices, trigger.deviceTopic),
        state: trigger.state === 'ON' ? t('state_on_lower') : t('state_off_lower'),
      });
    case 'completion':
      return t('trigger_completion_desc', {
        device: nameForTopic(devices, trigger.deviceTopic),
        threshold: trigger.threshold,
        minutes: trigger.minutes,
      });
    default:
      return '';
  }
}

export function describeAction(action: AutomationAction, devices: PairedDevice[]): string {
  if (action.type === 'notify') return t('action_notify_desc', { message: action.message });
  return t('action_device_desc', {
    action: actionLabel(action.action),
    device: nameForTopic(devices, action.deviceTopic),
  });
}

export function describeAutomation(rule: AutomationRule, devices: PairedDevice[]): string {
  return t('automation_summary', {
    trigger: describeTrigger(rule.trigger, devices),
    action: describeAction(rule.action, devices),
  });
}

export function describeScene(scene: Scene, devices: PairedDevice[]): string {
  if (scene.actions.length === 0) return t('scene_empty_actions');
  return scene.actions
    .map((action) => `${actionShort(action.action)} ${nameForTopic(devices, action.deviceTopic)}`)
    .join(' • ');
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return t('duration_hms', {
      h,
      m: String(m).padStart(2, '0'),
      s: String(s).padStart(2, '0'),
    });
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return t('relative_no_data');
  const diff = Date.now() - timestamp;
  if (diff < 60_000) return t('relative_just_now');
  if (diff < 3_600_000) return t('relative_minutes_ago', { count: Math.floor(diff / 60_000) });
  if (diff < 86_400_000) return t('relative_hours_ago', { count: Math.floor(diff / 3_600_000) });
  return new Date(timestamp).toLocaleString(localeTag, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeGreeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 11) return t('greeting_morning');
  if (h < 15) return t('greeting_afternoon');
  if (h < 18) return t('greeting_evening');
  return t('greeting_night');
}

export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount)) return 'Rp 0';
  const rounded = Math.round(Math.max(0, amount));
  return `Rp ${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}
