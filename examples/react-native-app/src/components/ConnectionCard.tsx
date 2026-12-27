import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ConnectionStatus } from '../useTasmotaDevices';
import { defaultBrokerUrl, defaultPassword, defaultUsername } from '../defaults';
import { colors } from '../theme';
import { Button, Card, Input, Pill } from './ui';

interface Props {
  status: ConnectionStatus;
  onConnect: (url: string, username: string, password: string) => void;
  onDisconnect: () => void;
}

export function ConnectionCard({ status, onConnect, onDisconnect }: Props) {
  const [url, setUrl] = useState(defaultBrokerUrl);
  const [username, setUsername] = useState(defaultUsername);
  const [password, setPassword] = useState(defaultPassword);

  const editable = status === 'disconnected';
  const statusTone = status === 'connected' ? 'success' : status === 'connecting' ? 'warn' : 'neutral';
  const statusLabel =
    status === 'connected' ? 'Tersambung' : status === 'connecting' ? 'Menyambung' : 'Terputus';

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Koneksi Broker</Text>
          <Text style={styles.subtitle}>MQTT over WebSocket (ws:// atau wss://)</Text>
        </View>
        <Pill label={statusLabel} tone={statusTone} />
      </View>

      <Text style={styles.label}>URL broker</Text>
      <Input
        value={url}
        onChangeText={setUrl}
        placeholder="ws://192.168.1.10:9001"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        editable={editable}
      />

      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={styles.label}>Username (opsional)</Text>
          <Input
            value={username}
            onChangeText={setUsername}
            placeholder="user"
            autoCapitalize="none"
            autoCorrect={false}
            editable={editable}
          />
        </View>
        <View style={styles.col}>
          <Text style={styles.label}>Password (opsional)</Text>
          <Input
            value={password}
            onChangeText={setPassword}
            placeholder="••••••"
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            editable={editable}
          />
        </View>
      </View>

      {status === 'connected' ? (
        <Button label="Putuskan" tone="danger" onPress={onDisconnect} style={styles.button} />
      ) : (
        <Button
          label={status === 'connecting' ? 'Menyambung...' : 'Sambungkan'}
          tone="primary"
          loading={status === 'connecting'}
          disabled={status === 'connecting'}
          onPress={() => onConnect(url, username, password)}
          style={styles.button}
        />
      )}

      <Text style={styles.hint}>
        React Native tidak bisa membuka koneksi TCP MQTT langsung. Aktifkan listener WebSocket di
        broker, misalnya Mosquitto: listener 9001 / protocol websockets.
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  button: {
    marginTop: 16,
  },
  hint: {
    color: colors.faint,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 12,
  },
});
