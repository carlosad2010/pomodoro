import { DEFAULT_SETTINGS } from '../settings/defaults';
import {
  computeRemaining,
  createInitialState,
  durationFor,
  nextModeAfterFocus,
  restoreTimer,
  timerReducer,
} from './timer';
import type { PersistedRuntime, TimerEvent, TimerSettings, TimerState } from './types';

const FOCUS_MS = 25 * 60_000;
const SHORT_MS = 5 * 60_000;
const LONG_MS = 15 * 60_000;

const settings: TimerSettings = { ...DEFAULT_SETTINGS };

function act(
  state: TimerState,
  event: TimerEvent,
  now: number,
  custom: TimerSettings = settings,
): TimerState {
  return timerReducer(state, { event, settings: custom, now });
}

function started(custom: TimerSettings = settings): TimerState {
  return act(createInitialState(custom), { type: 'START' }, 0, custom);
}

describe('funciones puras', () => {
  it('durationFor convierte minutos a milisegundos según el modo', () => {
    expect(durationFor('focus', settings)).toBe(FOCUS_MS);
    expect(durationFor('short', settings)).toBe(SHORT_MS);
    expect(durationFor('long', settings)).toBe(LONG_MS);
  });

  it('computeRemaining nunca es negativo', () => {
    expect(computeRemaining(1000, 400)).toBe(600);
    expect(computeRemaining(1000, 1000)).toBe(0);
    expect(computeRemaining(1000, 5000)).toBe(0);
  });

  it('nextModeAfterFocus elige descanso largo cada N enfoques', () => {
    expect(nextModeAfterFocus(1, 4)).toBe('short');
    expect(nextModeAfterFocus(3, 4)).toBe('short');
    expect(nextModeAfterFocus(4, 4)).toBe('long');
    expect(nextModeAfterFocus(8, 4)).toBe('long');
    expect(nextModeAfterFocus(4, 3)).toBe('short');
    expect(nextModeAfterFocus(3, 3)).toBe('long');
  });

  it('createInitialState arranca en enfoque, idle, con la duración de enfoque', () => {
    const state = createInitialState(settings);
    expect(state).toMatchObject({
      mode: 'focus',
      status: 'idle',
      durationMs: FOCUS_MS,
      remainingMs: FOCUS_MS,
      endsAt: null,
      completedFocus: 0,
      completionNonce: 0,
      lastCompletion: null,
    });
  });
});

describe('timerReducer: controles básicos', () => {
  it('START pasa a running con endsAt = now + duración', () => {
    const state = act(createInitialState(settings), { type: 'START' }, 1000);
    expect(state.status).toBe('running');
    expect(state.endsAt).toBe(1000 + FOCUS_MS);
    expect(state.remainingMs).toBe(FOCUS_MS);
  });

  it('START se ignora si ya está corriendo o en pausa', () => {
    const running = started();
    expect(act(running, { type: 'START' }, 500)).toBe(running);
    const paused = act(running, { type: 'PAUSE' }, 500);
    expect(act(paused, { type: 'START' }, 600)).toBe(paused);
  });

  it('PAUSE se ignora en idle', () => {
    const initial = createInitialState(settings);
    expect(act(initial, { type: 'PAUSE' }, 500)).toBe(initial);
  });

  it('TICK recalcula el restante a partir de endsAt', () => {
    const running = started();
    const ticked = act(running, { type: 'TICK' }, 11_000);
    expect(ticked.remainingMs).toBe(FOCUS_MS - 11_000);
    expect(ticked.status).toBe('running');
  });

  it('PAUSE congela el tiempo y RESUME lo reanuda sin perderlo', () => {
    const paused = act(started(), { type: 'PAUSE' }, 11_000);
    expect(paused.status).toBe('paused');
    expect(paused.remainingMs).toBe(FOCUS_MS - 11_000);
    expect(paused.endsAt).toBeNull();

    const tickedWhilePaused = act(paused, { type: 'TICK' }, 50_000);
    expect(tickedWhilePaused).toBe(paused);

    const resumed = act(paused, { type: 'RESUME' }, 50_000);
    expect(resumed.status).toBe('running');
    expect(resumed.endsAt).toBe(50_000 + (FOCUS_MS - 11_000));
  });

  it('RESET vuelve a idle con la duración completa del modo', () => {
    const running = started();
    const reset = act(running, { type: 'RESET' }, 5_000);
    expect(reset.status).toBe('idle');
    expect(reset.remainingMs).toBe(FOCUS_MS);
    expect(reset.endsAt).toBeNull();
  });

  it('un TICK con el tiempo cumplido completa la sesión', () => {
    const running = started();
    const done = act(running, { type: 'TICK' }, FOCUS_MS);
    expect(done.mode).toBe('short');
    expect(done.status).toBe('idle');
    expect(done.completedFocus).toBe(1);
    expect(done.completionNonce).toBe(1);
    expect(done.durationMs).toBe(SHORT_MS);
    expect(done.remainingMs).toBe(SHORT_MS);
    expect(done.endsAt).toBeNull();
    expect(done.lastCompletion).toEqual({
      mode: 'focus',
      durationMs: FOCUS_MS,
      finishedAt: FOCUS_MS,
    });
  });

  it('un TICK tardío (pestaña oculta) registra la finalización en el momento real de expiración', () => {
    const running = started();
    const late = act(running, { type: 'TICK' }, FOCUS_MS + 120_000);
    expect(late.lastCompletion?.finishedAt).toBe(FOCUS_MS);
    expect(late.status).toBe('idle');
  });

  it('PAUSE justo al expirar completa la sesión en vez de dejar 00:00 en pausa', () => {
    const running = started();
    const done = act(running, { type: 'PAUSE' }, FOCUS_MS + 10);
    expect(done.completedFocus).toBe(1);
    expect(done.completionNonce).toBe(1);
    expect(done.mode).toBe('short');
  });
});

