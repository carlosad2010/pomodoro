/**
 * Evento no estándar de Chromium que se dispara cuando la PWA es instalable.
 * No está en lib.dom, así que se declara aquí.
 */
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: readonly string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

/** Indica si la app ya se está ejecutando como aplicación instalada. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;

  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone;
  const displayMode =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)').matches
      : false;

  return displayMode || iosStandalone === true;
}

/** Entorno en el que se puede ofrecer la instalación manual (iOS no tiene prompt). */
export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1);
}
