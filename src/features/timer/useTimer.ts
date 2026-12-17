import { useCallback, useEffect, useReducer, useRef } from 'react';
import { loadRuntime, saveRuntime } from './runtime';
import { restoreTimer, timerReducer } from './timer';
import type { Mode, TimerEvent, TimerSettings, TimerState } from './types';

const TICK_MS = 250;

function initTimer(settings: TimerSettings): TimerState {
  return restoreTimer(loadRuntime(), settings, Date.now());
}

export interface UseTimerResult {
  state: TimerState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  setMode: (mode: Mode) => void;
}

/**
 * Conecta el reducer puro con el navegador: intervalo mientras corre,
 * resincronización al volver a la pestaña y persistencia del runtime.
 */
export function useTimer(settings: TimerSettings): UseTimerResult {
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [state, dispatch] = useReducer(timerReducer, settings, initTimer);

  const send = useCallback((event: TimerEvent) => {
    dispatch({ event, settings: settingsRef.current, now: Date.now() });
  }, []);

  // Los ajustes nuevos se aplican ya en idle y se difieren en running/paused.
  useEffect(() => {
    dispatch({ event: { type: 'SET_SETTINGS' }, settings, now: Date.now() });
  }, [settings]);

  // Tick periódico solo mientras el temporizador está en marcha.
  useEffect(() => {
    if (state.status !== 'running') return;
    const intervalId = window.setInterval(() => {
      dispatch({ event: { type: 'TICK' }, settings: settingsRef.current, now: Date.now() });
    }, TICK_MS);
    return () => window.clearInterval(intervalId);
  }, [state.status]);

  // En pestañas ocultas el navegador throttlea el intervalo: al volver, tick inmediato.
  useEffect(() => {
    if (state.status !== 'running') return;
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'visible') {
        dispatch({ event: { type: 'TICK' }, settings: settingsRef.current, now: Date.now() });
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [state.status]);

  // Persistencia del runtime. En running no dependemos de remainingMs (cambia cada tick):
  // el restante se deriva de endsAt al restaurar.
  const persistedRemaining = state.status === 'running' ? state.durationMs : state.remainingMs;
  useEffect(() => {
    saveRuntime({
      mode: state.mode,
      status: state.status,
      durationMs: state.durationMs,
      remainingMs: persistedRemaining,
      endsAt: state.endsAt,
      completedFocus: state.completedFocus,
    });
  }, [
    state.mode,
    state.status,
    state.durationMs,
    state.endsAt,
    state.completedFocus,
    persistedRemaining,
  ]);

  const start = useCallback(() => send({ type: 'START' }), [send]);
  const pause = useCallback(() => send({ type: 'PAUSE' }), [send]);
  const resume = useCallback(() => send({ type: 'RESUME' }), [send]);
  const reset = useCallback(() => send({ type: 'RESET' }), [send]);
  const setMode = useCallback((mode: Mode) => send({ type: 'SET_MODE', mode }), [send]);

  return { state, start, pause, resume, reset, setMode };
}
