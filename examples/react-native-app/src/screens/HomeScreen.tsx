import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { House, Pencil, Plus, Sofa, TriangleAlert, Wifi, Zap } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, spacing } from '../theme';
import { dateKey, type AppConfig, type PairedDevice, type Scene } from '../types';
import type { ConnectionStatus, DeviceView } from '../useTasmotaDevices';
import { DeviceCard } from '../components/DeviceCard';
import { EmptyHint } from '../components/common';
import { Button, Card, Chip } from '../components/ui';
import { SilverGradientText } from '../components/GradientText';
import { BrandLogo } from '../components/Logo';
import { SceneGlyph, WeatherGlyph } from '../icons';
import {
  deviceApparentVA,
  devicePowerState,
  deviceSensorTemperature,
  formatWatt,
  getDeviceClock,
  getDeviceMetrics,
  stateTone,
} from '../metrics';
import { timeGreeting } from '../format';
import { normalizeCurrencyCode } from '../currency';
import { roomLabel, t } from '../i18n';
import type { WeatherSummary } from '../weather';

export function HomeScreen({
  config,
  liveDevices,
  status,
  weather,
  onOpenDiscovery,
  onOpenDevice,
  onToggleDevice,
  onRunScene,
  onAddScene,
  onEditScene,
  onOpenSettings,
}: {
  config: AppConfig;
  liveDevices: Record<string, DeviceView>;
  status: ConnectionStatus;
  weather: WeatherSummary;
  onOpenDiscovery: () => void;
  onOpenDevice: (topic: string) => void;
  onToggleDevice: (topic: string) => void;
  onRunScene: (scene: Scene) => void;
  onAddScene: () => void;
  onEditScene: (scene: Scene) => void;
  onOpenSettings: () => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [room, setRoom] = useState('Semua');
  const [devicePage, setDevicePage] = useState(0);
  const devicePagerRef = useRef<ScrollViewInstance>(null);
  const connected = status === 'connected';
  const devicePageWidth = Math.max(1, width - spacing.lg * 2);

  const roomList = useMemo(() => {
    const unique = Array.from(new Set(config.devices.map((d) => d.room)));
    return ['Semua', ...unique];
  }, [config.devices]);

  const activeRoom = roomList.includes(room) ? room : 'Semua';
  const filteredDevices = useMemo(
    () => config.devices.filter((d) => activeRoom === 'Semua' || d.room === activeRoom),
    [config.devices, activeRoom],
  );

  // Beranda hanya bergeser (pager) jika perangkat lebih dari 4; tiap halaman 4 kartu (2x2).
  const devicePages = useMemo(() => {
    if (filteredDevices.length <= 4) return [];
    const pages: PairedDevice[][] = [];
    for (let i = 0; i < filteredDevices.length; i += 4) {
      pages.push(filteredDevices.slice(i, i + 4));
    }
    return pages;
  }, [filteredDevices]);

  useEffect(() => {
    setDevicePage(0);
    devicePagerRef.current?.scrollTo({ x: 0, animated: false });
  }, [activeRoom]);

  useEffect(() => {
    if (devicePage > devicePages.length - 1) {
      setDevicePage(0);
      devicePagerRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [devicePage, devicePages.length]);

  const totalWatt = useMemo(
    () =>
      config.devices.reduce((sum, meta) => {
        const live = liveDevices[meta.topic];
        if (!live) return sum;
        return sum + getDeviceMetrics(live).powerW;
      }, 0),
    [config.devices, liveDevices],
  );

  const monitoredVA = useMemo(
    () =>
      config.devices.reduce((sum, meta) => {
        const va = deviceApparentVA(liveDevices[meta.topic]);
        return sum + (va ?? 0);
      }, 0),
    [config.devices, liveDevices],
  );
  const monitoredCount = useMemo(
    () =>
      config.devices.filter((meta) => deviceApparentVA(liveDevices[meta.topic]) !== undefined)
        .length,
    [config.devices, liveDevices],
  );
  const powerLimitVa = config.preferences.powerLimitVa ?? 0;
  const vaRatio = powerLimitVa > 0 ? monitoredVA / powerLimitVa : 0;
  const vaWarning = powerLimitVa > 0 && vaRatio >= 0.8;
  const tariffPerKwh = config.preferences.tariffPerKwh ?? 0;
  const currency = normalizeCurrencyCode(config.preferences.currency);
  const todayKey = dateKey(new Date());
  const costTodayFor = (meta: PairedDevice): number | undefined => {
    if (!tariffPerKwh) return undefined;
    const live = liveDevices[meta.topic];
    if (!live) return undefined;
    const metrics = getDeviceMetrics(live);
    const clock = getDeviceClock(live);
    if (clock.present && !clock.valid) return undefined;
    const anchorDate = clock.valid && clock.date ? clock.date : todayKey;
    const kwh =
      metrics.energyTodayKwh !== undefined
        ? metrics.energyTodayKwh
        : config.energyHistory[meta.topic]?.find((point) => point.date === anchorDate)?.kwh;
    if (kwh === undefined) return undefined;
    return kwh * tariffPerKwh;
  };

  const onlineCount = config.devices.filter((d) => {
    const live = liveDevices[d.topic];
    return connected && live && stateTone(live) !== 'offline';
  }).length;
  const onCount = config.devices.filter((d) => devicePowerState(liveDevices[d.topic], 1)).length;

  const sensorTemp = useMemo(() => {
    for (const meta of config.devices) {
      const temp = deviceSensorTemperature(liveDevices[meta.topic]);
      if (temp !== undefined) return temp;
    }
    return undefined;
  }, [config.devices, liveDevices]);
  const weatherTemp = weather.temp ?? (sensorTemp !== undefined ? `${Math.round(sensorTemp)}°C` : null);

  const cardWidth = Math.max(140, (width - 32 - 12) / 2);

  const toggleDevice = (meta: PairedDevice) => {
    onToggleDevice(meta.topic);
  };

  const connTone = connected
    ? { bg: colors.successBg, text: colors.successText, dot: colors.success, label: t('home_status_local') }
    : status === 'connecting'
      ? { bg: colors.warnBg, text: colors.warnText, dot: colors.warn, label: t('home_status_connecting') }
      : { bg: colors.dangerBg, text: colors.dangerText, dot: colors.danger, label: t('home_status_disconnected') };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.lg }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <BrandLogo size={44} />
        <View style={styles.flex}>
          <Text style={styles.greeting}>{timeGreeting()}</Text>
          <Pressable onPress={onOpenSettings} style={styles.houseRow}>
            <Text style={styles.houseName} numberOfLines={1}>
              {config.houseName}
            </Text>
            <Pencil size={15} color={colors.muted} strokeWidth={2} />
          </Pressable>
          <View style={styles.weatherRow}>
            <WeatherGlyph kind={weather.icon} size={16} color={colors.muted} />
            <Text style={styles.weatherText} numberOfLines={1}>
              {t(weather.labelKey)}
              {weatherTemp ? ` • ${weatherTemp}` : ''}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home_add_device_a11y')}
          onPress={onOpenDiscovery}
          style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.72 }]}
        >
          <Plus size={23} color={colors.text} strokeWidth={2.2} />
        </Pressable>
      </View>

      <Card style={styles.energyCard}>
        <View style={styles.energyLabelRow}>
          <View style={styles.energyLabelWrap}>
            <Zap size={14} color={colors.silver} strokeWidth={2.2} />
            <Text style={styles.energyLabel}>{t('home_total_active_power')}</Text>
          </View>
          <View style={[styles.connPill, { backgroundColor: connTone.bg }]}>
            <View style={[styles.connDot, { backgroundColor: connTone.dot }]} />
            <Text style={[styles.connText, { color: connTone.text }]}>{connTone.label}</Text>
          </View>
        </View>
        <View style={styles.energyValueWrap}>
          <SilverGradientText text={formatWatt(totalWatt)} fontSize={40} />
        </View>
        <View style={styles.energyMetaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{config.devices.length}</Text>
            <Text style={styles.metaLabel}>{t('home_meta_devices')}</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{onlineCount}</Text>
            <Text style={styles.metaLabel}>{t('home_meta_online')}</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{onCount}</Text>
            <Text style={styles.metaLabel}>{t('home_meta_on')}</Text>
          </View>
        </View>
        {powerLimitVa > 0 ? (
          <View style={[styles.vaBox, vaWarning && styles.vaBoxWarn]}>
            <View style={styles.vaHead}>
              {vaWarning ? (
                <TriangleAlert size={15} color={colors.warnText} strokeWidth={2.2} />
              ) : null}
              <Text style={[styles.vaTitle, vaWarning && styles.vaTitleWarn]}>
                {t('home_va_estimate', { va: Math.round(monitoredVA), limit: powerLimitVa })}
              </Text>
            </View>
            <View style={styles.vaTrack}>
              <View
                style={[
                  styles.vaFill,
                  vaWarning && styles.vaFillWarn,
                  { width: `${Math.min(100, Math.round(vaRatio * 100))}%` as `${number}%` },
                ]}
              />
            </View>
            <Text style={[styles.vaHint, vaWarning && styles.vaHintWarn]}>
              {vaWarning ? t('home_va_warning_prefix') : ''}
              {t('home_va_hint', { count: monitoredCount })}
            </Text>
          </View>
        ) : null}
      </Card>

      {!connected ? (
        <View style={styles.offlineBanner}>
          <View style={styles.flex}>
            <Text style={styles.offlineTitle}>
              {status === 'connecting' ? t('home_offline_connecting_title') : t('home_offline_title')}
            </Text>
            <Text style={styles.offlineText}>
              {status === 'connecting' ? t('home_offline_connecting_body') : t('home_offline_body')}
            </Text>
          </View>
          {status !== 'connecting' ? (
            <Button
              label={t('common_connect')}
              tone="secondary"
              compact
              icon={<Wifi size={14} color={colors.text} strokeWidth={2.4} />}
              onPress={onOpenDiscovery}
            />
          ) : null}
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('home_section_devices')}</Text>
        <Text style={styles.deviceCount}>{t('home_devices_paired', { count: config.devices.length })}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.roomRow}
      >
        {roomList.map((item) => (
          <Chip
            key={item}
            label={item === 'Semua' ? t('common_all_devices') : roomLabel(item)}
            active={activeRoom === item}
            onPress={() => setRoom(item)}
          />
        ))}
      </ScrollView>

      {config.devices.length === 0 ? (
        <Card style={styles.emptyWrap}>
          <EmptyHint
            icon={<House size={32} color={colors.silver} strokeWidth={1.8} />}
            title={t('home_empty_title')}
            body={t('home_empty_body')}
            action={
              <Button
                label={t('home_empty_action')}
                tone="primary"
                icon={<Plus size={18} color={colors.onSilver} strokeWidth={2.5} />}
                onPress={onOpenDiscovery}
              />
            }
          />
        </Card>
      ) : filteredDevices.length === 0 ? (
        <EmptyHint
          icon={<Sofa size={32} color={colors.silver} strokeWidth={1.8} />}
          title={t('home_room_empty_title')}
          body={t('home_room_empty_body')}
        />
      ) : devicePages.length > 1 ? (
        <>
          <ScrollView
            ref={devicePagerRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              const next = Math.round(event.nativeEvent.contentOffset.x / devicePageWidth);
              setDevicePage(Math.max(0, Math.min(devicePages.length - 1, next)));
            }}
          >
            {devicePages.map((pageDevices, index) => (
              <View key={index} style={[styles.grid, { width: devicePageWidth }]}>
                {pageDevices.map((meta) => (
                  <DeviceCard
                    key={meta.topic}
                    meta={meta}
                    live={liveDevices[meta.topic]}
                    connected={connected}
                    width={cardWidth}
                    costToday={costTodayFor(meta)}
                    currency={currency}
                    onPress={() => onOpenDevice(meta.topic)}
                    onToggle={() => toggleDevice(meta)}
                  />
                ))}
              </View>
            ))}
          </ScrollView>
          <View style={styles.pageDots}>
            {devicePages.map((_, index) => (
              <View
                key={index}
                style={[styles.pageDot, index === devicePage && styles.pageDotActive]}
              />
            ))}
          </View>
        </>
      ) : (
        <View style={styles.grid}>
          {filteredDevices.map((meta) => (
            <DeviceCard
              key={meta.topic}
              meta={meta}
              live={liveDevices[meta.topic]}
              connected={connected}
              width={cardWidth}
              costToday={costTodayFor(meta)}
              currency={currency}
              onPress={() => onOpenDevice(meta.topic)}
              onToggle={() => toggleDevice(meta)}
            />
          ))}
        </View>
      )}

      <View style={[styles.sectionHeader, styles.sceneSectionHeader]}>
        <Text style={styles.sectionTitle}>{t('home_section_tap_to_run')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home_add_scene_a11y')}
          onPress={onAddScene}
          style={({ pressed }) => [styles.sectionActionWrap, pressed && { opacity: 0.7 }]}
        >
          <Plus size={15} color={colors.silver} strokeWidth={2.4} />
          <Text style={styles.sectionAction}>{t('home_section_scenes')}</Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sceneRow}
      >
        {config.scenes.map((scene) => (
          <Pressable
            key={scene.id}
            onPress={() => onRunScene(scene)}
            onLongPress={() => onEditScene(scene)}
            style={({ pressed }) => [
              styles.scenePill,
              scene.id === 'scene_sleep' && styles.scenePillFeatured,
              pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
            ]}
          >
            <View style={styles.sceneIconWrap}>
              <SceneGlyph emoji={scene.emoji} size={19} color={colors.text} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.sceneName} numberOfLines={1}>
                {scene.name}
              </Text>
              <Text style={styles.sceneCount}>{t('home_scene_actions_count', { count: scene.actions.length })}</Text>
            </View>
          </Pressable>
        ))}
        <Pressable onPress={onAddScene} style={styles.sceneAddPill}>
          <Plus size={18} color={colors.muted} strokeWidth={2.2} />
          <Text style={styles.sceneAddText}>{t('home_scene_new')}</Text>
        </Pressable>
      </ScrollView>
      {config.scenes.length > 0 ? (
        <Text style={styles.sceneHint}>{t('home_scene_hint')}</Text>
      ) : null}
      <View style={{ height: spacing.lg }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  greeting: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  houseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  houseName: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
    maxWidth: '88%',
  },
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xxs,
  },
  weatherText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  energyCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  energyLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  energyLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  energyLabel: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  energyValueWrap: {
    marginTop: spacing.xxs,
  },
  connPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  connDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  connText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  vaBox: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  vaBoxWarn: {
    borderTopColor: colors.warnBorder,
  },
  vaHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  vaTitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  vaTitleWarn: {
    color: colors.warnText,
  },
  vaTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHigher,
    overflow: 'hidden',
  },
  vaFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.silver,
  },
  vaFillWarn: {
    backgroundColor: colors.warn,
  },
  vaHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  vaHintWarn: {
    color: colors.warnText,
  },
  energyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    gap: spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xxs,
  },
  metaValue: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  metaLabel: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  metaDivider: {
    width: 1,
    height: 16,
    backgroundColor: colors.border,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.warnBg,
    borderColor: colors.warnBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  offlineTitle: {
    color: colors.warnText,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  offlineText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  sceneSectionHeader: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  sectionActionWrap: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm,
  },
  sectionAction: {
    color: colors.silver,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  deviceCount: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  sceneRow: {
    gap: spacing.sm,
    paddingRight: spacing.sm,
    paddingBottom: 4,
  },
  scenePill: {
    minWidth: 142,
    maxWidth: 190,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  scenePillFeatured: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
  },
  sceneIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sceneName: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  sceneCount: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  sceneAddPill: {
    minWidth: 92,
    minHeight: 48,
    borderRadius: radii.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  sceneAddText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  sceneHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.sm,
  },
  roomRow: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
    paddingRight: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  pageDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xxs,
    marginBottom: spacing.sm,
  },
  pageDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.borderStrong,
  },
  pageDotActive: {
    width: 18,
    backgroundColor: colors.silver,
  },
  emptyWrap: {
    paddingVertical: spacing.xs,
    marginTop: spacing.xs,
  },
});
