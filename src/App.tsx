/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useLayoutEffect, useState, useCallback, useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAndroidExperience } from './hooks/useAndroidExperience';
import { MINCHA_DATA, ARVIT_DATA, PrayerData, PrayerType } from './data/prayers';
import {
  SHACHAR_DATA,
  BIRKAT_HAMAZON_DATA,
  KRIAT_SHEMA_AL_HAMITA_DATA,
  TEFILAT_HADERECH_DATA
} from './data/extraPrayers';
import {
  BIRKAT_HALEVANA_DATA,
  TIKKUN_HAKLALI_DATA,
  IGGERET_HARAMBAN_DATA
} from './data/specialPrayers';
import { SideMenuDrawer } from './components/SideMenuDrawer';
import { DesktopSidebar } from './components/DesktopSidebar';
import {
  getHebrewDateInfo,
  FormattedDateInfo,
  formatGregorianDateHe,
  getHebrewDayName,
  getHebrewDayNumber,
  getHebrewYearNumber,
  isHebrewRoshChodesh,
  getJerusalemTime,
  stripAllNikud
} from './utils/hebrewDate';
import {
  fetchZmanim,
  ZmanimTimes,
  NETANYA_COORDS,
  calculateLocalZmanim,
  isMotzaeiShabbatWindow,
  getAutoThemeWindow,
  getAutoPrayerWindow,
  isPastTzeitHaKochavim
} from './utils/zmanim';
import {
  getDeviceGeolocation,
  fetchLocationByIP,
  setCachedElevation,
  setCachedTimeZone,
  getLocationTimeZone
} from './utils/location';
import { calculateHalachicState, HalachicState } from './utils/halachicEngine';
import { buildDynamicPrayer, buildDynamicBirkatHaMazon, buildDynamicBedtimeShema } from './utils/prayerBuilder';
import { buildSefiratHaOmerSection } from './utils/sefiratHaOmer';
import { buildChanukahCandlesSection, buildChanukahCandlesPrayerData } from './utils/chanukahCandles';
import { TopHeader } from './components/TopHeader';
import { NavigationToggle } from './components/NavigationToggle';
import { PrayerReader, TextSize, SiddurFont, LineSpacing } from './components/PrayerReader';
import { BottomActionBar } from './components/BottomActionBar';
import { ScrollButton } from './components/ScrollButton';
import { ZmanimModal } from './components/ZmanimModal';
import { DisplaySettingsModal } from './components/DisplaySettingsModal';
import { AppTheme, THEME_CONFIGS } from './types/theme';
import {
  SpecialTimesData,
  fetchSpecialTimes,
  calculateShabbatTimes,
  buildFastsList,
  buildHolidaysList
} from './utils/specialTimes';

const getPreferredLightTheme = (): AppTheme => {
  try {
    const lastLight = localStorage.getItem('siddur_last_light_theme') as AppTheme | null;
    if (lastLight && THEME_CONFIGS[lastLight] && !THEME_CONFIGS[lastLight].isDark) {
      return lastLight;
    }
  } catch {
    // Safe fallback
  }
  return 'classic';
};

const IS_FIRST_SITE_VISIT = (() => {
  try {
    const hasVisited = localStorage.getItem('siddur_first_visit_shown');
    if (!hasVisited) {
      localStorage.setItem('siddur_first_visit_shown', 'true');
      return true;
    }
    return false;
  } catch {
    return false;
  }
})();

