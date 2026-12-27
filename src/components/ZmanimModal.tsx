import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Clock,
  MapPin,
  Sun,
  Moon,
  Sparkles,
  Flame,
  Search,
  LocateFixed,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  Hourglass,
  ChevronDown,
  ChevronUp,
  Calendar
} from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { ZmanimTimes, getDateTimePartsInZone } from '../utils/zmanim';
import { FormattedDateInfo, formatHebrewDateWithNumericYear } from '../utils/hebrewDate';
import { ISRAELI_CITIES, IsraeliCity } from '../data/cities';
import { searchPlacesOnline, PlaceSearchResult } from '../utils/location';
import {
  SpecialTimesData,
  calculateShabbatTimes,
  buildFastsList,
  buildHolidaysList,
  getTodaySpecialZmanimRows,
  SpecialZmanimRow
} from '../utils/specialTimes';
import { AppTheme } from '../types/theme';

interface ZmanimModalProps {
  isOpen: boolean;
  onClose: () => void;
  zmanim: ZmanimTimes;
  dateInfo: FormattedDateInfo;
  specialTimes?: SpecialTimesData;
  onSelectCity: (city: {
    name: string;
    lat: number;
    lng: number;
    elevation?: number;
    timeZone?: string;
  }) => void;
  onGetGpsLocation?: () => void;
  isLoadingLocation?: boolean;
  locationMessage?: {
    type: 'success' | 'error' | 'info';
    text: string;
    actionUrl?: string;
    actionLabel?: string;
  } | null;
  onClearLocationMessage?: () => void;
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
  showNumericHebrewYear?: boolean;
  onToggleNumericHebrewYear?: () => void;
  backHandlerRef?: React.MutableRefObject<(() => boolean) | null>;
}

