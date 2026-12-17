import type { ThemePreference, TimerSettings } from '../timer/types';

export const DEFAULT_SETTINGS: TimerSettings = {
  focusMin: 25,
  shortMin: 5,
  longMin: 15,
  longEvery: 4,
  autoStart: false,
  soundEnabled: true,
  volume: 0.6,
  theme: 'system',
  shortcutsEnabled: true,
};

export const LIMITS = {
  focusMin: { min: 1, max: 180 },
  shortMin: { min: 1, max: 60 },
  longMin: { min: 1, max: 120 },
  longEvery: { min: 2, max: 12 },
} as const;

const THEMES: readonly ThemePreference[] = ['system', 'light', 'dark'];

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * Normaliza cualquier entrada (p. ej. JSON de localStorage) a unos ajustes válidos.
 * Los campos ausentes o inválidos toman el valor por defecto; los números se limitan a su rango.
 */
export function sanitizeSettings(raw: unknown): TimerSettings {
  const source = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const theme = THEMES.includes(source.theme as ThemePreference)
    ? (source.theme as ThemePreference)
    : DEFAULT_SETTINGS.theme;
  const rawVolume = source.volume;
  const volume =
    typeof rawVolume === 'number' && Number.isFinite(rawVolume)
      ? Math.min(1, Math.max(0, rawVolume))
      : DEFAULT_SETTINGS.volume;

  return {
    focusMin: clampNumber(
      source.focusMin,
      LIMITS.focusMin.min,
      LIMITS.focusMin.max,
      DEFAULT_SETTINGS.focusMin,
    ),
    shortMin: clampNumber(
      source.shortMin,
      LIMITS.shortMin.min,
      LIMITS.shortMin.max,
      DEFAULT_SETTINGS.shortMin,
    ),
    longMin: clampNumber(
      source.longMin,
      LIMITS.longMin.min,
      LIMITS.longMin.max,
      DEFAULT_SETTINGS.longMin,
    ),
    longEvery: clampNumber(
      source.longEvery,
      LIMITS.longEvery.min,
      LIMITS.longEvery.max,
      DEFAULT_SETTINGS.longEvery,
    ),
    autoStart: asBoolean(source.autoStart, DEFAULT_SETTINGS.autoStart),
    soundEnabled: asBoolean(source.soundEnabled, DEFAULT_SETTINGS.soundEnabled),
    volume,
    theme,
    shortcutsEnabled: asBoolean(source.shortcutsEnabled, DEFAULT_SETTINGS.shortcutsEnabled),
  };
}
