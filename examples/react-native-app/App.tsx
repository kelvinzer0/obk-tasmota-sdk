import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { House } from 'lucide-react-native';
import { defaultBrokerUrl, defaultPassword, defaultUsername } from './src/defaults';
import {
  clearConfigStorage,
  loadConfig,
  saveConfig,
} from './src/storage';
import {
  dateKey,
  defaultConfig,
  shiftDateKey,
  type AppConfig,
  type AppPreferences,
  type AutomationRule,
  type DeviceTimer,
  type PairedDevice,
  type ScheduleRule,
  type Scene,
  type SceneActionKind,
  makeId,
} from './src/types';
import {
  devicePowerState,
  deviceUptimeSeconds,
  getDeviceClock,
  getDeviceMetrics,
} from './src/metrics';
import { configureNotifications, ensureNotificationPermission, sendLocalNotification } from './src/notifications';
import { useTasmotaDevices } from './src/useTasmotaDevices';
import { useWeather } from './src/useWeather';
import { TabBar, type TabKey } from './src/components/TabBar';
import { AuthModal } from './src/components/AuthModal';
import { DiscoveryModal } from './src/components/DiscoveryModal';
import {
  AutomationModal,
  QrModal,
  SceneModal,
  ScheduleModal,
  TimerModal,
} from './src/components/FormModals';
import { HomeScreen } from './src/screens/HomeScreen';
import { DetailScreen } from './src/screens/DetailScreen';
import { AutomationScreen } from './src/screens/AutomationScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { colors, radii, shadows, spacing } from './src/theme';
import {
  changeLocale,
  loadSavedLocale,
  roomLabel,
  t,
  useLocale,
  type SupportedLocale,
} from './src/i18n';

const seed = {
  brokerUrl: defaultBrokerUrl,
  username: defaultUsername,
  password: defaultPassword,
};

type ToastTone = 'info' | 'success' | 'warn' | 'error';

