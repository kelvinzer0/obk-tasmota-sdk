import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import {
  CircleHelp,
  Cloud,
  Database,
  Eye,
  EyeOff,
  House,
  QrCode,
  RadioTower,
  ShieldAlert,
  Trash2,
} from 'lucide-react-native';
import { colors, radii, spacing } from '../theme';
import type { AppConfig, BrokerConfig } from '../types';
import { buildBackupJson, parseImportedConfig } from '../storage';
import type { ConnectResult, ConnectionStatus } from '../useTasmotaDevices';
import { Button, Card, Chip, Input, Pill } from '../components/ui';
import { Pager } from '../components/Pager';

const QR_WARNING = 'QR berisi username dan password MQTT. Bagikan hanya ke orang tepercaya.';

export function SettingsScreen({
  config,
  status,
  error,
  info,
  onSaveBroker,
  onDisconnect,
  onUpdateHouseName,
  onShowQr,
  onRestoreConfig,
  onResetAll,
}: {
  config: AppConfig;
  status: ConnectionStatus;
  error: string | null;
  info: string | null;
  onSaveBroker: (broker: BrokerConfig) => Promise<ConnectResult>;
  onDisconnect: () => void;
  onUpdateHouseName: (name: string) => void;
  onShowQr: () => void;
  onRestoreConfig: (config: AppConfig) => Promise<void>;
  onResetAll: () => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const [houseName, setHouseName] = useState(config.houseName);
  const [mode, setMode] = useState<'local' | 'cloud'>(config.broker.mode);
  const [url, setUrl] = useState(config.broker.url);
  const [username, setUsername] = useState(config.broker.username);
  const [password, setPassword] = useState(config.broker.password);
  const [showPassword, setShowPassword] = useState(false);
  const [showBrokerHelp, setShowBrokerHelp] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [brokerMessage, setBrokerMessage] = useState<string | null>(null);
  const [brokerMessageOk, setBrokerMessageOk] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [importText, setImportText] = useState('');
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState(false);
  const [busyRestore, setBusyRestore] = useState(false);

  useEffect(() => {
    setHouseName(config.houseName);
  }, [config.houseName]);

  useEffect(() => {
    setMode(config.broker.mode);
    setUrl(config.broker.url);
    setUsername(config.broker.username);
    setPassword(config.broker.password);
  }, [config.broker]);

  useEffect(() => {
    if (error) {
      setBrokerMessage(error);
      setBrokerMessageOk(false);
    }
  }, [error]);

  const connected = status === 'connected';
  const statusLabel = connected ? 'Tersambung' : status === 'connecting' ? 'Menyambung' : 'Terputus';
  const statusTone = connected ? 'success' : status === 'connecting' ? 'warn' : 'danger';

  const connectBroker = async () => {
    if (!url.trim()) {
      setBrokerMessage('Alamat broker MQTT belum diisi.');
      setBrokerMessageOk(false);
      return;
    }
    setConnecting(true);
    setBrokerMessage(null);
    const next: BrokerConfig = {
      mode,
      url: url.trim(),
      username: username.trim(),
      password,
    };
    const result = await onSaveBroker(next);
    setConnecting(false);
    if (result.ok) {
      setBrokerMessage('Tersambung ke broker MQTT.');
      setBrokerMessageOk(true);
    } else {
      setBrokerMessage(
        result.authRequired
          ? 'Broker memerlukan autentikasi. Masukkan username dan password yang benar.'
          : result.error ?? 'Gagal tersambung ke broker MQTT.',
      );
      setBrokerMessageOk(false);
    }
  };

  const saveHouseName = () => {
    const next = houseName.trim();
    if (!next) return;
    onUpdateHouseName(next);
  };

  const copyBackup = async () => {
    await Clipboard.setStringAsync(buildBackupJson(config));
    setBackupError(false);
    setBackupMessage('JSON backup disalin ke clipboard.');
  };

  const pasteBackup = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (!text.trim()) {
        setBackupError(true);
        setBackupMessage('Clipboard kosong atau tidak berisi teks.');
        return;
      }
      setImportText(text);
      setBackupError(false);
      setBackupMessage('Teks dari clipboard dimasukkan. Tekan Pulihkan Pengaturan untuk menerapkan.');
    } catch {
      setBackupError(true);
      setBackupMessage('Gagal membaca clipboard.');
    }
  };

  const restoreBackup = () => {
    let parsed: AppConfig;
    try {
      parsed = parseImportedConfig(importText, config);
    } catch (err) {
      setBackupError(true);
      setBackupMessage(err instanceof Error ? err.message : 'Backup tidak valid');
      return;
    }
    Alert.alert(
      'Pulihkan pengaturan?',
      `Backup berisi ${parsed.devices.length} perangkat dan ${parsed.scenes.length} skenario. Pengaturan saat ini akan diganti.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Pulihkan',
          onPress: () => {
            setBusyRestore(true);
            void onRestoreConfig(parsed)
              .then(() => {
                setBackupError(false);
                setBackupMessage('Backup berhasil dipulihkan.');
                setImportText('');
              })
              .catch((err) => {
                setBackupError(true);
                setBackupMessage(err instanceof Error ? err.message : 'Gagal memulihkan backup');
              })
              .finally(() => setBusyRestore(false));
          },
        },
      ],
    );
  };

  const resetAll = () => {
    Alert.alert(
      'Hapus semua data aplikasi?',
      'Perangkat terpasang, skenario, jadwal, otomasi, dan kredensial broker di perangkat ini akan dihapus.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus Semua',
          style: 'destructive',
          onPress: () => {
            void onResetAll();
          },
        },
      ],
    );
  };

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Saya</Text>
      </View>

      <Pager
        tabs={['Rumah', 'Broker', 'Bagikan', 'Backup']}
        contentStyle={{ paddingBottom: Math.max(spacing.xxxl, insets.bottom + spacing.xl) }}
      >
        <View>
          <Card style={styles.card}>
            <View style={styles.profileBlock}>
              <View style={styles.iconWrap}>
                <House size={21} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.profileLabel}>Nama rumah</Text>
                <Text style={styles.profileHint}>Tampil di Beranda dan QR berbagi</Text>
                <View style={styles.inlineForm}>
                  <Input
                    value={houseName}
                    onChangeText={setHouseName}
                    placeholder="Rumah Saya"
                    maxLength={32}
                    style={styles.flex}
                  />
                  <Button
                    label="Simpan"
                    tone="primary"
                    disabled={!houseName.trim() || houseName.trim() === config.houseName}
                    onPress={saveHouseName}
                  />
                </View>
              </View>
            </View>
          </Card>
        </View>

        <View>
          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.iconWrap}>
                <RadioTower size={20} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>Broker MQTT</Text>
                <Text style={styles.cardSub}>Lokal (LAN) atau cloud MQTT milik Anda sendiri</Text>
              </View>
              <Pill label={statusLabel} tone={statusTone} />
            </View>

            <View style={styles.chipRow}>
              <Chip
                label="Lokal / LAN"
                icon={<House size={14} color={colors.muted} strokeWidth={2} />}
                active={mode === 'local'}
                onPress={() => setMode('local')}
              />
              <Chip
                label="Cloud MQTT"
                icon={<Cloud size={14} color={colors.muted} strokeWidth={2} />}
                active={mode === 'cloud'}
                onPress={() => setMode('cloud')}
              />
            </View>

            <View style={styles.fieldLabelRow}>
              <Text style={[styles.label, styles.labelInline]}>Alamat broker MQTT</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Contoh alamat broker MQTT"
                accessibilityState={{ expanded: showBrokerHelp }}
                onPress={() => setShowBrokerHelp((value) => !value)}
                style={({ pressed }) => [styles.helpButton, pressed && { opacity: 0.7 }]}
              >
                <CircleHelp
                  size={19}
                  color={showBrokerHelp ? colors.text : colors.muted}
                  strokeWidth={2}
                />
              </Pressable>
            </View>
            <Input
              value={url}
              onChangeText={setUrl}
              placeholder="Alamat broker MQTT"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              editable={status !== 'connecting'}
            />
            <Text style={styles.fieldHint}>
              Perlu broker MQTT terpisah, misalnya Mosquitto.
            </Text>
            {showBrokerHelp ? (
              <View style={styles.helpBox}>
                <Text style={styles.helpTitle}>Contoh alamat broker</Text>
                <Text style={styles.helpText}>MQTT TCP: mqtt://host:1883</Text>
                <Text style={styles.helpText}>TLS: mqtts://host:8883</Text>
                <Text style={styles.helpText}>WebSocket: ws://host:9001</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Username MQTT (opsional)</Text>
            <Input
              value={username}
              onChangeText={setUsername}
              placeholder="Username broker"
              autoCapitalize="none"
              autoCorrect={false}
              editable={status !== 'connecting'}
            />
            <Text style={styles.label}>Password MQTT (opsional)</Text>
            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Password broker"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={!showPassword}
              editable={status !== 'connecting'}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showPassword }}
              onPress={() => setShowPassword((v) => !v)}
              style={({ pressed }) => [styles.showPass, pressed && { opacity: 0.7 }]}
            >
              {showPassword ? (
                <EyeOff size={15} color={colors.silver} strokeWidth={2} />
              ) : (
                <Eye size={15} color={colors.silver} strokeWidth={2} />
              )}
              <Text style={styles.showPassText}>
                {showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              </Text>
            </Pressable>

            {brokerMessage ? (
              <View style={[styles.messageBox, brokerMessageOk ? styles.messageOk : styles.messageErr]}>
                <Text style={[styles.messageText, brokerMessageOk ? styles.messageTextOk : styles.messageTextErr]}>
                  {brokerMessage}
                </Text>
              </View>
            ) : null}
            {info && connected ? <Text style={styles.infoText}>{info}</Text> : null}

            <View style={styles.buttonRow}>
              <Button
                label={connecting ? 'Menyambungkan...' : connected ? 'Sambung Ulang' : 'Sambungkan'}
                tone="primary"
                loading={connecting}
                disabled={connecting}
                onPress={() => void connectBroker()}
                style={styles.flex}
              />
              {connected || status === 'connecting' ? (
                <Button
                  label="Putuskan"
                  tone="danger"
                  disabled={connecting}
                  onPress={() => {
                    onDisconnect();
                    setBrokerMessage('Koneksi broker diputuskan.');
                    setBrokerMessageOk(false);
                  }}
                  style={styles.flex}
                />
              ) : null}
            </View>
          </Card>
        </View>

        <View>
          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.iconWrap}>
                <QrCode size={20} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>Bagikan via QR Code</Text>
                <Text style={styles.cardSub}>JSON lokal: perangkat + kredensial broker</Text>
              </View>
            </View>
            <Text style={styles.bodyText}>
              Tampilkan QR berisi konfigurasi rumah lokal (perangkat, skenario, dan kredensial broker).
              Pindai QR di ponsel lain, lalu tempel JSON hasil pindaian di Backup &amp; Pulihkan untuk
              berbagi akses tanpa login cloud.
            </Text>
            <View style={styles.qrNotice}>
              <ShieldAlert size={17} color={colors.warnText} strokeWidth={2} />
              <Text style={styles.qrNoticeText}>{QR_WARNING}</Text>
            </View>
            <Button
              label="Tampilkan QR Berbagi"
              tone="primary"
              icon={<QrCode size={17} color={colors.onSilver} strokeWidth={2.4} />}
              onPress={onShowQr}
              style={{ marginTop: spacing.md }}
            />
          </Card>
        </View>

        <View>
          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.iconWrap}>
                <Database size={20} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>Backup & Pulihkan</Text>
                <Text style={styles.cardSub}>Simpan pengaturan sebagai JSON lokal</Text>
              </View>
            </View>

            <View style={styles.buttonRow}>
              <Button
                label={showExport ? 'Tutup JSON' : 'Lihat JSON Backup'}
                tone="secondary"
                compact
                onPress={() => setShowExport((v) => !v)}
              />
              <Button label="Salin Backup" tone="secondary" compact onPress={() => void copyBackup()} />
            </View>

            {showExport ? (
              <Input
                value={buildBackupJson(config)}
                editable={false}
                multiline
                style={styles.jsonBox}
              />
            ) : null}

            <Text style={styles.label}>Tempel JSON backup untuk memulihkan</Text>
            <Input
              value={importText}
              onChangeText={setImportText}
              placeholder='{"version":1,"houseName":...}'
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.jsonInput}
            />
            <View style={styles.buttonRow}>
              <Button label="Tempel Clipboard" tone="secondary" compact onPress={() => void pasteBackup()} />
              <Button
                label={busyRestore ? 'Memulihkan...' : 'Pulihkan Pengaturan'}
                tone="primary"
                compact
                loading={busyRestore}
                disabled={busyRestore || !importText.trim()}
                onPress={restoreBackup}
              />
            </View>
            {backupMessage ? (
              <View style={[styles.messageBox, backupError ? styles.messageErr : styles.messageOk]}>
                <Text style={[styles.messageText, backupError ? styles.messageTextErr : styles.messageTextOk]}>
                  {backupMessage}
                </Text>
              </View>
            ) : null}
          </Card>

          <View style={styles.dangerSection}>
            <Text style={styles.dangerTitle}>Zona Berbahaya</Text>
            <Text style={styles.dangerBody}>
              Menghapus data lokal akan melepas semua perangkat dari aplikasi ini. Firmware perangkat
              tidak diubah.
            </Text>
            <Button
              label="Hapus Semua Data"
              tone="danger"
              icon={<Trash2 size={16} color={colors.dangerText} strokeWidth={2.1} />}
              onPress={resetAll}
              style={{ marginTop: spacing.md }}
            />
          </View>

          <Text style={styles.footer}>
            obk-tasmota-mqtt • Smart Home lokal-first{'\n'}
            MQTT TCP langsung di APK (port 1883) • fallback WebSocket (port 9001)
          </Text>
        </View>
      </Pager>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  pageTitle: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  profileBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  profileLabel: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  profileHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  inlineForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  card: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.input,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  cardSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.xxs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xxs,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.xxs,
  },
  labelInline: {
    marginTop: 0,
    marginBottom: 0,
    flex: 1,
  },
  helpButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.sm,
  },
  helpBox: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
    gap: spacing.xxs,
    marginTop: spacing.sm,
  },
  helpTitle: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  helpText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
  },
  showPass: {
    alignSelf: 'flex-start',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  showPassText: {
    color: colors.silver,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  messageBox: {
    borderRadius: radii.input,
    borderWidth: 1,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  messageOk: {
    backgroundColor: colors.successBg,
    borderColor: colors.successBorder,
  },
  messageErr: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  messageTextOk: {
    color: colors.successText,
  },
  messageTextErr: {
    color: colors.dangerText,
  },
  infoText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    marginTop: spacing.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    flexWrap: 'wrap',
  },
  bodyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  qrNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.warnBg,
    borderColor: colors.warnBorder,
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  qrNoticeText: {
    color: colors.warnText,
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
    fontWeight: '400',
  },
  jsonBox: {
    minHeight: 150,
    marginTop: spacing.md,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  jsonInput: {
    minHeight: 110,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  dangerSection: {
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  dangerTitle: {
    color: colors.dangerText,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  dangerBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    marginTop: spacing.xs,
  },
  footer: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
});
