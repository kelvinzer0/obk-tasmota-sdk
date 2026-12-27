import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, shadows } from '../theme';

export type TabKey = 'home' | 'automation' | 'settings';

const TABS: { key: TabKey; label: string; icon: string; activeIcon: string }[] = [
  { key: 'home', label: 'Beranda', icon: '⌂', activeIcon: '⌂' },
  { key: 'automation', label: 'Otomasi', icon: '⏱', activeIcon: '⏱' },
  { key: 'settings', label: 'Saya', icon: '◉', activeIcon: '◉' },
];

export function BottomNav({
  active,
  onChange,
  badge,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  badge?: Partial<Record<TabKey, number>>;
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        {TABS.map((tab) => {
          const selected = active === tab.key;
          const count = badge?.[tab.key] ?? 0;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => onChange(tab.key)}
              style={({ pressed }) => [styles.tab, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.iconWrap, selected && styles.iconWrapActive]}>
                <Text style={[styles.icon, selected && styles.iconActive]}>{tab.icon}</Text>
                {count > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.label, selected && styles.labelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    backgroundColor: colors.bg,
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 8,
    ...shadows.floating,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  iconWrap: {
    width: 46,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.accentDark,
  },
  icon: {
    color: colors.muted,
    fontSize: 19,
    fontWeight: '800',
  },
  iconActive: {
    color: colors.accent,
  },
  label: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  labelActive: {
    color: colors.accent,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 999,
    backgroundColor: colors.rose,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
});
