import { PermissionsAndroid, Platform } from 'react-native';
import LocalNotifications from '../modules/local-notifications';

let configured = false;

/**
 * Local notifications are delivered by a small FOSS Android module built on
 * NotificationManager/NotificationChannel, with no Firebase or Google Play Services.
 * The channel itself is created lazily by the native module on first delivery.
 */
export function configureNotifications() {
  if (configured) return;
  configured = true;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  configureNotifications();
  if (Platform.OS !== 'android') return false;
  try {
    if (typeof Platform.Version !== 'number' || Platform.Version < 33) return true;
    const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
    if (await PermissionsAndroid.check(permission)) return true;
    const result = await PermissionsAndroid.request(permission);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export async function sendLocalNotification(title: string, body: string): Promise<boolean> {
  const allowed = await ensureNotificationPermission();
  if (!allowed || !LocalNotifications) return false;
  try {
    await LocalNotifications.notify(title, body);
    return true;
  } catch {
    return false;
  }
}
