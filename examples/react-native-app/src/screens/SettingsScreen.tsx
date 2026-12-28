import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import {
  ChevronDown,
  ChevronRight,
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
  Zap,
} from 'lucide-react-native';
import { colors, radii, spacing } from '../theme';
import { dateKey, type AppConfig, type AppPreferences, type BrokerConfig } from '../types';
import { buildBackupJson, parseImportedConfig } from '../storage';
import type { ConnectResult, ConnectionStatus } from '../useTasmotaDevices';
import { parseBrokerUrl, type BrokerProtocol } from '../mqttTcp';
import { formatRupiah } from '../format';
import { Button, Card, Chip, Input, Pill, SettingRow, ToggleSwitch } from '../components/ui';
import { Pager } from '../components/Pager';
import { EditSheet, SheetInput } from '../components/EditSheet';
import { QrScannerModal } from '../components/QrScannerModal';

const QR_WARNING = 'QR berisi username dan password MQTT. Bagikan hanya ke orang tepercaya.';

const PROTOCOLS: { key: BrokerProtocol; label: string; port: number }[] = [
  { key: 'mqtt', label: 'mqtt://', port: 1883 },
  { key: 'mqtts', label: 'mqtts://', port: 8883 },
  { key: 'ws', label: 'ws://', port: 80 },
  { key: 'wss', label: 'wss://', port: 443 },
];

const protocolDefaultPort = (protocol: BrokerProtocol) =>
  PROTOCOLS.find((item) => item.key === protocol)?.port ?? 1883;

const parseBrokerParts = (url: string): { protocol: BrokerProtocol; host: string; port: string } => {
  if (!url.trim()) return { protocol: 'mqtt', host: '', port: '1883' };
  try {
    const parsed = parseBrokerUrl(url);
    return { protocol: parsed.protocol, host: parsed.host, port: String(parsed.port) };
  } catch {
    return { protocol: 'mqtt', host: url.trim(), port: '1883' };
  }
};

const buildBrokerUrl = (protocol: BrokerProtocol, host: string, port: string) => {
  const trimmed = host.trim();
  const formattedHost =
    trimmed.includes(':') && !trimmed.startsWith('[') ? `[${trimmed}]` : trimmed;
  return `${protocol}://${formattedHost}:${port}`;
};

type SheetKind = 'house' | 'connection' | 'server' | 'account' | 'tariff' | 'va' | null;

