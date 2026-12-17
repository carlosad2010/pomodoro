import { STORAGE_KEYS } from '../../lib/storage';
import { loadRuntime, parseRuntime, saveRuntime, toRuntime } from './runtime';
import { createInitialState } from './timer';
import { DEFAULT_SETTINGS } from '../settings/defaults';
import type { PersistedRuntime } from './types';

const FOCUS_MS = 25 * 60_000;

const valid: PersistedRuntime = {
  mode: 'focus',
  status: 'running',
  durationMs: FOCUS_MS,
  remainingMs: FOCUS_MS,
  endsAt: 10_000_000,
  completedFocus: 2,
};

describe('toRuntime', () => {
  it('solo conserva los campos persistibles', () => {
    const state = createInitialState(DEFAULT_SETTINGS);
    const runtime = toRuntime({ ...state, completionNonce: 3 });
    expect(runtime).toEqual({
      mode: 'focus',
      status: 'idle',
      durationMs: FOCUS_MS,
      remainingMs: FOCUS_MS,
      endsAt: null,
      completedFocus: 0,
    });
    expect('completionNonce' in runtime).toBe(false);
    expect('lastCompletion' in runtime).toBe(false);
  });
});

describe('parseRuntime', () => {
  it('acepta un runtime válido', () => {
    expect(parseRuntime(valid)).toEqual(valid);
  });

  it('rechaza valores no confiables', () => {
    expect(parseRuntime(null)).toBeNull();
    expect(parseRuntime('texto')).toBeNull();
    expect(parseRuntime({ ...valid, mode: 'otro' })).toBeNull();
    expect(parseRuntime({ ...valid, status: 'roto' })).toBeNull();
    expect(parseRuntime({ ...valid, durationMs: 0 })).toBeNull();
    expect(parseRuntime({ ...valid, durationMs: Number.POSITIVE_INFINITY })).toBeNull();
    expect(parseRuntime({ ...valid, remainingMs: 'mucho' })).toBeNull();
    expect(parseRuntime({ ...valid, endsAt: 'mañana' })).toBeNull();
    expect(parseRuntime({ ...valid, endsAt: null })).toBeNull();
    expect(parseRuntime({ ...valid, completedFocus: -1 })).toBeNull();
    expect(parseRuntime({ ...valid, completedFocus: 1.5 })).toBeNull();
  });

  it('limita remainingMs al rango [0, durationMs]', () => {
    expect(parseRuntime({ ...valid, remainingMs: FOCUS_MS * 2 })?.remainingMs).toBe(FOCUS_MS);
    expect(parseRuntime({ ...valid, remainingMs: -50 })?.remainingMs).toBe(0);
  });

  it('ignora endsAt cuando no está corriendo', () => {
    const parsed = parseRuntime({ ...valid, status: 'paused', endsAt: 123, remainingMs: 1000 });
    expect(parsed?.endsAt).toBeNull();
    expect(parsed?.remainingMs).toBe(1000);
  });
});

describe('persistencia del runtime', () => {
  it('guarda y carga el runtime', () => {
    saveRuntime(valid);
    expect(loadRuntime()).toEqual(valid);
  });

  it('devuelve null si no hay datos o están corruptos', () => {
    expect(loadRuntime()).toBeNull();
    localStorage.setItem(STORAGE_KEYS.runtime, '{no-es-json');
    expect(loadRuntime()).toBeNull();
    localStorage.setItem(STORAGE_KEYS.runtime, JSON.stringify({ mode: 'focus' }));
    expect(loadRuntime()).toBeNull();
  });
});
