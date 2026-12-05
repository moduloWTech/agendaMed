export interface ThemePalette {
  isDark: boolean;
  primary: string;
  secondary: string;
  accent: string;
  success: string;
  alert: string;
  canvas: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  navBg: string;
  navActiveBg: string;
  navActiveText: string;
  navInactiveBg: string;
  navInactiveText: string;
}

export const LIGHT_THEME: ThemePalette = {
  isDark: false,
  primary: '#04273A',
  secondary: '#CBE6EB',
  accent: '#175C7A',
  success: '#059669',
  alert: '#E11D48',
  canvas: '#F4F7FA',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF3F7',
  text: '#04273A',
  textMuted: '#64748B',
  textSubtle: '#94A3B8',
  border: '#E2E8F0',
  navBg: 'rgba(4, 39, 58, 0.96)',
  navActiveBg: '#CBE6EB',
  navActiveText: '#04273A',
  navInactiveBg: 'rgba(255, 255, 255, 0.08)',
  navInactiveText: '#E2E8F0',
};

export const DARK_THEME: ThemePalette = {
  isDark: true,
  primary: '#CBE6EB',
  secondary: '#175C7A',
  accent: '#38BDF8',
  success: '#10B981',
  alert: '#FB7185',
  canvas: '#020617',
  surface: '#0F172A',
  surfaceAlt: '#1E293B',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textSubtle: '#64748B',
  border: '#1E293B',
  navBg: 'rgba(15, 23, 42, 0.96)',
  navActiveBg: '#CBE6EB',
  navActiveText: '#04273A',
  navInactiveBg: 'rgba(255, 255, 255, 0.08)',
  navInactiveText: '#CBD5E1',
};

export function getTheme(dark: boolean): ThemePalette {
  return dark ? DARK_THEME : LIGHT_THEME;
}
