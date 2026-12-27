import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { colors, radii, shadows } from '../theme';
import type { AppConfig, PairedDevice, Scene } from '../types';
import type { ConnectionStatus, DeviceView } from '../useTasmotaDevices';
import { DeviceCard } from '../components/DeviceCard';
import { EmptyHint } from '../components/common';
import {
  devicePowerState,
  deviceSensorTemperature,
  formatWatt,
  getDeviceMetrics,
  stateTone,
} from '../metrics';
import { localWeatherSummary, timeGreeting } from '../format';

export function HomeScreen({
  config,
  liveDevices,
  status,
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
  onOpenDiscovery: () => void;
  onOpenDevice: (topic: string) => void;
  onToggleDevice: (topic: string) => void;
  onRunScene: (scene: Scene) => void;
  onAddScene: () => void;
  onEditScene: (scene: Scene) => void;
  onOpenSettings: () => void;
}) {
  const { width } = useWindowDimensions();
  const [room, setRoom] = useState('Semua');
  const connected = status === 'connected';

  const roomList = useMemo(() => {
    const unique = Array.from(new Set(config.devices.map((d) => d.room)));
    return ['Semua', ...unique];
  }, [config.devices]);

  const activeRoom = roomList.includes(room) ? room : 'Semua';
  const filteredDevices = useMemo(
    () => config.devices.filter((d) => activeRoom === 'Semua' || d.room === activeRoom),
    [config.devices, activeRoom],
  );

  const totalWatt = useMemo(
    () =>
      config.devices.reduce((sum, meta) => {
        const live = liveDevices[meta.topic];
        if (!live) return sum;
        return sum + getDeviceMetrics(live).powerW;
      }, 0),
    [config.devices, liveDevices],
  );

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
  const weather = localWeatherSummary(sensorTemp);

  const cardWidth = Math.max(140, (width - 32 - 12) / 2);

  const toggleDevice = (meta: PairedDevice) => {
    onToggleDevice(meta.topic);
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={styles.greeting}>{timeGreeting()} 👋</Text>
          <Pressable onPress={onOpenSettings} style={styles.houseRow}>
            <Text style={styles.houseName} numberOfLines={1}>
              {config.houseName}
            </Text>
            <Text style={styles.editHint}>✎</Text>
          </Pressable>
          <View style={styles.weatherRow}>
            <Text style={styles.weatherIcon}>{weather.icon}</Text>
            <Text style={styles.weatherText}>
              {weather.label} • {weather.temp} • Lokal
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tambah perangkat"
          onPress={onOpenDiscovery}
          style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.75 }]}
        >
          <Text style={styles.addButtonText}>＋</Text>
        </Pressable>
      </View>

      <View style={styles.energyCard}>
        <View style={styles.energyTop}>
          <View style={styles.flex}>
            <Text style={styles.energyLabel}>TOTAL DAYA AKTIF</Text>
            <Text style={styles.energyValue}>{formatWatt(totalWatt)}</Text>
          </View>
          <View style={styles.energyIconWrap}>
            <Text style={styles.energyIcon}>⚡</Text>
          </View>
        </View>
        <View style={styles.energyMetaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{config.devices.length}</Text>
            <Text style={styles.metaLabel}>Perangkat</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{onlineCount}</Text>
            <Text style={styles.metaLabel}>Online</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{onCount}</Text>
            <Text style={styles.metaLabel}>Menyala</Text>
          </View>
          <View style={styles.flex} />
          <View
            style={[
              styles.connPill,
              connected ? styles.connPillOn : status === 'connecting' ? styles.connPillWarn : styles.connPillOff,
            ]}
          >
            <View
              style={[
                styles.connDot,
                connected ? styles.statusOn : status === 'connecting' ? styles.statusWarn : styles.statusOff,
              ]}
            />
            <Text
              style={[
                styles.connText,
                connected ? styles.connTextOn : status === 'connecting' ? styles.connTextWarn : styles.connTextOff,
              ]}
            >
              {connected ? 'Lokal' : status === 'connecting' ? 'Menyambung' : 'Terputus'}
            </Text>
          </View>
        </View>
      </View>

      {!connected ? (
        <View style={styles.offlineBanner}>
          <View style={styles.flex}>
            <Text style={styles.offlineTitle}>
              {status === 'connecting' ? 'Menyambungkan ke broker MQTT...' : 'Belum terhubung ke broker MQTT'}
            </Text>
            <Text style={styles.offlineText}>
              {status === 'connecting'
                ? 'Perangkat akan muncul otomatis setelah koneksi siap.'
                : 'Tekan tombol + untuk memindai broker & perangkat lokal di Wi-Fi ini.'}
            </Text>
          </View>
          {status !== 'connecting' ? (
            <Pressable onPress={onOpenDiscovery} style={styles.offlineButton}>
              <Text style={styles.offlineButtonText}>Sambungkan</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Tap-to-Run</Text>
        <Text style={styles.sectionAction} onPress={onAddScene}>
          + Skenario
        </Text>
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
            <Text style={styles.sceneEmoji}>{scene.emoji}</Text>
            <Text style={styles.sceneName} numberOfLines={1}>
              {scene.name}
            </Text>
            <Text style={styles.sceneCount}>{scene.actions.length} aksi</Text>
          </Pressable>
        ))}
        <Pressable onPress={onAddScene} style={styles.sceneAddPill}>
          <Text style={styles.sceneAddPlus}>＋</Text>
          <Text style={styles.sceneAddText}>Baru</Text>
        </Pressable>
      </ScrollView>
      {config.scenes.length > 0 ? (
        <Text style={styles.sceneHint}>Ketuk skenario untuk menjalankan • tahan untuk mengedit</Text>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Perangkat</Text>
        <Text style={styles.deviceCount}>{config.devices.length} terpasang</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.roomRow}
      >
        {roomList.map((item) => {
          const active = activeRoom === item;
          return (
            <Pressable
              key={item}
              onPress={() => setRoom(item)}
              style={[styles.roomTab, active && styles.roomTabActive]}
            >
              <Text style={[styles.roomTabText, active && styles.roomTabTextActive]}>
                {item === 'Semua' ? 'Semua Perangkat' : item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {config.devices.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyHint
            emoji="🏡"
            title="Rumahmu masih sepi"
            body="Tekan tombol + di pojok kanan atas untuk memindai perangkat pintar di Wi-Fi lokal. Tanpa login, tanpa cloud."
            action={
              <Pressable onPress={onOpenDiscovery} style={styles.primaryCta}>
                <Text style={styles.primaryCtaText}>＋ Tambah Perangkat</Text>
              </Pressable>
            }
          />
        </View>
      ) : filteredDevices.length === 0 ? (
        <EmptyHint
          emoji="🛋️"
          title="Belum ada perangkat di ruangan ini"
          body="Pindah ke tab Semua Perangkat atau tambahkan perangkat baru lalu pilih ruangan ini."
        />
      ) : (
        <View style={styles.grid}>
          {filteredDevices.map((meta) => (
            <DeviceCard
              key={meta.topic}
              meta={meta}
              live={liveDevices[meta.topic]}
              connected={connected}
              width={cardWidth}
              onPress={() => onOpenDevice(meta.topic)}
              onToggle={() => toggleDevice(meta)}
            />
          ))}
        </View>
      )}
      <View style={{ height: 12 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  greeting: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  houseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  houseName: {
    color: colors.text,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.5,
    maxWidth: '90%',
  },
  editHint: {
    color: colors.faint,
    fontSize: 13,
  },
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  weatherIcon: {
    fontSize: 14,
  },
  weatherText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  addButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.floating,
  },
  addButtonText: {
    color: '#04121f',
    fontSize: 28,
    fontWeight: '800',
    marginTop: -3,
  },
  energyCard: {
    backgroundColor: '#0e2035',
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.28)',
    padding: 18,
    marginBottom: 14,
    ...shadows.card,
  },
  energyTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  energyLabel: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  energyValue: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1,
    marginTop: 4,
  },
  energyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 18,
    backgroundColor: colors.accentDark,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  energyIcon: {
    fontSize: 23,
  },
  energyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  metaValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  metaLabel: {
    color: colors.muted,
    fontSize: 11,
  },
  metaDivider: {
    width: 1,
    height: 14,
    backgroundColor: colors.border,
  },
  connPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  connPillOn: {
    backgroundColor: colors.successBg,
  },
  connPillWarn: {
    backgroundColor: colors.warnBg,
  },
  connPillOff: {
    backgroundColor: colors.dangerBg,
  },
  connDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  statusOn: {
    backgroundColor: colors.success,
  },
  statusWarn: {
    backgroundColor: colors.warn,
  },
  statusOff: {
    backgroundColor: colors.danger,
  },
  connText: {
    fontSize: 10,
    fontWeight: '800',
  },
  connTextOn: {
    color: colors.successText,
  },
  connTextWarn: {
    color: colors.warnText,
  },
  connTextOff: {
    color: colors.dangerText,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.warnBg,
    borderColor: colors.warn,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: 12,
    marginBottom: 14,
  },
  offlineTitle: {
    color: colors.warnText,
    fontSize: 13,
    fontWeight: '800',
  },
  offlineText: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  offlineButton: {
    backgroundColor: colors.warn,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  offlineButtonText: {
    color: '#251a02',
    fontSize: 11,
    fontWeight: '900',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 10,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  sectionAction: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  deviceCount: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  sceneRow: {
    gap: 10,
    paddingRight: 8,
    paddingBottom: 3,
  },
  scenePill: {
    minWidth: 124,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scenePillFeatured: {
    borderColor: 'rgba(167, 139, 250, 0.5)',
    backgroundColor: '#171e3b',
  },
  sceneEmoji: {
    fontSize: 18,
  },
  sceneName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
    maxWidth: 94,
  },
  sceneCount: {
    color: colors.faint,
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 2,
  },
  sceneAddPill: {
    minWidth: 84,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  sceneAddPlus: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '800',
  },
  sceneAddText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  sceneHint: {
    color: colors.faint,
    fontSize: 10,
    marginTop: 6,
  },
  roomRow: {
    gap: 8,
    paddingBottom: 12,
    paddingRight: 8,
  },
  roomTab: {
    backgroundColor: colors.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  roomTabActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  roomTabText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  roomTabTextActive: {
    color: '#04121f',
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  emptyWrap: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
  },
  primaryCta: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primaryCtaText: {
    color: '#04121f',
    fontSize: 14,
    fontWeight: '900',
  },
});
