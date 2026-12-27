import { useState, useEffect, useCallback, useRef } from 'react';

interface UseModalAnimationOptions {
  isOpen: boolean;
  onClose: () => void;
  durationMs?: number;
}

export function useModalAnimation({
  isOpen,
  onClose,
  durationMs = 200
}: UseModalAnimationOptions) {
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const closingRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      closingRef.current = false;
      setIsRendered(true);
      const raf1 = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => {
          setIsVisible(true);
        });
        return () => cancelAnimationFrame(raf2);
      });
      return () => cancelAnimationFrame(raf1);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => {
        setIsRendered(false);
        closingRef.current = false;
      }, durationMs);
      return () => clearTimeout(timer);
    }
  }, [isOpen, durationMs]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setIsVisible(false);
    setTimeout(() => {
      onClose();
      setIsRendered(false);
      closingRef.current = false;
    }, durationMs);
  }, [onClose, durationMs]);

  return {
    isRendered,
    isVisible,
    handleClose
  };
}
