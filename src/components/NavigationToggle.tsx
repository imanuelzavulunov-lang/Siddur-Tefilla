import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { PrayerType } from '../data/prayers';
import { AppTheme } from '../types/theme';

interface NavigationToggleProps {
  currentPrayer: PrayerType;
  onChangePrayer: (prayer: PrayerType) => void;
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
}

export const NavigationToggle: React.FC<NavigationToggleProps> = ({
  currentPrayer,
  onChangePrayer,
  isDarkMode = false,
  currentTheme = isDarkMode ? 'dark' : 'classic'
}) => {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  // If viewing extra prayers (Birkat HaShachar, Birkat HaMazon, Kriat Shema), hide the toggle navigation completely
  if (currentPrayer !== 'mincha' && currentPrayer !== 'arvit') {
    return null;
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const deltaX = e.changedTouches[0].clientX - touchStartRef.current.x;
    const deltaY = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(deltaX) > 28 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < -28 && currentPrayer === 'mincha') {
        onChangePrayer('arvit');
      } else if (deltaX > 28 && currentPrayer === 'arvit') {
        onChangePrayer('mincha');
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!pointerStartRef.current) return;
    const deltaX = e.clientX - pointerStartRef.current.x;
    const deltaY = e.clientY - pointerStartRef.current.y;
    pointerStartRef.current = null;

    if (Math.abs(deltaX) > 28 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < -28 && currentPrayer === 'mincha') {
        onChangePrayer('arvit');
      } else if (deltaX > 28 && currentPrayer === 'arvit') {
        onChangePrayer('mincha');
      }
    }
  };

  const containerClass =
    currentTheme === 'blue-white'
      ? 'bg-[#E8EFF8] border border-[#D5E0EE]'
      : currentTheme === 'antique'
        ? 'bg-[#DFD1B8]'
        : currentTheme === 'pomegranate'
          ? 'bg-[#F2E3E3]'
          : isDarkMode
            ? 'bg-[#181D2A]'
            : 'bg-[#F0EBE1]';

  const activePillBgClass =
    currentTheme === 'blue-white'
      ? 'bg-[#163A70]'
      : currentTheme === 'antique'
        ? 'bg-[#C5A368]'
        : currentTheme === 'pomegranate'
          ? 'bg-[#4A1521]'
          : isDarkMode
            ? 'bg-[#D4AF37]'
            : 'bg-[#192238]';

  const getTabTextClass = (isActive: boolean) => {
    if (isActive) {
      if (currentTheme === 'antique') return 'text-[#2C221E] font-extrabold';
      if (currentTheme === 'blue-white' || currentTheme === 'pomegranate') return 'text-[#FFFFFF] font-extrabold';
      return isDarkMode ? 'text-black font-extrabold' : 'text-white font-extrabold';
    }
    if (currentTheme === 'blue-white') return 'text-[#4E6588] font-semibold hover:text-[#13264A]';
    if (currentTheme === 'antique') return 'text-[#6E5D4F] font-medium hover:text-[#2C221E]';
    if (currentTheme === 'pomegranate') return 'text-[#805E65] font-medium hover:text-[#4A1521]';
    return isDarkMode ? 'text-stone-400 font-medium hover:text-stone-200' : 'text-[#626A7A] font-medium hover:text-[#192238]';
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-0 pt-2 sm:pt-3 lg:pt-6 pb-0 lg:max-w-md lg:mx-auto">
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className={`p-1.5 lg:p-1 rounded-[22px] lg:rounded-xl flex items-center shadow-xs relative transition-colors select-none touch-pan-y ${containerClass}`}
      >
        {/* Mincha Tab */}
        <button
          onClick={() => onChangePrayer('mincha')}
          type="button"
          className="flex-1 py-3 lg:py-2 text-center rounded-[18px] lg:rounded-lg text-lg sm:text-xl lg:text-base font-bold cursor-pointer relative z-10 transition-colors duration-200 focus:outline-none"
        >
          {currentPrayer === 'mincha' && (
            <motion.div
              layoutId="activePrayerIndicator"
              className={`absolute inset-0 rounded-[18px] lg:rounded-lg shadow-md lg:shadow-xs ${activePillBgClass}`}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <span className={`relative z-20 transition-colors duration-200 ${getTabTextClass(currentPrayer === 'mincha')}`}>
            מנחה
          </span>
        </button>

        {/* Arvit Tab */}
        <button
          onClick={() => onChangePrayer('arvit')}
          type="button"
          className="flex-1 py-3 lg:py-2 text-center rounded-[18px] lg:rounded-lg text-lg sm:text-xl lg:text-base font-bold cursor-pointer relative z-10 transition-colors duration-200 focus:outline-none"
        >
          {currentPrayer === 'arvit' && (
            <motion.div
              layoutId="activePrayerIndicator"
              className={`absolute inset-0 rounded-[18px] lg:rounded-lg shadow-md lg:shadow-xs ${activePillBgClass}`}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <span className={`relative z-20 transition-colors duration-200 ${getTabTextClass(currentPrayer === 'arvit')}`}>
            ערבית
          </span>
        </button>
      </div>
    </div>
  );
};
