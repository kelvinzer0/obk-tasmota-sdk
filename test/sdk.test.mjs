import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { Aedes } from 'aedes';
import mqtt from 'mqtt';
import { TasmotaClient, Device, validateTasmotaCommand } from '../dist/index.js';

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

test('validasi parameter perintah Tasmota', async () => {
  const ok = (n, p) => assert.equal(validateTasmotaCommand(n, p), null, `${n} ${p}`);
  const bad = (n, p) => assert.ok(validateTasmotaCommand(n, p), `${n} ${p} harus invalid`);

  // kosong = query status, selalu valid
  for (const n of ['Power', 'Dimmer', 'CT', 'Timer1', 'Rule1', 'MqttHost', 'Status', 'TelePeriod'])
    ok(n, '');

  // Power & relay
  for (const p of ['ON', 'off', 'true', '1', '0', '2', 'toggle', '3', 'BLINK', '4', 'blinkoff']) ok('Power1', p);
  bad('Power1', '9'); bad('Power33', 'ON'); bad('PowerOnState', '6'); bad('PulseTime1', '70000');
  ok('PulseTime1', '0'); ok('PulseTime1', '460'); bad('PowerLock1', '2');

  // Lampu
  for (const p of ['0', '50', '100', '+', '+20', '-', '-5', '<', '>', '!']) ok('Dimmer', p);
  bad('Dimmer', '101'); bad('Dimmer', 'abc'); bad('CT', '152'); bad('CT', '501'); ok('CT', '300'); ok('CT', '+');
  ok('CTRange', '153,500'); bad('CTRange', '200,600');
  ok('HSBColor', '360,100,100'); bad('HSBColor', '361,0,0'); bad('HSBColor', '1,2');
  ok('Color', '#ff8800'); ok('Color', 'ff8800'); ok('Color', '255,136,0'); bad('Color', '255,300,0'); bad('Color', '#zzzzzz');
  ok('White', '50'); bad('White', '101'); ok('Speed', '+'); bad('Speed', '41'); ok('Fade', '1'); bad('Fade', '2');
  ok('PWMRange', '1023'); bad('PWMRange', '500'); bad('PWM', '1024'); ok('Channel2', '50'); bad('Channel2', '120');

  // Timer
  ok('Timer1', '0'); ok('Timer1', '16'); ok('Timer1', '{"Enable":1,"Time":"18:00","Days":"1111111","Action":1}');
  bad('Timer1', '17'); bad('Timer1', '{"Time":"25:00"}'); bad('Timer1', '{"Days":"123"}'); bad('Timer1', '{rusak');
  bad('Timer17', '0'); ok('Timers', '2'); bad('Timers', '3');

  // Rule
  ok('Rule1', 'ON Power1#State DO Power2 ON ENDON'); ok('Rule1', '1'); ok('Rule1', '10'); ok('Rule1', '"');
  bad('Rule1', '3'); bad('Rule1', '99'); bad('Rule4', 'ON Power1#State DO Power2 ON ENDON');
  ok('RuleTimer1', '60'); bad('RuleTimer1', '70000'); ok('Var1', 'hello'); ok('Mem16', 'x'); bad('Var17', 'x');

  // Energi & sensor
  ok('TelePeriod', '0'); ok('TelePeriod', '1'); ok('TelePeriod', '300'); bad('TelePeriod', '5');
  ok('Status', '8'); bad('Status', '14'); ok('EnergyRes', '5'); bad('EnergyRes', '6');
  ok('TempOffset', '-12.6'); bad('TempOffset', '13'); bad('HumOffset', '-10.1'); ok('TempRes', '3'); bad('TempRes', '4');
  ok('MaxPower', '0'); ok('MaxPower', '3500'); bad('MaxPower', '-1'); ok('PowerDelta', '100'); bad('PowerDelta', '40000');

  // MQTT
  ok('MqttHost', '192.168.1.10'); ok('MqttHost', 'broker.example.com'); bad('MqttHost', 'broker.local'); ok('MqttHost', '0'); ok('MqttHost', '1');
  ok('MqttPort', '1883'); ok('MqttPort', '1'); bad('MqttPort', '70000');
  ok('MqttPassword', 'rahasia'); bad('MqttPassword', 'abc'); ok('MqttUser', 'user'); ok('MqttLog', '4'); bad('MqttLog', '5');
  ok('Topic', 'lampu'); bad('Topic', 'lampu/#'); ok('Topic', '1'); ok('PowerRetain', 'on'); bad('PowerRetain', '2');

  // WiFi
  ok('SSId1', 'MyWifi'); bad('SSId1', 'My Wifi'); bad('SSId1', 'x'.repeat(33)); bad('SSId3', 'x');
  ok('Password1', 'rahasia'); bad('Password1', 'x'.repeat(65));
  ok('IPAddress1', '192.168.1.20'); ok('IPAddress1', '0.0.0.0'); bad('IPAddress1', '999.1.1.1'); bad('IPAddress6', '192.168.1.2');
  ok('BSSId1', 'AA:BB:CC:DD:EE:FF'); bad('BSSId1', 'AA:BB:CC'); ok('Hostname', 'tasmota-1'); bad('Hostname', 'tasmota 1');
  ok('Wifi', '1'); bad('Wifi', '5'); ok('WifiConfig', '4'); bad('WifiConfig', '9'); ok('WifiPower', '17');
  ok('Sleep', '50'); bad('Sleep', '300'); ok('DeepSleepTime', '60'); bad('DeepSleepTime', '5');

  // Terintegrasi dengan Device.run() saat firmware Tasmota
  const sent = [];
  const d = new Device(async (t, p) => { sent.push([t, p]); }, { topic: 'x', firmware: 'tasmota' });
  await assert.rejects(d.run('Dimmer', 150), /Dimmer/);
  await assert.rejects(d.run('Timer1', '25'), /Timer1/);
  await d.run('Dimmer', 50);
  await d.run('Power1', 'ON');
  assert.equal(sent.length, 2);
});
