import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, spacing } from '../theme';

export function Pager({
  tabs,
  children,
  contentStyle,
  paddingHorizontal = spacing.lg,
}: {
  tabs: string[];
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  paddingHorizontal?: number;
}) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState(windowWidth);
  const ref = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const pages = Children.toArray(children);

  useEffect(() => {
    if (page > pages.length - 1) setPage(Math.max(0, pages.length - 1));
  }, [page, pages.length]);

  useEffect(() => {
    // Sejajarkan halaman aktif saat lebar kontainer berubah (rotasi / layout selesai).
    ref.current?.scrollTo({ x: page * width, animated: false });
  }, [width]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (index: number) => {
    setPage(index);
    ref.current?.scrollTo({ x: index * width, animated: true });
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (next > 0 && Math.abs(next - width) > 0.5) setWidth(next);
  };

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    setPage(Math.max(0, Math.min(pages.length - 1, next)));
  };

  return (
    <View style={styles.root} onLayout={onLayout}>
      <View
        accessibilityRole="tablist"
        style={[styles.segmented, { marginHorizontal: paddingHorizontal }]}
      >
        {tabs.map((tab, index) => {
          const active = index === page;
          return (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => go(index)}
              style={styles.segment}
            >
              {active ? <View pointerEvents="none" style={styles.segmentActive} /> : null}
              <Text
                style={[styles.segmentText, active && styles.segmentTextActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                maxFontSizeMultiplier={1.25}
              >
                {tab}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onMomentumScrollEnd={onMomentumEnd}
        style={styles.flex}
      >
        {pages.map((child, index) => (
          <ScrollView
            key={index}
            style={{ width }}
            contentContainerStyle={[
              styles.page,
              { paddingHorizontal },
              contentStyle,
              { paddingBottom: insets.bottom + spacing.lg },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {child}
          </ScrollView>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  segmented: {
    flexDirection: 'row',
    height: 48,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  segment: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  segmentActive: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 2,
    right: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHigher,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  segmentText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  segmentTextActive: {
    color: colors.text,
  },
  page: {
    paddingTop: spacing.xs,
  },
});
