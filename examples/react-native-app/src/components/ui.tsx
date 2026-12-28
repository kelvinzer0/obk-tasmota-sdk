import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radii, silverGradient, spacing } from '../theme';

export type Tone = 'neutral' | 'accent' | 'success' | 'danger' | 'warn';

const pillTones: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: colors.surfaceAlt, fg: colors.muted },
  accent: { bg: colors.surfaceHigher, fg: colors.text },
  success: { bg: colors.successBg, fg: colors.successText },
  danger: { bg: colors.dangerBg, fg: colors.dangerText },
  warn: { bg: colors.warnBg, fg: colors.warnText },
};

export function Pill({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const palette = pillTones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.pillText, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

type ButtonTone = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'warn';

const buttonTones: Record<ButtonTone, { bg: string; fg: string; border: string }> = {
  primary: { bg: 'transparent', fg: colors.onSilver, border: 'rgba(255,255,255,0.22)' },
  secondary: { bg: colors.surfaceAlt, fg: colors.text, border: colors.borderStrong },
  success: { bg: colors.successBg, fg: colors.successText, border: colors.success },
  danger: { bg: colors.dangerBg, fg: colors.dangerText, border: colors.dangerBorder },
  ghost: { bg: 'transparent', fg: colors.silver, border: 'transparent' },
  warn: { bg: colors.warnBg, fg: colors.warnText, border: colors.warnBorder },
};

export function Button({
  label,
  onPress,
  tone = 'secondary',
  disabled,
  loading,
  style,
  compact,
  icon,
}: {
  label: string;
  onPress: () => void;
  tone?: ButtonTone;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  icon?: ReactNode;
}) {
  const palette = buttonTones[tone];
  const isDisabled = disabled || loading;
  const isPrimary = tone === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        pressed && styles.pressed,
        isDisabled && styles.buttonDisabled,
        style,
      ]}
    >
      {isPrimary ? (
        <LinearGradient
          pointerEvents="none"
          colors={silverGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.buttonGradient]}
        />
      ) : null}
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : (
        <>
          {icon ? <View style={styles.buttonIcon}>{icon}</View> : null}
          <Text
            style={[styles.buttonText, compact && styles.buttonTextCompact, { color: palette.fg }]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function Input({ style, ...props }: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      selectionColor={colors.silver}
      style={[styles.input, style]}
      {...props}
    />
  );
}

export function Chip({
  label,
  active,
  onPress,
  style,
  icon,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  icon?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon ? <View style={styles.chipIcon}>{icon}</View> : null}
      <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ToggleSwitch({
  value,
  onValueChange,
  disabled,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[
        styles.track,
        value && styles.trackOn,
        disabled && styles.buttonDisabled,
      ]}
    >
      <View style={[styles.thumb, value && styles.thumbOn]} />
    </Pressable>
  );
}

export function Stepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable style={styles.stepperButton} onPress={() => onChange(Math.max(0, value - 1))}>
          <Text style={styles.stepperButtonText}>−</Text>
        </Pressable>
        <Text style={styles.stepperValue}>{value}</Text>
        <Pressable style={styles.stepperButton} onPress={() => onChange(value + 1)}>
          <Text style={styles.stepperButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 11,
    overflow: 'hidden',
  },
  buttonGradient: {
    borderRadius: radii.button,
  },
  buttonCompact: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  buttonIcon: {
    marginRight: 7,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.985 }],
  },
  buttonDisabled: {
    opacity: 0.42,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '800',
  },
  buttonTextCompact: {
    fontSize: 13,
  },
  input: {
    backgroundColor: colors.inputBg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.input,
    color: colors.text,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipActive: {
    backgroundColor: colors.surfaceHigher,
    borderColor: colors.silver,
  },
  chipIcon: {
    marginRight: 6,
  },
  chipText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: colors.text,
  },
  track: {
    width: 48,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHigher,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 2,
    justifyContent: 'center',
  },
  trackOn: {
    backgroundColor: colors.silver,
    borderColor: colors.silver,
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    backgroundColor: colors.muted,
  },
  thumbOn: {
    backgroundColor: colors.onSilver,
    alignSelf: 'flex-end',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  stepperLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  stepperValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
    minWidth: 24,
    textAlign: 'center',
  },
});
