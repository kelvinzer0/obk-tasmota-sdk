import { Emitter } from './emitter.js';
import { findCommand, isRisky, type CommandName, type Firmware } from './commands.js';
import { validateTasmotaCommand } from './validate.js';
import { automation, energy, light, system, timers } from './features.js';
import { assertSegment, buildTopic, parseJson, type Prefix } from './topics.js';

export type PowerAction = 'ON' | 'OFF' | 'TOGGLE';

/** LWT/connected bisa berisi online/offline (Tasmota) atau 1/0 (OpenBeken). */
const parseOnlineFlag = (payload: string): boolean | undefined => {
  const value = payload.trim().toLowerCase();
  if (['online', '1', 'true', 'connected', 'on'].includes(value)) return true;
  if (['offline', '0', 'false', 'disconnected', 'off'].includes(value)) return false;
  return undefined;
};

export interface DeviceOptions {
  /** Topik perangkat (Tasmota: Topic, OpenBeken: Client Topic). */
  topic: string;
  /** Isi jika sudah tahu; kalau tidak, panggil detect(). */
  firmware?: Firmware;
  /** Default '%prefix%/%topic%/' */
  fullTopic?: string;
}

export interface DeviceState {
  online?: boolean;
  /** Status relay, kunci = nomor channel Tasmota (1, 2, ...). */
  power: Record<number, boolean>;
  /** Nilai channel mentah OpenBeken dari <topic>/<ch>/get (mulai 0). */
  channels: Record<number, number>;
  /** Nilai OpenBeken lain: voltage, led_dimmer, rssi, dll. */
  values: Record<string, string>;
  sensors?: Record<string, unknown>;
  telemetry?: Record<string, unknown>;
  lastSeen?: number;
}

export interface DeviceEvents {
  change: DeviceState;
  result: Record<string, unknown>;
  message: { topic: string; payload: string };
}

export type Publish = (topic: string, payload: string) => Promise<void>;

export class Device extends Emitter<DeviceEvents> {
  readonly topic: string;
  readonly fullTopic: string;
  state: DeviceState = { power: {}, channels: {}, values: {} };
  firmware?: Firmware;
  version?: string;
  readonly light = light(this);
  readonly energy = energy(this);
  readonly timers = timers(this);
  readonly automation = automation(this);
  readonly system = system(this);

  constructor(private publish: Publish, opts: DeviceOptions) {
    super();
    this.topic = assertSegment(opts.topic, 'topic');
    this.fullTopic = opts.fullTopic ?? '%prefix%/%topic%/';
    if (!this.fullTopic.includes('%topic%') || !this.fullTopic.includes('%prefix%'))
      throw new Error('fullTopic harus memuat %prefix% dan %topic%');
    this.firmware = opts.firmware;
  }

  private path(prefix: Prefix, suffix: string) {
    return buildTopic(this.fullTopic, prefix, this.topic, suffix);
  }

  /** Daftar filter subscribe milik perangkat ini. */
  get filters(): string[] {
    return [this.path('stat', '#'), this.path('tele', '#'), `${this.topic}/#`];
  }

  // ---------- Perintah ----------

  /** Kirim perintah konsol apa pun: command('Dimmer', 50). */
  command(name: string, payload: string | number = ''): Promise<void> {
    return this.publish(this.path('cmnd', assertSegment(name, 'command')), String(payload));
  }

