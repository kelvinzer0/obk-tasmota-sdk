export type Prefix = 'cmnd' | 'stat' | 'tele';

/** Cegah wildcard / level topik tambahan dari input pengguna. */
export function assertSegment(value: string, label: string): string {
  if (!value || /[+#\/\u0000]/.test(value)) throw new Error(`${label} tidak valid: "${value}"`);
  return value;
}

export function buildTopic(fullTopic: string, prefix: Prefix, device: string, suffix: string): string {
  const base = fullTopic.replace('%prefix%', prefix).replace('%topic%', device);
  return (base.endsWith('/') ? base : base + '/') + suffix;
}

export function parseJson(text: string): Record<string, unknown> | undefined {
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : undefined;
  } catch {
    return undefined;
  }
}