describe('timerReducer: ciclo de modos', () => {
  it('el cuarto enfoque lleva a descanso largo', () => {
    const state: TimerState = { ...createInitialState(settings), completedFocus: 3 };
    const done = act(act(state, { type: 'START' }, 0), { type: 'TICK' }, FOCUS_MS);
    expect(done.completedFocus).toBe(4);
    expect(done.mode).toBe('long');
    expect(done.durationMs).toBe(LONG_MS);
  });

  it('completar un descanso vuelve a enfoque sin incrementar completedFocus', () => {
    const longBreak: TimerState = {
      ...createInitialState(settings),
      mode: 'long',
      durationMs: LONG_MS,
      remainingMs: LONG_MS,
      completedFocus: 4,
    };
    const done = act(act(longBreak, { type: 'START' }, 0), { type: 'TICK' }, LONG_MS);
    expect(done.mode).toBe('focus');
    expect(done.completedFocus).toBe(4);
    expect(done.completionNonce).toBe(1);
    expect(done.lastCompletion?.mode).toBe('long');
  });

  it('con autoStart el siguiente modo arranca solo', () => {
    const auto: TimerSettings = { ...settings, autoStart: true };
    const done = act(started(auto), { type: 'TICK' }, FOCUS_MS, auto);
    expect(done.mode).toBe('short');
    expect(done.status).toBe('running');
    expect(done.endsAt).toBe(FOCUS_MS + SHORT_MS);

    const afterBreak = act(done, { type: 'TICK' }, FOCUS_MS + SHORT_MS, auto);
    expect(afterBreak.mode).toBe('focus');
    expect(afterBreak.status).toBe('running');
  });

  it('SET_MODE cambia de modo y reinicia el temporizador a idle', () => {
    const running = act(started(), { type: 'TICK' }, 5_000);
    const changed = act(running, { type: 'SET_MODE', mode: 'short' }, 5_000);
    expect(changed.mode).toBe('short');
    expect(changed.status).toBe('idle');
    expect(changed.durationMs).toBe(SHORT_MS);
    expect(changed.remainingMs).toBe(SHORT_MS);
    expect(changed.completedFocus).toBe(0);
  });

  it('SET_MODE al mismo modo no reinicia ni cambia el estado', () => {
    const running = started();
    expect(act(running, { type: 'SET_MODE', mode: 'focus' }, 5_000)).toBe(running);
  });
});

