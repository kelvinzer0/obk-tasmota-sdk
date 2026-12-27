import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { DiscoveredDevice } from 'obk-tasmota-mqtt';
import { colors, radii } from '../theme';
import {
  ICON_OPTIONS,
  ROOMS,
  inferDeviceIcon,
  type BrokerConfig,
  type DeviceIconKey,
} from '../types';
import { findLocalBroker, hasNativeTcp } from '../mqttTcp';
import type { ConnectResult, ConnectionStatus } from '../useTasmotaDevices';
import { Button, Chip, Input, Pill } from './ui';
import { FullScreenModal } from './common';
import { Radar } from './Radar';

type Phase = 'connecting' | 'discovering' | 'results' | 'pair';

export function DiscoveryModal({
  visible,
  onClose,
  status,
  needsAuth,
  error,
  broker,
  pairedTopics,
  onBrokerChange,
  onConnect,
  onDiscover,
  onPair,
  onOpenAuth,
}: {
  visible: boolean;
  onClose: () => void;
  status: ConnectionStatus;
  needsAuth: boolean;
  error: string | null;
  broker: BrokerConfig;
  pairedTopics: string[];
  onBrokerChange: (broker: BrokerConfig) => void;
  onConnect: (url: string, username: string, password: string) => Promise<ConnectResult>;
  onDiscover: (durationMs?: number) => Promise<DiscoveredDevice[]>;
  onPair: (data: {
    topic: string;
    name: string;
    room: string;
    icon: DeviceIconKey;
    fullTopic?: string;
    firmware?: 'tasmota' | 'openbeken';
  }) => Promise<void>;
  onOpenAuth: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('connecting');
  const [radarLabel, setRadarLabel] = useState('Menyiapkan pemindaian...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [found, setFound] = useState<DiscoveredDevice[]>([]);
  const [selected, setSelected] = useState<DiscoveredDevice | null>(null);
  const [name, setName] = useState('');
  const [room, setRoom] = useState<string>(ROOMS[0]);
  const [icon, setIcon] = useState<DeviceIconKey>('plug');
  const [manualTopic, setManualTopic] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [brokerForm, setBrokerForm] = useState<BrokerConfig>(broker);
  const [showBrokerForm, setShowBrokerForm] = useState(false);
  const [pairing, setPairing] = useState(false);
  const sessionRef = useRef(0);
  const phaseRef = useRef<Phase>('connecting');
  const busyRef = useRef(false);

  const setPhaseSafe = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const runDiscovery = useCallback(
    async (session: number) => {
      setPhaseSafe('discovering');
      setRadarLabel('Memindai perangkat di Wi-Fi lokal...');
      setErrorMsg(null);
      setShowBrokerForm(false);
      try {
        // Beri waktu radar berputar sebelum hasil muncul.
        await new Promise((resolve) => setTimeout(resolve, 450));
        const devices = await onDiscover(3600);
        if (session !== sessionRef.current) return;
        setFound(devices);
        setRadarLabel('Pemindaian selesai');
        setPhaseSafe('results');
      } catch (err) {
        if (session !== sessionRef.current) return;
        setErrorMsg(err instanceof Error ? err.message : String(err));
        setPhaseSafe('results');
      }
    },
    [onDiscover, setPhaseSafe],
  );

  const startConnection = useCallback(
    async (session: number, configOverride?: BrokerConfig) => {
      busyRef.current = true;
      const cfg = configOverride ?? brokerForm;
      setErrorMsg(null);
      setShowBrokerForm(false);
      setPhaseSafe('connecting');
      setRadarLabel('Mencari broker MQTT di jaringan lokal...');
      try {
        let target = { ...cfg, url: cfg.url.trim() };
        if (!target.url) {
          const discoveredUrl = await findLocalBroker();
          if (session !== sessionRef.current) return;
          if (!discoveredUrl) {
            setErrorMsg(
              'Broker MQTT lokal belum ditemukan otomatis. Masukkan alamat broker atau gunakan QR berbagi dari perangkat lain.',
            );
            setShowBrokerForm(true);
            return;
          }
          target = { ...target, url: discoveredUrl };
          setBrokerForm(target);
          onBrokerChange(target);
        }
        setRadarLabel('Menyambungkan ke broker MQTT...');
        const result = await onConnect(target.url, target.username, target.password);
        if (session !== sessionRef.current) return;
        if (result.ok) {
          await runDiscovery(session);
          return;
        }
        if (result.authRequired) {
          setRadarLabel('Broker memerlukan username & password');
          setShowBrokerForm(false);
          onOpenAuth();
          return;
        }
        setErrorMsg(result.error ?? 'Gagal tersambung ke broker MQTT');
        setShowBrokerForm(true);
      } finally {
        busyRef.current = false;
      }
    },
    [brokerForm, onBrokerChange, onConnect, onOpenAuth, runDiscovery, setPhaseSafe],
  );

  useEffect(() => {
    if (!visible) {
      sessionRef.current += 1;
      return;
    }
    const session = ++sessionRef.current;
    const initialBroker: BrokerConfig = {
      mode: broker.mode,
      url: broker.url,
      username: broker.username,
      password: broker.password,
    };
    setBrokerForm(initialBroker);
    setFound([]);
    setSelected(null);
    setErrorMsg(null);
    setShowBrokerForm(false);
    setShowManual(false);
    setManualTopic('');
    if (status === 'connected') {
      void runDiscovery(session);
    } else {
      void startConnection(session, initialBroker);
    }
    return () => {
      sessionRef.current += 1;
    };
    // Hanya jalankan saat modal dibuka/ditutup; perubahan status ditangani effect terpisah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Saat modal menunggu koneksi lalu status berubah menjadi connected (mis. setelah auth).
  useEffect(() => {
    if (!visible) return;
    if (status === 'connected' && phaseRef.current === 'connecting' && !busyRef.current) {
      void runDiscovery(sessionRef.current);
    }
  }, [status, visible, runDiscovery]);

  useEffect(() => {
    if (!visible) return;
    if (needsAuth && phaseRef.current === 'connecting') {
      setRadarLabel('Broker memerlukan username & password');
    }
    if (error && phaseRef.current === 'connecting' && showBrokerForm) {
      setErrorMsg(error);
    }
  }, [needsAuth, error, visible, showBrokerForm]);

  const submitBrokerForm = () => {
    const next: BrokerConfig = {
      ...brokerForm,
      url: brokerForm.url.trim(),
      username: brokerForm.username.trim(),
    };
    if (!next.url) {
      setErrorMsg('Alamat broker MQTT belum diisi');
      return;
    }
    setBrokerForm(next);
    onBrokerChange(next);
    void startConnection(++sessionRef.current, next);
  };

  const scanAgain = () => {
    const session = ++sessionRef.current;
    if (status === 'connected') {
      void runDiscovery(session);
    } else {
      void startConnection(session, brokerForm);
    }
  };

  const pickDevice = (device: DiscoveredDevice) => {
    setSelected(device);
    const defaultName = device.name?.trim() || `Perangkat ${device.topic}`;
    setName(defaultName);
    setRoom((current) => (ROOMS as readonly string[]).includes(current) ? current : ROOMS[0]);
    setIcon(inferDeviceIcon(defaultName, device.topic));
    setPhaseSafe('pair');
  };

  const addManualDevice = () => {
    const topic = manualTopic.trim();
    if (!topic) return;
    const device: DiscoveredDevice = { topic, source: 'openbeken' };
    setFound((prev) => (prev.some((item) => item.topic === topic) ? prev : [...prev, device]));
    setManualTopic('');
    setShowManual(false);
  };

  const finishPairing = async () => {
    if (!selected || pairing) return;
    if (!name.trim()) {
      setErrorMsg('Beri nama perangkat terlebih dahulu');
      return;
    }
    setPairing(true);
    setErrorMsg(null);
    try {
      await onPair({
        topic: selected.topic,
        name: name.trim(),
        room,
        icon,
        fullTopic: selected.fullTopic,
        firmware: selected.source,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setPairing(false);
    }
  };

  const unpaired = found.filter((item) => !pairedTopics.includes(item.topic));
  const waitingAuth = needsAuth || (phase === 'connecting' && status === 'disconnected' && error && /auth|username|password/i.test(error));

  return (
    <FullScreenModal
      visible={visible}
      title="Tambah Perangkat"
      subtitle="Hubungkan perangkat pintar tanpa login cloud"
      onClose={onClose}
    >
      <View style={styles.stepRow}>
        <View style={[styles.stepDot, styles.stepDotActive]} />
        <Text style={styles.stepLabel}>1. Pilih perangkat</Text>
        <View style={styles.stepLine} />
        <View style={[styles.stepDot, phase === 'pair' && styles.stepDotActive]} />
        <Text style={styles.stepLabel}>2. Nama & ruangan</Text>
      </View>

      {phase === 'connecting' || phase === 'discovering' ? (
        <View style={styles.center}>
          <Radar active label={radarLabel} size={232} />
          <Text style={styles.scanHint}>
            {phase === 'discovering'
              ? 'Mencari perangkat Tasmota dan OpenBeken yang mengirim pesan discovery di broker MQTT.'
              : 'Pastikan HP terhubung ke Wi-Fi yang sama dengan broker MQTT lokal.'}
          </Text>
          {waitingAuth ? (
            <View style={styles.authBox}>
              <Text style={styles.authTitle}>🔐 Broker membutuhkan autentikasi</Text>
              <Text style={styles.authText}>
                Masukkan username dan password MQTT untuk melanjutkan pemindaian perangkat.
              </Text>
              <Button label="Masukkan Kredensial" tone="primary" onPress={onOpenAuth} />
            </View>
          ) : null}
          {phase === 'connecting' && status === 'connecting' ? (
            <View style={styles.inlineLoading}>
              <ActivityIndicator color={colors.accent} size="small" />
              <Text style={styles.inlineLoadingText}>Menyambungkan...</Text>
            </View>
          ) : null}
          {phase === 'connecting' && showBrokerForm ? (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Ubah alamat broker</Text>
              {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
              <BrokerFields
                value={brokerForm}
                onChange={setBrokerForm}
                onSubmit={submitBrokerForm}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      {phase === 'results' ? (
        <View>
          <View style={styles.resultsHeader}>
            <View style={styles.flex}>
              <Text style={styles.sectionTitle}>Perangkat Terdeteksi</Text>
              <Text style={styles.sectionSubtitle}>
                Ketuk perangkat baru untuk memberi nama dan memilih ruangan.
              </Text>
            </View>
            <Pressable onPress={scanAgain} style={styles.retryChip}>
              <Text style={styles.retryChipText}>↻ Pindai</Text>
            </Pressable>
          </View>

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          {showBrokerForm ? (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Koneksi broker gagal</Text>
              <BrokerFields value={brokerForm} onChange={setBrokerForm} onSubmit={submitBrokerForm} />
            </View>
          ) : null}

          {unpaired.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🔍</Text>
              <Text style={styles.emptyTitle}>Belum ada perangkat baru</Text>
              <Text style={styles.emptyText}>
                Pastikan mode discovery perangkat aktif dan perangkat berada di broker MQTT yang sama.
                Kamu juga bisa menambahkannya lewat topic client secara manual.
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {unpaired.map((device) => {
                const isTasmota = device.source === 'tasmota';
                return (
                  <Pressable
                    key={device.topic}
                    onPress={() => pickDevice(device)}
                    style={({ pressed }) => [styles.deviceRow, pressed && { opacity: 0.75 }]}
                  >
                    <View style={styles.deviceIcon}>
                      <Text style={styles.deviceEmoji}>{isTasmota ? '⚡' : '🔌'}</Text>
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.deviceName}>{device.name || device.topic}</Text>
                      <Text style={styles.deviceTopic}>Topic: {device.topic}</Text>
                      <View style={styles.pillRow}>
                        <Pill
                          label={isTasmota ? 'Tasmota' : 'OpenBeken'}
                          tone={isTasmota ? 'accent' : 'warn'}
                        />
                        {device.mac ? <Pill label={`MAC ${device.mac.slice(-6)}`} /> : null}
                      </View>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Pressable onPress={() => setShowManual((v) => !v)} style={styles.manualToggle}>
            <Text style={styles.manualToggleText}>
              {showManual ? 'Tutup tambah manual' : 'Tambah berdasarkan topic manual'}
            </Text>
          </Pressable>
          {showManual ? (
            <View style={styles.manualRow}>
              <Input
                value={manualTopic}
                onChangeText={setManualTopic}
                placeholder="mis. saklar1"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.flex}
              />
              <Button
                label="Tambah"
                tone="secondary"
                compact
                disabled={!manualTopic.trim()}
                onPress={addManualDevice}
              />
            </View>
          ) : null}

          {status !== 'connected' && !showBrokerForm ? (
            <Button
              label="Tampilkan Pengaturan Broker"
              tone="ghost"
              onPress={() => setShowBrokerForm(true)}
              style={{ marginTop: 12 }}
            />
          ) : null}
        </View>
      ) : null}

      {phase === 'pair' && selected ? (
        <View>
          <View style={styles.selectedCard}>
            <View style={styles.deviceIcon}>
              <Text style={styles.deviceEmoji}>
                {selected.source === 'tasmota' ? '⚡' : '🔌'}
              </Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.deviceName}>{selected.name || selected.topic}</Text>
              <Text style={styles.deviceTopic}>Topic client: {selected.topic}</Text>
            </View>
          </View>

          <Text style={styles.fieldLabel}>Nama perangkat</Text>
          <Input
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (selected) setIcon(inferDeviceIcon(text, selected.topic));
            }}
            placeholder="mis. Lampu Kamar"
            autoCapitalize="words"
            maxLength={40}
          />

          <Text style={styles.fieldLabel}>Pilih ruangan</Text>
          <View style={styles.wrapRow}>
            {ROOMS.map((item) => (
              <Chip key={item} label={item} active={room === item} onPress={() => setRoom(item)} />
            ))}
          </View>

          <Text style={styles.fieldLabel}>Ikon perangkat</Text>
          <View style={styles.wrapRow}>
            {ICON_OPTIONS.map((item) => (
              <Pressable
                key={item.key}
                onPress={() => setIcon(item.key)}
                style={[styles.iconChoice, icon === item.key && styles.iconChoiceActive]}
              >
                <Text style={styles.iconChoiceEmoji}>{item.emoji}</Text>
                <Text style={[styles.iconChoiceText, icon === item.key && { color: colors.accent }]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <View style={styles.pairActions}>
            <Button
              label="Kembali"
              tone="secondary"
              onPress={() => {
                setErrorMsg(null);
                setPhaseSafe('results');
              }}
              style={styles.flex}
            />
            <Button
              label={pairing ? 'Menyimpan...' : 'Selesai'}
              tone="primary"
              loading={pairing}
              disabled={pairing || !name.trim()}
              onPress={() => void finishPairing()}
              style={styles.flex}
            />
          </View>
        </View>
      ) : null}
    </FullScreenModal>
  );
}

function BrokerFields({
  value,
  onChange,
  onSubmit,
}: {
  value: BrokerConfig;
  onChange: (broker: BrokerConfig) => void;
  onSubmit: () => void;
}) {
  return (
    <View>
      <View style={styles.wrapRow}>
        <Chip
          label="🏠 Lokal / LAN"
          active={value.mode === 'local'}
          onPress={() => onChange({ ...value, mode: 'local' })}
        />
        <Chip
          label="☁️ Cloud MQTT"
          active={value.mode === 'cloud'}
          onPress={() => onChange({ ...value, mode: 'cloud' })}
        />
      </View>
      <Text style={styles.fieldLabel}>Alamat broker MQTT</Text>
      <Input
        value={value.url}
        onChangeText={(url) => onChange({ ...value, url })}
        placeholder={value.mode === 'cloud' ? 'mqtts://broker.example.com:8883' : 'mqtt://192.168.1.10:1883'}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Text style={styles.fieldLabel}>Username (opsional)</Text>
      <Input
        value={value.username}
        onChangeText={(username) => onChange({ ...value, username })}
        placeholder="username MQTT"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={styles.fieldLabel}>Password (opsional)</Text>
      <Input
        value={value.password}
        onChangeText={(password) => onChange({ ...value, password })}
        placeholder="password MQTT"
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
      />
      <Button label="Coba Sambungkan" tone="primary" onPress={onSubmit} style={{ marginTop: 14 }} />
      <Text style={styles.tinyHint}>
        {hasNativeTcp()
          ? 'MQTT TCP langsung (port 1883) aktif di APK ini; ws:// dan wss:// juga didukung.'
          : 'Mode Expo Go hanya mendukung WebSocket ws:// atau wss://. Build APK untuk MQTT TCP langsung.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  stepDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
    backgroundColor: colors.borderStrong,
  },
  stepDotActive: {
    backgroundColor: colors.accent,
  },
  stepLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  stepLine: {
    width: 18,
    height: 1,
    backgroundColor: colors.border,
  },
  center: {
    alignItems: 'center',
    paddingBottom: 12,
  },
  scanHint: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 6,
  },
  inlineLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  inlineLoadingText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  authBox: {
    marginTop: 16,
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    borderColor: colors.warn,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: 16,
    gap: 8,
  },
  authTitle: {
    color: colors.warnText,
    fontSize: 14,
    fontWeight: '800',
  },
  authText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 4,
  },
  formCard: {
    marginTop: 16,
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: 16,
  },
  formTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 14,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  sectionSubtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  retryChip: {
    backgroundColor: colors.accentDark,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  retryChipText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  list: {
    gap: 10,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  deviceIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.accentDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  deviceEmoji: {
    fontSize: 22,
  },
  deviceName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  deviceTopic: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  chevron: {
    color: colors.accent,
    fontSize: 26,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 6,
  },
  manualToggle: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  manualToggleText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  manualRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  selectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 14,
    marginBottom: 16,
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 7,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconChoice: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 74,
  },
  iconChoiceActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentDark,
  },
  iconChoiceEmoji: {
    fontSize: 20,
  },
  iconChoiceText: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
  },
  pairActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  tinyHint: {
    color: colors.faint,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
  },
});
