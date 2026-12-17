export const STORAGE_KEYS = {
  settings: 'pomodoro:settings:v1',
  stats: 'pomodoro:stats:v1',
  runtime: 'pomodoro:runtime:v1',
} as const;

/** Lee y parsea JSON de localStorage. Devuelve null si no existe, está corrupto o falla el acceso. */
export function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

/** Escribe JSON en localStorage. Ignora errores (modo privado, cuota, SSR). */
export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin persistencia disponible: la app sigue funcionando en memoria.
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Sin persistencia disponible.
  }
}
