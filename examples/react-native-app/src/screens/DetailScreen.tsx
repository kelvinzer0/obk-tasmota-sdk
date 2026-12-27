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
import { colors, radii, shadows } from '../theme';
import {
  WEEKDAY_LABELS,
  type AppConfig,
  type DeviceTimer,
  type PairedDevice,
  type PowerOnState,
  type ScheduleRule,
} from '../types';
import { dateKey } from '../types';
import type { DeviceView } from '../useTasmotaDevices';
import {
  devicePowerChannels,
  devicePowerState,
  formatKwh,
  getDeviceMetrics,
  deviceIp,
} from '../metrics';
import {
  describeSchedule,
  formatCountdown,
  formatRelativeTime,
} from '../format';
import { Button, Card, Chip, Input, Pill } from '../components/ui';
import { useNow } from '../useNow';

const TIMER_PRESETS = [5, 15, 30, 60, 120];
const POWER_ON_STATES: { value: PowerOnState; label: string; hint: string }[] = [
  { value: '0', label: 'Off', hint: 'Selalu mati setelah listrik kembali' },
  { value: '1', label: 'On', hint: 'Selalu menyala setelah listrik kembali' },
  { value: '2', label: 'Toggle', hint: 'Membalik kondisi terakhir' },
  { value: '3', label: 'Terakhir', hint: 'Mengingat kondisi terakhir' },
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
  values: number[];
  labels: string[];
  mode: 'daily' | 'monthly';
}) {
  const max = Math.max(...values, 0.0001);
  return (
    <View style={styles.chart}>
      {values.map((value, index) => {
        const height = value > 0 ? Math.max(5, (value / max) * 92) : 4;
        return (
          <View key={`${labels[index]}-${index}`} style={styles.barColumn}>
            <View style={styles.barTrack}>
              {value > 0 ? (
                <View
                  style={[
                    styles.barFill,
                    { height },
                    mode === 'monthly' && styles.barFillMonthly,
                  ]}
                />
              ) : (
                <View style={styles.barEmpty} />
              )}
            </View>
            <Text style={styles.barValue} numberOfLines={1}>
              {value > 0 ? value.toFixed(value < 0.1 ? 3 : 2) : '0'}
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
  onRefresh,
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
  onStartTimer: (topic: string, action: 'ON' | 'OFF', minutes: number) => void;
  onCancelTimer: (id: string) => void;
  onAddSchedule: (topic?: string) => void;
  onDeleteSchedule: (id: string) => void;
  onRunCommand: (topic: string, name: string, payload: string) => Promise<boolean>;
  onUpdateMeta: (topic: string, patch: Partial<PairedDevice>) => void;
  onDeleteDevice: (topic: string) => void;
  onRefresh: (topic: string) => void;
}) {
  const now = useNow(1000);
  const [channel, setChannel] = useState(1);
  const [chartMode, setChartMode] = useState<'daily' | 'monthly'>('daily');
  const [timerMinutes, setTimerMinutes] = useState('30');
  const [timerAction, setTimerAction] = useState<'ON' | 'OFF'>('OFF');
  const [timerError, setTimerError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [powerOnState, setPowerOnState] = useState<PowerOnState>(meta.powerOnState ?? '3');
  const [powerCal, setPowerCal] = useState(meta.powerCal ?? '');
  const [voltageCal, setVoltageCal] = useState(meta.voltageCal ?? '');
  const [currentCal, setCurrentCal] = useState(meta.currentCal ?? '');
  const [calMessage, setCalMessage] = useState<string | null>(null);
  const [editName, setEditName] = useState(meta.name);
  const [editRoom, setEditRoom] = useState(meta.room);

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
    setEditName(meta.name);
    setEditRoom(meta.room);
    setCalMessage(null);
    setTimerError(null);
    setShowAdvanced(false);
    setChartMode('daily');
  }, [meta.topic]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    onRefresh(meta.topic);
  }, [meta.topic, onRefresh]);

  const metrics = useMemo(() => getDeviceMetrics(device), [device]);
  const isOn = devicePowerState(device, channel);
  const pending = Boolean(device?.pendingPower?.[channel]);
  const offline = !connected || !device || device.online === false;
  const deviceSchedules = schedules.filter((item) => item.deviceTopic === meta.topic);
  const deviceTimers = timers.filter((item) => item.deviceTopic === meta.topic);
  const activeTimer = [...deviceTimers].sort((a, b) => a.endsAt - b.endsAt)[0];

  const metricsValues = useMemo(() => {
    const stored = config.energyHistory[meta.topic] ?? [];
    const byDate = new Map(stored.map((p) => [p.date, p.kwh]));
    const today = dateKey(new Date());
    const todayValue = Math.max(byDate.get(today) ?? 0, metrics.energyTodayKwh || 0);

    const daily: number[] = [];
    const dailyLabels: string[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = dateKey(d);
      daily.push(key === today ? todayValue : byDate.get(key) ?? 0);
      dailyLabels.push(WEEKDAY_LABELS[d.getDay()]);
    }

    const monthly: number[] = [];
    const monthlyLabels = ['M-3', 'M-2', 'M-1', 'Kini'];
    for (let week = 3; week >= 0; week -= 1) {
      let sum = 0;
      for (let day = 0; day < 7; day += 1) {
        const d = new Date();
        d.setDate(d.getDate() - (week * 7 + day));
        const key = dateKey(d);
        if (week === 0 && day === 0) sum += todayValue;
        else sum += byDate.get(key) ?? 0;
      }
      monthly.push(sum);
    }

    const monthPrefix = today.slice(0, 7);
    let monthTotal = 0;
    for (const [key, value] of byDate.entries()) {
      if (key.startsWith(monthPrefix) && key !== today) monthTotal += value;
    }
    monthTotal += todayValue;

    return {
      daily,
      dailyLabels,
      monthly,
      monthlyLabels,
      monthTotal,
      todayValue,
    };
  }, [config.energyHistory, meta.topic, metrics.energyTodayKwh]);

  const updateChannelPower = () => {
    if (offline || pending) return;
    void safeHaptic();
    onToggle(meta.topic, channel, !isOn);
  };

  const startTimer = () => {
    const minutes = Number(timerMinutes.replace(',', '.'));
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
      setTimerError('Isi durasi 1–1440 menit');
      return;
    }
    setTimerError(null);
    void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
    onStartTimer(meta.topic, timerAction, Math.round(minutes));
  };

  const saveCalibration = async () => {
    const entries: [string, string][] = [
      ['PowerCal', powerCal.trim()],
      ['VoltageCal', voltageCal.trim()],
      ['CurrentCal', currentCal.trim()],
    ];
    const valid = entries.filter(([, value]) => value.length > 0);
    if (valid.length === 0) {
      setCalMessage('Isi minimal satu nilai kalibrasi.');
      return;
    }
    if (valid.some(([, value]) => !/^\d+(?:[.,]\d+)?$/.test(value))) {
      setCalMessage('Nilai kalibrasi harus berupa angka.');
      return;
    }
    setCalMessage('Mengirim kalibrasi...');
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
    setCalMessage(allOk ? 'Kalibrasi berhasil dikirim ke perangkat.' : 'Sebagian nilai kalibrasi gagal dikirim.');
  };

  const saveNameRoom = () => {
    if (!editName.trim()) {
      setCalMessage('Nama perangkat tidak boleh kosong.');
      return;
    }
    onUpdateMeta(meta.topic, { name: editName.trim(), room: editRoom });
    void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
  };

  const confirmDelete = () => {
    Alert.alert(
      'Hapus perangkat?',
      `${meta.name} akan dilepas dari aplikasi ini. Perangkat dan firmware tidak diubah.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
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
        : 'Mendeteksi...';

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.title} numberOfLines={1}>
            {meta.name}
          </Text>
          <Text style={styles.subtitle}>
            {meta.room} • {meta.topic}
          </Text>
        </View>
        <View
          style={[
            styles.statusPill,
            offline ? styles.statusPillOffline : styles.statusPillOnline,
          ]}
        >
          <View style={[styles.statusDot, offline ? styles.dotOffline : styles.dotOnline]} />
          <Text style={[styles.statusText, { color: offline ? colors.dangerText : colors.successText }]}>
            {!connected ? 'Terputus' : device?.online === false ? 'Offline' : isOn ? 'Nyala' : 'Mati'}
          </Text>
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.powerArea}>
          <Pressable
            onPress={updateChannelPower}
            disabled={offline || pending}
            accessibilityRole="button"
            accessibilityLabel={isOn ? 'Matikan perangkat' : 'Nyalakan perangkat'}
            style={({ pressed }) => [
              styles.powerHalo,
              isOn && !offline && styles.powerHaloOn,
              pressed && !offline && !pending && { transform: [{ scale: 0.96 }] },
              (offline || pending) && { opacity: 0.7 },
            ]}
          >
            <View style={[styles.powerCircle, isOn && !offline && styles.powerCircleOn]}>
              {pending ? (
                <ActivityIndicator color={isOn ? '#04121f' : colors.accent} size="large" />
              ) : (
                <Text style={[styles.powerIcon, isOn && !offline && styles.powerIconOn]}>⏻</Text>
              )}
            </View>
          </Pressable>
          <Text style={[styles.powerState, isOn && !offline && styles.powerStateOn]}>
            {offline ? 'Perangkat Offline' : pending ? 'Menyinkronkan...' : isOn ? 'Nyala' : 'Mati'}
          </Text>
          <Text style={styles.powerHint}>
            {pending
              ? 'Menunggu konfirmasi perangkat (maks. 3 detik)'
              : offline
                ? 'Periksa daya listrik & koneksi Wi-Fi perangkat'
                : 'Ketuk tombol untuk menyalakan atau mematikan'}
          </Text>
          {channels.length > 1 ? (
            <View style={styles.channelRow}>
              {channels.map((item) => (
                <Chip
                  key={item}
                  label={`Channel ${item}`}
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

      <Card>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>Smart Plug Monitor</Text>
          <Pill
            label={metrics.hasPower || metrics.hasVoltage || metrics.hasCurrent ? 'Live' : 'Tanpa meteran'}
            tone={metrics.hasPower || metrics.hasVoltage || metrics.hasCurrent ? 'success' : 'neutral'}
          />
        </View>
        <View style={styles.metricGrid}>
          <View style={styles.metricTile}>
            <Text style={styles.metricEmoji}>⚡</Text>
            <Text style={styles.metricValue}>
              {metrics.hasVoltage ? Math.round(metrics.voltageV) : '--'}
              <Text style={styles.metricUnit}> V</Text>
            </Text>
            <Text style={styles.metricLabel}>Tegangan</Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricEmoji}>🔌</Text>
            <Text style={styles.metricValue}>
              {metrics.hasCurrent ? metrics.currentA.toFixed(2) : '--'}
              <Text style={styles.metricUnit}> A</Text>
            </Text>
            <Text style={styles.metricLabel}>Arus</Text>
          </View>
          <View style={[styles.metricTile, styles.metricTileAccent]}>
            <Text style={styles.metricEmoji}>🌡️</Text>
            <Text style={styles.metricValue}>
              {metrics.hasPower ? Math.round(metrics.powerW) : '--'}
              <Text style={styles.metricUnit}> W</Text>
            </Text>
            <Text style={styles.metricLabel}>Daya</Text>
          </View>
        </View>

        <View style={styles.chartHead}>
          <View style={styles.flex}>
            <Text style={styles.chartTitle}>Pemakaian Listrik</Text>
            <Text style={styles.chartSub}>
              Hari ini {formatKwh(metricsValues.todayValue)} • Bulan ini {formatKwh(metricsValues.monthTotal)}
            </Text>
          </View>
          <View style={styles.chartToggle}>
            <Pressable
              onPress={() => setChartMode('daily')}
              style={[styles.chartToggleBtn, chartMode === 'daily' && styles.chartToggleActive]}
            >
              <Text style={[styles.chartToggleText, chartMode === 'daily' && styles.chartToggleTextActive]}>
                Harian
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setChartMode('monthly')}
              style={[styles.chartToggleBtn, chartMode === 'monthly' && styles.chartToggleActive]}
            >
              <Text style={[styles.chartToggleText, chartMode === 'monthly' && styles.chartToggleTextActive]}>
                Bulanan
              </Text>
            </Pressable>
          </View>
        </View>
        {chartMode === 'daily' ? (
          <Chart values={metricsValues.daily} labels={metricsValues.dailyLabels} mode="daily" />
        ) : (
          <Chart values={metricsValues.monthly} labels={metricsValues.monthlyLabels} mode="monthly" />
        )}
        <Text style={styles.chartHint}>
          kWh dari firmware dipakai saat tersedia; kekurangan dihitung dari akumulasi daya lokal saat
          aplikasi terhubung.
        </Text>
      </Card>

      <Card>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>⏱ Timer Hitung Mundur</Text>
          <Pill label={activeTimer ? 'Aktif' : 'Siap'} tone={activeTimer ? 'accent' : 'neutral'} />
        </View>
        {activeTimer ? (
          <View style={styles.timerActive}>
            <View style={styles.flex}>
              <Text style={styles.timerCountdown}>{formatCountdown(activeTimer.endsAt - now)}</Text>
              <Text style={styles.timerSub}>
                Akan {activeTimer.action === 'ON' ? 'menyalakan' : 'mematikan'} {meta.name}
              </Text>
            </View>
            <Button
              label="Batalkan"
              tone="danger"
              compact
              onPress={() => {
                void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
                onCancelTimer(activeTimer.id);
              }}
            />
          </View>
        ) : (
          <Text style={styles.bodyText}>
            Atur hitung mundur untuk mematikan atau menyalakan perangkat secara otomatis.
          </Text>
        )}
        <View style={styles.chipRow}>
          {TIMER_PRESETS.map((preset) => (
            <Chip
              key={preset}
              label={`${preset} m`}
              active={timerMinutes === String(preset)}
              onPress={() => setTimerMinutes(String(preset))}
            />
          ))}
        </View>
        <View style={styles.timerFormRow}>
          <Input
            value={timerMinutes}
            onChangeText={setTimerMinutes}
            keyboardType="numeric"
            placeholder="Menit"
            style={styles.timerInput}
          />
          <View style={styles.timerActionRow}>
            <Chip
              label="Matikan"
              active={timerAction === 'OFF'}
              onPress={() => setTimerAction('OFF')}
            />
            <Chip
              label="Nyalakan"
              active={timerAction === 'ON'}
              onPress={() => setTimerAction('ON')}
            />
          </View>
        </View>
        {timerError ? <Text style={styles.errorText}>{timerError}</Text> : null}
        <Button
          label={`Mulai Timer ${timerAction === 'ON' ? 'Nyala' : 'Mati'}`}
          tone="primary"
          onPress={startTimer}
          style={{ marginTop: 10 }}
        />
      </Card>

      <Card>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>📅 Jadwal Rutin</Text>
          <Button label="+ Tambah" tone="secondary" compact onPress={() => onAddSchedule(meta.topic)} />
        </View>
        {deviceSchedules.length === 0 ? (
          <Text style={styles.bodyText}>
            Belum ada jadwal untuk perangkat ini. Jadwal Tasmota ditulis ke memori Timer firmware;
            OpenBeken disimpan lokal saat aplikasi aktif.
          </Text>
        ) : (
          deviceSchedules.map((schedule) => (
            <View key={schedule.id} style={styles.scheduleRow}>
              <View style={styles.scheduleTimeBox}>
                <Text style={styles.scheduleTime}>{schedule.time}</Text>
                <Text style={styles.scheduleAction}>
                  {schedule.action === 'ON' ? 'Nyala' : 'Mati'}
                </Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.scheduleDesc}>{describeSchedule(schedule, config.devices)}</Text>
                <View style={styles.pillRow}>
                  <Pill
                    label={schedule.firmwareStored ? 'Tersimpan di perangkat' : 'Lokal (app aktif)'}
                    tone={schedule.firmwareStored ? 'success' : 'warn'}
                  />
                  {!schedule.enabled ? <Pill label="Nonaktif" /> : null}
                </View>
              </View>
              <Pressable
                onPress={() => {
                  void safeHaptic(Haptics.ImpactFeedbackStyle.Light);
                  onDeleteSchedule(schedule.id);
                }}
                style={styles.deleteButton}
              >
                <Text style={styles.deleteText}>✕</Text>
              </Pressable>
            </View>
          ))
        )}
      </Card>

      <Card style={styles.advancedCard}>
        <Pressable
          onPress={() => setShowAdvanced((v) => !v)}
          accessibilityRole="button"
          style={styles.advancedHead}
        >
          <View style={styles.gearWrap}>
            <Text style={styles.gear}>⚙️</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>Pengaturan Lanjutan</Text>
            <Text style={styles.bodyText}>
              Power-On State, kalibrasi daya, dan info IP/MQTT
            </Text>
          </View>
          <Text style={styles.chevron}>{showAdvanced ? '⌃' : '⌄'}</Text>
        </Pressable>

        {showAdvanced ? (
          <View style={styles.advancedBody}>
            <Text style={styles.advLabel}>Power-On State (saat listrik kembali)</Text>
            <View style={styles.chipRow}>
              {POWER_ON_STATES.map((item) => (
                <Chip
                  key={item.value}
                  label={item.label}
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
              {POWER_ON_STATES.find((item) => item.value === powerOnState)?.hint}
            </Text>

            <View style={styles.divider} />
            <Text style={styles.advLabel}>Kalibrasi Daya</Text>
            <Text style={styles.advHint}>
              Nilai kalibrasi dikirim ke perangkat (PowerCal, VoltageCal, CurrentCal). Biarkan
              kosong jika belum yakin.
            </Text>
            <View style={styles.calRow}>
              <View style={styles.flex}>
                <Text style={styles.miniLabel}>PowerCal</Text>
                <Input
                  value={powerCal}
                  onChangeText={setPowerCal}
                  placeholder="mis. 1950"
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.flex}>
                <Text style={styles.miniLabel}>VoltageCal</Text>
                <Input
                  value={voltageCal}
                  onChangeText={setVoltageCal}
                  placeholder="mis. 1000"
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.flex}>
                <Text style={styles.miniLabel}>CurrentCal</Text>
                <Input
                  value={currentCal}
                  onChangeText={setCurrentCal}
                  placeholder="mis. 1000"
                  keyboardType="numeric"
                />
              </View>
            </View>
            <Button
              label="Kirim Kalibrasi"
              tone="secondary"
              compact
              onPress={() => void saveCalibration()}
              style={{ marginTop: 10, alignSelf: 'flex-start' }}
            />
            {calMessage ? <Text style={styles.advHint}>{calMessage}</Text> : null}

            <View style={styles.divider} />
            <Text style={styles.advLabel}>Nama & Ruangan</Text>
            <Input
              value={editName}
              onChangeText={setEditName}
              placeholder="Nama perangkat"
              maxLength={40}
            />
            <View style={styles.chipRow}>
              {['Ruang Tamu', 'Kamar Tidur', 'Dapur', 'Kamar Mandi', 'Garasi', 'Lainnya'].map(
                (room) => (
                  <Chip
                    key={room}
                    label={room}
                    active={editRoom === room}
                    onPress={() => setEditRoom(room)}
                  />
                ),
              )}
            </View>
            <Button
              label="Simpan Nama & Ruangan"
              tone="secondary"
              compact
              onPress={saveNameRoom}
              style={{ marginTop: 8, alignSelf: 'flex-start' }}
            />

            <View style={styles.divider} />
            <Text style={styles.advLabel}>Info IP & MQTT</Text>
            <InfoRow label="Topic MQTT" value={meta.topic} />
            <InfoRow label="Full topic" value={meta.fullTopic || '%prefix%/%topic%/'} />
            <InfoRow label="MAC" value={device?.mac || meta.topic || '-'} />
            <InfoRow
              label="Firmware"
              value={`${firmwareLabel}${device?.version ? ` v${device.version}` : ''}`}
            />
            <InfoRow label="IP perangkat" value={deviceIp(device) ?? 'Tidak dilaporkan'} />
            <InfoRow label="Broker" value={sanitizedBroker || 'Belum diatur'} />
            <InfoRow label="Terakhir aktif" value={formatRelativeTime(device?.lastSeen)} />
            <InfoRow
              label="Sinyal / mode"
              value={device?.online === false ? 'Offline' : connected ? 'MQTT tersambung' : 'Terputus'}
            />

            <View style={styles.divider} />
            <Button label="Hapus Perangkat" tone="danger" onPress={confirmDelete} />
          </View>
        ) : null}
      </Card>
    </ScrollView>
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
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '500',
    marginTop: -4,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
  },
  statusPillOnline: {
    backgroundColor: colors.successBg,
    borderColor: 'rgba(34, 197, 94, 0.35)',
  },
  statusPillOffline: {
    backgroundColor: colors.dangerBg,
    borderColor: 'rgba(248, 113, 113, 0.35)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  dotOnline: {
    backgroundColor: colors.success,
  },
  dotOffline: {
    backgroundColor: colors.danger,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  hero: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginBottom: 14,
    ...shadows.card,
  },
  powerArea: {
    alignItems: 'center',
  },
  powerHalo: {
    width: 188,
    height: 188,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(139, 155, 180, 0.07)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  powerHaloOn: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  powerCircle: {
    width: 142,
    height: 142,
    borderRadius: 999,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  powerCircleOn: {
    backgroundColor: colors.accent,
    borderColor: '#bae6fd',
    shadowColor: colors.accent,
    shadowOpacity: 0.55,
  },
  powerIcon: {
    color: colors.muted,
    fontSize: 54,
  },
  powerIconOn: {
    color: '#04121f',
  },
  powerState: {
    color: colors.muted,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 16,
  },
  powerStateOn: {
    color: colors.accent,
  },
  powerHint: {
    color: colors.faint,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  channelRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  metricGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  metricTile: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    alignItems: 'center',
  },
  metricTileAccent: {
    borderColor: 'rgba(56, 189, 248, 0.4)',
    backgroundColor: 'rgba(8, 47, 73, 0.7)',
  },
  metricEmoji: {
    fontSize: 17,
    marginBottom: 4,
  },
  metricValue: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '900',
  },
  metricUnit: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  chartHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  chartTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  chartSub: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
  chartToggle: {
    flexDirection: 'row',
    backgroundColor: colors.inputBg,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
  },
  chartToggleBtn: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  chartToggleActive: {
    backgroundColor: colors.accentDark,
  },
  chartToggleText: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
  },
  chartToggleTextActive: {
    color: colors.accent,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 12,
    height: 146,
    gap: 6,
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
    borderRadius: 6,
    backgroundColor: colors.accent,
  },
  barFillMonthly: {
    backgroundColor: colors.purple,
  },
  barEmpty: {
    width: '66%',
    height: 4,
    borderRadius: 6,
    backgroundColor: colors.surfaceHigher,
  },
  barValue: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: '600',
    marginTop: 4,
  },
  barLabel: {
    color: colors.faint,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  chartHint: {
    color: colors.faint,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 10,
  },
  bodyText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  timerActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.accentDark,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    padding: 12,
    marginBottom: 10,
  },
  timerCountdown: {
    color: colors.accent,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  timerSub: {
    color: colors.text,
    fontSize: 11,
    marginTop: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 10,
  },
  timerFormRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  timerInput: {
    width: 86,
  },
  timerActionRow: {
    flexDirection: 'row',
    gap: 6,
    flex: 1,
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    marginTop: 8,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 8,
  },
  scheduleTimeBox: {
    width: 58,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingRight: 8,
  },
  scheduleTime: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  scheduleAction: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  scheduleDesc: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 5,
    flexWrap: 'wrap',
  },
  deleteButton: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: colors.dangerText,
    fontSize: 12,
    fontWeight: '800',
  },
  advancedCard: {
    paddingBottom: 12,
  },
  advancedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  gearWrap: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gear: {
    fontSize: 17,
  },
  chevron: {
    color: colors.muted,
    fontSize: 20,
    fontWeight: '800',
  },
  advancedBody: {
    marginTop: 14,
  },
  advLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 4,
  },
  advHint: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  calRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  miniLabel: {
    color: colors.faint,
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(34, 49, 77, 0.55)',
  },
  infoLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  infoValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
});
