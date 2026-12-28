import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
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
import { Pager } from '../components/Pager';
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
  onAddTimer,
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
  onAddTimer: () => void;
  onCancelTimer: (id: string) => void;
}) {
  const now = useNow(1000);
  const activeTimers = [...config.timers].sort((a, b) => a.endsAt - b.endsAt);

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
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Otomasi</Text>
        <Text style={styles.pageSubtitle}>Jadwal rutin, timer, dan aturan Jika–Maka</Text>
      </View>

      <Pager
        tabs={['Skenario', 'Jadwal', 'Timer', 'Jika–Maka']}
      >
        <View>
          <View style={styles.sectionHead}>
            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>Skenario Cepat</Text>
              <Text style={styles.sectionSub}>Tap-to-Run untuk banyak perangkat sekaligus</Text>
            </View>
            <Button
              label="Tambah"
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
                    <Text style={styles.itemTitle} numberOfLines={1}>
                      {scene.name}
                    </Text>
                    <Text style={styles.itemSub} numberOfLines={2}>
                      {describeScene(scene, config.devices)}
                    </Text>
                  </View>
                  <Button
                    label="Jalankan"
                    tone="secondary"
                    compact
                    icon={<Play size={13} color={colors.text} strokeWidth={2.5} />}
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
        </View>

        <View>
          <View style={styles.sectionHead}>
            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>Jadwal Rutin</Text>
              <Text style={styles.sectionSub}>
                Tasmota menulis ke Timer firmware • OpenBeken disimpan lokal
              </Text>
            </View>
            <Button
              label="Tambah"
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
        </View>

        <View>
          <View style={styles.sectionHead}>
            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>Timer Aktif</Text>
              <Text style={styles.sectionSub}>Dijalankan di perangkat • aplikasi hanya menampilkan hitung mundur</Text>
            </View>
            <Button
              label="Tambah"
              tone="secondary"
              compact
              icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
              disabled={config.devices.length === 0}
              onPress={onAddTimer}
            />
          </View>
          {activeTimers.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>
                Tidak ada timer berjalan. Tekan Tambah untuk memilih perangkat dan durasi.
              </Text>
            </Card>
          ) : (
            <View style={styles.listGap}>
              <Text style={styles.timerNote}>
                Timer ditulis ke firmware perangkat dan tetap berjalan saat aplikasi ditutup. Jika
                perangkat restart, timer dianggap hilang dan aplikasi akan memberi tahu.
              </Text>
              {activeTimers.map((timer) => {
                const live = liveDevices[timer.deviceTopic];
                return (
                  <View key={timer.id} style={styles.timerRow}>
                    <View style={styles.timerClockWrap}>
                      <Timer size={20} color={colors.warnText} strokeWidth={2} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {nameForTopic(config.devices, timer.deviceTopic)}
                      </Text>
                      <Text style={styles.itemSub}>
                        {timer.action === 'ON' ? 'Menyalakan' : 'Mematikan'} • sisa{' '}
                        {formatCountdown(timer.endsAt - now)}
                      </Text>
                      <Text style={styles.timerLive}>
                        Status saat ini: {live ? (live.online === false ? 'Offline' : 'Terhubung') : 'Belum tersambung'}{' '}
                        • {timer.firmwareStored ? `dijalankan firmware (channel ${timer.channel ?? 1})` : 'timer lokal lama'}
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
        </View>

        <View>
          <View style={styles.sectionHead}>
            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>Jika–Maka</Text>
              <Text style={styles.sectionSub}>
                Otomasi cerdas berdasarkan waktu, matahari, daya, status, atau deteksi selesai
              </Text>
            </View>
            <Button
              label="Tambah"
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
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {rule.name}
                      </Text>
                      <Text style={styles.itemSub}>{describeAutomation(rule, config.devices)}</Text>
                    </View>
                    <ToggleSwitch
                      value={rule.enabled}
                      onValueChange={() => onToggleAutomation(rule.id)}
                    />
                  </View>
                  {rule.trigger.type === 'completion' ? (
                    <Text style={styles.ruleCaveat}>
                      Pemantauan selesai hanya berjalan saat aplikasi terbuka & terhubung. Untuk selalu
                      aktif, gunakan rule di perangkat atau server kecil di sebelah broker.
                    </Text>
                  ) : null}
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
        </View>
      </Pager>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  pageTitle: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  sectionSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  itemCard: {
    padding: spacing.lg,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  ruleCaveat: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: spacing.sm,
  },
  itemActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  itemSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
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
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  timeBox: {
    width: 56,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingRight: spacing.sm,
  },
  timeText: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  actionSmall: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xxs,
    marginTop: spacing.sm,
  },
  scheduleDelete: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerNote: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: spacing.sm,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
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
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
});
