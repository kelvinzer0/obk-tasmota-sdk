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
import { ChevronRight } from 'lucide-react-native';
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
      hitSlop={compact ? { top: 5, bottom: 5 } : undefined}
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
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={1.35}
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
      hitSlop={{ top: 5, bottom: 5 }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon ? <View style={styles.chipIcon}>{icon}</View> : null}
      <Text
        style={[styles.chipText, active && styles.chipTextActive]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        maxFontSizeMultiplier={1.35}
      >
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
      hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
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


export function SettingRow({
  label,
  value,
  onPress,
  showChevron = true,
  last,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  showChevron?: boolean;
  last?: boolean;
}) {
  const content = (
    <>
      <View style={styles.settingRowText}>
        <Text style={styles.settingRowLabel}>{label}</Text>
        {value ? (
          <Text style={styles.settingRowValue} numberOfLines={1} ellipsizeMode="middle">
            {value}
          </Text>
        ) : null}
      </View>
      {onPress && showChevron ? (
        <ChevronRight size={20} color={colors.muted} strokeWidth={2} />
      ) : null}
    </>
  );

  if (!onPress) {
    return <View style={[styles.settingRow, !last && styles.settingRowBorder]}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        !last && styles.settingRowBorder,
        pressed && styles.pressed,
      ]}
    >
      {content}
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
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  pillText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    overflow: 'hidden',
  },
  buttonGradient: {
    borderRadius: radii.button,
  },
  buttonCompact: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  buttonIcon: {
    marginRight: spacing.sm,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.985 }],
  },
  buttonDisabled: {
    opacity: 0.42,
  },
  buttonText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    flexShrink: 1,
  },
  buttonTextCompact: {
    fontSize: 14,
    lineHeight: 20,
  },
  input: {
    backgroundColor: colors.inputBg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.input,
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 48,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
  },
  chipActive: {
    backgroundColor: colors.surfaceHigher,
    borderColor: colors.silver,
  },
  chipIcon: {
    marginRight: spacing.xxs,
  },
  chipText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    flexShrink: 1,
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
  settingRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  settingRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  settingRowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  settingRowLabel: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  settingRowValue: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  stepperLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepperButton: {
    width: 48,
    height: 48,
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
    lineHeight: 24,
    fontWeight: '600',
  },
  stepperValue: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    minWidth: 24,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
