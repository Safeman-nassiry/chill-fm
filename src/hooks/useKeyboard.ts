import { useEffect } from 'react';

export function useKeyboard(
  handlers: {
    onPlayPause?: () => void;
    onNext?: () => void;
    onPrevious?: () => void;
    onVolumeUp?: () => void;
    onVolumeDown?: () => void;
    onMute?: () => void;
    onSearch?: () => void;
    onEscape?: () => void;
  },
  enabled: boolean = true
) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tagName = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tagName === 'input' || tagName === 'textarea') return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          handlers.onPlayPause?.();
          break;
        case 'ArrowRight':
          if (e.shiftKey) {
            handlers.onNext?.();
          }
          break;
        case 'ArrowLeft':
          if (e.shiftKey) {
            handlers.onPrevious?.();
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          handlers.onVolumeUp?.();
          break;
        case 'ArrowDown':
          e.preventDefault();
          handlers.onVolumeDown?.();
          break;
        case 'KeyM':
          handlers.onMute?.();
          break;
        case 'KeyK':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            handlers.onSearch?.();
          }
          break;
        case 'Escape':
          handlers.onEscape?.();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, handlers]);
}
