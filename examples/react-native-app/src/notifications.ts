import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { t } from './i18n';

let configured = false;

export function configureNotifications() {
  if (configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync('smart-home', {
      name: t('app_name'),
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  configureNotifications();
  try {
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) permission = await Notifications.requestPermissionsAsync();
    return Boolean(permission.granted);
  } catch {
    return false;
  }
}

export async function sendLocalNotification(title: string, body: string): Promise<boolean> {
  const allowed = await ensureNotificationPermission();
  if (!allowed) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: { channelId: 'smart-home' },
    });
    return true;
  } catch {
    return false;
  }
}
