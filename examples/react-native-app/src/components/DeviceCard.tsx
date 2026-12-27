import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import type { PairedDevice } from '../types';
import { iconEmoji } from '../types';
import { colors, radii, shadows } from '../theme';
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
  onPress,
  onToggle,
}: {
  meta: PairedDevice;
  live?: DeviceView;
  connected: boolean;
  width: number;
  onPress: () => void;
  onToggle: () => void;
}) {
  const isOn = devicePowerState(live, 1);
  const metrics = getDeviceMetrics(live);
  const tone = stateTone(live);
  const offline = !connected || !live || tone === 'offline';
  const pending = Boolean(live?.pendingPower?.[1]);
  const status = !connected
    ? 'Terputus'
    : !live
      ? 'Menyambungkan...'
      : live.online === false
        ? 'Offline'
        : isOn
          ? `Nyala${metrics.hasPower && metrics.powerW > 0 ? ` • ${formatWatt(metrics.powerW)}` : ''}`
          : 'Mati';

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
        isOn && !offline && styles.cardOn,
        offline && styles.cardOffline,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, isOn && !offline && styles.iconWrapOn]}>
          <Text style={styles.icon}>{iconEmoji(meta.icon)}</Text>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: isOn, disabled: offline }}
          accessibilityLabel={`Toggle ${meta.name}`}
          disabled={offline}
          hitSlop={10}
          onPress={handleToggle}
          style={[
            styles.quickToggle,
            isOn && !offline && styles.quickToggleOn,
            offline && { opacity: 0.4 },
          ]}
        >
          <View style={[styles.quickDot, isOn && !offline && styles.quickDotOn]} />
        </Pressable>
      </View>

      <Text style={styles.name} numberOfLines={1}>
        {meta.name}
      </Text>
      <Text style={styles.room} numberOfLines={1}>
        {meta.room}
      </Text>

      <View style={styles.statusRow}>
        <View
          style={[
            styles.statusDot,
            offline ? styles.statusOffline : isOn ? styles.statusOn : styles.statusOff,
          ]}
        />
        <Text
          style={[
            styles.status,
            offline ? styles.statusTextOffline : isOn ? styles.statusTextOn : undefined,
          ]}
          numberOfLines={1}
        >
          {pending ? 'Menyinkronkan...' : status}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
    minHeight: 156,
    justifyContent: 'space-between',
    ...shadows.card,
  },
  cardOn: {
    borderColor: 'rgba(56, 189, 248, 0.55)',
    backgroundColor: '#0e2035',
  },
  cardOffline: {
    opacity: 0.62,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.985 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapOn: {
    backgroundColor: colors.accentDark,
    borderColor: colors.accent,
  },
  icon: {
    fontSize: 22,
  },
  quickToggle: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickToggleOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  quickDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    backgroundColor: colors.faint,
  },
  quickDotOn: {
    backgroundColor: '#04121f',
  },
  name: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 14,
  },
  room: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  statusOn: {
    backgroundColor: colors.success,
  },
  statusOff: {
    backgroundColor: colors.faint,
  },
  statusOffline: {
    backgroundColor: colors.danger,
  },
  status: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  statusTextOn: {
    color: colors.successText,
  },
  statusTextOffline: {
    color: colors.dangerText,
  },
});
