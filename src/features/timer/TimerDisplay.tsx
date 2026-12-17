import { formatTime } from '../../lib/time';
import type { Status } from './types';

export interface TimerDisplayProps {
  remainingMs: number;
  status: Status;
}

const STATUS_LABELS: Record<Status, string> = {
  idle: 'Listo para empezar',
  running: 'En marcha',
  paused: 'En pausa',
};

/**
 * Los dígitos son aria-hidden a propósito: cambian cada segundo y no deben
 * spamear al lector de pantalla. Los cambios relevantes se anuncian en la
 * región aria-live de App.
 */
export function TimerDisplay({ remainingMs, status }: TimerDisplayProps) {
  return (
    <>
      <div
        className={`timer-display${status === 'paused' ? ' timer-display--paused' : ''}`}
        aria-hidden="true"
        data-testid="timer-display"
      >
        {formatTime(remainingMs)}
      </div>
      <p className="timer-status">{STATUS_LABELS[status]}</p>
    </>
  );
}
