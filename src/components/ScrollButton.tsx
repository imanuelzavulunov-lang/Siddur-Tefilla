import React, { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { AppTheme } from '../types/theme';

interface ScrollButtonProps {
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  hidden?: boolean;
}

export const ScrollButton: React.FC<ScrollButtonProps> = ({
  isDarkMode = false,
  currentTheme = isDarkMode ? 'dark' : 'classic',
  scrollContainerRef,
  hidden = false
}) => {
  const [isNearBottom, setIsNearBottom] = useState<boolean>(false);

  useEffect(() => {
    const container = scrollContainerRef?.current;

    const handleScroll = () => {
      if (container) {
        const scrollY = container.scrollTop;
        const viewHeight = container.clientHeight;
        const fullHeight = container.scrollHeight;
        const maxScroll = fullHeight - viewHeight;
        if (maxScroll > 0) {
          setIsNearBottom(scrollY + viewHeight >= fullHeight - 85);
        } else {
          setIsNearBottom(false);
        }
      } else {
        const scrollY = window.scrollY || document.documentElement.scrollTop;
        const windowHeight = window.innerHeight;
        const fullHeight = document.documentElement.scrollHeight;

        const maxScroll = fullHeight - windowHeight;
        if (maxScroll > 0) {
          setIsNearBottom(scrollY + windowHeight >= fullHeight - 85);
        } else {
          setIsNearBottom(false);
        }
      }
    };

    const target: HTMLElement | Window = container || window;
    target.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    handleScroll();

    return () => {
      target.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [scrollContainerRef]);

  const handleScrollClick = () => {
    const container = scrollContainerRef?.current;
    const viewHeight = container ? container.clientHeight : window.innerHeight;
    const scrollAmount = Math.round(viewHeight * 0.62);
    if (container) {
      container.scrollBy({ top: scrollAmount, behavior: 'smooth' });
    } else {
      window.scrollBy({ top: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <aside
      aria-label="בקרת גלילה"
      className="fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-7 z-30 pointer-events-none"
    >
      <div className="max-w-6xl lg:max-w-none mx-auto px-3 sm:px-6 lg:px-8 flex justify-end">
        <button
          type="button"
          onClick={handleScrollClick}
          title="גלול למטה בעמוד"
          aria-label="גלול למטה בעמוד"
          tabIndex={isNearBottom || hidden ? -1 : 0}
          className={`w-11.5 h-11.5 sm:w-12 sm:h-12 rounded-full flex items-center justify-center border-[1.5px] transition-all duration-500 ease-in-out active:scale-90 cursor-pointer shadow-md group relative ${
            isNearBottom || hidden
              ? 'opacity-0 translate-y-4 scale-90 pointer-events-none'
              : 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
          } ${
            currentTheme === 'blue-white'
              ? 'bg-[#FFFFFF] hover:bg-[#EEF3FA] border-[#D5E0EE] text-[#163A70] shadow-[0_4px_16px_rgba(19,38,74,0.12)] hover:border-[#1B4985]'
              : currentTheme === 'antique'
                ? 'bg-[#DFD1B8] hover:bg-[#D5C3A5] border-[#6B241B]/45 text-[#2C221E] shadow-[0_4px_16px_rgba(44,34,30,0.16)] hover:border-[#6B241B]'
                : currentTheme === 'pomegranate'
                  ? 'bg-[#4A1521] hover:bg-[#3A1019] border-[#8B0000]/60 text-[#F5EFE6] shadow-[0_4px_16px_rgba(50,10,19,0.25)]'
                  : isDarkMode
                    ? 'bg-[#1E2337] hover:bg-[#28324E] border-[#D4AF37]/50 text-[#D4AF37] shadow-[0_4px_22px_rgba(0,0,0,0.55)]'
                    : 'bg-[#FAF8F5] hover:bg-[#F2ECE1] border-[#D8CEBA] text-[#1E2337] shadow-[0_4px_16px_rgba(30,35,55,0.12)] hover:border-[#C5A059]'
          }`}
        >
          {/* Glow / Highlight effect on hover */}
          <div
            className={`absolute inset-0 rounded-full transition-opacity opacity-0 group-hover:opacity-100 ${
              currentTheme === 'blue-white'
                ? 'bg-[#1B4985]/10'
                : currentTheme === 'antique'
                  ? 'bg-[#6B241B]/10'
                  : currentTheme === 'pomegranate'
                    ? 'bg-[#FFFFFF]/10'
                    : isDarkMode
                      ? 'bg-[#D4AF37]/10'
                      : 'bg-[#C5A059]/15'
            }`}
          />

          <ChevronDown className="w-6 h-6 stroke-[2.6] transition-transform duration-200 group-hover:translate-y-0.5" />
        </button>
      </div>
    </aside>
  );
};
