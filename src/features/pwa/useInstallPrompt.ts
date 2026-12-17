import { useCallback, useEffect, useState } from 'react';
import type { BeforeInstallPromptEvent } from './install';
import { isStandalone } from './install';

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export interface InstallPrompt {
  /** El navegador permite instalar y aún no está instalada. */
  canInstall: boolean;
  /** Ya se ejecuta como app instalada (o se acaba de instalar). */
  installed: boolean;
  install: () => Promise<InstallOutcome>;
}

/**
 * Gestiona el prompt de instalación de la PWA. Chromium lo ofrece mediante
 * `beforeinstallprompt`; iOS no lo emite, por eso `canInstall` queda en false y
 * la UI muestra instrucciones manuales.
 */
export function useInstallPrompt(): InstallPrompt {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isStandalone);

  useEffect(() => {
    const handlePrompt = (event: Event): void => {
      // Sin preventDefault el navegador muestra su propio mini-infobar.
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = (): void => {
      setInstalled(true);
      setPromptEvent(null);
    };

    window.addEventListener('beforeinstallprompt', handlePrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<InstallOutcome> => {
    if (!promptEvent) return 'unavailable';

    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    if (choice.outcome === 'accepted') setInstalled(true);
    return choice.outcome;
  }, [promptEvent]);

  return { canInstall: promptEvent !== null && !installed, installed, install };
}
