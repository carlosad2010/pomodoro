import { readJson, STORAGE_KEYS, writeJson } from '../../lib/storage';
import type { SessionRecord } from '../timer/types';

export const MAX_HISTORY = 20;

export function isSessionRecord(value: unknown): value is SessionRecord {
  if (typeof value !== 'object' || value === null) return false;
  const source = value as Record<string, unknown>;
  return (
    typeof source.id === 'string' &&
    source.id.length > 0 &&
    typeof source.finishedAt === 'string' &&
    !Number.isNaN(Date.parse(source.finishedAt)) &&
    source.mode === 'focus' &&
    typeof source.durationMs === 'number' &&
    Number.isFinite(source.durationMs) &&
    source.durationMs > 0
  );
}

/** Carga el historial persistido, descartando registros inválidos y limitando a los últimos 20. */
export function loadHistory(): SessionRecord[] {
  const raw = readJson(STORAGE_KEYS.stats);
  if (!Array.isArray(raw)) return [];
  return raw.filter(isSessionRecord).slice(0, MAX_HISTORY);
}

export function saveHistory(sessions: SessionRecord[]): void {
  writeJson(STORAGE_KEYS.stats, sessions.slice(0, MAX_HISTORY));
}

export function createSessionId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
