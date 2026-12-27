import React, { useEffect } from 'react';
import { Clock, Sliders, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TextSize } from './PrayerReader';
import { AppTheme } from '../types/theme';

interface BottomActionBarProps {
  textSize: TextSize;
  onCycleTextSize: () => void;
  onOpenZmanim: () => void;
  onOpenDisplaySettings: () => void;
  onToggleDarkMode?: () => void;
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
  showSmartModeTip?: boolean;
  onDismissSmartModeTip?: () => void;
  onEnableSmartMode?: () => void;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  textSize,
  onCycleTextSize,
  onOpenZmanim,
  onOpenDisplaySettings,
  isDarkMode = false,
  currentTheme = isDarkMode ? 'dark' : 'classic',
  showSmartModeTip = false,
  onDismissSmartModeTip,
  onEnableSmartMode
}) => {

  useEffect(() => {
    if (!showSmartModeTip || !onDismissSmartModeTip) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismissSmartModeTip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSmartModeTip, onDismissSmartModeTip]);
  const getButtonSubtitle = () => {
    switch (textSize) {
      case 'small':
        return 'קטן';
      case 'large':
        return 'גדול';
      case 'medium':
      default:
        return 'בינוני';
    }
  };

  return (
    <nav
      className={`lg:hidden relative w-full shrink-0 z-40 border-t transition-colors duration-300 select-none ${
        currentTheme === 'blue-white'
          ? 'bg-[#FFFFFF] border-[#D5E0EE] shadow-[0_-8px_25px_rgba(19,38,74,0.08)]'
          : currentTheme === 'antique'
            ? 'bg-[#6B241B] border-[#521A13] shadow-[0_-8px_25px_rgba(44,34,30,0.28)]'
            : currentTheme === 'pomegranate'
              ? 'bg-[#4A1521] border-[#682534] shadow-[0_-8px_25px_rgba(50,10,19,0.28)]'
              : currentTheme === 'oled'
                ? 'bg-black border-[#1A1B22] shadow-[0_-8px_30px_rgba(0,0,0,0.8)]'
                : currentTheme === 'bordeaux'
                  ? 'bg-[#1A0C13] border-[#381B2A] shadow-[0_-8px_30px_rgba(26,12,19,0.7)]'
                  : currentTheme === 'sepia'
                    ? 'bg-[#F4EBD9] border-[#DDD0B8] shadow-[0_-8px_25px_rgba(44,30,17,0.08)]'
                    : currentTheme === 'techelet'
                      ? 'bg-[#F0F5FA] border-[#D2DFEC] shadow-[0_-8px_25px_rgba(20,35,52,0.06)]'
                      : isDarkMode
                        ? 'bg-[#12151E] border-stone-800 shadow-[0_-8px_30px_rgba(0,0,0,0.5)]'
                        : 'bg-[#FAF8F5] border-[#EAE3D2] shadow-[0_-8px_25px_rgba(0,0,0,0.06)]'
      }`}
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)'
      }}
    >
      <div className="max-w-xl sm:max-w-2xl lg:max-w-3xl mx-auto h-20 px-6 sm:px-10 flex items-center justify-between">
        {/* Right Button (RTL 1st): Text Size cycle */}
        <button
          type="button"
          onClick={onCycleTextSize}
          className="flex flex-col items-center gap-0.5 pt-1 cursor-pointer focus:outline-none group active:scale-95 transition-transform"
          title="שנה גודל אותיות ישירות (קטן / בינוני / גדול)"
        >
          <div
            className={`-mt-[5px] w-11 h-11 rounded-full flex items-center justify-center transition-all ${
              currentTheme === 'blue-white'
                ? 'bg-[#EEF3FA] text-[#163A70] group-hover:bg-[#E3EEF9]'
                : currentTheme === 'antique'
                  ? 'bg-[#561C15] text-[#F5EFE6]'
                  : currentTheme === 'pomegranate'
                    ? 'bg-[#3A1019] text-[#F5EFE6]'
                    : currentTheme === 'oled'
                      ? 'bg-[#121318] text-[#F5F5F5]'
                      : currentTheme === 'bordeaux'
                        ? 'bg-[#24121B] text-[#F6ECE8]'
                        : currentTheme === 'sepia'
                          ? 'bg-[#EAE0CC] text-[#2C1E11]'
                          : currentTheme === 'techelet'
                            ? 'bg-[#E4EDF5] text-[#142334]'
                            : isDarkMode
                              ? 'bg-[#1E2337] text-[#EDE8DE]'
                              : 'bg-[#F5EFE6] text-[#1E2337]'
            }`}
          >
            <div
              className={`w-6.5 h-6.5 rounded-md border-2 flex items-center justify-center ${
                currentTheme === 'blue-white'
                  ? 'border-[#163A70]'
                  : currentTheme === 'antique' || currentTheme === 'pomegranate'
                    ? 'border-[#F5EFE6]'
                    : currentTheme === 'sepia'
                      ? 'border-[#2C1E11]'
                      : currentTheme === 'techelet'
                        ? 'border-[#142334]'
                        : currentTheme === 'bordeaux'
                          ? 'border-[#F6ECE8]'
                          : currentTheme === 'oled'
                            ? 'border-[#F5F5F5]'
                            : isDarkMode
                              ? 'border-stone-300'
                              : 'border-[#1E2337]'
              }`}
            >
              <span className="font-extrabold text-[14px] font-sans leading-none">A</span>
            </div>
          </div>
          <span
            className={`text-[11.5px] font-bold font-assistant leading-tight ${
              currentTheme === 'blue-white'
                ? 'text-[#1B4985]'
                : currentTheme === 'antique' || currentTheme === 'pomegranate'
                  ? 'text-[#F5EFE6]'
                  : currentTheme === 'sepia'
                    ? 'text-[#A67923]'
                    : currentTheme === 'techelet'
                      ? 'text-[#29689E]'
                      : currentTheme === 'bordeaux'
                        ? 'text-[#E6BE64]'
                        : currentTheme === 'oled'
                          ? 'text-[#E5B83A]'
                          : isDarkMode
                            ? 'text-[#C5A059]'
                            : 'text-[#8C6D37]'
            }`}
          >
            {getButtonSubtitle()}
          </span>
        </button>

        {/* Center Button: Halachic Times (זמני היום) - Elevated center button */}
        <button
          type="button"
          onClick={onOpenZmanim}
          className="flex flex-col items-center gap-0.5 -translate-y-3 cursor-pointer focus:outline-none group active:scale-95 transition-transform"
          title="פתח לוח זמני היום בהלכה"
        >
          <div
            className={`w-14 h-14 rounded-full shadow-xl flex items-center justify-center border-4 transition-all relative overflow-hidden ${
              currentTheme === 'blue-white'
                ? 'bg-[#163A70] group-hover:bg-[#1B4985] border-white'
                : currentTheme === 'antique'
                  ? 'bg-[#2C221E] group-hover:bg-[#3A2D28] border-[#823328]'
                  : currentTheme === 'pomegranate'
                    ? 'bg-[#320A13] group-hover:bg-[#400E19] border-[#682534]'
                    : currentTheme === 'oled'
                      ? 'bg-black group-hover:bg-[#121318] border-[#22242D]'
                      : currentTheme === 'bordeaux'
                        ? 'bg-[#28131F] group-hover:bg-[#341829] border-[#3E1E2E]'
                        : currentTheme === 'sepia'
                          ? 'bg-[#2C1E11] group-hover:bg-[#3D2B18] border-[#EAE0CC]'
                          : currentTheme === 'techelet'
                            ? 'bg-[#19334E] group-hover:bg-[#204266] border-white'
                            : isDarkMode
                              ? 'bg-[#1E2337] group-hover:bg-[#2A314D] border-[#181B26]'
                              : 'bg-[#192238] group-hover:bg-[#242F4B] border-white'
            }`}
          >
            <Clock
              className={`w-7 h-7 stroke-[2.2] ${
                currentTheme === 'blue-white'
                  ? 'text-white'
                  : currentTheme === 'pomegranate'
                    ? 'text-[#E6BE64]'
                    : 'text-[#D4AF37]'
              }`}
            />
          </div>
          <span
            className={`text-xs font-extrabold font-assistant mt-[1px] ${
              currentTheme === 'blue-white'
                ? 'text-[#13264A]'
                : currentTheme === 'antique' || currentTheme === 'pomegranate'
                  ? 'text-[#F5EFE6]'
                  : currentTheme === 'sepia'
                    ? 'text-[#2C1E11]'
                    : currentTheme === 'techelet'
                      ? 'text-[#142334]'
                      : currentTheme === 'bordeaux'
                        ? 'text-[#F6ECE8]'
                        : currentTheme === 'oled'
                          ? 'text-[#F5F5F5]'
                          : isDarkMode
                            ? 'text-[#FAF8F5]'
                            : 'text-[#192238]'
            }`}
          >
            זמני היום
          </span>
        </button>

        {/* Left Button (RTL 3rd): Settings & Options + Anchored Smart Mode Callout */}
        <div className="relative flex flex-col items-center">
          <AnimatePresence>
            {showSmartModeTip && (
              <motion.aside
                key="smart-mode-tip"
                role="dialog"
                aria-label="המלצה להפעלת מצב חכם"
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className={`absolute bottom-full mb-3.5 -left-2.5 w-[274px] sm:w-[292px] z-50 rounded-2xl border p-4 text-right ${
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
                {/* Downward Pointer Arrow aimed directly at Settings button */}
                <div
                  aria-hidden="true"
                  className={`absolute -bottom-[7px] left-[25px] w-3.5 h-3.5 rotate-45 border-b border-r ${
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
                                : currentTheme === 'sepia'
                                  ? 'bg-[#EADDC5] text-[#8C5E1B]'
                                  : currentTheme === 'techelet'
                                    ? 'bg-[#E4EDF5] text-[#29689E]'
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

                  <p
                    className={`mt-2 text-[12.5px] leading-relaxed font-assistant ${
                      currentTheme === 'blue-white'
                        ? 'text-[#445C80]'
                        : currentTheme === 'antique'
                          ? 'text-[#5A4A3E]'
                          : currentTheme === 'pomegranate'
                            ? 'text-[#6D474F]'
                            : currentTheme === 'sepia'
                              ? 'text-[#61503B]'
                              : currentTheme === 'techelet'
                                ? 'text-[#48637D]'
                                : isDarkMode
                                  ? 'text-stone-300'
                                  : 'text-[#5E574B]'
                    }`}
                  >
                    היכנסו ל<strong className="font-bold">הגדרות</strong> והפעילו את המצב החכם להתאמת הנוסח אוטומטית לפי לוח השנה (יעלה ויבוא, ברכת השנים, תחנון ועוד).
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDismissSmartModeTip?.();
                        onOpenDisplaySettings();
                      }}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold font-assistant whitespace-nowrap shrink-0 transition-transform active:scale-[0.98] cursor-pointer ${
                        currentTheme === 'blue-white'
                          ? 'bg-[#163A70] text-white hover:bg-[#1B4985]'
                          : currentTheme === 'antique'
                            ? 'bg-[#6B241B] text-[#F5EFE6] hover:bg-[#571D15]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#4A1521] text-white hover:bg-[#3A1019]'
                              : currentTheme === 'techelet'
                                ? 'bg-[#29689E] text-white hover:bg-[#215785]'
                                : currentTheme === 'sepia'
                                  ? 'bg-[#2C1E11] text-[#FBF6EB] hover:bg-[#3D2B18]'
                                  : isDarkMode
                                    ? 'bg-[#D4AF37] text-[#11131B] hover:bg-[#E0BE4C]'
                                    : 'bg-[#192238] text-white hover:bg-[#242F4B]'
                      }`}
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
                        className={`py-2 px-3 rounded-xl text-xs font-bold font-assistant border whitespace-nowrap shrink-0 transition-colors active:scale-[0.98] cursor-pointer ${
                          currentTheme === 'blue-white'
                            ? 'border-[#C6D9F0] text-[#163A70] hover:bg-[#EEF3FA]'
                            : currentTheme === 'antique'
                              ? 'border-[#C5A368] text-[#6B241B] hover:bg-[#DFD1B8]/60'
                              : currentTheme === 'pomegranate'
                                ? 'border-[#E2C9C9] text-[#4A1521] hover:bg-[#F2E3E3]/70'
                                : isDarkMode
                                  ? 'border-stone-700 text-[#E6C567] hover:bg-white/5'
                                  : 'border-[#DDD5C5] text-[#1E2337] hover:bg-[#F5EFE6]'
                        }`}
                      >
                        הפעל עכשיו
                      </button>
                    )}
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => {
              if (showSmartModeTip) {
                onDismissSmartModeTip?.();
              }
              onOpenDisplaySettings();
            }}
            className="flex flex-col items-center gap-0.5 pt-1 cursor-pointer focus:outline-none group active:scale-95 transition-transform"
            title="הגדרות גופן ועיצוב"
          >
            <div
              className={`-mt-[5px] w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                showSmartModeTip
                  ? isDarkMode
                    ? 'ring-2 ring-[#D4AF37] ring-offset-2 ring-offset-[#12151E]'
                    : currentTheme === 'blue-white'
                      ? 'ring-2 ring-[#163A70] ring-offset-2 ring-offset-[#FFFFFF]'
                      : currentTheme === 'antique' || currentTheme === 'pomegranate'
                        ? 'ring-2 ring-[#F5EFE6]/85 ring-offset-2 ring-offset-transparent'
                        : 'ring-2 ring-[#C5A059] ring-offset-2 ring-offset-[#FAF8F5]'
                  : ''
              } ${
                currentTheme === 'blue-white'
                  ? 'bg-[#EEF3FA] text-[#163A70] group-hover:bg-[#E3EEF9]'
                  : currentTheme === 'antique'
                    ? 'bg-[#561C15] text-[#F5EFE6]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#3A1019] text-[#F5EFE6]'
                      : currentTheme === 'oled'
                        ? 'bg-[#121318] text-[#F5F5F5]'
                        : currentTheme === 'bordeaux'
                          ? 'bg-[#24121B] text-[#F6ECE8]'
                          : currentTheme === 'sepia'
                            ? 'bg-[#EAE0CC] text-[#2C1E11]'
                            : currentTheme === 'techelet'
                              ? 'bg-[#E4EDF5] text-[#142334]'
                              : isDarkMode
                                ? 'bg-[#1E2337] text-[#EDE8DE]'
                                : 'bg-[#F5EFE6] text-[#1E2337]'
              }`}
            >
              <Sliders
                className={`w-5.5 h-5.5 stroke-[2.2] ${
                  currentTheme === 'blue-white'
                    ? 'text-[#163A70]'
                    : currentTheme === 'antique' || currentTheme === 'pomegranate'
                      ? 'text-[#F5EFE6]'
                      : currentTheme === 'sepia'
                        ? 'text-[#2C1E11]'
                        : currentTheme === 'techelet'
                          ? 'text-[#142334]'
                          : currentTheme === 'bordeaux'
                            ? 'text-[#F6ECE8]'
                            : currentTheme === 'oled'
                              ? 'text-[#F5F5F5]'
                              : isDarkMode
                                ? 'text-stone-300'
                                : 'text-[#1E2337]'
                }`}
              />
            </div>
            <span
              className={`text-[11.5px] font-bold font-assistant leading-tight ${
                currentTheme === 'blue-white'
                  ? 'text-[#1B4985]'
                  : currentTheme === 'antique' || currentTheme === 'pomegranate'
                    ? 'text-[#F5EFE6]'
                    : currentTheme === 'sepia'
                      ? 'text-[#A67923]'
                      : currentTheme === 'techelet'
                        ? 'text-[#29689E]'
                        : currentTheme === 'bordeaux'
                          ? 'text-[#E6BE64]'
                          : currentTheme === 'oled'
                            ? 'text-[#E5B83A]'
                            : isDarkMode
                              ? 'text-[#C5A059]'
                              : 'text-[#8C6D37]'
              }`}
            >
              הגדרות
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};
