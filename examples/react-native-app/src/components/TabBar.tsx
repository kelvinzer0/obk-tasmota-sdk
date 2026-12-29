import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { House, Timer, User, type LucideIcon } from 'lucide-react-native';
import { colors, radii, shadows, spacing } from '../theme';
import { t } from '../i18n';

export type TabKey = 'home' | 'automation' | 'settings';

const TABS: { key: TabKey; labelKey: string; Icon: LucideIcon }[] = [
  { key: 'home', labelKey: 'tab_home', Icon: House },
  { key: 'automation', labelKey: 'tab_automation', Icon: Timer },
  { key: 'settings', labelKey: 'tab_settings', Icon: User },
];

export function TabBar({
  active,
  onChange,
  badge,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  badge?: Partial<Record<TabKey, number>>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
      <View style={styles.bar}>
        {TABS.map(({ key, labelKey, Icon }) => {
          const selected = active === key;
          const count = badge?.[key] ?? 0;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => onChange(key)}
              style={({ pressed }) => [styles.tab, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.iconWrap, selected && styles.iconWrapActive]}>
                <Icon
                  size={21}
                  color={selected ? colors.text : colors.muted}
                  strokeWidth={selected ? 2.4 : 1.9}
                />
                {count > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[styles.label, selected && styles.labelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                maxFontSizeMultiplier={1.3}
              >
                {t(labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.bg,
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    ...shadows.floating,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.xxs,
  },
  iconWrap: {
    width: 48,
    height: 32,
    borderRadius: 999,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.surfaceHigher,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 999,
    overflow: 'hidden',
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  labelActive: {
    color: colors.text,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: 2,
    minWidth: 17,
    height: 17,
    borderRadius: radii.pill,
    backgroundColor: colors.silver,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxs,
  },
  badgeText: {
    color: colors.onSilver,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
});
