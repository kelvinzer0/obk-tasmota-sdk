import { OPENBEKEN_COMMANDS, TASMOTA_COMMANDS } from './catalog.js';

export type Firmware = 'tasmota' | 'openbeken';
/** Autocomplete dari katalog, tetap menerima string lain (mis. Power2, Rule1). */
export type CommandName =
  | (typeof TASMOTA_COMMANDS)[number]
  | keyof typeof OPENBEKEN_COMMANDS
  | (string & {});

const tables: Record<Firmware, Map<string, string>> = {
  tasmota: new Map(TASMOTA_COMMANDS.map((n) => [n.toLowerCase(), n])),
  openbeken: new Map(Object.keys(OPENBEKEN_COMMANDS).map((n) => [n.toLowerCase(), n])),
};
// OpenBeken menangani POWER<n> di lapisan Tasmota-compat.
tables.openbeken.set('power', 'POWER');

/** Nama resmi perintah (tanpa peduli huruf besar/kecil, indeks boleh: Power2). */
export function findCommand(name: string, fw: Firmware): string | undefined {
  const table = tables[fw];
  const lower = name.toLowerCase();
  return table.get(lower) ?? table.get(lower.replace(/\d+$/, ''));
}

export function commandArgs(name: keyof typeof OPENBEKEN_COMMANDS): string {
  return OPENBEKEN_COMMANDS[name];
}

export function searchCommands(text: string, fw: Firmware): string[] {
  const q = text.toLowerCase();
  return [...tables[fw]].filter(([k]) => k.includes(q)).map(([, v]) => v);
}

const RISKY = new RegExp(
  '^(reset|restart|reboot|upgrade|upload|otaurl|ota_http|ssid|password|webpassword|ap|wificonfig|' +
  'ipaddress|module|template|gpio|topic|fulltopic|prefix|mqtthost|mqttport|mqttuser|mqttpassword|' +
  'mqttclient|setoption|so|clearconfig|clearall|safemode|lfs_format|lfs_remove|sdcardformat|' +
  'setpinrole|setpinchannel|setflash|spitestflash_erase|deepsleep|pindeepsleep|' +
  'setstartupssid)\\d*$', 'i');

/**
 * Pengaman salah kirim, BUKAN batas keamanan: perintah di dalam rule/script tidak
 * diperiksa. Batasi akses sebenarnya lewat ACL broker.
 * Nama tanpa nilai hanya membaca, kecuali aksi seperti restart/clear.
 */
export function isRisky(name: string, payload: string): boolean {
  if (/^backlog\d*$/i.test(name)) {
    return payload.split(';').some((part) => {
      const [n = '', ...rest] = part.trim().split(/\s+/);
      return isRisky(n, rest.join(' '));
    });
  }
  if (!RISKY.test(name)) return false;
  const action = /^(restart|reboot|clearconfig|clearall|safemode|lfs_format|sdcardformat|deepsleep)/i.test(name);
  return action || payload.trim() !== '';
}
