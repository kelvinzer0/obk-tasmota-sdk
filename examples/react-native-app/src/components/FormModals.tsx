import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  type ScrollViewInstance,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import {
  Bell,
  Clock,
  Power,
  ShieldAlert,
  Sunset,
  Timer,
  TriangleAlert,
  Zap,
} from 'lucide-react-native';
import { colors, radii, spacing } from '../theme';
import {
  WEEKDAY_LABELS,
  type AppConfig,
  type AutomationAction,
  type AutomationRule,
  type AutomationTrigger,
  type PairedDevice,
  type Scene,
  type SceneAction,
  type SceneActionKind,
} from '../types';
import { buildSharePayload } from '../storage';
import { Button, Chip, Input } from './ui';
import { CenterModal, FullScreenModal } from './common';
import { SCENE_ICON_KEYS, SceneGlyph } from '../icons';

const TIME_PRESETS = ['06:00', '07:30', '18:00', '22:00', '23:00'];
const TIMER_PRESETS = [5, 15, 30, 60, 120];
const ACTION_KINDS: SceneActionKind[] = ['ON', 'OFF', 'TOGGLE'];
const QR_WARNING = 'QR berisi username dan password MQTT. Bagikan hanya ke orang tepercaya.';

function ActionSelector({
  value,
  onChange,
  allowNone,
}: {
  value: SceneActionKind | undefined;
  onChange: (value: SceneActionKind | undefined) => void;
  allowNone?: boolean;
}) {
  return (
    <View style={styles.actionSelectorRow}>
      {ACTION_KINDS.map((kind) => (
        <Chip
          key={kind}
          label={kind === 'ON' ? 'Nyalakan' : kind === 'OFF' ? 'Matikan' : 'Balikkan'}
          active={value === kind}
          onPress={() => onChange(allowNone && value === kind ? undefined : kind)}
          style={styles.actionSelectorChip}
        />
      ))}
    </View>
  );
}

