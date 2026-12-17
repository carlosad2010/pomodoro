import type { Status } from './types';

export interface ControlsProps {
  status: Status;
  canReset: boolean;
  onToggle: () => void;
  onReset: () => void;
}

const TOGGLE_LABELS: Record<Status, string> = {
  idle: 'Iniciar',
  running: 'Pausar',
  paused: 'Reanudar',
};

export function Controls({ status, canReset, onToggle, onReset }: ControlsProps) {
  return (
    <div className="controls">
      <button type="button" className="btn btn--primary" onClick={onToggle}>
        {TOGGLE_LABELS[status]}
      </button>
      <button type="button" className="btn" onClick={onReset} disabled={!canReset}>
        Reiniciar
      </button>
    </div>
  );
}
