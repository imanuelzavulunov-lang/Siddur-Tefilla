export type AppTheme =
  | 'classic'
  | 'blue-white'
  | 'antique'
  | 'pomegranate'
  | 'dark'
  | 'sepia'
  | 'techelet'
  | 'bordeaux'
  | 'oled';

export interface ThemeConfig {
  id: AppTheme;
  name: string;
  subtitle: string;
  bg: string;
  text: string;
  secondaryText: string;
  cardBg: string;
  cardBorder: string;
  activeBg: string;
  activeText: string;
  accent: string;
  bottomBarBg: string;
  bottomBarBorder: string;
  bottomBarText: string;
  centerBtnBg: string;
  centerBtnIcon: string;
  isDark: boolean;
  statusBarStyle: 'default' | 'black-translucent';
}

export const SELECTABLE_LIGHT_THEMES: AppTheme[] = [
  'classic',
  'blue-white',
  'antique',
  'pomegranate'
];

export const THEME_CONFIGS: Record<AppTheme, ThemeConfig> = {
  classic: {
    id: 'classic',
    name: 'בהיר קלאסי',
    subtitle: 'פנינה וזהב מסורתי',
    bg: '#FAF9F6',
    text: '#1E2337',
    secondaryText: '#7A7468',
    cardBg: '#FFFFFF',
    cardBorder: '#EAE3D2',
    activeBg: '#192238',
    activeText: '#FFFFFF',
    accent: '#C5A059',
    bottomBarBg: '#FAF8F5',
    bottomBarBorder: '#EAE3D2',
    bottomBarText: '#192238',
    centerBtnBg: '#192238',
    centerBtnIcon: '#D4AF37',
    isDark: false,
    statusBarStyle: 'default'
  },
  'blue-white': {
    id: 'blue-white',
    name: 'כחול לבן',
    subtitle: 'לבן פורצלן ותכלת טלית מלכותית',
    bg: '#F7F9FC',
    text: '#13264A',
    secondaryText: '#5A7194',
    cardBg: '#FFFFFF',
    cardBorder: '#D5E0EE',
    activeBg: '#163A70',
    activeText: '#FFFFFF',
    accent: '#1B4985',
    bottomBarBg: '#FFFFFF',
    bottomBarBorder: '#D5E0EE',
    bottomBarText: '#13264A',
    centerBtnBg: '#163A70',
    centerBtnIcon: '#FFFFFF',
    isDark: false,
    statusBarStyle: 'default'
  },
  antique: {
    id: 'antique',
    name: 'עתיק',
    subtitle: 'קלף חם ונוסח ספר מסורתי',
    bg: '#EFE6D5',
    text: '#2C221E',
    secondaryText: '#6E5D4F',
    cardBg: '#DFD1B8',
    cardBorder: '#CBB898',
    activeBg: '#C5A368',
    activeText: '#2C221E',
    accent: '#6B241B',
    bottomBarBg: '#6B241B',
    bottomBarBorder: '#521A13',
    bottomBarText: '#F5EFE6',
    centerBtnBg: '#2C221E',
    centerBtnIcon: '#D4AF37',
    isDark: false,
    statusBarStyle: 'default'
  },
  pomegranate: {
    id: 'pomegranate',
    name: 'אדום בורדו',
    subtitle: 'רימון יין ושמנת חגיגית',
    bg: '#FCF6F5',
    text: '#4A1521',
    secondaryText: '#805E65',
    cardBg: '#F2E3E3',
    cardBorder: '#E2C9C9',
    activeBg: '#4A1521',
    activeText: '#FFFFFF',
    accent: '#8B0000',
    bottomBarBg: '#4A1521',
    bottomBarBorder: '#682534',
    bottomBarText: '#F5EFE6',
    centerBtnBg: '#320A13',
    centerBtnIcon: '#E6BE64',
    isDark: false,
    statusBarStyle: 'default'
  },
  dark: {
    id: 'dark',
    name: 'כחול לילה',
    subtitle: 'נייבי עמוק ויוקרתי',
    bg: '#12151E',
    text: '#EDE8DE',
    secondaryText: '#A8A29E',
    cardBg: '#181B26',
    cardBorder: '#292E42',
    activeBg: '#D4AF37',
    activeText: '#000000',
    accent: '#D4AF37',
    bottomBarBg: '#12151E',
    bottomBarBorder: '#292524',
    bottomBarText: '#FAF8F5',
    centerBtnBg: '#1E2337',
    centerBtnIcon: '#D4AF37',
    isDark: true,
    statusBarStyle: 'black-translucent'
  },
  sepia: {
    id: 'sepia',
    name: 'קלף עתיק',
    subtitle: 'ספיה חם ונעים לקריאה',
    bg: '#F4EBD9',
    text: '#2C1E11',
    secondaryText: '#7A664D',
    cardBg: '#FBF6EB',
    cardBorder: '#DDD0B8',
    activeBg: '#B8860B',
    activeText: '#FFFFFF',
    accent: '#B8860B',
    bottomBarBg: '#F4EBD9',
    bottomBarBorder: '#DDD0B8',
    bottomBarText: '#2C1E11',
    centerBtnBg: '#2C1E11',
    centerBtnIcon: '#D4AF37',
    isDark: false,
    statusBarStyle: 'default'
  },
  bordeaux: {
    id: 'bordeaux',
    name: 'בורדו מלכותי',
    subtitle: 'קטיפת יין עמוקה וזהב',
    bg: '#1A0C13',
    text: '#F6ECE8',
    secondaryText: '#D9B575',
    cardBg: '#24121B',
    cardBorder: '#422232',
    activeBg: '#E6BE64',
    activeText: '#1A0C13',
    accent: '#E6BE64',
    bottomBarBg: '#1A0C13',
    bottomBarBorder: '#381B2A',
    bottomBarText: '#F6ECE8',
    centerBtnBg: '#28131F',
    centerBtnIcon: '#D4AF37',
    isDark: true,
    statusBarStyle: 'black-translucent'
  },
  techelet: {
    id: 'techelet',
    name: 'תכלת שמיים',
    subtitle: 'תכלת בהירה ומרגיעה לתפילה',
    bg: '#F0F5FA',
    text: '#142334',
    secondaryText: '#58738D',
    cardBg: '#FFFFFF',
    cardBorder: '#D2DFEC',
    activeBg: '#29689E',
    activeText: '#FFFFFF',
    accent: '#29689E',
    bottomBarBg: '#F0F5FA',
    bottomBarBorder: '#D2DFEC',
    bottomBarText: '#142334',
    centerBtnBg: '#19334E',
    centerBtnIcon: '#D4AF37',
    isDark: false,
    statusBarStyle: 'default'
  },
  oled: {
    id: 'oled',
    name: 'שחור עמוק',
    subtitle: 'OLED חסכוני וניגודיות חדה',
    bg: '#000000',
    text: '#F5F5F5',
    secondaryText: '#A0A0A0',
    cardBg: '#0D0E12',
    cardBorder: '#22242D',
    activeBg: '#E5B83A',
    activeText: '#000000',
    accent: '#E5B83A',
    bottomBarBg: '#000000',
    bottomBarBorder: '#1A1B22',
    bottomBarText: '#F5F5F5',
    centerBtnBg: '#000000',
    centerBtnIcon: '#D4AF37',
    isDark: true,
    statusBarStyle: 'black-translucent'
  }
};
