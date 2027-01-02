import { NativeModule, requireNativeModule } from 'expo';

declare class LocalNotificationsModule extends NativeModule<{}> {
  notify(title: string, body: string): Promise<void>;
}

let nativeModule: LocalNotificationsModule | null = null;

try {
  nativeModule = requireNativeModule<LocalNotificationsModule>('LocalNotifications');
} catch {
  // The module is Android-only; other platforms degrade to a no-op.
  nativeModule = null;
}

export default nativeModule;
