import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DeviceView } from '../useTasmotaDevices';
import { colors } from '../theme';
import { Button, Card, Input, Pill, type Tone } from './ui';

interface Props {
  device: DeviceView;
  expanded: boolean;
  onToggle: () => void;
  onPower: (channel: number, on: boolean) => void;
  onDimmer: (percent: number) => void;
  onChannel: (channel: number, value: number) => void;
  onCommand: (name: string, payload: string) => Promise<boolean>;
}

const DIMMER_PRESETS = [0, 25, 50, 75, 100];

export function DeviceCard({
  device,
  expanded,
  onToggle,
  onPower,
  onDimmer,
  onChannel,
  onCommand,
}: Props) {
  const [dimmer, setDimmer] = useState(50);
  const [commandName, setCommandName] = useState('');
  const [payload, setPayload] = useState('');
  const [sending, setSending] = useState(false);

  const firmwareLabel =
    device.firmware === 'tasmota'
      ? 'Tasmota'
      : device.firmware === 'openbeken'
        ? 'OpenBeken'
        : 'Mendeteksi...';
  const firmwareTone: Tone =
    device.firmware === 'tasmota' ? 'accent' : device.firmware === 'openbeken' ? 'warn' : 'neutral';
  const onlineTone: Tone =
    device.online === true ? 'success' : device.online === false ? 'danger' : 'neutral';
  const onlineLabel =
    device.online === true ? 'online' : device.online === false ? 'offline' : 'status ?';

  const powerChannels = Object.keys(device.power)
    .map(Number)
    .sort((a, b) => a - b);
  const shownPowerChannels = powerChannels.length > 0 ? powerChannels : [1];

  const obkChannels = Object.keys(device.channels)
    .map(Number)
    .sort((a, b) => a - b);

  const preview = JSON.stringify(
    {
      online: device.online ?? null,
      firmware: device.firmware ?? null,
      version: device.version ?? null,
      power: device.power,
      channels: device.channels,
      values: device.values,
      sensors: device.sensors ?? null,
    },
    null,
    2,
  );

  const applyDimmer = (value: number) => {
    setDimmer(value);
    onDimmer(value);
  };

  const submitCommand = async () => {
    if (!commandName.trim() || sending) return;
    setSending(true);
    const ok = await onCommand(commandName, payload);
    setSending(false);
    if (ok) setPayload('');
  };

  return (
    <Card style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={({ pressed }) => [styles.header, pressed && styles.headerPressed]}
      >
        <View style={styles.headerMain}>
          <Text style={styles.name} numberOfLines={1}>
            {device.name || device.topic}
          </Text>
          {device.name ? (
            <Text style={styles.topic} numberOfLines={1}>
              {device.topic}
            </Text>
          ) : null}
          <View style={styles.pillRow}>
            <Pill label={firmwareLabel} tone={firmwareTone} />
            <Pill label={onlineLabel} tone={onlineTone} />
            {device.version ? <Pill label={`v${device.version}`} /> : null}
            {powerChannels.map((ch) => (
              <Pill
                key={ch}
                label={`P${ch} ${device.power[ch] ? 'ON' : 'OFF'}`}
                tone={device.power[ch] ? 'success' : 'neutral'}
              />
            ))}
          </View>
        </View>
        <Text style={styles.chevron}>{expanded ? '▾' : '▸'}</Text>
      </Pressable>

      {expanded ? (
        <View style={styles.detail}>
          {device.mac ? <Text style={styles.meta}>MAC: {device.mac}</Text> : null}
          {device.lastSeen ? (
            <Text style={styles.meta}>
              Terakhir aktif: {new Date(device.lastSeen).toLocaleString()}
            </Text>
          ) : null}

          <Text style={styles.sectionTitle}>Relay / Power</Text>
          {shownPowerChannels.map((channel) => {
            const isOn = device.power[channel] === true;
            return (
              <View key={channel} style={styles.channelRow}>
                <View>
                  <Text style={styles.channelLabel}>Channel {channel}</Text>
                  <Text style={[styles.channelState, isOn ? styles.onText : styles.offText]}>
                    {isOn ? 'ON' : 'OFF'}
                  </Text>
                </View>
                <Button
                  label={isOn ? 'Matikan' : 'Nyalakan'}
                  tone={isOn ? 'danger' : 'success'}
                  onPress={() => onPower(channel, !isOn)}
                  style={styles.smallButton}
                />
              </View>
            );
          })}

          <Text style={styles.sectionTitle}>Dimmer</Text>
          <View style={styles.presetRow}>
            {DIMMER_PRESETS.map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                onPress={() => applyDimmer(value)}
                style={({ pressed }) => [
                  styles.preset,
                  value === dimmer && styles.presetActive,
                  pressed && styles.headerPressed,
                ]}
              >
                <Text style={[styles.presetText, value === dimmer && styles.presetTextActive]}>
                  {value}%
                </Text>
              </Pressable>
            ))}
          </View>

          {obkChannels.length > 0 && device.firmware !== 'tasmota' ? (
            <>
              <Text style={styles.sectionTitle}>Channel OpenBeken</Text>
              {obkChannels.map((channel) => {
                const value = device.channels[channel];
                return (
                  <View key={channel} style={styles.channelRow}>
                    <View>
                      <Text style={styles.channelLabel}>Channel {channel}</Text>
                      <Text style={styles.channelState}>{value}</Text>
                    </View>
                    <View style={styles.inlineButtons}>
                      {[0, 1].map((target) => (
                        <Button
                          key={target}
                          label={`Set ${target}`}
                          tone={value === target ? 'primary' : 'secondary'}
                          onPress={() => onChannel(channel, target)}
                          style={styles.tinyButton}
                        />
                      ))}
                    </View>
                  </View>
                );
              })}
            </>
          ) : null}

          <Text style={styles.sectionTitle}>Perintah manual</Text>
          <View style={styles.commandRow}>
            <Input
              value={commandName}
              onChangeText={setCommandName}
              placeholder="Dimmer"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.commandName}
            />
            <Input
              value={payload}
              onChangeText={setPayload}
              placeholder="50"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.commandPayload}
              onSubmitEditing={() => void submitCommand()}
            />
          </View>
          <Button
            label="Kirim perintah"
            tone="secondary"
            onPress={() => void submitCommand()}
            disabled={!commandName.trim() || sending}
            loading={sending}
            style={styles.sendButton}
          />
          <Text style={styles.hint}>
            Dikirim lewat d.run(): katalog firmware dan validasi parameter Tasmota ikut diperiksa.
          </Text>

          <Text style={styles.sectionTitle}>State perangkat</Text>
          <View style={styles.stateBox}>
            <Text style={styles.stateText} selectable>
              {preview.length > 900 ? `${preview.slice(0, 900)}\n…` : preview}
            </Text>
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 8,
  },
  headerPressed: {
    opacity: 0.75,
  },
  headerMain: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  topic: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  chevron: {
    color: colors.muted,
    fontSize: 18,
    paddingHorizontal: 4,
  },
  detail: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    padding: 16,
    paddingTop: 12,
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    marginBottom: 4,
  },
  sectionTitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 8,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  channelLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  channelState: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  onText: {
    color: colors.successText,
  },
  offText: {
    color: colors.muted,
  },
  smallButton: {
    minHeight: 36,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  preset: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  presetActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  presetText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  presetTextActive: {
    color: '#04121f',
  },
  inlineButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  tinyButton: {
    minHeight: 34,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  commandRow: {
    flexDirection: 'row',
    gap: 8,
  },
  commandName: {
    flex: 1,
  },
  commandPayload: {
    flex: 1,
  },
  sendButton: {
    marginTop: 10,
  },
  hint: {
    color: colors.faint,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
  },
  stateBox: {
    backgroundColor: colors.inputBg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  stateText: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    fontFamily: 'monospace',
  },
});
