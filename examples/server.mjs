import { TasmotaClient } from 'obk-tasmota-mqtt';

const client = await TasmotaClient.connect(process.env.MQTT_URL ?? 'mqtt://localhost:1883', {
  username: process.env.MQTT_USER,
  password: process.env.MQTT_PASS,
});
client.on('error', (e) => console.error(e.message));

console.log(await client.discover());

const lampu = await client.device('obk_lampu'); // ganti dengan topik perangkatmu
lampu.on('change', (s) => console.log(s));
await lampu.power('TOGGLE', 1);
