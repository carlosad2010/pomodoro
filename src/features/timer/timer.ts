import type { Mode, PersistedRuntime, TimerAction, TimerSettings, TimerState } from './types';

export function durationFor(mode: Mode, settings: TimerSettings): number {
  const minutes =
    mode === 'focus' ? settings.focusMin : mode === 'short' ? settings.shortMin : settings.longMin;
  return minutes * 60_000;
}

export function computeRemaining(endsAt: number, now: number): number {
  return Math.max(0, endsAt - now);
}

/** Decide el descanso que sigue a un enfoque completado. */
export function nextModeAfterFocus(completedFocus: number, longEvery: number): Mode {
  const every = Math.max(2, Math.floor(longEvery));
  return completedFocus > 0 && completedFocus % every === 0 ? 'long' : 'short';
}

export function createInitialState(settings: TimerSettings): TimerState {
  const durationMs = durationFor('focus', settings);
  return {
    mode: 'focus',
    status: 'idle',
    durationMs,
    remainingMs: durationMs,
    endsAt: null,
    completedFocus: 0,
    completionNonce: 0,
    lastCompletion: null,
  };
}

interface CompletionClock {
  /** Momento real en que expiró la sesión (para el historial). */
  finishedAt: number;
  /** Momento de referencia para arrancar la siguiente sesión. */
  now: number;
}

function completeSession(
  state: TimerState,
  clock: CompletionClock,
  settings: TimerSettings,
  allowAutoStart: boolean,
): TimerState {
  const lastCompletion = {
    mode: state.mode,
    durationMs: state.durationMs,
    finishedAt: clock.finishedAt,
  };

  let completedFocus = state.completedFocus;
  let next: Mode;
  if (state.mode === 'focus') {
    completedFocus += 1;
    next = nextModeAfterFocus(completedFocus, settings.longEvery);
  } else {
    next = 'focus';
  }

  const durationMs = durationFor(next, settings);
  const autoStart = allowAutoStart && settings.autoStart;

  return {
    mode: next,
    status: autoStart ? 'running' : 'idle',
    durationMs,
    remainingMs: durationMs,
    endsAt: autoStart ? clock.now + durationMs : null,
    completedFocus,
    completionNonce: state.completionNonce + 1,
    lastCompletion,
  };
}

/**
 * Reducer puro del temporizador. No lee relojes ni almacenamiento:
 * `now` y `settings` llegan en la acción.
 */
export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  const { event, settings, now } = action;

  switch (event.type) {
    case 'START': {
      if (state.status !== 'idle') return state;
      const remainingMs = state.remainingMs > 0 ? state.remainingMs : state.durationMs;
      return { ...state, status: 'running', remainingMs, endsAt: now + remainingMs };
    }

    case 'PAUSE': {
      if (state.status !== 'running' || state.endsAt === null) return state;
      const remainingMs = computeRemaining(state.endsAt, now);
      if (remainingMs === 0) {
        return completeSession(state, { finishedAt: state.endsAt, now }, settings, true);
      }
      return { ...state, status: 'paused', remainingMs, endsAt: null };
    }

    case 'RESUME': {
      if (state.status !== 'paused') return state;
      const remainingMs = state.remainingMs > 0 ? state.remainingMs : state.durationMs;
      return { ...state, status: 'running', remainingMs, endsAt: now + remainingMs };
    }

    case 'RESET': {
      // Al reiniciar se toma la duración vigente de los ajustes (pudieron cambiar en running/paused).
      const durationMs = durationFor(state.mode, settings);
      if (
        state.status === 'idle' &&
        state.durationMs === durationMs &&
        state.remainingMs === durationMs
      ) {
        return state;
      }
      return { ...state, status: 'idle', durationMs, remainingMs: durationMs, endsAt: null };
    }

    case 'TICK': {
      if (state.status !== 'running' || state.endsAt === null) return state;
      if (now >= state.endsAt) {
        return completeSession(state, { finishedAt: state.endsAt, now }, settings, true);
      }
      const remainingMs = computeRemaining(state.endsAt, now);
      if (remainingMs === state.remainingMs) return state;
      return { ...state, remainingMs };
    }

    case 'SET_MODE': {
      if (event.mode === state.mode) return state;
      const durationMs = durationFor(event.mode, settings);
      return {
        ...state,
        mode: event.mode,
        status: 'idle',
        durationMs,
        remainingMs: durationMs,
        endsAt: null,
      };
    }

    case 'SET_SETTINGS': {
      // En running/paused la sesión en curso no se toca: los cambios aplican a la siguiente.
      if (state.status !== 'idle') return state;
      const durationMs = durationFor(state.mode, settings);
      if (durationMs === state.durationMs && state.remainingMs === durationMs) return state;
      return { ...state, durationMs, remainingMs: durationMs };
    }

    default:
      return state;
  }
}

/**
 * Reconstruye el estado a partir del runtime persistido.
 * - running con endsAt futuro: reanuda con el tiempo recalculado.
 * - running expirado (o paused a 0): completa la sesión una sola vez, sin auto-inicio.
 */
export function restoreTimer(
  runtime: PersistedRuntime | null,
  settings: TimerSettings,
  now: number,
): TimerState {
  const base = createInitialState(settings);
  if (!runtime) return base;

  const withCount: TimerState = { ...base, completedFocus: runtime.completedFocus };

  if (runtime.status === 'running' && runtime.endsAt !== null) {
    if (runtime.endsAt > now) {
      return {
        ...withCount,
        mode: runtime.mode,
        status: 'running',
        durationMs: runtime.durationMs,
        remainingMs: computeRemaining(runtime.endsAt, now),
        endsAt: runtime.endsAt,
      };
    }
    const expired: TimerState = {
      ...withCount,
      mode: runtime.mode,
      status: 'running',
      durationMs: runtime.durationMs,
      remainingMs: 0,
      endsAt: runtime.endsAt,
    };
    return completeSession(expired, { finishedAt: runtime.endsAt, now }, settings, false);
  }

  if (runtime.status === 'paused') {
    const remainingMs = Math.max(0, Math.min(runtime.remainingMs, runtime.durationMs));
    if (remainingMs === 0) {
      const expired: TimerState = {
        ...withCount,
        mode: runtime.mode,
        status: 'running',
        durationMs: runtime.durationMs,
        remainingMs: 0,
        endsAt: now,
      };
      return completeSession(expired, { finishedAt: now, now }, settings, false);
    }
    return {
      ...withCount,
      mode: runtime.mode,
      status: 'paused',
      durationMs: runtime.durationMs,
      remainingMs,
      endsAt: null,
    };
  }

  // idle: la duración se recalcula con los ajustes actuales.
  const durationMs = durationFor(runtime.mode, settings);
  return {
    ...withCount,
    mode: runtime.mode,
    status: 'idle',
    durationMs,
    remainingMs: durationMs,
    endsAt: null,
  };
}
