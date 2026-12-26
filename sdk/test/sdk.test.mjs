import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { Aedes } from 'aedes';
import mqtt from 'mqtt';
import { TasmotaClient } from '../dist/index.js';

const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));

test('alur lengkap lewat broker asli', async () => {
  const broker = await Aedes.createBroker();
  const server = createServer(broker.handle);
  await new Promise((r) => server.listen(0, r));
  const url = `mqtt://127.0.0.1:${server.address().port}`;

  // Perangkat tiruan
  const fake = await mqtt.connectAsync(url);
  await fake.subscribeAsync(['cmnd/plug/#', 'plug/+/set']);
  const seen = [];
  fake.on('message', (t, p) => {
    seen.push([t, p.toString()]);
    if (t === 'cmnd/plug/POWER1') fake.publish('stat/plug/RESULT', '{"POWER1":"ON"}');
  });
  await fake.publishAsync('plug/connected', 'online', { retain: true });

  const client = await TasmotaClient.connect(url);
  try {
    assert.equal((await client.discover(200))[0].topic, 'plug');
    const d = await client.device('plug');
    await d.request('POWER1', 'ON');
    assert.equal(d.state.power[1], true);

    await d.setChannel(2, 1);
    await fake.publishAsync('plug/voltage/get', '221');
    await fake.publishAsync('tele/plug/SENSOR', '{"ENERGY":{"Power":12}}');
    await wait();
    assert.ok(seen.some(([t, p]) => t === 'plug/2/set' && p === '1'));
    assert.equal(d.state.values.voltage, '221');
    assert.equal(d.state.sensors.ENERGY.Power, 12);
    assert.throws(() => d.command('a/#'));
    await assert.rejects(d.request('Dimmer', 5, 'Dimmer', 100), /Timeout/);
  } finally {
    await client.close();
    await fake.endAsync();
    broker.close();
    server.close();
  }
});

test('lapisan cerdas: deteksi, validasi, pengaman', async () => {
  const { Device, findCommand } = await import('../dist/index.js');
  const sent = [];
  const d = new Device(async (t, p) => {
    sent.push([t, p]);
    if (p === '2') d.handle('stat/x/STATUS2', '{"StatusFWR":{"Version":"OpenBK_test","SDK":"obk"}}');
  }, { topic: 'x' });

  assert.equal(await d.detect(), 'openbeken');
  await d.light.dimmer(40);
  await d.automation.every(10, 'POWER TOGGLE');
  await assert.rejects(d.run('Rule1', 'x'), /katalog/);
  await assert.rejects(d.run('Backlog', 'POWER ON; restart'), /berisiko/);
  await assert.rejects(d.run('MqttHost', '1.2.3.4'), /berisiko/);
  await d.system.restart({ confirm: true });
  assert.throws(() => d.system.backlog(['echo a; restart']));
  assert.throws(() => d.light.colorTemp(10), RangeError);

  // Semua perintah yang dipakai modul harus benar-benar ada di katalog.
  for (const n of ['Dimmer', 'CT', 'HSBColor', 'Color', 'Status', 'Timer1', 'Timers', 'Rule1', 'TelePeriod', 'Restart', 'Backlog'])
    assert.ok(findCommand(n, 'tasmota'), `tasmota ${n}`);
  for (const n of ['Dimmer', 'CT', 'HSBColor', 'Color', 'Status', 'addRepeatingEvent', 'addEventHandler', 'startDriver', 'restart', 'Backlog', 'POWER1'])
    assert.ok(findCommand(n, 'openbeken'), `openbeken ${n}`);
});
