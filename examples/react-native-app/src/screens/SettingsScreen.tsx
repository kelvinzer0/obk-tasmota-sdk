import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import {
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Cloud,
  Coins,
  Database,
  Eye,
  EyeOff,
  House,
  Languages,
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
import { formatCurrency } from '../format';
import {
  CURRENCY_CODES,
  currencyDisplayName,
  normalizeCurrencyCode,
} from '../currency';
import { Button, Card, Chip, Input, Pill, SettingRow, ToggleSwitch } from '../components/ui';
import { BrandLogo } from '../components/Logo';
import { Pager } from '../components/Pager';
import { EditSheet, SheetInput } from '../components/EditSheet';
import { PickerSheet } from '../components/PickerSheet';
import { QrScannerModal } from '../components/QrScannerModal';
import {
  getLocaleTag,
  localeLabel,
  LOCALE_OPTIONS,
  t,
  useLocale,
  type SupportedLocale,
} from '../i18n';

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

type SheetKind =
  | 'house'
  | 'connection'
  | 'server'
  | 'account'
  | 'tariff'
  | 'va'
  | 'language'
  | 'currency'
  | null;

export function SettingsScreen({
  config,
  status,
  error,
  info,
  onSaveBroker,
  onDisconnect,
  onUpdateHouseName,
  onUpdatePreferences,
  onChangeLocale,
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
  onChangeLocale: (locale: SupportedLocale) => void;
  onShowQr: () => void;
  onRestoreConfig: (config: AppConfig) => Promise<void>;
  onResetAll: () => Promise<void>;
}) {
  const locale = useLocale();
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
  const [currencySearch, setCurrencySearch] = useState('');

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
  const statusLabel = connected
    ? t('settings_status_connected')
    : status === 'connecting'
      ? t('common_connecting')
      : t('state_disconnected');
  const statusTone = connected ? 'success' : status === 'connecting' ? 'warn' : 'danger';
  const tariff = config.preferences.tariffPerKwh;
  const powerLimit = config.preferences.powerLimitVa;
  const currency = normalizeCurrencyCode(config.preferences.currency);
  const localeTag = getLocaleTag(locale);
  const currencyNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const code of CURRENCY_CODES) {
      map.set(code, currencyDisplayName(code, localeTag));
    }
    return map;
  }, [localeTag]);
  const filteredCurrencies = useMemo(() => {
    const query = currencySearch.trim().toLowerCase();
    if (!query) return CURRENCY_CODES;
    return CURRENCY_CODES.filter((code) => {
      const name = currencyNames.get(code) ?? code;
      return code.toLowerCase().includes(query) || name.toLowerCase().includes(query);
    });
  }, [currencyNames, currencySearch]);
  const qrWarning = t('qr_warning');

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
    } else if (kind === 'currency') {
      setCurrencySearch('');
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
      setHouseError(t('settings_house_name_required'));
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
      setHostError(t('settings_host_required'));
      valid = false;
    } else if (/\s|\/|:\/\//.test(nextHost)) {
      setHostError(t('settings_host_invalid'));
      valid = false;
    } else {
      setHostError(null);
    }
    if (!/^\d+$/.test(nextPort) || !Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
      setPortError(t('settings_port_invalid'));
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
      setTariffError(t('settings_tariff_invalid'));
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
      setVaError(t('settings_va_invalid'));
      return;
    }
    onUpdatePreferences({ powerLimitVa: Math.round(value) });
    closeSheet();
  };

  const connectBroker = async () => {
    if (!host.trim()) {
      setBrokerMessage(t('settings_broker_host_missing'));
      setBrokerMessageOk(false);
      return;
    }
    const portNumber = Number(port);
    if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) {
      setBrokerMessage(t('settings_broker_port_invalid'));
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
      setBrokerMessage(t('settings_broker_connected'));
      setBrokerMessageOk(true);
    } else {
      if (result.authRequired) {
        setAccountError(t('settings_broker_auth_invalid'));
      }
      setBrokerMessage(result.error ?? t('settings_broker_connect_failed'));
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
          dialogTitle: t('settings_backup_dialog_title'),
          UTI: 'public.json',
        });
        setBackupError(false);
        setBackupMessage(t('settings_backup_file_ready', { filename }));
      } else {
        setBackupError(false);
        setBackupMessage(t('settings_backup_share_unavailable', { uri: file.uri }));
      }
    } catch (err) {
      setBackupError(true);
      setBackupMessage(err instanceof Error ? err.message : t('settings_backup_create_failed'));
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
      setBackupMessage(err instanceof Error ? err.message : t('settings_backup_invalid'));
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
      if (!asset) throw new Error(t('settings_backup_file_missing'));
      const file = new File(asset.uri);
      const text = await file.text();
      processImportedText(text, asset.name ? t('settings_source_file', { name: asset.name }) : t('settings_source_generic_file'));
    } catch (err) {
      setPendingRestore(null);
      setBackupError(true);
      setBackupMessage(err instanceof Error ? err.message : t('settings_backup_read_failed'));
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
          t('settings_backup_password_title'),
          t('settings_backup_password_body'),
          [{ text: t('common_understood') }],
        );
      }
      setPendingRestore(null);
      setPendingSource('');
      setImportText('');
      setBackupError(false);
      setBackupMessage(
        parsed.broker.password ? t('settings_backup_restored') : t('settings_backup_restored_no_password'),
      );
    } catch (err) {
      setBackupError(true);
      setBackupMessage(err instanceof Error ? err.message : t('settings_backup_restore_failed'));
    } finally {
      setBusyRestore(false);
    }
  };

  const copyBackup = async () => {
    await Clipboard.setStringAsync(buildBackupJson(config, { includePassword }));
    setBackupError(false);
    setBackupMessage(t('settings_backup_copied'));
  };

  const pasteBackup = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (!text.trim()) {
        setBackupError(true);
        setBackupMessage(t('settings_clipboard_empty'));
        return;
      }
      setImportText(text);
      setBackupError(false);
      setBackupMessage(t('settings_clipboard_pasted'));
    } catch {
      setBackupError(true);
      setBackupMessage(t('settings_clipboard_read_failed'));
    }
  };

  const resetAll = () => {
    Alert.alert(
      t('settings_reset_title'),
      t('settings_reset_body'),
      [
        { text: t('common_cancel'), style: 'cancel' },
        {
          text: t('common_delete_all'),
          style: 'destructive',
          onPress: () => {
            void onResetAll();
          },
        },
      ],
    );
  };

  const accountValue = username
    ? password
      ? t('settings_account_with_password', { username })
      : t('settings_account_without_password', { username })
    : password
      ? t('settings_account_password_only')
      : t('common_not_filled');
  const brokerUrlPreview = host.trim() ? buildBrokerUrl(protocol, host, port) : t('common_not_filled');

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>{t('settings_page_title')}</Text>
      </View>

      <Pager tabs={[t('settings_tab_home'), t('settings_tab_broker'), t('settings_tab_share'), t('settings_tab_backup')]}>
        <View>
          <Card style={styles.card}>
            <View style={styles.profileBlock}>
              <View style={styles.iconWrap}>
                <BrandLogo size={38} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.profileLabel}>{t('settings_profile_label')}</Text>
                <Text style={styles.profileHint}>{t('settings_profile_hint')}</Text>
                <SettingRow
                  label={t('settings_house_name_label')}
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
                <Languages size={20} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>{t('settings_general_title')}</Text>
                <Text style={styles.cardSub}>{t('settings_general_subtitle')}</Text>
              </View>
            </View>
            <SettingRow
              label={t('settings_language_label')}
              value={localeLabel(locale)}
              onPress={() => openSheet('language')}
            />
            <SettingRow
              label={t('settings_currency_label')}
              value={`${currency} • ${formatCurrency(1234.5, currency)}`}
              onPress={() => openSheet('currency')}
              last
            />
          </Card>

          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.iconWrap}>
                <Zap size={20} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>{t('settings_energy_title')}</Text>
                <Text style={styles.cardSub}>{t('settings_energy_subtitle')}</Text>
              </View>
            </View>
            <SettingRow
              label={t('settings_tariff_label')}
              value={tariff ? `${formatCurrency(tariff, currency)}/kWh` : t('common_not_configured')}
              onPress={() => openSheet('tariff')}
            />
            <SettingRow
              label={t('settings_power_limit_label')}
              value={powerLimit ? `${powerLimit} VA` : t('common_not_configured')}
              onPress={() => openSheet('va')}
              last
            />
            <Text style={styles.energyNote}>{t('settings_energy_note_va')}</Text>
            <Text style={styles.energyNote}>{t('settings_energy_note_rules')}</Text>
          </Card>
        </View>

        <View>
          <Card style={styles.card}>
            <View style={styles.cardHead}>
              <View style={styles.iconWrap}>
                <RadioTower size={20} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>{t('settings_broker_title')}</Text>
                <Text style={styles.cardSub}>{t('settings_broker_subtitle')}</Text>
              </View>
              <Pill label={statusLabel} tone={statusTone} />
            </View>

            <SettingRow
              label={t('settings_connection_label')}
              value={mode === 'cloud' ? t('settings_connection_cloud') : t('settings_connection_local')}
              onPress={() => openSheet('connection')}
            />
            <SettingRow
              label={t('settings_server_label')}
              value={`${host || t('common_not_filled')}:${port || '—'}`}
              onPress={() => openSheet('server')}
            />
            <SettingRow
              label={t('settings_account_label')}
              value={accountValue}
              onPress={() => openSheet('account')}
              last
            />
            {accountError ? <Text style={styles.rowError}>{accountError}</Text> : null}
            <Text style={styles.fieldHint}>{t('settings_broker_extra_hint')}</Text>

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
              <Text style={styles.advancedTitle}>{t('settings_advanced_label')}</Text>
              <Text style={styles.advancedSummary}>{protocol}://</Text>
            </Pressable>

            {showBrokerAdvanced ? (
              <View style={styles.advancedBox}>
                <Text style={styles.label}>{t('settings_broker_protocol_label')}</Text>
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
                <Text style={styles.fieldHint}>{t('settings_broker_url_preview', { url: brokerUrlPreview })}</Text>
                <View style={styles.helpBox}>
                  <View style={styles.helpHead}>
                    <CircleHelp size={17} color={colors.muted} strokeWidth={2} />
                    <Text style={styles.helpTitle}>{t('settings_broker_example_title')}</Text>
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
                label={connecting ? t('common_connecting_ellipsis') : connected ? t('settings_reconnect') : t('common_connect')}
                tone="primary"
                loading={connecting}
                disabled={connecting}
                onPress={() => void connectBroker()}
                style={styles.flex}
              />
              {connected || status === 'connecting' ? (
                <Button
                  label={t('settings_disconnect')}
                  tone="danger"
                  disabled={connecting}
                  onPress={() => {
                    onDisconnect();
                    setBrokerMessage(t('settings_broker_disconnected_toast'));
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
                <Text style={styles.cardTitle}>{t('settings_share_title')}</Text>
                <Text style={styles.cardSub}>{t('settings_share_subtitle')}</Text>
              </View>
            </View>
            <Text style={styles.bodyText}>{t('settings_share_body')}</Text>
            <View style={styles.qrNotice}>
              <ShieldAlert size={17} color={colors.warnText} strokeWidth={2} />
              <Text style={styles.qrNoticeText}>{qrWarning}</Text>
            </View>
            <Button
              label={t('settings_share_button')}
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
                <Text style={styles.cardTitle}>{t('settings_backup_title')}</Text>
                <Text style={styles.cardSub}>
                  {t('settings_backup_cards_summary', {
                    devices: config.devices.length,
                    scenes: config.scenes.length,
                    automations: config.automations.length,
                  })}
                </Text>
              </View>
            </View>
            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text style={styles.switchLabel}>{t('settings_include_password')}</Text>
                <Text style={styles.switchHint}>{t('settings_include_password_hint')}</Text>
              </View>
              <ToggleSwitch value={includePassword} onValueChange={setIncludePassword} />
            </View>
            <Button
              label={exportBusy ? t('settings_export_preparing') : t('settings_export_button')}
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
                <Text style={styles.cardTitle}>{t('settings_restore_title')}</Text>
                <Text style={styles.cardSub}>{t('settings_restore_subtitle')}</Text>
              </View>
            </View>
            <View style={styles.buttonRow}>
              <Button
                label={pickBusy ? t('settings_pick_file_reading') : t('settings_pick_file')}
                tone="secondary"
                loading={pickBusy}
                disabled={pickBusy || busyRestore}
                onPress={() => void pickBackupFile()}
                style={styles.flex}
              />
              <Button
                label={t('settings_scan_qr')}
                tone="secondary"
                disabled={pickBusy || busyRestore}
                onPress={() => setScannerOpen(true)}
                style={styles.flex}
              />
            </View>

            {pendingRestore ? (
              <View style={styles.previewBox}>
                <Text style={styles.previewTitle}>
                  {t('settings_restore_summary_title', {
                    source: pendingSource ? ` (${pendingSource})` : '',
                  })}
                </Text>
                <Text style={styles.previewText}>
                  {t('settings_preview_house', { name: pendingRestore.houseName })}
                </Text>
                <Text style={styles.previewText}>
                  {t('settings_preview_broker', {
                    url: pendingRestore.broker.url || t('settings_preview_broker_empty'),
                  })}
                </Text>
                <Text style={styles.previewText}>
                  {t('settings_preview_password', {
                    status: pendingRestore.broker.password
                      ? t('settings_preview_included')
                      : t('settings_preview_not_included'),
                  })}
                </Text>
                <Text style={styles.previewText}>
                  {t('settings_preview_counts', {
                    devices: pendingRestore.devices.length,
                    scenes: pendingRestore.scenes.length,
                    schedules: pendingRestore.schedules.length,
                    timers: pendingRestore.timers.length,
                    automations: pendingRestore.automations.length,
                  })}
                </Text>
                <Text style={styles.previewWarn}>{t('settings_preview_warning')}</Text>
                <View style={styles.buttonRow}>
                  <Button
                    label={t('common_cancel')}
                    tone="secondary"
                    disabled={busyRestore}
                    onPress={() => {
                      setPendingRestore(null);
                      setPendingSource('');
                    }}
                    style={styles.flex}
                  />
                  <Button
                    label={busyRestore ? t('settings_restoring') : t('settings_restore_button')}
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
              <Text style={styles.advancedTitle}>{t('settings_advanced_label')}</Text>
              <Text style={styles.advancedSummary}>{t('settings_source_json_text')}</Text>
            </Pressable>

            {showAdvancedBackup ? (
              <View style={styles.advancedBox}>
                <View style={styles.buttonRow}>
                  <Button
                    label={showExportJson ? t('settings_toggle_json_close') : t('settings_toggle_json_show')}
                    tone="secondary"
                    compact
                    onPress={() => setShowExportJson((value) => !value)}
                  />
                  <Button
                    label={t('common_copy')}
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
                <Text style={styles.label}>{t('settings_import_label')}</Text>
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
                    label={t('common_paste')}
                    tone="secondary"
                    compact
                    onPress={() => void pasteBackup()}
                  />
                  <Button
                    label={t('settings_restore_settings_button')}
                    tone="primary"
                    compact
                    disabled={busyRestore || !importText.trim()}
                    onPress={() => processImportedText(importText, t('settings_source_json_text'))}
                  />
                </View>
              </View>
            ) : null}
          </Card>

          <View style={styles.dangerSection}>
            <Text style={styles.dangerTitle}>{t('settings_danger_title')}</Text>
            <Text style={styles.dangerBody}>{t('settings_danger_body')}</Text>
            <Button
              label={t('settings_reset_button')}
              tone="danger"
              icon={<Trash2 size={16} color={colors.dangerText} strokeWidth={2.1} />}
              onPress={resetAll}
              style={{ marginTop: spacing.md }}
            />
          </View>

          <Text style={styles.footer}>
            {t('settings_footer_line1')}{'\n'}
            {t('settings_footer_line2')}
          </Text>
        </View>
      </Pager>

      <EditSheet
        visible={sheet === 'house'}
        title={t('settings_house_name_label')}
        onClose={closeSheet}
        onSave={saveHouseName}
        saveLabel={t('common_save')}
      >
        <SheetInput
          value={houseDraft}
          onChangeText={setHouseDraft}
          placeholder={t('settings_house_placeholder')}
          maxLength={32}
          autoFocus
        />
        {houseError ? <Text style={styles.fieldError}>{houseError}</Text> : null}
      </EditSheet>

      <EditSheet
        visible={sheet === 'connection'}
        title={t('settings_connection_sheet_title')}
        subtitle={t('settings_connection_sheet_subtitle')}
        onClose={closeSheet}
        onSave={() => {
          setMode(modeDraft);
          closeSheet();
        }}
      >
        <View style={styles.chipRow}>
          <Chip
            label={t('settings_connection_local')}
            icon={<House size={14} color={colors.muted} strokeWidth={2} />}
            active={modeDraft === 'local'}
            onPress={() => setModeDraft('local')}
          />
          <Chip
            label={t('settings_connection_cloud')}
            icon={<Cloud size={14} color={colors.muted} strokeWidth={2} />}
            active={modeDraft === 'cloud'}
            onPress={() => setModeDraft('cloud')}
          />
        </View>
      </EditSheet>

      <EditSheet
        visible={sheet === 'server'}
        title={t('settings_server_sheet_title')}
        subtitle={t('settings_server_sheet_subtitle')}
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
        title={t('settings_account_sheet_title')}
        subtitle={t('settings_account_sheet_subtitle')}
        onClose={closeSheet}
        onSave={saveAccount}
      >
        <Text style={styles.label}>{t('auth_username_label')}</Text>
        <SheetInput
          value={userDraft}
          onChangeText={setUserDraft}
          placeholder={t('settings_broker_username_placeholder')}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
        />
        <Text style={styles.label}>{t('auth_password_label')}</Text>
        <SheetInput
          value={passDraft}
          onChangeText={setPassDraft}
          placeholder={t('settings_broker_password_placeholder')}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!showPassDraft}
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassDraft ? t('settings_hide_password') : t('settings_show_password')}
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
        title={t('settings_tariff_label')}
        subtitle={t('settings_tariff_sheet_subtitle')}
        onClose={closeSheet}
        onSave={saveTariff}
      >
        <Text style={styles.label}>{`${t('settings_tariff_per_kwh_label')} (${currency})`}</Text>
        <SheetInput
          value={tariffDraft}
          onChangeText={setTariffDraft}
          placeholder={t('placeholder_example', { value: 1444 })}
          keyboardType="decimal-pad"
          autoFocus
        />
        {tariffError ? <Text style={styles.fieldError}>{tariffError}</Text> : null}
      </EditSheet>

      <EditSheet
        visible={sheet === 'va'}
        title={t('settings_power_limit_label')}
        subtitle={t('settings_va_sheet_subtitle')}
        onClose={closeSheet}
        onSave={saveVa}
      >
        <Text style={styles.label}>{t('settings_va_label')}</Text>
        <SheetInput
          value={vaDraft}
          onChangeText={setVaDraft}
          placeholder={t('placeholder_example', { value: 2200 })}
          keyboardType="number-pad"
          maxLength={7}
          autoFocus
        />
        {vaError ? <Text style={styles.fieldError}>{vaError}</Text> : null}
      </EditSheet>

      <PickerSheet
        visible={sheet === 'language'}
        title={t('settings_language_label')}
        subtitle={t('settings_language_sheet_subtitle')}
        onClose={closeSheet}
      >
        {LOCALE_OPTIONS.map((option) => {
          const active = option.code === locale;
          return (
            <Pressable
              key={option.code}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                closeSheet();
                onChangeLocale(option.code);
              }}
              style={({ pressed }) => [
                styles.optionRow,
                active && styles.optionRowActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>
                {option.label}
              </Text>
              <Text style={styles.optionCode}>{option.code}</Text>
              {active ? <Check size={18} color={colors.text} strokeWidth={2.4} /> : null}
            </Pressable>
          );
        })}
      </PickerSheet>

      <PickerSheet
        visible={sheet === 'currency'}
        title={t('settings_currency_label')}
        subtitle={t('settings_currency_sheet_subtitle')}
        onClose={closeSheet}
        searchValue={currencySearch}
        onSearchChange={setCurrencySearch}
        searchPlaceholder={t('settings_currency_search_placeholder')}
      >
        {filteredCurrencies.map((code) => {
          const active = code === currency;
          const name = currencyNames.get(code) ?? code;
          return (
            <Pressable
              key={code}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                closeSheet();
                onUpdatePreferences({ currency: code });
              }}
              style={({ pressed }) => [
                styles.optionRow,
                active && styles.optionRowActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <View style={styles.flex}>
                <View style={styles.optionHead}>
                  <Coins size={15} color={colors.muted} strokeWidth={2} />
                  <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>{code}</Text>
                </View>
                <Text style={styles.optionSub} numberOfLines={1}>
                  {name} • {formatCurrency(1234.5, code)}
                </Text>
              </View>
              {active ? <Check size={18} color={colors.text} strokeWidth={2.4} /> : null}
            </Pressable>
          );
        })}
        {filteredCurrencies.length === 0 ? <Text style={styles.optionSub}>—</Text> : null}
      </PickerSheet>

      <QrScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={(data) => {
          setScannerOpen(false);
          processImportedText(data, t('settings_source_qr'));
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
  optionRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  optionRowActive: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceHigher,
  },
  optionTitle: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    flexShrink: 1,
  },
  optionTitleActive: {
    color: colors.text,
  },
  optionCode: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginLeft: 'auto',
  },
  optionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  optionSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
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
