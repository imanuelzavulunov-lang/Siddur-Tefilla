import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Clock, Sliders, Sparkles, X } from 'lucide-react';
import { FormattedDateInfo, formatHebrewDateWithNumericYear } from '../utils/hebrewDate';
import { TextSize } from './PrayerReader';
import { AppTheme } from '../types/theme';

export interface HeaderBadge {
  id: string;
  label: string;
  type: 'gold' | 'blue' | 'purple' | 'amber' | 'emerald' | 'rose' | 'teal' | 'indigo';
  tooltip?: string;
}

interface TopHeaderProps {
  dateInfo: FormattedDateInfo;
  badges?: HeaderBadge[];
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
  onOpenSideMenu?: () => void;
  showNumericHebrewYear?: boolean;
  onToggleNumericHebrewYear?: () => void;
  textSize?: TextSize;
  onSelectTextSize?: (size: TextSize) => void;
  onOpenZmanim?: () => void;
  onOpenDisplaySettings?: () => void;
  showSmartModeTip?: boolean;
  onDismissSmartModeTip?: () => void;
  onEnableSmartMode?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  dateInfo,
  isDarkMode = false,
  currentTheme = isDarkMode ? 'dark' : 'classic',
  onOpenSideMenu,
  showNumericHebrewYear = false,
  onToggleNumericHebrewYear,
  textSize = 'medium',
  onSelectTextSize,
  onOpenZmanim,
  onOpenDisplaySettings,
  showSmartModeTip = false,
  onDismissSmartModeTip,
  onEnableSmartMode
}) => {
  const [currentTime, setCurrentTime] = useState<string>(() => {
    const now = new Date();
    return now.toLocaleTimeString('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  });

  const [dateDisplayMode, setDateDisplayMode] = useState<'hebrew' | 'gregorian'>('hebrew');
  const [dragProgress, setDragProgress] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef(false);

  const toggleDateDisplayMode = () => {
    setDateDisplayMode((prev) => (prev === 'hebrew' ? 'gregorian' : 'hebrew'));
  };

  const hebrewDateDisplay = showNumericHebrewYear
    ? formatHebrewDateWithNumericYear(dateInfo.hebrewDate, dateInfo.hebrewYear)
    : dateInfo.hebrewDate;

  const prominentColor =
    currentTheme === 'blue-white'
      ? '#13264A'
      : currentTheme === 'antique'
        ? '#2C221E'
        : currentTheme === 'pomegranate'
          ? '#4A1521'
          : currentTheme === 'sepia'
            ? '#2C1E11'
            : currentTheme === 'techelet'
              ? '#142334'
              : currentTheme === 'bordeaux'
                ? '#F6ECE8'
                : currentTheme === 'oled'
                  ? '#F5F5F5'
                  : isDarkMode
                    ? '#F5F1E9'
                    : '#192238';

  const secondaryColor = isDarkMode ? '#D4AF37' : '#9a7432';

  const getSlotProgress = (isPrimaryInCurrentMode: boolean) => {
    if (isPrimaryInCurrentMode) {
      return 1 - dragProgress;
    }
    return dragProgress;
  };

  const hebrewT = getSlotProgress(dateDisplayMode === 'hebrew');
  const gregorianT = getSlotProgress(dateDisplayMode === 'gregorian');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('he-IL', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        })
      );
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const desktopTrackClass =
    currentTheme === 'blue-white'
      ? 'bg-[#EAF1FA] border-[#D5E0EE]'
      : currentTheme === 'antique'
        ? 'bg-[#E2D3B9] border-[#CBB898]'
        : currentTheme === 'pomegranate'
          ? 'bg-[#F3E4E4] border-[#E2C9C9]'
          : currentTheme === 'sepia'
            ? 'bg-[#EAE0CC] border-[#DDD0B8]'
            : currentTheme === 'techelet'
              ? 'bg-[#E4EDF5] border-[#D2DFEC]'
              : currentTheme === 'oled'
                ? 'bg-[#101116] border-[#22242D]'
                : currentTheme === 'bordeaux'
                  ? 'bg-[#28131E] border-[#422232]'
                  : isDarkMode
                    ? 'bg-[#1A1F2E] border-stone-800'
                    : 'bg-[#F1ECE1] border-[#E3DAC6]';

  const desktopActiveSegmentClass =
    currentTheme === 'blue-white'
      ? 'bg-[#163A70] text-white shadow-2xs'
      : currentTheme === 'antique'
        ? 'bg-[#6B241B] text-[#F5EFE6] shadow-2xs'
        : currentTheme === 'pomegranate'
          ? 'bg-[#4A1521] text-white shadow-2xs'
          : currentTheme === 'sepia'
            ? 'bg-[#2C1E11] text-[#FBF6EB] shadow-2xs'
            : currentTheme === 'techelet'
              ? 'bg-[#19334E] text-white shadow-2xs'
              : currentTheme === 'bordeaux'
                ? 'bg-[#E6BE64] text-[#1A0C13] shadow-2xs'
                : currentTheme === 'oled'
                  ? 'bg-[#E5B83A] text-black shadow-2xs'
                  : isDarkMode
                    ? 'bg-[#D4AF37] text-[#11131B] shadow-2xs'
                    : 'bg-[#192238] text-white shadow-2xs';

  const desktopInactiveSegmentClass =
    currentTheme === 'blue-white'
      ? 'text-[#4E6588] hover:text-[#13264A]'
      : currentTheme === 'antique'
        ? 'text-[#5D4C3E] hover:text-[#2C221E]'
        : currentTheme === 'pomegranate'
          ? 'text-[#734A53] hover:text-[#4A1521]'
          : currentTheme === 'sepia'
            ? 'text-[#6A5740] hover:text-[#2C1E11]'
            : currentTheme === 'techelet'
              ? 'text-[#4A647E] hover:text-[#142334]'
              : isDarkMode
                ? 'text-stone-300 hover:text-white'
                : 'text-[#5E574B] hover:text-[#192238]';

  const desktopButtonClass =
    currentTheme === 'blue-white'
      ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#13264A] hover:bg-[#EEF3FA] hover:border-[#9FB7D8]'
      : currentTheme === 'antique'
        ? 'bg-[#F4EDE0] border-[#CBB898] text-[#2C221E] hover:bg-[#E7DAC4]'
        : currentTheme === 'pomegranate'
          ? 'bg-[#FFFFFF] border-[#E2C9C9] text-[#4A1521] hover:bg-[#F7EBEB]'
          : currentTheme === 'sepia'
            ? 'bg-[#FBF6EB] border-[#DDD0B8] text-[#2C1E11] hover:bg-[#EFE4CE]'
            : currentTheme === 'techelet'
              ? 'bg-[#FFFFFF] border-[#D2DFEC] text-[#142334] hover:bg-[#E9F1F9]'
              : currentTheme === 'oled'
                ? 'bg-[#121318] border-[#262933] text-[#F5F5F5] hover:bg-[#1B1D24]'
                : currentTheme === 'bordeaux'
                  ? 'bg-[#26131D] border-[#442333] text-[#F6ECE8] hover:bg-[#321926]'
                  : isDarkMode
                    ? 'bg-[#1A1F2E] border-stone-800 text-[#F5F1E9] hover:bg-[#23293D]'
                    : 'bg-white border-[#E3DAC6] text-[#192238] hover:bg-[#F5EFE6]';

  const desktopDividerClass =
    currentTheme === 'blue-white'
      ? 'bg-[#D5E0EE]'
      : currentTheme === 'antique'
        ? 'bg-[#CBB898]'
        : currentTheme === 'pomegranate'
          ? 'bg-[#E2C9C9]'
          : currentTheme === 'sepia'
            ? 'bg-[#DDD0B8]'
            : currentTheme === 'techelet'
              ? 'bg-[#D2DFEC]'
              : isDarkMode
                ? 'bg-stone-800'
                : 'bg-[#E5DEC9]';

  const textSizes: { id: TextSize; label: string }[] = [
    { id: 'small', label: 'קטן' },
    { id: 'medium', label: 'בינוני' },
    { id: 'large', label: 'גדול' }
  ];

  return (
    <header
      className={`w-full pb-2.5 lg:pb-3 border-b shrink-0 z-30 transition-colors duration-300 relative ${
        currentTheme === 'blue-white'
          ? 'bg-[#F7F9FC]/95 border-[#D5E0EE] shadow-2xs'
          : currentTheme === 'antique'
            ? 'bg-[#EFE6D5]/95 border-[#DFD1B8] shadow-2xs'
            : currentTheme === 'pomegranate'
              ? 'bg-[#FCF6F5]/95 border-[#F2E3E3] shadow-2xs'
              : currentTheme === 'oled'
                ? 'bg-black/95 border-[#1A1B22] shadow-xs'
                : currentTheme === 'bordeaux'
                  ? 'bg-[#1A0C13]/95 border-[#3A1E2C] shadow-xs'
                  : currentTheme === 'sepia'
                    ? 'bg-[#F4EBD9]/95 border-[#DDD0B8]/80 shadow-2xs'
                    : currentTheme === 'techelet'
                      ? 'bg-[#F0F5FA]/95 border-[#D2DFEC]/80 shadow-2xs'
                      : isDarkMode
                        ? 'bg-[#12151E]/90 border-stone-800/60 shadow-xs'
                        : 'bg-[#FAF9F6]/90 border-[#EAE2D0] shadow-2xs'
      }`}
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)',
        WebkitBackdropFilter: 'blur(24px) saturate(190%)',
        backdropFilter: 'blur(24px) saturate(190%)'
      }}
    >
      <div className="w-full max-w-2xl lg:max-w-none mx-auto px-4 sm:px-6 lg:px-7 flex items-center justify-between gap-4 lg:gap-8">
        {/* Right Side: Desktop Brand + Hebrew Day & Date */}
        <div className="flex items-center gap-4 xl:gap-5 min-w-0">
          {/* Desktop Brand Wordmark */}
          <div className="hidden lg:flex items-center gap-3 shrink-0 select-none">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                currentTheme === 'blue-white'
                  ? 'bg-[#163A70] text-white'
                  : currentTheme === 'antique'
                    ? 'bg-[#6B241B] text-[#F5EFE6]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#4A1521] text-[#F5EFE6]'
                      : currentTheme === 'sepia'
                        ? 'bg-[#2C1E11] text-[#FBF6EB]'
                        : currentTheme === 'techelet'
                          ? 'bg-[#19334E] text-white'
                          : isDarkMode
                            ? 'bg-[#1E2337] text-[#D4AF37] border border-stone-800'
                            : 'bg-[#192238] text-[#D4AF37]'
              }`}
            >
              <BookOpen className="w-4.5 h-4.5" />
            </div>
            <span
              className={`text-xl font-extrabold font-siddur tracking-wide whitespace-nowrap ${
                currentTheme === 'blue-white'
                  ? 'text-[#13264A]'
                  : currentTheme === 'antique'
                    ? 'text-[#2C221E]'
                    : currentTheme === 'pomegranate'
                      ? 'text-[#4A1521]'
                      : isDarkMode
                        ? 'text-[#F5F1E9]'
                        : 'text-[#192238]'
              }`}
            >
              סידור עדות המזרח
            </span>
          </div>

          <div className={`hidden lg:block h-7 w-px shrink-0 ${desktopDividerClass}`} aria-hidden="true" />

          {/* Hebrew Day & Date & Gregorian Date (Tap to toggle numeric Hebrew year, swipe up/down to swap dates) */}
          <div
            onTouchStart={(e) => {
              if (e.touches.length > 0) {
                touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }
            }}
            onTouchMove={(e) => {
              if (!touchStartRef.current || e.touches.length === 0) return;
              const dx = e.touches[0].clientX - touchStartRef.current.x;
              const dy = e.touches[0].clientY - touchStartRef.current.y;
              if (Math.abs(dy) >= 5 && Math.abs(dy) > Math.abs(dx) * 0.75) {
                setIsDragging(true);
                setDragProgress(Math.min(0.65, Math.abs(dy) / 52));
              }
            }}
            onTouchEnd={(e) => {
              if (!touchStartRef.current || e.changedTouches.length === 0) {
                setIsDragging(false);
                setDragProgress(0);
                return;
              }
              const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
              const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
              touchStartRef.current = null;
              setIsDragging(false);
              setDragProgress(0);
              if (Math.abs(dy) >= 14 && Math.abs(dy) > Math.abs(dx) * 0.7) {
                didSwipeRef.current = true;
                toggleDateDisplayMode();
                setTimeout(() => {
                  didSwipeRef.current = false;
                }, 350);
              }
            }}
            onTouchCancel={() => {
              touchStartRef.current = null;
              setIsDragging(false);
              setDragProgress(0);
            }}
            onPointerDown={(e) => {
              if (e.pointerType === 'touch') return;
              pointerStartRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              if (e.pointerType === 'touch' || !pointerStartRef.current) return;
              const dx = e.clientX - pointerStartRef.current.x;
              const dy = e.clientY - pointerStartRef.current.y;
              if (Math.abs(dy) >= 5 && Math.abs(dy) > Math.abs(dx) * 0.75) {
                setIsDragging(true);
                setDragProgress(Math.min(0.65, Math.abs(dy) / 52));
              }
            }}
            onPointerUp={(e) => {
              if (e.pointerType === 'touch' || !pointerStartRef.current) return;
              const dx = e.clientX - pointerStartRef.current.x;
              const dy = e.clientY - pointerStartRef.current.y;
              pointerStartRef.current = null;
              setIsDragging(false);
              setDragProgress(0);
              if (Math.abs(dy) >= 14 && Math.abs(dy) > Math.abs(dx) * 0.7) {
                didSwipeRef.current = true;
                toggleDateDisplayMode();
                setTimeout(() => {
                  didSwipeRef.current = false;
                }, 350);
              }
            }}
            onPointerCancel={() => {
              pointerStartRef.current = null;
              setIsDragging(false);
              setDragProgress(0);
            }}
            onClick={() => {
              if (didSwipeRef.current) {
                didSwipeRef.current = false;
                return;
              }
              onToggleNumericHebrewYear?.();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleNumericHebrewYear?.();
              } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                toggleDateDisplayMode();
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="החלף תצוגת שנה עברית למספר או החלק למעלה ולמטה להחלפת תאריך עברי ולועזי"
            title="לחץ למספר שנה · החלק למעלה/למטה להחלפת עברי ולועזי"
            style={{ touchAction: 'none' }}
            className="text-right flex flex-col justify-center cursor-pointer select-none active:opacity-80 transition-opacity"
          >
            {/* Day of the week */}
            <span
              style={{ fontSize: '13.5px' }}
              className={`font-semibold tracking-wide font-assistant leading-tight ${
                isDarkMode ? 'text-[#D4AF37]' : 'text-[#9a7432]'
              }`}
            >
              {dateInfo.dayName}
            </span>

            {/* Persistent dual date lines that physically swap slots while scaling up/down */}
            <div className="relative my-0.5">
              {/* Invisible layout sizer to reserve exact max width and 2-line height */}
              <div className="invisible pointer-events-none select-none flex flex-col" aria-hidden="true">
                <div className="grid">
                  <span className="col-start-1 row-start-1 text-lg sm:text-xl lg:text-[17px] font-black tracking-tight font-assistant leading-tight whitespace-nowrap">
                    {hebrewDateDisplay}
                  </span>
                  <span className="col-start-1 row-start-1 text-lg sm:text-xl lg:text-[17px] font-black tracking-tight font-assistant leading-tight whitespace-nowrap">
                    {dateInfo.gregorianDate}
                  </span>
                </div>
                <span style={{ fontSize: '13.5px' }} className="mt-0.5 font-medium font-assistant leading-tight whitespace-nowrap">
                  {'\u00A0'}
                </span>
              </div>

              {/* Hebrew Date Layer */}
              <motion.span
                initial={false}
                animate={{
                  y: (1 - hebrewT) * 24,
                  scale: 0.70 + hebrewT * 0.30,
                  color: dateDisplayMode === 'hebrew' ? prominentColor : secondaryColor,
                  opacity: 0.88 + hebrewT * 0.12
                }}
                transition={
                  isDragging
                    ? { duration: 0.04, ease: 'linear' }
                    : { type: 'spring', stiffness: 260, damping: 22, mass: 0.85 }
                }
                style={{
                  transformOrigin: 'right top',
                  zIndex: dateDisplayMode === 'hebrew' ? 10 : 1
                }}
                className={`absolute top-0 right-0 text-lg sm:text-xl lg:text-[17px] tracking-tight font-assistant leading-tight whitespace-nowrap ${
                  dateDisplayMode === 'hebrew' ? 'font-black' : 'font-semibold'
                }`}
              >
                {hebrewDateDisplay}
              </motion.span>

              {/* Gregorian Date Layer */}
              <motion.span
                initial={false}
                animate={{
                  y: (1 - gregorianT) * 24,
                  scale: 0.70 + gregorianT * 0.30,
                  color: dateDisplayMode === 'gregorian' ? prominentColor : secondaryColor,
                  opacity: 0.88 + gregorianT * 0.12
                }}
                transition={
                  isDragging
                    ? { duration: 0.04, ease: 'linear' }
                    : { type: 'spring', stiffness: 260, damping: 22, mass: 0.85 }
                }
                style={{
                  transformOrigin: 'right top',
                  zIndex: dateDisplayMode === 'gregorian' ? 10 : 1
                }}
                className={`absolute top-0 right-0 text-lg sm:text-xl lg:text-[17px] tracking-tight font-assistant leading-tight whitespace-nowrap ${
                  dateDisplayMode === 'gregorian' ? 'font-black' : 'font-semibold'
                }`}
              >
                {dateInfo.gregorianDate}
              </motion.span>
            </div>
          </div>
        </div>

        {/* Left Side (Desktop utilities + Clock + Mobile Hamburger Button) */}
        <div className="flex items-center gap-2.5 sm:gap-3 lg:gap-4 pl-0.5 shrink-0">
          {/* Desktop Toolbar Controls (>= 1024px) */}
          <div className="hidden lg:flex items-center gap-2.5">
            {/* Font Size Segmented Control */}
            {onSelectTextSize && (
              <div
                role="group"
                aria-label="גודל גופן"
                className={`flex items-center gap-0.5 p-1 rounded-lg border ${desktopTrackClass}`}
              >
                {textSizes.map((opt) => {
                  const isActive = textSize === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectTextSize(opt.id)}
                      aria-pressed={isActive}
                      className={`px-2.5 py-1.5 text-xs font-bold font-assistant rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive ? desktopActiveSegmentClass : desktopInactiveSegmentClass
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Zmanim Button */}
            {onOpenZmanim && (
              <button
                type="button"
                onClick={onOpenZmanim}
                className={`px-3.5 py-2 rounded-lg border text-xs font-bold font-assistant flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] ${desktopButtonClass}`}
                title="פתח לוח זמני היום בהלכה"
              >
                <Clock
                  className={`w-4 h-4 shrink-0 ${
                    isDarkMode ? 'text-[#D4AF37]' : currentTheme === 'blue-white' ? 'text-[#163A70]' : 'text-[#9a7432]'
                  }`}
                />
                <span>זמני היום</span>
              </button>
            )}

            {/* Display Settings Button + Anchored Smart Mode Callout */}
            {onOpenDisplaySettings && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (showSmartModeTip) {
                      onDismissSmartModeTip?.();
                    }
                    onOpenDisplaySettings();
                  }}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-bold font-assistant flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] ${desktopButtonClass} ${
                    showSmartModeTip
                      ? isDarkMode
                        ? 'ring-2 ring-[#D4AF37] ring-offset-2 ring-offset-[#12151E]'
                        : currentTheme === 'blue-white'
                          ? 'ring-2 ring-[#163A70] ring-offset-2 ring-offset-[#F7F9FC]'
                          : 'ring-2 ring-[#C5A059] ring-offset-2 ring-offset-[#FAF9F6]'
                      : ''
                  }`}
                  title="הגדרות גופן, ערכת נושא ומצב חכם"
                >
                  <Sliders className="w-4 h-4 shrink-0" />
                  <span>הגדרות</span>
                </button>

                <AnimatePresence>
                  {showSmartModeTip && (
                    <motion.aside
                      key="desktop-smart-mode-tip"
                      role="dialog"
                      aria-label="המלצה להפעלת מצב חכם"
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className={`absolute top-full mt-3 left-0 w-[300px] z-50 rounded-2xl border p-4 text-right ${
                        currentTheme === 'blue-white'
                          ? 'bg-[#FFFFFF] border-[#C6D9F0] text-[#13264A] shadow-[0_14px_38px_rgba(19,38,74,0.16)]'
                          : currentTheme === 'antique'
                            ? 'bg-[#F4EDE0] border-[#C5A368] text-[#2C221E] shadow-[0_14px_38px_rgba(44,34,30,0.22)]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#FCF6F5] border-[#DFC0C2] text-[#4A1521] shadow-[0_14px_38px_rgba(74,21,33,0.18)]'
                              : currentTheme === 'oled'
                                ? 'bg-[#0D0E12] border-[#E5B83A]/45 text-[#F5F5F5] shadow-[0_16px_42px_rgba(0,0,0,0.85)]'
                                : currentTheme === 'bordeaux'
                                  ? 'bg-[#24121B] border-[#E6BE64]/45 text-[#F6ECE8] shadow-[0_16px_42px_rgba(0,0,0,0.75)]'
                                  : currentTheme === 'sepia'
                                    ? 'bg-[#FBF6EB] border-[#D6C3A3] text-[#2C1E11] shadow-[0_14px_38px_rgba(44,30,17,0.16)]'
                                    : currentTheme === 'techelet'
                                      ? 'bg-[#FFFFFF] border-[#BDD3EA] text-[#142334] shadow-[0_14px_38px_rgba(20,35,52,0.14)]'
                                      : isDarkMode
                                        ? 'bg-[#1B2030] border-[#D4AF37]/45 text-[#FAF8F5] shadow-[0_16px_42px_rgba(0,0,0,0.65)]'
                                        : 'bg-[#FFFFFF] border-[#D9CCB2] text-[#1E2337] shadow-[0_14px_38px_rgba(30,35,55,0.14)]'
                      }`}
                      dir="rtl"
                    >
                      {/* Upward Pointer Arrow */}
                      <div
                        aria-hidden="true"
                        className={`absolute -top-[7px] left-[28px] w-3.5 h-3.5 rotate-45 border-t border-l ${
                          currentTheme === 'blue-white'
                            ? 'bg-[#FFFFFF] border-[#C6D9F0]'
                            : currentTheme === 'antique'
                              ? 'bg-[#F4EDE0] border-[#C5A368]'
                              : currentTheme === 'pomegranate'
                                ? 'bg-[#FCF6F5] border-[#DFC0C2]'
                                : currentTheme === 'oled'
                                  ? 'bg-[#0D0E12] border-[#E5B83A]/45'
                                  : currentTheme === 'bordeaux'
                                    ? 'bg-[#24121B] border-[#E6BE64]/45'
                                    : currentTheme === 'sepia'
                                      ? 'bg-[#FBF6EB] border-[#D6C3A3]'
                                      : currentTheme === 'techelet'
                                        ? 'bg-[#FFFFFF] border-[#BDD3EA]'
                                        : isDarkMode
                                          ? 'bg-[#1B2030] border-[#D4AF37]/45'
                                          : 'bg-[#FFFFFF] border-[#D9CCB2]'
                        }`}
                      />

                      <div className="relative z-10">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                currentTheme === 'blue-white'
                                  ? 'bg-[#EEF3FA] text-[#163A70]'
                                  : currentTheme === 'antique'
                                    ? 'bg-[#6B241B]/12 text-[#6B241B]'
                                    : currentTheme === 'pomegranate'
                                      ? 'bg-[#4A1521]/12 text-[#4A1521]'
                                      : isDarkMode
                                        ? 'bg-[#D4AF37]/18 text-[#D4AF37]'
                                        : 'bg-[#FAF3E3] text-[#9A7432]'
                              }`}
                            >
                              <Sparkles className="w-4.5 h-4.5" />
                            </div>
                            <h4 className="text-[14.5px] font-extrabold font-assistant leading-snug">
                              מומלץ להפעיל מצב חכם
                            </h4>
                          </div>

                          <button
                            type="button"
                            onClick={() => onDismissSmartModeTip?.()}
                            aria-label="סגור המלצה"
                            className={`w-8 h-8 -mt-1 -ml-1.5 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              isDarkMode
                                ? 'text-stone-400 hover:text-white hover:bg-white/10'
                                : 'text-stone-500 hover:text-stone-900 hover:bg-black/5'
                            }`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="mt-2 text-[12.5px] leading-relaxed font-assistant opacity-85">
                          היכנסו ל<strong className="font-bold">הגדרות</strong> והפעילו את המצב החכם להתאמת הנוסח אוטומטית לפי לוח השנה (יעלה ויבוא, ברכת השנים, תחנון ועוד).
                        </p>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDismissSmartModeTip?.();
                              onOpenDisplaySettings();
                            }}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold font-assistant whitespace-nowrap shrink-0 transition-transform active:scale-[0.98] cursor-pointer ${desktopActiveSegmentClass}`}
                          >
                            פתח הגדרות
                          </button>

                          {onEnableSmartMode && (
                            <button
                              type="button"
                              onClick={() => {
                                onEnableSmartMode();
                                onDismissSmartModeTip?.();
                              }}
                              className={`py-2 px-3 rounded-xl text-xs font-bold font-assistant border whitespace-nowrap shrink-0 transition-colors active:scale-[0.98] cursor-pointer ${desktopButtonClass}`}
                            >
                              הפעל עכשיו
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.aside>
                  )}
                </AnimatePresence>
              </div>
            )}

            <div className={`h-6 w-px mx-1 shrink-0 ${desktopDividerClass}`} aria-hidden="true" />
          </div>

          {/* Clock */}
          <span
            className={`text-lg sm:text-xl font-black tracking-tight font-assistant leading-none tabular-nums ${
              currentTheme === 'blue-white'
                ? 'text-[#13264A]'
                : currentTheme === 'antique'
                  ? 'text-[#2C221E]'
                  : currentTheme === 'pomegranate'
                    ? 'text-[#4A1521]'
                    : currentTheme === 'sepia'
                      ? 'text-[#2C1E11]'
                      : currentTheme === 'techelet'
                        ? 'text-[#142334]'
                        : currentTheme === 'bordeaux'
                          ? 'text-[#F6ECE8]'
                          : currentTheme === 'oled'
                            ? 'text-[#F5F5F5]'
                            : isDarkMode
                              ? 'text-[#F5F1E9]'
                              : 'text-[#192238]'
            }`}
            dir="ltr"
          >
            {currentTime}
          </span>

          {/* Hamburger Menu Button (3 bars) to the left of the time (Mobile/Tablet) */}
          <button
            type="button"
            onClick={onOpenSideMenu}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex lg:hidden flex-col items-center justify-center gap-[4.5px] transition-all duration-200 cursor-pointer active:scale-95 border ${
              currentTheme === 'blue-white'
                ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#163A70] hover:bg-[#EEF3FA] hover:border-[#9FB7D8] shadow-2xs'
                : currentTheme === 'antique'
                  ? 'bg-[#DFD1B8] border-[#C5A368]/70 text-[#6B241B] hover:bg-[#D5C3A5] shadow-2xs'
                  : currentTheme === 'pomegranate'
                    ? 'bg-[#F2E3E3] border-[#E2C9C9] text-[#4A1521] hover:bg-[#EAD4D4] hover:border-[#D4AEAE] shadow-2xs'
                    : currentTheme === 'oled'
                      ? 'bg-black border-[#22242D] text-[#E5B83A] hover:bg-[#121318] shadow-2xs'
                      : currentTheme === 'bordeaux'
                        ? 'bg-[#23121B] border-[#442333] text-[#E6BE64] hover:bg-[#2C1722] shadow-2xs'
                        : currentTheme === 'sepia'
                          ? 'bg-[#EAE0CC] border-[#DDD0B8] text-[#8C5E1B] hover:bg-[#E2D6C0] shadow-2xs'
                          : currentTheme === 'techelet'
                            ? 'bg-[#E4EDF5] border-[#D2DFEC] text-[#245D8C] hover:bg-[#DCE7F0] shadow-2xs'
                            : isDarkMode
                              ? 'bg-[#12151E] border-stone-800 text-[#D4AF37] hover:bg-[#181D2A] hover:border-[#D4AF37]/50 shadow-2xs'
                              : 'bg-[#FAF9F6] border-[#E5DEC9] text-[#9a7432] hover:bg-[#F4EFE6] hover:border-[#9a7432]/60 shadow-2xs'
            }`}
            style={{ borderWidth: '1.8px' }}
            aria-label="תפריט תפילות וברכות"
            title="תפריט תפילות וברכות"
          >
            <span
              className={`w-4 h-[2px] rounded-full transition-colors ${
                currentTheme === 'blue-white'
                  ? 'bg-[#163A70]'
                  : currentTheme === 'antique'
                    ? 'bg-[#6B241B]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#4A1521]'
                      : isDarkMode
                        ? 'bg-[#D4AF37]'
                        : 'bg-[#9a7432]'
              }`}
              style={{
                borderWidth: '1px',
                borderStyle: 'solid',
                paddingBottom: '0px',
                marginBottom: '-1px'
              }}
            />
            <span
              className={`w-4 h-[2px] rounded-full transition-colors ${
                currentTheme === 'blue-white'
                  ? 'bg-[#163A70]'
                  : currentTheme === 'antique'
                    ? 'bg-[#6B241B]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#4A1521]'
                      : isDarkMode
                        ? 'bg-[#D4AF37]'
                        : 'bg-[#9a7432]'
              }`}
              style={{ borderWidth: '0.6px' }}
            />
            <span
              className={`w-4 h-[2px] rounded-full transition-colors ${
                currentTheme === 'blue-white'
                  ? 'bg-[#163A70]'
                  : currentTheme === 'antique'
                    ? 'bg-[#6B241B]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#4A1521]'
                      : isDarkMode
                        ? 'bg-[#D4AF37]'
                        : 'bg-[#9a7432]'
              }`}
              style={{ borderWidth: '0.6px', marginTop: '-1px' }}
            />
          </button>
        </div>
      </div>
    </header>
  );
};
