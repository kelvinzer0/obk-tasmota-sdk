import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { Button, Input } from './ui';
import { CenterModal } from './common';

export function AuthModal({
  visible,
  initialUsername,
  loading,
  error,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  initialUsername: string;
  loading: boolean;
  error: string | null;
  onSubmit: (username: string, password: string) => void;
  onClose: () => void;
}) {
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (visible) setUsername(initialUsername);
  }, [visible, initialUsername]);

  return (
    <CenterModal
      visible={visible}
      title="Autentikasi Broker"
      subtitle="Broker MQTT ini meminta username dan password."
      onClose={onClose}
      footer={
        <Button
          label={loading ? 'Menyambungkan...' : 'Sambungkan'}
          tone="primary"
          loading={loading}
          disabled={loading || !username.trim()}
          onPress={() => onSubmit(username.trim(), password)}
        />
      }
    >
      <View style={styles.lockWrap}>
        <Text style={styles.lock}>🔐</Text>
        <Text style={styles.hint}>
          Kredensial hanya disimpan di perangkat ini dan tidak dikirim ke cloud mana pun.
        </Text>
      </View>
      <Text style={styles.label}>Username MQTT</Text>
      <Input
        value={username}
        onChangeText={setUsername}
        placeholder="mis. kelvin"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!loading}
      />
      <Text style={styles.label}>Password MQTT</Text>
      <Input
        value={password}
        onChangeText={setPassword}
        placeholder="Password broker"
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
        editable={!loading}
        onSubmitEditing={() => {
          if (username.trim()) onSubmit(username.trim(), password);
        }}
      />
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </CenterModal>
  );
}

const styles = StyleSheet.create({
  lockWrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
  lock: {
    fontSize: 38,
    marginBottom: 8,
  },
  hint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  errorBox: {
    marginTop: 12,
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 17,
  },
});
