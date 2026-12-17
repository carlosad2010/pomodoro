import { formatDateTime, formatMinutes } from '../../lib/time';
import type { SessionRecord } from '../timer/types';

export interface HistoryListProps {
  sessions: SessionRecord[];
  onClear: () => void;
}

export function HistoryList({ sessions, onClear }: HistoryListProps) {
  if (sessions.length === 0) {
    return (
      <p className="empty-state">
        Aún no has completado ninguna sesión de enfoque. Cuando termines una, aparecerá aquí.
      </p>
    );
  }

  const totalMs = sessions.reduce((sum, session) => sum + session.durationMs, 0);

  return (
    <>
      <p className="history-summary">
        {sessions.length} {sessions.length === 1 ? 'sesión' : 'sesiones'} · {formatMinutes(totalMs)}{' '}
        de enfoque en total
      </p>
      <ul className="history-list" aria-label="Sesiones de enfoque completadas">
        {sessions.map((session) => (
          <li key={session.id} className="history-item">
            <span className="history-item__date">{formatDateTime(session.finishedAt)}</span>
            <span className="history-item__duration">{formatMinutes(session.durationMs)}</span>
          </li>
        ))}
      </ul>
      <div className="settings-actions">
        <button type="button" className="btn btn--sm btn--danger" onClick={onClear}>
          Vaciar historial
        </button>
      </div>
    </>
  );
}