export function SceneModal({
  visible,
  scene,
  devices,
  onClose,
  onSave,
}: {
  visible: boolean;
  scene: Scene | null;
  devices: PairedDevice[];
  onClose: () => void;
  onSave: (data: { name: string; emoji: string; actions: SceneAction[] }) => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const actionPageWidth = Math.max(220, width - spacing.lg * 2);
  const actionPagerRef = useRef<ScrollViewInstance>(null);
  const iconScrollRef = useRef<ScrollViewInstance>(null);
  const [actionPage, setActionPage] = useState(0);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('⚡');
  const [actions, setActions] = useState<Record<string, SceneActionKind | undefined>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setName(scene?.name ?? '');
    setEmoji(scene?.emoji ?? '⚡');
    const next: Record<string, SceneActionKind | undefined> = {};
    for (const action of scene?.actions ?? []) next[action.deviceTopic] = action.action;
    setActions(next);
    setError(null);
    setActionPage(0);
    const id = setTimeout(() => {
      actionPagerRef.current?.scrollTo({ x: 0, animated: false });
    }, 0);
    return () => clearTimeout(id);
  }, [visible, scene]);

  useEffect(() => {
    actionPagerRef.current?.scrollTo({ x: actionPage * actionPageWidth, animated: false });
  }, [actionPageWidth]); // eslint-disable-line react-hooks/exhaustive-deps

  const scrollToIcon = (iconValue: string, animated = true) => {
    const index = SCENE_ICON_KEYS.indexOf(iconValue);
    if (index < 0) return;
    const iconSize = 52;
    const gap = spacing.sm;
    const viewport = Math.max(0, width - spacing.lg * 2);
    const centerOffset = Math.max(0, (viewport - iconSize) / 2);
    const x = Math.max(0, index * (iconSize + gap) - centerOffset);
    iconScrollRef.current?.scrollTo({ x, animated });
  };

  useEffect(() => {
    if (!visible) return;
    const id = setTimeout(() => {
      scrollToIcon(scene?.emoji ?? '⚡', false);
    }, 80);
    return () => clearTimeout(id);
    // Posisikan ikon terpilih setelah konten modal selesai dipasang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, scene, width]);

  const save = () => {
    if (!name.trim()) {
      setError('Beri nama skenario terlebih dahulu');
      return;
    }
    const list: SceneAction[] = Object.entries(actions)
      .filter((entry): entry is [string, SceneActionKind] => Boolean(entry[1]))
      .map(([deviceTopic, action]) => ({ deviceTopic, action }));
    if (list.length === 0) {
      setError('Pilih minimal satu aksi perangkat');
      return;
    }
    onSave({ name: name.trim(), emoji, actions: list });
  };

  const rows: { topic: string; label: string; sub: string }[] = [
    { topic: '*', label: 'Semua perangkat', sub: 'Berlaku untuk seluruh perangkat terpasang' },
    ...devices.map((d) => ({ topic: d.topic, label: d.name, sub: `${d.room} • ${d.topic}` })),
  ];

  return (
    <FullScreenModal
      visible={visible}
      title={scene ? 'Edit Skenario' : 'Skenario Baru'}
      subtitle="Satu ketuk, banyak aksi"
      subtitleNumberOfLines={1}
      onClose={onClose}
      footer={<Button label="Simpan Skenario" tone="primary" onPress={save} />}
      footerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
    >
      <Text style={styles.fieldLabel}>Nama skenario</Text>
      <Input
        value={name}
        onChangeText={setName}
        placeholder="mis. Mode Tidur"
        maxLength={32}
      />
      <Text style={styles.fieldLabel}>Ikon</Text>
      <ScrollView
        ref={iconScrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.iconRow}
        style={styles.iconScroll}
      >
        {SCENE_ICON_KEYS.map((item, index) => {
          const selected = emoji === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityLabel={`Pilih ikon skenario ${index + 1}`}
              accessibilityState={{ selected }}
              onPress={() => {
                setEmoji(item);
                scrollToIcon(item);
              }}
              style={({ pressed }) => [
                styles.iconOption,
                selected && styles.iconOptionActive,
                pressed && { opacity: 0.72 },
              ]}
            >
              <SceneGlyph emoji={item} size={22} color={selected ? colors.text : colors.muted} />
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.actionHeaderRow}>
        <Text style={styles.fieldLabel}>Aksi perangkat</Text>
        {rows.length > 1 ? (
          <Text style={styles.pagerCounter}>
            {actionPage + 1} / {rows.length}
          </Text>
        ) : null}
      </View>
      <ScrollView
        ref={actionPagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          const next = Math.round(event.nativeEvent.contentOffset.x / actionPageWidth);
          setActionPage(Math.max(0, Math.min(rows.length - 1, next)));
        }}
      >
        {rows.map((row) => (
          <View key={row.topic} style={{ width: actionPageWidth }}>
            <View style={styles.actionCard}>
              <Text style={styles.actionTitle} numberOfLines={2}>
                {row.label}
              </Text>
              <Text style={styles.actionSub} numberOfLines={2}>
                {row.sub}
              </Text>
              <ActionSelector
                value={actions[row.topic]}
                allowNone
                onChange={(value) => setActions((prev) => ({ ...prev, [row.topic]: value }))}
              />
            </View>
          </View>
        ))}
      </ScrollView>
      {rows.length > 1 ? (
        <View style={styles.pagerDots}>
          {rows.map((row, index) => (
            <View
              key={row.topic}
              style={[styles.pagerDot, index === actionPage && styles.pagerDotActive]}
            />
          ))}
        </View>
      ) : null}
      {devices.length === 0 ? (
        <Text style={styles.hint}>
          Belum ada perangkat terpasang. Kamu bisa memakai opsi “Semua perangkat” dulu.
        </Text>
      ) : null}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </FullScreenModal>
  );
}

export function ScheduleModal({
  visible,
  initialDeviceTopic,
  devices,
  onClose,
  onSave,
}: {
  visible: boolean;
  initialDeviceTopic?: string;
  devices: PairedDevice[];
  onClose: () => void;
  onSave: (data: {
    deviceTopic: string;
    time: string;
    days: string;
    action: 'ON' | 'OFF';
  }) => Promise<void>;
}) {
  const [deviceTopic, setDeviceTopic] = useState('');
  const [time, setTime] = useState('22:00');
  const [days, setDays] = useState([true, true, true, true, true, true, true]);
  const [action, setAction] = useState<'ON' | 'OFF'>('OFF');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setDeviceTopic(initialDeviceTopic ?? devices[0]?.topic ?? '');
    setTime('22:00');
    setDays([true, true, true, true, true, true, true]);
    setAction('OFF');
    setError(null);
    setSaving(false);
  }, [visible, initialDeviceTopic, devices]);

  const save = async () => {
    if (!deviceTopic) {
      setError('Pilih perangkat tujuan');
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time.trim())) {
      setError('Format waktu harus HH:MM, misalnya 22:00');
      return;
    }
    if (!days.some(Boolean)) {
      setError('Pilih minimal satu hari');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        deviceTopic,
        time: time.trim(),
        days: days.map((on) => (on ? '1' : '0')).join(''),
        action,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FullScreenModal
      visible={visible}
      title="Tambah Jadwal"
      subtitle="Ditulis ke memori perangkat jika firmware mendukung"
      onClose={onClose}
      footer={
        <Button
          label={saving ? 'Menyimpan...' : 'Simpan Jadwal'}
          tone="primary"
          loading={saving}
          disabled={saving}
          onPress={() => void save()}
        />
      }
    >
      <Text style={styles.fieldLabel}>Perangkat</Text>
      {devices.length === 0 ? (
        <Text style={styles.hint}>Tambahkan perangkat terlebih dahulu dari Beranda.</Text>
      ) : (
        <View style={styles.wrapRow}>
          {devices.map((d) => (
            <Chip
              key={d.topic}
              label={d.name}
              active={deviceTopic === d.topic}
              onPress={() => setDeviceTopic(d.topic)}
            />
          ))}
        </View>
      )}

      <Text style={styles.fieldLabel}>Waktu (HH:MM)</Text>
      <Input
        value={time}
        onChangeText={setTime}
        placeholder="22:00"
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        autoCapitalize="none"
      />
      <View style={styles.chipRow}>
        {TIME_PRESETS.map((preset) => (
          <Chip key={preset} label={preset} active={time === preset} onPress={() => setTime(preset)} />
        ))}
      </View>

      <Text style={styles.fieldLabel}>Ulangi pada hari</Text>
      <View style={styles.chipRow}>
        {WEEKDAY_LABELS.map((label, index) => (
          <Chip
            key={`${label}-${index}`}
            label={label}
            active={days[index]}
            onPress={() =>
              setDays((prev) => prev.map((value, i) => (i === index ? !value : value)))
            }
          />
        ))}
      </View>

      <Text style={styles.fieldLabel}>Aksi</Text>
      <View style={styles.chipRow}>
        <Chip label="Matikan" active={action === 'OFF'} onPress={() => setAction('OFF')} />
        <Chip label="Nyalakan" active={action === 'ON'} onPress={() => setAction('ON')} />
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <Text style={styles.hint}>
        Tasmota: jadwal ditulis ke Timer1–Timer16 di firmware dan tetap berjalan tanpa aplikasi.
        OpenBeken: jadwal disimpan lokal dan dijalankan saat aplikasi terhubung ke broker.
      </Text>
    </FullScreenModal>
  );
}

