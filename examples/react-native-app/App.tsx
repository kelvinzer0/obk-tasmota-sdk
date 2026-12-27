import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ConnectionCard } from './src/components/ConnectionCard';
import { DeviceCard } from './src/components/DeviceCard';
import { Button, Card, Input } from './src/components/ui';
import { defaultTopics } from './src/defaults';
import { colors } from './src/theme';
import { useTasmotaDevices } from './src/useTasmotaDevices';

export default function App() {
  const mqtt = useTasmotaDevices();
  const [topic, setTopic] = useState(defaultTopics[0] ?? '');
  const [expanded, setExpanded] = useState<string | null>(null);
  const devices = Object.values(mqtt.devices);
  const autoSetupRef = useRef(false);

  // Setelah tersambung: pakai topic dari .env jika diisi, kalau tidak jalankan discovery otomatis.
  useEffect(() => {
    if (mqtt.status !== 'connected') {
      autoSetupRef.current = false;
      return;
    }
    if (autoSetupRef.current) return;
    autoSetupRef.current = true;
    let cancelled = false;
    void (async () => {
      if (defaultTopics.length > 0) {
        for (const defaultTopic of defaultTopics) {
          if (cancelled) return;
          await mqtt.addDevice(defaultTopic);
        }
      } else {
        await mqtt.discover();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mqtt.status, mqtt.addDevice, mqtt.discover]);

  const handleAdd = async () => {
    const value = topic.trim();
    if (!value) return;
    const ok = await mqtt.addDevice(value);
    if (ok) {
      setTopic('');
      setExpanded(value);
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safe,
        Platform.OS === 'android' && { paddingTop: RNStatusBar.currentHeight ?? 24 },
      ]}
    >
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <Text style={styles.kicker}>REACT NATIVE · SDK DEMO</Text>
            <Text style={styles.title}>Tasmota &amp; OpenBeken</Text>
            <Text style={styles.subtitle}>
              Kontrol perangkat lewat MQTT over WebSocket menggunakan obk-tasmota-mqtt.
            </Text>
          </View>

          {mqtt.error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{mqtt.error}</Text>
            </View>
          ) : null}
          {mqtt.info ? (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>{mqtt.info}</Text>
            </View>
          ) : null}

          <ConnectionCard
            status={mqtt.status}
            onConnect={(url, username, password) => void mqtt.connect(url, username, password)}
            onDisconnect={() => void mqtt.disconnect()}
          />

          {mqtt.status === 'connected' ? (
            <>
              <Card>
                <View style={styles.cardHeader}>
                  <Text style={styles.sectionTitle}>Perangkat</Text>
                  {mqtt.discovering ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : null}
                </View>

                <Button
                  label={mqtt.discovering ? 'Mencari perangkat...' : 'Cari perangkat (3 detik)'}
                  tone="secondary"
                  loading={mqtt.discovering}
                  disabled={mqtt.discovering}
                  onPress={() => void mqtt.discover()}
                />

                <View style={styles.addRow}>
                  <Input
                    value={topic}
                    onChangeText={setTopic}
                    placeholder="Topic manual, mis. lampu_ruang"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={() => void handleAdd()}
                    style={styles.flex}
                  />
                  <Button
                    label="Tambah"
                    tone="primary"
                    disabled={!topic.trim()}
                    onPress={() => void handleAdd()}
                    style={styles.addButton}
                  />
                </View>

                <Text style={styles.hint}>
                  {'Discovery mencari pesan tasmota/discovery/.../config dan <topic>/connected milik OpenBeken. Kamu juga bisa menambahkan topic perangkat secara manual.'}
                </Text>
              </Card>

              {devices.length === 0 ? (
                <Card>
                  <Text style={styles.emptyTitle}>Belum ada perangkat</Text>
                  <Text style={styles.hint}>
                    Tekan &quot;Cari perangkat&quot; atau tambahkan topic perangkat secara manual di
                    atas.
                  </Text>
                </Card>
              ) : (
                devices.map((device) => (
                  <DeviceCard
                    key={device.topic}
                    device={device}
                    expanded={expanded === device.topic}
                    onToggle={() =>
                      setExpanded((current) => (current === device.topic ? null : device.topic))
                    }
                    onPower={(channel, on) => void mqtt.setPower(device.topic, channel, on)}
                    onDimmer={(value) => void mqtt.setDimmer(device.topic, value)}
                    onChannel={(channel, value) =>
                      void mqtt.setChannel(device.topic, channel, value)
                    }
                    onCommand={(name, payload) => mqtt.runCommand(device.topic, name, payload)}
                  />
                ))
              )}
            </>
          ) : null}

          <Text style={styles.footer}>
            Pakai webhook/broker dengan listener WebSocket (mosquitto: listener 9001, protocol
            websockets). Untuk HTTPS gunakan wss://.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  hero: {
    marginBottom: 18,
    marginTop: 6,
  },
  kicker: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  addButton: {
    paddingHorizontal: 16,
  },
  hint: {
    color: colors.faint,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 10,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 13,
    lineHeight: 18,
  },
  infoBox: {
    backgroundColor: colors.accentDark,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  infoText: {
    color: colors.accent,
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    color: colors.faint,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 4,
  },
});
