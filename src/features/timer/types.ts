export type Mode = 'focus' | 'short' | 'long';

export type Status = 'idle' | 'running' | 'paused';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface TimerSettings {
  focusMin: number;
  shortMin: number;
  longMin: number;
  longEvery: number;
  autoStart: boolean;
  soundEnabled: boolean;
  volume: number;
  theme: ThemePreference;
  shortcutsEnabled: boolean;
}

export interface Completion {
  mode: Mode;
  durationMs: number;
  finishedAt: number;
}

export interface TimerState {
  mode: Mode;
  status: Status;
  /** Duración de la sesión actual en ms. */
  durationMs: number;
  /** Tiempo restante en ms: congelado en idle/paused, recalculado en running. */
  remainingMs: number;
  /** Epoch ms en que termina la sesión; solo en running. */
  endsAt: number | null;
  /** Enfoques completados (para decidir el descanso largo). */
  completedFocus: number;
  /** Se incrementa cada vez que una sesión termina; dispara los efectos. */
  completionNonce: number;
  lastCompletion: Completion | null;
}

export type TimerEvent =
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'RESET' }
  | { type: 'TICK' }
  | { type: 'SET_MODE'; mode: Mode }
  | { type: 'SET_SETTINGS' };

export interface TimerAction {
  event: TimerEvent;
  settings: TimerSettings;
  now: number;
}

export interface SessionRecord {
  id: string;
  /** Fecha ISO 8601 del momento de finalización. */
  finishedAt: string;
  mode: 'focus';
  durationMs: number;
}

export interface PersistedRuntime {
  mode: Mode;
  status: Status;
  durationMs: number;
  remainingMs: number;
  endsAt: number | null;
  completedFocus: number;
}
