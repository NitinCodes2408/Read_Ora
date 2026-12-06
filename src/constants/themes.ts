import { ThemeMode } from '@/types';

export interface AppTheme {
  id: ThemeMode;
  name: string;
  description: string;
  swatch: string;
  isDark: boolean;
  bg: {
    darkest: string;
    background: string;
    surface: string;
    surfaceElevated: string;
    surfaceHighlight: string;
    border: string;
    borderSubtle: string;
    tabBar: string;
    input: string;
  };
  accent: {
    primary: string;
    light: string;
    glow: string;
    border: string;
    deep: string;
    muted: string;
    dark: string;
  };
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
    disabled: string;
    inverse: string;
    accent: string;
  };
  status: {
    success: string;
    successBg: string;
    warning: string;
    warningBg: string;
    error: string;
    errorBg: string;
    info: string;
    infoBg: string;
  };
  overlay: {
    dark: string;
    goldGlow: string;
  };
  reader: {
    bg: string;
    headerBg: string;
    border: string;
    text: string;
    subtext: string;
    accent: string;
    trackBg: string;
  };
}

export const APP_THEMES: Record<ThemeMode, AppTheme> = {
  midnight: {
    id: 'midnight',
    name: 'Deep Midnight Navy',
    description: 'Signature dark navy & gold elegance',
    swatch: '#0B0E14',
    isDark: true,
    bg: {
      darkest: '#080A0F',
      background: '#0B0E14',
      surface: '#131822',
      surfaceElevated: '#1A2130',
      surfaceHighlight: '#222B3D',
      border: '#1F2737',
      borderSubtle: '#171E2B',
      tabBar: '#0E131C',
      input: '#141720',
    },
    accent: {
      primary: '#E5BA58',
      light: '#F3CF7A',
      glow: 'rgba(229, 186, 88, 0.14)',
      border: 'rgba(229, 186, 88, 0.28)',
      deep: '#C59A3D',
      muted: '#967838',
      dark: '#54421C',
    },
    text: {
      primary: '#F8FAFC',
      secondary: '#94A3B8',
      tertiary: '#64748B',
      disabled: '#475569',
      inverse: '#0B0E14',
      accent: '#E5BA58',
    },
    status: {
      success: '#34D399',
      successBg: 'rgba(52, 211, 153, 0.12)',
      warning: '#FBBF24',
      warningBg: 'rgba(251, 191, 36, 0.12)',
      error: '#F87171',
      errorBg: 'rgba(248, 113, 113, 0.12)',
      info: '#60A5FA',
      infoBg: 'rgba(96, 165, 250, 0.12)',
    },
    overlay: {
      dark: 'rgba(5, 7, 11, 0.78)',
      goldGlow: 'rgba(229, 186, 88, 0.08)',
    },
    reader: {
      bg: '#0B0E14',
      headerBg: 'rgba(11, 14, 20, 0.95)',
      border: '#1F2737',
      text: '#F8FAFC',
      subtext: '#94A3B8',
      accent: '#E5BA58',
      trackBg: 'rgba(255, 255, 255, 0.08)',
    },
  },

  obsidian: {
    id: 'obsidian',
    name: 'Pure Obsidian OLED',
    description: 'Pitch-black night contrast for OLED screens',
    swatch: '#000000',
    isDark: true,
    bg: {
      darkest: '#000000',
      background: '#000000',
      surface: '#0E1015',
      surfaceElevated: '#171A22',
      surfaceHighlight: '#222631',
      border: '#20242F',
      borderSubtle: '#151820',
      tabBar: '#07080B',
      input: '#111319',
    },
    accent: {
      primary: '#E5BA58',
      light: '#F3CF7A',
      glow: 'rgba(229, 186, 88, 0.14)',
      border: 'rgba(229, 186, 88, 0.30)',
      deep: '#C59A3D',
      muted: '#967838',
      dark: '#54421C',
    },
    text: {
      primary: '#FFFFFF',
      secondary: '#A1A1AA',
      tertiary: '#71717A',
      disabled: '#52525B',
      inverse: '#000000',
      accent: '#E5BA58',
    },
    status: {
      success: '#34D399',
      successBg: 'rgba(52, 211, 153, 0.12)',
      warning: '#FBBF24',
      warningBg: 'rgba(251, 191, 36, 0.12)',
      error: '#F87171',
      errorBg: 'rgba(248, 113, 113, 0.12)',
      info: '#60A5FA',
      infoBg: 'rgba(96, 165, 250, 0.12)',
    },
    overlay: {
      dark: 'rgba(0, 0, 0, 0.85)',
      goldGlow: 'rgba(229, 186, 88, 0.08)',
    },
    reader: {
      bg: '#000000',
      headerBg: 'rgba(7, 8, 11, 0.96)',
      border: '#20242F',
      text: '#F4F4F5',
      subtext: '#A1A1AA',
      accent: '#E5BA58',
      trackBg: 'rgba(255, 255, 255, 0.10)',
    },
  },

  forest: {
    id: 'forest',
    name: 'Emerald Study',
    description: 'Deep library green with warm brass accents',
    swatch: '#0B1F18',
    isDark: true,
    bg: {
      darkest: '#05100C',
      background: '#081813',
      surface: '#0F241D',
      surfaceElevated: '#173128',
      surfaceHighlight: '#1F3F34',
      border: '#203E33',
      borderSubtle: '#152B23',
      tabBar: '#0B1B15',
      input: '#11271F',
    },
    accent: {
      primary: '#E2B857',
      light: '#F2CF7B',
      glow: 'rgba(226, 184, 87, 0.15)',
      border: 'rgba(226, 184, 87, 0.30)',
      deep: '#BE9438',
      muted: '#967838',
      dark: '#4A3A16',
    },
    text: {
      primary: '#ECFDF5',
      secondary: '#9EBDB0',
      tertiary: '#6E8F81',
      disabled: '#49655A',
      inverse: '#081813',
      accent: '#E2B857',
    },
    status: {
      success: '#4ADE80',
      successBg: 'rgba(74, 222, 128, 0.14)',
      warning: '#FBBF24',
      warningBg: 'rgba(251, 191, 36, 0.14)',
      error: '#FCA5A5',
      errorBg: 'rgba(252, 165, 165, 0.14)',
      info: '#7DD3FC',
      infoBg: 'rgba(125, 211, 252, 0.14)',
    },
    overlay: {
      dark: 'rgba(5, 16, 12, 0.80)',
      goldGlow: 'rgba(226, 184, 87, 0.08)',
    },
    reader: {
      bg: '#081813',
      headerBg: 'rgba(8, 24, 19, 0.96)',
      border: '#203E33',
      text: '#ECFDF5',
      subtext: '#9EBDB0',
      accent: '#E2B857',
      trackBg: 'rgba(236, 253, 245, 0.10)',
    },
  },

  sepia: {
    id: 'sepia',
    name: 'Warm Sepia',
    description: 'Cozy vintage parchment across the app',
    swatch: '#EFE7D3',
    isDark: false,
    bg: {
      darkest: '#DFD2B5',
      background: '#EFE7D3',
      surface: '#F7F1E3',
      surfaceElevated: '#E5DAC0',
      surfaceHighlight: '#DACBB0',
      border: '#D3C3A3',
      borderSubtle: '#E1D5BA',
      tabBar: '#EAE0C8',
      input: '#E6DBC2',
    },
    accent: {
      primary: '#A86F18',
      light: '#C58B2B',
      glow: 'rgba(168, 111, 24, 0.13)',
      border: 'rgba(168, 111, 24, 0.30)',
      deep: '#87570E',
      muted: '#7B5A27',
      dark: '#543A10',
    },
    text: {
      primary: '#2D2319',
      secondary: '#5C4B3B',
      tertiary: '#7D6B58',
      disabled: '#A69684',
      inverse: '#FFFDF9',
      accent: '#9A6312',
    },
    status: {
      success: '#15803D',
      successBg: 'rgba(21, 128, 61, 0.12)',
      warning: '#B45309',
      warningBg: 'rgba(180, 83, 9, 0.12)',
      error: '#B91C1C',
      errorBg: 'rgba(185, 28, 28, 0.12)',
      info: '#1D4ED8',
      infoBg: 'rgba(29, 78, 216, 0.12)',
    },
    overlay: {
      dark: 'rgba(45, 35, 25, 0.55)',
      goldGlow: 'rgba(168, 111, 24, 0.08)',
    },
    reader: {
      bg: '#EFE7D3',
      headerBg: 'rgba(239, 231, 211, 0.96)',
      border: 'rgba(168, 111, 24, 0.25)',
      text: '#2D2319',
      subtext: '#6D5B4B',
      accent: '#A86F18',
      trackBg: 'rgba(45, 35, 25, 0.12)',
    },
  },

  ivory: {
    id: 'ivory',
    name: 'Warm Ivory Light',
    description: 'Crisp sunlit daylight reading interface',
    swatch: '#FAF6EE',
    isDark: false,
    bg: {
      darkest: '#ECE5D7',
      background: '#FAF6EE',
      surface: '#FFFFFF',
      surfaceElevated: '#F2ECE0',
      surfaceHighlight: '#E9E1D2',
      border: '#E5DDD0',
      borderSubtle: '#EFE8DB',
      tabBar: '#F5EFE3',
      input: '#EFE9DC',
    },
    accent: {
      primary: '#B37D1E',
      light: '#CF9732',
      glow: 'rgba(179, 125, 30, 0.12)',
      border: 'rgba(179, 125, 30, 0.28)',
      deep: '#8F6112',
      muted: '#7D602B',
      dark: '#4E3912',
    },
    text: {
      primary: '#1C1917',
      secondary: '#57534E',
      tertiary: '#78716C',
      disabled: '#A8A29E',
      inverse: '#FFFFFF',
      accent: '#A36F15',
    },
    status: {
      success: '#047857',
      successBg: 'rgba(4, 120, 87, 0.10)',
      warning: '#B45309',
      warningBg: 'rgba(180, 83, 9, 0.10)',
      error: '#DC2626',
      errorBg: 'rgba(220, 38, 38, 0.10)',
      info: '#2563EB',
      infoBg: 'rgba(37, 99, 235, 0.10)',
    },
    overlay: {
      dark: 'rgba(28, 25, 23, 0.50)',
      goldGlow: 'rgba(179, 125, 30, 0.08)',
    },
    reader: {
      bg: '#FAF6EE',
      headerBg: 'rgba(250, 246, 238, 0.96)',
      border: 'rgba(232, 224, 208, 0.9)',
      text: '#1C1917',
      subtext: '#57534E',
      accent: '#B37D1E',
      trackBg: 'rgba(28, 25, 23, 0.08)',
    },
  },
};

export const THEME_LIST: AppTheme[] = [
  APP_THEMES.midnight,
  APP_THEMES.obsidian,
  APP_THEMES.forest,
  APP_THEMES.sepia,
  APP_THEMES.ivory,
];

export function getAppTheme(mode?: ThemeMode | string): AppTheme {
  if (mode && mode in APP_THEMES) {
    return APP_THEMES[mode as ThemeMode];
  }
  return APP_THEMES.midnight;
}

