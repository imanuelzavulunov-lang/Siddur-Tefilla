import React, { useState, useEffect } from 'react';
import {
  Sun,
  Utensils,
  Moon,
  Clock,
  Sparkles,
  Compass,
  MoonStar,
  BookHeart,
  ScrollText,
  Share2,
  CheckCircle2,
  Smartphone,
  Flame
} from 'lucide-react';
import { PrayerType } from '../data/prayers';
import { AppTheme } from '../types/theme';

interface DesktopSidebarProps {
  currentPrayer: PrayerType;
  onSelectPrayer: (prayer: PrayerType) => void;
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
  chanukahDay?: number | null;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  currentPrayer,
  onSelectPrayer,
  isDarkMode = false,
  currentTheme = isDarkMode ? 'dark' : 'classic',
  chanukahDay = null
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [shareSuccessMsg, setShareSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  const handleShareApp = async () => {
    const shareTitle = 'סידור עדות המזרח - תפילות וברכות';
    const shareText =
      'סידור תפילה מודרני מותאם לכל מכשיר לנוסח עדות המזרח, כולל ברכות השחר, ברכת המזון, קריאת שמע, מנחה וערבית:';
    const shareUrl = window.location.href;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl
        });
        setShareSuccessMsg('האפליקציה שותפה בהצלחה!');
        setTimeout(() => setShareSuccessMsg(null), 3500);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setShareSuccessMsg('הקישור הועתק לשיתוף!');
      setTimeout(() => setShareSuccessMsg(null), 3500);
    } catch {
      setShareSuccessMsg('קישור הסידור זמין בשורת הכתובת');
      setTimeout(() => setShareSuccessMsg(null), 3500);
    }
  };

  const prayerItems: {
    id: PrayerType;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'shachar',
      title: 'ברכות השחר',
      subtitle: 'ברכות השחר, התורה וברכת כהנים',
      icon: <Sun className="w-4.5 h-4.5 text-amber-500" />
    },
    {
      id: 'mazon',
      title: 'ברכת המזון',
      subtitle: 'ברכת המזון, מעין שלוש ובורא נפשות',
      icon: <Utensils className="w-4.5 h-4.5 text-emerald-500" />
    },
    {
      id: 'mincha',
      title: 'תפילת מנחה',
      subtitle: 'קורבנות, אשרי יושבי ותפילת עמידה',
      icon: <Clock className="w-4.5 h-4.5 text-[#C5A059]" />
    },
    {
      id: 'arvit',
      title: 'תפילת ערבית',
      subtitle: 'קריאת שמע וברכותיה ותפילת עמידה',
      icon: <Sparkles className="w-4.5 h-4.5 text-[#C5A059]" />
    },
    ...(chanukahDay
      ? [
          {
            id: 'chanukah_candles' as PrayerType,
            title: 'סדר הדלקת נרות חנוכה',
            subtitle: 'ברכות, הנרות הללו, ויהי נעם ומעוז צור',
            icon: <Flame className="w-4.5 h-4.5 text-amber-500" />
          }
        ]
      : []),
    {
      id: 'kriat_shema',
      title: 'קריאת שמע שעל המיטה',
      subtitle: 'סדר קריאת שמע, המפיל ופסוקי שמירה',
      icon: <Moon className="w-4.5 h-4.5 text-indigo-400" />
    },
    {
      id: 'tefilat_haderech',
      title: 'תפילת הדרך',
      subtitle: 'שמירה והצלה בדרכים',
      icon: <Compass className="w-4.5 h-4.5 text-sky-500" />
    },
    {
      id: 'birkat_halevana',
      title: 'ברכת הלבנה',
      subtitle: 'נוסח עדות המזרח ושיר למעלות',
      icon: <MoonStar className="w-4.5 h-4.5 text-amber-500" />
    },
    {
      id: 'tikkun_haklali',
      title: 'תיקון הכללי',
      subtitle: 'עשרה מזמורי תהלים ותפילת יהי רצון',
      icon: <BookHeart className="w-4.5 h-4.5 text-teal-500" />
    },
    {
      id: 'iggeret_haramban',
      title: 'אגרת הרמב״ן',
      subtitle: 'איגרת המוסר, הענווה ויראת השמים',
      icon: <ScrollText className="w-4.5 h-4.5 text-purple-500" />
    }
  ];

  const surfaceClass =
    currentTheme === 'blue-white'
      ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#13264A]'
      : currentTheme === 'antique'
        ? 'bg-[#E9DEC9] border-[#CBB898] text-[#2C221E]'
        : currentTheme === 'pomegranate'
          ? 'bg-[#FFFFFF] border-[#E8D5D5] text-[#4A1521]'
          : currentTheme === 'oled'
            ? 'bg-[#08090C] border-[#1A1C24] text-[#F5F5F5]'
            : currentTheme === 'bordeaux'
              ? 'bg-[#211019] border-[#3B1E2D] text-[#F6ECE8]'
              : currentTheme === 'sepia'
                ? 'bg-[#EFE3CE] border-[#DDD0B8] text-[#2C1E11]'
                : currentTheme === 'techelet'
                  ? 'bg-[#FFFFFF] border-[#D2DFEC] text-[#142334]'
                  : isDarkMode
                    ? 'bg-[#151924] border-stone-800/80 text-[#F0EBE1]'
                    : 'bg-[#F5F1E8] border-[#E6DEC9] text-[#1E2337]';

  const mutedTextClass =
    currentTheme === 'blue-white'
      ? 'text-[#5A7194]'
      : currentTheme === 'antique'
        ? 'text-[#6E5D4F]'
        : currentTheme === 'pomegranate'
          ? 'text-[#805E65]'
          : currentTheme === 'sepia'
            ? 'text-[#7A664D]'
            : currentTheme === 'techelet'
              ? 'text-[#58738D]'
              : isDarkMode
                ? 'text-stone-400'
                : 'text-[#7A7468]';

  const dividerClass =
    currentTheme === 'blue-white'
      ? 'border-[#DCE5F2]'
      : currentTheme === 'antique'
        ? 'border-[#D7C6A8]'
        : currentTheme === 'pomegranate'
          ? 'border-[#F2E3E3]'
          : currentTheme === 'sepia'
            ? 'border-[#DFD1B8]'
            : currentTheme === 'techelet'
              ? 'border-[#DCE7F2]'
              : isDarkMode
                ? 'border-stone-800/80'
                : 'border-[#E6DEC9]';

  return (
    <aside
      aria-label="תפריט תפילות וברכות"
      className={`hidden lg:flex lg:flex-col w-72 xl:w-[300px] shrink-0 h-full border-l transition-colors ${surfaceClass}`}
    >
      {/* Subtle Menu Section Header */}
      <div className={`px-5 py-3.5 border-b flex items-center justify-between shrink-0 ${dividerClass}`}>
        <div className="min-w-0">
          <h2 className="text-xs font-extrabold font-assistant tracking-wide opacity-90">
            תפילות וברכות
          </h2>
          <p className={`text-[11px] leading-tight mt-0.5 ${mutedTextClass}`}>
            נוסח עדות המזרח
          </p>
        </div>
      </div>

      {/* Scrollable Docked Prayer List */}
      <nav className="flex-1 overflow-y-auto no-scrollbar py-2.5 px-3 space-y-0.5" aria-label="בחירת תפילה">
        {prayerItems.map((item) => {
          const isActive = currentPrayer === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPrayer(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full text-right px-3 py-2.5 rounded-lg transition-colors duration-150 flex items-center gap-3 cursor-pointer ${
                isActive
                  ? currentTheme === 'blue-white'
                    ? 'bg-[#E8F0FA] text-[#13264A]'
                    : currentTheme === 'antique'
                      ? 'bg-[#DFCFB3] text-[#2C221E]'
                      : currentTheme === 'pomegranate'
                        ? 'bg-[#4A1521] text-white'
                        : currentTheme === 'sepia'
                          ? 'bg-[#E3D3B8] text-[#2C1E11]'
                          : currentTheme === 'techelet'
                            ? 'bg-[#E4EEF8] text-[#142334]'
                            : currentTheme === 'bordeaux'
                              ? 'bg-[#331826] text-[#FAF1ED]'
                              : currentTheme === 'oled'
                                ? 'bg-[#171921] text-white'
                                : isDarkMode
                                  ? 'bg-[#202638] text-white'
                                  : 'bg-[#EAE1D0] text-[#192238]'
                  : currentTheme === 'blue-white'
                    ? 'hover:bg-[#F3F7FC]'
                    : currentTheme === 'antique'
                      ? 'hover:bg-[#E1D3BA]'
                      : currentTheme === 'pomegranate'
                        ? 'hover:bg-[#F8EDED]'
                        : currentTheme === 'sepia'
                          ? 'hover:bg-[#E8DAC2]'
                          : currentTheme === 'techelet'
                            ? 'hover:bg-[#F1F6FB]'
                            : isDarkMode
                              ? 'hover:bg-white/[0.04]'
                              : 'hover:bg-[#EDE6D7]'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  isActive
                    ? currentTheme === 'blue-white'
                      ? 'bg-white text-[#163A70]'
                      : currentTheme === 'antique'
                        ? 'bg-[#C5A368]/35'
                        : currentTheme === 'pomegranate'
                          ? 'bg-white/15'
                          : isDarkMode
                            ? 'bg-[#D4AF37]/20'
                            : 'bg-white/80'
                    : currentTheme === 'blue-white'
                      ? 'bg-[#F0F5FB]'
                      : currentTheme === 'antique'
                        ? 'bg-[#E1D4BC]'
                        : currentTheme === 'pomegranate'
                          ? 'bg-[#F4E6E6]'
                          : isDarkMode
                            ? 'bg-white/[0.05]'
                            : 'bg-[#FAF8F5]'
                }`}
              >
                {item.icon}
              </div>

              <div className="min-w-0 flex-1">
                <div
                  className={`text-[13.5px] font-assistant truncate ${
                    isActive ? 'font-extrabold' : 'font-bold'
                  } ${isActive && currentTheme === 'pomegranate' ? 'text-white' : ''}`}
                >
                  {item.title}
                </div>
                <div
                  className={`text-[11px] truncate leading-snug ${
                    isActive && currentTheme === 'pomegranate' ? 'text-white/80' : mutedTextClass
                  }`}
                >
                  {item.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Docked Sidebar Footer Actions */}
      <div className={`p-3.5 border-t space-y-2 shrink-0 ${dividerClass}`}>
        <div className="flex items-center gap-2">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstallClick}
              className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold font-assistant flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98] ${
                currentTheme === 'blue-white'
                  ? 'bg-[#163A70] hover:bg-[#1B4985] text-white'
                  : currentTheme === 'antique'
                    ? 'bg-[#6B241B] hover:bg-[#561C15] text-[#F5EFE6]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#4A1521] hover:bg-[#3A1019] text-white'
                      : isDarkMode
                        ? 'bg-[#D4AF37] hover:bg-[#C5A059] text-black'
                        : 'bg-[#1E2337] hover:bg-[#2A314D] text-[#FAF8F5]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>התקנה</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShareApp}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-assistant flex items-center justify-center gap-1.5 transition-colors border cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98] ${
              currentTheme === 'blue-white'
                ? 'border-[#D5E0EE] bg-[#F7F9FC] hover:bg-[#EEF3FA] text-[#13264A]'
                : currentTheme === 'antique'
                  ? 'border-[#C5A368] bg-[#F3EBD9] hover:bg-[#E4D6BE] text-[#2C221E]'
                  : currentTheme === 'pomegranate'
                    ? 'border-[#E2C9C9] bg-[#FCF6F5] hover:bg-[#F5E6E6] text-[#4A1521]'
                    : isDarkMode
                      ? 'border-stone-700/80 bg-[#1E2333] hover:bg-[#262D42] text-[#E6C567]'
                      : 'border-[#DDD5C5] bg-[#FAF8F5] hover:bg-[#EFE8DA] text-[#1E2337]'
            }`}
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>שיתוף הסידור</span>
          </button>
        </div>

        {shareSuccessMsg && (
          <div
            className={`flex items-center justify-center gap-1.5 text-[11px] font-bold py-1 px-2 rounded-lg ${
              isDarkMode ? 'text-emerald-400 bg-emerald-500/15' : 'text-emerald-700 bg-emerald-500/15'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{shareSuccessMsg}</span>
          </div>
        )}
      </div>
    </aside>
  );
};

