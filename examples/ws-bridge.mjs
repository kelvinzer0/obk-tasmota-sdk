// Jembatan dev: broker MQTT TCP (mis. :1883) <-> MQTT over WebSocket (untuk React Native/browser).
// Jalankan dari root repo: node examples/ws-bridge.mjs
// Konfigurasi lewat environment atau file .env di root repo:
//   MQTT_URL=mqtt://192.168.80.1:1883
//   MQTT_USERNAME=kelvin
//   MQTT_PASSWORD=rahasia
//   WS_PORT=9001            (default 9001)
//   WS_HOST=0.0.0.0         (default 0.0.0.0)
//   WS_USERNAME / WS_PASSWORD (opsional, default mengikuti akun upstream)
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { Duplex } from 'node:stream';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Aedes } from 'aedes';
import mqtt from 'mqtt';
import { WebSocketServer } from 'ws';

const rootEnv = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
if (existsSync(rootEnv) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(rootEnv);
}

const upstreamUrl = process.env.MQTT_URL ?? 'mqtt://127.0.0.1:1883';
const upstreamUser = process.env.MQTT_USERNAME;
const upstreamPass = process.env.MQTT_PASSWORD;
const wsPort = Number(process.env.WS_PORT ?? 9001);
const wsHost = process.env.WS_HOST ?? '0.0.0.0';
const wsUser = process.env.WS_USERNAME ?? upstreamUser;
const wsPass = process.env.WS_PASSWORD ?? upstreamPass;

const upstream = mqtt.connect(upstreamUrl, {
  username: upstreamUser,
  password: upstreamPass,
  clientId: `ws-bridge-${process.pid}`,
  reconnectPeriod: 3000,
  connectTimeout: 8000,
});

upstream.on('connect', () => {
  console.log(`[bridge] upstream tersambung: ${upstreamUrl}`);
  // Salin semua topik publik (bukan $SYS) supaya klien WebSocket bisa discovery & state.
  upstream.subscribe('#', { qos: 0 }, (err) => {
    if (err) console.error('[bridge] subscribe # gagal:', err.message);
  });
});
upstream.on('error', (err) => console.error('[bridge] error upstream:', err.message));
upstream.on('close', () => console.warn('[bridge] upstream terputus, mencoba ulang...'));

const broker = await Aedes.createBroker({
  authenticate(client, username, password, done) {
    if (!wsUser && !wsPass) return done(null, true);
    const ok = username === wsUser && (password?.toString() ?? '') === (wsPass ?? '');
    if (ok) return done(null, true);
    const err = Object.assign(new Error('Username/password WebSocket salah'), { returnCode: 4 });
    done(err, false);
  },
});

// Pesan dari aplikasi -> teruskan ke broker upstream.
broker.on('publish', (packet, client) => {
  if (!client) return; // pesan internal dari upstream, jangan dikirim balik
  upstream.publish(
    packet.topic,
    packet.payload,
    { qos: packet.qos === 2 ? 1 : packet.qos, retain: Boolean(packet.retain) },
    (err) => {
      if (err) console.error('[bridge] publish upstream gagal:', err.message);
    },
  );
});

// Pesan dari broker upstream -> teruskan ke klien WebSocket (termasuk retain).
upstream.on('message', (topic, payload, packet) => {
  broker.publish(
    {
      cmd: 'publish',
      topic,
      payload: Buffer.from(payload),
      qos: 0,
      retain: Boolean(packet.retain),
      dup: false,
    },
    (err) => {
      if (err) console.error('[bridge] publish ke klien gagal:', err.message);
    },
  );
});

const server = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end(`MQTT WebSocket bridge aktif (upstream: ${upstreamUrl})\n`);
});

const wss = new WebSocketServer({
  server,
  handleProtocols: (protocols) => (protocols.has('mqtt') ? 'mqtt' : false),
});

wss.on('connection', (ws, req) => {
  const stream = new Duplex({
    read() {},
    write(chunk, _encoding, callback) {
      if (ws.readyState !== ws.OPEN) return callback(new Error('WebSocket sudah tertutup'));
      ws.send(chunk, (err) => callback(err ?? undefined));
    },
    final(callback) {
      ws.close();
      callback();
    },
  });

  ws.on('message', (data) => {
    stream.push(Buffer.isBuffer(data) ? data : Buffer.from(data));
  });
  ws.on('close', () => stream.push(null));
  ws.on('error', (err) => {
    console.error('[bridge] error WebSocket:', err.message);
    stream.destroy(err);
  });
  stream.on('error', () => undefined);

  broker.handle(stream, req);
});

server.listen(wsPort, wsHost, () => {
  console.log(`[bridge] MQTT over WebSocket: ws://${wsHost}:${wsPort} -> ${upstreamUrl}`);
});

async function shutdown() {
  wss.close();
  server.close();
  upstream.end(true);
  broker.close();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
