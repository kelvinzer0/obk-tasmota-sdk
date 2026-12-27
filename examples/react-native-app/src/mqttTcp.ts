import { NativeModules } from 'react-native';
import * as Network from 'expo-network';

export type BrokerProtocol = 'mqtt' | 'mqtts' | 'ws' | 'wss';

export function normalizeBrokerUrl(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) return value;
  return `mqtt://${value}`;
}

export function parseBrokerUrl(raw: string): {
  protocol: BrokerProtocol;
  host: string;
  port: number;
} {
  const value = normalizeBrokerUrl(raw);
  const match = /^([a-z][a-z0-9+.-]*):\/\/(\[[^\]]+\]|[^/:?#]+)(?::(\d+))?/i.exec(value);
  if (!match) throw new Error('URL broker tidak valid');
  const scheme = match[1].toLowerCase();
  let protocol: BrokerProtocol;
  if (scheme === 'wss') protocol = 'wss';
  else if (scheme === 'ws') protocol = 'ws';
  else if (scheme === 'mqtts' || scheme === 'ssl' || scheme === 'tls') protocol = 'mqtts';
  else protocol = 'mqtt';
  const host = match[2].replace(/^\[|\]$/g, '');
  const defaultPort = protocol === 'wss' ? 443 : protocol === 'mqtts' ? 8883 : protocol === 'ws' ? 80 : 1883;
  const port = match[3] ? Number(match[3]) : defaultPort;
  return { protocol, host, port: Number.isFinite(port) && port > 0 ? port : defaultPort };
}

export function isTcpUrl(raw: string): boolean {
  const normalized = normalizeBrokerUrl(raw);
  return /^mqtts?:\/\//i.test(normalized) || /^(ssl|tls):\/\//i.test(normalized);
}

export function hasNativeTcp(): boolean {
  return Boolean((NativeModules as Record<string, unknown>).TcpSockets);
}

type TcpSocketLike = {
  write(data: string | Uint8Array): boolean;
  destroy(): void;
  on(event: string, listener: (...args: any[]) => void): unknown;
};

type TcpSocketModule = {
  createConnection(
    options: { host: string; port: number; timeout?: number },
    callback?: () => void,
  ): TcpSocketLike;
  connectTLS(
    options: { host: string; port: number; rejectUnauthorized?: boolean },
    callback?: () => void,
  ): TcpSocketLike;
};

function loadTcpModule(): TcpSocketModule | null {
  if (!hasNativeTcp()) return null;
  try {
    // Require lazy supaya Expo Go (tanpa native module) tetap bisa membuka mode WebSocket.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-tcp-socket') as {
      default?: TcpSocketModule;
    } & TcpSocketModule;
    return mod.default ?? mod;
  } catch {
    return null;
  }
}

interface FakeWebSocket {
  readonly CONNECTING: 0;
  readonly OPEN: 1;
  readonly CLOSING: 2;
  readonly CLOSED: 3;
  readyState: number;
  binaryType: string;
  bufferedAmount: number;
  protocol: string;
  url: string;
  addEventListener(type: string, listener: (event: unknown) => void): void;
  removeEventListener(type: string, listener: (event: unknown) => void): void;
  send(data: unknown): void;
  close(): void;
  onopen?: ((event: unknown) => void) | null;
  onmessage?: ((event: unknown) => void) | null;
  onerror?: ((event: unknown) => void) | null;
  onclose?: ((event: unknown) => void) | null;
}

/**
 * Adapter WebSocket palsu untuk mqtt.js browser bundle.
 *
 * mqtt.js versi React Native memakai WebSocket transport dan selalu memanggil
 * `createWebsocket(url, protocols, options)`. Dengan mengembalikan objek ini yang
 * menulis byte MQTT mentah langsung ke TCP, packet MQTT dikirim tanpa handshake /
 * framing WebSocket — jadi broker cukup membuka port TCP 1883 biasa.
 */
