// Çevrimiçi Kütüphane Design System - Earthy Tones

export const Colors = {
  // ─── Backgrounds ───────────────────────────────
  background: '#F5F5DC',       // Bej (Beige)
  surface: '#FFFFFF',
  surfaceElevated: '#FAF8F5',  
  surfaceHighlight: '#E8E4D9',
  overlay: 'rgba(0,0,0,0.5)',

  // ─── Primary — Khaki ───────────────────────────
  primary: '#556B2F',          // Haki Yeşili (Khaki)
  primaryLight: '#6B8E23',
  primaryDark: '#3A4B1F',
  primarySurface: '#E8EDDF',   
  primaryMuted: '#9BA986',

  // ─── Secondary / Accents ────────────────────────
  secondary: '#8B7355',        // Kahverengi (Brown)
  secondaryLight: '#A68B6A',
  secondaryDark: '#5E4B35',
  secondarySurface: '#F0EBE1',

  // ─── Accents ────────────────────────────────────
  accent: '#D4AF37',           // Sarı / Altın (Yellow/Gold)
  accentLight: '#E6C762',
  accentDark: '#AA8A29',
  accentSurface: '#F9F5E6',    

  // ─── Text ───────────────────────────────────────
  text: '#3E3222',             // Koyu Kahve
  textSecondary: '#7A6B5D',    
  textMuted: '#B0A396',        
  textInverse: '#FFFFFF',
  textOnPrimary: '#FFFFFF',

  // ─── Borders ────────────────────────────────────
  border: '#D9D2C5',
  borderLight: '#EBE5D9',

  // ─── Reading Status ─────────────────────────────
  want_to_read: '#8B7355',
  reading: '#D4AF37',
  completed: '#556B2F',
  abandoned: '#8C7A6B',

  status: {
    want_to_read: '#8B7355',
    reading: '#D4AF37',
    completed: '#556B2F',
    abandoned: '#8C7A6B',
  },

  // ─── UI ─────────────────────────────────────────
  tabBar: '#FAF8F5',
  star: '#D4AF37',
  like: '#E74C3C',
  white: '#FFFFFF',
  black: '#000000',
};

// Dark theme
export const DarkColors = {
  background: '#2B2620',       // Koyu Kahve
  surface: '#38322B',
  surfaceElevated: '#453E36',
  surfaceHighlight: '#544D44',
  overlay: 'rgba(0,0,0,0.7)',

  primary: '#6B8E23',          // Açık Haki
  primaryLight: '#8FBC8F',
  primaryDark: '#556B2F',
  primarySurface: '#2F3624',
  primaryMuted: '#4F5E3D',

  secondary: '#A68B6A',        // Açık Kahverengi
  secondaryLight: '#C4A98A',
  secondaryDark: '#8B7355',
  secondarySurface: '#453C31',

  accent: '#E6C762',           // Altın
  accentLight: '#F5DE8F',
  accentDark: '#D4AF37',
  accentSurface: '#4D4122',

  text: '#F5F5DC',             // Bej
  textSecondary: '#C4B9A9',
  textMuted: '#8A8175',
  textInverse: '#2B2620',
  textOnPrimary: '#FFFFFF',

  border: '#544D44',
  borderLight: '#453E36',

  want_to_read: '#A68B6A',
  reading: '#E6C762',
  completed: '#6B8E23',
  abandoned: '#8A8175',

  status: {
    want_to_read: '#A68B6A',
    reading: '#E6C762',
    completed: '#6B8E23',
    abandoned: '#8A8175',
  },

  tabBar: '#38322B',
  star: '#E6C762',
  like: '#E74C3C',
  white: '#FFFFFF',
  black: '#000000',
};

export type Theme = 'dark' | 'light';
export type ThemeColors = typeof Colors;