  /** Kirim perintah dan tunggu stat/.../RESULT yang memuat `expectKey`. */
  request(name: string, payload: string | number = '', expectKey = name, timeoutMs = 5000) {
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      const done = () => { clearTimeout(timer); off(); };
      const off = this.on('result', (r) => {
        const hit = Object.keys(r).some((k) => k.toLowerCase() === expectKey.toLowerCase());
        if (hit) { done(); resolve(r); }
      });
      const timer = setTimeout(() => {
        done();
        reject(new Error(`Timeout menunggu ${expectKey} dari ${this.topic}`));
      }, timeoutMs);
      this.command(name, payload).catch((e) => { done(); reject(e); });
    });
  }

  /** Kenali firmware lewat Status 2 (OpenBeken melaporkan SDK "obk"). */
  async detect(timeoutMs = 5000): Promise<Firmware> {
    const r = await this.request('Status', 2, 'StatusFWR', timeoutMs);
    const fw = (r.StatusFWR ?? {}) as { SDK?: string; Version?: string };
    this.version = fw.Version;
    return (this.firmware = fw.SDK === 'obk' ? 'openbeken' : 'tasmota');
  }

  /** Seperti command(), tetapi divalidasi terhadap katalog firmware + pengaman. */
  async run(name: CommandName, payload: string | number = '', opts: { confirm?: boolean } = {}) {
    if (this.firmware && !findCommand(name, this.firmware))
      throw new Error(`Perintah "${name}" tidak ada di katalog ${this.firmware}`);
    if (this.firmware === 'tasmota') {
      const err = validateTasmotaCommand(name, payload);
      if (err) throw new Error(`${name}: ${err}`);
    }
    if (isRisky(name, String(payload)) && !opts.confirm)
      throw new Error(`Perintah "${name}" berisiko, tambahkan { confirm: true }`);
    await this.command(name, payload);
  }

  power(action: PowerAction | boolean, channel = 1) {
    const value = typeof action === 'boolean' ? (action ? 'ON' : 'OFF') : action;
    return this.command(`POWER${channel}`, value);
  }

  /** OpenBeken: set channel langsung lewat <topic>/<ch>/set. */
  setChannel(channel: number, value: number) {
    if (this.firmware === 'tasmota') throw new Error('setChannel hanya untuk OpenBeken');
    if (!Number.isInteger(channel) || channel < 0) throw new Error('channel tidak valid');
    return this.publish(`${this.topic}/${channel}/set`, String(value));
  }

  dimmer(percent: number) {
    return this.command('Dimmer', Math.round(Math.min(100, Math.max(0, percent))));
  }

  color(hex: string) {
    if (!/^#?[0-9a-f]{6}([0-9a-f]{2}){0,2}$/i.test(hex)) throw new Error('warna harus hex');
    return this.command('Color', hex.replace('#', ''));
  }

  // ---------- Pesan masuk ----------

  /** Dipanggil oleh client untuk setiap pesan MQTT. */
  handle(topic: string, payload: string): void {
    const stat = this.path('stat', '');
    const tele = this.path('tele', '');
    const own = `${this.topic}/`;
    let changed = false;
    let result: Record<string, unknown> | undefined;

    if (topic.startsWith(stat)) {
      const key = topic.slice(stat.length);
      const json = parseJson(payload);
      if ((key === 'RESULT' || /^STATUS\d*$/.test(key)) && json) {
        result = json;
        changed = this.applyPower(json);
      } else if (/^POWER\d*$/.test(key)) {
        changed = this.applyPower({ [key]: payload });
      }
    } else if (topic.startsWith(tele)) {
      const key = topic.slice(tele.length);
      const json = parseJson(payload);
      if (key === 'LWT') {
        const online = parseOnlineFlag(payload);
        if (online !== undefined) {
          this.state.online = online;
          changed = true;
        }
      } else if (key === 'STATE' && json) {
        this.state.telemetry = json;
        this.applyPower(json);
        changed = true;
      } else if (key === 'SENSOR' && json) {
        this.state.sensors = json;
        changed = true;
      }
    } else if (topic.startsWith(own)) {
      const parts = topic.slice(own.length).split('/');
      if (parts[0] === 'connected') {
        const online = parseOnlineFlag(payload);
        this.state.online = online ?? true;
        changed = true;
      } else if (parts.length === 2 && parts[1] === 'get') {
        if (/^\d+$/.test(parts[0])) this.state.channels[+parts[0]] = Number(payload);
        else this.state.values[parts[0]] = payload;
        changed = true;
      } else if (parts.length === 1) {
        this.state.values[parts[0]] = payload;
        changed = true;
      } else return; // mis. <topic>/1/set
    } else return;

    this.state.lastSeen = Date.now();
    this.emit('message', { topic, payload });
    if (result) this.emit('result', result);
    if (changed) this.emit('change', this.state);
  }

  private applyPower(data: Record<string, unknown>): boolean {
    let changed = false;
    for (const [key, value] of Object.entries(data)) {
      const m = /^POWER(\d*)$/i.exec(key);
      const v = String(value).toUpperCase();
      if (!m || !['ON', 'OFF', '1', '0'].includes(v)) continue;
      this.state.power[Number(m[1] || 1)] = v === 'ON' || v === '1';
      changed = true;
    }
    return changed;
  }
}
