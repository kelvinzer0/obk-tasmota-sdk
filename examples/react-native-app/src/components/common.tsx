import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { colors, radii, shadows, spacing } from '../theme';
import { t } from '../i18n';

export function ModalHeader({
  title,
  subtitle,
  subtitleNumberOfLines,
  onClose,
  right,
}: {
  title: string;
  subtitle?: string;
  subtitleNumberOfLines?: number;
  onClose?: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={styles.modalHeader}>
      <View style={styles.modalHeaderText}>
        <Text style={styles.modalTitle} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={styles.modalSubtitle}
            numberOfLines={subtitleNumberOfLines}
            maxFontSizeMultiplier={1.4}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {onClose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common_close')}
          onPress={onClose}
          style={({ pressed }) => [styles.closeButton, pressed && { opacity: 0.6 }]}
        >
          <X size={18} color={colors.text} strokeWidth={2.2} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function FullScreenModal({
  visible,
  title,
  subtitle,
  onClose,
  children,
  footer,
  scroll = true,
  contentStyle,
  footerStyle,
  subtitleNumberOfLines,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  subtitleNumberOfLines?: number;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  footerStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const bottomSafe = Math.max(insets.bottom + spacing.md, spacing.xl);
  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={[styles.safe, { paddingTop: insets.top }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}
        >
          <View style={styles.modalTop}>
            <ModalHeader
              title={title}
              subtitle={subtitle}
              subtitleNumberOfLines={subtitleNumberOfLines}
              onClose={onClose}
            />
          </View>
          {scroll ? (
            <ScrollView
              style={styles.flex}
              contentContainerStyle={[
                styles.modalContent,
                contentStyle,
                !footer && { paddingBottom: Math.max(spacing.xxl, insets.bottom + spacing.xl) },
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              automaticallyAdjustKeyboardInsets
            >
              {children}
            </ScrollView>
          ) : (
            <View
              style={[
                styles.flex,
                styles.modalContent,
                contentStyle,
                !footer && { paddingBottom: Math.max(spacing.xxl, insets.bottom + spacing.xl) },
              ]}
            >
              {children}
            </View>
          )}
          {footer ? (
            <View style={[styles.modalFooter, { paddingBottom: bottomSafe }, footerStyle]}>
              {footer}
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function CenterModal({
  visible,
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[
          styles.centerBackdrop,
          {
            paddingTop: Math.max(insets.top + spacing.md, spacing.xl),
            paddingBottom: Math.max(insets.bottom + spacing.md, spacing.xl),
          },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.centerCard}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.centerContent}
          >
            <ModalHeader title={title} subtitle={subtitle} onClose={onClose} />
            {children}
          </ScrollView>
          {footer ? (
            <View style={[styles.centerFooter, { paddingBottom: spacing.xl }]}>{footer}</View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function EmptyHint({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      {icon ? <View style={styles.emptyIconWrap}>{icon}</View> : null}
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  modalTop: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  modalSubtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  modalFooter: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  centerCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    maxHeight: '88%',
    overflow: 'hidden',
    ...shadows.floating,
  },
  centerContent: {
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  centerFooter: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  emptyAction: {
    marginTop: spacing.lg,
  },
});
