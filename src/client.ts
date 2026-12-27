import mqtt, { type IClientOptions, type MqttClient } from 'mqtt';
import { Device, type DeviceOptions } from './device.js';
import { Emitter } from './emitter.js';
import { parseJson } from './topics.js';

export interface DiscoveredDevice {
  topic: string;
  fullTopic?: string;
  name?: string;
  mac?: string;
  source: 'tasmota' | 'openbeken';
}

export interface ClientEvents {
  connect: undefined;
  disconnect: undefined;
  error: Error;
}

/**
 * Client MQTT untuk Tasmota & OpenBeken.
 *
 * SDK ini BUKAN broker: membutuhkan broker MQTT yang sudah berjalan (Mosquitto, EMQX, Aedes,
 * dll.) dan dapat dijangkau, serta perangkat yang terhubung ke broker yang sama.
 */
export class TasmotaClient extends Emitter<ClientEvents> {
  private devices = new Map<string, Device>();
  private listeners = new Set<(topic: string, payload: string) => void>();

  private constructor(readonly mqtt: MqttClient) {
    super();
    mqtt.on('connect', () => this.emit('connect', undefined));
    mqtt.on('close', () => this.emit('disconnect', undefined));
    mqtt.on('error', (e) => this.emit('error', e));
    mqtt.on('message', (topic, buf) => {
      const payload = buf.toString();
      for (const d of this.devices.values()) d.handle(topic, payload);
      for (const fn of this.listeners) fn(topic, payload);
    });
  }

  /**
   * Menyambung ke broker MQTT yang sudah berjalan (SDK ini tidak menyediakan broker).
   * - Node.js: `mqtt://host:1883` atau `mqtts://...`
   * - Browser / React Native: `ws://host:9001` atau `wss://...` (listener WebSocket broker wajib aktif)
   */
  static async connect(url: string, options: IClientOptions = {}): Promise<TasmotaClient> {
    try {
      return new TasmotaClient(await mqtt.connectAsync(url, options));
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new Error(
        `Gagal tersambung ke broker MQTT (${url}). SDK ini membutuhkan broker MQTT yang berjalan dan dapat dijangkau; ` +
          `Node.js pakai mqtt://host:1883, browser/React Native pakai ws://host:9001 dengan listener websockets aktif. ` +
          `Penyebab: ${reason}`,
      );
    }
  }

  private publish = async (topic: string, payload: string) => {
    // Gagal langsung saat offline agar perintah lama tidak terkirim belakangan.
    if (!this.mqtt.connected) throw new Error('MQTT belum tersambung');
    await this.mqtt.publishAsync(topic, payload, { qos: 1, retain: false });
  };

  /** Daftarkan perangkat dan subscribe topiknya. */
  async device(opts: DeviceOptions | string): Promise<Device> {
    const o = typeof opts === 'string' ? { topic: opts } : opts;
    const existing = this.devices.get(o.topic);
    if (existing) return existing;
    const device = new Device(this.publish, o);
    this.devices.set(device.topic, device);
    await this.mqtt.subscribeAsync(device.filters, { qos: 1 });
    // Minta status awal (Tasmota & OpenBeken).
    await device.command('STATE');
    return device;
  }

  /** Cari perangkat lewat pesan discovery Tasmota dan <topic>/connected OpenBeken. */
  async discover(durationMs = 3000): Promise<DiscoveredDevice[]> {
    const found = new Map<string, DiscoveredDevice>();
    const listener = (topic: string, payload: string) => {
      const parts = topic.split('/');
      if (parts[0] === 'tasmota' && parts[1] === 'discovery' && parts[3] === 'config') {
        const c = parseJson(payload);
        if (typeof c?.t !== 'string') return;
        found.set(c.t, {
          topic: c.t,
          fullTopic: typeof c.ft === 'string' ? c.ft : undefined,
          name: typeof c.dn === 'string' ? c.dn : undefined,
          mac: typeof c.mac === 'string' ? c.mac : undefined,
          source: 'tasmota',
        });
      } else if (parts.length === 2 && parts[1] === 'connected' && !found.has(parts[0])) {
        const flag = payload.trim().toLowerCase();
        if (['offline', '0', 'false', 'disconnected', 'off'].includes(flag)) return;
        found.set(parts[0], { topic: parts[0], source: 'openbeken' });
      }
    };
    const filters = ['tasmota/discovery/+/config', '+/connected'];
    this.listeners.add(listener);
    try {
      await this.mqtt.subscribeAsync(filters);
      await new Promise((r) => setTimeout(r, durationMs));
      await this.mqtt.unsubscribeAsync(filters);
    } finally {
      this.listeners.delete(listener);
    }
    return [...found.values()];
  }

  async close(): Promise<void> {
    await this.mqtt.endAsync();
  }
}
