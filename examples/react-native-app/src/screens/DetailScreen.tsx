import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Calendar,
  ChevronLeft,
  Gauge,
  Plug,
  Plus,
  Power,
  Settings,
  Timer,
  Trash2,
  Zap,
} from 'lucide-react-native';
import { colors, radii, shadows, silverGradient, spacing } from '../theme';
import {
  type AppConfig,
  type DeviceTimer,
  type PairedDevice,
  type PowerOnState,
  type ScheduleRule,
} from '../types';
import { dateFromKey, dateKey, shiftDateKey } from '../types';
import type { DeviceView } from '../useTasmotaDevices';
import {
  devicePowerChannels,
  devicePowerState,
  formatKwh,
  formatWattParts,
  getDeviceClock,
  getDeviceMetrics,
  deviceIp,
} from '../metrics';
import {
  describeSchedule,
  formatCountdown,
  formatCurrency,
  formatRelativeTime,
} from '../format';
import { normalizeCurrencyCode } from '../currency';
import { Button, Card, Chip, Input, Pill, SettingRow } from '../components/ui';
import { EditSheet, SheetInput } from '../components/EditSheet';
import { Pager } from '../components/Pager';
import { useNow } from '../useNow';
import { roomLabel, t, useLocale, weekdayLabel } from '../i18n';

const TIMER_PRESETS = [5, 15, 30, 60, 120];
const POWER_ON_STATES: { value: PowerOnState; labelKey: string; hintKey: string }[] = [
  { value: '0', labelKey: 'power_on_off_label', hintKey: 'power_on_off_hint' },
  { value: '1', labelKey: 'power_on_on_label', hintKey: 'power_on_on_hint' },
  { value: '2', labelKey: 'power_on_toggle_label', hintKey: 'power_on_toggle_hint' },
  { value: '3', labelKey: 'power_on_last_label', hintKey: 'power_on_last_hint' },
];

const safeHaptic = async (style = Haptics.ImpactFeedbackStyle.Medium) => {
  try {
    await Haptics.impactAsync(style);
  } catch {
    // Haptics tidak tersedia di sebagian perangkat/emulator.
  }
};