describe('timerReducer: ajustes', () => {
  it('SET_SETTINGS en idle aplica la nueva duración al modo actual', () => {
    const initial = createInitialState(settings);
    const longer: TimerSettings = { ...settings, focusMin: 30 };
    const updated = act(initial, { type: 'SET_SETTINGS' }, 0, longer);
    expect(updated.durationMs).toBe(30 * 60_000);
    expect(updated.remainingMs).toBe(30 * 60_000);
  });

  it('SET_SETTINGS en running no toca la sesión en curso', () => {
    const running = started();
    const longer: TimerSettings = { ...settings, focusMin: 30 };
    const updated = act(running, { type: 'SET_SETTINGS' }, 5_000, longer);
    expect(updated).toBe(running);
  });

  it('SET_SETTINGS en paused no toca la sesión en curso', () => {
    const paused = act(started(), { type: 'PAUSE' }, 5_000);
    const longer: TimerSettings = { ...settings, focusMin: 30 };
    const updated = act(paused, { type: 'SET_SETTINGS' }, 6_000, longer);
    expect(updated).toBe(paused);
  });

  it('RESET tras cambiar la duración en running usa la duración nueva', () => {
    const running = started();
    const longer: TimerSettings = { ...settings, focusMin: 40 };
    const reset = act(running, { type: 'RESET' }, 5_000, longer);
    expect(reset.status).toBe('idle');
    expect(reset.durationMs).toBe(40 * 60_000);
    expect(reset.remainingMs).toBe(40 * 60_000);
  });

  it('los ajustes nuevos se aplican al completar la sesión en curso', () => {
    const running = started();
    const longer: TimerSettings = { ...settings, autoStart: true };
    const done = act(running, { type: 'TICK' }, FOCUS_MS, longer);
    expect(done.status).toBe('running');
    expect(done.endsAt).toBe(FOCUS_MS + SHORT_MS);
  });
});

describe('restoreTimer', () => {
  const baseRuntime: PersistedRuntime = {
    mode: 'focus',
    status: 'running',
    durationMs: FOCUS_MS,
    remainingMs: FOCUS_MS,
    endsAt: 2_000_000,
    completedFocus: 2,
  };

  it('sin runtime devuelve el estado inicial', () => {
    expect(restoreTimer(null, settings, 1000)).toEqual(createInitialState(settings));
  });

  it('reanuda una sesión running con el restante recalculado', () => {
    const restored = restoreTimer(baseRuntime, settings, 1_500_000);
    expect(restored.status).toBe('running');
    expect(restored.remainingMs).toBe(500_000);
    expect(restored.endsAt).toBe(2_000_000);
    expect(restored.completedFocus).toBe(2);
    expect(restored.completionNonce).toBe(0);
  });

  it('si la sesión expiró mientras la pestaña estaba cerrada, la completa una sola vez y sin auto-inicio', () => {
    const auto: TimerSettings = { ...settings, autoStart: true };
    const restored = restoreTimer(baseRuntime, auto, 5_000_000);
    expect(restored.mode).toBe('short');
    expect(restored.status).toBe('idle');
    expect(restored.endsAt).toBeNull();
    expect(restored.completedFocus).toBe(3);
    expect(restored.completionNonce).toBe(1);
    expect(restored.lastCompletion).toEqual({
      mode: 'focus',
      durationMs: FOCUS_MS,
      finishedAt: 2_000_000,
    });
  });

  it('restaura una sesión en pausa con su tiempo congelado', () => {
    const paused: PersistedRuntime = {
      ...baseRuntime,
      status: 'paused',
      endsAt: null,
      remainingMs: 400_000,
    };
    const restored = restoreTimer(paused, settings, 9_000_000);
    expect(restored.status).toBe('paused');
    expect(restored.remainingMs).toBe(400_000);
    expect(restored.endsAt).toBeNull();
  });

  it('recalcula la duración en idle con los ajustes actuales', () => {
    const idle: PersistedRuntime = {
      mode: 'long',
      status: 'idle',
      durationMs: LONG_MS,
      remainingMs: LONG_MS,
      endsAt: null,
      completedFocus: 4,
    };
    const changed: TimerSettings = { ...settings, longMin: 20 };
    const restored = restoreTimer(idle, changed, 1000);
    expect(restored.durationMs).toBe(20 * 60_000);
    expect(restored.remainingMs).toBe(20 * 60_000);
    expect(restored.completedFocus).toBe(4);
  });

  it('completar un descanso expirado vuelve a enfoque sin sumar enfoques', () => {
    const breakRuntime: PersistedRuntime = {
      mode: 'short',
      status: 'running',
      durationMs: SHORT_MS,
      remainingMs: SHORT_MS,
      endsAt: 500_000,
      completedFocus: 1,
    };
    const restored = restoreTimer(breakRuntime, settings, 900_000);
    expect(restored.mode).toBe('focus');
    expect(restored.completedFocus).toBe(1);
    expect(restored.completionNonce).toBe(1);
    expect(restored.lastCompletion?.mode).toBe('short');
  });
});
