import { useCallback, useEffect, useRef, useState } from 'react';
import { TasmotaClient, type Device, type DiscoveredDevice, type Firmware } from 'obk-tasmota-mqtt';
import { createTcpWebSocketFactory, hasNativeTcp, isTcpUrl, normalizeBrokerUrl, parseBrokerUrl } from './mqttTcp';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface DeviceView {
  topic: string;
  name?: string;
  mac?: string;
  firmware?: Firmware;
  version?: string;
  online?: boolean;
  power: Record<number, boolean>;
  channels: Record<number, number>;
  values: Record<string, string>;
  sensors?: Record<string, unknown>;
  telemetry?: Record<string, unknown>;
  lastSeen?: number;
  pendingPower?: Record<number, boolean>;
}

interface DeviceMeta {
  name?: string;
  mac?: string;
}

interface DeviceEntry {
  device: Device;
  meta: DeviceMeta;
  dispose?: () => void;
}

interface PendingPower {
  timer: ReturnType<typeof setTimeout>;
  resolve: (ok: boolean) => void;
  topic: string;
  channel: number;
  previous: boolean;
  target: boolean;
}

export interface ConnectResult {
  ok: boolean;
  authRequired?: boolean;
  error?: string;
}

type ConnectOptions = NonNullable<Parameters<typeof TasmotaClient.connect>[1]>;
type TcpClientOptions = ConnectOptions & {
  createWebsocket?: (url: string, protocols: string[], options: unknown) => unknown;
};

const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

export const isAuthErrorMessage = (message: string) =>
  /not authori[sz]ed|bad username|bad password|unauthori[sz]ed|connection refused.*(?:4|5)\b|connack.*(?:4|5)\b|authentication failed|username or password/i.test(
    message,
  );

const snapshot = (device: Device, meta: DeviceMeta, pending?: Record<number, boolean>): DeviceView => ({
  topic: device.topic,
  name: meta.name,
  mac: meta.mac,
  firmware: device.firmware,
  version: device.version,
  online: device.state.online,
  power: { ...device.state.power },
  channels: { ...device.state.channels },
  values: { ...device.state.values },
  sensors: device.state.sensors,
  telemetry: device.state.telemetry,
  lastSeen: device.state.lastSeen,
  pendingPower: pending,
});

const effectivePowerFromDevice = (device: Device, channel: number): boolean => {
  const direct = device.state.power[channel];
  if (typeof direct === 'boolean') return direct;
  if (channel === 1) {
    const keys = Object.keys(device.state.channels)
      .map(Number)
      .sort((a, b) => a - b);
    if (keys.length > 0) {
      const first = device.state.channels[keys[0]];
      if (first === 1) return true;
      if (first === 0) return false;
    }
    for (const key of ['POWER', 'Power', 'power', 'relay', 'Relay', 'state']) {
      const raw = device.state.values[key];
      if (raw === undefined) continue;
      const lower = raw.trim().toLowerCase();
      if (['on', '1', 'true', 'nyala'].includes(lower)) return true;
      if (['off', '0', 'false', 'mati'].includes(lower)) return false;
    }
  }
  return false;
};