export default function App() {
  return (
    <GestureHandlerRootView style={styles.flexRoot}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <AppShell />
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AppShell() {
  useLocale();
  const insets = useSafeAreaInsets();
  const [config, setConfig] = useState<AppConfig>(() => defaultConfig(seed));
  const [hydrated, setHydrated] = useState(false);
  const [tab, setTab] = useState<TabKey>('home');
  const [detailTopic, setDetailTopic] = useState<string | null>(null);
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [sceneModal, setSceneModal] = useState<{ visible: boolean; scene: Scene | null }>({
    visible: false,
    scene: null,
  });
  const [scheduleModal, setScheduleModal] = useState<{ visible: boolean; deviceTopic?: string }>({
    visible: false,
  });
  const [automationModal, setAutomationModal] = useState<{
    visible: boolean;
    rule: AutomationRule | null;
  }>({ visible: false, rule: null });
  const [qrOpen, setQrOpen] = useState(false);
  const [timerModalOpen, setTimerModalOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string; tone: ToastTone } | null>(null);

  const {
    status,
    error: mqttError,
    info: mqttInfo,
    needsAuth,
    devices: liveDevices,
    connect,
    disconnect,
    attach,
    detach,
    discoverDevices,
    setPowerOptimistic,
    runCommand,
    programFirmwareTimer,
    clearFirmwareTimer,
    programCountdownTimer,
    cancelCountdownTimer,
  } = useTasmotaDevices();
  const weather = useWeather(hydrated);

  const configRef = useRef(config);
  const liveRef = useRef(liveDevices);
  configRef.current = config;
  liveRef.current = liveDevices;

  const attachedRef = useRef<Set<string>>(new Set());
  const autoConnectDoneRef = useRef(false);
  const authPromptedRef = useRef(false);
  const automationRuntimeRef = useRef<
    Record<string, { lastCondition?: boolean; lastMinuteKey?: string; belowSince?: number; notified?: boolean }>
  >({});
  const presenceRef = useRef<Record<string, { online?: boolean; uptime?: number }>>({});
  const scheduleRuntimeRef = useRef<Record<string, string>>({});
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastIdRef = useRef(0);
  const timerProgramBusyRef = useRef(false);
  const cancellingTimersRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = ++toastIdRef.current;
    setToast({ id, message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3600);
  }, []);

  useEffect(() => {
    configureNotifications();
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    [],
  );

  // Muat bahasa lalu konfigurasi tersimpan sekali saat aplikasi dibuka.
  useEffect(() => {
    let cancelled = false;
    void loadSavedLocale()
      .then(() => loadConfig(seed))
      .then((loaded) => {
        if (cancelled) return;
        setConfig(loaded);
        setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Simpan otomatis (debounce) setiap konfigurasi berubah.
  useEffect(() => {
    if (!hydrated) return;
    const id = setTimeout(() => {
      void saveConfig(config).catch(() => undefined);
    }, 180);
    return () => clearTimeout(id);
  }, [config, hydrated]);

  // Auto-connect broker tersimpan saat aplikasi pertama kali siap.
  useEffect(() => {
    if (!hydrated || autoConnectDoneRef.current) return;
    autoConnectDoneRef.current = true;
    const broker = configRef.current.broker;
    if (broker.url.trim()) {
      void connect(broker.url, broker.username, broker.password);
    }
  }, [hydrated, connect]);

  // Tampilkan error MQTT sebagai toast singkat.
  useEffect(() => {
    if (mqttError) showToast(mqttError, 'error');
  }, [mqttError, showToast]);

  // Modal auth terbuka otomatis sekali saat broker meminta kredensial.
  useEffect(() => {
    if (needsAuth && !authPromptedRef.current) {
      authPromptedRef.current = true;
      setAuthOpen(true);
    }
    if (!needsAuth) authPromptedRef.current = false;
  }, [needsAuth]);

  // Pasang / lepas listener perangkat sesuai konfigurasi & status koneksi.
  useEffect(() => {
    if (status !== 'connected') {
      attachedRef.current.clear();
      return;
    }
    for (const meta of config.devices) {
      if (attachedRef.current.has(meta.topic)) continue;
      attachedRef.current.add(meta.topic);
      void attach(meta.topic, {
        name: meta.name,
        fullTopic: meta.fullTopic,
        source: meta.firmware,
      }).catch((err) => {
        attachedRef.current.delete(meta.topic);
        showToast(
          t('toast_attach_failed', {
            name: meta.name,
            error: err instanceof Error ? err.message : String(err),
          }),
          'error',
        );
      });
    }
    for (const topic of [...attachedRef.current]) {
      if (!config.devices.some((d) => d.topic === topic)) {
        detach(topic);
        attachedRef.current.delete(topic);
      }
    }
  }, [status, config.devices, attach, detach, showToast]);

  // Pastikan detail tertutup jika perangkat dihapus.
  useEffect(() => {
    if (detailTopic && !config.devices.some((d) => d.topic === detailTopic)) {
      setDetailTopic(null);
    }
  }, [detailTopic, config.devices]);

  const applyDeviceAction = useCallback(
    async (topic: string, action: SceneActionKind, channel = 1): Promise<boolean> => {
      const live = liveRef.current[topic];
      if (!live) return false;
      const current = devicePowerState(live, channel);
      let target: boolean;
      if (action === 'ON') target = true;
      else if (action === 'OFF') target = false;
      else target = !current;
      if (target === current) return true;
      return setPowerOptimistic(topic, channel, target);
    },
    [setPowerOptimistic],
  );

  const toggleDeviceOptimistic = useCallback(
    (topic: string) => {
      const live = liveRef.current[topic];
      const current = devicePowerState(live, 1);
      void Haptics.selectionAsync().catch(() => undefined);
      void setPowerOptimistic(topic, 1, !current);
    },
    [setPowerOptimistic],
  );

  const setPowerFromDetail = useCallback(
    (topic: string, channel: number, on: boolean) => {
      void setPowerOptimistic(topic, channel, on);
    },
    [setPowerOptimistic],
  );

  const runScene = useCallback(
    (scene: Scene) => {
      const devices = configRef.current.devices;
      const tasks: Promise<boolean>[] = [];
      for (const action of scene.actions) {
        const targets =
          action.deviceTopic === '*'
            ? devices.map((d) => d.topic)
            : devices.some((d) => d.topic === action.deviceTopic)
              ? [action.deviceTopic]
              : [];
        for (const topic of targets) {
          tasks.push(applyDeviceAction(topic, action.action, 1));
        }
      }
      if (tasks.length === 0) {
        showToast(t('scene_no_targets'), 'warn');
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      showToast(t('scene_run_success', { name: scene.name }), 'success');
      void Promise.all(tasks);
    },
    [applyDeviceAction, showToast],
  );

  const runAutomationRule = useCallback(
    (rule: AutomationRule) => {
      if (rule.action.type === 'notify') {
        showToast(rule.action.message, 'info');
        void sendLocalNotification(rule.name, rule.action.message);
        return;
      }
      void applyDeviceAction(rule.action.deviceTopic, rule.action.action, 1).then((ok) => {
        if (ok) showToast(t('automation_run_success', { name: rule.name }), 'success');
        else showToast(t('automation_run_failed', { name: rule.name }), 'warn');
      });
    },
    [applyDeviceAction, showToast],
  );

  const evaluateAutomations = useCallback(() => {
    const rules = configRef.current.automations;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = dateKey(now);

    for (const rule of rules) {
      if (!rule.enabled) continue;
      const runtime = automationRuntimeRef.current[rule.id] ?? {};
      automationRuntimeRef.current[rule.id] = runtime;
      let shouldFire = false;

      if (rule.trigger.type === 'time') {
        const stamp = `${today} ${hhmm}`;
        if (hhmm === rule.trigger.time && runtime.lastMinuteKey !== stamp) {
          runtime.lastMinuteKey = stamp;
          shouldFire = true;
        }
      } else if (rule.trigger.type === 'sunset') {
        const stamp = `${today} 18:00`;
        if (hhmm === '18:00' && runtime.lastMinuteKey !== stamp) {
          runtime.lastMinuteKey = stamp;
          shouldFire = true;
        }
      } else if (rule.trigger.type === 'power') {
        const live = liveRef.current[rule.trigger.deviceTopic];
        if (!live) continue;
        const power = getDeviceMetrics(live).powerW;
        const cond =
          rule.trigger.operator === 'above'
            ? power > rule.trigger.threshold
            : power < rule.trigger.threshold;
        if (runtime.lastCondition === undefined) runtime.lastCondition = cond;
        else if (cond && !runtime.lastCondition) {
          runtime.lastCondition = true;
          shouldFire = true;
        } else {
          runtime.lastCondition = cond;
        }
      } else if (rule.trigger.type === 'state') {
        const live = liveRef.current[rule.trigger.deviceTopic];
        if (!live) continue;
        const cond = devicePowerState(live, 1) === (rule.trigger.state === 'ON');
        if (runtime.lastCondition === undefined) runtime.lastCondition = cond;
        else if (cond && !runtime.lastCondition) {
          runtime.lastCondition = true;
          shouldFire = true;
        } else {
          runtime.lastCondition = cond;
        }
      } else if (rule.trigger.type === 'completion') {
        const live = liveRef.current[rule.trigger.deviceTopic];
        if (!live || live.online === false) {
          runtime.belowSince = undefined;
          runtime.notified = false;
          continue;
        }
        const metrics = getDeviceMetrics(live);
        if (!metrics.hasPower) {
          runtime.belowSince = undefined;
          runtime.notified = false;
          continue;
        }
        const below = metrics.powerW < rule.trigger.threshold;
        if (!below) {
          runtime.belowSince = undefined;
          runtime.notified = false;
          continue;
        }
        if (runtime.belowSince === undefined) runtime.belowSince = now.getTime();
        const durationMs = rule.trigger.minutes * 60_000;
        if (!runtime.notified && now.getTime() - runtime.belowSince >= durationMs) {
          runtime.notified = true;
          shouldFire = true;
        }
      }

      if (shouldFire) runAutomationRule(rule);
    }
  }, [runAutomationRule]);

  const evaluateLocalSchedules = useCallback(() => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = dateKey(now);
    const dayIndex = now.getDay();

    for (const schedule of configRef.current.schedules) {
      if (!schedule.enabled || schedule.firmwareStored) continue;
      if (schedule.time !== hhmm || schedule.days[dayIndex] !== '1') continue;
      const stamp = `${today} ${hhmm}`;
      if (scheduleRuntimeRef.current[schedule.id] === stamp) continue;
      scheduleRuntimeRef.current[schedule.id] = stamp;
      void applyDeviceAction(schedule.deviceTopic, schedule.action, 1).then((ok) => {
        const name =
          configRef.current.devices.find((d) => d.topic === schedule.deviceTopic)?.name ??
          schedule.deviceTopic;
        if (ok) {
          showToast(
            t('schedule_run_success', {
              time: schedule.time,
              name,
              action: schedule.action === 'ON' ? t('state_on_lower') : t('state_off_lower'),
            }),
            'success',
          );
        } else showToast(t('schedule_run_failed', { time: schedule.time, name }), 'warn');
      });
    }
  }, [applyDeviceAction, showToast]);

  // Evaluasi otomasi saat state perangkat berubah (daya/status) & evaluasi waktu berkala.
  useEffect(() => {
    if (!hydrated) return;
    evaluateAutomations();
  }, [liveDevices, hydrated, evaluateAutomations]);

  useEffect(() => {
    if (!hydrated) return;
    const first = setTimeout(() => {
      evaluateAutomations();
      evaluateLocalSchedules();
    }, 2500);
    const id = setInterval(() => {
      evaluateAutomations();
      evaluateLocalSchedules();
    }, 12000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [hydrated, evaluateAutomations, evaluateLocalSchedules]);

  // Timer hitung mundur hanya tampilan; perintah dijalankan oleh firmware perangkat.
  useEffect(() => {
    if (!hydrated) return;
    const id = setInterval(() => {
      const due = configRef.current.timers.filter((timer) => timer.endsAt <= Date.now());
      if (due.length === 0) return;
      const dueIds = new Set(due.map((timer) => timer.id));
      setConfig((prev) => ({ ...prev, timers: prev.timers.filter((t) => !dueIds.has(t.id)) }));
      const names = new Set(
        due.map(
          (timer) =>
            configRef.current.devices.find((d) => d.topic === timer.deviceTopic)?.name ??
            timer.deviceTopic,
        ),
      );
      showToast(t('timer_finished', { names: [...names].join(', ') }), 'info');
    }, 1000);
    return () => clearInterval(id);
  }, [hydrated, showToast]);

  // Timer firmware tidak bertahan setelah restart; deteksi lewat uptime/LWT lalu beri tahu.
  useEffect(() => {
    if (!hydrated) return;
    const firmwareTimers = configRef.current.timers.filter((timer) => timer.firmwareStored);
    const lost = new Set<string>();
    const names = new Set<string>();
    for (const meta of configRef.current.devices) {
      const live = liveDevices[meta.topic];
      if (!live) continue;
      const online = live.online;
      const uptime = deviceUptimeSeconds(live);
      const previous = presenceRef.current[meta.topic];
      const restartByUptime =
        uptime !== undefined &&
        previous?.uptime !== undefined &&
        uptime + 5 < previous.uptime;
      const offlineReconnect =
        previous?.online === false && online === true && uptime === undefined;
      if (firmwareTimers.some((timer) => timer.deviceTopic === meta.topic)) {
        for (const timer of firmwareTimers) {
          if (timer.deviceTopic !== meta.topic) continue;
          const restartByStart =
            timer.uptimeAtStart !== undefined &&
            uptime !== undefined &&
            uptime + 5 < timer.uptimeAtStart;
          if (restartByUptime || restartByStart || offlineReconnect) {
            lost.add(timer.id);
            names.add(meta.name);
          }
        }
      }
      presenceRef.current[meta.topic] = { online, uptime };
    }
    if (lost.size > 0) {
      setConfig((prev) => ({
        ...prev,
        timers: prev.timers.filter((timer) => !lost.has(timer.id)),
      }));
      showToast(t('timer_lost_restart', { names: [...names].join(', ') }), 'warn');
    }
  }, [liveDevices, hydrated, showToast]);

  // Sinkronkan kWh langsung dari counter perangkat (bukan akumulasi watt).
  useEffect(() => {
    if (!hydrated) return;
    setConfig((prev) => {
      let changed = false;
      let history = prev.energyHistory;
      let devices = prev.devices;
      const now = Date.now();

      for (let i = 0; i < prev.devices.length; i += 1) {
        const meta = prev.devices[i];
        const live = liveDevices[meta.topic];
        if (!live) continue;
        const metrics = getDeviceMetrics(live);
        if (!metrics.hasEnergy) continue;

        const clock = getDeviceClock(live);
        // Jam perangkat belum sinkron: jangan menulis riwayat harian dengan tanggal salah.
        if (clock.present && !clock.valid) continue;
        const anchorDate = clock.valid && clock.date ? clock.date : dateKey(new Date());

        const values = metrics.energyHistoryKwh;
        if (values.some((value) => value !== undefined)) {
          const existing = history[meta.topic] ?? [];
          const byDate = new Map(existing.map((point) => [point.date, point.kwh] as const));
          let historyChanged = false;
          for (let dayOffset = 0; dayOffset < values.length; dayOffset += 1) {
            const kwh = values[dayOffset];
            if (kwh === undefined) continue;
            const date = shiftDateKey(anchorDate, -dayOffset);
            // Timpa nilai per tanggal; jangan dijumlah atau di-Math.max.
            if (byDate.get(date) === kwh) continue;
            byDate.set(date, kwh);
            historyChanged = true;
          }
          if (historyChanged) {
            const sorted = [...byDate.entries()]
              .sort(([a], [b]) => a.localeCompare(b))
              .slice(-180)
              .map(([date, kwh]) => ({ date, kwh }));
            if (history === prev.energyHistory) history = { ...prev.energyHistory };
            history[meta.topic] = sorted;
            changed = true;
          }
        }

        if (metrics.energyTotalKwh !== undefined) {
          const total = metrics.energyTotalKwh;
          if (meta.lastTotalKwh === undefined) {
            if (devices === prev.devices) devices = [...prev.devices];
            devices[i] = { ...meta, lastTotalKwh: total, lastSyncAt: meta.lastSyncAt ?? now };
            changed = true;
          } else if (total < meta.lastTotalKwh - 1e-9) {
            // Selisih negatif = counter direset. Jangan tampilkan; simpan total baru.
            if (devices === prev.devices) devices = [...prev.devices];
            devices[i] = { ...meta, lastTotalKwh: total, lastSyncAt: now };
            changed = true;
          }
        }
      }

      if (!changed) return prev;
      return { ...prev, devices, energyHistory: history };
    });
  }, [liveDevices, hydrated]);

  // Simpan checkpoint total kWh saat app keluar/background agar pemakaian satu
  // periode saat app dibuka kembali bisa dihitung tanpa dibagi rata per hari.
  useEffect(() => {
    if (!hydrated) return;
    const checkpointEnergy = () => {
      const prev = configRef.current;
      const now = Date.now();
      let changed = false;
      const devices = prev.devices.map((meta) => {
        const live = liveRef.current[meta.topic];
        if (!live) return meta;
        const clock = getDeviceClock(live);
        if (clock.present && !clock.valid) return meta;
        const total = getDeviceMetrics(live).energyTotalKwh;
        if (total === undefined) return meta;
        if (meta.lastTotalKwh === total && meta.lastSyncAt === now) return meta;
        changed = true;
        return { ...meta, lastTotalKwh: total, lastSyncAt: now };
      });
      if (!changed) return;
      const next = { ...prev, devices };
      configRef.current = next;
      setConfig(next);
      // Simpan langsung agar tidak hilang saat proses aplikasi dihentikan sistem.
      void saveConfig(next).catch(() => undefined);
    };
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') checkpointEnergy();
    });
    return () => sub.remove();
  }, [hydrated]);

  const handlePair = useCallback(
    async (data: {
      topic: string;
      name: string;
      room: string;
      icon: PairedDevice['icon'];
      fullTopic?: string;
      firmware?: 'tasmota' | 'openbeken';
    }) => {
      if (configRef.current.devices.some((d) => d.topic === data.topic)) {
        throw new Error(t('device_already_paired'));
      }
      const paired: PairedDevice = {
        topic: data.topic,
        fullTopic: data.fullTopic,
        firmware: data.firmware,
        name: data.name,
        room: data.room,
        icon: data.icon,
        createdAt: Date.now(),
      };
      if (status === 'connected') {
        await attach(paired.topic, {
          name: paired.name,
          fullTopic: paired.fullTopic,
          source: paired.firmware,
        });
        attachedRef.current.add(paired.topic);
      }
      setConfig((prev) => ({ ...prev, devices: [...prev.devices, paired] }));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      showToast(
        t('device_added', { name: paired.name, room: roomLabel(paired.room) }),
        'success',
      );
    },
    [attach, showToast, status],
  );

  const updateMeta = useCallback((topic: string, patch: Partial<PairedDevice>) => {
    setConfig((prev) => ({
      ...prev,
      devices: prev.devices.map((d) => (d.topic === topic ? { ...d, ...patch } : d)),
    }));
  }, []);

  const deleteDevice = useCallback(
    (topic: string) => {
      detach(topic);
      attachedRef.current.delete(topic);
      setConfig((prev) => ({
        ...prev,
        devices: prev.devices.filter((d) => d.topic !== topic),
        schedules: prev.schedules.filter((s) => s.deviceTopic !== topic),
        timers: prev.timers.filter((t) => t.deviceTopic !== topic),
        automations: prev.automations.filter(
          (a) =>
            !((a.trigger.type === 'power' || a.trigger.type === 'state' || a.trigger.type === 'completion')
              ? a.trigger.deviceTopic === topic
              : false) &&
            !(a.action.type === 'device' && a.action.deviceTopic === topic),
        ),
        scenes: prev.scenes.map((scene) => ({
          ...scene,
          actions: scene.actions.filter((a) => a.deviceTopic !== topic),
        })),
        energyHistory: Object.fromEntries(
          Object.entries(prev.energyHistory).filter(([key]) => key !== topic),
        ),
      }));
      showToast(t('device_removed'), 'info');
    },
    [detach, showToast],
  );

  const handleSaveScene = useCallback(
    (data: { name: string; emoji: string; actions: Scene['actions'] }) => {
      const editing = sceneModal.scene;
      if (editing) {
        setConfig((prev) => ({
          ...prev,
          scenes: prev.scenes.map((scene) =>
            scene.id === editing.id ? { ...scene, ...data } : scene,
          ),
        }));
        showToast(t('scene_updated'), 'success');
      } else {
        const scene: Scene = { id: makeId('scene'), ...data };
        setConfig((prev) => ({ ...prev, scenes: [...prev.scenes, scene] }));
        showToast(t('scene_created'), 'success');
      }
      setSceneModal({ visible: false, scene: null });
    },
    [sceneModal.scene, showToast],
  );

  const deleteScene = useCallback(
    (scene: Scene) => {
      setConfig((prev) => ({ ...prev, scenes: prev.scenes.filter((s) => s.id !== scene.id) }));
      showToast(t('scene_deleted'), 'info');
    },
    [showToast],
  );

  const saveSchedule = useCallback(
    async (data: {
      deviceTopic: string;
      time: string;
      days: string;
      action: 'ON' | 'OFF';
    }) => {
      const meta = configRef.current.devices.find((d) => d.topic === data.deviceTopic);
      const firmware =
        meta?.firmware ?? liveRef.current[data.deviceTopic]?.firmware ?? undefined;
      let firmwareStored = false;
      let firmwareIndex: number | undefined;

      if (firmware === 'tasmota') {
        const used = new Set(
          configRef.current.schedules
            .filter((s) => s.firmwareStored && s.firmwareIndex)
            .map((s) => s.firmwareIndex),
        );
        let index = 1;
        while (index <= 16 && used.has(index)) index += 1;
        if (index <= 16) {
          const result = await programFirmwareTimer(data.deviceTopic, index, {
            time: data.time,
            days: data.days,
            action: data.action,
          });
          if (result.ok) {
            firmwareStored = true;
            firmwareIndex = index;
          } else {
            showToast(
              t('schedule_firmware_failed', {
                error: result.error ?? t('common_not_supported'),
              }),
              'warn',
            );
          }
        } else {
          showToast(t('schedule_firmware_full'), 'warn');
        }
      }

      const schedule: ScheduleRule = {
        id: makeId('schedule'),
        deviceTopic: data.deviceTopic,
        time: data.time,
        days: data.days,
        action: data.action,
        enabled: true,
        firmwareStored,
        firmwareIndex,
        createdAt: Date.now(),
      };
      setConfig((prev) => ({ ...prev, schedules: [...prev.schedules, schedule] }));
      setScheduleModal({ visible: false });
      showToast(
        firmwareStored ? t('schedule_saved_firmware') : t('schedule_saved_local'),
        firmwareStored ? 'success' : 'info',
      );
    },
    [programFirmwareTimer, showToast],
  );

  const deleteSchedule = useCallback(
    (id: string) => {
      const schedule = configRef.current.schedules.find((s) => s.id === id);
      setConfig((prev) => ({ ...prev, schedules: prev.schedules.filter((s) => s.id !== id) }));
      delete scheduleRuntimeRef.current[id];
      if (schedule?.firmwareStored && schedule.firmwareIndex) {
        void clearFirmwareTimer(schedule.deviceTopic, schedule.firmwareIndex);
      }
      showToast(t('schedule_deleted'), 'info');
    },
    [clearFirmwareTimer, showToast],
  );

  const toggleSchedule = useCallback((id: string) => {
    setConfig((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) =>
        s.id === id && !s.firmwareStored ? { ...s, enabled: !s.enabled } : s,
      ),
    }));
  }, []);

  const saveAutomation = useCallback(
    (data: { name: string; trigger: AutomationRule['trigger']; action: AutomationRule['action'] }) => {
      const editing = automationModal.rule;
      if (editing) {
        setConfig((prev) => ({
          ...prev,
          automations: prev.automations.map((rule) =>
            rule.id === editing.id ? { ...rule, ...data } : rule,
          ),
        }));
        delete automationRuntimeRef.current[editing.id];
        showToast(t('automation_updated'), 'success');
      } else {
        const rule: AutomationRule = { id: makeId('automation'), enabled: true, ...data };
        setConfig((prev) => ({ ...prev, automations: [...prev.automations, rule] }));
        showToast(t('automation_created'), 'success');
      }
      if (data.action.type === 'notify') void ensureNotificationPermission();
      setAutomationModal({ visible: false, rule: null });
    },
    [automationModal.rule, showToast],
  );

  const toggleAutomation = useCallback((id: string) => {
    setConfig((prev) => ({
      ...prev,
      automations: prev.automations.map((rule) =>
        rule.id === id ? { ...rule, enabled: !rule.enabled } : rule,
      ),
    }));
    delete automationRuntimeRef.current[id];
  }, []);

  const deleteAutomation = useCallback(
    (rule: AutomationRule) => {
      setConfig((prev) => ({
        ...prev,
        automations: prev.automations.filter((a) => a.id !== rule.id),
      }));
      delete automationRuntimeRef.current[rule.id];
      showToast(t('automation_deleted'), 'info');
    },
    [showToast],
  );

  const startTimer = useCallback(
    async (topic: string, action: 'ON' | 'OFF', minutes: number, channel = 1): Promise<boolean> => {
      if (timerProgramBusyRef.current) return false;
      timerProgramBusyRef.current = true;
      try {
        const seconds = Math.round(minutes * 60);
        const existing = configRef.current.timers.filter((timer) => timer.deviceTopic === topic);
        const result = await programCountdownTimer(topic, {
          action,
          seconds,
          channel,
          usedRuleSlots: existing
            .map((timer) => timer.ruleSlot)
            .filter((value): value is number => value !== undefined),
          usedTimerIndexes: existing
            .map((timer) => timer.timerIndex)
            .filter((value): value is number => value !== undefined),
          usedRepeatingIds: existing
            .map((timer) => timer.repeatingId)
            .filter((value): value is number => value !== undefined),
        });
        if (!result.ok) {
          showToast(result.error ?? t('timer_program_failed_plain'), 'error');
          return false;
        }
        const timer: DeviceTimer = {
          id: makeId('timer'),
          deviceTopic: topic,
          action,
          minutes,
          endsAt: Date.now() + seconds * 1000,
          channel,
          firmwareStored: true,
          firmware: result.firmware,
          ruleSlot: result.ruleSlot,
          timerIndex: result.timerIndex,
          repeatingId: result.repeatingId,
          uptimeAtStart: deviceUptimeSeconds(liveRef.current[topic]),
        };
        setConfig((prev) => ({ ...prev, timers: [...prev.timers, timer] }));
        const name = configRef.current.devices.find((d) => d.topic === topic)?.name ?? topic;
        showToast(
          t('timer_scheduled_toast', {
            minutes,
            name,
            channel,
            action: action === 'ON' ? t('timer_will_on') : t('timer_will_off'),
          }),
          'success',
        );
        return true;
      } finally {
        timerProgramBusyRef.current = false;
      }
    },
    [programCountdownTimer, showToast],
  );

  const cancelTimer = useCallback(
    async (id: string) => {
      if (cancellingTimersRef.current.has(id)) return;
      const timer = configRef.current.timers.find((item) => item.id === id);
      if (!timer) return;
      cancellingTimersRef.current.add(id);
      try {
        if (timer.firmwareStored) {
          const result = await cancelCountdownTimer(timer);
          if (!result.ok) {
            showToast(
              t('timer_cancel_failed', {
                error: result.error ?? t('state_unresponsive'),
              }),
              'error',
            );
            return;
          }
        }
        setConfig((prev) => ({ ...prev, timers: prev.timers.filter((item) => item.id !== id) }));
        showToast(
          timer.firmwareStored ? t('timer_canceled_firmware') : t('timer_canceled_local'),
          'info',
        );
      } finally {
        cancellingTimersRef.current.delete(id);
      }
    },
    [cancelCountdownTimer, showToast],
  );

  const openDiscovery = useCallback(() => setDiscoveryOpen(true), []);
  const openAuth = useCallback(() => setAuthOpen(true), []);

  const handleAuthSubmit = useCallback(
    async (username: string, password: string) => {
      const broker = { ...configRef.current.broker, username, password };
      setConfig((prev) => ({ ...prev, broker }));
      const result = await connect(broker.url, username, password);
      if (result.ok) {
        setAuthOpen(false);
        showToast(t('toast_broker_connected'), 'success');
      } else if (result.authRequired) {
        showToast(t('toast_auth_invalid'), 'error');
      } else {
        showToast(result.error ?? t('toast_connect_failed'), 'error');
      }
    },
    [connect, showToast],
  );

  const handleSaveBroker = useCallback(
    async (broker: AppConfig['broker']) => {
      setConfig((prev) => ({ ...prev, broker }));
      return connect(broker.url, broker.username, broker.password);
    },
    [connect],
  );

  const handleDisconnect = useCallback(() => {
    attachedRef.current.clear();
    void disconnect();
  }, [disconnect]);

  const handleUpdateHouseName = useCallback(
    (name: string) => {
      setConfig((prev) => ({ ...prev, houseName: name }));
      showToast(t('toast_house_name_saved'), 'success');
    },
    [showToast],
  );

  const handleUpdatePreferences = useCallback(
    (patch: Partial<AppPreferences>) => {
      setConfig((prev) => {
        const next = { ...prev.preferences, ...patch };
        if (next.tariffPerKwh === undefined) delete next.tariffPerKwh;
        if (next.powerLimitVa === undefined) delete next.powerLimitVa;
        if (next.currency === undefined) delete next.currency;
        return { ...prev, preferences: next };
      });
      showToast(t('toast_settings_saved'), 'success');
    },
    [showToast],
  );

  const handleChangeLocale = useCallback(
    (next: SupportedLocale) => {
      changeLocale(next);
      showToast(t('toast_settings_saved'), 'success');
    },
    [showToast],
  );

  const handleRestoreConfig = useCallback(
    async (next: AppConfig) => {
      attachedRef.current.clear();
      automationRuntimeRef.current = {};
      scheduleRuntimeRef.current = {};
      presenceRef.current = {};
      await disconnect();
      setConfig(next);
      if (next.broker.url.trim()) {
        const result = await connect(next.broker.url, next.broker.username, next.broker.password);
        if (result.ok) showToast(t('toast_restore_connected'), 'success');
        else if (!result.authRequired) {
          showToast(result.error ?? t('toast_restore_broker_failed'), 'error');
        }
      } else {
        showToast(t('toast_restored'), 'success');
      }
    },
    [connect, disconnect, showToast],
  );

  const handleResetAll = useCallback(async () => {
    attachedRef.current.clear();
    await disconnect();
    await clearConfigStorage();
    const fresh = defaultConfig(seed);
    setConfig(fresh);
    setDetailTopic(null);
    setTab('home');
    setSceneModal({ visible: false, scene: null });
    setScheduleModal({ visible: false });
    setAutomationModal({ visible: false, rule: null });
    setTimerModalOpen(false);
    automationRuntimeRef.current = {};
    scheduleRuntimeRef.current = {};
    presenceRef.current = {};
    showToast(t('toast_reset_done'), 'info');
    if (fresh.broker.url.trim()) {
      void connect(fresh.broker.url, fresh.broker.username, fresh.broker.password);
    }
  }, [connect, disconnect, showToast]);

  const detailMeta = detailTopic
    ? config.devices.find((d) => d.topic === detailTopic)
    : undefined;

  const connected = status === 'connected';

  const openAddSchedule = useCallback((deviceTopic?: string) => {
    setScheduleModal({ visible: true, deviceTopic });
  }, []);

  return (
    <View style={styles.safe}>
      <StatusBar style="light" />
      <View style={[styles.root, { paddingTop: insets.top }]}>
        {!hydrated ? (
          <View style={styles.loading}>
            <House size={46} color={colors.silver} strokeWidth={1.6} />
            <ActivityIndicator color={colors.silver} size="large" />
            <Text style={styles.loadingText}>{t('loading_home')}</Text>
          </View>
        ) : detailMeta && detailTopic ? (
          <DetailScreen
            config={config}
            meta={detailMeta}
            device={liveDevices[detailTopic]}
            connected={connected}
            schedules={config.schedules.filter((s) => s.deviceTopic === detailTopic)}
            timers={config.timers.filter((t) => t.deviceTopic === detailTopic)}
            brokerUrl={config.broker.url}
            onBack={() => setDetailTopic(null)}
            onToggle={setPowerFromDetail}
            onStartTimer={startTimer}
            onCancelTimer={(id) => void cancelTimer(id)}
            onAddSchedule={openAddSchedule}
            onDeleteSchedule={deleteSchedule}
            onRunCommand={runCommand}
            onUpdateMeta={updateMeta}
            onDeleteDevice={deleteDevice}
          />
        ) : (
          <>
            <View style={styles.flex}>
              {tab === 'home' ? (
                <HomeScreen
                  config={config}
                  liveDevices={liveDevices}
                  status={status}
                  weather={weather}
                  onOpenDiscovery={openDiscovery}
                  onOpenDevice={(topic) => setDetailTopic(topic)}
                  onToggleDevice={toggleDeviceOptimistic}
                  onRunScene={runScene}
                  onAddScene={() => setSceneModal({ visible: true, scene: null })}
                  onEditScene={(scene) => setSceneModal({ visible: true, scene })}
                  onOpenSettings={() => setTab('settings')}
                />
              ) : tab === 'automation' ? (
                <AutomationScreen
                  config={config}
                  liveDevices={liveDevices}
                  onAddScene={() => setSceneModal({ visible: true, scene: null })}
                  onEditScene={(scene) => setSceneModal({ visible: true, scene })}
                  onRunScene={runScene}
                  onDeleteScene={deleteScene}
                  onAddSchedule={openAddSchedule}
                  onDeleteSchedule={deleteSchedule}
                  onToggleSchedule={toggleSchedule}
                  onAddAutomation={() =>
                    setAutomationModal({ visible: true, rule: null })
                  }
                  onEditAutomation={(rule) =>
                    setAutomationModal({ visible: true, rule })
                  }
                  onDeleteAutomation={deleteAutomation}
                  onToggleAutomation={toggleAutomation}
                  onAddTimer={() => setTimerModalOpen(true)}
                  onCancelTimer={(id) => void cancelTimer(id)}
                />
              ) : (
                <SettingsScreen
                  config={config}
                  status={status}
                  error={mqttError}
                  info={mqttInfo}
                  onSaveBroker={handleSaveBroker}
                  onDisconnect={handleDisconnect}
                  onUpdateHouseName={handleUpdateHouseName}
                  onUpdatePreferences={handleUpdatePreferences}
                  onChangeLocale={handleChangeLocale}
                  onShowQr={() => setQrOpen(true)}
                  onRestoreConfig={handleRestoreConfig}
                  onResetAll={handleResetAll}
                />
              )}
            </View>
            <TabBar
              active={tab}
              onChange={(next) => {
                setTab(next);
                setDetailTopic(null);
              }}
              badge={{
                automation:
                  config.timers.length + config.automations.filter((a) => a.enabled).length,
              }}
            />
          </>
        )}

        {toast ? (
          <View
            pointerEvents="none"
            style={[
              styles.toast,
              { top: insets.top + 8 },
              toast.tone === 'success'
                ? styles.toastSuccess
                : toast.tone === 'error'
                  ? styles.toastError
                  : toast.tone === 'warn'
                    ? styles.toastWarn
                    : styles.toastInfo,
            ]}
          >
            <Text
              style={[
                styles.toastText,
                toast.tone === 'success'
                  ? { color: colors.successText }
                  : toast.tone === 'error'
                    ? { color: colors.dangerText }
                    : toast.tone === 'warn'
                      ? { color: colors.warnText }
                      : { color: colors.text },
              ]}
            >
              {toast.message}
            </Text>
          </View>
        ) : null}

        <DiscoveryModal
          visible={discoveryOpen}
          onClose={() => setDiscoveryOpen(false)}
          status={status}
          needsAuth={needsAuth}
          error={mqttError}
          broker={config.broker}
          pairedTopics={config.devices.map((d) => d.topic)}
          onBrokerChange={(broker) => setConfig((prev) => ({ ...prev, broker }))}
          onConnect={connect}
          onDiscover={discoverDevices}
          onPair={handlePair}
          onOpenAuth={openAuth}
        />

        <AuthModal
          visible={authOpen}
          initialUsername={config.broker.username || defaultUsername}
          loading={status === 'connecting'}
          error={needsAuth ? mqttError : null}
          onSubmit={(username, password) => void handleAuthSubmit(username, password)}
          onClose={() => setAuthOpen(false)}
        />

        <SceneModal
          visible={sceneModal.visible}
          scene={sceneModal.scene}
          devices={config.devices}
          onClose={() => setSceneModal({ visible: false, scene: null })}
          onSave={handleSaveScene}
        />

        <ScheduleModal
          visible={scheduleModal.visible}
          initialDeviceTopic={scheduleModal.deviceTopic}
          devices={config.devices}
          onClose={() => setScheduleModal({ visible: false })}
          onSave={saveSchedule}
        />

        <AutomationModal
          visible={automationModal.visible}
          rule={automationModal.rule}
          devices={config.devices}
          onClose={() => setAutomationModal({ visible: false, rule: null })}
          onSave={saveAutomation}
        />

        <TimerModal
          visible={timerModalOpen}
          devices={config.devices}
          onClose={() => setTimerModalOpen(false)}
          onSave={(data) => {
            void startTimer(data.deviceTopic, data.action, data.minutes).then((ok) => {
              if (ok) setTimerModalOpen(false);
            });
          }}
        />

        <QrModal visible={qrOpen} config={config} onClose={() => setQrOpen(false)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flexRoot: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: radii.input,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    zIndex: 999,
    ...shadows.floating,
    elevation: 20,
  },
  toastInfo: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.borderStrong,
  },
  toastSuccess: {
    backgroundColor: colors.successBg,
    borderColor: colors.success,
  },
  toastWarn: {
    backgroundColor: colors.warnBg,
    borderColor: colors.warn,
  },
  toastError: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
  },
  toastText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
