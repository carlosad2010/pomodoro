/**
 * Sonido de finalización generado con Web Audio API (sin assets externos).
 * El AudioContext se crea o reanuda dentro de un gesto del usuario para cumplir
 * con las políticas de autoplay. Si no está disponible, las funciones fallan en silencio.
 */

let context: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null;
  if (context === null) {
    try {
      context = new window.AudioContext();
    } catch {
      return null;
    }
  }
  return context;
}

/** Debe llamarse dentro de un gesto del usuario (clic o tecla) para desbloquear el audio. */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }
}

function scheduleNote(
  ctx: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  peakGain: number,
): void {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peakGain), startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.05);
}

/**
 * Reproduce una campana de dos notas. Devuelve true si pudo programarse;
 * false si el audio no está disponible, bloqueado o silenciado.
 */
export function playChime(volume: number): boolean {
  if (volume <= 0) return false;
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return false;

  try {
    const now = ctx.currentTime;
    scheduleNote(ctx, 880, now, 0.6, 0.3 * volume);
    scheduleNote(ctx, 1318.51, now + 0.18, 0.9, 0.24 * volume);
    return true;
  } catch {
    return false;
  }
}

/** Solo para tests: olvida el contexto creado. */
export function resetAudioForTests(): void {
  context = null;
}
