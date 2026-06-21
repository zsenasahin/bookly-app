// Bookly Design System — Stitch Premium Literary Palette

export const Colors = {
  // ─── Backgrounds ───────────────────────────────
  background: '#FCFBF8',       // Very clean off-white
  surface: '#FFFFFF',
  surfaceElevated: '#F5F3EF',  // Soft gray/cream for cards
  surfaceHighlight: '#EBE8E3', // Slightly darker for hover/active
  overlay: 'rgba(0,0,0,0.5)',

  // ─── Primary — Deep Forest Green ────────────────
  primary: '#1A3628',          // Very dark, sophisticated green
  primaryLight: '#2C5741',
  primaryDark: '#0D2117',
  primarySurface: '#EBF1ED',   // Light mint/green tint
  primaryMuted: '#385F4C',

  // ─── Secondary / Accents ────────────────────────
  secondary: '#8C313D',        // Muted burgundy
  secondaryLight: '#B04251',
  secondaryDark: '#611E27',
  secondarySurface: '#F7EBEB',

  // ─── Special Cards (Yellow/Gold) ────────────────
  accent: '#E6A845',
  accentLight: '#F5C67A',
  accentDark: '#B87F26',
  accentSurface: '#FDEBB3',    // The yellow box in profile

  // ─── Text ───────────────────────────────────────
  text: '#1C1F1E',             // Almost black
  textSecondary: '#666C68',    // Muted gray-green
  textMuted: '#9CA39F',
  textInverse: '#FCFBF8',
  textOnPrimary: '#FFFFFF',

  // ─── Borders ────────────────────────────────────
  border: '#E8E5DF',
  borderLight: '#F2F0EB',

  // ─── Reading Status ─────────────────────────────
  want_to_read: '#2C5741',
  reading: '#E6A845',
  completed: '#1A3628',
  abandoned: '#8C313D',

  status: {
    want_to_read: '#2C5741',
    reading: '#E6A845',
    completed: '#1A3628',
    abandoned: '#8C313D',
  },

  // ─── UI ─────────────────────────────────────────
  tabBar: '#FFFFFF',
  star: '#E6A845',
  like: '#D64554',
  white: '#FFFFFF',
  black: '#000000',
};

// Dark theme
export const DarkColors = {
  background: '#0D0E0E',
  surface: '#151716',
  surfaceElevated: '#1F2220',
  surfaceHighlight: '#2A2E2C',
  overlay: 'rgba(0,0,0,0.7)',

  primary: '#3A6B52',
  primaryLight: '#528C6E',
  primaryDark: '#1A3628',
  primarySurface: '#192C23',
  primaryMuted: '#487A60',

  secondary: '#B04251',
  secondaryLight: '#D65C6C',
  secondaryDark: '#8C313D',
  secondarySurface: '#3A1E22',

  accent: '#F5C67A',
  accentLight: '#FCE0A6',
  accentDark: '#E6A845',
  accentSurface: '#3A2E1A',

  text: '#F2F5F3',
  textSecondary: '#A0A8A4',
  textMuted: '#747A77',
  textInverse: '#1C1F1E',
  textOnPrimary: '#FFFFFF',

  border: '#2A2E2C',
  borderLight: '#1F2220',

  want_to_read: '#528C6E',
  reading: '#F5C67A',
  completed: '#3A6B52',
  abandoned: '#B04251',

  status: {
    want_to_read: '#528C6E',
    reading: '#F5C67A',
    completed: '#3A6B52',
    abandoned: '#B04251',
  },

  tabBar: '#151716',
  star: '#F5C67A',
  like: '#F06575',
  white: '#FFFFFF',
  black: '#000000',
};

export type Theme = 'dark' | 'light';
export type ThemeColors = typeof Colors;
