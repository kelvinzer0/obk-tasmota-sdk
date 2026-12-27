import { useCallback, useEffect, useRef, useState } from 'react';
import { TasmotaClient, type Device, type Firmware } from 'obk-tasmota-mqtt';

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

const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

const snapshot = (device: Device, meta: DeviceMeta): DeviceView => ({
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
});

export function useTasmotaDevices() {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [devices, setDevices] = useState<Record<string, DeviceView>>({});

  const clientRef = useRef<TasmotaClient | null>(null);
  const entriesRef = useRef(new Map<string, DeviceEntry>());
  // Naikkan saat disconnect / unmount agar callback async lama diabaikan.
  const generationRef = useRef(0);

  const clearDevices = useCallback(() => {
    for (const entry of entriesRef.current.values()) entry.dispose?.();
    entriesRef.current.clear();
    setDevices({});
  }, []);

  const connect = useCallback(async (rawUrl: string, username: string, password: string) => {
    const url = rawUrl.trim();
    if (!/^wss?:\/\//i.test(url)) {
      setError('Gunakan URL WebSocket: ws://IP_BROKER:9001 atau wss://...');
      return;
    }

    setError(null);
    setInfo(null);
    setStatus('connecting');
    const generation = ++generationRef.current;

    try {
      const client = await TasmotaClient.connect(url, {
        clientId: `rn_${Math.random().toString(16).slice(2, 10)}`,
        username: username.trim() || undefined,
        password: password || undefined,
        clean: true,
        connectTimeout: 10000,
        reconnectPeriod: 5000,
      });

      if (generation !== generationRef.current) {
        await client.close().catch(() => undefined);
        return;
      }

      clientRef.current = client;
      client.on('connect', () => {
        if (generation === generationRef.current) setStatus('connected');
      });
      client.on('disconnect', () => {
        if (generation === generationRef.current) {
          setStatus('disconnected');
          setInfo('Koneksi MQTT terputus. Mencoba menyambung ulang...');
        }
      });
      client.on('error', (err) => {
        if (generation === generationRef.current) setError(messageOf(err));
      });

      setStatus('connected');
    } catch (err) {
      if (generation !== generationRef.current) return;
      setStatus('disconnected');
      setError(`Gagal tersambung: ${messageOf(err)}`);
    }
  }, []);

  const disconnect = useCallback(async () => {
    generationRef.current += 1;
    const client = clientRef.current;
    clientRef.current = null;
    clearDevices();
    setDiscovering(false);
    setStatus('disconnected');
    setInfo(null);
    if (client) await client.close().catch(() => undefined);
  }, [clearDevices]);

  const attach = useCallback(
    async (
      rawTopic: string,
      meta: { name?: string; mac?: string; fullTopic?: string; source?: Firmware } = {},
    ) => {
      const client = clientRef.current;
      if (!client) throw new Error('MQTT belum tersambung');
      const topic = rawTopic.trim();
      if (!topic) throw new Error('Topic perangkat kosong');
      if (entriesRef.current.has(topic)) return;

      const device = await client.device({
        topic,
        firmware: meta.source,
        fullTopic: meta.fullTopic || undefined,
      });
      if (clientRef.current !== client) return;

      const entry: DeviceEntry = {
        device,
        meta: { name: meta.name, mac: meta.mac },
      };
      const publish = () => {
        if (entriesRef.current.get(topic) !== entry) return;
        setDevices((prev) => ({ ...prev, [topic]: snapshot(device, entry.meta) }));
      };

      entry.dispose = device.on('change', publish);
      entriesRef.current.set(topic, entry);
      publish();

      // Untuk perangkat yang ditambahkan manual, coba kenali firmware di belakang layar.
      if (!device.firmware) {
        device
          .detect(4000)
          .then(publish)
          .catch(() => undefined);
      }
    },
    [],
  );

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

  const discover = useCallback(async () => {
    const client = clientRef.current;
    if (!client) {
      setError('Hubungkan ke broker MQTT terlebih dahulu');
      return;
    }

    setDiscovering(true);
    setError(null);
    setInfo(null);
    try {
      const found = await client.discover(3000);
      if (clientRef.current !== client) return;

      for (const item of found) {
        try {
          await attach(item.topic, {
            name: item.name,
            mac: item.mac,
            fullTopic: item.fullTopic,
            source: item.source,
          });
        } catch {
          // Satu perangkat gagal tidak menghentikan perangkat lainnya.
        }
      }

      setInfo(
        found.length === 0
          ? 'Tidak ada perangkat ditemukan. Pastikan discovery Tasmota aktif atau perangkat mengirim <topic>/connected.'
          : `Ditemukan ${found.length} perangkat.`,
      );
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setDiscovering(false);
    }
  }, [attach]);

  const setPower = useCallback(async (topic: string, channel: number, on: boolean) => {
    const entry = entriesRef.current.get(topic);
    if (!entry) return;
    setError(null);
    try {
      await entry.device.power(on ? 'ON' : 'OFF', channel);
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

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

  useEffect(
    () => () => {
      generationRef.current += 1;
      const client = clientRef.current;
      clientRef.current = null;
      for (const entry of entriesRef.current.values()) entry.dispose?.();
      entriesRef.current.clear();
      void client?.close().catch(() => undefined);
    },
    [],
  );

  return {
    status,
    error,
    info,
    discovering,
    devices,
    connect,
    disconnect,
    addDevice,
    discover,
    setPower,
    setDimmer,
    setChannel,
    runCommand,
  };
}
