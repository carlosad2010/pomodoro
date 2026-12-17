import { useCallback, useEffect, useRef, useState } from 'react';

export interface ServiceWorkerUpdate {
  /** Hay una versión nueva activa; conviene recargar para usarla. */
  updateReady: boolean;
  applyUpdate: () => void;
}

/**
 * Registra el service worker (solo en producción) y avisa cuando una versión
 * nueva toma el control. La primera instalación no cuenta como actualización.
 */
export function useServiceWorkerUpdate(): ServiceWorkerUpdate {
  const [updateReady, setUpdateReady] = useState(false);
  const hadController = useRef(false);

  useEffect(() => {
    if (import.meta.env.DEV) return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    hadController.current = Boolean(navigator.serviceWorker.controller);

    const handleControllerChange = (): void => {
      if (hadController.current) setUpdateReady(true);
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    const register = async (): Promise<void> => {
      try {
        await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
      } catch {
        // Sin service worker la app sigue funcionando; solo se pierde el modo offline.
      }
    };
    void register();

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    window.location.reload();
  }, []);

  return { updateReady, applyUpdate };
}
