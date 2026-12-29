import {
  AirVent,
  Clapperboard,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  DoorClosed,
  House,
  Lamp,
  Lightbulb,
  Moon,
  PartyPopper,
  Plug,
  RadioTower,
  Snowflake,
  Sofa,
  Sun,
  ToggleLeft,
  Tv,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { colors } from './theme';
import type { DeviceIconKey } from './types';
import type { WeatherIconKind } from './weather';

/**
 * Scene emoji remain the persisted key so older saved scenes keep working,
 * but every scene is rendered with a Lucide icon.
 */
export const sceneIcons: Record<string, LucideIcon> = {
  '🌙': Moon,
  '☀️': Sun,
  '🎬': Clapperboard,
  '🎉': PartyPopper,
  '🏠': House,
  '🚪': DoorClosed,
  '❄️': Snowflake,
  '💡': Lightbulb,
  '🛋️': Sofa,
  '⚡': Zap,
};

export const SCENE_ICON_KEYS = Object.keys(sceneIcons);

export function getSceneIcon(emoji: string): LucideIcon {
  return sceneIcons[emoji] ?? Clapperboard;
}

export function SceneGlyph({
  emoji,
  size = 20,
  color = colors.text,
  strokeWidth = 1.9,
}: {
  emoji: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const Icon = getSceneIcon(emoji);
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}

export const deviceIcons: Record<DeviceIconKey, LucideIcon> = {
  switch: ToggleLeft,
  plug: Plug,
  light: Lamp,
  freezer: Snowflake,
  ac: AirVent,
  tv: Tv,
  sensor: RadioTower,
  other: House,
};

export function getDeviceIcon(icon: DeviceIconKey): LucideIcon {
  return deviceIcons[icon] ?? Plug;
}

export function DeviceGlyph({
  icon,
  size = 22,
  color = colors.text,
  strokeWidth = 1.9,
}: {
  icon: DeviceIconKey;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const Icon = getDeviceIcon(icon);
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}

export function DeviceIcon({ icon, size = 20, color = colors.text }: { icon: DeviceIconKey; size?: number; color?: string }) {
  return <DeviceGlyph icon={icon} size={size} color={color} />;
}

export const weatherIcons: Record<WeatherIconKind, LucideIcon> = {
  sun: Sun,
  moon: Moon,
  cloud: Cloud,
  'partly-cloudy-day': CloudSun,
  'partly-cloudy-night': CloudMoon,
  rain: CloudRain,
  drizzle: CloudDrizzle,
  snow: CloudSnow,
  storm: CloudLightning,
  fog: CloudFog,
};

export function WeatherGlyph({
  kind,
  size = 18,
  color = colors.muted,
}: {
  kind: WeatherIconKind;
  size?: number;
  color?: string;
}) {
  const Icon = weatherIcons[kind] ?? Cloud;
  return <Icon size={size} color={color} strokeWidth={2} />;
}
