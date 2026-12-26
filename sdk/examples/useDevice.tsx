// Contoh React (client side). Broker harus membuka listener WebSocket.
import { useEffect, useState } from 'react';
import { TasmotaClient, type Device, type DeviceState } from 'obk-tasmota-mqtt';

export function useDevice(url: string, topic: string, username?: string, password?: string) {
  const [device, setDevice] = useState<Device>();
  const [state, setState] = useState<DeviceState>();

  useEffect(() => {
    let client: TasmotaClient | undefined;
    let cancelled = false;
    (async () => {
      client = await TasmotaClient.connect(url, { username, password });
      if (cancelled) return client.close();
      const d = await client.device(topic);
      d.on('change', (s) => setState({ ...s }));
      setDevice(d);
      setState({ ...d.state });
    })().catch(console.error);
    return () => { cancelled = true; void client?.close(); };
  }, [url, topic, username, password]);

  return { device, state };
}