function Chart({
  values,
  labels,
  mode,
}: {
  values: (number | undefined)[];
  labels: string[];
  mode: 'daily' | 'weekly';
}) {
  const max = Math.max(
    ...values.filter((value): value is number => value !== undefined),
    0.0001,
  );
  return (
    <View style={styles.chart}>
      {values.map((value, index) => {
        const missing = value === undefined;
        const numericValue = value ?? 0;
        const height = numericValue > 0 ? Math.max(5, (numericValue / max) * 92) : 4;
        return (
          <View key={`${labels[index]}-${index}`} style={styles.barColumn}>
            <View style={styles.barTrack}>
              {!missing && numericValue > 0 ? (
                <View
                  style={[
                    styles.barFill,
                    { height },
                    mode === 'weekly' && styles.barFillWeekly,
                  ]}
                />
              ) : (
                <View style={styles.barEmpty} />
              )}
            </View>
            <Text style={styles.barValue} numberOfLines={1}>
              {missing
                ? '-'
                : numericValue > 0
                  ? numericValue.toFixed(numericValue < 0.1 ? 3 : 2)
                  : '0'}
            </Text>
            <Text style={styles.barLabel} numberOfLines={1}>
              {labels[index]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function DetailScreen({
  config,
  meta,
  device,
  connected,
  schedules,
  timers,
  brokerUrl,
  onBack,
  onToggle,
  onStartTimer,
  onCancelTimer,
  onAddSchedule,
  onDeleteSchedule,
  onRunCommand,
  onUpdateMeta,
  onDeleteDevice,
}: {
  config: AppConfig;
  meta: PairedDevice;
  device?: DeviceView;
  connected: boolean;
  schedules: ScheduleRule[];
  timers: DeviceTimer[];
  brokerUrl: string;
  onBack: () => void;
  onToggle: (topic: string, channel: number, on: boolean) => void;
  onStartTimer: (
    topic: string,
    action: 'ON' | 'OFF',
    minutes: number,
    channel?: number,
  ) => Promise<boolean>;
  onCancelTimer: (id: string) => void;
  onAddSchedule: (topic?: string) => void;
  onDeleteSchedule: (id: string) => void;
  onRunCommand: (topic: string, name: string, payload: string) => Promise<boolean>;
  onUpdateMeta: (topic: string, patch: Partial<PairedDevice>) => void;
  onDeleteDevice: (topic: string) => void;
}) {
  const now = useNow(1000);
  const [channel, setChannel] = useState(1);
  const [chartMode, setChartMode] = useState<'daily' | 'weekly'>('daily');
  const [timerMinutes, setTimerMinutes] = useState('30');
  const [timerAction, setTimerAction] = useState<'ON' | 'OFF'>('OFF');
  const [timerError, setTimerError] = useState<string | null>(null);
  const [timerBusy, setTimerBusy] = useState(false);
  const [powerOnState, setPowerOnState] = useState<PowerOnState>(meta.powerOnState ?? '3');
  const [powerCal, setPowerCal] = useState(meta.powerCal ?? '');
  const [voltageCal, setVoltageCal] = useState(meta.voltageCal ?? '');
  const [currentCal, setCurrentCal] = useState(meta.currentCal ?? '');
  const [calMessage, setCalMessage] = useState<string | null>(null);
  const [nameSheetOpen, setNameSheetOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(meta.name);
  const [nameError, setNameError] = useState<string | null>(null);

  const channels = useMemo(() => devicePowerChannels(device), [device]);

  useEffect(() => {
    setChannel(channels[0] ?? 1);
  }, [meta.topic]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!channels.includes(channel)) setChannel(channels[0] ?? 1);
  }, [channels, channel]);

  useEffect(() => {
    setPowerOnState(meta.powerOnState ?? '3');
    setPowerCal(meta.powerCal ?? '');
    setVoltageCal(meta.voltageCal ?? '');
    setCurrentCal(meta.currentCal ?? '');
    setNameDraft(meta.name);
    setNameSheetOpen(false);
    setNameError(null);
    setCalMessage(null);
    setTimerError(null);
    setTimerBusy(false);
    setChartMode('daily');
  }, [meta.topic]); // eslint-disable-line react-hooks/exhaustive-deps

  const locale = useLocale();
  const metrics = useMemo(() => getDeviceMetrics(device), [device]);
  const deviceClock = useMemo(() => getDeviceClock(device), [device]);
  const powerText = metrics.hasPower
    ? formatWattParts(metrics.powerW)
    : { value: '--', unit: 'W' };
  const isOn = devicePowerState(device, channel);
  const pending = Boolean(device?.pendingPower?.[channel]);
  const unresponsive = Boolean(device?.powerUnresponsive?.[channel]);
  const offline = !connected || !device || device.online === false;
  const tariff = config.preferences.tariffPerKwh;
  const currency = normalizeCurrencyCode(config.preferences.currency);
  const deviceSchedules = schedules.filter((item) => item.deviceTopic === meta.topic);
  const deviceTimers = timers.filter((item) => item.deviceTopic === meta.topic);
  const activeTimer = [...deviceTimers].sort((a, b) => a.endsAt - b.endsAt)[0];

  const metricsValues = useMemo(() => {
    const stored = config.energyHistory[meta.topic] ?? [];
    const byDate = new Map(stored.map((p) => [p.date, p.kwh]));
    // Tanggal acuan mengikuti jam perangkat bila sudah sinkron.
    const today =
      deviceClock.valid && deviceClock.date ? deviceClock.date : dateKey(new Date());
    const todayValue =
      metrics.energyTodayKwh !== undefined
        ? metrics.energyTodayKwh
        : byDate.get(today);

    const daily: (number | undefined)[] = [];
    const dailyLabels: string[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const key = shiftDateKey(today, -i);
      const d = dateFromKey(key);
      daily.push(key === today ? todayValue : byDate.get(key));
      dailyLabels.push(d ? weekdayLabel(d.getDay()) : key.slice(5));
    }

    const weekly: (number | undefined)[] = [];
    const weeklyLabels = [
      t('chart_week_minus_3'),
      t('chart_week_minus_2'),
      t('chart_week_minus_1'),
      t('chart_week_now'),
    ];
    for (let week = 3; week >= 0; week -= 1) {
      let sum = 0;
      let hasAny = false;
      for (let day = 0; day < 7; day += 1) {
        const key = shiftDateKey(today, -(week * 7 + day));
        const value = key === today ? todayValue : byDate.get(key);
        if (value === undefined) continue;
        hasAny = true;
        sum += value;
      }
      weekly.push(hasAny ? sum : undefined);
    }

    const monthPrefix = today.slice(0, 7);
    let monthTotal: number | undefined;
    for (const [key, value] of byDate.entries()) {
      if (key.startsWith(monthPrefix) && key !== today) {
        monthTotal = (monthTotal ?? 0) + value;
      }
    }
    if (todayValue !== undefined) monthTotal = (monthTotal ?? 0) + todayValue;

    const periodKwh =
      metrics.energyClockValid &&
      metrics.energyTotalKwh !== undefined &&
      meta.lastTotalKwh !== undefined &&
      metrics.energyTotalKwh >= meta.lastTotalKwh
        ? metrics.energyTotalKwh - meta.lastTotalKwh
        : undefined;

    return {
      daily,
      dailyLabels,
      weekly,
      weeklyLabels,
      monthTotal,
      todayValue,
      periodKwh,
    };
  }, [
    config.energyHistory,
    meta.topic,
    meta.lastTotalKwh,
    metrics.energyTodayKwh,
    metrics.energyTotalKwh,
    metrics.energyClockValid,
    deviceClock.valid,
    deviceClock.date,
    locale,
  ]);

  const updateChannelPower = () => {
    if (offline || pending) return;
    void safeHaptic();
    onToggle(meta.topic, channel, !isOn);
  };

  const startTimer = async () => {
    const minutes = Number(timerMinutes.replace(',', '.'));
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
      setTimerError(t('timer_duration_invalid'));
      return;
    }
    setTimerError(null);
    setTimerBusy(true);
    void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
    const ok = await onStartTimer(meta.topic, timerAction, Math.round(minutes), channel);
    setTimerBusy(false);
    if (!ok) setTimerError(t('timer_program_failed'));
  };

  const saveCalibration = async () => {
    const entries: [string, string][] = [
      ['PowerCal', powerCal.trim()],
      ['VoltageCal', voltageCal.trim()],
      ['CurrentCal', currentCal.trim()],
    ];
    const valid = entries.filter(([, value]) => value.length > 0);
    if (valid.length === 0) {
      setCalMessage(t('calibration_min_one'));
      return;
    }
    if (valid.some(([, value]) => !/^\d+(?:[.,]\d+)?$/.test(value))) {
      setCalMessage(t('calibration_numeric'));
      return;
    }
    setCalMessage(t('calibration_sending'));
    let allOk = true;
    for (const [name, payload] of valid) {
      const ok = await onRunCommand(meta.topic, name, payload);
      if (!ok) allOk = false;
    }
    onUpdateMeta(meta.topic, {
      powerCal: powerCal.trim() || undefined,
      voltageCal: voltageCal.trim() || undefined,
      currentCal: currentCal.trim() || undefined,
    });
    setCalMessage(allOk ? t('calibration_success') : t('calibration_partial_failed'));
  };

  const saveDeviceName = () => {
    const next = nameDraft.trim();
    if (!next) {
      setNameError(t('device_name_required_error'));
      return;
    }
    onUpdateMeta(meta.topic, { name: next });
    void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
    setNameSheetOpen(false);
  };

  const confirmDelete = () => {
    Alert.alert(
      t('device_delete_title'),
      t('device_delete_message', { name: meta.name }),
      [
        { text: t('common_cancel'), style: 'cancel' },
        {
          text: t('common_delete'),
          style: 'destructive',
          onPress: () => {
            onDeleteDevice(meta.topic);
            onBack();
          },
        },
      ],
    );
  };

  const sanitizedBroker = brokerUrl.replace(/\/\/([^/@]+)@/, '//');
  const firmwareLabel =
    device?.firmware === 'tasmota' || meta.firmware === 'tasmota'
      ? 'Tasmota'
      : device?.firmware === 'openbeken' || meta.firmware === 'openbeken'
        ? 'OpenBeken'
        : t('detail_detecting_firmware');

  return (
    <View style={styles.flex}>
      <View style={styles.top}>
        <View style={styles.header}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t('common_back')}
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.7 }]}
          >
            <ChevronLeft size={22} color={colors.text} strokeWidth={2.2} />
          </Pressable>
          <View style={styles.titleWrap}>
            <Text style={styles.title} numberOfLines={2}>
              {meta.name}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {roomLabel(meta.room)} • {meta.topic}
            </Text>
          </View>
          <View
            style={[
              styles.statusPill,
              offline || unresponsive ? styles.statusPillOffline : styles.statusPillOnline,
            ]}
          >
            <View
              style={[styles.statusDot, offline || unresponsive ? styles.dotOffline : styles.dotOnline]}
            />
            <Text
              style={[
                styles.statusText,
                { color: offline || unresponsive ? colors.dangerText : colors.successText },
              ]}
            >
              {!connected
                ? t('state_disconnected')
                : device?.online === false
                  ? t('state_offline')
                  : pending
                    ? t('state_sending_ellipsis')
                    : unresponsive
                      ? t('state_unresponsive')
                      : isOn
                        ? t('state_on')
                        : t('state_off')}
            </Text>
          </View>
        </View>

        <View style={[styles.hero, offline && styles.heroOffline]}>
          <View style={styles.heroRow}>
            <Pressable
              onPress={updateChannelPower}
              disabled={offline || pending}
              accessibilityRole="button"
              accessibilityLabel={isOn ? t('device_toggle_off_a11y') : t('device_toggle_on_a11y')}
              style={({ pressed }) => [
                styles.powerHalo,
                isOn && !offline && styles.powerHaloOn,
                pressed && !offline && !pending && { transform: [{ scale: 0.96 }] },
                (offline || pending) && { opacity: 0.7 },
              ]}
            >
              <View style={[styles.powerCircle, isOn && !offline && styles.powerCircleOn]}>
                {isOn && !offline ? (
                  <LinearGradient
                    pointerEvents="none"
                    colors={silverGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
                {pending ? (
                  <ActivityIndicator color={isOn && !offline ? colors.onSilver : colors.silver} size="small" />
                ) : (
                  <Power
                    size={28}
                    color={isOn && !offline ? colors.onSilver : colors.muted}
                    strokeWidth={2}
                  />
                )}
              </View>
            </Pressable>
            <View style={styles.powerInfo}>
              <Text
                style={[
                  styles.powerState,
                  isOn && !offline && styles.powerStateOn,
                  unresponsive && !offline && styles.powerStateError,
                ]}
              >
                {offline
                  ? t('detail_device_offline')
                  : pending
                    ? t('state_sending_ellipsis')
                    : unresponsive
                      ? t('state_unresponsive')
                      : isOn
                        ? t('state_on')
                        : t('state_off')}
              </Text>
              <Text style={styles.powerHint}>
                {pending
                  ? t('detail_power_hint_pending')
                  : unresponsive
                    ? t('detail_power_hint_unresponsive')
                    : offline
                      ? t('detail_power_hint_offline')
                      : t('detail_power_hint_ready')}
              </Text>
              {channels.length > 1 ? (
                <View style={styles.channelRow}>
                  {channels.map((item) => (
                    <Chip
                      key={item}
                      label={t('detail_channel_label', { number: item })}
                      active={channel === item}
                      onPress={() => {
                        void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
                        setChannel(item);
                      }}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </View>

      <Pager tabs={[t('detail_tabs_monitor'), t('detail_tabs_timer'), t('detail_tabs_schedule'), t('detail_tabs_advanced')]}>
        <View>
          <Card>
            <View style={styles.monitorHead}>
              <Pill
                label={metrics.hasPower || metrics.hasVoltage || metrics.hasCurrent ? t('detail_live') : t('detail_no_meter')}
                tone={metrics.hasPower || metrics.hasVoltage || metrics.hasCurrent ? 'success' : 'neutral'}
              />
            </View>
            <View style={styles.metricGrid}>
              <View style={styles.metricTile}>
                <Zap size={18} color={colors.muted} strokeWidth={2} />
                <Text style={styles.metricValue}>
                  {metrics.hasVoltage ? Math.round(metrics.voltageV) : '--'}
                  <Text style={styles.metricUnit}> V</Text>
                </Text>
                <Text style={styles.metricLabel}>{t('detail_metric_voltage')}</Text>
              </View>
              <View style={styles.metricTile}>
                <Plug size={18} color={colors.muted} strokeWidth={2} />
                <Text style={styles.metricValue}>
                  {metrics.hasCurrent ? metrics.currentA.toFixed(2) : '--'}
                  <Text style={styles.metricUnit}> A</Text>
                </Text>
                <Text style={styles.metricLabel}>{t('detail_metric_current')}</Text>
              </View>
              <View style={[styles.metricTile, styles.metricTileAccent]}>
                <Gauge size={18} color={colors.text} strokeWidth={2} />
                <Text style={styles.metricValue}>
                  {powerText.value}
                  <Text style={styles.metricUnit}> {powerText.unit}</Text>
                </Text>
                <Text style={styles.metricLabel}>{t('detail_metric_power')}</Text>
              </View>
            </View>

            <View style={styles.chartHead}>
              <View style={styles.flex}>
                <Text style={styles.chartTitle}>{t('detail_chart_title')}</Text>
                <Text style={styles.chartSub}>
                  {t('detail_chart_today_month', {
                    today: formatKwh(metricsValues.todayValue),
                    month: formatKwh(metricsValues.monthTotal),
                  })}
                </Text>
                {tariff ? (
                  <Text style={styles.costText}>
                    {t('detail_chart_cost', {
                      today:
                        metricsValues.todayValue !== undefined
                          ? formatCurrency(metricsValues.todayValue * tariff, currency)
                          : '-',
                      month:
                        metricsValues.monthTotal !== undefined
                          ? formatCurrency(metricsValues.monthTotal * tariff, currency)
                          : '-',
                    })}
                  </Text>
                ) : null}
                {metricsValues.periodKwh !== undefined && metricsValues.periodKwh > 0 ? (
                  <Text style={styles.periodText}>
                    {t('detail_chart_period', {
                      since: meta.lastSyncAt ? formatRelativeTime(meta.lastSyncAt) : t('detail_chart_last_sync'),
                      value: formatKwh(metricsValues.periodKwh),
                    })}
                  </Text>
                ) : null}
              </View>
              <View style={styles.chartToggle}>
                <Pressable
                  onPress={() => setChartMode('daily')}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  style={[styles.chartToggleBtn, chartMode === 'daily' && styles.chartToggleActive]}
                >
                  <Text style={[styles.chartToggleText, chartMode === 'daily' && styles.chartToggleTextActive]}>
                    {t('detail_chart_daily')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setChartMode('weekly')}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  style={[styles.chartToggleBtn, chartMode === 'weekly' && styles.chartToggleActive]}
                >
                  <Text style={[styles.chartToggleText, chartMode === 'weekly' && styles.chartToggleTextActive]}>
                    {t('detail_chart_weekly')}
                  </Text>
                </Pressable>
              </View>
            </View>
            {chartMode === 'daily' ? (
              <Chart values={metricsValues.daily} labels={metricsValues.dailyLabels} mode="daily" />
            ) : (
              <Chart values={metricsValues.weekly} labels={metricsValues.weeklyLabels} mode="weekly" />
            )}
            <Text style={styles.chartHint}>{t('detail_chart_hint')}</Text>
          </Card>
        </View>

        <View>
          <Card>
            <View style={styles.cardHead}>
              <View style={styles.cardTitleRow}>
                <Timer size={18} color={colors.muted} strokeWidth={2} />
                <Text style={styles.cardTitle}>{t('detail_timer_title')}</Text>
              </View>
              <Pill label={activeTimer ? t('detail_timer_on_device') : t('detail_timer_ready')} tone={activeTimer ? 'success' : 'neutral'} />
            </View>
            {activeTimer ? (
              <View style={styles.timerActive}>
                <View style={styles.flex}>
                  <Text style={styles.timerCountdown}>{formatCountdown(activeTimer.endsAt - now)}</Text>
                  <Text style={styles.timerSub}>
                    {activeTimer.action === 'ON'
                      ? t('detail_timer_action_on', { name: meta.name, channel: activeTimer.channel ?? 1 })
                      : t('detail_timer_action_off', { name: meta.name, channel: activeTimer.channel ?? 1 })}
                  </Text>
                </View>
                <Button
                  label={t('common_cancel_timer')}
                  tone="danger"
                  compact
                  onPress={() => {
                    void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
                    onCancelTimer(activeTimer.id);
                  }}
                />
              </View>
            ) : (
              <Text style={styles.bodyText}>{t('detail_timer_setup_hint')}</Text>
            )}
            <Text style={styles.advHint}>{t('detail_timer_note')}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipScrollRow}
              style={styles.chipScroll}
            >
              {TIMER_PRESETS.map((preset) => (
                <Chip
                  key={preset}
                  label={t('timer_minutes_value', { count: preset })}
                  active={timerMinutes === String(preset)}
                  onPress={() => setTimerMinutes(String(preset))}
                />
              ))}
            </ScrollView>
            <View style={styles.timerFormRow}>
              <Input
                value={timerMinutes}
                onChangeText={setTimerMinutes}
                keyboardType="numeric"
                placeholder={t('detail_timer_placeholder_minutes')}
                style={styles.timerInput}
              />
              <View style={styles.timerActionRow}>
                <Chip
                  label={t('action_turn_off')}
                  active={timerAction === 'OFF'}
                  onPress={() => setTimerAction('OFF')}
                />
                <Chip
                  label={t('action_turn_on')}
                  active={timerAction === 'ON'}
                  onPress={() => setTimerAction('ON')}
                />
              </View>
            </View>
            {timerError ? <Text style={styles.errorText}>{timerError}</Text> : null}
            <Button
              label={timerBusy ? t('detail_timer_programming') : timerAction === 'ON' ? t('detail_timer_start_on') : t('detail_timer_start_off')}
              tone="primary"
              loading={timerBusy}
              disabled={timerBusy}
              onPress={() => void startTimer()}
              style={{ marginTop: spacing.md }}
            />
          </Card>
        </View>

        <View>
          <Card>
            <View style={styles.cardHead}>
              <View style={styles.cardTitleRow}>
                <Calendar size={18} color={colors.muted} strokeWidth={2} />
                <Text style={styles.cardTitle}>{t('detail_schedule_title')}</Text>
              </View>
              <Button
                label={t('common_add')}
                tone="secondary"
                compact
                icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
                onPress={() => onAddSchedule(meta.topic)}
              />
            </View>
            {deviceSchedules.length === 0 ? (
              <Text style={styles.bodyText}>{t('detail_schedule_empty')}</Text>
            ) : (
              deviceSchedules.map((schedule) => (
                <View key={schedule.id} style={styles.scheduleRow}>
                  <View style={styles.scheduleTimeBox}>
                    <Text style={styles.scheduleTime}>{schedule.time}</Text>
                    <Text style={styles.scheduleAction}>
                      {schedule.action === 'ON' ? t('state_on') : t('state_off')}
                    </Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.scheduleDesc}>{describeSchedule(schedule, config.devices)}</Text>
                    <View style={styles.pillRow}>
                      <Pill
                        label={schedule.firmwareStored ? t('schedule_firmware_stored') : t('schedule_local_active')}
                        tone={schedule.firmwareStored ? 'success' : 'warn'}
                      />
                      {!schedule.enabled ? <Pill label={t('schedule_disabled')} /> : null}
                    </View>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('schedule_delete_a11y')}
                    onPress={() => {
                      void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
                      onDeleteSchedule(schedule.id);
                    }}
                    style={styles.deleteButton}
                  >
                    <Trash2 size={15} color={colors.dangerText} strokeWidth={2.1} />
                  </Pressable>
                </View>
              ))
            )}
          </Card>
        </View>

        <View>
          <Card style={styles.advancedCard}>
            <View style={styles.cardHead}>
              <View style={styles.cardTitleRow}>
                <Settings size={18} color={colors.muted} strokeWidth={2} />
                <Text style={styles.cardTitle}>{t('detail_advanced_title')}</Text>
              </View>
            </View>

            <Text style={styles.advLabel}>{t('detail_power_on_state_label')}</Text>
            <View style={styles.chipRow}>
              {POWER_ON_STATES.map((item) => (
                <Chip
                  key={item.value}
                  label={t(item.labelKey)}
                  active={powerOnState === item.value}
                  onPress={() => {
                    setPowerOnState(item.value);
                    void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
                    onUpdateMeta(meta.topic, { powerOnState: item.value });
                    void onRunCommand(meta.topic, 'PowerOnState', item.value);
                  }}
                />
              ))}
            </View>
            <Text style={styles.advHint}>
              {(() => {
                const current = POWER_ON_STATES.find((item) => item.value === powerOnState);
                return current ? t(current.hintKey) : '';
              })()}
            </Text>

            <View style={styles.divider} />
            <Text style={styles.advLabel}>{t('detail_calibration_title')}</Text>
            <Text style={styles.advHint}>{t('detail_calibration_hint')}</Text>
            <View style={styles.calStack}>
              <View>
                <Text style={styles.miniLabel}>PowerCal</Text>
                <Input
                  value={powerCal}
                  onChangeText={setPowerCal}
                  placeholder={t('placeholder_example', { value: 1950 })}
                  keyboardType="decimal-pad"
                />
              </View>
              <View>
                <Text style={styles.miniLabel}>VoltageCal</Text>
                <Input
                  value={voltageCal}
                  onChangeText={setVoltageCal}
                  placeholder={t('placeholder_example', { value: 1000 })}
                  keyboardType="decimal-pad"
                />
              </View>
              <View>
                <Text style={styles.miniLabel}>CurrentCal</Text>
                <Input
                  value={currentCal}
                  onChangeText={setCurrentCal}
                  placeholder={t('placeholder_example', { value: 1000 })}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <Button
              label={t('detail_calibration_send')}
              tone="secondary"
              compact
              onPress={() => void saveCalibration()}
              style={{ marginTop: spacing.md, alignSelf: 'flex-start' }}
            />
            {calMessage ? <Text style={styles.advHint}>{calMessage}</Text> : null}

            <View style={styles.divider} />
            <Text style={styles.advLabel}>{t('detail_name_room_title')}</Text>
            <SettingRow
              label={t('detail_device_name_label')}
              value={meta.name}
              onPress={() => {
                setNameDraft(meta.name);
                setNameError(null);
                setNameSheetOpen(true);
              }}
              last
            />
            <Text style={[styles.advLabel, { marginTop: spacing.md }]}>{t('detail_room_label')}</Text>
            <View style={styles.chipRow}>
              {['Ruang Tamu', 'Kamar Tidur', 'Dapur', 'Kamar Mandi', 'Garasi', 'Lainnya'].map(
                (room) => (
                  <Chip
                    key={room}
                    label={roomLabel(room)}
                    active={meta.room === room}
                    onPress={() => {
                      onUpdateMeta(meta.topic, { room });
                      void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  />
                ),
              )}
            </View>

            <View style={styles.divider} />
            <Text style={styles.advLabel}>{t('detail_info_title')}</Text>
            <InfoRow label={t('detail_mqtt_topic_label')} value={meta.topic} />
            <InfoRow label={t('detail_full_topic_label')} value={meta.fullTopic || '%prefix%/%topic%/'} />
            <InfoRow label="MAC" value={device?.mac || meta.topic || '-'} />
            <InfoRow
              label={t('detail_firmware_label')}
              value={`${firmwareLabel}${device?.version ? ` v${device.version}` : ''}`}
            />
            <InfoRow label={t('detail_ip_address_label')} value={deviceIp(device) ?? t('detail_not_reported')} />
            <InfoRow label={t('detail_broker_label')} value={sanitizedBroker || t('common_not_configured')} />
            <InfoRow label={t('detail_last_seen_label')} value={formatRelativeTime(device?.lastSeen)} />
            <InfoRow
              label={t('detail_signal_mode_label')}
              value={device?.online === false ? t('state_offline') : connected ? t('detail_mqtt_connected') : t('state_disconnected')}
            />

            <View style={styles.divider} />
            <Button label={t('detail_delete_device')} tone="danger" onPress={confirmDelete} />
          </Card>
        </View>
      </Pager>

      <EditSheet
        visible={nameSheetOpen}
        title={t('detail_device_name_label')}
        subtitle={meta.topic}
        onClose={() => {
          setNameSheetOpen(false);
          setNameError(null);
        }}
        onSave={saveDeviceName}
        error={nameError}
      >
        <SheetInput
          value={nameDraft}
          onChangeText={setNameDraft}
          placeholder={t('detail_device_name_label')}
          maxLength={40}
          autoFocus
        />
      </EditSheet>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} selectable>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  top: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderWidth: 1,
  },
  statusPillOnline: {
    backgroundColor: colors.successBg,
    borderColor: colors.successBorder,
  },
  statusPillOffline: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  dotOnline: {
    backgroundColor: colors.success,
  },
  dotOffline: {
    backgroundColor: colors.danger,
  },
  statusText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  hero: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  heroOffline: {
    borderColor: colors.dangerBorder,
    backgroundColor: colors.surface,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  powerInfo: {
    flex: 1,
    alignItems: 'flex-start',
  },
  powerHalo: {
    width: 88,
    height: 88,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  powerHaloOn: {
    backgroundColor: colors.silverSoft,
    borderColor: colors.silverBorder,
  },
  powerCircle: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  powerCircleOn: {
    borderColor: colors.silver,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
  },
  powerState: {
    color: colors.muted,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  powerStateOn: {
    color: colors.text,
  },
  powerStateError: {
    color: colors.dangerText,
  },
  powerHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  channelRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  monitorHead: {
    alignItems: 'flex-end',
    marginBottom: spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  metricGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricTile: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  metricTileAccent: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceHigher,
  },
  metricValue: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    marginTop: spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  metricUnit: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  chartHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  chartTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  chartSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
    fontVariant: ['tabular-nums'],
  },
  costText: {
    color: colors.silver,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
    fontVariant: ['tabular-nums'],
  },
  periodText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
    fontVariant: ['tabular-nums'],
  },
  chartToggle: {
    flexDirection: 'row',
    backgroundColor: colors.inputBg,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxs,
  },
  chartToggleBtn: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chartToggleActive: {
    backgroundColor: colors.surfaceHigher,
  },
  chartToggleText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  chartToggleTextActive: {
    color: colors.text,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    minHeight: 146,
    gap: spacing.sm,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barTrack: {
    height: 96,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '66%',
    minHeight: 4,
    borderRadius: radii.sm,
    backgroundColor: colors.silver,
  },
  barFillWeekly: {
    backgroundColor: colors.silverDark,
  },
  barEmpty: {
    width: '66%',
    height: 4,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceHigher,
  },
  barValue: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
    fontVariant: ['tabular-nums'],
  },
  barLabel: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: 0,
  },
  chartHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.md,
  },
  bodyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  timerActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  timerCountdown: {
    color: colors.silver,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  timerSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  chipScroll: {
    marginTop: spacing.md,
  },
  chipScrollRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  timerFormRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  timerInput: {
    width: 80,
  },
  timerActionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flex: 1,
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.sm,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  scheduleTimeBox: {
    width: 58,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingRight: spacing.sm,
  },
  scheduleTime: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  scheduleAction: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  scheduleDesc: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  pillRow: {
    flexDirection: 'row',
    gap: spacing.xxs,
    marginTop: spacing.xxs,
    flexWrap: 'wrap',
  },
  deleteButton: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  advancedCard: {
    paddingBottom: spacing.lg,
  },
  advLabel: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  advHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
  },
  calStack: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  miniLabel: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginBottom: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  infoValue: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    flex: 1,
    textAlign: 'right',
  },
});
