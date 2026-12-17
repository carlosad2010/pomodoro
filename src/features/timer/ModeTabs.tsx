import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { MODE_LABELS, MODES } from './modes';
import type { Mode } from './types';

export interface ModeTabsProps {
  mode: Mode;
  onChange: (mode: Mode) => void;
}

/**
 * Tablist de modos siguiendo el patrón APG: roving tabindex y navegación con
 * flechas, Home y End. La activación es automática al mover el foco.
 */
export function ModeTabs({ mode, onChange }: ModeTabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % MODES.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + MODES.length) % MODES.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = MODES.length - 1;
    }
    if (nextIndex === null) return;

    event.preventDefault();
    onChange(MODES[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="mode-tabs" role="tablist" aria-label="Modo del temporizador">
      {MODES.map((item, index) => (
        <button
          key={item}
          ref={(element) => {
            tabRefs.current[index] = element;
          }}
          type="button"
          role="tab"
          id={`tab-${item}`}
          className="mode-tab"
          aria-selected={item === mode}
          aria-controls="timer-panel"
          tabIndex={item === mode ? 0 : -1}
          onClick={() => onChange(item)}
          onKeyDown={(event) => handleKeyDown(event, index)}
        >
          {MODE_LABELS[item]}
        </button>
      ))}
    </div>
  );
}
