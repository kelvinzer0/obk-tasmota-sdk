import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Power } from 'lucide-react-native';
import type { PairedDevice } from '../types';
import { DeviceGlyph } from '../icons';
import { colors, radii, shadows, silverGradient, spacing } from '../theme';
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
  const poweredOn = isOn && !offline;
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
        poweredOn && styles.cardOn,
        offline && styles.cardOffline,
        pressed && styles.pressed,
      ]}
    >
      {poweredOn ? (
        <LinearGradient
          pointerEvents="none"
          colors={silverGradient}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.onRail}
        />
      ) : null}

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
          accessibilityState={{ checked: isOn, disabled: offline }}
          accessibilityLabel={`Toggle ${meta.name}`}
          disabled={offline}
          hitSlop={10}
          onPress={handleToggle}
          style={[
            styles.quickToggle,
            poweredOn && styles.quickToggleOn,
            offline && { opacity: 0.4 },
          ]}
        >
          {poweredOn ? (
            <LinearGradient
              colors={silverGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.quickToggleFill}
            >
              <Power size={18} color={colors.onSilver} strokeWidth={2.5} />
            </LinearGradient>
          ) : (
            <Power size={18} color={colors.muted} strokeWidth={2.1} />
          )}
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
  },
  onRail: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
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
    width: 38,
    height: 38,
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
    fontSize: 15,
    fontWeight: '800',
    marginTop: 14,
  },
  room: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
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
