export const colors = {
  bg: '#000000',
  surface: '#101113',
  surfaceAlt: '#181A1E',
  surfaceHigher: '#23262B',
  border: '#26282C',
  borderStrong: '#3A3E45',
  text: '#F5F6F7',
  muted: '#A1A6AD',
  // Silver is the primary visual accent. Blue is intentionally not part of the palette.
  silverLight: '#FFFFFF',
  silver: '#C9CDD2',
  silverDark: '#8E949C',
  accent: '#C9CDD2',
  accentDark: '#202328',
  success: '#30D158',
  successBg: '#0D2717',
  successText: '#86E8A4',
  danger: '#FF453A',
  dangerBg: '#2B1113',
  dangerText: '#FF9F98',
  warn: '#FFD60A',
  warnBg: '#2A2110',
  warnText: '#FFE38A',
  inputBg: '#0B0C0E',
  onSilver: '#0B0C0E',
  surfaceOn: '#121417',
  borderOn: '#4A4F56',
  successBorder: 'rgba(48, 209, 88, 0.4)',
  dangerBorder: 'rgba(255, 69, 58, 0.4)',
  warnBorder: 'rgba(255, 214, 10, 0.35)',
  silverBorder: 'rgba(201, 205, 210, 0.35)',
  silverSoft: 'rgba(201, 205, 210, 0.07)',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0, 0, 0, 0.8)',
};

/** Silver gradient is reserved for primary buttons, powered-on devices, and total power. */
export const silverGradient = ['#FFFFFF', '#C9CDD2', '#8E949C'] as const;

export const radii = {
  sm: 12,
  md: 16,
  lg: 24,
  xl: 24,
  card: 24,
  input: 16,
  button: 999,
  pill: 999,
};

export const spacing = {
  xxs: 4,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 24,
  xxxl: 32,
};

export const shadows = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  floating: {
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
};
