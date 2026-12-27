import { useCallback, useEffect, useRef, useState } from 'react';

interface UseAndroidExperienceOptions {
  /**
   * Called on back navigation (popstate). Should close the topmost modal/drawer/sub-view
   * and return true if something was closed, or false if already on the root screen.
   */
  onInternalBack?: () => boolean;
  exitConfirmWindowMs?: number;
}

export function useAndroidExperience({
  onInternalBack,
  exitConfirmWindowMs = 2000
}: UseAndroidExperienceOptions = {}) {
  const [showExitToast, setShowExitToast] = useState<boolean>(false);

  const exitArmedRef = useRef<boolean>(false);
  const exitTimerRef = useRef<number | null>(null);
  const onInternalBackRef = useRef(onInternalBack);
  onInternalBackRef.current = onInternalBack;

  const clearExitTimer = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const pushHistoryGuard = useCallback(() => {
    try {
      if (!window.history.state?.siddurGuard) {
        window.history.pushState({ siddurGuard: true }, '');
      }
    } catch {
      // Safe ignore
    }
  }, []);

  const resetExitToastAndReArm = useCallback(() => {
    clearExitTimer();
    exitArmedRef.current = false;
    setShowExitToast(false);
    pushHistoryGuard();
  }, [clearExitTimer, pushHistoryGuard]);

  // 1. Native Android-like Double-Back / Double-Swipe to Exit via History API & popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      if (!window.history.state?.siddurGuard) {
        window.history.replaceState({ ...(window.history.state || {}), siddurBase: true }, '');
        window.history.pushState({ siddurGuard: true }, '');
      }
    } catch {
      // Safe ignore
    }

    const ensureGuardOnInteraction = () => {
      if (!exitArmedRef.current && !window.history.state?.siddurGuard) {
        pushHistoryGuard();
      }
    };

    const handlePopState = () => {
      // Close any open modal, drawer, or sub-view before prompting to exit
      if (onInternalBackRef.current?.()) {
        clearExitTimer();
        exitArmedRef.current = false;
        setShowExitToast(false);
        pushHistoryGuard();
        return;
      }

      // Second back/swipe within window: allow normal browser/PWA exit
      if (exitArmedRef.current) {
        clearExitTimer();
        exitArmedRef.current = false;
        setShowExitToast(false);
        return;
      }

      // First back/swipe on root screen: show toast for 2 seconds and leave history at siddurBase
      // so a second back/swipe within 2s natively exits/navigates back without extra delay.
      exitArmedRef.current = true;
      setShowExitToast(true);
      clearExitTimer();
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        exitArmedRef.current = false;
        setShowExitToast(false);
        pushHistoryGuard();
      }, exitConfirmWindowMs);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pointerdown', ensureGuardOnInteraction, { capture: true, passive: true });
    window.addEventListener('touchstart', ensureGuardOnInteraction, { capture: true, passive: true });
    window.addEventListener('keydown', ensureGuardOnInteraction, { capture: true, passive: true });

    return () => {
      clearExitTimer();
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pointerdown', ensureGuardOnInteraction, true);
      window.removeEventListener('touchstart', ensureGuardOnInteraction, true);
      window.removeEventListener('keydown', ensureGuardOnInteraction, true);
    };
  }, [clearExitTimer, exitConfirmWindowMs, pushHistoryGuard]);

  return {
    showExitToast,
    resetExitToastAndReArm
  };
}
