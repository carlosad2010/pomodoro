import { readJson, STORAGE_KEYS, writeJson } from '../../lib/storage';
import type { Mode, PersistedRuntime, Status, TimerState } from './types';

const MODES: readonly Mode[] = ['focus', 'short', 'long'];
const STATUSES: readonly Status[] = ['idle', 'running', 'paused'];

/** Extrae la parte del estado que sobrevive a una recarga. */
export function toRuntime(state: TimerState): PersistedRuntime {
  return {
    mode: state.mode,
    status: state.status,
    durationMs: state.durationMs,
    remainingMs: state.remainingMs,
    endsAt: state.endsAt,
    completedFocus: state.completedFocus,
  };
}

/** Valida un runtime desconocido. Devuelve null si no es confiable. */
export function parseRuntime(raw: unknown): PersistedRuntime | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const source = raw as Record<string, unknown>;

  const mode = source.mode;
  if (!MODES.includes(mode as Mode)) return null;

  const status = source.status;
  if (!STATUSES.includes(status as Status)) return null;

  const { durationMs, remainingMs, endsAt, completedFocus } = source;
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs <= 0) {
    return null;
  }
  if (typeof remainingMs !== 'number' || !Number.isFinite(remainingMs)) return null;
  if (endsAt !== null && (typeof endsAt !== 'number' || !Number.isFinite(endsAt))) return null;
  if (status === 'running' && endsAt === null) return null;
  if (
    typeof completedFocus !== 'number' ||
    !Number.isInteger(completedFocus) ||
    completedFocus < 0
  ) {
    return null;
  }

  return {
    mode: mode as Mode,
    status: status as Status,
    durationMs,
    remainingMs: Math.max(0, Math.min(remainingMs, durationMs)),
    endsAt: status === 'running' ? (endsAt as number) : null,
    completedFocus,
  };
}

export function loadRuntime(): PersistedRuntime | null {
  return parseRuntime(readJson(STORAGE_KEYS.runtime));
}

export function saveRuntime(runtime: PersistedRuntime): void {
  writeJson(STORAGE_KEYS.runtime, runtime);
}