export default function App() {
  // User location & coordinates - Initialize from saved preferences or Netanya
  const [coords, setCoords] = useState<{
    lat: number;
    lng: number;
    name: string;
    isGps?: boolean;
    elevation?: number;
    timeZone?: string;
  }>(() => {
    try {
      const saved = localStorage.getItem('siddur_user_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && parsed.name) {
          return parsed;
        }
      }
    } catch {
      // Safe fallback
    }
    return {
      lat: NETANYA_COORDS.latitude,
      lng: NETANYA_COORDS.longitude,
      name: NETANYA_COORDS.name,
      isGps: false,
      elevation: 28,
      timeZone: 'Asia/Jerusalem'
    };
  });

  // Halachic Times (Zmanim)
  const [zmanim, setZmanim] = useState<ZmanimTimes>(() =>
    calculateLocalZmanim(coords.lat, coords.lng, new Date(), coords.name, coords.isGps, {
      elevation: coords.elevation,
      timeZone: coords.timeZone
    })
  );

  // Active prayer by time of day on open/return:
  // Alot -> Sof Zman Tfilla (GRA): Birkat HaShachar ('shachar')
  // Sof Zman Tfilla (GRA) -> Tzeit: Mincha ('mincha')
  // Tzeit -> 23:00: Arvit ('arvit')
  // 23:00 -> Alot: Kriat Shema Al HaMita ('kriat_shema')
  const initialAutoPrayerRef = useRef<ReturnType<typeof getAutoPrayerWindow> | null>(null);
  if (!initialAutoPrayerRef.current) {
    initialAutoPrayerRef.current = getAutoPrayerWindow(new Date(), zmanim);
  }
  const lastAutoPrayerWindowRef = useRef<string>(initialAutoPrayerRef.current.windowId);

  const [currentPrayer, setCurrentPrayer] = useState<PrayerType>(
    () => initialAutoPrayerRef.current?.prayer ?? 'mincha'
  );

  const [isAutoTheme, setIsAutoTheme] = useState<boolean>(() => {
    try {
      return localStorage.getItem('siddur_auto_theme') !== 'false';
    } catch {
      return true;
    }
  });

  const [currentTheme, setCurrentTheme] = useState<AppTheme>(() => {
    try {
      localStorage.removeItem('siddur_theme_user_manual');
      const autoThemeEnabled = localStorage.getItem('siddur_auto_theme') !== 'false';
      const saved = localStorage.getItem('siddur_theme') as AppTheme | null;
      if (!autoThemeEnabled) {
        if (saved && THEME_CONFIGS[saved]) {
          return saved;
        }
        return getPreferredLightTheme();
      }
      const win = getAutoThemeWindow(new Date(), zmanim);
      const overrideWin = localStorage.getItem('siddur_theme_override_window');
      if (overrideWin === win.windowId) {
        if (saved && THEME_CONFIGS[saved]) {
          return saved;
        }
      } else if (overrideWin) {
        localStorage.removeItem('siddur_theme_override_window');
      }
      if (win.isNight) {
        if (saved && THEME_CONFIGS[saved]?.isDark) {
          return saved;
        }
        return 'dark';
      }
      return getPreferredLightTheme();
    } catch {
      return 'classic';
    }
  });

  const isDarkMode = THEME_CONFIGS[currentTheme]?.isDark ?? false;

  // Display & Typography defaults requested by user:
  // Font: Frank Ruhl (פרנק)
  // Text Size: Small (קטן)
  // Line Spacing: Tight (צפוף)
  const [selectedFont, setSelectedFont] = useState<SiddurFont>('frank-ruhl');
  const [textSize, setTextSize] = useState<TextSize>('small');
  const [lineSpacing, setLineSpacing] = useState<LineSpacing>('tight');

  const coordsRef = useRef(coords);
  coordsRef.current = coords;
  const zmanimRef = useRef(zmanim);
  zmanimRef.current = zmanim;
  const currentThemeRef = useRef(currentTheme);
  currentThemeRef.current = currentTheme;

  const activeViewTransitionRef = useRef<{ finished: Promise<void>; skipTransition?: () => void } | null>(null);
  const isViewTransitionActiveRef = useRef<boolean>(false);

  const runThemeChange = useCallback((nextTheme: AppTheme) => {
    const root = document.documentElement;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const docWithVT = document as Document & {
      startViewTransition?: (callback: () => void) => {
        finished: Promise<void>;
        skipTransition?: () => void;
      };
    };

    if (!prefersReducedMotion && typeof docWithVT.startViewTransition === 'function') {
      try {
        activeViewTransitionRef.current?.skipTransition?.();
      } catch {
        // Safe ignore
      }

      isViewTransitionActiveRef.current = true;
      root.classList.add('theme-switching');

      try {
        const transition = docWithVT.startViewTransition(() => {
          flushSync(() => {
            setCurrentTheme(nextTheme);
          });
        });
        activeViewTransitionRef.current = transition;
        transition.finished
          .catch(() => {
            // Safe ignore if interrupted by rapid theme click
          })
          .finally(() => {
            if (activeViewTransitionRef.current === transition) {
              activeViewTransitionRef.current = null;
            }
            isViewTransitionActiveRef.current = false;
            root.classList.remove('theme-switching');
          });
        return;
      } catch {
        isViewTransitionActiveRef.current = false;
      }
    }

    // Fallback for browsers without View Transitions API: atomic paint + gentle opacity dissolve
    root.classList.add('theme-switching');
    const appShell = document.getElementById('root');
    if (!prefersReducedMotion && appShell && typeof appShell.animate === 'function') {
      appShell.animate(
        [{ opacity: 0.72 }, { opacity: 1 }],
        { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }
    setCurrentTheme(nextTheme);
  }, []);

  const handleSelectTheme = useCallback((themeId: AppTheme) => {
    const config = THEME_CONFIGS[themeId];
    if (!config) return;
    const win = getAutoThemeWindow(new Date(), zmanim);

    runThemeChange(themeId);
    try {
      localStorage.setItem('siddur_theme', themeId);
      localStorage.setItem('siddur_dark_mode', String(config.isDark));
      if (isAutoTheme) {
        localStorage.setItem('siddur_theme_override_window', win.windowId);
      } else {
        localStorage.removeItem('siddur_theme_override_window');
      }
      localStorage.removeItem('siddur_theme_user_manual');
      if (!config.isDark) {
        localStorage.setItem('siddur_last_light_theme', themeId);
      }
    } catch {
      // Safe fallback
    }
  }, [zmanim, runThemeChange, isAutoTheme]);

  const handleToggleDarkMode = useCallback(() => {
    const currentlyDark = THEME_CONFIGS[currentTheme]?.isDark ?? false;
    const nextTheme: AppTheme = currentlyDark ? getPreferredLightTheme() : 'dark';
    const nextIsDark = THEME_CONFIGS[nextTheme].isDark;
    const win = getAutoThemeWindow(new Date(), zmanim);

    runThemeChange(nextTheme);
    try {
      localStorage.setItem('siddur_theme', nextTheme);
      localStorage.setItem('siddur_dark_mode', String(nextIsDark));
      if (isAutoTheme) {
        localStorage.setItem('siddur_theme_override_window', win.windowId);
      } else {
        localStorage.removeItem('siddur_theme_override_window');
      }
      localStorage.removeItem('siddur_theme_user_manual');
    } catch {
      // Safe fallback
    }
  }, [currentTheme, zmanim, runThemeChange, isAutoTheme]);

  const handleToggleAutoTheme = useCallback(() => {
    setIsAutoTheme((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('siddur_auto_theme', String(next));
        if (next) {
          localStorage.removeItem('siddur_theme_override_window');
        } else {
          const activeTheme = currentThemeRef.current;
          const activeConfig = THEME_CONFIGS[activeTheme];
          localStorage.setItem('siddur_theme', activeTheme);
          localStorage.setItem('siddur_dark_mode', String(activeConfig?.isDark ?? false));
          if (activeConfig && !activeConfig.isDark) {
            localStorage.setItem('siddur_last_light_theme', activeTheme);
          }
          localStorage.removeItem('siddur_theme_override_window');
        }
      } catch {
        // Safe fallback
      }
      return next;
    });
  }, []);

  const prevThemeRef = useRef<AppTheme>(currentTheme);

  // Synchronize active theme atomically before paint (zero staggered transition flicker)
  useLayoutEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const activeConfig = THEME_CONFIGS[currentTheme] || THEME_CONFIGS.classic;
    const bgColor = activeConfig.bg;
    const textColor = activeConfig.text;

    const isThemeChange = prevThemeRef.current !== currentTheme;
    prevThemeRef.current = currentTheme;

    if (isThemeChange) {
      root.classList.add('theme-switching');
    }

    root.setAttribute('data-theme', currentTheme);
    root.style.backgroundColor = bgColor;
    body.style.backgroundColor = bgColor;
    body.style.color = textColor;

    if (activeConfig.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Dynamic theme-color meta update for mobile status bar, browser header & PWA window frame
    const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
    themeMetas.forEach((meta) => {
      meta.setAttribute('content', bgColor);
    });

    // Apple mobile status bar style
    const appleStatusBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (appleStatusBar && appleStatusBar.getAttribute('content') !== activeConfig.statusBarStyle) {
      appleStatusBar.setAttribute('content', activeConfig.statusBarStyle);
    }

    if ((isThemeChange || root.classList.contains('theme-switching')) && !isViewTransitionActiveRef.current) {
      void root.offsetHeight;
      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          root.classList.remove('theme-switching');
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        root.classList.remove('theme-switching');
      };
    }
  }, [currentTheme]);

  // Special times for Shabbat, Fasts, and Holidays
  const [specialTimes, setSpecialTimes] = useState<SpecialTimesData | undefined>(() => {
    try {
      const now = new Date();
      return {
        shabbat: calculateShabbatTimes(NETANYA_COORDS.latitude, NETANYA_COORDS.longitude, NETANYA_COORDS.name, now),
        fasts: buildFastsList(NETANYA_COORDS.latitude, NETANYA_COORDS.longitude, NETANYA_COORDS.name, now),
        holidays: buildHolidaysList(NETANYA_COORDS.latitude, NETANYA_COORDS.longitude, NETANYA_COORDS.name, now),
        lastUpdated: now
      };
    } catch {
      return undefined;
    }
  });

  // "Smart Mode" (מצב חכם) Master Toggle:
  // When ON: Dynamic halachic engine computes Birkat HaShanim, Ya'aleh VeYavo,
  // Aseret Yemei Teshuva, Al HaNissim, Tachanun omission, etc.
  // When OFF (Default): Reverts to traditional static text where additions exist inline
  // in the text, and only 'Barkhi Nafshi' in Arvit is conditionally loaded on Rosh Chodesh.
  // Per user directive, the default is FALSE (turned off).
  const [isSmartMode, setIsSmartMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('siddur_smart_mode') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSmartMode = useCallback(() => {
    setIsSmartMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('siddur_smart_mode', String(next));
      } catch {
        // Safe fallback
      }
      return next;
    });
  }, []);

  const handleEnableSmartMode = useCallback(() => {
    setIsSmartMode(true);
    try {
      localStorage.setItem('siddur_smart_mode', 'true');
    } catch {
      // Safe fallback
    }
  }, []);

  // Modals
  const [isZmanimOpen, setIsZmanimOpen] = useState<boolean>(false);
  const [isDisplaySettingsOpen, setIsDisplaySettingsOpen] = useState<boolean>(false);
  const [isSideMenuOpen, setIsSideMenuOpen] = useState<boolean>(
    () => IS_FIRST_SITE_VISIT && (typeof window === 'undefined' || window.innerWidth < 1024)
  );

  // First-visit Smart Mode recommendation callout (after 10 seconds on site)
  const [isSmartModeTipDismissed, setIsSmartModeTipDismissed] = useState<boolean>(() => {
    if (!IS_FIRST_SITE_VISIT) return true;
    try {
      return localStorage.getItem('siddur_smart_mode_tip_dismissed') === 'true';
    } catch {
      return true;
    }
  });
  const [hasSmartTipDelayElapsed, setHasSmartTipDelayElapsed] = useState<boolean>(false);

  const dismissSmartModeTip = useCallback(() => {
    setIsSmartModeTipDismissed(true);
    try {
      localStorage.setItem('siddur_smart_mode_tip_dismissed', 'true');
    } catch {
      // Safe fallback
    }
  }, []);

  useEffect(() => {
    if (!IS_FIRST_SITE_VISIT) return;
    if (isSmartMode) {
      if (!isSmartModeTipDismissed) {
        dismissSmartModeTip();
      }
      return;
    }
    if (isSmartModeTipDismissed) return;

    const timerId = window.setTimeout(() => {
      setHasSmartTipDelayElapsed(true);
    }, 10000);

    return () => window.clearTimeout(timerId);
  }, [isSmartMode, isSmartModeTipDismissed, dismissSmartModeTip]);

  const showSmartModeTip =
    hasSmartTipDelayElapsed &&
    !isSmartMode &&
    !isSmartModeTipDismissed &&
    !isSideMenuOpen &&
    !isDisplaySettingsOpen &&
    !isZmanimOpen;

  useEffect(() => {
    if (showSmartModeTip) {
      try {
        localStorage.setItem('siddur_smart_mode_tip_dismissed', 'true');
      } catch {
        // Safe fallback
      }
    }
  }, [showSmartModeTip]);

  // Android native-style double-back / side-swipe exit & conditional PWA fullscreen
  const isSideMenuOpenRef = useRef(isSideMenuOpen);
  isSideMenuOpenRef.current = isSideMenuOpen;
  const isZmanimOpenRef = useRef(isZmanimOpen);
  isZmanimOpenRef.current = isZmanimOpen;
  const isDisplaySettingsOpenRef = useRef(isDisplaySettingsOpen);
  isDisplaySettingsOpenRef.current = isDisplaySettingsOpen;
  const showSmartModeTipRef = useRef(showSmartModeTip);
  showSmartModeTipRef.current = showSmartModeTip;

  const sideMenuBackRef = useRef<(() => boolean) | null>(null);
  const zmanimBackRef = useRef<(() => boolean) | null>(null);

  const handleInternalBack = useCallback(() => {
    if (isSideMenuOpenRef.current) {
      if (!sideMenuBackRef.current?.()) {
        setIsSideMenuOpen(false);
      }
      return true;
    }
    if (isZmanimOpenRef.current) {
      if (!zmanimBackRef.current?.()) {
        setIsZmanimOpen(false);
      }
      return true;
    }
    if (isDisplaySettingsOpenRef.current) {
      setIsDisplaySettingsOpen(false);
      return true;
    }
    if (showSmartModeTipRef.current) {
      dismissSmartModeTip();
      return true;
    }
    return false;
  }, [dismissSmartModeTip]);

  const { showExitToast, resetExitToastAndReArm } = useAndroidExperience({
    onInternalBack: handleInternalBack,
    exitConfirmWindowMs: 2000
  });

  useEffect(() => {
    if (isSideMenuOpen || isZmanimOpen || isDisplaySettingsOpen) {
      resetExitToastAndReArm();
    }
  }, [isSideMenuOpen, isZmanimOpen, isDisplaySettingsOpen, resetExitToastAndReArm]);

  const [isLoadingLocation, setIsLoadingLocation] = useState<boolean>(false);
  const [locationMessage, setLocationMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
    actionUrl?: string;
    actionLabel?: string;
  } | null>(null);

  const [showNumericHebrewYear, setShowNumericHebrewYear] = useState<boolean>(false);
  const handleToggleNumericHebrewYear = useCallback(() => {
    setShowNumericHebrewYear((prev) => !prev);
  }, []);

  // Hebrew Date info (with automatic Hebrew day number & Rosh Chodesh status)
  const [dateInfo, setDateInfo] = useState<FormattedDateInfo>(() => {
    const now = new Date();
    const jt = getJerusalemTime(now);
    const isNightNow = jt.hours >= 18 || jt.hours < 5.5;
    const target = new Date(now);
    if (isNightNow && jt.hours >= 17) {
      target.setDate(target.getDate() + 1);
    }
    const day = getHebrewDayNumber(target);
    const year = getHebrewYearNumber(target);
    let initialHebrew = 'ז׳ בחשון תשפ״ז';
    try {
      const formatter = new Intl.DateTimeFormat('he-u-ca-hebrew', {
        timeZone: 'Asia/Jerusalem',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      initialHebrew = stripAllNikud(formatter.format(target));
    } catch {
      // fallback
    }

    return {
      dayName: getHebrewDayName(now),
      hebrewDate: initialHebrew,
      gregorianDate: formatGregorianDateHe(now),
      hebrewDay: day,
      hebrewYear: year,
      isRoshChodesh: day === 30 || (day === 1 && !initialHebrew.includes('תשרי'))
    };
  });

  // מעבר אוטומטי רציף (גם בזמן שהמשתמש נמצא באתר/אפליקציה):
  // מצב כהה משעה 21:00 ועד עלות השחר, ומצב בהיר מעלות השחר ועד שעה 21:00.
  // שינוי ידני של המשתמש נשמר לחלון הנוכחי (יום או לילה) בלבד, וממשיך אוטומטית בחלון הבא.
  useEffect(() => {
    if (!isAutoTheme) {
      return;
    }

    const checkAutoTheme = () => {
      const now = new Date();
      const curZmanim = zmanimRef.current;
      const lastIso = curZmanim?.lastUpdated ? getJerusalemTime(curZmanim.lastUpdated).isoDate : '';
      const todayIso = getJerusalemTime(now).isoDate;
      const effectiveZmanim =
        lastIso === todayIso
          ? curZmanim
          : calculateLocalZmanim(
              coordsRef.current.lat,
              coordsRef.current.lng,
              now,
              coordsRef.current.name,
              coordsRef.current.isGps,
              {
                elevation: coordsRef.current.elevation,
                timeZone: coordsRef.current.timeZone
              }
            );

      const win = getAutoThemeWindow(now, effectiveZmanim);
      try {
        localStorage.setItem('siddur_auto_alot_min', String(Math.round(win.alotMinutes)));
        localStorage.setItem('siddur_auto_tzeit_min', String(Math.round(win.tzeitMinutes)));
        if (effectiveZmanim.timeZone) {
          localStorage.setItem('siddur_auto_tz', effectiveZmanim.timeZone);
        }
        localStorage.removeItem('siddur_auto_chatzot_min');
        const overrideWin = localStorage.getItem('siddur_theme_override_window');
        if (overrideWin === win.windowId) {
          return;
        }
        if (overrideWin) {
          localStorage.removeItem('siddur_theme_override_window');
        }
      } catch {
        // Safe fallback
      }

      const nextTheme: AppTheme = win.isNight
        ? THEME_CONFIGS[currentThemeRef.current]?.isDark
          ? currentThemeRef.current
          : 'dark'
        : getPreferredLightTheme();
      const nextIsDark = THEME_CONFIGS[nextTheme].isDark;
      if (currentThemeRef.current !== nextTheme) {
        try {
          localStorage.setItem('siddur_dark_mode', String(nextIsDark));
          localStorage.setItem('siddur_theme', nextTheme);
        } catch {
          // Safe fallback
        }
        if (document.visibilityState === 'visible') {
          runThemeChange(nextTheme);
        } else {
          setCurrentTheme(nextTheme);
        }
      }
    };

    checkAutoTheme();
    const interval = setInterval(checkAutoTheme, 15000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkAutoTheme();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', checkAutoTheme);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', checkAutoTheme);
    };
  }, [zmanim, runThemeChange, isAutoTheme]);

  // Comprehensive Halachic State Engine:
  // Calculates all Sephardic & Eretz Yisrael conditions (Birkat HaShanim, Ya'aleh VeYavo,
  // Aseret Yemei Teshuva, Al HaNissim, Fasts/Aneinu/Nachem, Tachanun/Yehi Shem/Vidui, Sefirat HaOmer)
  const halachicState: HalachicState = useMemo(() => {
    const prayerForHalacha =
      currentPrayer === 'arvit' ||
      currentPrayer === 'chanukah_candles' ||
      currentPrayer === 'birkat_halevana' ||
      currentPrayer === 'kriat_shema'
        ? 'arvit'
        : 'mincha';
    return calculateHalachicState(new Date(), prayerForHalacha, zmanim, coords.name);
  }, [currentPrayer, zmanim, coords.name]);

  const chanukahDayForMenu: number | null = useMemo(() => {
    const arvitCheck = calculateHalachicState(new Date(), 'arvit', zmanim, coords.name);
    if (arvitCheck.chanukah?.isActive && arvitCheck.chanukah.day) {
      return arvitCheck.chanukah.day;
    }
    const minchaCheck = calculateHalachicState(new Date(), 'mincha', zmanim, coords.name);
    if (minchaCheck.chanukah?.isActive && minchaCheck.chanukah.day) {
      return minchaCheck.chanukah.day;
    }
    return null;
  }, [zmanim, coords.name]);

  // Active prayer data object:
  // When Smart Mode is ON: dynamically generated via prayerBuilder & halachicState.
  // When Smart Mode is OFF (default): traditional static format where additions exist inline in the text,
  // with automated injection of Motzaei Shabbat additions (Atah Chonantanu + Shuvah & Yoshev Beseter)
  // and Friday Mincha psalm substitution (Hashem Malach Ge'ut Lavesh).
  const prayerData: PrayerData = useMemo(() => {
    // 1. Dedicated standalone prayers from side menu
    if (currentPrayer === 'chanukah_candles') {
      return buildChanukahCandlesPrayerData({
        isSmartMode,
        chanukahDay: halachicState.chanukah?.day ?? chanukahDayForMenu
      });
    }
    if (currentPrayer === 'shachar') {
      return SHACHAR_DATA;
    }
    if (currentPrayer === 'mazon') {
      if (!isSmartMode) {
        return BIRKAT_HAMAZON_DATA;
      }
      return buildDynamicBirkatHaMazon(BIRKAT_HAMAZON_DATA, halachicState);
    }
    if (currentPrayer === 'kriat_shema') {
      if (!isSmartMode) {
        return KRIAT_SHEMA_AL_HAMITA_DATA;
      }
      return buildDynamicBedtimeShema(KRIAT_SHEMA_AL_HAMITA_DATA, halachicState);
    }
    if (currentPrayer === 'tefilat_haderech') {
      return TEFILAT_HADERECH_DATA;
    }
    if (currentPrayer === 'birkat_halevana') {
      if (!isSmartMode) {
        return BIRKAT_HALEVANA_DATA;
      }
      return buildDynamicPrayer(BIRKAT_HALEVANA_DATA, halachicState);
    }
    if (currentPrayer === 'tikkun_haklali') {
      return TIKKUN_HAKLALI_DATA;
    }
    if (currentPrayer === 'iggeret_haramban') {
      return IGGERET_HARAMBAN_DATA;
    }

    if (!isSmartMode) {
      if (currentPrayer === 'mincha') {
        const isFriday =
          halachicState.isFridayMincha ||
          halachicState.calendar.dayOfWeek === 5 ||
          new Date().getDay() === 5;

        if (isFriday) {
          return {
            ...MINCHA_DATA,
            sections: MINCHA_DATA.sections.map((s) =>
              s.id === 'lamnatzeach'
                ? {
                    id: 'mizmor-leyom-hashishi',
                    title: 'ה׳ מָלָךְ גֵּאוּת לָבֵשׁ',
                    subtitle: 'מזמור ליום השישי וערב חג (תהלים צ״ג)',
                    paragraphs: [
                      'יְהֹוָה מָלָךְ גֵּאוּת לָבֵשׁ, לָבֵשׁ יְהֹוָה עֹז הִתְאַזָּר, אַף תִּכּוֹן תֵּבֵל בַּל תִּמּוֹט: נָכוֹן כִּסְאֲךָ מֵאָז, מֵעוֹלָם אָתָּה: נָשְׂאוּ נְהָרוֹת יְהֹוָה, נָשְׂאוּ נְהָרוֹת קוֹלָם, יִשְׂאוּ נְהָרוֹת דָּכְיָם: מִקֹּלוֹת מַיִם רַבִּים, אַדִּירִים מִשְׁבְּרֵי יָם, אַדִּיר בַּמָּרוֹם יְהֹוָה: עֵדֹתֶיךָ נֶאֶמְנוּ מְאֹד, לְבֵיתְךָ נַאֲוָה קֹדֶשׁ, יְהֹוָה לְאֹרֶךְ יָמִים:'
                    ]
                  }
                : s
            )
          };
        }
        return MINCHA_DATA;
      }

      // Regular mode Arvit:
      const isRoshChodesh = isHebrewRoshChodesh(dateInfo) || halachicState.barkhiNafshi;
      // Motzaei Shabbat: strictly from Tzeit HaKochavim on Saturday night until Alot HaShachar 90 min on Sunday morning
      const isMotzeiShabbat = isMotzaeiShabbatWindow(new Date(), zmanim);

      let sections = ARVIT_DATA.sections;

      // Filter out barkhi-nafshi if not Rosh Chodesh
      if (!isRoshChodesh) {
        sections = sections.filter((s) => s.id !== 'barkhi-nafshi');
      }

      // Filter out Motzaei Shabbat sections (shuvah-veyoshev-beseter) if not Motzaei Shabbat
      if (!isMotzeiShabbat) {
        sections = sections.filter((s) => s.id !== 'shuvah-veyoshev-beseter');
      } else {
        // Automatically incorporate Atah Chonantanu into Amida on Motzaei Shabbat seamlessly without parentheses
        sections = sections.map((sec) => {
          if (sec.id === 'amida-arvit') {
            const updatedParas: string[] = [];
            for (const p of sec.paragraphs) {
              if (p.includes('אַתָּה חוֹנֵן לְאָדָם דַּעַת')) {
                updatedParas.push(
                  'אַתָּה חוֹנֵן לְאָדָם דַּעַת וּמְלַמֵּד לֶאֱנוֹשׁ בִּינָה. אַתָּה חוֹנַנְתָּֽנוּ יְהֹוָה אֱלֹהֵֽינוּ מַדָּע וְהַשְׂכֵּל, אַתָּה אָמַֽרְתָּ לְהַבְדִּיל בֵּין קֹֽדֶשׁ לְחֹל וּבֵין אוֹר לְחֹֽשֶׁךְ וּבֵין יִשְׂרָאֵל לָעַמִּים, וּבֵין יוֹם הַשְּׁבִיעִי לְשֵֽׁשֶׁת יְמֵי הַמַּעֲשֶׂה. כְּשֵׁם שֶׁהִבְדַּלְתָּֽנוּ יְהֹוָה אֱלֹהֵֽינוּ מֵעַמֵּי הָאֲרָצוֹת וּמִמִּשְׁפְּחוֹת הָאֲדָמָה, כָּךְ פְּדֵֽנוּ וְהַצִּילֵֽנוּ מִשָּׂטָן רָע וּמִפֶּֽגַע רָע, וּמִכֹּל גְּזֵרוֹת קָשׁוֹת וְרָעוֹת הַמִּתְרַגְּשׁוֹת לָבֹא בָעוֹלָם. וְחָנֵּנוּ מֵאִתְּךָ חָכְמָה בִּינָה וָדָעַת. בָּרוּךְ אַתָּה יְהֹוָה, חוֹנֵן הַדָּעַת:'
                );
              } else if (p.includes('חוֹנַנְתָּ')) {
                // Skip standalone / parenthetical paragraph as it's already integrated
                continue;
              } else {
                updatedParas.push(p);
              }
            }
            return {
              ...sec,
              paragraphs: updatedParas
            };
          }
          return sec;
        });
      }

      // Sefirat HaOmer immediately after Aleinu LeShabe'ach in Arvit (appears strictly during Omer days, even with Smart Mode OFF)
      if (halachicState.sefiratHaOmer?.isActive && halachicState.sefiratHaOmer.omerDay) {
        const aleinuIndex = sections.findIndex((s) => s.id === 'aleinu-leshabeach-arvit');
        const omerSection = buildSefiratHaOmerSection(halachicState.sefiratHaOmer.omerDay);
        if (aleinuIndex !== -1) {
          sections = [
            ...sections.slice(0, aleinuIndex + 1),
            omerSection,
            ...sections.slice(aleinuIndex + 1)
          ];
        } else {
          sections = [...sections, omerSection];
        }
      }

      // Chanukah Candle Lighting immediately after Aleinu LeShabe'ach in Arvit (Chanukah days only)
      if (halachicState.chanukah?.isActive && halachicState.chanukah.day) {
        const aleinuIndex = sections.findIndex((s) => s.id === 'aleinu-leshabeach-arvit');
        const chanukahSection = buildChanukahCandlesSection({
          isSmartMode: false,
          chanukahDay: halachicState.chanukah.day
        });
        if (aleinuIndex !== -1) {
          sections = [
            ...sections.slice(0, aleinuIndex + 1),
            chanukahSection,
            ...sections.slice(aleinuIndex + 1)
          ];
        } else {
          sections = [...sections, chanukahSection];
        }
      }

      return {
        ...ARVIT_DATA,
        sections
      };
    }

    const base = currentPrayer === 'arvit' ? ARVIT_DATA : MINCHA_DATA;
    return buildDynamicPrayer(base, halachicState);
  }, [isSmartMode, currentPrayer, dateInfo, halachicState, zmanim, chanukahDayForMenu]);

  // Fetch Hebrew Date & Zmanim for current coordinates
  const refreshTimes = useCallback(
    async (
      lat: number,
      lng: number,
      name: string,
      isGps = false,
      options?: { elevation?: number; timeZone?: string }
    ) => {
      const now = new Date();
      const tz = getLocationTimeZone(lat, lng, name, options?.timeZone);

      let zTimes: ZmanimTimes;
      try {
        zTimes = await fetchZmanim(lat, lng, name, now, isGps, {
          elevation: options?.elevation,
          timeZone: tz
        });
        setZmanim(zTimes);
      } catch {
        zTimes = calculateLocalZmanim(lat, lng, now, name, isGps, {
          elevation: options?.elevation,
          timeZone: tz
        });
        setZmanim(zTimes);
      }

      // Check if current time in Jerusalem is past Tzeit HaKochavim to roll over Hebrew Date
      let isAfterTzeit = false;
      if (zTimes.tzeitHaKochavim && zTimes.tzeitHaKochavim !== '--:--') {
        const [thStr, tmStr] = zTimes.tzeitHaKochavim.split(':');
        const tzeitHour = parseInt(thStr, 10);
        const tzeitMinute = parseInt(tmStr, 10);
        const jt = getJerusalemTime(now);

        if (jt.hours > tzeitHour || (jt.hours === tzeitHour && jt.minutes >= tzeitMinute)) {
          isAfterTzeit = true;
        }
      }

      try {
        const dInfo = await getHebrewDateInfo(now, isAfterTzeit);
        setDateInfo(dInfo);
      } catch {
        // Keep existing
      }

      // Also fetch / refresh special times for Shabbat, Fasts, and Holidays
      const resolvedOpts = {
        elevation: zTimes.elevation ?? options?.elevation,
        timeZone: zTimes.timeZone ?? tz
      };
      try {
        const spTimes = await fetchSpecialTimes(lat, lng, name, now, resolvedOpts);
        setSpecialTimes(spTimes);
      } catch {
        const shabbat = calculateShabbatTimes(lat, lng, name, now, undefined, undefined, resolvedOpts);
        const fasts = buildFastsList(lat, lng, name, now, undefined, resolvedOpts);
        const holidays = buildHolidaysList(lat, lng, name, now, undefined, resolvedOpts);
        setSpecialTimes({
          shabbat,
          fasts,
          holidays,
          lastUpdated: now
        });
      }
    },
    []
  );

  const locationRequestIdRef = useRef(0);

  // Request device/browser geolocation with high accuracy and strict fresh device prompt
  const handleGetLocation = useCallback(
    async (options?: { isAuto?: boolean }) => {
      const isAuto = Boolean(options?.isAuto);
      const reqId = ++locationRequestIdRef.current;

      // Start geolocation request synchronously inside user gesture call stack (critical on iOS/Android Safari & Chrome)
      const geoPromise = getDeviceGeolocation({ forceFresh: !isAuto });

      if (!isAuto) {
        try {
          localStorage.removeItem('siddur_manual_city_selected');
          sessionStorage.removeItem('siddur_geo_denied_shown');
        } catch {
          // ignore
        }
      }

      const alreadyHadGps = coordsRef.current?.isGps === true;
      const previousCityName = coordsRef.current?.name;

      setIsLoadingLocation(true);
      if (!isAuto || !alreadyHadGps) {
        setLocationMessage({
          type: 'info',
          text: isAuto ? 'מבקש גישה למיקום המכשיר...' : 'מבקש מהמכשיר גישה למיקום מדויק...'
        });
      }

      try {
        const loc = await geoPromise;
        if (reqId !== locationRequestIdRef.current) return;

        const newCoords = {
          lat: loc.lat,
          lng: loc.lng,
          name: loc.name,
          isGps: true,
          elevation: loc.elevation,
          timeZone: loc.timeZone
        };
        setCoords(newCoords);
        try {
          localStorage.setItem('siddur_user_location', JSON.stringify(newCoords));
          sessionStorage.removeItem('siddur_geo_denied_shown');
        } catch {
          // ignore
        }
        await refreshTimes(loc.lat, loc.lng, loc.name, true, {
          elevation: loc.elevation,
          timeZone: loc.timeZone
        });
        if (reqId !== locationRequestIdRef.current) return;

        if (!isAuto || !alreadyHadGps || previousCityName !== loc.name) {
          const timeStr = new Date().toLocaleTimeString('he-IL', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });
          const accPart =
            typeof loc.accuracyMeters === 'number' && isFinite(loc.accuracyMeters)
              ? `דיוק כ-${Math.max(1, Math.round(loc.accuracyMeters))} מ׳ · `
              : '';
          setLocationMessage({
            type: 'success',
            text: `המיקום המדויק עודכן מהמכשיר: ${loc.name} (${accPart}${timeStr})`
          });
        } else {
          setLocationMessage(null);
        }
      } catch (err: any) {
        if (reqId !== locationRequestIdRef.current) return;
        console.warn('GPS location attempt error:', err);
        // Check if user, browser, or iframe blocked permission
        if (err?.code === 1 || err?.message?.includes('הרשאת') || err?.message?.includes('נדחתה')) {
          let alreadyNotifiedDenied = false;
          try {
            alreadyNotifiedDenied = sessionStorage.getItem('siddur_geo_denied_shown') === '1';
            if (!alreadyNotifiedDenied) {
              sessionStorage.setItem('siddur_geo_denied_shown', '1');
            }
          } catch {
            // ignore
          }
          if (!isAuto || !alreadyNotifiedDenied) {
            let inIframe = false;
            try {
              inIframe = typeof window !== 'undefined' && window.self !== window.top;
            } catch {
              inIframe = true;
            }

            setLocationMessage({
              type: 'error',
              text: inIframe
                ? 'הדפדפן חוסם הצגת בקשת מיקום בתוך חלון התצוגה המקדימה (או שההרשאה נחסמה בעבר). לחץ על סמל המנעול בדפדפן לאישור מיקום, או פתח את האפליקציה בחלון נפרד:'
                : 'הרשאת המיקום בדפדפן/במכשיר חסומה כרגע, ולכן המכשיר אינו מציג את חלונית הבקשה. יש ללחוץ על סמל המנעול/ההגדרות בשורת הכתובת -> הרשאות -> מיקום -> אפשר/שאל, ולאחר מכן ללחוץ שוב על מיקום מדויק.',
              ...(inIframe && typeof window !== 'undefined'
                ? {
                    actionUrl: window.location.href,
                    actionLabel: 'פתח בחלון נפרד לאישור מיקום מהמכשיר'
                  }
                : {})
            });
          } else {
            setLocationMessage(null);
          }
        } else if (isAuto) {
          // Try fallback to IP only on silent automatic open
          if (!alreadyHadGps) {
            setLocationMessage({ type: 'info', text: 'מנסה לאתר אזור משוער...' });
          }
          try {
            const ipLoc = await fetchLocationByIP();
            if (reqId !== locationRequestIdRef.current) return;
            if (ipLoc) {
              const ipCoords = {
                lat: ipLoc.lat,
                lng: ipLoc.lng,
                name: ipLoc.name,
                isGps: false,
                elevation: ipLoc.elevation,
                timeZone: ipLoc.timeZone
              };
              setCoords(ipCoords);
              try {
                localStorage.setItem('siddur_user_location', JSON.stringify(ipCoords));
              } catch {
                // ignore
              }
              await refreshTimes(ipLoc.lat, ipLoc.lng, ipLoc.name, false, {
                elevation: ipLoc.elevation,
                timeZone: ipLoc.timeZone
              });
              if (reqId !== locationRequestIdRef.current) return;
              setLocationMessage({
                type: 'info',
                text: `אותר אזור משוער: ${ipLoc.name}. לדיוק מרבי לחץ על "מיקום מדויק".`
              });
              return;
            }
          } catch {
            // ignore
          }

          if (reqId !== locationRequestIdRef.current) return;
          if (!alreadyHadGps) {
            setLocationMessage({
              type: 'error',
              text: err?.message || 'לא ניתן היה לקלוט אות מיקום. נסה שוב או בחר עיר ידנית.'
            });
          } else {
            setLocationMessage(null);
          }
        } else {
          // Manual click failed with timeout/unavailable: report clearly without overwriting with coarse IP
          setLocationMessage({
            type: 'error',
            text:
              err?.message ||
              'לא נקלט אות מיקום מדויק מהמכשיר. ודא ששירותי המיקום (GPS) במכשיר מופעלים ונסה שוב.'
          });
        }
      } finally {
        if (reqId === locationRequestIdRef.current) {
          setIsLoadingLocation(false);
        }
      }
    },
    [refreshTimes]
  );

  // Periodic live refresh every 30 seconds and on mount / location change
  useEffect(() => {
    const locOpts = { elevation: coords.elevation, timeZone: coords.timeZone };
    refreshTimes(coords.lat, coords.lng, coords.name, coords.isGps, locOpts);

    const intervalId = setInterval(() => {
      refreshTimes(coords.lat, coords.lng, coords.name, coords.isGps, locOpts);
    }, 30000);

    return () => clearInterval(intervalId);
  }, [coords.lat, coords.lng, coords.name, coords.isGps, coords.elevation, coords.timeZone, refreshTimes]);

  // Select city or custom settlement manually
  const handleSelectCity = useCallback(
    (city: { name: string; lat: number; lng: number; elevation?: number; timeZone?: string }) => {
      const tz = getLocationTimeZone(city.lat, city.lng, city.name, city.timeZone);
      if (typeof city.elevation === 'number' && !isNaN(city.elevation)) {
        setCachedElevation(city.lat, city.lng, city.elevation);
      }
      if (tz) {
        setCachedTimeZone(city.lat, city.lng, tz);
      }

      const newCoords = {
        lat: city.lat,
        lng: city.lng,
        name: city.name,
        isGps: false,
        elevation: city.elevation,
        timeZone: tz
      };
      setCoords(newCoords);
      try {
        localStorage.setItem('siddur_user_location', JSON.stringify(newCoords));
        localStorage.setItem('siddur_manual_city_selected', 'true');
      } catch {
        // ignore
      }
      refreshTimes(city.lat, city.lng, city.name, false, {
        elevation: city.elevation,
        timeZone: tz
      });
      setLocationMessage({
        type: 'success',
        text: `הוגדר המיקום: ${city.name}`
      });
    },
    [refreshTimes]
  );

  const handleOpenZmanim = useCallback(() => {
    setIsZmanimOpen(true);

    let isManualCity = false;
    try {
      isManualCity = localStorage.getItem('siddur_manual_city_selected') === 'true';
    } catch {
      // ignore
    }

    if (isManualCity || isLoadingLocation || typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return;
    }

    // Do NOT consume/waste the native device prompt automatically when opening the modal;
    // only auto-refresh silently if permission was already granted by the user.
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((status) => {
          if (status.state === 'granted') {
            void handleGetLocation({ isAuto: true });
          }
        })
        .catch(() => {
          if (coordsRef.current?.isGps) {
            void handleGetLocation({ isAuto: true });
          }
        });
    } else if (coordsRef.current?.isGps) {
      void handleGetLocation({ isAuto: true });
    }
  }, [handleGetLocation, isLoadingLocation]);

  // Initial load: fetch dates & zmanim for default city (Netanya)
  useEffect(() => {
    refreshTimes(coords.lat, coords.lng, coords.name, coords.isGps, {
      elevation: coords.elevation,
      timeZone: coords.timeZone
    });
  }, []);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // החלפת תפילה אוטומטית לפי זמני היום (ברכות השחר -> מנחה -> ערבית -> ק"ש שעל המיטה)
  // מתבצעת אך ורק כשהמשתמש אינו נמצא באתר/אפליקציה (ביציאה וכניסה חוזרת או ברקע מוסתר),
  // לעולם לא תוך כדי שהמשתמש פעיל וגלוי בתוך האפליקציה.
  useEffect(() => {
    let wasHidden = document.visibilityState === 'hidden';
    let blurredAt: number | null = null;

    const syncPrayerIfWindowChanged = () => {
      const now = new Date();
      const curZmanim = zmanimRef.current;
      const lastIso = curZmanim?.lastUpdated ? getJerusalemTime(curZmanim.lastUpdated).isoDate : '';
      const todayIso = getJerusalemTime(now).isoDate;
      const effectiveZmanim =
        lastIso === todayIso
          ? curZmanim
          : calculateLocalZmanim(
              coordsRef.current.lat,
              coordsRef.current.lng,
              now,
              coordsRef.current.name,
              coordsRef.current.isGps,
              {
                elevation: coordsRef.current.elevation,
                timeZone: coordsRef.current.timeZone
              }
            );

      const nextWin = getAutoPrayerWindow(now, effectiveZmanim);
      if (nextWin.windowId !== lastAutoPrayerWindowRef.current) {
        lastAutoPrayerWindowRef.current = nextWin.windowId;
        setCurrentPrayer(nextWin.prayer);
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTo({ top: 0 });
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        wasHidden = true;
      } else if (document.visibilityState === 'visible') {
        if (wasHidden) {
          wasHidden = false;
          blurredAt = null;
          syncPrayerIfWindowChanged();
        }
      }
    };

    const handlePageHide = () => {
      wasHidden = true;
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted || wasHidden) {
        wasHidden = false;
        blurredAt = null;
        syncPrayerIfWindowChanged();
      }
    };

    const handleWindowBlur = () => {
      blurredAt = Date.now();
    };

    const handleWindowFocus = () => {
      if (wasHidden) {
        wasHidden = false;
        blurredAt = null;
        syncPrayerIfWindowChanged();
      } else if (blurredAt !== null && Date.now() - blurredAt >= 60000) {
        blurredAt = null;
        syncPrayerIfWindowChanged();
      } else {
        blurredAt = null;
      }
    };

    const clearBlur = () => {
      blurredAt = null;
    };

    // אם הטאב מוסתר ברקע במחשב - מעדכן בשקט ברקע כשמתחלף הזמן
    const backgroundInterval = setInterval(() => {
      if (document.visibilityState === 'hidden') {
        syncPrayerIfWindowChanged();
      }
    }, 30000);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('pointerdown', clearBlur, { passive: true });
    window.addEventListener('keydown', clearBlur, { passive: true });
    window.addEventListener('touchstart', clearBlur, { passive: true });

    return () => {
      clearInterval(backgroundInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('pointerdown', clearBlur);
      window.removeEventListener('keydown', clearBlur);
      window.removeEventListener('touchstart', clearBlur);
    };
  }, []);

  // Handle switching prayer tab
  const handleChangePrayer = (prayer: PrayerType) => {
    const isDifferentPrayer = prayer !== currentPrayer;
    setCurrentPrayer(prayer);
    const behavior: ScrollBehavior = isDifferentPrayer ? 'auto' : 'smooth';
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
  };

  // Cycle text size directly from the bottom action bar (small -> medium -> large -> small)
  const handleCycleTextSize = () => {
    setTextSize((prev) => {
      if (prev === 'small') return 'medium';
      if (prev === 'medium') return 'large';
      return 'small';
    });
  };

  return (
    <div
      className={`fixed inset-0 w-full h-dvh min-h-dvh flex flex-col overflow-hidden font-assistant antialiased ${
        currentTheme === 'antique'
          ? 'antique-paper-surface selection:bg-[#C5A368]/30'
          : currentTheme === 'blue-white'
            ? 'blue-white-surface selection:bg-[#1B4985]/15'
            : currentTheme === 'pomegranate'
              ? 'selection:bg-[#F2E3E3]'
              : isDarkMode
                ? 'bg-[#12151E] text-[#EDE8DE] selection:bg-[#D4AF37]/30'
                : 'bg-[#FAF9F6] text-[#1E2337] selection:bg-[#EAE2D2]'
      }`}
      style={{
        backgroundColor: THEME_CONFIGS[currentTheme]?.bg,
        color: THEME_CONFIGS[currentTheme]?.text
      }}
      dir="rtl"
    >
      {/* 1. Top Header with Hebrew Day/Date, Real-Time Clock & Desktop Controls */}
      <TopHeader
        dateInfo={dateInfo}
        isDarkMode={isDarkMode}
        currentTheme={currentTheme}
        onOpenSideMenu={() => setIsSideMenuOpen(true)}
        showNumericHebrewYear={showNumericHebrewYear}
        onToggleNumericHebrewYear={handleToggleNumericHebrewYear}
        textSize={textSize}
        onSelectTextSize={setTextSize}
        onOpenZmanim={handleOpenZmanim}
        onOpenDisplaySettings={() => {
          if (showSmartModeTip) {
            dismissSmartModeTip();
          }
          setIsDisplaySettingsOpen(true);
        }}
        showSmartModeTip={showSmartModeTip}
        onDismissSmartModeTip={dismissSmartModeTip}
        onEnableSmartMode={handleEnableSmartMode}
      />

      {/* 2. Workspace: Docked Desktop Sidebar + Dedicated Scrollable Reading Area */}
      <div className="flex-1 min-h-0 w-full flex flex-col lg:flex-row overflow-hidden">
        {/* Persistent Docked Desktop Navigation Sidebar (>= 1024px) */}
        <DesktopSidebar
          currentPrayer={currentPrayer}
          onSelectPrayer={handleChangePrayer}
          isDarkMode={isDarkMode}
          currentTheme={currentTheme}
          chanukahDay={chanukahDayForMenu}
        />

        {/* Main Scrollable Reading Workspace */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 min-w-0 w-full h-full overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y"
          style={{ WebkitOverflowScrolling: 'touch', overflowAnchor: 'none' }}
        >
          <div className="w-full max-w-2xl lg:max-w-[820px] mx-auto flex flex-col min-h-full">
            {/* Pill-shaped Toggle Navigation with smooth animated sliding indicator (only for Mincha and Arvit) */}
            {(currentPrayer === 'mincha' || currentPrayer === 'arvit') && (
              <NavigationToggle
                currentPrayer={currentPrayer}
                onChangePrayer={handleChangePrayer}
                isDarkMode={isDarkMode}
                currentTheme={currentTheme}
              />
            )}

            {/* Main Prayer Reader Area with Classic Siddur typography & clean format */}
            <PrayerReader
              prayer={prayerData}
              textSize={textSize}
              selectedFont={selectedFont}
              lineSpacing={lineSpacing}
              isDarkMode={isDarkMode}
              currentTheme={currentTheme}
              isSmartMode={isSmartMode}
              badges={isSmartMode && (currentPrayer === 'mincha' || currentPrayer === 'arvit') ? halachicState.badges : []}
              isNightTimeMincha={currentPrayer === 'mincha' && isPastTzeitHaKochavim(new Date(), zmanim)}
              onOpenDisplaySettings={() => setIsDisplaySettingsOpen(true)}
              scrollContainerRef={scrollContainerRef}
            />
          </div>
        </div>
      </div>

      {/* 3. Pinned Bottom Action Bar (never detaches or floats up on iPhone scroll) */}
      <BottomActionBar
        textSize={textSize}
        onCycleTextSize={handleCycleTextSize}
        onOpenZmanim={handleOpenZmanim}
        onOpenDisplaySettings={() => setIsDisplaySettingsOpen(true)}
        onToggleDarkMode={handleToggleDarkMode}
        isDarkMode={isDarkMode}
        currentTheme={currentTheme}
        showSmartModeTip={showSmartModeTip}
        onDismissSmartModeTip={dismissSmartModeTip}
        onEnableSmartMode={handleEnableSmartMode}
      />

      {/* 4. Floating Bottom-Left Scroll Button */}
      <ScrollButton
        isDarkMode={isDarkMode}
        currentTheme={currentTheme}
        scrollContainerRef={scrollContainerRef}
        hidden={showSmartModeTip}
      />

      {/* Display & Font Settings Bottom Sheet Modal */}
      <DisplaySettingsModal
        isOpen={isDisplaySettingsOpen}
        onClose={() => setIsDisplaySettingsOpen(false)}
        selectedFont={selectedFont}
        onSelectFont={setSelectedFont}
        currentTheme={currentTheme}
        onSelectTheme={handleSelectTheme}
        isDarkMode={isDarkMode}
        onToggleDarkMode={handleToggleDarkMode}
        isAutoTheme={isAutoTheme}
        onToggleAutoTheme={handleToggleAutoTheme}
        isSmartMode={isSmartMode}
        onToggleSmartMode={handleToggleSmartMode}
      />

      {/* Side Navigation Menu Drawer (with 3-bar hamburger button trigger) */}
      <SideMenuDrawer
        isOpen={isSideMenuOpen}
        onClose={() => setIsSideMenuOpen(false)}
        currentPrayer={currentPrayer}
        onSelectPrayer={handleChangePrayer}
        isDarkMode={isDarkMode}
        currentTheme={currentTheme}
        backHandlerRef={sideMenuBackRef}
        chanukahDay={chanukahDayForMenu}
      />

      {/* Halachic Times (Zmanim) Modal with Automatic Special Times (Fasts, Shabbat, Holidays) at the top */}
      <ZmanimModal
        isOpen={isZmanimOpen}
        onClose={() => setIsZmanimOpen(false)}
        zmanim={zmanim}
        dateInfo={dateInfo}
        specialTimes={specialTimes}
        onSelectCity={handleSelectCity}
        onGetGpsLocation={() => handleGetLocation({ isAuto: false })}
        isLoadingLocation={isLoadingLocation}
        locationMessage={locationMessage}
        onClearLocationMessage={() => setLocationMessage(null)}
        isDarkMode={isDarkMode}
        currentTheme={currentTheme}
        showNumericHebrewYear={showNumericHebrewYear}
        onToggleNumericHebrewYear={handleToggleNumericHebrewYear}
        backHandlerRef={zmanimBackRef}
      />

      {/* Native Android-style Double-Back / Double-Swipe Exit Confirmation Toast */}
      <AnimatePresence>
        {showExitToast && (
          <div
            className="fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 z-[70] flex justify-center px-4 pointer-events-none"
            dir="rtl"
          >
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`px-4 py-2.5 rounded-2xl border text-[13px] font-bold font-assistant tracking-tight backdrop-blur-md shadow-xl ${
                currentTheme === 'blue-white'
                  ? 'bg-[#163A70]/95 border-[#2C5594] text-white'
                  : currentTheme === 'antique'
                    ? 'bg-[#2C221E]/95 border-[#6B241B]/60 text-[#F5EFE6]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#4A1521]/95 border-[#7A2A3B] text-[#FAF3F2]'
                      : currentTheme === 'sepia'
                        ? 'bg-[#2C1E11]/95 border-[#573E26] text-[#FBF6EB]'
                        : currentTheme === 'techelet'
                          ? 'bg-[#142334]/95 border-[#294A6B] text-[#F0F5FA]'
                          : currentTheme === 'bordeaux'
                            ? 'bg-[#28131F]/95 border-[#E6BE64]/40 text-[#F6ECE8]'
                            : currentTheme === 'oled'
                              ? 'bg-[#14151A]/95 border-[#E5B83A]/40 text-[#F5F5F5]'
                              : isDarkMode
                                ? 'bg-[#1E2337]/95 border-[#D4AF37]/40 text-[#FAF8F5]'
                                : 'bg-[#192238]/95 border-[#2C3959] text-[#FAF9F6]'
              }`}
            >
              הקש שוב ליציאה
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
