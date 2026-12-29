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
import { t } from '../i18n';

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
      { text: t('common_cancel'), style: 'cancel' },
      { text: t('common_delete'), style: 'destructive', onPress: action },
    ]);
  };

  const renderSchedule = (schedule: ScheduleRule) => (
    <View key={schedule.id} style={styles.scheduleRow}>
      <View style={styles.timeBox}>
        <Text style={styles.timeText}>{schedule.time}</Text>
        <Text style={styles.actionSmall}>{schedule.action === 'ON' ? t('state_on') : t('state_off')}</Text>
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
            label={schedule.firmwareStored ? t('schedule_firmware_stored') : t('schedule_local_active')}
            tone={schedule.firmwareStored ? 'success' : 'warn'}
          />
          {!schedule.enabled ? <Pill label={t('schedule_disabled')} /> : null}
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
        accessibilityLabel={t('schedule_delete_a11y')}
        onPress={() =>
          confirmDelete(
            t('schedule_delete_title'),
            t('schedule_delete_message', {
              time: schedule.time,
              device: nameForTopic(config.devices, schedule.deviceTopic),
            }),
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
        <Text style={styles.pageTitle}>{t('automation_page_title')}</Text>
        <Text style={styles.pageSubtitle}>{t('automation_page_subtitle')}</Text>
      </View>

      <Pager
        tabs={[t('automation_tab_scenes'), t('automation_tab_schedules'), t('automation_tab_timers'), t('automation_tab_if_then')]}
      >
        <View>
          <View style={styles.sectionHead}>
            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>{t('automation_quick_scenes_title')}</Text>
              <Text style={styles.sectionSub}>{t('automation_quick_scenes_sub')}</Text>
            </View>
            <Button
              label={t('common_add')}
              tone="secondary"
              compact
              icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
              onPress={onAddScene}
            />
          </View>
          {config.scenes.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>{t('automation_empty_scenes')}</Text>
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
                    label={t('common_run')}
                    tone="secondary"
                    compact
                    icon={<Play size={13} color={colors.text} strokeWidth={2.5} />}
                    onPress={() => onRunScene(scene)}
                  />
                </View>
                <View style={styles.itemActions}>
                  <Button
                    label={t('common_edit')}
                    tone="secondary"
                    compact
                    icon={<Pencil size={14} color={colors.text} strokeWidth={2.1} />}
                    onPress={() => onEditScene(scene)}
                  />
                  <Button
                    label={t('common_delete')}
                    tone="danger"
                    compact
                    icon={<Trash2 size={14} color={colors.dangerText} strokeWidth={2.1} />}
                    onPress={() =>
                      confirmDelete(t('scene_delete_title'), t('scene_delete_message', { name: scene.name }), () =>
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
              <Text style={styles.sectionTitle}>{t('automation_schedules_title')}</Text>
              <Text style={styles.sectionSub}>{t('automation_schedules_sub')}</Text>
            </View>
            <Button
              label={t('common_add')}
              tone="secondary"
              compact
              icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
              disabled={config.devices.length === 0}
              onPress={() => onAddSchedule()}
            />
          </View>
          {config.schedules.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>{t('automation_empty_schedules')}</Text>
            </Card>
          ) : (
            <View style={styles.listGap}>{config.schedules.map(renderSchedule)}</View>
          )}
        </View>

        <View>
          <View style={styles.sectionHead}>
            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>{t('automation_timers_title')}</Text>
              <Text style={styles.sectionSub}>{t('automation_timers_sub')}</Text>
            </View>
            <Button
              label={t('common_add')}
              tone="secondary"
              compact
              icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
              disabled={config.devices.length === 0}
              onPress={onAddTimer}
            />
          </View>
          {activeTimers.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>{t('automation_empty_timers')}</Text>
            </Card>
          ) : (
            <View style={styles.listGap}>
              <Text style={styles.timerNote}>{t('automation_timer_note')}</Text>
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
                        {t('timer_remaining', {
                          action: timer.action === 'ON' ? t('timer_turning_on') : t('timer_turning_off'),
                          time: formatCountdown(timer.endsAt - now),
                        })}
                      </Text>
                      <Text style={styles.timerLive}>
                        {t('timer_current_status', {
                          status: live
                            ? live.online === false
                              ? t('state_offline')
                              : t('common_connected')
                            : t('common_not_connected'),
                          source: timer.firmwareStored
                            ? t('timer_firmware_channel', { channel: timer.channel ?? 1 })
                            : t('timer_local_legacy'),
                        })}
                      </Text>
                    </View>
                    <Button
                      label={t('common_cancel_timer')}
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
              <Text style={styles.sectionTitle}>{t('automation_if_then_title')}</Text>
              <Text style={styles.sectionSub}>{t('automation_if_then_sub')}</Text>
            </View>
            <Button
              label={t('common_add')}
              tone="secondary"
              compact
              icon={<Plus size={14} color={colors.text} strokeWidth={2.4} />}
              disabled={config.devices.length === 0}
              onPress={onAddAutomation}
            />
          </View>
          {config.automations.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>{t('automation_empty_rules')}</Text>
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
                    <Text style={styles.ruleCaveat}>{t('automation_completion_caveat')}</Text>
                  ) : null}
                  <View style={styles.itemActions}>
                    <Button
                      label={t('common_edit')}
                      tone="secondary"
                      compact
                      icon={<Pencil size={14} color={colors.text} strokeWidth={2.1} />}
                      onPress={() => onEditAutomation(rule)}
                    />
                    <Button
                      label={t('common_delete')}
                      tone="danger"
                      compact
                      icon={<Trash2 size={14} color={colors.dangerText} strokeWidth={2.1} />}
                      onPress={() =>
                        confirmDelete(t('automation_delete_title'), t('automation_delete_message', { name: rule.name }), () =>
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
