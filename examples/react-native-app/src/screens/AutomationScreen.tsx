import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../theme';
import type { AppConfig, AutomationRule, ScheduleRule, Scene } from '../types';
import { describeAutomation, describeScene, describeSchedule, formatCountdown, nameForTopic } from '../format';
import type { DeviceView } from '../useTasmotaDevices';
import { Button, Card, Pill, ToggleSwitch } from '../components/ui';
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
      <Button
        label="Hapus"
        tone="danger"
        compact
        onPress={() =>
          confirmDelete(
            'Hapus jadwal?',
            `${schedule.time} untuk ${nameForTopic(config.devices, schedule.deviceTopic)} akan dihapus.`,
            () => onDeleteSchedule(schedule.id),
          )
        }
      />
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

      <View style={styles.summaryRow}>
        <View style={styles.summaryTile}>
          <Text style={styles.summaryEmoji}>🎬</Text>
          <Text style={styles.summaryValue}>{config.scenes.length}</Text>
          <Text style={styles.summaryLabel}>Skenario</Text>
        </View>
        <View style={styles.summaryTile}>
          <Text style={styles.summaryEmoji}>📅</Text>
          <Text style={styles.summaryValue}>{config.schedules.length}</Text>
          <Text style={styles.summaryLabel}>Jadwal</Text>
        </View>
        <View style={styles.summaryTile}>
          <Text style={styles.summaryEmoji}>⏱</Text>
          <Text style={styles.summaryValue}>{activeTimers.length}</Text>
          <Text style={styles.summaryLabel}>Timer</Text>
        </View>
        <View style={styles.summaryTile}>
          <Text style={styles.summaryEmoji}>⚙️</Text>
          <Text style={styles.summaryValue}>{activeAutomations}</Text>
          <Text style={styles.summaryLabel}>Aktif</Text>
        </View>
      </View>

      <View style={styles.sectionHead}>
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>Skenario Cepat</Text>
          <Text style={styles.sectionSub}>Tap-to-Run untuk banyak perangkat sekaligus</Text>
        </View>
        <Button label="+ Skenario" tone="secondary" compact onPress={onAddScene} />
      </View>
      {config.scenes.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>Belum ada skenario. Buat “Mode Tidur” atau “Mode Pergi”.</Text>
        </Card>
      ) : (
        config.scenes.map((scene) => (
          <Card key={scene.id} style={styles.itemCard}>
            <View style={styles.itemRow}>
              <View style={styles.sceneEmojiWrap}>
                <Text style={styles.sceneEmoji}>{scene.emoji}</Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.itemTitle}>{scene.name}</Text>
                <Text style={styles.itemSub} numberOfLines={2}>
                  {describeScene(scene, config.devices)}
                </Text>
              </View>
              <Button label="Jalankan" tone="primary" compact onPress={() => onRunScene(scene)} />
            </View>
            <View style={styles.itemActions}>
              <Button label="Edit" tone="secondary" compact onPress={() => onEditScene(scene)} />
              <Button
                label="Hapus"
                tone="danger"
                compact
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
          label="+ Jadwal"
          tone="secondary"
          compact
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
                  <Text style={styles.timerEmoji}>⏱</Text>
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
          label="+ Otomasi"
          tone="secondary"
          compact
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
                  <Text style={styles.ruleIcon}>⚡</Text>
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
                <Button label="Edit" tone="secondary" compact onPress={() => onEditAutomation(rule)} />
                <Button
                  label="Hapus"
                  tone="danger"
                  compact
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
      <View style={{ height: 14 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 18,
  },
  header: {
    marginBottom: 14,
  },
  pageTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  summaryTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    paddingVertical: 10,
  },
  summaryEmoji: {
    fontSize: 16,
  },
  summaryValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  sectionSub: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  itemCard: {
    padding: 14,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  itemSub: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  sceneEmojiWrap: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.purpleBg,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sceneEmoji: {
    fontSize: 20,
  },
  ruleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.accentDark,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleIcon: {
    fontSize: 19,
  },
  listGap: {
    gap: 0,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
  },
  timeBox: {
    width: 56,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingRight: 8,
  },
  timeText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  actionSmall: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 5,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
  },
  timerClockWrap: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.warnBg,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerEmoji: {
    fontSize: 20,
  },
  timerLive: {
    color: colors.faint,
    fontSize: 10,
    marginTop: 2,
  },
});