export function TimerModal({
  visible,
  devices,
  onClose,
  onSave,
}: {
  visible: boolean;
  devices: PairedDevice[];
  onClose: () => void;
  onSave: (data: { deviceTopic: string; action: 'ON' | 'OFF'; minutes: number }) => void;
}) {
  const [deviceTopic, setDeviceTopic] = useState('');
  const [minutes, setMinutes] = useState('30');
  const [action, setAction] = useState<'ON' | 'OFF'>('OFF');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setDeviceTopic(devices[0]?.topic ?? '');
    setMinutes('30');
    setAction('OFF');
    setError(null);
  }, [visible, devices]);

  const save = () => {
    if (!deviceTopic) {
      setError('Pilih perangkat tujuan');
      return;
    }
    const value = Number(minutes.replace(',', '.'));
    if (!Number.isFinite(value) || value < 1 || value > 1440) {
      setError('Isi durasi 1–1440 menit');
      return;
    }
    onSave({ deviceTopic, action, minutes: Math.round(value) });
  };

  return (
    <FullScreenModal
      visible={visible}
      title="Tambah Timer"
      subtitle="Timer ditulis ke firmware perangkat"
      onClose={onClose}
      footer={<Button label="Mulai Timer" tone="primary" onPress={save} />}
    >
      <Text style={styles.fieldLabel}>Perangkat</Text>
      {devices.length === 0 ? (
        <Text style={styles.hint}>Tambahkan perangkat terlebih dahulu dari Beranda.</Text>
      ) : (
        <View style={styles.wrapRow}>
          {devices.map((d) => (
            <Chip
              key={d.topic}
              label={d.name}
              active={deviceTopic === d.topic}
              onPress={() => setDeviceTopic(d.topic)}
            />
          ))}
        </View>
      )}

      <Text style={styles.fieldLabel}>Durasi (menit)</Text>
      <Input
        value={minutes}
        onChangeText={setMinutes}
        placeholder="30"
        keyboardType="numeric"
        maxLength={4}
      />
      <View style={styles.chipRow}>
        {TIMER_PRESETS.map((preset) => (
          <Chip
            key={preset}
            label={`${preset} m`}
            active={minutes === String(preset)}
            onPress={() => setMinutes(String(preset))}
          />
        ))}
      </View>

      <Text style={styles.fieldLabel}>Aksi</Text>
      <View style={styles.chipRow}>
        <Chip label="Matikan" active={action === 'OFF'} onPress={() => setAction('OFF')} />
        <Chip label="Nyalakan" active={action === 'ON'} onPress={() => setAction('ON')} />
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <Text style={styles.hint}>
        Timer ditulis ke firmware perangkat dan tetap berjalan saat aplikasi ditutup. Aplikasi hanya
        menampilkan sisa waktu; jika perangkat restart, timer dianggap hilang dan akan diberitahukan.
      </Text>
    </FullScreenModal>
  );
}

