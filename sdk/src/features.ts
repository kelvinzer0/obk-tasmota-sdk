import type { Device } from './device.js';

const range = (v: number, min: number, max: number, label: string) => {
  if (!Number.isFinite(v) || v < min || v > max) throw new RangeError(`${label} harus ${min}..${max}`);
  return Math.round(v);
};

export const light = (d: Device) => ({
  dimmer: (percent: number) => d.run('Dimmer', range(percent, 0, 100, 'dimmer')),
  /** Mired: 153 (dingin) sampai 500 (hangat). */
  colorTemp: (mired: number) => d.run('CT', range(mired, 153, 500, 'CT')),
  hsb: (h: number, s: number, b: number) =>
    d.run('HSBColor', [range(h, 0, 360, 'hue'), range(s, 0, 100, 'sat'), range(b, 0, 100, 'bri')].join(',')),
  color: (hex: string) => d.color(hex),
});

export const energy = (d: Device) => ({
  /** Status 8 -> stat/<topic>/STATUS8 (Tasmota & OpenBeken). */
  async read(): Promise<Record<string, unknown> | undefined> {
    const r = await d.request('Status', 8, 'StatusSNS');
    return (r.StatusSNS as Record<string, unknown>)?.ENERGY as Record<string, unknown> | undefined;
  },
});

export const timers = (d: Device) => ({
  /** Khusus Tasmota. time 'HH:MM', days 'SMTWTFS' (1/0). action: 0 off, 1 on, 2 toggle. */
  set(index: number, t: { time: string; days?: string; output?: number; action: 0 | 1 | 2; repeat?: boolean; enable?: boolean }) {
    range(index, 1, 16, 'index timer');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)) throw new Error('time harus HH:MM');
    if (t.days && !/^[01]{7}$/.test(t.days)) throw new Error('days harus 7 digit 0/1');
    return d.run(`Timer${index}`, JSON.stringify({
      Enable: t.enable === false ? 0 : 1, Mode: 0, Time: t.time, Window: 0,
      Days: t.days ?? '1111111', Repeat: t.repeat === false ? 0 : 1,
      Output: t.output ?? 1, Action: t.action,
    }));
  },
  /** Tasmota: aktifkan/matikan semua timer. */
  enableAll: (on: boolean) => d.run('Timers', on ? 1 : 0),
});

export const automation = (d: Device) => ({
  /** Tasmota Rule1..3 */
  async setRule(index: 1 | 2 | 3, rule: string) {
    await d.run(`Rule${index}`, rule);
    await d.run(`Rule${index}`, 1);
  },
  /** OpenBeken: jalankan command tiap N detik (-1 = selamanya). */
  every: (seconds: number, command: string, repeats = -1) =>
    d.run('addRepeatingEvent', `${range(seconds, 1, 86400, 'detik')} ${repeats} ${command}`),
  /** OpenBeken: mis. onEvent('OnClick', 8, 'POWER TOGGLE') */
  onEvent: (event: string, pin: number, command: string) =>
    d.run('addEventHandler', `${event} ${pin} ${command}`),
  startDriver: (name: string) => d.run('startDriver', name),
});

export const system = (d: Device) => ({
  status: (n = 0) => d.run('Status', n),
  /** Khusus Tasmota. */
  telePeriod: (seconds: number) => d.run('TelePeriod', range(seconds, 10, 3600, 'TelePeriod')),
  restart: (opts: { confirm: boolean }) =>
    d.run(d.firmware === 'openbeken' ? 'restart' : 'Restart', d.firmware === 'openbeken' ? '' : 1, opts),
  /** Beberapa perintah sekaligus. ';' di dalam item ditolak agar tidak bisa disisipi. */
  backlog(commands: string[], opts: { confirm?: boolean } = {}) {
    if (commands.some((c) => c.includes(';'))) throw new Error("item backlog tidak boleh memuat ';'");
    return d.run('Backlog', commands.join('; '), opts);
  },
});