export function useTasmotaDevices() {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [devices, setDevices] = useState<Record<string, DeviceView>>({});

  const clientRef = useRef<TasmotaClient | null>(null);
  const entriesRef = useRef(new Map<string, DeviceEntry>());
  const pendingRef = useRef(new Map<string, PendingPower>());
  const generationRef = useRef(0);
  const statusRef = useRef<ConnectionStatus>('disconnected');

  const updateStatus = useCallback((next: ConnectionStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const resolvePending = useCallback((key: string, ok: boolean) => {
    const pending = pendingRef.current.get(key);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingRef.current.delete(key);
    pending.resolve(ok);
  }, []);

  const settlePendingForTopic = useCallback((topic: string, device: Device) => {
    for (const [key, pending] of pendingRef.current.entries()) {
      if (pending.topic !== topic) continue;
      const actual = effectivePowerFromDevice(device, pending.channel);
      if (actual !== pending.target) continue;
      resolvePending(key, true);
      setDevices((prev) => {
        const view = prev[topic];
        if (!view) return prev;
        const nextPending = { ...(view.pendingPower ?? {}) };
        delete nextPending[pending.channel];
        return {
          ...prev,
          [topic]: {
            ...view,
            pendingPower: Object.keys(nextPending).length ? nextPending : undefined,
          },
        };
      });
    }
  }, [resolvePending]);

  const clearAllPending = useCallback((resolveValue = false) => {
    for (const [key, pending] of pendingRef.current.entries()) {
      clearTimeout(pending.timer);
      pending.resolve(resolveValue);
      pendingRef.current.delete(key);
    }
  }, []);

  const clearDevices = useCallback(() => {
    for (const entry of entriesRef.current.values()) entry.dispose?.();
    entriesRef.current.clear();
    clearAllPending(false);
    setDevices({});
  }, [clearAllPending]);

  const connect = useCallback(
    async (rawUrl: string, username: string, password: string): Promise<ConnectResult> => {
      const url = normalizeBrokerUrl(rawUrl);
      if (!/^(mqtts?|wss?|ssl|tls):\/\//i.test(url)) {
        const message = 'URL broker tidak valid. Gunakan mqtt://IP:1883 atau ws://IP:9001.';
        setError(message);
        return { ok: false, error: message };
      }

      if (isTcpUrl(url) && !hasNativeTcp()) {
        const message =
          'Koneksi MQTT TCP langsung membutuhkan build APK/dev build (modul TCP native). Di Expo Go gunakan broker dengan WebSocket ws://IP:9001.';
        setError(message);
        updateStatus('disconnected');
        return { ok: false, error: message };
      }

      setError(null);
      setInfo(null);
      setNeedsAuth(false);
      updateStatus('connecting');
      const generation = ++generationRef.current;

      const previous = clientRef.current;
      clientRef.current = null;
      clearDevices();
      if (previous) await previous.close().catch(() => undefined);

      try {
        const parsed = parseBrokerUrl(url);
        const options: TcpClientOptions = {
          clientId: `rn_${Math.random().toString(16).slice(2, 10)}`,
          username: username.trim() || undefined,
          password: password || undefined,
          clean: true,
          connectTimeout: 10000,
          reconnectPeriod: 5000,
        };
        if (isTcpUrl(url)) {
          options.createWebsocket = createTcpWebSocketFactory(
            parsed.host,
            parsed.port,
            parsed.protocol === 'mqtts',
          );
        }

        const client = await TasmotaClient.connect(url, options as ConnectOptions);
        if (generation !== generationRef.current) {
          await client.close().catch(() => undefined);
          return { ok: false, error: 'Koneksi dibatalkan' };
        }

        clientRef.current = client;
        client.on('connect', () => {
          if (generation !== generationRef.current) return;
          updateStatus('connected');
          setError(null);
          setNeedsAuth(false);
        });
        client.on('disconnect', () => {
          if (generation !== generationRef.current) return;
          updateStatus('disconnected');
          for (const entry of entriesRef.current.values()) {
            const view = entry.device.state;
            // mqtt.js akan reconnect otomatis; tandai perangkat belum terhubung.
            void view;
          }
        });
        client.on('error', (err) => {
          if (generation !== generationRef.current) return;
          const message = messageOf(err);
          if (isAuthErrorMessage(message)) setNeedsAuth(true);
          setError(message);
        });

        updateStatus('connected');
        return { ok: true };
      } catch (err) {
        if (generation !== generationRef.current) {
          return { ok: false, error: 'Koneksi dibatalkan' };
        }
        const rawMessage = messageOf(err);
        const authRequired = isAuthErrorMessage(rawMessage);
        const friendly = authRequired
          ? 'Broker membutuhkan username dan password MQTT.'
          : `Gagal tersambung ke broker. Periksa alamat broker dan jaringan Wi-Fi. (${rawMessage})`;
        updateStatus('disconnected');
        setNeedsAuth(authRequired);
        setError(friendly);
        return { ok: false, authRequired, error: friendly };
      }
    },
    [clearDevices, updateStatus],
  );

  const disconnect = useCallback(async () => {
    generationRef.current += 1;
    const client = clientRef.current;
    clientRef.current = null;
    clearDevices();
    setDiscovering(false);
    setInfo(null);
    setNeedsAuth(false);
    updateStatus('disconnected');
    if (client) await client.close().catch(() => undefined);
  }, [clearDevices, updateStatus]);

  const attach = useCallback(
    async (
      rawTopic: string,
      meta: { name?: string; mac?: string; fullTopic?: string; source?: Firmware } = {},
    ): Promise<DeviceView> => {
      const client = clientRef.current;
      if (!client) throw new Error('MQTT belum tersambung');
      const topic = rawTopic.trim();
      if (!topic) throw new Error('Topic perangkat kosong');

      const existing = entriesRef.current.get(topic);
      if (existing) {
        const view = snapshot(existing.device, existing.meta);
        setDevices((prev) => ({ ...prev, [topic]: { ...view, pendingPower: prev[topic]?.pendingPower } }));
        return view;
      }

      const device = await client.device({
        topic,
        firmware: meta.source,
        fullTopic: meta.fullTopic || undefined,
      });
      if (clientRef.current !== client) throw new Error('Koneksi berubah saat menambahkan perangkat');

      const entry: DeviceEntry = {
        device,
        meta: { name: meta.name, mac: meta.mac },
      };
      const publish = () => {
        if (entriesRef.current.get(topic) !== entry) return;
        setDevices((prev) => ({
          ...prev,
          [topic]: {
            ...snapshot(device, entry.meta),
            pendingPower: prev[topic]?.pendingPower,
          },
        }));
        settlePendingForTopic(topic, device);
      };

      entry.dispose = device.on('change', publish);
      entriesRef.current.set(topic, entry);
      publish();

      if (!device.firmware) {
        device
          .detect(4000)
          .then(publish)
          .catch(() => undefined);
      }

      return snapshot(device, entry.meta);
    },
    [settlePendingForTopic],
  );

  const detach = useCallback((topic: string) => {
    const entry = entriesRef.current.get(topic);
    if (!entry) return;
    entry.dispose?.();
    entriesRef.current.delete(topic);
    for (const pending of pendingRef.current.values()) {
      if (pending.topic === topic) resolvePending(`${topic}:${pending.channel}`, false);
    }
    setDevices((prev) => {
      const next = { ...prev };
      delete next[topic];
      return next;
    });
  }, [resolvePending]);

  const addDevice = useCallback(
    async (topic: string): Promise<boolean> => {
      setError(null);
      setInfo(null);
      try {
        await attach(topic);
        return true;
      } catch (err) {
        setError(messageOf(err));
        return false;
      }
    },
    [attach],
  );

  const discoverDevices = useCallback(async (durationMs = 3000): Promise<DiscoveredDevice[]> => {
    const client = clientRef.current;
    if (!client) {
      const message = 'Hubungkan ke broker MQTT terlebih dahulu';
      setError(message);
      throw new Error(message);
    }
    setDiscovering(true);
    setError(null);
    setInfo(null);
    try {
      const found = await client.discover(durationMs);
      if (clientRef.current !== client) return [];
      setInfo(
        found.length === 0
          ? 'Tidak ada perangkat baru ditemukan di jaringan ini.'
          : `Ditemukan ${found.length} perangkat di jaringan lokal.`,
      );
      return found;
    } catch (err) {
      setError(messageOf(err));
      throw err;
    } finally {
      setDiscovering(false);
    }
  }, []);

  /** Toggle optimistic: UI berubah seketika, rollback otomatis kalau timeout > 3 detik. */
  const setPowerOptimistic = useCallback(
    async (topic: string, channel: number, on: boolean): Promise<boolean> => {
      const entry = entriesRef.current.get(topic);
      if (!entry || !clientRef.current || statusRef.current !== 'connected') {
        setError('Broker MQTT belum tersambung');
        return false;
      }
      if (entry.device.state.online === false) {
        setError('Perangkat sedang offline');
        return false;
      }

      const previous = effectivePowerFromDevice(entry.device, channel);
      const key = `${topic}:${channel}`;
      resolvePending(key, false);

      setError(null);
      setDevices((prev) => {
        const view = prev[topic];
        if (!view) return prev;
        return {
          ...prev,
          [topic]: {
            ...view,
            power: { ...view.power, [channel]: on },
            pendingPower: { ...(view.pendingPower ?? {}), [channel]: true },
          },
        };
      });

      const resultPromise = new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => {
          if (pendingRef.current.get(key)?.timer !== timer) return;
          pendingRef.current.delete(key);
          setDevices((prev) => {
            const view = prev[topic];
            if (!view) return prev;
            const nextPending = { ...(view.pendingPower ?? {}) };
            delete nextPending[channel];
            return {
              ...prev,
              [topic]: {
                ...view,
                power: { ...view.power, [channel]: previous },
                pendingPower: Object.keys(nextPending).length ? nextPending : undefined,
              },
            };
          });
          setError('Perangkat tidak merespons dalam 3 detik. Status dikembalikan.');
          resolve(false);
        }, 3000);
        pendingRef.current.set(key, {
          timer,
          resolve,
          topic,
          channel,
          previous,
          target: on,
        });
      });

      try {
        await entry.device.power(on ? 'ON' : 'OFF', channel);
      } catch (err) {
        const pending = pendingRef.current.get(key);
        if (pending) {
          clearTimeout(pending.timer);
          pendingRef.current.delete(key);
          pending.resolve(false);
        }
        setDevices((prev) => {
          const view = prev[topic];
          if (!view) return prev;
          const nextPending = { ...(view.pendingPower ?? {}) };
          delete nextPending[channel];
          return {
            ...prev,
            [topic]: {
              ...view,
              power: { ...view.power, [channel]: previous },
              pendingPower: Object.keys(nextPending).length ? nextPending : undefined,
            },
          };
        });
        setError(messageOf(err));
        return false;
      }

      return resultPromise;
    },
    [resolvePending],
  );

  const setPower = setPowerOptimistic;

  const setDimmer = useCallback(async (topic: string, percent: number) => {
    const entry = entriesRef.current.get(topic);
    if (!entry) return;
    setError(null);
    try {
      await entry.device.dimmer(percent);
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  const setChannel = useCallback(async (topic: string, channel: number, value: number) => {
    const entry = entriesRef.current.get(topic);
    if (!entry) return;
    setError(null);
    try {
      await entry.device.setChannel(channel, value);
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  const runCommand = useCallback(
    async (topic: string, name: string, payload: string): Promise<boolean> => {
      const entry = entriesRef.current.get(topic);
      if (!entry) return false;
      const command = name.trim();
      if (!command) {
        setError('Nama perintah kosong');
        return false;
      }
      setError(null);
      try {
        await entry.device.run(command, payload);
        return true;
      } catch (err) {
        setError(messageOf(err));
        return false;
      }
    },
    [],
  );

  /** Tulis schedule ke memori Timer Tasmota (jika perangkat mendukung). */
  const programFirmwareTimer = useCallback(
    async (
      topic: string,
      index: number,
      data: { time: string; days: string; action: 'ON' | 'OFF' },
    ): Promise<{ ok: boolean; error?: string }> => {
      const entry = entriesRef.current.get(topic);
      if (!entry || statusRef.current !== 'connected') {
        return { ok: false, error: 'Broker MQTT belum tersambung' };
      }
      try {
        await entry.device.timers.set(index, {
          time: data.time,
          days: data.days,
          action: data.action === 'ON' ? 1 : 0,
          output: 1,
          enable: true,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: messageOf(err) };
      }
    },
    [],
  );

  const clearFirmwareTimer = useCallback(async (topic: string, index: number) => {
    const entry = entriesRef.current.get(topic);
    if (!entry) return;
    try {
      await entry.device.run(`Timer${index}`, '0');
    } catch {
      // Abaikan; rutinitas lokal tetap dihapus dari daftar.
    }
  }, []);

  const refreshEnergy = useCallback(async (topic: string) => {
    const entry = entriesRef.current.get(topic);
    if (!entry) return;
    try {
      const energy = await entry.device.energy.read();
      if (!energy || entriesRef.current.get(topic) !== entry) return;
      // STATUS8 membawa ENERGY tanpa broadcast tele/SENSOR; gabungkan ke sensors agar
      // metrik V/A/W & kWh langsung tampil walau perangkat tidak mengirim telemetry berkala.
      const previousSensors =
        entry.device.state.sensors && typeof entry.device.state.sensors === 'object'
          ? entry.device.state.sensors
          : {};
      const previousEnergy =
        previousSensors.ENERGY && typeof previousSensors.ENERGY === 'object'
          ? (previousSensors.ENERGY as Record<string, unknown>)
          : {};
      // Data telemetry/SENSOR yang sudah masuk adalah sumber utama; Status 8 hanya
      // mengisi field yang belum ada supaya nilai live (mis. watt) tidak tertimpa 0.
      entry.device.state.sensors = {
        ...previousSensors,
        ENERGY: { ...energy, ...previousEnergy },
      };
      setDevices((prev) => ({
        ...prev,
        [topic]: {
          ...snapshot(entry.device, entry.meta),
          pendingPower: prev[topic]?.pendingPower,
        },
      }));
    } catch {
      // Sebagian perangkat OpenBeken tidak menjawab Status 8; data tetap dari telemetry.
    }
  }, []);

  useEffect(
    () => () => {
      generationRef.current += 1;
      const client = clientRef.current;
      clientRef.current = null;
      for (const entry of entriesRef.current.values()) entry.dispose?.();
      entriesRef.current.clear();
      clearAllPending(false);
      void client?.close().catch(() => undefined);
    },
    [clearAllPending],
  );

  return {
    status,
    error,
    info,
    discovering,
    needsAuth,
    devices,
    connect,
    disconnect,
    attach,
    detach,
    addDevice,
    discoverDevices,
    setPower,
    setPowerOptimistic,
    setDimmer,
    setChannel,
    runCommand,
    programFirmwareTimer,
    clearFirmwareTimer,
    refreshEnergy,
  };
}
