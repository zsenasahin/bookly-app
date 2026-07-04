// 1000Kitap Inspired Design System

export const Colors = {
  // ─── Backgrounds ───────────────────────────────
  background: '#F5F7FA',       // Light gray background like most social apps
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',  // White cards
  surfaceHighlight: '#F0F2F5',
  overlay: 'rgba(0,0,0,0.5)',

  // ─── Primary — 1K Green ──────────────────
  primary: '#14926C',          // 1K signature green
  primaryLight: '#2AA580',
  primaryDark: '#0F7053',
  primarySurface: '#E8F5F1',   // Very light green for backgrounds
  primaryMuted: '#8ACFB8',

  // ─── Secondary / Accents ────────────────────────
  secondary: '#5C6A7A',        // Slate gray
  secondaryLight: '#8A97A6',
  secondaryDark: '#384452',
  secondarySurface: '#F1F3F6',

  // ─── Accents ────────────────────────────────────
  accent: '#F39C12',           // Orange/Yellow for stars/highlights
  accentLight: '#F8C471',
  accentDark: '#D68910',
  accentSurface: '#FEF5E7',    

  // ─── Text ───────────────────────────────────────
  text: '#1C2126',             // Very dark gray/black
  textSecondary: '#667483',    // Medium gray
  textMuted: '#A0ABB5',        // Light gray
  textInverse: '#FFFFFF',
  textOnPrimary: '#FFFFFF',

  // ─── Borders ────────────────────────────────────
  border: '#E8EAED',
  borderLight: '#F1F3F5',

  // ─── Reading Status ─────────────────────────────
  want_to_read: '#5C6A7A',
  reading: '#F39C12',
  completed: '#14926C',
  abandoned: '#E74C3C',

  status: {
    want_to_read: '#5C6A7A',
    reading: '#F39C12',
    completed: '#14926C',
    abandoned: '#E74C3C',
  },

  // ─── UI ─────────────────────────────────────────
  tabBar: '#FFFFFF',
  star: '#F39C12',
  like: '#E74C3C',
  white: '#FFFFFF',
  black: '#000000',
};

// Dark theme (adapted for green primary)
export const DarkColors = {
  background: '#0D1117',
  surface: '#161B22',
  surfaceElevated: '#21262D',
  surfaceHighlight: '#30363D',
  overlay: 'rgba(0,0,0,0.7)',

  primary: '#2AA580',
  primaryLight: '#3EBF99',
  primaryDark: '#14926C',
  primarySurface: '#122B24',
  primaryMuted: '#1A5C4A',

  secondary: '#8A97A6',
  secondaryLight: '#A3B0BF',
  secondaryDark: '#5C6A7A',
  secondarySurface: '#2D333B',

  accent: '#F8C471',
  accentLight: '#FAD7A1',
  accentDark: '#F39C12',
  accentSurface: '#4A3614',

  text: '#F0F6FC',
  textSecondary: '#8B949E',
  textMuted: '#6E7681',
  textInverse: '#0D1117',
  textOnPrimary: '#FFFFFF',

  border: '#30363D',
  borderLight: '#21262D',

  want_to_read: '#8A97A6',
  reading: '#F8C471',
  completed: '#2AA580',
  abandoned: '#E74C3C',

  status: {
    want_to_read: '#8A97A6',
    reading: '#F8C471',
    completed: '#2AA580',
    abandoned: '#E74C3C',
  },

  tabBar: '#161B22',
  star: '#F8C471',
  like: '#E74C3C',
  white: '#FFFFFF',
  black: '#000000',
};

export type Theme = 'dark' | 'light';
export type ThemeColors = typeof Colors;
