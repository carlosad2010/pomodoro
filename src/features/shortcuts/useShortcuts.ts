import { useEffect, useRef } from 'react';

/**
 * Si el foco está en uno de estos elementos, los atajos globales no se disparan:
 * - en campos de texto, para no interferir al escribir;
 * - en botones y enlaces, para respetar su activación nativa con Espacio/Enter;
 * - dentro de un diálogo, que gestiona sus propias teclas.
 */
const INTERACTIVE_SELECTOR =
  'input, textarea, select, button, a[href], [contenteditable="true"], [role="dialog"]';

export interface ShortcutHandlers {
  enabled: boolean;
  onToggle: () => void;
  onReset: () => void;
  onHelp: () => void;
}

export function useShortcuts({ enabled, onToggle, onReset, onHelp }: ShortcutHandlers): void {
  const handlers = useRef({ onToggle, onReset, onHelp });
  handlers.current = { onToggle, onReset, onHelp };

  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(event: KeyboardEvent): void {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;

      const key = event.key.toLowerCase();
      if (event.code === 'Space' || key === ' ') {
        event.preventDefault();
        handlers.current.onToggle();
      } else if (key === 'r') {
        event.preventDefault();
        handlers.current.onReset();
      } else if (key === '?') {
        event.preventDefault();
        handlers.current.onHelp();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