export function createTcpWebSocketFactory(
  host: string,
  port: number,
  secure: boolean,
): (url: string, protocols: string[], options: unknown) => FakeWebSocket {
  return (url) => {
    const tcp = loadTcpModule();
    if (!tcp) {
      throw new Error(
        'Modul TCP native tidak tersedia. Gunakan APK/dev build atau URL broker ws://...',
      );
    }

    const listeners: Record<string, ((event: unknown) => void)[]> = {};
    let closed = false;
    let socket: TcpSocketLike | null = null;
    let connectTimer: ReturnType<typeof setTimeout> | null = null;

    const ws: FakeWebSocket = {
      CONNECTING: 0,
      OPEN: 1,
      CLOSING: 2,
      CLOSED: 3,
      readyState: 0,
      binaryType: 'arraybuffer',
      bufferedAmount: 0,
      protocol: 'mqtt',
      url,
      onopen: null,
      onmessage: null,
      onerror: null,
      onclose: null,
      addEventListener(type, listener) {
        (listeners[type] ||= []).push(listener);
      },
      removeEventListener(type, listener) {
        const list = listeners[type];
        if (!list) return;
        listeners[type] = list.filter((fn) => fn !== listener);
      },
      send(data) {
        if (closed || ws.readyState !== 1 || !socket) {
          throw new Error('Koneksi TCP belum terbuka');
        }
        try {
          if (typeof data === 'string') {
            socket.write(data);
          } else if (data instanceof Uint8Array) {
            socket.write(new Uint8Array(data));
          } else if (data instanceof ArrayBuffer) {
            socket.write(new Uint8Array(data));
          } else {
            socket.write(new Uint8Array(data as ArrayLike<number>));
          }
        } catch (err) {
          emit('error', {
            message: err instanceof Error ? err.message : String(err),
            error: err,
          });
        }
      },
      close() {
        finish(1000, 'client closed');
      },
    };

    function emit(type: string, event: unknown) {
      const handler = ws[`on${type}` as 'onopen' | 'onmessage' | 'onerror' | 'onclose'];
      if (typeof handler === 'function') {
        try {
          handler(event);
        } catch {
          // Listener error dari mqtt.js tidak boleh mematikan socket.
        }
      }
      for (const listener of listeners[type] ?? []) {
        try {
          listener(event);
        } catch {
          // sama seperti di atas
        }
      }
    }

    function clearTimer() {
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
    }

    function finish(code: number, reason: string) {
      if (closed) return;
      closed = true;
      clearTimer();
      ws.readyState = ws.CLOSED;
      try {
        socket?.destroy();
      } catch {
        // abaikan error saat membersihkan socket
      }
      emit('close', { code, reason });
    }

    function handleData(data: unknown) {
      if (closed) return;
      try {
        let buffer: ArrayBuffer;
        if (data instanceof ArrayBuffer) {
          buffer = data;
        } else if (data instanceof Uint8Array) {
          const copy = new Uint8Array(data.byteLength);
          copy.set(data);
          buffer = copy.buffer;
        } else if (typeof data === 'string') {
          // Native module biasanya mengirim Buffer/Uint8Array, fallback ini hanya jaga-jaga.
          const bytes = new Uint8Array(data.length);
          for (let i = 0; i < data.length; i += 1) bytes[i] = data.charCodeAt(i) & 0xff;
          buffer = bytes.buffer;
        } else {
          return;
        }
        emit('message', { data: buffer });
      } catch (err) {
        emit('error', { message: err instanceof Error ? err.message : String(err), error: err });
      }
    }

    const onConnect = () => {
      if (closed) return;
      clearTimer();
      ws.readyState = ws.OPEN;
      emit('open', {});
    };

    try {
      socket = secure
        ? tcp.connectTLS({ host, port, rejectUnauthorized: false }, onConnect)
        : tcp.createConnection({ host, port }, onConnect);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      queueMicrotask(() => {
        emit('error', { message, error: err });
        finish(1006, message);
      });
      return ws;
    }

    socket.on('data', handleData);
    socket.on('error', (err: unknown) => {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === 'string'
            ? err
            : 'Kesalahan koneksi TCP';
      emit('error', { message, error: err });
      finish(1006, message);
    });
    socket.on('close', () => finish(1006, 'koneksi ditutup broker'));

    connectTimer = setTimeout(() => {
      const message = 'Timeout koneksi TCP (10 detik)';
      if (closed) return;
      emit('error', { message });
      finish(1006, message);
    }, 10000);

    return ws;
  };
}

/** Cari broker MQTT lokal di gateway/subnet Wi-Fi (port 1883). */
export async function findLocalBroker(): Promise<string | null> {
  if (!hasNativeTcp()) return null;
  try {
    const ip = await Network.getIpAddressAsync();
    const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip ?? '');
    if (!match) return null;
    const prefix = `${match[1]}.${match[2]}.${match[3]}`;
    // Gateway (.1) adalah lokasi paling umum broker MQTT lokal (mis. Mosquitto di router/PC).
    const candidates = [`${prefix}.1`, `${prefix}.2`, `${prefix}.254`, `${prefix}.10`];
    const results = await Promise.all(
      candidates.map(async (host) => ((await probeTcpPort(host, 1883, 650)) ? host : null)),
    );
    const hit = results.find(Boolean);
    return hit ? `mqtt://${hit}:1883` : null;
  } catch {
    return null;
  }
}

/** Cek port TCP terbuka (untuk mencari broker lokal di gateway/subnet). */
export async function probeTcpPort(host: string, port: number, timeoutMs = 700): Promise<boolean> {
  const tcp = loadTcpModule();
  if (!tcp) return false;
  return new Promise<boolean>((resolve) => {
    let done = false;
    let socket: TcpSocketLike | null = null;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        socket?.destroy();
      } catch {
        // ignore
      }
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    try {
      socket = tcp.createConnection({ host, port }, () => finish(true));
      socket.on('error', () => finish(false));
      socket.on('close', () => finish(false));
    } catch {
      finish(false);
    }
  });
}
