import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { colors, radii } from '../theme';
import type { AppConfig, BrokerConfig } from '../types';
import { buildBackupJson, parseImportedConfig } from '../storage';
import type { ConnectResult, ConnectionStatus } from '../useTasmotaDevices';
import { Button, Card, Chip, Input, Pill } from '../components/ui';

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
  const [houseName, setHouseName] = useState(config.houseName);
  const [mode, setMode] = useState<'local' | 'cloud'>(config.broker.mode);
  const [url, setUrl] = useState(config.broker.url);
  const [username, setUsername] = useState(config.broker.username);
  const [password, setPassword] = useState(config.broker.password);
  const [showPassword, setShowPassword] = useState(false);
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
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Saya</Text>
        <Text style={styles.pageSubtitle}>Pengaturan rumah, broker MQTT, dan berbagi akses</Text>
      </View>

      <Card>
        <View style={styles.cardHead}>
          <View style={styles.houseIcon}>
            <Text style={styles.houseEmoji}>🏡</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>Nama Rumah</Text>
            <Text style={styles.cardSub}>Tampil di Beranda dan QR berbagi</Text>
          </View>
        </View>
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
            tone="secondary"
            compact
            disabled={!houseName.trim() || houseName.trim() === config.houseName}
            onPress={saveHouseName}
          />
        </View>
      </Card>

      <Card>
        <View style={styles.cardHead}>
          <View style={styles.brokerIcon}>
            <Text style={styles.cardEmoji}>📡</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>Broker MQTT</Text>
            <Text style={styles.cardSub}>Lokal (LAN) atau cloud MQTT milikmu sendiri</Text>
          </View>
          <Pill label={statusLabel} tone={statusTone} />
        </View>

        <View style={styles.chipRow}>
          <Chip label="🏠 Lokal / LAN" active={mode === 'local'} onPress={() => setMode('local')} />
          <Chip label="☁️ Cloud MQTT" active={mode === 'cloud'} onPress={() => setMode('cloud')} />
        </View>

        <Text style={styles.label}>Alamat broker MQTT</Text>
        <Input
          value={url}
          onChangeText={setUrl}
          placeholder={mode === 'cloud' ? 'mqtts://broker.example.com:8883' : 'mqtt://192.168.1.10:1883'}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          editable={status !== 'connecting'}
        />
        <Text style={styles.fieldHint}>
          MQTT TCP langsung: mqtt://host:1883 • TLS: mqtts://host:8883 • WebSocket: ws://host:9001.
          SDK ini butuh broker MQTT eksternal (Mosquitto/EMQX/Aedes), bukan broker bawaan.
        </Text>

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
        <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.showPass}>
          <Text style={styles.showPassText}>{showPassword ? 'Sembunyikan password' : 'Tampilkan password'}</Text>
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

      <Card style={styles.qrCard}>
        <View style={styles.cardHead}>
          <View style={styles.qrIcon}>
            <Text style={styles.cardEmoji}>▦</Text>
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
        <Button
          label="Tampilkan QR Berbagi"
          tone="primary"
          onPress={onShowQr}
          style={{ marginTop: 12 }}
        />
      </Card>

      <Card>
        <View style={styles.cardHead}>
          <View style={styles.backupIcon}>
            <Text style={styles.cardEmoji}>💾</Text>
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

      <Card style={styles.dangerCard}>
        <Text style={styles.cardTitle}>Zona Berbahaya</Text>
        <Text style={styles.bodyText}>
          Menghapus data lokal akan melepas semua perangkat dari aplikasi ini. Firmware perangkat
          tidak diubah.
        </Text>
        <Button
          label="Hapus Semua Data"
          tone="danger"
          onPress={resetAll}
          style={{ marginTop: 12 }}
        />
      </Card>

      <Text style={styles.footer}>
        obk-tasmota-mqtt • Smart Home lokal-first{'\n'}
        MQTT TCP langsung di APK (port 1883) • fallback WebSocket (port 9001)
      </Text>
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
    paddingBottom: 20,
  },
  header: {
    marginBottom: 14,
  },
  pageTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  houseIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.accentDark,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brokerIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.purpleBg,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.warnBg,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  houseEmoji: {
    fontSize: 21,
  },
  cardEmoji: {
    fontSize: 20,
    color: colors.text,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  cardSub: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
  inlineForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 2,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 6,
  },
  fieldHint: {
    color: colors.faint,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 6,
  },
  showPass: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  showPassText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  messageBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginTop: 10,
  },
  messageOk: {
    backgroundColor: colors.successBg,
    borderColor: 'rgba(34, 197, 94, 0.5)',
  },
  messageErr: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
  },
  messageText: {
    fontSize: 12,
    lineHeight: 17,
  },
  messageTextOk: {
    color: colors.successText,
  },
  messageTextErr: {
    color: colors.dangerText,
  },
  infoText: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  qrCard: {
    borderColor: 'rgba(167, 139, 250, 0.35)',
  },
  bodyText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  jsonBox: {
    minHeight: 150,
    marginTop: 10,
    fontSize: 11,
    textAlignVertical: 'top',
  },
  jsonInput: {
    minHeight: 110,
    fontSize: 11,
    textAlignVertical: 'top',
  },
  dangerCard: {
    borderColor: 'rgba(248, 113, 113, 0.35)',
  },
  footer: {
    color: colors.faint,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
});
