import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  Clapperboard,
  Pencil,
  Play,
  Plus,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react-native';
import { colors, radii, spacing } from '../theme';
import type { AppConfig, AutomationRule, ScheduleRule, Scene } from '../types';
import { describeAutomation, describeScene, describeSchedule, formatCountdown, nameForTopic } from '../format';
import type { DeviceView } from '../useTasmotaDevices';
import { Button, Card, Pill, ToggleSwitch } from '../components/ui';
import { SceneGlyph } from '../icons';
import { useNow } from '../useNow';

export function AutomationScreen({
  config,
  liveDevices,
  onAddScene,
  onEditScene,
  onRunScene,
  onDeleteScene,
  onAddSchedule,
  onDeleteSchedule,
  onToggleSchedule,
  onAddAutomation,
  onEditAutomation,
  onDeleteAutomation,
  onToggleAutomation,
  onCancelTimer,
}: {
  config: AppConfig;
  liveDevices: Record<string, DeviceView>;
  onAddScene: () => void;
  onEditScene: (scene: Scene) => void;
  onRunScene: (scene: Scene) => void;
  onDeleteScene: (scene: Scene) => void;
  onAddSchedule: (topic?: string) => void;
  onDeleteSchedule: (id: string) => void;
  onToggleSchedule: (id: string) => void;
  onAddAutomation: () => void;
  onEditAutomation: (rule: AutomationRule) => void;
  onDeleteAutomation: (rule: AutomationRule) => void;
  onToggleAutomation: (id: string) => void;
  onCancelTimer: (id: string) => void;
}) {
  const now = useNow(1000);
  const activeTimers = [...config.timers].sort((a, b) => a.endsAt - b.endsAt);
  const activeAutomations = config.automations.filter((a) => a.enabled).length;

  const confirmDelete = (
    title: string,
    message: string,
    action: () => void,
  ) => {
    Alert.alert(title, message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: action },
    ]);
  };

  const renderSchedule = (schedule: ScheduleRule) => (
    <View key={schedule.id} style={styles.scheduleRow}>
      <View style={styles.timeBox}>
        <Text style={styles.timeText}>{schedule.time}</Text>
        <Text style={styles.actionSmall}>{schedule.action === 'ON' ? 'Nyala' : 'Mati'}</Text>
      </View>
      <View style={styles.flex}>
        <Text style={styles.itemTitle} numberOfLines={1}>
          {nameForTopic(config.devices, schedule.deviceTopic)}
        </Text>
        <Text style={styles.itemSub} numberOfLines={2}>
          {describeSchedule(schedule, config.devices)}
        </Text>
        <View style={styles.pillRow}>
          <Pill
            label={schedule.firmwareStored ? 'Tersimpan di perangkat' : 'Lokal (app aktif)'}
            tone={schedule.firmwareStored ? 'success' : 'warn'}
          />
          {!schedule.enabled ? <Pill label="Nonaktif" /> : null}
        </View>
      </View>
      {!schedule.firmwareStored ? (
        <ToggleSwitch
          value={schedule.enabled}
          onValueChange={() => onToggleSchedule(schedule.id)}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hapus jadwal"
        onPress={() =>
          confirmDelete(
            'Hapus jadwal?',
            `${schedule.time} untuk ${nameForTopic(config.devices, schedule.deviceTopic)} akan dihapus.`,
            () => onDeleteSchedule(schedule.id),
          )
        }
        style={({ pressed }) => [styles.scheduleDelete, pressed && { opacity: 0.7 }]}
      >
        <Trash2 size={15} color={colors.dangerText} strokeWidth={2.1} />
      </Pressable>
    </View>
  );

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Otomasi</Text>
          <Text style={styles.pageSubtitle}>Jadwal rutin, timer, dan aturan Jika–Maka</Text>
        </View>
      </View>

      <Card style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryTile}>
            <Clapperboard size={17} color={colors.muted} strokeWidth={2} />
            <Text style={styles.summaryValue}>{config.scenes.length}</Text>
            <Text style={styles.summaryLabel}>Skenario</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryTile}>
            <Calendar size={17} color={colors.muted} strokeWidth={2} />
            <Text style={styles.summaryValue}>{config.schedules.length}</Text>
            <Text style={styles.summaryLabel}>Jadwal</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryTile}>
            <Timer size={17} color={colors.muted} strokeWidth={2} />
            <Text style={styles.summaryValue}>{activeTimers.length}</Text>
            <Text style={styles.summaryLabel}>Timer</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryTile}>
            <Zap size={17} color={colors.muted} strokeWidth={2} />
            <Text style={styles.summaryValue}>{activeAutomations}</Text>
            <Text style={styles.summaryLabel}>Aktif</Text>
          </View>
        </View>
      </Card>

      <View style={styles.sectionHead}>
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>Skenario Cepat</Text>
          <Text style={styles.sectionSub}>Tap-to-Run untuk banyak perangkat sekaligus</Text>
        </View>
        <Button
          label="Skenario"
          tone="secondary"
          compact
          icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
          onPress={onAddScene}
        />
      </View>
      {config.scenes.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>Belum ada skenario. Buat “Mode Tidur” atau “Mode Pergi”.</Text>
        </Card>
      ) : (
        config.scenes.map((scene) => (
          <Card key={scene.id} style={styles.itemCard}>
            <View style={styles.itemRow}>
              <View style={styles.sceneIconWrap}>
                <SceneGlyph emoji={scene.emoji} size={21} color={colors.text} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.itemTitle}>{scene.name}</Text>
                <Text style={styles.itemSub} numberOfLines={2}>
                  {describeScene(scene, config.devices)}
                </Text>
              </View>
              <Button
                label="Jalankan"
                tone="primary"
                compact
                icon={<Play size={13} color={colors.onSilver} strokeWidth={2.5} />}
                onPress={() => onRunScene(scene)}
              />
            </View>
            <View style={styles.itemActions}>
              <Button
                label="Edit"
                tone="secondary"
                compact
                icon={<Pencil size={14} color={colors.text} strokeWidth={2.1} />}
                onPress={() => onEditScene(scene)}
              />
              <Button
                label="Hapus"
                tone="danger"
                compact
                icon={<Trash2 size={14} color={colors.dangerText} strokeWidth={2.1} />}
                onPress={() =>
                  confirmDelete('Hapus skenario?', `${scene.name} akan dihapus.`, () =>
                    onDeleteScene(scene),
                  )
                }
              />
            </View>
          </Card>
        ))
      )}

      <View style={styles.sectionHead}>
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>Jadwal Rutin</Text>
          <Text style={styles.sectionSub}>
            Tasmota menulis ke Timer firmware • OpenBeken disimpan lokal
          </Text>
        </View>
        <Button
          label="Jadwal"
          tone="secondary"
          compact
          icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
          disabled={config.devices.length === 0}
          onPress={() => onAddSchedule()}
        />
      </View>
      {config.schedules.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>
            Belum ada jadwal. Tambahkan rutinitas seperti mematikan lampu pukul 22:00.
          </Text>
        </Card>
      ) : (
        <View style={styles.listGap}>{config.schedules.map(renderSchedule)}</View>
      )}

      <View style={styles.sectionHead}>
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>Timer Aktif</Text>
          <Text style={styles.sectionSub}>Hitung mundur berjalan di aplikasi</Text>
        </View>
      </View>
      {activeTimers.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>
            Tidak ada timer berjalan. Buka detail perangkat lalu atur Timer Hitung Mundur.
          </Text>
        </Card>
      ) : (
        <View style={styles.listGap}>
          {activeTimers.map((timer) => {
            const live = liveDevices[timer.deviceTopic];
            return (
              <View key={timer.id} style={styles.timerRow}>
                <View style={styles.timerClockWrap}>
                  <Timer size={20} color={colors.warnText} strokeWidth={2} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.itemTitle}>
                    {nameForTopic(config.devices, timer.deviceTopic)}
                  </Text>
                  <Text style={styles.itemSub}>
                    {timer.action === 'ON' ? 'Menyalakan' : 'Mematikan'} • sisa{' '}
                    {formatCountdown(timer.endsAt - now)}
                  </Text>
                  <Text style={styles.timerLive}>
                    Status saat ini: {live ? (live.online === false ? 'Offline' : 'Terhubung') : 'Belum tersambung'}
                  </Text>
                </View>
                <Button
                  label="Batalkan"
                  tone="danger"
                  compact
                  icon={<X size={14} color={colors.dangerText} strokeWidth={2.3} />}
                  onPress={() => onCancelTimer(timer.id)}
                />
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.sectionHead}>
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>Jika–Maka</Text>
          <Text style={styles.sectionSub}>Otomasi cerdas berdasarkan waktu, matahari, daya, atau status</Text>
        </View>
        <Button
          label="Otomasi"
          tone="secondary"
          compact
          icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
          disabled={config.devices.length === 0}
          onPress={onAddAutomation}
        />
      </View>
      {config.automations.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>
            Belum ada aturan otomatis. Contoh: JIKA daya penanak nasi di bawah 5 W MAKA matikan
            perangkat dan kirim notifikasi.
          </Text>
        </Card>
      ) : (
        <View style={styles.listGap}>
          {config.automations.map((rule) => (
            <Card key={rule.id} style={styles.itemCard}>
              <View style={styles.itemRow}>
                <View style={styles.ruleIconWrap}>
                  <Zap size={20} color={colors.text} strokeWidth={2.1} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.itemTitle}>{rule.name}</Text>
                  <Text style={styles.itemSub}>{describeAutomation(rule, config.devices)}</Text>
                </View>
                <ToggleSwitch
                  value={rule.enabled}
                  onValueChange={() => onToggleAutomation(rule.id)}
                />
              </View>
              <View style={styles.itemActions}>
                <Button
                  label="Edit"
                  tone="secondary"
                  compact
                  icon={<Pencil size={14} color={colors.text} strokeWidth={2.1} />}
                  onPress={() => onEditAutomation(rule)}
                />
                <Button
                  label="Hapus"
                  tone="danger"
                  compact
                  icon={<Trash2 size={14} color={colors.dangerText} strokeWidth={2.1} />}
                  onPress={() =>
                    confirmDelete('Hapus otomasi?', `${rule.name} akan dihapus.`, () =>
                      onDeleteAutomation(rule),
                    )
                  }
                />
              </View>
            </Card>
          ))}
        </View>
      )}
      <View style={{ height: spacing.md }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  header: {
    marginBottom: spacing.lg,
  },
  pageTitle: {
    color: colors.text,
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  summaryCard: {
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  summaryDivider: {
    width: 1,
    height: 42,
    backgroundColor: colors.border,
  },
  summaryValue: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  itemCard: {
    padding: spacing.lg,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  itemSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  sceneIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.input,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.input,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listGap: {
    gap: 0,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  timeBox: {
    width: 58,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingRight: spacing.sm,
  },
  timeText: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  actionSmall: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 6,
  },
  scheduleDelete: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  timerClockWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.input,
    backgroundColor: colors.warnBg,
    borderWidth: 1,
    borderColor: colors.warnBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerLive: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 3,
  },
});
