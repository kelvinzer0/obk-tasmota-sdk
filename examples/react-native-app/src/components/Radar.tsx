import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { RadioTower } from 'lucide-react-native';
import { colors, radii, spacing } from '../theme';

export function Radar({
  active = true,
  size = 220,
  label,
}: {
  active?: boolean;
  size?: number;
  label?: string;
}) {
  const sweep = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) return;
    const rotation = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: 2600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const makePulse = (value: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 2200,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );
    const p1 = makePulse(pulse, 0);
    const p2 = makePulse(pulse2, 1100);
    rotation.start();
    p1.start();
    p2.start();
    return () => {
      rotation.stop();
      p1.stop();
      p2.stop();
    };
  }, [active, pulse, pulse2, sweep]);

  const rotate = sweep.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const scale1 = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.42, 1] });
  const opacity1 = pulse.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] });
  const scale2 = pulse2.interpolate({ inputRange: [0, 1], outputRange: [0.42, 1] });
  const opacity2 = pulse2.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.42, 0] });

  return (
    <View style={styles.wrap}>
      <View style={[styles.radar, { width: size, height: size, borderRadius: size / 2 }]}>
        <Animated.View
          style={[
            styles.ring,
            styles.pulseRing,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              opacity: opacity1,
              transform: [{ scale: scale1 }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.ring,
            styles.pulseRing,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              opacity: opacity2,
              transform: [{ scale: scale2 }],
            },
          ]}
        />
        <View style={[styles.midRing, { width: size * 0.68, height: size * 0.68, borderRadius: size * 0.34 }]} />
        <View style={[styles.innerRing, { width: size * 0.36, height: size * 0.36, borderRadius: size * 0.18 }]} />

        <Animated.View
          style={[
            styles.sweepWrap,
            { width: size, height: size, transform: [{ rotate }] },
          ]}
        >
          <View style={[styles.sweepLine, { height: size / 2, left: size / 2 - 1 }]} />
          <View style={[styles.sweepGlow, { left: size / 2 - 14, top: 8 }]} />
        </Animated.View>

        <View style={styles.centerDot}>
          <RadioTower size={27} color={colors.text} strokeWidth={1.9} />
        </View>
        {active ? (
          <>
            <View style={[styles.blip, { top: size * 0.25, left: size * 0.62 }]} />
            <View style={[styles.blip, styles.blipAlt, { top: size * 0.66, left: size * 0.3 }]} />
          </>
        ) : null}
      </View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  radar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ring: {
    position: 'absolute',
    borderWidth: 1,
  },
  pulseRing: {
    borderColor: colors.silver,
    backgroundColor: 'rgba(201, 205, 210, 0.06)',
  },
  midRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(201, 205, 210, 0.14)',
  },
  innerRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(201, 205, 210, 0.24)',
  },
  sweepWrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  sweepLine: {
    position: 'absolute',
    top: 0,
    width: 2,
    backgroundColor: colors.silver,
    opacity: 0.85,
  },
  sweepGlow: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(201, 205, 210, 0.18)',
  },
  centerDot: {
    width: 58,
    height: 58,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.silver,
  },
  blip: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: radii.pill,
    backgroundColor: colors.success,
    shadowColor: colors.success,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 5,
  },
  blipAlt: {
    width: 7,
    height: 7,
    backgroundColor: colors.warn,
    shadowColor: colors.warn,
  },
  label: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    marginTop: spacing.lg,
    textAlign: 'center',
  },
});
