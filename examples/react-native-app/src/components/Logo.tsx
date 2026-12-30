import { useId } from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

/**
 * Oprek brand logo (hex nut, circuit traces, and terminal prompt).
 * Rendered as a vector so the app matches assets/logo-oprek.svg at any size.
 */
export function BrandLogo({ size = 64 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const chrome = `chrome-${uid}`;
  const edge = `edge-${uid}`;
  const bg = `bg-${uid}`;
  const tile = `tile-${uid}`;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      accessibilityRole="image"
      accessibilityLabel="Logo Oprek"
    >
      <Defs>
        <LinearGradient
          id={chrome}
          gradientUnits="userSpaceOnUse"
          x1={130}
          y1={90}
          x2={390}
          y2={430}
        >
          <Stop offset="0" stopColor="#ffffff" />
          <Stop offset="0.38" stopColor="#d5d9df" />
          <Stop offset="0.52" stopColor="#868d98" />
          <Stop offset="0.66" stopColor="#eceff3" />
          <Stop offset="1" stopColor="#8f96a1" />
        </LinearGradient>
        <LinearGradient id={edge} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.7} />
          <Stop offset="0.4" stopColor="#ffffff" stopOpacity={0.06} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0.35} />
        </LinearGradient>
        <RadialGradient id={bg} cx="30%" cy="15%" r="100%">
          <Stop offset="0" stopColor="#2a2e35" />
          <Stop offset="0.6" stopColor="#111317" />
          <Stop offset="1" stopColor="#08090b" />
        </RadialGradient>
        <ClipPath id={tile}>
          <Rect width={512} height={512} rx={116} />
        </ClipPath>
      </Defs>

      <G clipPath={`url(#${tile})`}>
        <Rect width={512} height={512} fill={`url(#${bg})`} />
      </G>
      <Rect
        x={3}
        y={3}
        width={506}
        height={506}
        rx={113}
        fill="none"
        stroke={`url(#${edge})`}
        strokeWidth={3}
      />

      <G
        fill="none"
        stroke={`url(#${chrome})`}
        strokeWidth={10}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M128 196H92L64 168V136" />
        <Path d="M124 256H52" />
        <Path d="M128 316H92L64 344V376" />
        <Circle cx={64} cy={125} r={11} />
        <Circle cx={41} cy={256} r={11} />
        <Circle cx={64} cy={387} r={11} />
      </G>
      <G transform="translate(512, 0) scale(-1, 1)">
        <G
          fill="none"
          stroke={`url(#${chrome})`}
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M128 196H92L64 168V136" />
          <Path d="M124 256H52" />
          <Path d="M128 316H92L64 344V376" />
          <Circle cx={64} cy={125} r={11} />
          <Circle cx={41} cy={256} r={11} />
          <Circle cx={64} cy={387} r={11} />
        </G>
      </G>

      <Path
        d="M256 96L394.6 176L394.6 336L256 416L117.4 336L117.4 176Z"
        fill={`url(#${chrome})`}
        stroke={`url(#${chrome})`}
        strokeWidth={22}
        strokeLinejoin="round"
      />
      <Path
        d="M256 116L377.2 186L377.2 326L256 396L134.8 326L134.8 186Z"
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.75}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Circle cx={256} cy={256} r={96} fill="#0d0f12" stroke="#6f7681" strokeWidth={7} />
      <G
        fill="none"
        stroke={`url(#${chrome})`}
        strokeWidth={20}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M206 222L244 256L206 290" />
        <Path d="M264 292H310" />
      </G>
    </Svg>
  );
}