export function SettingsScreen({
  config,
  status,
  error,
  info,
  onSaveBroker,
  onDisconnect,
  onUpdateHouseName,
  onUpdatePreferences,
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
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onShowQr: () => void;
  onRestoreConfig: (config: AppConfig) => Promise<void>;
  onResetAll: () => Promise<void>;
}) {
  const initial = parseBrokerParts(config.broker.url);
  const [mode, setMode] = useState<'local' | 'cloud'>(config.broker.mode);
  const [protocol, setProtocol] = useState<BrokerProtocol>(initial.protocol);
  const [host, setHost] = useState(initial.host);
  const [port, setPort] = useState(initial.port);
  const [username, setUsername] = useState(config.broker.username);
  const [password, setPassword] = useState(config.broker.password);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [showBrokerAdvanced, setShowBrokerAdvanced] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [brokerMessage, setBrokerMessage] = useState<string | null>(null);
  const [brokerMessageOk, setBrokerMessageOk] = useState(false);

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [houseDraft, setHouseDraft] = useState(config.houseName);
  const [houseError, setHouseError] = useState<string | null>(null);
  const [modeDraft, setModeDraft] = useState<'local' | 'cloud'>(config.broker.mode);
  const [hostDraft, setHostDraft] = useState(initial.host);
  const [portDraft, setPortDraft] = useState(initial.port);
  const [hostError, setHostError] = useState<string | null>(null);
  const [portError, setPortError] = useState<string | null>(null);
  const [userDraft, setUserDraft] = useState(config.broker.username);
  const [passDraft, setPassDraft] = useState(config.broker.password);
  const [showPassDraft, setShowPassDraft] = useState(false);
  const [tariffDraft, setTariffDraft] = useState(
    config.preferences.tariffPerKwh ? String(config.preferences.tariffPerKwh) : '',
  );
  const [tariffError, setTariffError] = useState<string | null>(null);
  const [vaDraft, setVaDraft] = useState(
    config.preferences.powerLimitVa ? String(config.preferences.powerLimitVa) : '',
  );
  const [vaError, setVaError] = useState<string | null>(null);

  const [includePassword, setIncludePassword] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [pickBusy, setPickBusy] = useState(false);
  const [busyRestore, setBusyRestore] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<AppConfig | null>(null);
  const [pendingSource, setPendingSource] = useState<string>('');
  const [showAdvancedBackup, setShowAdvancedBackup] = useState(false);
  const [showExportJson, setShowExportJson] = useState(false);
  const [importText, setImportText] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    const parsed = parseBrokerParts(config.broker.url);
    setMode(config.broker.mode);
    setProtocol(parsed.protocol);
    setHost(parsed.host);
    setPort(parsed.port);
    setUsername(config.broker.username);
    setPassword(config.broker.password);
  }, [
    config.broker.mode,
    config.broker.url,
    config.broker.username,
    config.broker.password,
  ]);

  useEffect(() => {
    if (error) {
      setBrokerMessage(error);
      setBrokerMessageOk(false);
    }
  }, [error]);

  const connected = status === 'connected';
  const statusLabel = connected ? 'Tersambung' : status === 'connecting' ? 'Menyambung' : 'Terputus';
  const statusTone = connected ? 'success' : status === 'connecting' ? 'warn' : 'danger';
  const tariff = config.preferences.tariffPerKwh;
  const powerLimit = config.preferences.powerLimitVa;

  const openSheet = (kind: Exclude<SheetKind, null>) => {
    setSheet(kind);
    if (kind === 'house') {
      setHouseDraft(config.houseName);
      setHouseError(null);
    } else if (kind === 'connection') {
      setModeDraft(mode);
    } else if (kind === 'server') {
      setHostDraft(host);
      setPortDraft(port);
      setHostError(null);
      setPortError(null);
    } else if (kind === 'account') {
      setUserDraft(username);
      setPassDraft(password);
      setShowPassDraft(false);
    } else if (kind === 'tariff') {
      setTariffDraft(tariff ? String(tariff) : '');
      setTariffError(null);
    } else if (kind === 'va') {
      setVaDraft(powerLimit ? String(powerLimit) : '');
      setVaError(null);
    }
  };

  const closeSheet = () => {
    setSheet(null);
    setHostError(null);
    setPortError(null);
    setHouseError(null);
    setTariffError(null);
    setVaError(null);
  };

  const saveHouseName = () => {
    const next = houseDraft.trim();
    if (!next) {
      setHouseError('Nama rumah tidak boleh kosong.');
      return;
    }
    onUpdateHouseName(next);
    closeSheet();
  };

  const saveServer = () => {
    const nextHost = hostDraft.trim();
    const nextPort = portDraft.trim();
    const portNumber = Number(nextPort);
    let valid = true;
    if (!nextHost) {
      setHostError('Host broker wajib diisi.');
      valid = false;
    } else if (/\s|\/|:\/\//.test(nextHost)) {
      setHostError('Isi host saja tanpa mqtt:// atau garis miring.');
      valid = false;
    } else {
      setHostError(null);
    }
    if (!/^\d+$/.test(nextPort) || !Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
      setPortError('Port harus angka 1–65535.');
      valid = false;
    } else {
      setPortError(null);
    }
    if (!valid) return;
    setHost(nextHost);
    setPort(String(portNumber));
    closeSheet();
  };

  const saveAccount = () => {
    setUsername(userDraft.trim());
    setPassword(passDraft);
    setAccountError(null);
    closeSheet();
  };

  const saveTariff = () => {
    const raw = tariffDraft.trim().replace(',', '.');
    if (!raw) {
      onUpdatePreferences({ tariffPerKwh: undefined });
      closeSheet();
      return;
    }
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) {
      setTariffError('Tarif harus angka lebih dari 0.');
      return;
    }
    onUpdatePreferences({ tariffPerKwh: value });
    closeSheet();
  };

  const saveVa = () => {
    const raw = vaDraft.trim();
    if (!raw) {
      onUpdatePreferences({ powerLimitVa: undefined });
      closeSheet();
      return;
    }
    const value = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isFinite(value) || value < 1 || value > 1_000_000) {
      setVaError('Batas daya harus angka 1–1.000.000 VA.');
      return;
    }
    onUpdatePreferences({ powerLimitVa: Math.round(value) });
    closeSheet();
  };

  const connectBroker = async () => {
    if (!host.trim()) {
      setBrokerMessage('Host broker belum diisi. Buka baris Server.');
      setBrokerMessageOk(false);
      return;
    }
    const portNumber = Number(port);
    if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
      setBrokerMessage('Port broker harus angka 1–65535. Buka baris Server.');
      setBrokerMessageOk(false);
      return;
    }
    setConnecting(true);
    setBrokerMessage(null);
    setAccountError(null);
    const next: BrokerConfig = {
      mode,
      url: buildBrokerUrl(protocol, host, String(portNumber)),
      username: username.trim(),
      password,
    };
    const result = await onSaveBroker(next);
    setConnecting(false);
    if (result.ok) {
      setBrokerMessage('Tersambung ke broker MQTT.');
      setBrokerMessageOk(true);
    } else {
      if (result.authRequired) {
        setAccountError('Username atau password MQTT salah. Ketuk baris Akun untuk memperbaiki.');
      }
      setBrokerMessage(result.error ?? 'Gagal tersambung ke broker MQTT.');
      setBrokerMessageOk(false);
    }
  };

  const changeProtocol = (next: BrokerProtocol) => {
    const oldDefault = String(protocolDefaultPort(protocol));
    if (port === oldDefault) setPort(String(protocolDefaultPort(next)));
    setProtocol(next);
  };

  const exportBackup = async () => {
    setExportBusy(true);
    setBackupMessage(null);
    try {
      const json = buildBackupJson(config, { includePassword });
      const filename = `rumah-${dateKey(new Date())}.json`;
      const file = new File(Paths.cache, filename);
      if (file.exists) file.delete();
      file.create({ overwrite: true });
      await file.write(json);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Simpan / Bagikan file backup rumah',
          UTI: 'public.json',
        });
        setBackupError(false);
        setBackupMessage(`File ${filename} siap disimpan atau dibagikan.`);
      } else {
        setBackupError(false);
        setBackupMessage(`Berbagi file tidak tersedia di perangkat ini. File ada di ${file.uri}`);
      }
    } catch (err) {
      setBackupError(true);
      setBackupMessage(err instanceof Error ? err.message : 'Gagal membuat file backup');
    } finally {
      setExportBusy(false);
    }
  };

  const processImportedText = (text: string, sourceLabel: string) => {
    let parsed: AppConfig;
    try {
      parsed = parseImportedConfig(text, config);
    } catch (err) {
      setPendingRestore(null);
      setPendingSource('');
      setBackupError(true);
      setBackupMessage(err instanceof Error ? err.message : 'Backup tidak valid');
      return;
    }
    setPendingRestore(parsed);
    setPendingSource(sourceLabel);
    setBackupError(false);
    setBackupMessage(null);
  };

  const pickBackupFile = async () => {
    setPickBusy(true);
    setBackupMessage(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset) throw new Error('File backup tidak ditemukan');
      const file = new File(asset.uri);
      const text = await file.text();
      processImportedText(text, asset.name ? `file ${asset.name}` : 'file');
    } catch (err) {
      setPendingRestore(null);
      setBackupError(true);
      setBackupMessage(err instanceof Error ? err.message : 'Gagal membaca file backup');
    } finally {
      setPickBusy(false);
    }
  };

  const confirmRestore = async () => {
    if (!pendingRestore) return;
    setBusyRestore(true);
    try {
      const parsed = pendingRestore;
      await onRestoreConfig(parsed);
      if (!parsed.broker.password) {
        Alert.alert(
          'Password broker belum diisi',
          'Backup tidak menyertakan password broker dan belum ada password tersimpan. Buka tab Broker → Akun untuk mengisinya.',
          [{ text: 'Mengerti' }],
        );
      }
      setPendingRestore(null);
      setPendingSource('');
      setImportText('');
      setBackupError(false);
      setBackupMessage(
        parsed.broker.password
          ? 'Backup berhasil dipulihkan.'
          : 'Backup berhasil dipulihkan. File tidak berisi password broker; isi di tab Broker jika diperlukan.',
      );
    } catch (err) {
      setBackupError(true);
      setBackupMessage(err instanceof Error ? err.message : 'Gagal memulihkan backup');
    } finally {
      setBusyRestore(false);
    }
  };

  const copyBackup = async () => {
    await Clipboard.setStringAsync(buildBackupJson(config, { includePassword }));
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
      setBackupMessage('Teks dari clipboard dimasukkan. Tekan Pulihkan Pengaturan untuk melihat ringkasan.');
    } catch {
      setBackupError(true);
      setBackupMessage('Gagal membaca clipboard.');
    }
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

  const accountValue = username
    ? `${username}${password ? ' • password tersimpan' : ' • tanpa password'}`
    : password
      ? 'Tanpa username • password tersimpan'
      : 'Belum diisi';
  const brokerUrlPreview = host.trim() ? buildBrokerUrl(protocol, host, port) : 'Belum diisi';

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Saya</Text>
      </View>

      <Pager tabs={['Rumah', 'Broker', 'Bagikan', 'Backup']}>
        <View>
          <Card style={styles.card}>
            <View style={styles.profileBlock}>
              <View style={styles.iconWrap}>
                <House size={21} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.profileLabel}>Identitas rumah</Text>
                <Text style={styles.profileHint}>Nama tampil di Beranda dan QR berbagi</Text>
                <SettingRow
                  label="Nama rumah"
                  value={config.houseName}
                  onPress={() => openSheet('house')}
                  last
                />
              </View>
            </View>
          </Card>

          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.iconWrap}>
                <Zap size={20} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>Energi & Pengaman</Text>
                <Text style={styles.cardSub}>Perkiraan biaya listrik dan peringatan daya</Text>
              </View>
            </View>
            <SettingRow
              label="Tarif listrik"
              value={tariff ? `${formatRupiah(tariff)}/kWh` : 'Belum diatur'}
              onPress={() => openSheet('tariff')}
            />
            <SettingRow
              label="Batas daya rumah"
              value={powerLimit ? `${powerLimit} VA` : 'Belum diatur'}
              onPress={() => openSheet('va')}
              last
            />
            <Text style={styles.energyNote}>
              Perkiraan VA dihitung hanya dari perangkat yang terpantau, bukan pengganti MCB. Peringatan
              muncul saat pemakaian mencapai 80% batas.
            </Text>
            <Text style={styles.energyNote}>
              Peringatan daya dan deteksi selesai hanya berjalan saat aplikasi terbuka dan terhubung.
              Untuk pemantauan selalu aktif, gunakan rule di perangkat atau server kecil di sebelah
              broker.
            </Text>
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

            <SettingRow
              label="Koneksi"
              value={mode === 'cloud' ? 'Cloud MQTT' : 'Lokal / LAN'}
              onPress={() => openSheet('connection')}
            />
            <SettingRow
              label="Server"
              value={`${host || 'Belum diisi'}:${port || '—'}`}
              onPress={() => openSheet('server')}
            />
            <SettingRow
              label="Akun"
              value={accountValue}
              onPress={() => openSheet('account')}
              last
            />
            {accountError ? <Text style={styles.rowError}>{accountError}</Text> : null}
            <Text style={styles.fieldHint}>Perlu broker MQTT terpisah, misalnya Mosquitto.</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showBrokerAdvanced }}
              onPress={() => setShowBrokerAdvanced((value) => !value)}
              style={({ pressed }) => [styles.advancedHeader, pressed && { opacity: 0.7 }]}
            >
              {showBrokerAdvanced ? (
                <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />
              ) : (
                <ChevronRight size={18} color={colors.muted} strokeWidth={2.2} />
              )}
              <Text style={styles.advancedTitle}>Lanjutan</Text>
              <Text style={styles.advancedSummary}>{protocol}://</Text>
            </Pressable>

            {showBrokerAdvanced ? (
              <View style={styles.advancedBox}>
                <Text style={styles.label}>Protokol broker</Text>
                <View style={styles.chipRow}>
                  {PROTOCOLS.map((item) => (
                    <Chip
                      key={item.key}
                      label={item.label}
                      active={protocol === item.key}
                      onPress={() => changeProtocol(item.key)}
                    />
                  ))}
                </View>
                <Text style={styles.fieldHint}>Alamat tersusun otomatis: {brokerUrlPreview}</Text>
                <View style={styles.helpBox}>
                  <View style={styles.helpHead}>
                    <CircleHelp size={17} color={colors.muted} strokeWidth={2} />
                    <Text style={styles.helpTitle}>Contoh alamat broker</Text>
                  </View>
                  <Text style={styles.helpText}>MQTT TCP: mqtt://host:1883</Text>
                  <Text style={styles.helpText}>TLS: mqtts://host:8883</Text>
                  <Text style={styles.helpText}>WebSocket: ws://host:9001</Text>
                  <Text style={styles.helpText}>WebSocket TLS: wss://host:443</Text>
                </View>
              </View>
            ) : null}

            {brokerMessage ? (
              <View style={[styles.messageBox, brokerMessageOk ? styles.messageOk : styles.messageErr]}>
                <Text
                  style={[
                    styles.messageText,
                    brokerMessageOk ? styles.messageTextOk : styles.messageTextErr,
                  ]}
                >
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
              Pindai QR di ponsel lain melalui Saya → Backup → Pulihkan → Pindai QR untuk berbagi akses
              tanpa login cloud.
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
                <Text style={styles.cardTitle}>Cadangkan</Text>
                <Text style={styles.cardSub}>
                  {config.devices.length} perangkat • {config.scenes.length} skenario •{' '}
                  {config.automations.length} otomasi
                </Text>
              </View>
            </View>
            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text style={styles.switchLabel}>Sertakan password broker</Text>
                <Text style={styles.switchHint}>Default mati agar file lebih aman dibagikan.</Text>
              </View>
              <ToggleSwitch value={includePassword} onValueChange={setIncludePassword} />
            </View>
            <Button
              label={exportBusy ? 'Menyiapkan file...' : 'Simpan / Bagikan file'}
              tone="primary"
              loading={exportBusy}
              disabled={exportBusy}
              onPress={() => void exportBackup()}
              style={{ marginTop: spacing.md }}
            />
          </Card>

          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.iconWrap}>
                <Database size={20} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>Pulihkan</Text>
                <Text style={styles.cardSub}>Pilih file backup atau pindai QR berbagi</Text>
              </View>
            </View>
            <View style={styles.buttonRow}>
              <Button
                label={pickBusy ? 'Membaca file...' : 'Pilih file'}
                tone="secondary"
                loading={pickBusy}
                disabled={pickBusy || busyRestore}
                onPress={() => void pickBackupFile()}
                style={styles.flex}
              />
              <Button
                label="Pindai QR"
                tone="secondary"
                disabled={pickBusy || busyRestore}
                onPress={() => setScannerOpen(true)}
                style={styles.flex}
              />
            </View>

            {pendingRestore ? (
              <View style={styles.previewBox}>
                <Text style={styles.previewTitle}>
                  Ringkasan backup{pendingSource ? ` (${pendingSource})` : ''}
                </Text>
                <Text style={styles.previewText}>
                  Rumah: {pendingRestore.houseName}
                </Text>
                <Text style={styles.previewText}>
                  Broker: {pendingRestore.broker.url || '(kosong)'}
                </Text>
                <Text style={styles.previewText}>
                  Password broker: {pendingRestore.broker.password ? 'disertakan' : 'tidak disertakan'}
                </Text>
                <Text style={styles.previewText}>
                  {pendingRestore.devices.length} perangkat • {pendingRestore.scenes.length} skenario •{' '}
                  {pendingRestore.schedules.length} jadwal • {pendingRestore.timers.length} timer •{' '}
                  {pendingRestore.automations.length} otomasi
                </Text>
                <Text style={styles.previewWarn}>
                  Data saat ini akan diganti setelah konfirmasi. File rusak tidak akan mengubah data.
                </Text>
                <View style={styles.buttonRow}>
                  <Button
                    label="Batal"
                    tone="secondary"
                    disabled={busyRestore}
                    onPress={() => {
                      setPendingRestore(null);
                      setPendingSource('');
                    }}
                    style={styles.flex}
                  />
                  <Button
                    label={busyRestore ? 'Memulihkan...' : 'Pulihkan'}
                    tone="primary"
                    loading={busyRestore}
                    disabled={busyRestore}
                    onPress={() => void confirmRestore()}
                    style={styles.flex}
                  />
                </View>
              </View>
            ) : null}

            {backupMessage ? (
              <View style={[styles.messageBox, backupError ? styles.messageErr : styles.messageOk]}>
                <Text
                  style={[
                    styles.messageText,
                    backupError ? styles.messageTextErr : styles.messageTextOk,
                  ]}
                >
                  {backupMessage}
                </Text>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showAdvancedBackup }}
              onPress={() => setShowAdvancedBackup((value) => !value)}
              style={({ pressed }) => [styles.advancedHeader, pressed && { opacity: 0.7 }]}
            >
              {showAdvancedBackup ? (
                <ChevronDown size={18} color={colors.muted} strokeWidth={2.2} />
              ) : (
                <ChevronRight size={18} color={colors.muted} strokeWidth={2.2} />
              )}
              <Text style={styles.advancedTitle}>Lanjutan</Text>
              <Text style={styles.advancedSummary}>JSON teks</Text>
            </Pressable>

            {showAdvancedBackup ? (
              <View style={styles.advancedBox}>
                <View style={styles.buttonRow}>
                  <Button
                    label={showExportJson ? 'Tutup JSON' : 'Lihat JSON'}
                    tone="secondary"
                    compact
                    onPress={() => setShowExportJson((value) => !value)}
                  />
                  <Button
                    label="Salin"
                    tone="secondary"
                    compact
                    onPress={() => void copyBackup()}
                  />
                </View>
                {showExportJson ? (
                  <Input
                    value={buildBackupJson(config, { includePassword })}
                    editable={false}
                    multiline
                    style={styles.jsonBox}
                  />
                ) : null}
                <Text style={styles.label}>Tempel JSON backup</Text>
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
                  <Button
                    label="Tempel"
                    tone="secondary"
                    compact
                    onPress={() => void pasteBackup()}
                  />
                  <Button
                    label="Pulihkan Pengaturan"
                    tone="primary"
                    compact
                    disabled={busyRestore || !importText.trim()}
                    onPress={() => processImportedText(importText, 'JSON teks')}
                  />
                </View>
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

      <EditSheet
        visible={sheet === 'house'}
        title="Nama rumah"
        onClose={closeSheet}
        onSave={saveHouseName}
        saveLabel="Simpan"
      >
        <SheetInput
          value={houseDraft}
          onChangeText={setHouseDraft}
          placeholder="Rumah Saya"
          maxLength={32}
          autoFocus
        />
        {houseError ? <Text style={styles.fieldError}>{houseError}</Text> : null}
      </EditSheet>

      <EditSheet
        visible={sheet === 'connection'}
        title="Koneksi broker"
        subtitle="Pilih lokasi broker MQTT."
        onClose={closeSheet}
        onSave={() => {
          setMode(modeDraft);
          closeSheet();
        }}
      >
        <View style={styles.chipRow}>
          <Chip
            label="Lokal / LAN"
            icon={<House size={14} color={colors.muted} strokeWidth={2} />}
            active={modeDraft === 'local'}
            onPress={() => setModeDraft('local')}
          />
          <Chip
            label="Cloud MQTT"
            icon={<Cloud size={14} color={colors.muted} strokeWidth={2} />}
            active={modeDraft === 'cloud'}
            onPress={() => setModeDraft('cloud')}
          />
        </View>
      </EditSheet>

      <EditSheet
        visible={sheet === 'server'}
        title="Server broker"
        subtitle="Host dan port dipisah; alamat MQTT disusun otomatis."
        onClose={closeSheet}
        onSave={saveServer}
      >
        <Text style={styles.label}>Host</Text>
        <SheetInput
          value={hostDraft}
          onChangeText={setHostDraft}
          placeholder="192.168.1.10"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
        />
        {hostError ? <Text style={styles.fieldError}>{hostError}</Text> : null}
        <Text style={styles.label}>Port</Text>
        <SheetInput
          value={portDraft}
          onChangeText={setPortDraft}
          placeholder="1883"
          keyboardType="number-pad"
          maxLength={5}
        />
        {portError ? <Text style={styles.fieldError}>{portError}</Text> : null}
      </EditSheet>

      <EditSheet
        visible={sheet === 'account'}
        title="Akun broker"
        subtitle="Username dan password MQTT (opsional)."
        onClose={closeSheet}
        onSave={saveAccount}
      >
        <Text style={styles.label}>Username MQTT</Text>
        <SheetInput
          value={userDraft}
          onChangeText={setUserDraft}
          placeholder="Username broker"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
        />
        <Text style={styles.label}>Password MQTT</Text>
        <SheetInput
          value={passDraft}
          onChangeText={setPassDraft}
          placeholder="Password broker"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!showPassDraft}
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassDraft ? 'Sembunyikan password' : 'Tampilkan password'}
              onPress={() => setShowPassDraft((value) => !value)}
              style={styles.eyeButton}
            >
              {showPassDraft ? (
                <EyeOff size={19} color={colors.silver} strokeWidth={2} />
              ) : (
                <Eye size={19} color={colors.silver} strokeWidth={2} />
              )}
            </Pressable>
          }
        />
      </EditSheet>

      <EditSheet
        visible={sheet === 'tariff'}
        title="Tarif listrik"
        subtitle="Dipakai untuk perkiraan biaya perangkat. Kosongkan untuk menonaktifkan."
        onClose={closeSheet}
        onSave={saveTariff}
      >
        <Text style={styles.label}>Tarif per kWh (Rp)</Text>
        <SheetInput
          value={tariffDraft}
          onChangeText={setTariffDraft}
          placeholder="mis. 1444"
          keyboardType="decimal-pad"
          autoFocus
        />
        {tariffError ? <Text style={styles.fieldError}>{tariffError}</Text> : null}
      </EditSheet>

      <EditSheet
        visible={sheet === 'va'}
        title="Batas daya rumah"
        subtitle="Peringatan perkiraan muncul saat pemakaian mencapai 80% batas."
        onClose={closeSheet}
        onSave={saveVa}
      >
        <Text style={styles.label}>Batas daya (VA)</Text>
        <SheetInput
          value={vaDraft}
          onChangeText={setVaDraft}
          placeholder="mis. 2200"
          keyboardType="number-pad"
          maxLength={7}
          autoFocus
        />
        {vaError ? <Text style={styles.fieldError}>{vaError}</Text> : null}
      </EditSheet>

      <QrScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={(data) => {
          setScannerOpen(false);
          processImportedText(data, 'QR');
        }}
      />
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
  },
  label: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  fieldHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: spacing.sm,
  },
  rowError: {
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 16,
    marginTop: spacing.sm,
  },
  fieldError: {
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 16,
    marginTop: -spacing.xs,
  },
  energyNote: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: spacing.sm,
  },
  advancedHeader: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
  },
  advancedTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    flex: 1,
  },
  advancedSummary: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  advancedBox: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  helpBox: {
    backgroundColor: colors.inputBg,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  helpHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xxs,
  },
  helpTitle: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  helpText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  messageBox: {
    borderRadius: radii.input,
    borderWidth: 1,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  messageOk: {
    backgroundColor: colors.successBg,
    borderColor: colors.success,
  },
  messageErr: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  messageTextOk: {
    color: colors.successText,
  },
  messageTextErr: {
    color: colors.dangerText,
  },
  infoText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  bodyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  qrNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.md,
    backgroundColor: colors.warnBg,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.warnBorder,
    padding: spacing.md,
  },
  qrNoticeText: {
    color: colors.warnText,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  switchRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  switchLabel: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  switchHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  previewBox: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.md,
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  previewTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  previewText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  previewWarn: {
    color: colors.warnText,
    fontSize: 12,
    lineHeight: 16,
    marginTop: spacing.xs,
  },
  jsonBox: {
    minHeight: 140,
    maxHeight: 220,
    textAlignVertical: 'top',
    fontSize: 12,
    lineHeight: 16,
    marginTop: spacing.sm,
  },
  jsonInput: {
    minHeight: 110,
    textAlignVertical: 'top',
    fontSize: 12,
    lineHeight: 16,
  },
  eyeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerSection: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  dangerTitle: {
    color: colors.dangerText,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  dangerBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  footer: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
});