export function AutomationModal({
  visible,
  rule,
  devices,
  onClose,
  onSave,
}: {
  visible: boolean;
  rule: AutomationRule | null;
  devices: PairedDevice[];
  onClose: () => void;
  onSave: (data: { name: string; trigger: AutomationTrigger; action: AutomationAction }) => void;
}) {
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState<AutomationTrigger['type']>('time');
  const [time, setTime] = useState('18:00');
  const [powerTopic, setPowerTopic] = useState('');
  const [powerOp, setPowerOp] = useState<'above' | 'below'>('above');
  const [threshold, setThreshold] = useState('100');
  const [stateTopic, setStateTopic] = useState('');
  const [stateValue, setStateValue] = useState<'ON' | 'OFF'>('ON');
  const [completionTopic, setCompletionTopic] = useState('');
  const [completionThreshold, setCompletionThreshold] = useState('5');
  const [completionMinutes, setCompletionMinutes] = useState('3');
  const [actionType, setActionType] = useState<'device' | 'notify'>('device');
  const [targetTopic, setTargetTopic] = useState('');
  const [targetAction, setTargetAction] = useState<SceneActionKind>('OFF');
  const [message, setMessage] = useState('Rumah pintar memberi notifikasi');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setName(rule?.name ?? '');
    const trigger = rule?.trigger;
    setTriggerType(trigger?.type ?? 'time');
    setTime(trigger?.type === 'time' ? trigger.time : '18:00');
    setPowerTopic(trigger?.type === 'power' ? trigger.deviceTopic : devices[0]?.topic ?? '');
    setPowerOp(trigger?.type === 'power' ? trigger.operator : 'above');
    setThreshold(trigger?.type === 'power' ? String(trigger.threshold) : '100');
    setStateTopic(trigger?.type === 'state' ? trigger.deviceTopic : devices[0]?.topic ?? '');
    setStateValue(trigger?.type === 'state' ? trigger.state : 'ON');
    setCompletionTopic(
      trigger?.type === 'completion' ? trigger.deviceTopic : devices[0]?.topic ?? '',
    );
    setCompletionThreshold(trigger?.type === 'completion' ? String(trigger.threshold) : '5');
    setCompletionMinutes(trigger?.type === 'completion' ? String(trigger.minutes) : '3');
    const action = rule?.action;
    setActionType(action?.type === 'notify' ? 'notify' : 'device');
    setTargetTopic(action?.type === 'device' ? action.deviceTopic : devices[0]?.topic ?? '');
    setTargetAction(action?.type === 'device' ? action.action : 'OFF');
    setMessage(action?.type === 'notify' ? action.message : 'Rumah pintar memberi notifikasi');
    setError(null);
  }, [visible, rule, devices]);

  const save = () => {
    if (!name.trim()) {
      setError('Beri nama otomasi terlebih dahulu');
      return;
    }
    let trigger: AutomationTrigger;
    if (triggerType === 'time') {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time.trim())) {
        setError('Format waktu harus HH:MM');
        return;
      }
      trigger = { type: 'time', time: time.trim() };
    } else if (triggerType === 'sunset') {
      trigger = { type: 'sunset' };
    } else if (triggerType === 'power') {
      const value = Number(threshold.replace(',', '.'));
      if (!powerTopic) {
        setError('Pilih perangkat untuk pemicu daya');
        return;
      }
      if (!Number.isFinite(value) || value < 0) {
        setError('Batas daya harus berupa angka Watt');
        return;
      }
      trigger = { type: 'power', deviceTopic: powerTopic, operator: powerOp, threshold: value };
    } else if (triggerType === 'state') {
      if (!stateTopic) {
        setError('Pilih perangkat untuk pemicu status');
        return;
      }
      trigger = { type: 'state', deviceTopic: stateTopic, state: stateValue };
    } else {
      if (!completionTopic) {
        setError('Pilih perangkat untuk deteksi selesai');
        return;
      }
      const thresholdValue = Number(completionThreshold.replace(',', '.'));
      const minutesValue = Number(completionMinutes.replace(',', '.'));
      if (!Number.isFinite(thresholdValue) || thresholdValue < 0) {
        setError('Ambang daya rendah harus berupa angka Watt');
        return;
      }
      if (!Number.isFinite(minutesValue) || minutesValue < 1 || minutesValue > 1440) {
        setError('Durasi daya rendah harus 1–1440 menit');
        return;
      }
      trigger = {
        type: 'completion',
        deviceTopic: completionTopic,
        threshold: thresholdValue,
        minutes: Math.round(minutesValue),
      };
    }

    let action: AutomationAction;
    if (actionType === 'notify') {
      if (!message.trim()) {
        setError('Isi pesan notifikasi');
        return;
      }
      action = { type: 'notify', message: message.trim() };
    } else {
      if (!targetTopic) {
        setError('Pilih perangkat target aksi');
        return;
      }
      action = { type: 'device', deviceTopic: targetTopic, action: targetAction };
    }
    onSave({ name: name.trim(), trigger, action });
  };

  const deviceChips = (selected: string, onSelect: (topic: string) => void) => (
    <View style={styles.wrapRow}>
      {devices.map((d) => (
        <Chip key={d.topic} label={d.name} active={selected === d.topic} onPress={() => onSelect(d.topic)} />
      ))}
    </View>
  );

  const chipIcon = (Icon: typeof Clock) => (
    <Icon size={14} color={colors.muted} strokeWidth={2} />
  );

  return (
    <FullScreenModal
      visible={visible}
      title={rule ? 'Edit Otomasi' : 'Otomasi Baru'}
      subtitle="Jika-Maka otomatis berdasarkan peristiwa rumah"
      onClose={onClose}
      footer={<Button label="Simpan Otomasi" tone="primary" onPress={save} />}
    >
      <Text style={styles.fieldLabel}>Nama otomasi</Text>
      <Input
        value={name}
        onChangeText={setName}
        placeholder="mis. Matikan penanak nasi saat matang"
        maxLength={48}
      />

      <Text style={styles.sectionLabel}>JIKA (Pemicu)</Text>
      <View style={styles.chipRow}>
        <Chip
          label="Waktu"
          icon={chipIcon(Clock)}
          active={triggerType === 'time'}
          onPress={() => setTriggerType('time')}
        />
        <Chip
          label="Matahari terbenam"
          icon={chipIcon(Sunset)}
          active={triggerType === 'sunset'}
          onPress={() => setTriggerType('sunset')}
        />
        <Chip
          label="Batas daya"
          icon={chipIcon(Zap)}
          active={triggerType === 'power'}
          onPress={() => setTriggerType('power')}
        />
        <Chip
          label="Status perangkat"
          icon={chipIcon(Power)}
          active={triggerType === 'state'}
          onPress={() => setTriggerType('state')}
        />
        <Chip
          label="Selesai (daya rendah)"
          icon={chipIcon(Timer)}
          active={triggerType === 'completion'}
          onPress={() => setTriggerType('completion')}
        />
      </View>

      {triggerType === 'time' ? (
        <View style={styles.inlineCard}>
          <Text style={styles.fieldLabel}>Waktu setiap hari</Text>
          <Input
            value={time}
            onChangeText={setTime}
            placeholder="18:00"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
          <View style={styles.chipRow}>
            {TIME_PRESETS.map((preset) => (
              <Chip key={preset} label={preset} active={time === preset} onPress={() => setTime(preset)} />
            ))}
          </View>
        </View>
      ) : null}

      {triggerType === 'sunset' ? (
        <View style={styles.inlineCard}>
          <Text style={styles.hint}>
            Pemicu berjalan sekali sehari saat matahari terbenam (perkiraan lokal pukul 18:00).
          </Text>
        </View>
      ) : null}

      {triggerType === 'power' ? (
        <View style={styles.inlineCard}>
          <Text style={styles.fieldLabel}>Perangkat dengan pengukuran daya</Text>
          {deviceChips(powerTopic, setPowerTopic)}
          <View style={styles.chipRow}>
            <Chip label="Di atas" active={powerOp === 'above'} onPress={() => setPowerOp('above')} />
            <Chip label="Di bawah" active={powerOp === 'below'} onPress={() => setPowerOp('below')} />
          </View>
          <Text style={styles.fieldLabel}>Batas daya (Watt)</Text>
          <Input
            value={threshold}
            onChangeText={setThreshold}
            placeholder="100"
            keyboardType="numeric"
          />
        </View>
      ) : null}

      {triggerType === 'state' ? (
        <View style={styles.inlineCard}>
          <Text style={styles.fieldLabel}>Perangkat pemicu</Text>
          {deviceChips(stateTopic, setStateTopic)}
          <View style={styles.chipRow}>
            <Chip label="Saat menyala" active={stateValue === 'ON'} onPress={() => setStateValue('ON')} />
            <Chip label="Saat mati" active={stateValue === 'OFF'} onPress={() => setStateValue('OFF')} />
          </View>
        </View>
      ) : null}

      {triggerType === 'completion' ? (
        <View style={styles.inlineCard}>
          <Text style={styles.fieldLabel}>Perangkat yang dipantau (mis. penanak nasi / mesin cuci)</Text>
          {deviceChips(completionTopic, setCompletionTopic)}
          <Text style={styles.fieldLabel}>Ambang daya rendah (Watt)</Text>
          <Input
            value={completionThreshold}
            onChangeText={setCompletionThreshold}
            placeholder="5"
            keyboardType="numeric"
          />
          <Text style={styles.fieldLabel}>Daya rendah selama (menit)</Text>
          <Input
            value={completionMinutes}
            onChangeText={setCompletionMinutes}
            placeholder="3"
            keyboardType="numeric"
            maxLength={4}
          />
          <Text style={styles.hint}>
            Notifikasi dikirim setelah daya berada di bawah ambang selama durasi tersebut. Pemantauan
            berjalan saat aplikasi terbuka &amp; terhubung; untuk selalu aktif perlu rule di perangkat
            atau server kecil di sebelah broker.
          </Text>
        </View>
      ) : null}

      <Text style={styles.sectionLabel}>MAKA (Aksi)</Text>
      <View style={styles.chipRow}>
        <Chip
          label="Kontrol perangkat"
          icon={chipIcon(Power)}
          active={actionType === 'device'}
          onPress={() => setActionType('device')}
        />
        <Chip
          label="Kirim notifikasi"
          icon={chipIcon(Bell)}
          active={actionType === 'notify'}
          onPress={() => setActionType('notify')}
        />
      </View>
      {actionType === 'device' ? (
        <View style={styles.inlineCard}>
          <Text style={styles.fieldLabel}>Perangkat target</Text>
          {deviceChips(targetTopic, setTargetTopic)}
          <ActionSelector value={targetAction} onChange={(value) => value && setTargetAction(value)} />
        </View>
      ) : (
        <View style={styles.inlineCard}>
          <Text style={styles.fieldLabel}>Pesan notifikasi</Text>
          <Input
            value={message}
            onChangeText={setMessage}
            placeholder="mis. Daya penanak nasi sudah selesai"
            maxLength={100}
          />
        </View>
      )}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </FullScreenModal>
  );
}