export const ZmanimModal: React.FC<ZmanimModalProps> = ({
  isOpen,
  onClose,
  zmanim,
  dateInfo,
  specialTimes: externalSpecialTimes,
  onSelectCity,
  onGetGpsLocation,
  isLoadingLocation = false,
  locationMessage = null,
  onClearLocationMessage,
  isDarkMode = false,
  currentTheme = isDarkMode ? 'dark' : 'classic',
  showNumericHebrewYear = false,
  onToggleNumericHebrewYear,
  backHandlerRef
}) => {
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [remotePlaces, setRemotePlaces] = useState<PlaceSearchResult[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [showUpcomingShabbat, setShowUpcomingShabbat] = useState(false);
  const [showUpcomingHoliday, setShowUpcomingHoliday] = useState(false);
  const [showUpcomingFast, setShowUpcomingFast] = useState(false);
  const [showTodayHoliday, setShowTodayHoliday] = useState(false);
  const dragControls = useDragControls();
  const touchStartY = useRef<number | null>(null);
  const shabbatDetailsRef = useRef<HTMLDivElement>(null);
  const zmanimScrollRef = useRef<HTMLDivElement>(null);

  const handleToggleTodayHoliday = () => {
    setShowTodayHoliday((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          if (zmanimScrollRef.current) {
            zmanimScrollRef.current.scrollBy({ top: 150, behavior: 'smooth' });
          }
        }, 120);
      }
      return next;
    });
  };

  const handleToggleUpcomingShabbat = () => {
    setShowUpcomingShabbat((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          if (zmanimScrollRef.current) {
            zmanimScrollRef.current.scrollBy({ top: 150, behavior: 'smooth' });
          }
        }, 120);
      }
      return next;
    });
  };

  const handleToggleUpcomingHoliday = () => {
    setShowUpcomingHoliday((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          if (zmanimScrollRef.current) {
            zmanimScrollRef.current.scrollBy({ top: 150, behavior: 'smooth' });
          }
        }, 120);
      }
      return next;
    });
  };

  const handleToggleUpcomingFast = () => {
    setShowUpcomingFast((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          if (zmanimScrollRef.current) {
            zmanimScrollRef.current.scrollBy({ top: 150, behavior: 'smooth' });
          }
        }, 120);
      }
      return next;
    });
  };

  // Fallback / local calculation for specialTimes if not passed
  const specialTimes = useMemo<SpecialTimesData>(() => {
    if (externalSpecialTimes) return externalSpecialTimes;
    const now = new Date();
    const zOpts = { elevation: zmanim.elevation, timeZone: zmanim.timeZone };
    const shabbat = calculateShabbatTimes(zmanim.latitude, zmanim.longitude, zmanim.locationName, now, undefined, undefined, zOpts);
    const fasts = buildFastsList(zmanim.latitude, zmanim.longitude, zmanim.locationName, now, undefined, zOpts);
    const holidays = buildHolidaysList(zmanim.latitude, zmanim.longitude, zmanim.locationName, now, undefined, zOpts);

    return {
      shabbat,
      fasts,
      holidays,
      lastUpdated: now
    };
  }, [externalSpecialTimes, zmanim.latitude, zmanim.longitude, zmanim.locationName, zmanim.elevation, zmanim.timeZone]);

  const upcomingHoliday = useMemo(() => {
    const upcoming = specialTimes.holidays
      .filter((h) => !h.isToday && h.isUpcoming && h.daysUntil > 0)
      .sort((a, b) => a.daysUntil - b.daysUntil);
    return upcoming[0] || null;
  }, [specialTimes.holidays]);

  const upcomingFast = useMemo(() => {
    const upcoming = specialTimes.fasts
      .filter((f) => !f.isToday && f.isUpcoming && f.daysUntil > 0 && f.id !== upcomingHoliday?.id)
      .sort((a, b) => a.daysUntil - b.daysUntil);
    return upcoming[0] || null;
  }, [specialTimes.fasts, upcomingHoliday]);

  useEffect(() => {
    if (!isOpen) {
      setShowUpcomingShabbat(false);
      setShowUpcomingHoliday(false);
      setShowUpcomingFast(false);
      setShowTodayHoliday(false);
      setShowCityPicker(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!backHandlerRef) return;
    if (!isOpen) {
      backHandlerRef.current = null;
      return;
    }
    backHandlerRef.current = () => {
      if (showCityPicker) {
        setShowCityPicker(false);
        return true;
      }
      return false;
    };
    return () => {
      backHandlerRef.current = null;
    };
  }, [backHandlerRef, isOpen, showCityPicker]);

  const moadimTheme = useMemo(() => {
    switch (currentTheme) {
      case 'blue-white':
        return {
          card: 'bg-[#FFFFFF] border-[#CBD8EB] text-[#13264A] hover:bg-[#F3F7FD] hover:border-[#9FB7D8] shadow-xs',
          featuredCard: 'bg-[#EEF4FC] border-[#9FB7D8] text-[#13264A] shadow-xs',
          panel: 'bg-[#FFFFFF] border-[#D5E0EE] shadow-xs',
          divider: 'border-[#DCE5F2]',
          rule: 'bg-[#D5E0EE]',
          title: 'text-[#13264A]',
          sub: 'text-[#4E6589]',
          accent: 'text-[#163A70]',
          time: 'text-[#13264A]',
          noteBox: 'bg-[#F3F7FD] border-[#D5E0EE] text-[#2B436B]',
          sectionHeading: 'text-[#163A70]',
          iconHoliday: 'bg-[#E5EEF9] text-[#163A70]',
          iconShabbat: 'bg-[#FEF3C7] text-[#B45309]',
          iconFast: 'bg-[#FFE4E6] text-[#BE123C]'
        };
      case 'antique':
        return {
          card: 'bg-[#E6D8C2] border-[#CBB898] text-[#2C221E] hover:bg-[#DFD0B7] hover:border-[#A98E6A] shadow-xs',
          featuredCard: 'bg-[#DFD1B8] border-[#B69B74] text-[#2C221E] shadow-xs',
          panel: 'bg-[#F5EDE0] border-[#CBB898] shadow-xs',
          divider: 'border-[#DFD1B8]',
          rule: 'bg-[#CBB898]',
          title: 'text-[#2C221E]',
          sub: 'text-[#665547]',
          accent: 'text-[#6B241B]',
          time: 'text-[#2C221E]',
          noteBox: 'bg-[#EADEC9] border-[#CBB898] text-[#42322A]',
          sectionHeading: 'text-[#6B241B]',
          iconHoliday: 'bg-[#D8C6A7] text-[#6B241B]',
          iconShabbat: 'bg-[#E9D7AC] text-[#78350F]',
          iconFast: 'bg-[#E9C9C5] text-[#7F1D1D]'
        };
      case 'pomegranate':
        return {
          card: 'bg-[#FFFFFF] border-[#E2C9C9] text-[#4A1521] hover:bg-[#FAF0F0] hover:border-[#CFA8A8] shadow-xs',
          featuredCard: 'bg-[#F5E6E6] border-[#D9B6B6] text-[#4A1521] shadow-xs',
          panel: 'bg-[#FFFFFF] border-[#E2C9C9] shadow-xs',
          divider: 'border-[#F2E3E3]',
          rule: 'bg-[#E2C9C9]',
          title: 'text-[#4A1521]',
          sub: 'text-[#78535B]',
          accent: 'text-[#8B0000]',
          time: 'text-[#4A1521]',
          noteBox: 'bg-[#FAF0F0] border-[#E6CECE] text-[#5B212E]',
          sectionHeading: 'text-[#4A1521]',
          iconHoliday: 'bg-[#F2E3E3] text-[#4A1521]',
          iconShabbat: 'bg-[#FEF3C7] text-[#9A3412]',
          iconFast: 'bg-[#FCE4E6] text-[#8B0000]'
        };
      case 'bordeaux':
        return {
          card: 'bg-[#28151F] border-[#442333] text-[#F6ECE8] hover:bg-[#311A26] hover:border-[#5D3247] shadow-xs',
          featuredCard: 'bg-[#2F1824] border-[#E6BE64]/45 text-[#F6ECE8] shadow-xs',
          panel: 'bg-[#24121B] border-[#442333] shadow-xs',
          divider: 'border-[#3E202F]',
          rule: 'bg-[#442333]',
          title: 'text-[#F6ECE8]',
          sub: 'text-[#D8C1B8]',
          accent: 'text-[#E6BE64]',
          time: 'text-[#FFFFFF]',
          noteBox: 'bg-[#1D0E16] border-[#442333] text-[#EBDAD3]',
          sectionHeading: 'text-[#E6BE64]',
          iconHoliday: 'bg-[#3C1E2D] text-[#E6BE64]',
          iconShabbat: 'bg-[#422818] text-[#FBBF24]',
          iconFast: 'bg-[#471825] text-[#FDA4AF]'
        };
      case 'oled':
        return {
          card: 'bg-[#111318] border-[#242731] text-[#F5F5F5] hover:bg-[#171A22] hover:border-[#343846] shadow-xs',
          featuredCard: 'bg-[#15171F] border-[#E5B83A]/45 text-[#F5F5F5] shadow-xs',
          panel: 'bg-[#101217] border-[#242731] shadow-xs',
          divider: 'border-[#22252F]',
          rule: 'bg-[#262934]',
          title: 'text-[#F5F5F5]',
          sub: 'text-[#B4B8C4]',
          accent: 'text-[#E5B83A]',
          time: 'text-[#FFFFFF]',
          noteBox: 'bg-[#0A0B0F] border-[#262934] text-[#D6D9E2]',
          sectionHeading: 'text-[#E5B83A]',
          iconHoliday: 'bg-[#1E2230] text-[#E5B83A]',
          iconShabbat: 'bg-[#2B2212] text-[#FBBF24]',
          iconFast: 'bg-[#2C141B] text-[#FDA4AF]'
        };
      case 'sepia':
        return {
          card: 'bg-[#FBF6EB] border-[#DDD0B8] text-[#2C1E11] hover:bg-[#F5ECD9] hover:border-[#C2AF8E] shadow-xs',
          featuredCard: 'bg-[#F3E8D2] border-[#C5A776] text-[#2C1E11] shadow-xs',
          panel: 'bg-[#FBF6EB] border-[#DDD0B8] shadow-xs',
          divider: 'border-[#E7DBC5]',
          rule: 'bg-[#DDD0B8]',
          title: 'text-[#2C1E11]',
          sub: 'text-[#6E5A43]',
          accent: 'text-[#8C5E14]',
          time: 'text-[#2C1E11]',
          noteBox: 'bg-[#F2E8D4] border-[#DDD0B8] text-[#45321E]',
          sectionHeading: 'text-[#8C5E14]',
          iconHoliday: 'bg-[#EFE2C6] text-[#8C5E14]',
          iconShabbat: 'bg-[#FEF3C7] text-[#B45309]',
          iconFast: 'bg-[#FDE8E8] text-[#9B1C1C]'
        };
      case 'techelet':
        return {
          card: 'bg-[#FFFFFF] border-[#D2DFEC] text-[#142334] hover:bg-[#F3F8FC] hover:border-[#A4C1DC] shadow-xs',
          featuredCard: 'bg-[#E9F2FA] border-[#9BBCE0] text-[#142334] shadow-xs',
          panel: 'bg-[#FFFFFF] border-[#D2DFEC] shadow-xs',
          divider: 'border-[#DCE7F2]',
          rule: 'bg-[#D2DFEC]',
          title: 'text-[#142334]',
          sub: 'text-[#4F6B87]',
          accent: 'text-[#29689E]',
          time: 'text-[#142334]',
          noteBox: 'bg-[#F2F7FC] border-[#D2DFEC] text-[#284461]',
          sectionHeading: 'text-[#29689E]',
          iconHoliday: 'bg-[#E2EFFA] text-[#29689E]',
          iconShabbat: 'bg-[#FEF3C7] text-[#B45309]',
          iconFast: 'bg-[#FFE4E6] text-[#BE123C]'
        };
      case 'dark':
        return {
          card: 'bg-[#1D2231] border-stone-800 text-stone-100 hover:bg-[#23293B] hover:border-stone-700 shadow-xs',
          featuredCard: 'bg-[#23273A] border-[#D4AF37]/45 text-stone-100 shadow-xs',
          panel: 'bg-[#202434] border-stone-800 shadow-xs',
          divider: 'border-stone-800',
          rule: 'bg-stone-700/70',
          title: 'text-white',
          sub: 'text-stone-300',
          accent: 'text-[#E6C665]',
          time: 'text-white',
          noteBox: 'bg-[#181B26] border-stone-800 text-stone-200',
          sectionHeading: 'text-[#D4AF37]',
          iconHoliday: 'bg-indigo-500/20 text-indigo-300',
          iconShabbat: 'bg-amber-500/20 text-amber-300',
          iconFast: 'bg-rose-500/20 text-rose-300'
        };
      default:
        return {
          card: 'bg-white border-[#E4DAC7] text-[#1E2337] hover:bg-[#FCFBF8] hover:border-[#C5A059]/60 shadow-xs',
          featuredCard: 'bg-amber-50/75 border-[#D4AF37]/60 text-[#1E2337] shadow-xs',
          panel: 'bg-white border-[#E4DAC7] shadow-xs',
          divider: 'border-[#ECE4D4]',
          rule: 'bg-[#E2D8C4]',
          title: 'text-[#1E2337]',
          sub: 'text-[#6A6356]',
          accent: 'text-[#926C21]',
          time: 'text-[#1E2337]',
          noteBox: 'bg-[#F8F5EE] border-[#E4DAC7] text-[#3B362C]',
          sectionHeading: 'text-[#8C6D37]',
          iconHoliday: 'bg-indigo-100 text-indigo-700',
          iconShabbat: 'bg-amber-100 text-amber-700',
          iconFast: 'bg-rose-100 text-rose-700'
        };
    }
  }, [currentTheme]);

  // Swipe-down touch handlers for mobile sheet
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const touchEndY = e.changedTouches[0].clientY;
    const diff = touchEndY - touchStartY.current;
    if (diff > 50) {
      onClose();
    }
    touchStartY.current = null;
  };

  // Prevent background scroll whenever Zmanim modal is open; allow scrolling strictly within .overflow-y-auto
  useEffect(() => {
    if (!isOpen) return;

    let touchStartYPos = 0;

    const handleTouchStartScroll = (e: TouchEvent) => {
      touchStartYPos = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      const scrollable = target?.closest('.overflow-y-auto') as HTMLElement | null;
      if (!scrollable) {
        e.preventDefault();
        return;
      }

      const currentY = e.touches[0].clientY;
      const isScrollingDown = currentY < touchStartYPos;
      const isScrollingUp = currentY > touchStartYPos;
      const isAtTop = scrollable.scrollTop <= 0;
      const isAtBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1;

      if ((isAtTop && isScrollingUp) || (isAtBottom && isScrollingDown)) {
        e.preventDefault();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      const scrollable = target?.closest('.overflow-y-auto') as HTMLElement | null;
      if (!scrollable) {
        e.preventDefault();
        return;
      }
      const isAtTop = scrollable.scrollTop <= 0;
      const isAtBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1;
      if ((isAtTop && e.deltaY < 0) || (isAtBottom && e.deltaY > 0)) {
        e.preventDefault();
      }
    };

    window.addEventListener('touchstart', handleTouchStartScroll, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      window.removeEventListener('touchstart', handleTouchStartScroll);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('wheel', handleWheel);
    };
  }, [isOpen]);

  // Current real-time clock HH:MM in selected location's timezone
  const [currentTime, setCurrentTime] = useState<string>(() => {
    const p = getDateTimePartsInZone(new Date(), zmanim.timeZone || 'Asia/Jerusalem');
    return `${p.hours.toString().padStart(2, '0')}:${p.minutes.toString().padStart(2, '0')}`;
  });

  useEffect(() => {
    const updateTime = () => {
      const p = getDateTimePartsInZone(new Date(), zmanim.timeZone || 'Asia/Jerusalem');
      setCurrentTime(`${p.hours.toString().padStart(2, '0')}:${p.minutes.toString().padStart(2, '0')}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, [zmanim.timeZone]);

  // Helper to convert time string HH:MM into minutes from midnight
  const timeToMinutes = (timeStr?: string): number | null => {
    if (!timeStr) return null;
    const parts = timeStr.split(':');
    if (parts.length < 2) return null;
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return null;
    return h * 60 + m;
  };

  // Determine active prayer window
  const prayerStatus = useMemo(() => {
    const nowMin = timeToMinutes(currentTime);
    const alotTimeStr = zmanim.alotHaShachar || zmanim.alot72min || '05:00';
    const alotMin = timeToMinutes(alotTimeStr);
    const minchaGedolaMin = timeToMinutes(zmanim.minchaGedola);
    const sunsetMin = timeToMinutes(zmanim.sunset);
    const tzeitMin = timeToMinutes(zmanim.tzeitHaKochavim);

    if (nowMin === null || sunsetMin === null || tzeitMin === null) {
      return null;
    }

    // 1. זמן תפילת ערבית: מצאת הכוכבים בלילה ועד עלות השחר בבוקר
    if (nowMin >= tzeitMin || (alotMin !== null && nowMin < alotMin)) {
      return {
        label: 'זמן תפילת ערבית',
        desc: `עד עלות השחר (${alotTimeStr})`,
        activeKey: 'arvit'
      };
    }

    // 2. בין השמשות: משקיעת החמה ועד צאת הכוכבים
    if (nowMin >= sunsetMin && nowMin < tzeitMin) {
      return {
        label: 'בין השמשות (ספק יום ספק לילה)',
        desc: `צאת הכוכבים ב-${zmanim.tzeitHaKochavim}`,
        activeKey: 'twilight'
      };
    }

    // 3. זמן תפילת מנחה: ממנחה גדולה ועד שקיעת החמה
    if (minchaGedolaMin !== null && nowMin >= minchaGedolaMin && nowMin < sunsetMin) {
      const diff = sunsetMin - nowMin;
      const hours = Math.floor(diff / 60);
      const minutes = diff % 60;
      const timeLeftStr = hours > 0 ? `${hours} שעות ו-${minutes} דק׳` : `${minutes} דקות`;
      return {
        label: 'זמן תפילת מנחה',
        desc: `נותרו עוד ${timeLeftStr} לשקיעה (${zmanim.sunset})`,
        activeKey: 'mincha'
      };
    }

    // 4. זמן שחרית: מעלות השחר ועד מנחה גדולה
    if (alotMin !== null && nowMin >= alotMin && (minchaGedolaMin === null || nowMin < minchaGedolaMin)) {
      return {
        label: 'זמן שחרית',
        desc: minchaGedolaMin ? `מנחה גדולה תחל ב-${zmanim.minchaGedola}` : `שקיעה ב-${zmanim.sunset}`,
        activeKey: 'shacharit'
      };
    }

    return null;
  }, [zmanim, currentTime]);

  // Filter cities by search query
  const filteredCities = useMemo(() => {
    if (!searchQuery.trim()) {
      return ISRAELI_CITIES;
    }
    const q = searchQuery.trim().toLowerCase();
    return ISRAELI_CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.region && c.region.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  // Search settlements & global places online when query has 2+ characters
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!showCityPicker || trimmed.length < 2) {
      setRemotePlaces([]);
      setIsSearchingPlaces(false);
      return;
    }

    let cancelled = false;
    setIsSearchingPlaces(true);
    const timer = setTimeout(async () => {
      const results = await searchPlacesOnline(trimmed);
      if (cancelled) return;
      // Deduplicate against local filtered cities
      const localNames = new Set(filteredCities.map((c) => c.name.trim()));
      const filteredRemote = results.filter((r) => !localNames.has(r.name.trim()));
      setRemotePlaces(filteredRemote);
      setIsSearchingPlaces(false);
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, showCityPicker, filteredCities]);

  // Build the complete list of rows: Special Times for TODAY appear first at the top!
  const allZmanimRows = useMemo(() => {
    const rows: Array<{
      label: string;
      time: string;
      icon?: any;
      isMajor?: boolean;
      isSpecial?: boolean;
      highlightType?: 'fast' | 'shabbat' | 'holiday';
      description?: string;
    }> = [];

    // 1. Detect if today is a special day (צום / שישי / שבת / חג) -> prepend to the top!
    const specialRows: SpecialZmanimRow[] = getTodaySpecialZmanimRows(specialTimes);
    for (const s of specialRows) {
      let icon = Clock;
      if (s.highlightType === 'fast') icon = Hourglass;
      else if (s.highlightType === 'shabbat' || s.label.includes('נר') || s.label.includes('הדלקת')) icon = Flame;
      else if (s.highlightType === 'holiday') icon = Sparkles;

      rows.push({
        label: s.label,
        time: s.time,
        icon,
        isMajor: true,
        isSpecial: true,
        highlightType: s.highlightType
      });
    }

    // 2. Standard daily halachic times in chronological order
    const tzitzitTime = zmanim.tzitzitVTefillin || zmanim.misheyakir;

    if (zmanim.alot90min) {
      rows.push({ label: 'עלות השחר 90 ד׳ (מע׳)', time: zmanim.alot90min, icon: Moon });
    }
    if (zmanim.alot72min || zmanim.alotHaShachar) {
      rows.push({
        label: 'עלות השחר 72 ד׳',
        time: zmanim.alot72min || zmanim.alotHaShachar,
        icon: Moon
      });
    }
    if (tzitzitTime) {
      rows.push({ label: 'זמן טלית ותפילין', time: tzitzitTime, icon: Moon });
    }
    rows.push({ label: 'הנץ החמה', time: zmanim.sunrise, icon: Sun });
    if (zmanim.sofZmanShmaMga) {
      rows.push({ label: 'סוף זמן ק״ש למג״א', time: zmanim.sofZmanShmaMga, icon: Clock });
    }
    rows.push({ label: 'סוף זמן ק״ש לגר״א', time: zmanim.sofZmanShmaGra, icon: Clock });
    if (zmanim.sofZmanTfillaMga) {
      rows.push({ label: 'סוף זמן תפילה למג״א', time: zmanim.sofZmanTfillaMga, icon: Clock });
    }
    rows.push({ label: 'סוף זמן תפילה לגר״א', time: zmanim.sofZmanTfilla, icon: Clock });
    rows.push({ label: 'חצות היום והלילה', time: zmanim.chatzot, icon: Sun });
    rows.push({
      label: 'מנחה גדולה',
      time: zmanim.minchaGedola,
      icon: Clock,
      isMajor: prayerStatus?.activeKey === 'mincha'
    });
    rows.push({ label: 'מנחה קטנה', time: zmanim.minchaKetana, icon: Clock });
    rows.push({ label: 'פלג המנחה', time: zmanim.plagHaMincha, icon: Clock });
    rows.push({
      label: 'שקיעה',
      time: zmanim.sunset,
      icon: Sun,
      isMajor: true
    });
    rows.push({
      label: 'צאת הכוכבים',
      time: zmanim.tzeitHaKochavim,
      icon: Sparkles,
      isMajor: prayerStatus?.activeKey === 'arvit' || prayerStatus?.activeKey === 'twilight'
    });
    if (zmanim.tzeitRabbeinuTam) {
      rows.push({ label: 'צאת הכוכבים לר״ת', time: zmanim.tzeitRabbeinuTam, icon: Sparkles });
    }

    return rows;
  }, [specialTimes, zmanim, prayerStatus]);

  const todayNonYomTovHoliday = useMemo(() => {
    return specialTimes.holidays.find((h) => h.isToday && !h.isYomTov) || null;
  }, [specialTimes.holidays]);

  const isTodaySpecial = useMemo(() => {
    return (
      specialTimes.fasts.some((f) => f.isToday) ||
      specialTimes.shabbat.isFriday ||
      specialTimes.shabbat.isShabbat ||
      specialTimes.holidays.some((h) => h.isToday && h.isYomTov)
    );
  }, [specialTimes]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center overscroll-none"
          dir="rtl"
        >
          {/* Backdrop Fade */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="absolute inset-0 bg-black/65 backdrop-blur-xs cursor-pointer"
            onClick={onClose}
          />

          {/* Modal Sheet Window: draggable downwards to close */}
          <motion.div
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.65 }}
            onDragEnd={(_e, info) => {
              if (info.offset.y > 60 || info.velocity.y > 250) {
                onClose();
              }
            }}
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.8 }}
            transition={{
              type: 'spring',
              damping: 30,
              stiffness: 340,
              mass: 0.85
            }}
            className={`relative w-full max-w-lg md:max-w-2xl rounded-t-[28px] sm:rounded-3xl p-4 sm:p-6 shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col z-10 overscroll-contain transition-colors duration-200 ${
              currentTheme === 'blue-white'
                ? 'bg-[#F7F9FC] text-[#13264A] border-t sm:border border-[#D5E0EE] shadow-[0_-10px_35px_rgba(19,38,74,0.12)]'
                : currentTheme === 'antique'
                  ? 'bg-[#EFE6D5] text-[#2C221E] border-t sm:border border-[#CBB898] shadow-[0_-10px_35px_rgba(44,34,30,0.2)]'
                  : currentTheme === 'pomegranate'
                    ? 'bg-[#FCF6F5] text-[#4A1521] border-t sm:border border-[#E2C9C9] shadow-[0_-10px_35px_rgba(74,21,33,0.18)]'
                    : currentTheme === 'oled'
                      ? 'bg-[#0A0A0C] text-[#F5F5F5] border-t sm:border border-[#22242D] shadow-[0_-10px_40px_rgba(0,0,0,0.9)]'
                      : currentTheme === 'bordeaux'
                        ? 'bg-[#1D0E16] text-[#F6ECE8] border-t sm:border border-[#442333] shadow-[0_-10px_40px_rgba(26,12,19,0.8)]'
                        : currentTheme === 'sepia'
                          ? 'bg-[#F4EBD9] text-[#2C1E11] border-t sm:border border-[#DDD0B8] shadow-[0_-10px_35px_rgba(44,30,17,0.15)]'
                          : currentTheme === 'techelet'
                            ? 'bg-[#F0F5FA] text-[#142334] border-t sm:border border-[#D2DFEC] shadow-[0_-10px_35px_rgba(20,35,52,0.12)]'
                            : isDarkMode
                              ? 'bg-[#181B26] text-[#F0EBE1] border-t sm:border border-stone-800 shadow-[0_-10px_40px_rgba(0,0,0,0.6)]'
                              : 'bg-[#FAF8F5] text-[#1E2337] border-t sm:border border-[#EAE3D2] shadow-[0_-10px_35px_rgba(0,0,0,0.12)]'
            }`}
            style={{
              paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.25rem)'
            }}
          >
            {/* Drag Handle (Mobile) */}
            <div
              className="w-full pt-1 pb-3 -mt-2 flex sm:hidden flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none group"
              onPointerDown={(e) => dragControls.start(e)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              role="button"
              tabIndex={0}
              aria-label="החלק למטה לסגירת זמני היום"
            >
              <div
                className={`w-12 h-1.5 rounded-full transition-all duration-200 group-hover:scale-x-115 group-active:scale-x-125 ${
                  currentTheme === 'blue-white'
                    ? 'bg-[#C8D6E8] group-hover:bg-[#9FB7D8] group-active:bg-[#1B4985]'
                    : currentTheme === 'antique'
                      ? 'bg-[#CBB898] group-hover:bg-[#B8A17D] group-active:bg-[#6B241B]'
                      : currentTheme === 'pomegranate'
                        ? 'bg-[#DFC6C6] group-hover:bg-[#CCA9A9] group-active:bg-[#8B0000]'
                        : isDarkMode
                          ? 'bg-stone-600/90 group-hover:bg-stone-500 group-active:bg-[#D4AF37]'
                          : 'bg-stone-300 group-hover:bg-stone-400 group-active:bg-[#C5A059]'
                }`}
              />
            </div>

            {/* Modal Header */}
            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button, [role="button"], input')) return;
                dragControls.start(e);
              }}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className={`flex items-center justify-between pb-3 border-b select-none ${
                currentTheme === 'blue-white'
                  ? 'border-[#DCE5F2]'
                  : currentTheme === 'antique'
                    ? 'border-[#DFD1B8]'
                    : currentTheme === 'pomegranate'
                      ? 'border-[#F2E3E3]'
                      : isDarkMode
                        ? 'border-stone-800'
                        : 'border-[#EAE3D2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs ${
                    currentTheme === 'blue-white'
                      ? 'bg-[#163A70] text-white'
                      : currentTheme === 'antique'
                        ? 'bg-[#6B241B] text-[#F5EFE6]'
                        : currentTheme === 'pomegranate'
                          ? 'bg-[#4A1521] text-[#F5EFE6]'
                          : isDarkMode
                            ? 'bg-stone-800 text-[#D4AF37]'
                            : 'bg-[#1E2337] text-[#D4AF37]'
                  }`}
                >
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    className={`text-lg font-bold font-assistant ${
                      currentTheme === 'blue-white'
                        ? 'text-[#13264A]'
                        : currentTheme === 'antique'
                          ? 'text-[#2C221E]'
                          : currentTheme === 'pomegranate'
                            ? 'text-[#4A1521]'
                            : isDarkMode
                              ? 'text-white'
                              : 'text-[#1E2337]'
                    }`}
                  >
                    לוח זמני היום בהלכה
                  </h3>
                  <p
                    onClick={onToggleNumericHebrewYear}
                    className={`text-xs font-assistant cursor-pointer select-none active:opacity-75 transition-opacity ${
                      currentTheme === 'blue-white'
                        ? 'text-[#5A7194]'
                        : currentTheme === 'antique'
                          ? 'text-[#6E5D4F]'
                          : currentTheme === 'pomegranate'
                            ? 'text-[#805E65]'
                            : isDarkMode
                              ? 'text-stone-400'
                              : 'text-[#7A7468]'
                    }`}
                    title="לחץ להצגת השנה העברית במספר"
                  >
                    {dateInfo.dayName},{' '}
                    {showNumericHebrewYear
                      ? formatHebrewDateWithNumericYear(dateInfo.hebrewDate, dateInfo.hebrewYear)
                      : dateInfo.hebrewDate}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="סגור זמני היום"
                title="סגור"
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer border shrink-0 ${
                  currentTheme === 'blue-white'
                    ? 'border-[#D5E0EE] bg-[#FFFFFF] text-[#13264A] hover:bg-[#EEF3FA]'
                    : currentTheme === 'antique'
                      ? 'border-[#CBB898] bg-[#DFD1B8] text-[#2C221E] hover:bg-[#D5C3A5]'
                      : currentTheme === 'pomegranate'
                        ? 'border-[#E2C9C9] bg-[#F2E3E3] text-[#4A1521] hover:bg-[#EAD4D4]'
                        : isDarkMode
                          ? 'border-stone-800 bg-stone-800/60 text-stone-300 hover:text-white hover:bg-stone-800'
                          : 'border-stone-200 bg-white/80 text-stone-600 hover:text-stone-900 hover:bg-white shadow-2xs'
                }`}
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Location Selector Strip */}
            <div
              className={`pt-2 pb-2.5 flex items-center justify-between border-b text-xs ${
                currentTheme === 'blue-white'
                  ? 'border-[#DCE5F2]'
                  : currentTheme === 'antique'
                    ? 'border-[#DFD1B8]'
                    : currentTheme === 'pomegranate'
                      ? 'border-[#F2E3E3]'
                      : isDarkMode
                        ? 'border-stone-800'
                        : 'border-[#EAE3D2]/70'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0 pr-1">
                {zmanim.isGps ? (
                  <LocateFixed
                    className={`w-4 h-4 shrink-0 animate-pulse ${
                      currentTheme === 'blue-white'
                        ? 'text-[#1B4985]'
                        : currentTheme === 'antique'
                          ? 'text-[#6B241B]'
                          : currentTheme === 'pomegranate'
                            ? 'text-[#8B0000]'
                            : 'text-[#C5A059]'
                    }`}
                  />
                ) : (
                  <MapPin
                    className={`w-4 h-4 shrink-0 ${
                      currentTheme === 'blue-white'
                        ? 'text-[#1B4985]'
                        : currentTheme === 'antique'
                          ? 'text-[#6B241B]'
                          : currentTheme === 'pomegranate'
                            ? 'text-[#8B0000]'
                            : 'text-[#C5A059]'
                    }`}
                  />
                )}
                <span
                  className={`truncate font-bold text-[13px] ${
                    currentTheme === 'blue-white'
                      ? 'text-[#13264A]'
                      : currentTheme === 'antique'
                        ? 'text-[#2C221E]'
                        : currentTheme === 'pomegranate'
                          ? 'text-[#4A1521]'
                          : isDarkMode
                            ? 'text-white'
                            : 'text-[#1E2337]'
                  }`}
                >
                  {zmanim.locationName}
                </span>
                {zmanim.isGps &&
                  (onGetGpsLocation ? (
                    <button
                      type="button"
                      onClick={onGetGpsLocation}
                      title="בקש מהמכשיר מיקום מדויק"
                      className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/30 cursor-pointer transition-transform active:scale-95 hover:bg-emerald-500/30 ${
                        isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                      }`}
                    >
                      GPS מדויק
                    </button>
                  ) : (
                    <span
                      className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/30 ${
                        isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                      }`}
                    >
                      GPS מדויק
                    </span>
                  ))}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onGetGpsLocation && (
                  <button
                    type="button"
                    onClick={onGetGpsLocation}
                    className={`px-2 py-1.5 rounded-lg border transition-all active:scale-95 cursor-pointer shadow-2xs flex items-center gap-1 ${
                      currentTheme === 'blue-white'
                        ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#163A70] hover:bg-[#EEF3FA] hover:border-[#9FB7D8]'
                        : currentTheme === 'antique'
                          ? 'bg-[#DFD1B8] border-[#CBB898] text-[#2C221E] hover:bg-[#D5C3A5]'
                          : currentTheme === 'pomegranate'
                            ? 'bg-[#F2E3E3] border-[#E2C9C9] text-[#4A1521] hover:bg-[#EAD4D4]'
                            : isDarkMode
                              ? 'bg-[#222736] border-stone-700 text-[#D4AF37] hover:bg-[#2C334D]'
                              : 'bg-white border-[#DDD5C5] text-[#4A453A] hover:bg-stone-50'
                    }`}
                    title="בקש מהמכשיר מיקום מדויק"
                  >
                    {isLoadingLocation ? (
                      <RefreshCw
                        className={`w-3.5 h-3.5 animate-spin ${
                          currentTheme === 'blue-white'
                            ? 'text-[#1B4985]'
                            : currentTheme === 'antique'
                              ? 'text-[#6B241B]'
                              : currentTheme === 'pomegranate'
                                ? 'text-[#8B0000]'
                                : 'text-[#C5A059]'
                        }`}
                      />
                    ) : (
                      <LocateFixed
                        className={`w-3.5 h-3.5 ${
                          currentTheme === 'blue-white'
                            ? 'text-[#1B4985]'
                            : currentTheme === 'antique'
                              ? 'text-[#6B241B]'
                              : currentTheme === 'pomegranate'
                                ? 'text-[#8B0000]'
                                : 'text-[#C5A059]'
                        }`}
                      />
                    )}
                    <span className="text-[11px] font-semibold whitespace-nowrap">מיקום מדויק</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowCityPicker(!showCityPicker);
                    setSearchQuery('');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold active:scale-95 transition-all cursor-pointer shadow-2xs border ${
                    currentTheme === 'blue-white'
                      ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#163A70] hover:bg-[#EEF3FA] hover:border-[#9FB7D8]'
                      : currentTheme === 'antique'
                        ? 'bg-[#DFD1B8] border-[#CBB898] text-[#2C221E] hover:bg-[#D5C3A5]'
                        : currentTheme === 'pomegranate'
                          ? 'bg-[#F2E3E3] border-[#E2C9C9] text-[#4A1521] hover:bg-[#EAD4D4]'
                          : isDarkMode
                            ? 'bg-[#222736] border-stone-700 text-[#D4AF37] hover:bg-[#2C334D]'
                            : 'bg-white border-[#DDD5C5] text-[#4A453A] hover:bg-stone-50'
                  }`}
                >
                  {showCityPicker ? 'סגור' : 'החלף מיקום'}
                </button>
              </div>
            </div>

            {/* Location feedback alert banner */}
            {locationMessage && (
              <div
                className={`my-2 p-2.5 rounded-xl border text-xs flex items-start justify-between gap-2 transition-all shadow-2xs ${
                  locationMessage.type === 'success'
                    ? isDarkMode
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : locationMessage.type === 'error'
                      ? isDarkMode
                        ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                        : 'bg-rose-50 border-rose-300 text-rose-800'
                      : isDarkMode
                        ? 'bg-blue-950/40 border-blue-500/40 text-blue-300'
                        : 'bg-blue-50 border-blue-300 text-blue-800'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  {locationMessage.type === 'success' && (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500 mt-0.5" />
                  )}
                  {locationMessage.type === 'error' && (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                  )}
                  {locationMessage.type === 'info' &&
                    (isLoadingLocation ? (
                      <RefreshCw className="w-4 h-4 shrink-0 text-blue-500 animate-spin mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 shrink-0 text-blue-500 mt-0.5" />
                    ))}
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <span className="leading-relaxed font-medium">{locationMessage.text}</span>
                    {locationMessage.actionUrl && locationMessage.actionLabel && (
                      <a
                        href={locationMessage.actionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center self-start gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${
                          isDarkMode
                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-200 hover:bg-rose-500/30'
                            : 'bg-white border-rose-300 text-rose-800 hover:bg-rose-100'
                        }`}
                      >
                        <LocateFixed className="w-3 h-3 shrink-0" />
                        <span>{locationMessage.actionLabel}</span>
                      </a>
                    )}
                  </div>
                </div>
                {onClearLocationMessage && (
                  <button
                    type="button"
                    onClick={onClearLocationMessage}
                    className={`p-1 rounded-md opacity-70 hover:opacity-100 shrink-0 cursor-pointer ${
                      isDarkMode ? 'hover:bg-white/10' : 'hover:bg-black/10'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* City Picker Dropdown */}
            {showCityPicker && (
              <div
                className={`p-3 rounded-2xl my-2 border animate-in fade-in zoom-in-95 duration-150 flex flex-col gap-2 ${
                  currentTheme === 'blue-white'
                    ? 'bg-[#EEF3FA] border-[#D5E0EE]'
                    : currentTheme === 'antique'
                      ? 'bg-[#DFD1B8]/70 border-[#CBB898]'
                      : currentTheme === 'pomegranate'
                        ? 'bg-[#F2E3E3]/70 border-[#E2C9C9]'
                        : isDarkMode
                          ? 'bg-[#222736] border-stone-700'
                          : 'bg-[#F4EFE6] border-[#E0D7C4]'
                }`}
              >
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="חפש עיר, יישוב, מושב או מקום בעולם..."
                    className={`w-full border rounded-xl px-3 py-2 pr-9 text-xs focus:outline-none focus:ring-2 ${
                      currentTheme === 'blue-white'
                        ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#13264A] placeholder-[#6E84A6] focus:ring-[#1B4985]/30'
                        : currentTheme === 'antique'
                          ? 'bg-[#EFE6D5] border-[#CBB898] text-[#2C221E] placeholder-[#6E5D4F] focus:ring-[#6B241B]/35'
                          : currentTheme === 'pomegranate'
                            ? 'bg-[#FFFFFF] border-[#E2C9C9] text-[#4A1521] placeholder-[#805E65] focus:ring-[#8B0000]/35'
                            : isDarkMode
                              ? 'bg-[#181B26] border-stone-700 text-white placeholder-stone-400 focus:ring-[#C5A059]/50'
                              : 'bg-white border-[#DDD5C5] text-[#1E2337] placeholder-[#9C9484] focus:ring-[#C5A059]/50'
                    }`}
                    autoFocus
                  />
                  <Search
                    className={`w-4 h-4 absolute right-3 top-2.5 pointer-events-none ${
                      currentTheme === 'blue-white'
                        ? 'text-[#5A7194]'
                        : currentTheme === 'antique'
                          ? 'text-[#6E5D4F]'
                          : currentTheme === 'pomegranate'
                            ? 'text-[#805E65]'
                            : 'text-stone-400'
                    }`}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className={`absolute left-2.5 top-2 text-xs font-bold px-1 cursor-pointer ${
                        isDarkMode ? 'text-stone-400 hover:text-white' : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      ✕
                    </button>
                  )}
                </div>

                {onGetGpsLocation && (
                  <button
                    type="button"
                    onClick={() => {
                      onGetGpsLocation();
                      setShowCityPicker(false);
                      setSearchQuery('');
                    }}
                    className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                      currentTheme === 'blue-white'
                        ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#163A70] hover:bg-[#E7EFF9]'
                        : currentTheme === 'antique'
                          ? 'bg-[#EFE6D5] border-[#CBB898] text-[#2C221E] hover:bg-[#E5D7BF]'
                          : currentTheme === 'pomegranate'
                            ? 'bg-[#FFFFFF] border-[#E2C9C9] text-[#4A1521] hover:bg-[#F9EDED]'
                            : isDarkMode
                              ? 'bg-[#181B26] border-stone-700 text-[#D4AF37] hover:bg-[#2A3045]'
                              : 'bg-white border-[#DDD5C5] text-[#4A453A] hover:bg-[#FAF7F0]'
                    }`}
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    <span>בקש מיקום מדויק מהמכשיר</span>
                  </button>
                )}

                <div className="max-h-52 overflow-y-auto pr-1 no-scrollbar space-y-2">
                  {filteredCities.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                      {filteredCities.map((city: IsraeliCity) => (
                        <button
                          key={city.name}
                          onClick={() => {
                            onSelectCity(city);
                            setShowCityPicker(false);
                            setSearchQuery('');
                          }}
                          className={`text-right text-xs py-2 px-2.5 rounded-xl border transition-all truncate active:scale-95 cursor-pointer ${
                            zmanim.locationName === city.name
                              ? currentTheme === 'blue-white'
                                ? 'bg-[#163A70] text-white font-bold border-[#163A70] shadow-xs'
                                : currentTheme === 'antique'
                                  ? 'bg-[#6B241B] text-[#F5EFE6] font-bold border-[#6B241B] shadow-xs'
                                  : currentTheme === 'pomegranate'
                                    ? 'bg-[#4A1521] text-[#FFFFFF] font-bold border-[#4A1521] shadow-xs'
                                    : isDarkMode
                                      ? 'bg-[#D4AF37] text-black font-bold border-[#D4AF37]'
                                      : 'bg-[#1E2337] text-white border-[#1E2337] font-bold shadow-xs'
                              : currentTheme === 'blue-white'
                                ? 'bg-[#FFFFFF] text-[#13264A] border-[#D5E0EE] hover:border-[#1B4985]'
                                : currentTheme === 'antique'
                                  ? 'bg-[#EFE6D5] text-[#2C221E] border-[#CBB898] hover:border-[#6B241B]'
                                  : currentTheme === 'pomegranate'
                                    ? 'bg-[#FFFFFF] text-[#4A1521] border-[#E2C9C9] hover:border-[#8B0000]'
                                    : isDarkMode
                                      ? 'bg-[#181B26] text-stone-300 border-stone-700 hover:border-[#D4AF37]'
                                      : 'bg-white text-[#1E2337] border-[#E0D7C4] hover:border-[#C5A059]'
                          }`}
                        >
                          {city.name}
                        </button>
                      ))}
                    </div>
                  )}

                  {searchQuery.trim().length >= 2 && (isSearchingPlaces || remotePlaces.length > 0) && (
                    <div className="pt-1 border-t border-black/10 dark:border-white/10">
                      <div
                        className={`text-[10.5px] font-semibold mb-1.5 flex items-center gap-1.5 ${
                          isDarkMode ? 'text-stone-400' : 'text-stone-600'
                        }`}
                      >
                        {isSearchingPlaces && <RefreshCw className="w-3 h-3 animate-spin" />}
                        <span>{isSearchingPlaces ? 'מחפש יישובים ומקומות נוספים...' : 'יישובים ומקומות נוספים'}</span>
                      </div>
                      {remotePlaces.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {remotePlaces.map((place, pIdx) => (
                            <button
                              key={`${place.name}-${place.lat}-${place.lng}-${pIdx}`}
                              onClick={() => {
                                onSelectCity({
                                  name: place.name,
                                  lat: place.lat,
                                  lng: place.lng,
                                  elevation: place.elevation,
                                  timeZone: place.timeZone
                                });
                                setShowCityPicker(false);
                                setSearchQuery('');
                              }}
                              className={`text-right text-xs py-2 px-2.5 rounded-xl border transition-all active:scale-95 cursor-pointer flex items-center justify-between gap-2 ${
                                currentTheme === 'blue-white'
                                  ? 'bg-[#FFFFFF] text-[#13264A] border-[#D5E0EE] hover:border-[#1B4985]'
                                  : currentTheme === 'antique'
                                    ? 'bg-[#EFE6D5] text-[#2C221E] border-[#CBB898] hover:border-[#6B241B]'
                                    : currentTheme === 'pomegranate'
                                      ? 'bg-[#FFFFFF] text-[#4A1521] border-[#E2C9C9] hover:border-[#8B0000]'
                                      : isDarkMode
                                        ? 'bg-[#181B26] text-stone-200 border-stone-700 hover:border-[#D4AF37]'
                                        : 'bg-white text-[#1E2337] border-[#E0D7C4] hover:border-[#C5A059]'
                              }`}
                            >
                              <div className="min-w-0 w-full">
                                <div className="font-semibold truncate">{place.name}</div>
                                {place.region && (
                                  <div className={`text-[10.5px] truncate ${isDarkMode ? 'text-stone-400' : 'text-stone-500'}`}>
                                    {place.region}
                                  </div>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {filteredCities.length === 0 && !isSearchingPlaces && remotePlaces.length === 0 && (
                    <div
                      className={`py-4 text-center text-xs ${
                        currentTheme === 'blue-white'
                          ? 'text-[#5A7194]'
                          : currentTheme === 'antique'
                            ? 'text-[#6E5D4F]'
                            : currentTheme === 'pomegranate'
                              ? 'text-[#805E65]'
                              : isDarkMode
                                ? 'text-stone-400'
                                : 'text-[#7A7468]'
                      }`}
                    >
                      לא נמצא יישוב תואם ל-"<span className="font-semibold">{searchQuery}</span>"
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Live Active Prayer Status Banner */}
            {prayerStatus && (
              <div
                className={`my-2 px-3 py-2 rounded-xl flex items-center justify-between text-xs border-[1.5px] ${
                  currentTheme === 'blue-white'
                    ? 'bg-[#EEF3FA] border-[#1B4985]/40 text-[#13264A]'
                    : currentTheme === 'antique'
                      ? 'bg-[#DFD1B8] border-[#6B241B]/50 text-[#2C221E]'
                      : currentTheme === 'pomegranate'
                        ? 'bg-[#F2E3E3] border-[#8B0000]/45 text-[#4A1521]'
                        : isDarkMode
                          ? 'bg-[#D4AF37]/15 border-[#D4AF37]/50 text-[#FAF8F5]'
                          : 'bg-amber-50 border-[#D4AF37]/70 text-[#1E2337]'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span
                    className={`w-2 h-2 rounded-full animate-pulse ${
                      currentTheme === 'blue-white'
                        ? 'bg-[#163A70]'
                        : currentTheme === 'antique'
                          ? 'bg-[#6B241B]'
                          : currentTheme === 'pomegranate'
                            ? 'bg-[#8B0000]'
                            : 'bg-[#D4AF37]'
                    }`}
                  />
                  <span>{prayerStatus.label}</span>
                </div>
                <span
                  className={`text-[11.5px] font-semibold ${
                    currentTheme === 'blue-white'
                      ? 'text-[#1B4985]'
                      : currentTheme === 'antique'
                        ? 'text-[#6B241B]'
                        : currentTheme === 'pomegranate'
                          ? 'text-[#8B0000]'
                          : isDarkMode
                            ? 'text-[#E6C665]'
                            : 'text-[#8C6D37]'
                  }`}
                >
                  {prayerStatus.desc}
                </span>
              </div>
            )}

            {/* Contiguous Zmanim List: Special Times for TODAY appear directly before all times! */}
            <div ref={zmanimScrollRef} className="overflow-y-auto overscroll-contain pt-1 space-y-1.5 flex-1 pr-0.5 no-scrollbar">
              {allZmanimRows.map((row, idx) => {
                const Icon = row.icon || Clock;
                const isHighlighted = row.isMajor || row.isSpecial;
                const prevRow = idx > 0 ? allZmanimRows[idx - 1] : null;

                // קו מפריד בין צאת שבת (או זמנים מיוחדים) לבין עלות השחר
                const isAlotHaShachar = row.label.includes('עלות השחר');
                const prevIsShabbatOrSpecial =
                  prevRow &&
                  (prevRow.label.includes('שבת') ||
                    prevRow.label.includes('צאת') ||
                    prevRow.isSpecial);
                const showDividerBefore = isAlotHaShachar && prevIsShabbatOrSpecial;

                return (
                  <React.Fragment key={idx}>
                    {showDividerBefore && (
                      <div className="py-2.5 px-1">
                        <div
                          className={`h-[1.5px] w-full rounded-full transition-colors ${
                            currentTheme === 'blue-white'
                              ? 'bg-[#D5E0EE]'
                              : currentTheme === 'antique'
                                ? 'bg-[#CBB898]'
                                : currentTheme === 'pomegranate'
                                  ? 'bg-[#E2C9C9]'
                                  : isDarkMode
                                    ? 'bg-stone-700/80 shadow-xs'
                                    : 'bg-[#DDD4C1] shadow-2xs'
                          }`}
                        />
                      </div>
                    )}
                    <div
                      className={`flex items-center justify-between p-2.5 sm:p-3 rounded-2xl border transition-all duration-200 ${
                        isHighlighted
                          ? currentTheme === 'blue-white'
                            ? 'bg-[#EEF3FA] border-[#9FB7D8] shadow-2xs'
                            : currentTheme === 'antique'
                              ? 'bg-[#DFD1B8] border-[#6B241B]/55 shadow-2xs'
                              : currentTheme === 'pomegranate'
                                ? 'bg-[#F2E3E3] border-[#8B0000]/50 shadow-2xs'
                                : isDarkMode
                                  ? 'bg-[#292318] border-[#D4AF37]/70 ring-1 ring-[#D4AF37]/30 shadow-xs'
                                  : 'bg-amber-50/90 border-[#D4AF37]/80 shadow-2xs'
                          : currentTheme === 'blue-white'
                            ? 'bg-[#FFFFFF] border-[#D5E0EE] hover:border-[#9FB7D8]'
                            : currentTheme === 'antique'
                              ? 'bg-[#F4EDE0] border-[#CBB898] hover:border-[#6B241B]/50'
                              : currentTheme === 'pomegranate'
                                ? 'bg-[#FFFFFF] border-[#E2C9C9] hover:border-[#8B0000]/50'
                                : isDarkMode
                                  ? 'bg-[#222736] border-stone-800 hover:border-stone-700'
                                  : 'bg-white border-[#E8DFD1] hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-1">
                        <div
                          className={`w-7.5 h-7.5 rounded-xl flex items-center justify-center shrink-0 ${
                            row.isSpecial
                              ? row.highlightType === 'fast'
                                ? isDarkMode
                                  ? 'bg-rose-500/20 text-rose-400 shadow-2xs'
                                  : 'bg-rose-100 text-rose-600 shadow-2xs'
                                : row.highlightType === 'holiday'
                                  ? isDarkMode
                                    ? 'bg-indigo-500/20 text-indigo-400 shadow-2xs'
                                    : 'bg-indigo-100 text-indigo-600 shadow-2xs'
                                  : isDarkMode
                                    ? 'bg-amber-500/20 text-amber-400 shadow-2xs'
                                    : 'bg-amber-100 text-amber-600 shadow-2xs'
                              : isHighlighted
                                ? currentTheme === 'blue-white'
                                  ? 'bg-[#163A70] text-white shadow-2xs'
                                  : currentTheme === 'antique'
                                    ? 'bg-[#6B241B] text-[#F5EFE6] shadow-2xs'
                                    : currentTheme === 'pomegranate'
                                      ? 'bg-[#4A1521] text-[#F5EFE6] shadow-2xs'
                                      : 'bg-[#D4AF37] text-black font-bold shadow-2xs'
                                : currentTheme === 'blue-white'
                                  ? 'bg-[#EEF3FA] text-[#163A70]'
                                  : currentTheme === 'antique'
                                    ? 'bg-[#DFD1B8] text-[#6B241B]'
                                    : currentTheme === 'pomegranate'
                                      ? 'bg-[#F2E3E3] text-[#4A1521]'
                                      : isDarkMode
                                        ? 'bg-[#181B26] text-[#D4AF37]'
                                        : 'bg-[#F2ECE1] text-[#7A7468]'
                          }`}
                        >
                          <Icon className={row.isSpecial ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
                        </div>
                        <span
                          className={`font-bold tracking-tight font-assistant ${
                            row.isSpecial
                              ? 'text-[15px] sm:text-[16px] leading-snug'
                              : 'text-[14px] sm:text-[15px] truncate'
                          } ${
                            isHighlighted
                              ? currentTheme === 'blue-white'
                                ? 'text-[#13264A]'
                                : currentTheme === 'antique'
                                  ? 'text-[#2C221E]'
                                  : currentTheme === 'pomegranate'
                                    ? 'text-[#4A1521]'
                                    : isDarkMode
                                      ? 'text-[#D4AF37]'
                                      : 'text-[#1E2337]'
                              : currentTheme === 'blue-white'
                                ? 'text-[#13264A]'
                                : currentTheme === 'antique'
                                  ? 'text-[#2C221E]'
                                  : currentTheme === 'pomegranate'
                                    ? 'text-[#4A1521]'
                                    : isDarkMode
                                      ? 'text-white'
                                      : 'text-[#2D2A24]'
                          }`}
                        >
                          {row.label}
                        </span>
                      </div>

                      <div
                        className={`text-left font-sans font-extrabold tracking-normal tabular-nums pl-1 shrink-0 ${
                          row.isSpecial ? 'text-[17px] sm:text-[18px]' : 'text-[16px] sm:text-[17px]'
                        } ${
                          isHighlighted
                            ? currentTheme === 'blue-white'
                              ? 'text-[#163A70]'
                              : currentTheme === 'antique'
                                ? 'text-[#6B241B]'
                                : currentTheme === 'pomegranate'
                                  ? 'text-[#4A1521]'
                                  : isDarkMode
                                    ? 'text-[#D4AF37]'
                                    : 'text-black'
                            : currentTheme === 'blue-white'
                              ? 'text-[#13264A]'
                              : currentTheme === 'antique'
                                ? 'text-[#2C221E]'
                                : currentTheme === 'pomegranate'
                                  ? 'text-[#4A1521]'
                                  : isDarkMode
                                    ? 'text-stone-200'
                                    : 'text-black'
                        }`}
                      >
                        {row.time}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}

              {/* Moadim, Shabbat & Fasts Section */}
              {(todayNonYomTovHoliday || !isTodaySpecial || upcomingHoliday || upcomingFast) && (
                <div className="pt-4 pb-1 flex items-center gap-3">
                  <span
                    className={`text-[13.5px] sm:text-sm font-extrabold font-assistant tracking-tight shrink-0 ${moadimTheme.sectionHeading}`}
                  >
                    זמני המועדים הקרובים
                  </span>
                  <div className={`h-px flex-1 ${moadimTheme.rule}`} />
                </div>
              )}

              {/* Today's Non-Yom-Tov Holiday Card (Collapsed by default, expandable to view hours) */}
              {todayNonYomTovHoliday && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleToggleTodayHoliday}
                    className={`w-full py-3 px-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer min-h-[54px] ${moadimTheme.featuredCard}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          todayNonYomTovHoliday.chanukahTimes
                            ? moadimTheme.iconShabbat
                            : moadimTheme.iconHoliday
                        }`}
                      >
                        {todayNonYomTovHoliday.chanukahTimes ? (
                          <Flame className="w-4.5 h-4.5" />
                        ) : (
                          <Sparkles className="w-4.5 h-4.5" />
                        )}
                      </div>
                      <div className="flex flex-col items-start text-right min-w-0">
                        <span className={`text-[14px] sm:text-[15px] font-bold leading-snug ${moadimTheme.title}`}>
                          {todayNonYomTovHoliday.countdownText || `היום ${todayNonYomTovHoliday.name}`}
                        </span>
                        {!todayNonYomTovHoliday.hideDateSubtitle && (
                          <span className={`text-[12.5px] sm:text-[13px] font-medium mt-0.5 ${moadimTheme.sub}`}>
                            {todayNonYomTovHoliday.hebrewDateStr} · {todayNonYomTovHoliday.gregorianDateStr}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className={`flex items-center gap-1 text-[12.5px] font-bold shrink-0 ${moadimTheme.accent}`}>
                      <span>{showTodayHoliday ? 'הסתר' : 'הצג'}</span>
                      {showTodayHoliday ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {showTodayHoliday && (
                      <motion.div
                        key="today-holiday-details"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className={`mt-2 p-3.5 rounded-2xl border space-y-2.5 ${moadimTheme.panel}`}>
                          {todayNonYomTovHoliday.chanukahTimes?.isLightingToday && (
                            <>
                              <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                                <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                                  <Flame className="w-4 h-4 shrink-0" />
                                  <span>{todayNonYomTovHoliday.chanukahTimes.lightingLabel}</span>
                                </span>
                                <span className={`text-[16px] sm:text-[17px] font-extrabold font-sans tabular-nums shrink-0 ${moadimTheme.time}`}>
                                  {todayNonYomTovHoliday.chanukahTimes.lightingTime}
                                </span>
                              </div>
                              <div
                                className={`flex items-center justify-between gap-3 ${
                                  todayNonYomTovHoliday.chanukahTimes.isFridayLighting || todayNonYomTovHoliday.specialNotes
                                    ? `pb-2 border-b ${moadimTheme.divider}`
                                    : 'pt-0.5'
                                }`}
                              >
                                <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.title}`}>
                                  <Clock className="w-4 h-4 shrink-0 opacity-80" />
                                  <span>{todayNonYomTovHoliday.chanukahTimes.minBurnLabel}</span>
                                </span>
                                <span className={`text-[16px] sm:text-[17px] font-extrabold font-sans tabular-nums shrink-0 ${moadimTheme.time}`}>
                                  {todayNonYomTovHoliday.chanukahTimes.minBurnUntilTime}
                                </span>
                              </div>
                              {todayNonYomTovHoliday.chanukahTimes.isFridayLighting && (
                                <div className={`p-3 rounded-xl border text-[13px] sm:text-[13.5px] leading-relaxed font-medium ${moadimTheme.noteBox}`}>
                                  בערב שבת מדליקים נרות חנוכה לפני כניסת השבת, ויש לשים שמן או נר ארוך שיבערו לפחות עד {todayNonYomTovHoliday.chanukahTimes.minBurnUntilTime}.
                                </div>
                              )}
                            </>
                          )}

                          {todayNonYomTovHoliday.specialNotes && (
                            <div className={`p-3 rounded-xl border text-[13px] sm:text-[13.5px] leading-relaxed font-medium ${moadimTheme.noteBox}`}>
                              {todayNonYomTovHoliday.specialNotes}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Upcoming Shabbat Card */}
              {!specialTimes.shabbat.isFriday && !specialTimes.shabbat.isShabbat && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleToggleUpcomingShabbat}
                    className={`w-full py-3 px-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer min-h-[54px] ${moadimTheme.card}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${moadimTheme.iconShabbat}`}>
                        <Flame className="w-4.5 h-4.5" />
                      </div>
                      <span className={`text-[14px] sm:text-[15px] font-bold leading-snug text-right ${moadimTheme.title}`}>
                        זמני שבת הקרובה · {specialTimes.shabbat.parasha}
                      </span>
                    </div>
                    <div className={`flex items-center gap-1 text-[12.5px] font-bold shrink-0 ${moadimTheme.accent}`}>
                      <span>{showUpcomingShabbat ? 'הסתר' : 'הצג'}</span>
                      {showUpcomingShabbat ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {showUpcomingShabbat && (
                      <motion.div
                        key="shabbat-details"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div
                          ref={shabbatDetailsRef}
                          className={`mt-2 p-3.5 rounded-2xl border space-y-2.5 ${moadimTheme.panel}`}
                        >
                          <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                            <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                              <Flame className="w-4 h-4 shrink-0" /> כניסת השבת (הדלקת נרות)
                            </span>
                            <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums ${moadimTheme.time}`}>
                              {specialTimes.shabbat.candleLighting}
                            </span>
                          </div>
                          <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                            <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                              <Sparkles className="w-4 h-4 shrink-0" /> יציאת השבת (מוצ״ש)
                            </span>
                            <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums ${moadimTheme.time}`}>
                              {specialTimes.shabbat.havdalah}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3 pt-0.5">
                            <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.sub}`}>
                              <Sparkles className="w-4 h-4 shrink-0" /> צאת השבת לרבנו תם
                            </span>
                            <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums ${moadimTheme.time}`}>
                              {specialTimes.shabbat.havdalahRT}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Upcoming Holiday Card (Expandable for Yom Tov, Chanukah, and all Moadim) */}
              {upcomingHoliday && (
                <div className="pt-1">
                  {upcomingHoliday.isYomTov || upcomingHoliday.chanukahTimes || upcomingHoliday.specialNotes ? (
                    <>
                      <button
                        type="button"
                        onClick={handleToggleUpcomingHoliday}
                        className={`w-full py-3 px-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer min-h-[54px] ${moadimTheme.card}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              upcomingHoliday.chanukahTimes
                                ? moadimTheme.iconShabbat
                                : moadimTheme.iconHoliday
                            }`}
                          >
                            {upcomingHoliday.chanukahTimes ? (
                              <Flame className="w-4.5 h-4.5" />
                            ) : (
                              <Sparkles className="w-4.5 h-4.5" />
                            )}
                          </div>
                          <div className="flex flex-col items-start text-right min-w-0">
                            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                              <span className={`text-[14px] sm:text-[15px] font-bold leading-snug ${moadimTheme.title}`}>
                                המועד הקרוב: {upcomingHoliday.name}
                              </span>
                              {upcomingHoliday.countdownText && (
                                <span className={`text-[12.5px] sm:text-[13px] font-bold ${moadimTheme.accent}`}>
                                  · {upcomingHoliday.countdownText}
                                </span>
                              )}
                            </div>
                            <span className={`text-[12.5px] sm:text-[13px] font-medium mt-0.5 ${moadimTheme.sub}`}>
                              {upcomingHoliday.hebrewDateStr} · {upcomingHoliday.gregorianDateStr}
                            </span>
                          </div>
                        </div>
                        <div className={`flex items-center gap-1 text-[12.5px] font-bold shrink-0 ${moadimTheme.accent}`}>
                          <span>{showUpcomingHoliday ? 'הסתר' : 'הצג'}</span>
                          {showUpcomingHoliday ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {showUpcomingHoliday && (
                          <motion.div
                            key="holiday-details"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div className={`mt-2 p-3.5 rounded-2xl border space-y-2.5 ${moadimTheme.panel}`}>
                              <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                                <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                                  <Calendar className="w-4 h-4 shrink-0" /> תאריך המועד
                                </span>
                                <span className={`text-[13.5px] sm:text-[14px] font-bold text-left ${moadimTheme.time}`}>
                                  {upcomingHoliday.hebrewDateStr} ({upcomingHoliday.gregorianDateStr})
                                </span>
                              </div>

                              {upcomingHoliday.chanukahTimes ? (
                                <>
                                  <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                                    <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                                      <Flame className="w-4 h-4 shrink-0" /> {upcomingHoliday.chanukahTimes.lightingLabel}
                                    </span>
                                    <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                                      {upcomingHoliday.chanukahTimes.lightingTime}
                                    </span>
                                  </div>
                                  {upcomingHoliday.chanukahTimes.isFridayLighting && (
                                    <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                                      <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.sub}`}>
                                        <Sparkles className="w-4 h-4 shrink-0" /> הדלקה בימי חול (צאת הכוכבים)
                                      </span>
                                      <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                                        {upcomingHoliday.chanukahTimes.tzeitTime}
                                      </span>
                                    </div>
                                  )}
                                  <div className={`flex items-center justify-between gap-3 ${upcomingHoliday.specialNotes ? `pb-2 border-b ${moadimTheme.divider}` : 'pt-0.5'}`}>
                                    <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.title}`}>
                                      <Clock className="w-4 h-4 shrink-0 opacity-80" /> {upcomingHoliday.chanukahTimes.minBurnLabel}
                                    </span>
                                    <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                                      {upcomingHoliday.chanukahTimes.minBurnUntilTime}
                                    </span>
                                  </div>
                                </>
                              ) : upcomingHoliday.isYomTov ? (
                                <>
                                  <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                                    <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                                      <Flame className="w-4 h-4 shrink-0" /> {upcomingHoliday.entryLabel || 'כניסת החג (הדלקת נרות)'}
                                    </span>
                                    <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                                      {upcomingHoliday.entryTime}
                                    </span>
                                  </div>
                                  <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                                    <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                                      <Sparkles className="w-4 h-4 shrink-0" /> {upcomingHoliday.exitLabel || 'צאת החג'}
                                    </span>
                                    <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                                      {upcomingHoliday.exitTime}
                                    </span>
                                  </div>
                                  {upcomingHoliday.exitTimeRT && (
                                    <div
                                      className={`flex items-center justify-between gap-3 ${
                                        upcomingHoliday.specialNotes ? `pb-2 border-b ${moadimTheme.divider}` : 'pt-0.5'
                                      }`}
                                    >
                                      <span className={`text-[13.5px] sm:text-[14px] font-bold ${moadimTheme.sub}`}>
                                        צאת החג לרבנו תם
                                      </span>
                                      <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                                        {upcomingHoliday.exitTimeRT}
                                      </span>
                                    </div>
                                  )}
                                </>
                              ) : null}

                              {upcomingHoliday.chanukahTimes?.isFridayLighting && (
                                <div className={`p-3 rounded-xl border text-[13px] sm:text-[13.5px] leading-relaxed font-medium ${moadimTheme.noteBox}`}>
                                  נר ראשון חל בערב שבת — מדליקים נרות חנוכה לפני הדלקת נרות שבת, ומוודאים שידלקו לפחות עד {upcomingHoliday.chanukahTimes.minBurnUntilTime} (חצי שעה מצאת הכוכבים).
                                </div>
                              )}

                              {upcomingHoliday.specialNotes && (
                                <div className={`p-3 rounded-xl border text-[13px] sm:text-[13.5px] leading-relaxed font-medium ${moadimTheme.noteBox}`}>
                                  {upcomingHoliday.specialNotes}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : (
                    <div className={`w-full py-3 px-3.5 rounded-2xl border flex items-center justify-between gap-3 ${moadimTheme.card}`}>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${moadimTheme.iconHoliday}`}>
                          <Sparkles className="w-4.5 h-4.5" />
                        </div>
                        <div className="flex flex-col items-start text-right min-w-0">
                          <span className={`text-[14px] sm:text-[15px] font-bold leading-snug ${moadimTheme.title}`}>
                            המועד הקרוב: {upcomingHoliday.name} ({upcomingHoliday.countdownText})
                          </span>
                          <span className={`text-[12.5px] sm:text-[13px] font-medium mt-0.5 ${moadimTheme.sub}`}>
                            {upcomingHoliday.hebrewDateStr} · {upcomingHoliday.gregorianDateStr}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Upcoming Fast Card */}
              {upcomingFast && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleToggleUpcomingFast}
                    className={`w-full py-3 px-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer min-h-[54px] ${moadimTheme.card}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${moadimTheme.iconFast}`}>
                        <Hourglass className="w-4.5 h-4.5" />
                      </div>
                      <div className="flex flex-col items-start text-right min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                          <span className={`text-[14px] sm:text-[15px] font-bold leading-snug ${moadimTheme.title}`}>
                            הצום הקרוב: {upcomingFast.name}
                          </span>
                          {upcomingFast.countdownText && (
                            <span className={`text-[12.5px] sm:text-[13px] font-bold ${moadimTheme.accent}`}>
                              · {upcomingFast.countdownText}
                            </span>
                          )}
                        </div>
                        <span className={`text-[12.5px] sm:text-[13px] font-medium mt-0.5 ${moadimTheme.sub}`}>
                          {upcomingFast.hebrewDateStr} · {upcomingFast.gregorianDateStr}
                        </span>
                      </div>
                    </div>
                    <div className={`flex items-center gap-1 text-[12.5px] font-bold shrink-0 ${moadimTheme.accent}`}>
                      <span>{showUpcomingFast ? 'הסתר' : 'הצג'}</span>
                      {showUpcomingFast ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {showUpcomingFast && (
                      <motion.div
                        key="fast-details"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className={`mt-2 p-3.5 rounded-2xl border space-y-2.5 ${moadimTheme.panel}`}>
                          <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                            <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                              <Calendar className="w-4 h-4 shrink-0" /> תאריך הצום
                            </span>
                            <span className={`text-[13.5px] sm:text-[14px] font-bold text-left ${moadimTheme.time}`}>
                              {upcomingFast.hebrewDateStr} ({upcomingFast.gregorianDateStr})
                            </span>
                          </div>
                          <div className={`flex items-center justify-between gap-3 pb-2 border-b ${moadimTheme.divider}`}>
                            <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                              <Hourglass className="w-4 h-4 shrink-0" /> {upcomingFast.startLabel || 'כניסת הצום'}
                            </span>
                            <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                              {upcomingFast.startTime}
                            </span>
                          </div>
                          <div
                            className={`flex items-center justify-between gap-3 ${
                              upcomingFast.endTimeRT || upcomingFast.customsNotes ? `pb-2 border-b ${moadimTheme.divider}` : 'pt-0.5'
                            }`}
                          >
                            <span className={`text-[13.5px] sm:text-[14px] font-bold flex items-center gap-2 ${moadimTheme.accent}`}>
                              <Sparkles className="w-4 h-4 shrink-0" /> {upcomingFast.endLabel || 'צאת הצום'}
                            </span>
                            <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                              {upcomingFast.endTime}
                            </span>
                          </div>
                          {upcomingFast.endTimeRT && (
                            <div
                              className={`flex items-center justify-between gap-3 ${
                                upcomingFast.customsNotes ? `pb-2 border-b ${moadimTheme.divider}` : 'pt-0.5'
                              }`}
                            >
                              <span className={`text-[13.5px] sm:text-[14px] font-bold ${moadimTheme.sub}`}>
                                צאת הצום לרבנו תם
                              </span>
                              <span className={`font-extrabold font-sans text-[16px] sm:text-[17px] tabular-nums shrink-0 ${moadimTheme.time}`}>
                                {upcomingFast.endTimeRT}
                              </span>
                            </div>
                          )}
                          {upcomingFast.customsNotes && (
                            <div className={`p-3 rounded-xl border text-[13px] sm:text-[13.5px] leading-relaxed font-medium ${moadimTheme.noteBox}`}>
                              {upcomingFast.customsNotes}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              className={`pt-2.5 mt-2 border-t shrink-0 ${
                currentTheme === 'blue-white'
                  ? 'border-[#DCE5F2]'
                  : currentTheme === 'antique'
                    ? 'border-[#DFD1B8]'
                    : currentTheme === 'pomegranate'
                      ? 'border-[#F2E3E3]'
                      : isDarkMode
                        ? 'border-stone-800'
                        : 'border-[#EAE3D2]'
              }`}
            >
              <button
                type="button"
                onClick={onClose}
                className={`w-full py-3 text-sm font-bold rounded-xl active:scale-[0.99] transition-all cursor-pointer font-assistant tracking-wide shadow-xs ${
                  currentTheme === 'blue-white'
                    ? 'bg-[#163A70] text-white hover:bg-[#1B4985]'
                    : currentTheme === 'antique'
                      ? 'bg-[#6B241B] text-[#F5EFE6] hover:bg-[#561C15]'
                      : currentTheme === 'pomegranate'
                        ? 'bg-[#4A1521] text-[#FFFFFF] hover:bg-[#3A1019]'
                        : isDarkMode
                          ? 'bg-[#D4AF37] text-black font-bold hover:bg-[#C5A059]'
                          : 'bg-[#1E2337] text-[#FAF8F5] hover:bg-[#2A314D]'
                }`}
              >
                סגור
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
