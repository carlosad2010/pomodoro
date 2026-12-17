import { STORAGE_KEYS } from '../../lib/storage';
import { createSessionId, isSessionRecord, loadHistory, MAX_HISTORY, saveHistory } from './history';
import type { SessionRecord } from '../timer/types';

function makeRecord(index: number): SessionRecord {
  return {
    id: `id-${index}`,
    finishedAt: new Date(Date.UTC(2026, 0, 1, 10, index % 60)).toISOString(),
    mode: 'focus',
    durationMs: 25 * 60_000,
  };
}

describe('isSessionRecord', () => {
  it('acepta registros válidos', () => {
    expect(isSessionRecord(makeRecord(1))).toBe(true);
  });

  it('rechaza registros inválidos', () => {
    expect(isSessionRecord(null)).toBe(false);
    expect(isSessionRecord('texto')).toBe(false);
    expect(isSessionRecord({ ...makeRecord(1), id: '' })).toBe(false);
    expect(isSessionRecord({ ...makeRecord(1), finishedAt: 'ayer' })).toBe(false);
    expect(isSessionRecord({ ...makeRecord(1), mode: 'short' })).toBe(false);
    expect(isSessionRecord({ ...makeRecord(1), durationMs: 0 })).toBe(false);
    expect(isSessionRecord({ ...makeRecord(1), durationMs: Number.NaN })).toBe(false);
  });
});

describe('persistencia del historial', () => {
  it('guarda como máximo los últimos 20 registros', () => {
    const many = Array.from({ length: 30 }, (_, index) => makeRecord(index));
    saveHistory(many);
    const loaded = loadHistory();
    expect(loaded).toHaveLength(MAX_HISTORY);
    expect(loaded[0].id).toBe('id-0');
  });

  it('filtra registros corruptos al cargar', () => {
    localStorage.setItem(
      STORAGE_KEYS.stats,
      JSON.stringify([makeRecord(1), { basura: true }, makeRecord(2)]),
    );
    expect(loadHistory().map((record) => record.id)).toEqual(['id-1', 'id-2']);
  });

  it('devuelve lista vacía si no hay datos o no son un array', () => {
    expect(loadHistory()).toEqual([]);
    localStorage.setItem(STORAGE_KEYS.stats, '{"no":"array"}');
    expect(loadHistory()).toEqual([]);
    localStorage.setItem(STORAGE_KEYS.stats, '{roto');
    expect(loadHistory()).toEqual([]);
  });
});

describe('createSessionId', () => {
  it('genera identificadores distintos', () => {
    const ids = new Set(Array.from({ length: 20 }, () => createSessionId()));
    expect(ids.size).toBe(20);
  });
});
