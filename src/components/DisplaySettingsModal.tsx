import React, { useEffect, useRef } from 'react';
import { Settings, Check, Moon, Sun, SunMoon, Sparkles, Palette, Type, X } from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { SiddurFont } from './PrayerReader';
import { AppTheme, THEME_CONFIGS } from '../types/theme';

interface DisplaySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFont: SiddurFont;
  onSelectFont: (font: SiddurFont) => void;
  currentTheme?: AppTheme;
  onSelectTheme?: (theme: AppTheme) => void;
  isDarkMode: boolean;
  onToggleDarkMode?: () => void;
  isAutoTheme: boolean;
  onToggleAutoTheme: () => void;
  isSmartMode: boolean;
  onToggleSmartMode: () => void;
}

export const DisplaySettingsModal: React.FC<DisplaySettingsModalProps> = ({
  isOpen,
  onClose,
  selectedFont,
  onSelectFont,
  isDarkMode,
  currentTheme = isDarkMode ? 'dark' : 'classic',
  onSelectTheme,
  onToggleDarkMode,
  isAutoTheme = true,
  onToggleAutoTheme,
  isSmartMode,
  onToggleSmartMode,
}) => {
  const dragControls = useDragControls();
  const touchStartYRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current !== null) {
      const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;
      if (deltaY > 50) {
        onClose();
      }
      touchStartYRef.current = null;
    }
  };

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Prevent background scroll whenever settings modal is open without wiping window.scrollY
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

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const fontOptions: {
    id: SiddurFont;
    name: string;
    subtitle: string;
    glyph: string;
    sample: string;
    fontClass: string;
  }[] = [
    {
      id: 'frank-ruhl',
      name: 'סידור מסורתי (פרנק ריהל)',
      subtitle: 'אות סידור קלאסית עם תגים וניקוד חד',
      glyph: 'אַ',
      sample: 'אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ עוֹד יְהַלְלוּךָ סֶּלָה',
      fontClass: 'font-siddur'
    },
    {
      id: 'noto-serif',
      name: 'נוטו סריף (מהודר וצלול)',
      subtitle: 'אות ספר מהודרת ומאוזנת עם ניקוד מדויק ונקי',
      glyph: 'אַ',
      sample: 'אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ עוֹד יְהַלְלוּךָ סֶּלָה',
      fontClass: 'font-noto-serif'
    },
    {
      id: 'assistant',
      name: 'אסיסטנט (מודרני נקי)',
      subtitle: 'אות עכשווית מאוזנת לקריאה רציפה ובהירה',
      glyph: 'אַ',
      sample: 'אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ עוֹד יְהַלְלוּךָ סֶּלָה',
      fontClass: 'font-assistant'
    }
  ];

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
            className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
            onClick={onClose}
          />

          {/* Modal Sheet Window: slides smoothly from bottom to top, draggable downwards to close */}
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
            className={`relative w-full max-w-lg md:max-w-xl rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 shadow-2xl z-10 max-h-[88dvh] flex flex-col overscroll-contain transition-colors duration-200 ${
              currentTheme === 'blue-white'
                ? 'bg-[#F7F9FC] text-[#13264A] border-t sm:border border-[#D5E0EE] shadow-[0_-10px_35px_rgba(19,38,74,0.14)]'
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
            {/* Top Sheet Drag/Window Handle - mobile swipe down to close */}
            <div
              className="w-full pt-1 pb-3.5 -mt-2.5 flex sm:hidden flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none group"
              onPointerDown={(e) => dragControls.start(e)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              role="button"
              tabIndex={0}
              aria-label="החלק למטה לסגירת ההגדרות"
              title="החלק למטה לסגירה"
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
                if ((e.target as HTMLElement).closest('button, [role="button"]')) return;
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
                      : currentTheme === 'oled'
                        ? 'border-[#22242D]'
                        : currentTheme === 'bordeaux'
                          ? 'border-[#442333]'
                          : currentTheme === 'sepia'
                            ? 'border-[#DDD0B8]'
                            : currentTheme === 'techelet'
                              ? 'border-[#D2DFEC]'
                              : isDarkMode
                                ? 'border-stone-800'
                                : 'border-[#EAE3D2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs ${
                    currentTheme === 'blue-white'
                      ? 'bg-[#163A70] text-[#FFFFFF]'
                      : currentTheme === 'antique'
                        ? 'bg-[#6B241B] text-[#F5EFE6]'
                        : currentTheme === 'pomegranate'
                          ? 'bg-[#4A1521] text-[#F5EFE6]'
                          : isDarkMode
                            ? 'bg-stone-800 text-[#D4AF37]'
                            : 'bg-[#1E2337] text-[#D4AF37]'
                  }`}
                >
                  <Settings className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3
                    className={`text-lg font-bold flex items-center gap-1.5 font-assistant ${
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
                    הגדרות תצוגה
                  </h3>
                  <p
                    className={`text-xs ${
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
                    התאמת מראה וגופן לקריאה נוחה
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="סגור הגדרות"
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

            {/* Content */}
            <div ref={scrollContainerRef} className="pt-4 space-y-4 pb-6 overflow-y-auto overscroll-contain no-scrollbar flex-1">
              {/* Smart Mode Toggle Card - Above Night Mode */}
              <div
                onClick={onToggleSmartMode}
                className={`p-4 rounded-2xl border-[1.5px] flex items-center justify-between transition-all duration-200 cursor-pointer active:scale-[0.99] select-none ${
                  isSmartMode
                    ? currentTheme === 'blue-white'
                      ? 'bg-[#EEF3FA] border-[#1B4985] shadow-xs ring-1 ring-[#1B4985]/20'
                      : currentTheme === 'antique'
                        ? 'bg-[#DFD1B8] border-[#6B241B] shadow-xs ring-1 ring-[#6B241B]/25'
                        : currentTheme === 'pomegranate'
                          ? 'bg-[#F2E3E3] border-[#4A1521] shadow-xs ring-1 ring-[#8B0000]/25'
                          : isDarkMode
                            ? 'bg-[#1D2235] border-[#D4AF37] shadow-inner ring-1 ring-[#D4AF37]/30'
                            : 'bg-[#FAF6EE] border-[#C5A059] shadow-xs ring-1 ring-[#C5A059]/30'
                    : currentTheme === 'blue-white'
                      ? 'bg-[#FFFFFF] border-[#D5E0EE] hover:bg-[#F3F7FC] hover:border-[#9FB7D8] shadow-2xs'
                      : currentTheme === 'antique'
                        ? 'bg-[#F4EDE0] border-[#CBB898] hover:bg-[#DFD1B8]/70'
                        : currentTheme === 'pomegranate'
                          ? 'bg-white border-[#E2C9C9] hover:bg-[#F2E3E3]/50'
                          : isDarkMode
                            ? 'bg-[#1E2230] border-stone-800 hover:border-stone-700'
                            : 'bg-white border-[#DDD5C5] shadow-2xs hover:border-[#C5A059]/60 hover:bg-stone-50/50'
                }`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleSmartMode();
                  }
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                      isSmartMode
                        ? currentTheme === 'blue-white'
                          ? 'bg-[#163A70]/12 text-[#163A70]'
                          : currentTheme === 'antique'
                            ? 'bg-[#6B241B]/15 text-[#6B241B]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#4A1521]/15 text-[#4A1521]'
                              : isDarkMode
                                ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                                : 'bg-[#C5A059]/20 text-[#8C6D37]'
                        : currentTheme === 'blue-white'
                          ? 'bg-[#EEF3FA] text-[#5A7194]'
                          : currentTheme === 'antique'
                            ? 'bg-[#DFD1B8] text-[#6E5D4F]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#F2E3E3] text-[#805E65]'
                              : isDarkMode
                                ? 'bg-stone-800 text-stone-400'
                                : 'bg-[#F2ECE1] text-[#7A7468]'
                    }`}
                  >
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <div
                        className={`text-sm font-bold font-assistant ${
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
                        מצב חכם
                      </div>
                    </div>
                    <div
                      className={`text-xs mt-0.5 max-w-[210px] sm:max-w-[300px] md:max-w-none leading-tight ${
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
                      התאמת נוסח אוטומטית לפי לוח השנה (ברכת השנים, יעלה ויבא, תחנון ועוד)
                    </div>
                  </div>
                </div>

                {/* Switch Toggle */}
                <div
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                    isSmartMode
                      ? currentTheme === 'blue-white'
                        ? 'bg-[#163A70]'
                        : currentTheme === 'antique'
                          ? 'bg-[#6B241B]'
                          : currentTheme === 'pomegranate'
                            ? 'bg-[#4A1521]'
                            : 'bg-[#D4AF37]'
                      : isDarkMode
                        ? 'bg-stone-700'
                        : 'bg-stone-300'
                  }`}
                  role="switch"
                  aria-checked={isSmartMode}
                >
                  <span
                    aria-hidden="true"
                    className={`theme-switch-thumb pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      isSmartMode ? '-translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Auto Theme Mode Toggle Card (מצב ערכות נושא אוטומטי) */}
              <div
                onClick={onToggleAutoTheme}
                className={`p-4 rounded-2xl border-[1.5px] flex items-center justify-between transition-all duration-200 cursor-pointer active:scale-[0.99] select-none ${
                  isAutoTheme
                    ? currentTheme === 'blue-white'
                      ? 'bg-[#EEF3FA] border-[#1B4985] shadow-xs ring-1 ring-[#1B4985]/20'
                      : currentTheme === 'antique'
                        ? 'bg-[#DFD1B8] border-[#6B241B] shadow-xs ring-1 ring-[#6B241B]/25'
                        : currentTheme === 'pomegranate'
                          ? 'bg-[#F2E3E3] border-[#4A1521] shadow-xs ring-1 ring-[#8B0000]/25'
                          : isDarkMode
                            ? 'bg-[#1D2235] border-[#D4AF37] shadow-inner ring-1 ring-[#D4AF37]/30'
                            : 'bg-[#FAF6EE] border-[#C5A059] shadow-xs ring-1 ring-[#C5A059]/30'
                    : currentTheme === 'blue-white'
                      ? 'bg-[#FFFFFF] border-[#D5E0EE] hover:bg-[#F3F7FC] hover:border-[#9FB7D8] shadow-2xs'
                      : currentTheme === 'antique'
                        ? 'bg-[#F4EDE0] border-[#CBB898] hover:bg-[#DFD1B8]/70'
                        : currentTheme === 'pomegranate'
                          ? 'bg-white border-[#E2C9C9] hover:bg-[#F2E3E3]/50'
                          : isDarkMode
                            ? 'bg-[#1E2230] border-stone-800 hover:border-stone-700'
                            : 'bg-white border-[#DDD5C5] shadow-2xs hover:border-[#C5A059]/60 hover:bg-stone-50/50'
                }`}
                role="button"
                tabIndex={0}
                aria-pressed={isAutoTheme}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleAutoTheme();
                  }
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                      isAutoTheme
                        ? currentTheme === 'blue-white'
                          ? 'bg-[#163A70]/12 text-[#163A70]'
                          : currentTheme === 'antique'
                            ? 'bg-[#6B241B]/15 text-[#6B241B]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#4A1521]/15 text-[#4A1521]'
                              : isDarkMode
                                ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                                : 'bg-[#C5A059]/20 text-[#8C6D37]'
                        : currentTheme === 'blue-white'
                          ? 'bg-[#EEF3FA] text-[#5A7194]'
                          : currentTheme === 'antique'
                            ? 'bg-[#DFD1B8] text-[#6E5D4F]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#F2E3E3] text-[#805E65]'
                              : isDarkMode
                                ? 'bg-stone-800 text-stone-400'
                                : 'bg-[#F2ECE1] text-[#7A7468]'
                    }`}
                  >
                    <SunMoon className="w-5 h-5" />
                  </div>
                  <div>
                    <div
                      className={`text-sm font-bold font-assistant ${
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
                      מצב ערכות נושא אוטומטי
                    </div>
                    <div
                      className={`text-xs mt-0.5 max-w-[210px] sm:max-w-[300px] md:max-w-none leading-tight ${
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
                      מצב כהה אוטומטי משעה 21:00 ועד עלות השחר
                    </div>
                  </div>
                </div>

                {/* Switch Toggle */}
                <div
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                    isAutoTheme
                      ? currentTheme === 'blue-white'
                        ? 'bg-[#163A70]'
                        : currentTheme === 'antique'
                          ? 'bg-[#6B241B]'
                          : currentTheme === 'pomegranate'
                            ? 'bg-[#4A1521]'
                            : 'bg-[#D4AF37]'
                      : isDarkMode
                        ? 'bg-stone-700'
                        : 'bg-stone-300'
                  }`}
                  role="switch"
                  aria-checked={isAutoTheme}
                >
                  <span
                    aria-hidden="true"
                    className={`theme-switch-thumb pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      isAutoTheme ? '-translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Classic Light Theme Card (בהיר קלאסי) - Above Night Mode */}
              <div
                onClick={() => {
                  if (currentTheme === 'classic') {
                    if (onToggleDarkMode) onToggleDarkMode();
                  } else {
                    onSelectTheme?.('classic');
                  }
                }}
                className={`p-4 rounded-2xl border-[1.5px] flex items-center justify-between transition-all duration-200 cursor-pointer active:scale-[0.99] select-none ${
                  currentTheme === 'classic'
                    ? 'bg-[#FAF6EE] border-[#C5A059] shadow-xs ring-1 ring-[#C5A059]/30'
                    : currentTheme === 'blue-white'
                      ? 'bg-[#FFFFFF] border-[#D5E0EE] hover:bg-[#F3F7FC] hover:border-[#9FB7D8] shadow-2xs'
                      : currentTheme === 'antique'
                        ? 'bg-[#F4EDE0] border-[#CBB898] hover:bg-[#DFD1B8]/70'
                        : currentTheme === 'pomegranate'
                          ? 'bg-white border-[#E2C9C9] hover:bg-[#F2E3E3]/50'
                          : isDarkMode
                            ? 'bg-[#1E2230] border-stone-800 hover:border-stone-700'
                            : 'bg-white border-[#DDD5C5] shadow-2xs hover:border-[#C5A059]/60 hover:bg-stone-50/50'
                }`}
                role="button"
                tabIndex={0}
                aria-pressed={currentTheme === 'classic'}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (currentTheme === 'classic') {
                      if (onToggleDarkMode) onToggleDarkMode();
                    } else {
                      onSelectTheme?.('classic');
                    }
                  }
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                      currentTheme === 'classic'
                        ? 'bg-[#C5A059]/20 text-[#8C6D37]'
                        : currentTheme === 'blue-white'
                          ? 'bg-[#EEF3FA] text-[#163A70]'
                          : currentTheme === 'antique'
                            ? 'bg-[#DFD1B8] text-[#6B241B]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#F2E3E3] text-[#4A1521]'
                              : isDarkMode
                                ? 'bg-stone-800 text-stone-300'
                                : 'bg-[#F2ECE1] text-[#7A7468]'
                    }`}
                  >
                    <Sun className="w-5 h-5" />
                  </div>
                  <div>
                    <div
                      className={`text-sm font-bold font-assistant ${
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
                      בהיר קלאסי
                    </div>
                    <div
                      className={`text-xs mt-0.5 max-w-[210px] sm:max-w-[300px] md:max-w-none leading-tight ${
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
                      תצוגה בהירה מסורתית בגוון פנינה וזהב
                    </div>
                  </div>
                </div>

                {/* Switch Toggle */}
                <div
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                    currentTheme === 'classic'
                      ? 'bg-[#C5A059]'
                      : isDarkMode
                        ? 'bg-stone-700'
                        : 'bg-stone-300'
                  }`}
                  role="switch"
                  aria-checked={currentTheme === 'classic'}
                >
                  <span
                    aria-hidden="true"
                    className={`theme-switch-thumb pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      currentTheme === 'classic' ? '-translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Night Mode Toggle Card */}
              <div
                onClick={onToggleDarkMode}
                className={`p-4 rounded-2xl border-[1.5px] flex items-center justify-between transition-all duration-200 cursor-pointer active:scale-[0.99] select-none ${
                  isDarkMode
                    ? 'bg-[#1D2235] border-[#D4AF37] shadow-inner ring-1 ring-[#D4AF37]/30'
                    : currentTheme === 'blue-white'
                      ? 'bg-[#FFFFFF] border-[#D5E0EE] hover:bg-[#F3F7FC] hover:border-[#9FB7D8] shadow-2xs'
                      : currentTheme === 'antique'
                        ? 'bg-[#F4EDE0] border-[#CBB898] hover:bg-[#DFD1B8]/70'
                        : currentTheme === 'pomegranate'
                          ? 'bg-white border-[#E2C9C9] hover:bg-[#F2E3E3]/50'
                          : 'bg-white border-[#DDD5C5] shadow-2xs hover:border-[#C5A059]/60 hover:bg-stone-50/50'
                }`}
                role="button"
                tabIndex={0}
                aria-pressed={isDarkMode}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (onToggleDarkMode) onToggleDarkMode();
                  }
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                      isDarkMode
                        ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                        : currentTheme === 'blue-white'
                          ? 'bg-[#EEF3FA] text-[#163A70]'
                          : currentTheme === 'antique'
                            ? 'bg-[#DFD1B8] text-[#6B241B]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#F2E3E3] text-[#4A1521]'
                              : 'bg-[#F2ECE1] text-[#7A7468]'
                    }`}
                  >
                    <Moon className="w-5 h-5" />
                  </div>
                  <div>
                    <div
                      className={`text-sm font-bold font-assistant ${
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
                      מצב לילה
                    </div>
                    <div
                      className={`text-xs mt-0.5 max-w-[210px] sm:max-w-[300px] md:max-w-none leading-tight ${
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
                      תצוגה כהה ונוחה לקריאה בחושך
                    </div>
                  </div>
                </div>

                {/* Switch Toggle */}
                <div
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                    isDarkMode ? 'bg-[#D4AF37]' : 'bg-stone-300'
                  }`}
                  role="switch"
                  aria-checked={isDarkMode}
                >
                  <span
                    aria-hidden="true"
                    className={`theme-switch-thumb pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      isDarkMode ? '-translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Additional Themes Switcher (ערכות נושא נוספות) - Full-width cards matching Night Mode */}
              <div>
                <label
                  className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-2.5 ${
                    currentTheme === 'blue-white'
                      ? 'text-[#13264A]'
                      : currentTheme === 'antique'
                        ? 'text-[#2C221E]'
                        : currentTheme === 'pomegranate'
                          ? 'text-[#4A1521]'
                          : isDarkMode
                            ? 'text-stone-300'
                            : 'text-[#4A453A]'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5 opacity-80" />
                  <span>ערכות נושא נוספות</span>
                </label>
                <div className="space-y-3">
                  {(['blue-white', 'antique', 'pomegranate'] as AppTheme[]).map((themeId) => {
                    const themeCfg = THEME_CONFIGS[themeId];
                    const isSelected = currentTheme === themeId;
                    const switchActiveBg =
                      themeId === 'blue-white'
                        ? 'bg-[#163A70]'
                        : themeId === 'antique'
                          ? 'bg-[#6B241B]'
                          : 'bg-[#4A1521]';

                    return (
                      <div
                        key={themeId}
                        onClick={() => {
                          if (isSelected) {
                            onSelectTheme?.('classic');
                          } else {
                            onSelectTheme?.(themeId);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (isSelected) {
                              onSelectTheme?.('classic');
                            } else {
                              onSelectTheme?.(themeId);
                            }
                          }
                        }}
                        className={`p-4 rounded-2xl border-[1.5px] flex items-center justify-between transition-all duration-200 cursor-pointer active:scale-[0.99] select-none ${
                          isSelected
                            ? themeId === 'blue-white'
                              ? 'border-[#1B4985] bg-[#EEF3FA] ring-1 ring-[#1B4985]/20 shadow-xs'
                              : themeId === 'antique'
                                ? 'border-[#6B241B] bg-[#DFD1B8] ring-1 ring-[#6B241B]/30 shadow-xs'
                                : 'border-[#4A1521] bg-[#F2E3E3] ring-1 ring-[#8B0000]/30 shadow-xs'
                            : isDarkMode
                              ? 'border-stone-800 bg-[#1E2230] hover:border-stone-700'
                              : currentTheme === 'blue-white'
                                ? 'border-[#D5E0EE] bg-[#FFFFFF] hover:bg-[#F3F7FC] hover:border-[#9FB7D8] shadow-2xs'
                                : currentTheme === 'antique'
                                  ? 'border-[#CBB898] bg-[#F4EDE0] hover:bg-[#DFD1B8]/70'
                                  : currentTheme === 'pomegranate'
                                    ? 'border-[#E2C9C9] bg-[#FFFFFF] hover:bg-[#F2E3E3]/60'
                                    : 'border-[#DDD5C5] bg-white shadow-2xs hover:border-[#C5A059]/60 hover:bg-stone-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {/* Color Swatch Icon Box matching Night Mode size */}
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border overflow-hidden relative shadow-2xs"
                            style={{
                              backgroundColor: themeCfg.bg,
                              borderColor: themeId === 'blue-white' ? '#163A70' : themeCfg.accent
                            }}
                            aria-hidden="true"
                          >
                            <span
                              className="absolute bottom-0 inset-x-0 h-3"
                              style={{ backgroundColor: themeId === 'blue-white' ? '#163A70' : themeCfg.bottomBarBg }}
                            />
                            <span
                              className="w-2.5 h-2.5 rounded-full relative z-10 -mt-2"
                              style={{ backgroundColor: themeCfg.accent }}
                            />
                          </div>
                          <div>
                            <div
                              className={`text-sm font-bold font-assistant ${
                                isSelected
                                  ? themeId === 'blue-white'
                                    ? 'text-[#13264A]'
                                    : themeId === 'antique'
                                      ? 'text-[#2C221E]'
                                      : 'text-[#4A1521]'
                                  : currentTheme === 'blue-white'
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
                              {themeCfg.name}
                            </div>
                            <div
                              className={`text-xs mt-0.5 max-w-[210px] sm:max-w-[300px] md:max-w-none leading-tight ${
                                isSelected
                                  ? 'opacity-85'
                                  : currentTheme === 'blue-white'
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
                              {themeCfg.subtitle}
                            </div>
                          </div>
                        </div>

                        {/* Switch Toggle identical to Night Mode */}
                        <div
                          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                            isSelected
                              ? switchActiveBg
                              : isDarkMode
                                ? 'bg-stone-700'
                                : 'bg-stone-300'
                          }`}
                          role="switch"
                          aria-checked={isSelected}
                        >
                          <span
                            aria-hidden="true"
                            className={`theme-switch-thumb pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                              isSelected ? '-translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Font Selection */}
              <div>
                <label
                  className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-2.5 ${
                    currentTheme === 'blue-white'
                      ? 'text-[#13264A]'
                      : currentTheme === 'antique'
                        ? 'text-[#2C221E]'
                        : currentTheme === 'pomegranate'
                          ? 'text-[#4A1521]'
                          : isDarkMode
                            ? 'text-stone-300'
                            : 'text-[#4A453A]'
                  }`}
                >
                  <Type className="w-3.5 h-3.5 opacity-80" />
                  <span>בחירת גופן (פונט)</span>
                </label>
                <div className="grid grid-cols-1 gap-3">
                  {fontOptions.map((font) => {
                    const isSelected = selectedFont === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => onSelectFont(font.id)}
                        aria-pressed={isSelected}
                        className={`text-right rounded-2xl border-[1.5px] overflow-hidden transition-all duration-200 group active:scale-[0.99] cursor-pointer ${
                          isSelected
                            ? currentTheme === 'blue-white'
                              ? 'border-[#1B4985] bg-[#EEF3FA] shadow-xs ring-1 ring-[#1B4985]/20'
                              : currentTheme === 'antique'
                                ? 'border-[#6B241B] bg-[#DFD1B8] shadow-xs ring-1 ring-[#6B241B]/30'
                                : currentTheme === 'pomegranate'
                                  ? 'border-[#4A1521] bg-[#F2E3E3] shadow-xs ring-1 ring-[#8B0000]/30'
                                  : isDarkMode
                                    ? 'border-[#D4AF37] bg-[#252A3B] shadow-xs ring-1 ring-[#D4AF37]/80'
                                    : 'border-[#C5A059] bg-amber-50/75 shadow-xs ring-1 ring-[#C5A059]/60'
                            : currentTheme === 'blue-white'
                              ? 'border-[#D5E0EE] bg-[#FFFFFF] hover:bg-[#F3F7FC] hover:border-[#9FB7D8] shadow-2xs'
                              : currentTheme === 'antique'
                                ? 'border-[#CBB898] bg-[#F4EDE0] hover:bg-[#E7DAC2] hover:border-[#B59D77]'
                                : currentTheme === 'pomegranate'
                                  ? 'border-[#E2C9C9] bg-white hover:bg-[#FAF1F1] hover:border-[#CFA8AC]'
                                  : isDarkMode
                                    ? 'border-stone-800 bg-[#1E2230] hover:border-stone-700 hover:bg-[#222737]'
                                    : 'border-[#DDD5C5] bg-white shadow-2xs hover:border-[#C5A059]/70 hover:bg-[#FCF9F2]'
                        }`}
                      >
                        {/* Top Header Row: Specimen Glyph Tile + Title/Subtitle + Selection Indicator */}
                        <div className="px-3.5 pt-3.5 pb-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              aria-hidden="true"
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border text-[19px] leading-none font-bold transition-colors ${font.fontClass} ${
                                isSelected
                                  ? currentTheme === 'blue-white'
                                    ? 'bg-[#163A70] text-white border-[#163A70]'
                                    : currentTheme === 'antique'
                                      ? 'bg-[#6B241B] text-[#F5EFE6] border-[#6B241B]'
                                      : currentTheme === 'pomegranate'
                                        ? 'bg-[#4A1521] text-white border-[#4A1521]'
                                        : isDarkMode
                                          ? 'bg-[#D4AF37] text-[#11131B] border-[#D4AF37]'
                                          : 'bg-[#1E2337] text-[#E6C567] border-[#1E2337]'
                                  : currentTheme === 'blue-white'
                                    ? 'bg-[#EEF3FA] text-[#163A70] border-[#D5E0EE]'
                                    : currentTheme === 'antique'
                                      ? 'bg-[#EFE6D5] text-[#4A2E20] border-[#D4C3A3]'
                                      : currentTheme === 'pomegranate'
                                        ? 'bg-[#FCF6F5] text-[#4A1521] border-[#ECD5D7]'
                                        : isDarkMode
                                          ? 'bg-[#171A24] text-stone-200 border-stone-700/80'
                                          : 'bg-[#FAF6EC] text-[#1E2337] border-[#E8DEC8]'
                              }`}
                            >
                              {font.glyph}
                            </div>

                            <div className="min-w-0">
                              <div
                                className={`font-bold text-sm leading-snug font-assistant truncate ${
                                  isSelected
                                    ? currentTheme === 'blue-white'
                                      ? 'text-[#13264A]'
                                      : currentTheme === 'antique'
                                        ? 'text-[#5C1D15]'
                                        : currentTheme === 'pomegranate'
                                          ? 'text-[#4A1521]'
                                          : isDarkMode
                                            ? 'text-[#E8C868]'
                                            : 'text-[#6E5412]'
                                    : currentTheme === 'blue-white'
                                      ? 'text-[#13264A]'
                                      : currentTheme === 'antique'
                                        ? 'text-[#2C221E]'
                                        : currentTheme === 'pomegranate'
                                          ? 'text-[#4A1521]'
                                          : isDarkMode
                                            ? 'text-stone-100'
                                            : 'text-[#1E2337]'
                                }`}
                              >
                                {font.name}
                              </div>
                              <div
                                className={`text-xs mt-0.5 leading-snug ${
                                  currentTheme === 'blue-white'
                                    ? 'text-[#5A7194]'
                                    : currentTheme === 'antique'
                                      ? 'text-[#6E5D4F]'
                                      : currentTheme === 'pomegranate'
                                        ? 'text-[#7C575F]'
                                        : isDarkMode
                                          ? 'text-stone-400'
                                          : 'text-[#6F685B]'
                                }`}
                              >
                                {font.subtitle}
                              </div>
                            </div>
                          </div>

                          {/* Symmetrical Selection Indicator */}
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                              isSelected
                                ? currentTheme === 'blue-white'
                                  ? 'bg-[#163A70] text-white'
                                  : currentTheme === 'antique'
                                    ? 'bg-[#6B241B] text-[#F5EFE6]'
                                    : currentTheme === 'pomegranate'
                                      ? 'bg-[#4A1521] text-white'
                                      : isDarkMode
                                        ? 'bg-[#D4AF37] text-black'
                                        : 'bg-[#1E2337] text-[#E6C567]'
                                : currentTheme === 'blue-white'
                                  ? 'border-[1.5px] border-[#9FB7D8] bg-white'
                                  : currentTheme === 'antique'
                                    ? 'border-[1.5px] border-[#BFA986] bg-[#FBF7EF]/60'
                                    : currentTheme === 'pomegranate'
                                      ? 'border-[1.5px] border-[#D9B9BC] bg-white/80'
                                      : isDarkMode
                                        ? 'border-[1.5px] border-stone-600 bg-transparent'
                                        : 'border-[1.5px] border-[#CFC5B1] bg-white/70'
                            }`}
                            aria-hidden="true"
                          >
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </div>

                        {/* Prayer Reading Specimen Strip */}
                        <div
                          className={`px-3.5 py-2.5 border-t text-[18px] sm:text-[19px] leading-relaxed tracking-normal transition-colors ${font.fontClass} ${
                            isSelected
                              ? currentTheme === 'blue-white'
                                ? 'border-[#D5E0EE] bg-[#FFFFFF] text-[#13264A]'
                                : currentTheme === 'antique'
                                  ? 'border-[#CBB898] bg-[#F7F0E2]/80 text-[#2C221E]'
                                  : currentTheme === 'pomegranate'
                                    ? 'border-[#DFC6C6] bg-white/80 text-[#4A1521]'
                                    : isDarkMode
                                      ? 'border-[#D4AF37]/30 bg-[#1B1F2D]/90 text-[#F4EFE4]'
                                      : 'border-[#E6D6B0] bg-white/85 text-[#1E2337]'
                              : currentTheme === 'blue-white'
                                ? 'border-[#E5ECF6] bg-[#FAFBFD] text-[#13264A]'
                                : currentTheme === 'antique'
                                  ? 'border-[#DFD1B8] bg-[#FAF4E8]/60 text-[#2C221E]'
                                  : currentTheme === 'pomegranate'
                                    ? 'border-[#F0E1E2] bg-[#FCF7F7] text-[#4A1521]'
                                    : isDarkMode
                                      ? 'border-stone-800/90 bg-[#171A26]/70 text-stone-200'
                                      : 'border-[#EFE9DB] bg-[#FAF7F0]/75 text-[#1E2337]'
                          }`}
                        >
                          {font.sample}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div
              className={`pt-0 mt-2 border-t shrink-0 ${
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
                className={`w-full py-3 text-sm font-semibold rounded-xl transition-all duration-150 shadow-xs cursor-pointer active:scale-[0.99] ${
                  currentTheme === 'blue-white'
                    ? 'bg-[#163A70] hover:bg-[#1B4985] text-[#FFFFFF]'
                    : currentTheme === 'antique'
                      ? 'bg-[#6B241B] hover:bg-[#561C15] text-[#F5EFE6]'
                      : currentTheme === 'pomegranate'
                        ? 'bg-[#4A1521] hover:bg-[#3A1019] text-[#FFFFFF]'
                        : isDarkMode
                          ? 'bg-[#D4AF37] hover:bg-[#C5A059] text-black font-bold'
                          : 'bg-[#1E2337] hover:bg-[#2A314D] text-[#FAF8F5]'
                }`}
              >
                אישור וסגירה
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
