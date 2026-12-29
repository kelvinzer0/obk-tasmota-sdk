import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Power } from 'lucide-react-native';
import type { PairedDevice } from '../types';
import { DeviceGlyph } from '../icons';
import { colors, radii, shadows, silverGradient, spacing } from '../theme';
import { formatCurrency } from '../format';
import { roomLabel, t } from '../i18n';
import {
  devicePowerState,
  formatWatt,
  getDeviceMetrics,
  stateTone,
} from '../metrics';
import type { DeviceView } from '../useTasmotaDevices';

export function DeviceCard({
  meta,
  live,
  connected,
  width,
  costToday,
  currency,
  onPress,
  onToggle,
}: {
  meta: PairedDevice;
  live?: DeviceView;
  connected: boolean;
  width: number;
  costToday?: number;
  currency: string;
  onPress: () => void;
  onToggle: () => void;
}) {
  const isOn = devicePowerState(live, 1);
  const metrics = getDeviceMetrics(live);
  const tone = stateTone(live);
  const offline = !connected || !live || tone === 'offline';
  const pending = Boolean(live?.pendingPower?.[1]);
  const unresponsive = Boolean(live?.powerUnresponsive?.[1]);
  const poweredOn = isOn && !offline;
  const status = !connected
    ? t('state_disconnected')
    : !live
      ? t('state_connecting_ellipsis')
      : live.online === false
        ? t('state_offline')
        : unresponsive
          ? t('state_unresponsive')
          : isOn
            ? metrics.hasPower && metrics.powerW > 0
              ? t('device_state_on_power', { state: t('state_on'), power: formatWatt(metrics.powerW) })
              : t('state_on')
            : t('state_off');

  const handleToggle = (event: GestureResponderEvent) => {
    event.stopPropagation();
    onToggle();
  };

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width },
        poweredOn && styles.cardOn,
        offline && styles.cardOffline,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, poweredOn && styles.iconWrapOn]}>
          {poweredOn ? (
            <LinearGradient
              colors={silverGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconGradient}
            >
              <DeviceGlyph icon={meta.icon} size={22} color={colors.onSilver} />
            </LinearGradient>
          ) : (
            <DeviceGlyph icon={meta.icon} size={22} color={colors.muted} />
          )}
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: isOn, disabled: offline || pending }}
          accessibilityLabel={t('device_toggle_a11y', { name: meta.name })}
          disabled={offline || pending}
          onPress={handleToggle}
          style={[
            styles.quickToggle,
            poweredOn && styles.quickToggleOn,
            (offline || pending) && { opacity: 0.4 },
          ]}
        >
          {poweredOn ? (
            <LinearGradient
              colors={silverGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.quickToggleFill}
            >
              <Power size={20} color={colors.onSilver} strokeWidth={2.5} />
            </LinearGradient>
          ) : (
            <Power size={20} color={colors.muted} strokeWidth={2.1} />
          )}
        </Pressable>
      </View>

      <Text style={styles.name} numberOfLines={1}>
        {meta.name}
      </Text>
      <Text style={styles.room} numberOfLines={1}>
        {roomLabel(meta.room)}
      </Text>

      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusDot,
            offline || unresponsive ? styles.statusOffline : isOn ? styles.statusOn : styles.statusOff,
          ]}
        />
        <Text
          style={[
            styles.status,
            offline || unresponsive ? styles.statusTextOffline : isOn ? styles.statusTextOn : undefined,
          ]}
          numberOfLines={1}
        >
          {pending ? t('state_sending_ellipsis') : status}
        </Text>
      </View>
      {costToday !== undefined ? (
        <Text style={styles.cost} numberOfLines={1}>
          {t('device_cost_today', { cost: formatCurrency(costToday, currency) })}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    minHeight: 164,
    justifyContent: 'space-between',
    overflow: 'hidden',
    ...shadows.card,
  },
  cardOn: {
    borderColor: colors.borderOn,
    backgroundColor: colors.surfaceOn,
  },
  cardOffline: {
    opacity: 0.62,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.985 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: radii.input,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconWrapOn: {
    borderColor: 'rgba(201, 205, 210, 0.45)',
  },
  iconGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickToggle: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  quickToggleOn: {
    borderColor: 'transparent',
  },
  quickToggleFill: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    marginTop: spacing.md,
  },
  room: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
  },
  statusOn: {
    backgroundColor: colors.success,
  },
  statusOff: {
    backgroundColor: colors.muted,
  },
  statusOffline: {
    backgroundColor: colors.danger,
  },
  status: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    flex: 1,
    fontVariant: ['tabular-nums'],
  },
  statusTextOn: {
    color: colors.successText,
  },
  statusTextOffline: {
    color: colors.dangerText,
  },
  cost: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
    fontVariant: ['tabular-nums'],
  },
});
