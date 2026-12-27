import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Sun,
  Utensils,
  Moon,
  Clock,
  Sparkles,
  Smartphone,
  Share2,
  CheckCircle2,
  ZoomIn,
  BookOpen,
  Compass,
  MoonStar,
  BookHeart,
  ScrollText,
  Flame
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PrayerType } from '../data/prayers';
import { AppTheme } from '../types/theme';

interface SideMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentPrayer: PrayerType;
  onSelectPrayer: (prayer: PrayerType) => void;
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
  backHandlerRef?: React.MutableRefObject<(() => boolean) | null>;
  chanukahDay?: number | null;
}

export const SideMenuDrawer: React.FC<SideMenuDrawerProps> = ({
  isOpen,
  onClose,
  currentPrayer,
  onSelectPrayer,
  isDarkMode = false,
  currentTheme = isDarkMode ? 'dark' : 'classic',
  backHandlerRef,
  chanukahDay = null
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallHelp, setShowInstallHelp] = useState<boolean>(false);
  const [shareSuccessMsg, setShareSuccessMsg] = useState<string | null>(null);
  const [showIconPreview, setShowIconPreview] = useState<boolean>(false);

  // Listen to beforeinstallprompt event
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Sub-view back handler (closes icon preview or install guide before drawer)
  useEffect(() => {
    if (!backHandlerRef) return;
    if (!isOpen) {
      backHandlerRef.current = null;
      return;
    }
    backHandlerRef.current = () => {
      if (showIconPreview) {
        setShowIconPreview(false);
        return true;
      }
      if (showInstallHelp) {
        setShowInstallHelp(false);
        return true;
      }
      return false;
    };
    return () => {
      backHandlerRef.current = null;
    };
  }, [backHandlerRef, isOpen, showIconPreview, showInstallHelp]);

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showIconPreview) {
          setShowIconPreview(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, showIconPreview]);

  // Prevent background scroll while open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      setShowInstallHelp((prev) => !prev);
    }
  };

  const handleShareApp = async () => {
    const shareTitle = 'סידור עדות המזרח - תפילות וברכות';
    const shareText = 'סידור תפילה מודרני מותאם לנייד לנוסח עדות המזרח, כולל ברכות השחר, ברכת המזון, קריאת שמע, מנחה וערבית:';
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
        if (err?.name === 'AbortError') {
          return;
        }
      }
    }

    // Fallback: Copy link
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
      setShareSuccessMsg('קישור לאפליקציה הועתק לשיתוף!');
      setTimeout(() => setShareSuccessMsg(null), 4000);
    } catch {
      setShareSuccessMsg('קישור האפליקציה זמין בשורת הכתובת');
      setTimeout(() => setShareSuccessMsg(null), 4000);
    }
  };

  const prayerItems: {
    id: PrayerType;
    title: string;
    subtitle: string;
    badge?: string;
    icon: React.ReactNode;
    highlight?: boolean;
  }[] = [
    {
      id: 'shachar',
      title: 'ברכות השחר',
      subtitle: 'ברכות השחר, ברכות התורה וברכת כהנים',
      icon: <Sun className="w-5 h-5 text-amber-500" />
    },
    {
      id: 'mazon',
      title: 'ברכת המזון',
      subtitle: 'סדר ברכת המזון, מעין שלוש ובורא נפשות',
      icon: <Utensils className="w-5 h-5 text-emerald-500" />
    },
    {
      id: 'mincha',
      title: 'תפילת מנחה',
      subtitle: 'קורבנות, אשרי יושבי ותפילת שמונה עשרה',
      icon: <Clock className="w-5 h-5 text-[#C5A059]" />
    },
    {
      id: 'arvit',
      title: 'תפילת ערבית',
      subtitle: 'קריאת שמע וברכותיה ותפילת שמונה עשרה',
      icon: <Sparkles className="w-5 h-5 text-[#C5A059]" />
    },
    ...(chanukahDay
      ? [
          {
            id: 'chanukah_candles' as PrayerType,
            title: 'סדר הדלקת נרות חנוכה',
            subtitle: 'לשם יחוד, ברכות, הנרות הללו ומעוז צור',
            badge: 'חנוכה',
            icon: <Flame className="w-5 h-5 text-amber-500" />
          }
        ]
      : []),
    {
      id: 'kriat_shema',
      title: 'קריאת שמע שעל המיטה',
      subtitle: 'סדר קריאת שמע, ברכת המפיל ופסוקי שמירה',
      icon: <Moon className="w-5 h-5 text-indigo-400" />
    },
    {
      id: 'tefilat_haderech',
      title: 'תפילת הדרך',
      subtitle: 'שמירה והצלה בדרכים',
      icon: <Compass className="w-5 h-5 text-sky-500" />
    },
    {
      id: 'birkat_halevana',
      title: 'ברכת הלבנה',
      subtitle: 'נוסח עדות המזרח, פסוקים ושיר למעלות',
      icon: <MoonStar className="w-5 h-5 text-amber-500" />
    },
    {
      id: 'tikkun_haklali',
      title: 'תיקון הכללי',
      subtitle: 'עשרה מזמורי תהלים ותפילת יהי רצון',
      icon: <BookHeart className="w-5 h-5 text-teal-500" />
    },
    {
      id: 'iggeret_haramban',
      title: 'אגרת הרמב״ן',
      subtitle: 'איגרת המוסר, הענווה ויראת השמים',
      icon: <ScrollText className="w-5 h-5 text-purple-500" />
    }
  ];

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden" dir="rtl">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs cursor-pointer"
              onClick={onClose}
            />

            {/* Side Drawer Panel - slides in from the left edge (near the hamburger button) */}
            <div className="fixed inset-y-0 left-0 max-w-full flex">
              <motion.div
                drag="x"
                dragDirectionLock
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={{ left: 0.65, right: 0.03 }}
                onDragEnd={(_e, info) => {
                  if (info.offset.x < -55 || info.velocity.x < -220) {
                    onClose();
                  }
                }}
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{
                  type: 'spring',
                  damping: 32,
                  stiffness: 350,
                  mass: 0.9
                }}
                className={`relative w-screen max-w-[340px] sm:max-w-[380px] shadow-2xl flex flex-col h-full border-r ${
                  currentTheme === 'blue-white'
                    ? 'bg-[#F7F9FC] text-[#13264A] border-[#D5E0EE]'
                    : currentTheme === 'antique'
                      ? 'antique-paper-surface text-[#2C221E] border-[#CBB898]'
                      : currentTheme === 'pomegranate'
                        ? 'bg-[#FCF6F5] text-[#4A1521] border-[#E2C9C9]'
                        : isDarkMode
                          ? 'bg-[#151824] text-[#F0EBE1] border-stone-800'
                          : 'bg-[#FAF8F5] text-[#1E2337] border-[#EAE3D2]'
                }`}
              >
                {/* Drawer Header */}
                <div
                  className={`p-4 sm:p-5 border-b flex items-center justify-between shrink-0 select-none ${
                    currentTheme === 'blue-white'
                      ? 'border-[#DCE5F2] bg-[#FFFFFF]'
                      : currentTheme === 'antique'
                        ? 'border-[#DFD1B8] bg-[#EFE6D5]'
                        : currentTheme === 'pomegranate'
                          ? 'border-[#F2E3E3] bg-[#FCF6F5]'
                          : isDarkMode
                            ? 'border-stone-800 bg-[#12151E]'
                            : 'border-[#EAE3D2] bg-[#F4EFE6]'
                  }`}
                  style={{
                    paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)'
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-xs border ${
                        currentTheme === 'blue-white'
                          ? 'bg-[#163A70] border-[#163A70] text-[#FFFFFF]'
                          : currentTheme === 'antique'
                            ? 'bg-[#6B241B] border-[#521A13] text-[#F5EFE6]'
                            : currentTheme === 'pomegranate'
                              ? 'bg-[#4A1521] border-[#320A13] text-[#F5EFE6]'
                              : isDarkMode
                                ? 'bg-stone-800/90 border-stone-700 text-[#D4AF37]'
                                : 'bg-[#192238] border-stone-900 text-[#D4AF37]'
                      }`}
                    >
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h2
                        className={`text-base sm:text-lg font-bold font-assistant leading-tight ${
                          currentTheme === 'blue-white'
                            ? 'text-[#13264A]'
                            : currentTheme === 'antique'
                              ? 'text-[#2C221E]'
                              : currentTheme === 'pomegranate'
                                ? 'text-[#4A1521]'
                                : isDarkMode
                                  ? 'text-white'
                                  : 'text-[#192238]'
                        }`}
                      >
                        סידור עדות המזרח
                      </h2>
                      <p
                        className={`text-xs mt-0.5 ${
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
                        מעבר מהיר בין תפילות וברכות
                      </p>
                    </div>
                  </div>

                  {/* Close button */}
                  <button
                    type="button"
                    onClick={onClose}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer border ${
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
                    aria-label="סגור תפריט"
                    title="סגור תפריט"
                  >
                    <X className="w-4.5 h-4.5" />
                  </button>
                </div>

                {/* Drawer Scrollable Content */}
                <div
                  className="flex-1 overflow-y-auto no-scrollbar p-4 sm:p-5 space-y-5 touch-pan-y"
                  style={{
                    paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.25rem)'
                  }}
                >
                  {/* Prayer Buttons Grid */}
                  <div className="space-y-2">
                    {prayerItems.map((item) => {
                      const isActive = currentPrayer === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onSelectPrayer(item.id);
                            onClose();
                          }}
                          className={`w-full text-right p-3 rounded-2xl border-[1.5px] transition-all duration-200 flex items-center justify-between group active:scale-[0.98] cursor-pointer ${
                            isActive
                              ? currentTheme === 'blue-white'
                                ? 'border-[#1B4985] bg-[#EEF3FA] ring-1 ring-[#1B4985]/20 shadow-xs'
                                : currentTheme === 'antique'
                                  ? 'border-[#6B241B] bg-[#C5A368]/35 ring-1 ring-[#6B241B]/30 shadow-xs'
                                  : currentTheme === 'pomegranate'
                                    ? 'border-[#4A1521] bg-[#4A1521] shadow-sm'
                                    : isDarkMode
                                      ? 'border-[#D4AF37] bg-[#222738] shadow-md ring-1 ring-[#D4AF37]/40'
                                      : 'border-[#C5A059] bg-[#FAF5E9] shadow-xs ring-1 ring-[#C5A059]/40'
                              : currentTheme === 'blue-white'
                                ? 'border-[#D5E0EE] bg-[#FFFFFF] hover:bg-[#F3F7FC] hover:border-[#9FB7D8] shadow-2xs'
                                : currentTheme === 'antique'
                                  ? 'border-[#CBB898] bg-[#DFD1B8]/65 hover:bg-[#DFD1B8]'
                                  : currentTheme === 'pomegranate'
                                    ? 'border-[#E2C9C9] bg-[#F2E3E3]/70 hover:bg-[#F2E3E3]'
                                    : isDarkMode
                                      ? 'border-stone-800/90 bg-[#1A1E2B] hover:border-stone-700 hover:bg-[#1F2433]'
                                      : 'border-[#E6DEC9] bg-white hover:border-[#C5A059]/60 hover:bg-[#FAF8F5] shadow-2xs'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                isActive
                                  ? currentTheme === 'blue-white'
                                    ? 'bg-[#FFFFFF] border border-[#D5E0EE] shadow-2xs'
                                    : currentTheme === 'antique'
                                      ? 'bg-[#C5A368]/45'
                                      : currentTheme === 'pomegranate'
                                        ? 'bg-white/15'
                                        : isDarkMode
                                          ? 'bg-[#D4AF37]/25'
                                          : 'bg-[#C5A059]/20'
                                  : currentTheme === 'blue-white'
                                    ? 'bg-[#EEF3FA]'
                                    : currentTheme === 'antique'
                                      ? 'bg-[#EFE6D5]'
                                      : currentTheme === 'pomegranate'
                                        ? 'bg-white'
                                        : isDarkMode
                                          ? 'bg-stone-800/70'
                                          : 'bg-stone-100'
                              }`}
                            >
                              {item.icon}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-sm font-bold font-assistant truncate ${
                                    isActive
                                      ? currentTheme === 'blue-white'
                                        ? 'text-[#13264A]'
                                        : currentTheme === 'antique'
                                          ? 'text-[#2C221E]'
                                          : currentTheme === 'pomegranate'
                                            ? 'text-[#FFFFFF]'
                                            : isDarkMode
                                              ? 'text-[#F5F1E9]'
                                              : 'text-[#192238]'
                                      : currentTheme === 'blue-white'
                                        ? 'text-[#13264A]'
                                        : currentTheme === 'antique'
                                          ? 'text-[#2C221E]'
                                          : currentTheme === 'pomegranate'
                                            ? 'text-[#4A1521]'
                                            : isDarkMode
                                              ? 'text-stone-200'
                                              : 'text-[#1E2337]'
                                  }`}
                                >
                                  {item.title}
                                </span>

                                {item.badge && (
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border leading-none ${
                                      isActive
                                        ? currentTheme === 'blue-white'
                                          ? 'bg-[#163A70] text-white border-[#163A70]'
                                          : currentTheme === 'antique'
                                            ? 'bg-[#C5A368] text-[#2C221E] border-[#6B241B]/40'
                                            : currentTheme === 'pomegranate'
                                              ? 'bg-white/20 text-white border-white/30'
                                              : isDarkMode
                                                ? 'bg-[#D4AF37]/30 text-[#E8C868] border-[#D4AF37]/50'
                                                : 'bg-[#F9F3E5] text-[#8C6D37] border-[#DECBA3]'
                                        : currentTheme === 'blue-white'
                                          ? 'bg-[#EEF3FA] text-[#163A70] border-[#D5E0EE]'
                                          : currentTheme === 'antique'
                                            ? 'bg-[#EFE6D5] text-[#2C221E] border-[#CBB898]'
                                            : currentTheme === 'pomegranate'
                                              ? 'bg-[#F2E3E3] text-[#4A1521] border-[#E2C9C9]'
                                              : isDarkMode
                                                ? 'bg-stone-800 text-stone-400 border-stone-700'
                                                : 'bg-stone-100 text-stone-600 border-stone-200'
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </div>

                              <p
                                className={`text-xs mt-0.5 truncate leading-tight ${
                                  isActive && currentTheme === 'pomegranate'
                                    ? 'text-white/85'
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
                                {item.subtitle}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* App Icon & Installation Card - Moved from Settings */}
                  <div
                    className={`p-4 rounded-2xl border-[1.5px] transition-all duration-200 ${
                      currentTheme === 'blue-white'
                        ? 'bg-[#FFFFFF] border-[#D5E0EE] shadow-xs'
                        : currentTheme === 'antique'
                          ? 'bg-[#DFD1B8]/70 border-[#CBB898] shadow-xs'
                          : currentTheme === 'pomegranate'
                            ? 'bg-[#FFFFFF] border-[#E2C9C9] shadow-xs'
                            : isDarkMode
                              ? 'bg-[#1B1E2D] border-stone-800 shadow-sm'
                              : 'bg-white border-[#DDD5C5] shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => setShowIconPreview(true)}
                        className="relative group cursor-pointer focus:outline-none shrink-0"
                        title="לחץ לתצוגת האייקון"
                      >
                        <img
                          src="/app-icon.png?v=2"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              'https://cdn.phototourl.com/free/2026-09-07-d095ad94-152b-4d94-9a85-37cd840485ae.png';
                          }}
                          alt="אייקון סידור עדות המזרח"
                          className={`w-13 h-13 rounded-2xl shadow-md border bg-white object-cover ${
                            currentTheme === 'blue-white'
                              ? 'border-[#D5E0EE]'
                              : currentTheme === 'antique'
                                ? 'border-[#CBB898]'
                                : currentTheme === 'pomegranate'
                                  ? 'border-[#E2C9C9]'
                                  : isDarkMode
                                    ? 'border-stone-700'
                                    : 'border-stone-200'
                          }`}
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/30 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <ZoomIn className="w-5 h-5 text-white" />
                        </div>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm font-bold font-assistant leading-tight ${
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
                          סידור עדות המזרח
                        </div>
                        <div
                          className={`text-xs mt-1 leading-relaxed ${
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
                          סידור תפילה מודרני מותאם לכל מכשיר כולל זמני הלכה.
                        </div>
                      </div>
                    </div>

                    {/* Actions: Install or show instructions + Share App */}
                    <div
                      className={`mt-3.5 pt-3 border-t flex flex-col gap-2 ${
                        currentTheme === 'blue-white'
                          ? 'border-[#DCE5F2]'
                          : currentTheme === 'antique'
                            ? 'border-[#CBB898]'
                            : currentTheme === 'pomegranate'
                              ? 'border-[#F2E3E3]'
                              : isDarkMode
                                ? 'border-stone-800'
                                : 'border-stone-200/60'
                      }`}
                    >
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={handleInstallClick}
                          className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold font-assistant flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] ${
                            currentTheme === 'blue-white'
                              ? 'bg-[#163A70] hover:bg-[#1B4985] text-[#FFFFFF] shadow-xs'
                              : currentTheme === 'antique'
                                ? 'bg-[#6B241B] hover:bg-[#561C15] text-[#F5EFE6] shadow-xs'
                                : currentTheme === 'pomegranate'
                                  ? 'bg-[#4A1521] hover:bg-[#3A1019] text-[#FFFFFF] shadow-xs'
                                  : isDarkMode
                                    ? 'bg-[#D4AF37] hover:bg-[#C5A059] text-black shadow-xs'
                                    : 'bg-[#1E2337] hover:bg-[#2A314D] text-[#FAF8F5] shadow-xs'
                          }`}
                        >
                          <Smartphone className="w-4 h-4 shrink-0" />
                          <span>
                            {deferredPrompt ? 'התקן אפליקציה כעת' : 'איך מתקינים במסך הבית?'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleShareApp}
                          className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-bold font-assistant flex items-center justify-center gap-1.5 transition-all border cursor-pointer active:scale-[0.98] ${
                            currentTheme === 'blue-white'
                              ? 'border-[#D5E0EE] bg-[#F7F9FC] hover:bg-[#EEF3FA] text-[#13264A]'
                              : currentTheme === 'antique'
                                ? 'border-[#C5A368] bg-[#EFE6D5] hover:bg-[#C5A368]/30 text-[#2C221E]'
                                : currentTheme === 'pomegranate'
                                  ? 'border-[#E2C9C9] bg-[#F2E3E3] hover:bg-[#EAD4D4] text-[#4A1521]'
                                  : isDarkMode
                                    ? 'border-amber-400/40 bg-amber-400/15 hover:bg-amber-400/25 text-amber-300'
                                    : 'border-amber-600/40 bg-amber-50 hover:bg-amber-100 text-amber-950 shadow-xs'
                          }`}
                          title="שתף את האפליקציה בוואטסאפ, הודעות או קישור"
                        >
                          <Share2 className="w-4 h-4 shrink-0" />
                          <span>שיתוף האפליקציה</span>
                        </button>
                      </div>

                      {shareSuccessMsg && (
                        <div
                          className={`flex items-center justify-center gap-1.5 text-xs font-bold py-1.5 px-2 rounded-lg ${
                            isDarkMode
                              ? 'text-emerald-400 bg-emerald-500/15'
                              : 'text-emerald-700 bg-emerald-500/15'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{shareSuccessMsg}</span>
                        </div>
                      )}

                      {/* Inline Installation Instructions Guide */}
                      <AnimatePresence initial={false}>
                        {showInstallHelp && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3, ease: 'easeOut' }}
                            className="overflow-hidden"
                          >
                            <div className="pt-2">
                              <div
                                className={`text-xs p-3.5 rounded-2xl leading-relaxed border shadow-xs ${
                                  currentTheme === 'blue-white'
                                    ? 'bg-[#F7F9FC] border-[#D5E0EE] text-[#13264A]'
                                    : currentTheme === 'antique'
                                      ? 'bg-[#EFE6D5] border-[#C5A368] text-[#2C221E]'
                                      : currentTheme === 'pomegranate'
                                        ? 'bg-[#F2E3E3] border-[#E2C9C9] text-[#4A1521]'
                                        : isDarkMode
                                          ? 'bg-[#131622] border-amber-400/50 text-stone-200'
                                          : 'bg-amber-50/95 border-amber-300 text-[#4A3D1E]'
                                }`}
                              >
                                <div className="font-bold mb-2 flex items-center justify-between">
                                  <div
                                    className={`flex items-center gap-1.5 ${
                                      currentTheme === 'blue-white'
                                        ? 'text-[#1B4985]'
                                        : currentTheme === 'antique'
                                          ? 'text-[#6B241B]'
                                          : currentTheme === 'pomegranate'
                                            ? 'text-[#8B0000]'
                                            : isDarkMode
                                              ? 'text-amber-400'
                                              : 'text-amber-700'
                                    }`}
                                  >
                                    <Smartphone className="w-4 h-4 shrink-0" />
                                    <span className="font-bold">
                                      כיצד להוסיף את הסידור למסך הבית:
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setShowInstallHelp(false)}
                                    className={`p-1 cursor-pointer ${
                                      isDarkMode
                                        ? 'text-stone-400 hover:text-stone-200'
                                        : 'text-stone-400 hover:text-stone-600'
                                    }`}
                                    title="סגור"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <ul className="list-disc list-inside space-y-2 text-[11.5px] pr-1 leading-relaxed">
                                  <li>
                                    <strong>במכשירי אפל (iPhone / Safari):</strong> לחץ על כפתור השיתוף
                                    בתחתית הדפדפן <strong>[⎋]</strong> ובחר{' '}
                                    <strong>״הוסף למסך הבית״ (Add to Home Screen)</strong>.
                                  </li>
                                  <li>
                                    <strong>באנדרואיד (Chrome):</strong> לחץ על תפריט 3 הנקודות{' '}
                                    <strong>⋮</strong> למעלה ובחר <strong>״התקן אפליקציה״</strong> או{' '}
                                    <strong>״הוסף למסך הבית״</strong>.
                                  </li>
                                </ul>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>

              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Full Screen Icon Preview Modal */}
      <AnimatePresence>
        {showIconPreview && (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowIconPreview(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative max-w-xs w-full p-5 rounded-3xl text-center border shadow-2xl ${
                currentTheme === 'blue-white'
                  ? 'bg-[#F7F9FC] border-[#D5E0EE] text-[#13264A]'
                  : currentTheme === 'antique'
                    ? 'bg-[#EFE6D5] border-[#CBB898] text-[#2C221E]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#FCF6F5] border-[#E2C9C9] text-[#4A1521]'
                      : isDarkMode
                        ? 'bg-[#151824] border-stone-800 text-stone-100'
                        : 'bg-white border-[#DDD5C5] text-[#1E2337]'
              }`}
            >
              <button
                type="button"
                onClick={() => setShowIconPreview(false)}
                className="absolute top-3.5 left-3.5 p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-base font-bold font-assistant mb-3 mt-1">אייקון הסידור</div>

              <div
                className={`relative mx-auto w-44 h-44 rounded-3xl overflow-hidden shadow-xl border mb-3 bg-white ${
                  currentTheme === 'blue-white'
                    ? 'border-[#D5E0EE]'
                    : currentTheme === 'antique'
                      ? 'border-[#CBB898]'
                      : currentTheme === 'pomegranate'
                        ? 'border-[#E2C9C9]'
                        : isDarkMode
                          ? 'border-stone-700'
                          : 'border-stone-200'
                }`}
              >
                <img
                  src="/app-icon.png?v=2"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src =
                      'https://cdn.phototourl.com/free/2026-09-07-d095ad94-152b-4d94-9a85-37cd840485ae.png';
                  }}
                  alt="אייקון סידור עדות המזרח"
                  className="w-full h-full object-cover select-auto pointer-events-auto"
                  referrerPolicy="no-referrer"
                />
              </div>

              <p
                className={`text-xs mb-4 leading-relaxed font-assistant ${
                  currentTheme === 'blue-white'
                    ? 'text-[#5A7194]'
                    : currentTheme === 'antique'
                      ? 'text-[#6E5D4F]'
                      : currentTheme === 'pomegranate'
                        ? 'text-[#805E65]'
                        : isDarkMode
                          ? 'text-stone-400'
                          : 'text-stone-500'
                }`}
              >
                סמל הסידור למסך הבית. שתף את הסידור בקלות עם חברים ומשפחה.
              </p>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowIconPreview(false);
                    handleShareApp();
                  }}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold font-assistant flex items-center justify-center gap-2 cursor-pointer active:scale-98 ${
                    currentTheme === 'blue-white'
                      ? 'bg-[#163A70] hover:bg-[#1B4985] text-[#FFFFFF]'
                      : currentTheme === 'antique'
                        ? 'bg-[#6B241B] hover:bg-[#561C15] text-[#F5EFE6]'
                        : currentTheme === 'pomegranate'
                          ? 'bg-[#4A1521] hover:bg-[#3A1019] text-[#FFFFFF]'
                          : isDarkMode
                            ? 'bg-[#D4AF37] hover:bg-[#C5A059] text-black'
                            : 'bg-[#1E2337] hover:bg-[#2A314D] text-[#FAF8F5]'
                  }`}
                >
                  <Share2 className="w-4 h-4" />
                  <span>שיתוף האפליקציה</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowIconPreview(false)}
                  className={`w-full py-2 text-xs font-semibold cursor-pointer ${
                    currentTheme === 'blue-white'
                      ? 'text-[#5A7194] hover:text-[#13264A]'
                      : currentTheme === 'antique'
                        ? 'text-[#6E5D4F] hover:text-[#2C221E]'
                        : currentTheme === 'pomegranate'
                          ? 'text-[#805E65] hover:text-[#4A1521]'
                          : isDarkMode
                            ? 'text-stone-400 hover:text-stone-200'
                            : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  סגור
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
