import type { Mode } from './types';

export const MODES: readonly Mode[] = ['focus', 'short', 'long'];

export const MODE_LABELS: Record<Mode, string> = {
  focus: 'Enfoque',
  short: 'Descanso corto',
  long: 'Descanso largo',
};