export function QrModal({
  visible,
  config,
  onClose,
}: {
  visible: boolean;
  config: AppConfig;
  onClose: () => void;
}) {
  const [acknowledged, setAcknowledged] = useState(false);
  useEffect(() => {
    setAcknowledged(false);
  }, [visible]);

  const { width } = useWindowDimensions();
  const payload = useMemo(
    () => (acknowledged ? buildSharePayload(config) : ''),
    [acknowledged, config],
  );
  const qrSize = Math.min(228, Math.max(168, width - 104));
  return (
    <CenterModal
      visible={visible}
      title="Bagikan Rumah"
      subtitle={
        acknowledged
          ? 'Berisi daftar perangkat & kredensial broker MQTT lokal'
          : 'Peringatan keamanan sebelum menampilkan QR'
      }
      onClose={onClose}
    >
      {!acknowledged ? (
        <View style={styles.gate}>
          <View style={styles.gateIconWrap}>
            <ShieldAlert size={34} color={colors.warn} strokeWidth={1.9} />
          </View>
          <Text style={styles.gateTitle}>Peringatan QR</Text>
          <Text style={styles.gateBody}>{QR_WARNING}</Text>
          <View style={styles.gateList}>
            <Text style={styles.gateListText}>• Username dan password broker MQTT</Text>
            <Text style={styles.gateListText}>• Daftar perangkat, skenario, jadwal, dan otomasi</Text>
          </View>
          <View style={styles.gateActions}>
            <Button label="Batal" tone="secondary" onPress={onClose} style={styles.flex} />
            <Button
              label="Tampilkan QR"
              tone="primary"
              onPress={() => setAcknowledged(true)}
              style={styles.flex}
            />
          </View>
        </View>
      ) : (
        <>
          <View style={styles.qrWarning}>
            <TriangleAlert size={18} color={colors.warnText} strokeWidth={2.1} />
            <Text style={styles.qrWarningText}>{QR_WARNING}</Text>
          </View>
          <View style={styles.shareSummary}>
            <Text style={styles.shareHouse}>{config.houseName}</Text>
            <Text style={styles.shareMeta}>
              {config.devices.length} perangkat • {config.scenes.length} skenario •{' '}
              {config.automations.length} otomasi
            </Text>
          </View>
          <View style={styles.qrWrap}>
            <QRCode value={payload} size={qrSize} backgroundColor={colors.white} color={colors.onSilver} ecl="M" />
          </View>
          <Text style={styles.qrBroker} numberOfLines={1}>
            Broker: {config.broker.url || 'belum diatur'}
          </Text>
          <Text style={styles.qrHint}>
            Di ponsel lain buka Saya → Backup → Pulihkan → Pindai QR untuk memulihkan perangkat dan
            akses broker.
          </Text>
        </>
      )}
    </CenterModal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    color: colors.silver,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actionSelectorRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionSelectorChip: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  iconScroll: {
    marginHorizontal: -spacing.xs,
  },
  iconRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingRight: spacing.md,
  },
  iconOption: {
    width: 52,
    height: 52,
    borderRadius: radii.input,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOptionActive: {
    backgroundColor: colors.surfaceHigher,
    borderColor: colors.silver,
  },
  actionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  pagerCounter: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginBottom: spacing.sm,
  },
  pagerDots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  pagerDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.borderStrong,
  },
  pagerDotActive: {
    width: 18,
    backgroundColor: colors.silver,
  },
  actionCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  actionTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  actionSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  inlineCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  hint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.sm,
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    marginTop: spacing.md,
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
  },
  gate: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  gateIconWrap: {
    width: 68,
    height: 68,
    borderRadius: radii.pill,
    backgroundColor: colors.warnBg,
    borderWidth: 1,
    borderColor: colors.warnBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  gateTitle: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  gateBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  gateList: {
    alignSelf: 'stretch',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.input,
    padding: spacing.md,
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  gateListText: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  gateActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignSelf: 'stretch',
    marginTop: spacing.lg,
  },
  shareSummary: {
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  shareHouse: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  shareMeta: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  qrWrap: {
    alignSelf: 'center',
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: radii.card,
    marginVertical: spacing.md,
  },
  qrBroker: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  qrHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.md,
  },
  qrWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.warnBg,
    borderColor: colors.warnBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  qrWarningText: {
    color: colors.warnText,
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
    fontWeight: '400',
  },
});
