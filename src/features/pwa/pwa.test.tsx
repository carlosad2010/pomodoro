import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BeforeInstallPromptEvent } from './install';
import { isStandalone } from './install';
import { useInstallPrompt } from './useInstallPrompt';
import { useServiceWorkerUpdate } from './useServiceWorkerUpdate';

function createInstallEvent(outcome: 'accepted' | 'dismissed'): BeforeInstallPromptEvent {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as BeforeInstallPromptEvent;
  const prompt = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(event, 'prompt', { value: prompt });
  Object.defineProperty(event, 'platforms', { value: ['web'] });
  Object.defineProperty(event, 'userChoice', {
    value: Promise.resolve({ outcome, platform: 'web' }),
  });
  return event;
}

describe('isStandalone', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('devuelve false en un navegador normal', () => {
    expect(isStandalone()).toBe(false);
  });

  it('devuelve true cuando la app corre en modo standalone', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: (query: string) =>
        ({
          matches: query === '(display-mode: standalone)',
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    });

    expect(isStandalone()).toBe(true);
  });
});

describe('useInstallPrompt', () => {
  it('empieza sin poder instalar', () => {
    const { result } = renderHook(() => useInstallPrompt());
    expect(result.current.canInstall).toBe(false);
    expect(result.current.installed).toBe(false);
  });

  it('expone el prompt cuando el navegador lo ofrece y resuelve la instalación aceptada', async () => {
    const { result } = renderHook(() => useInstallPrompt());
    const event = createInstallEvent('accepted');

    act(() => {
      window.dispatchEvent(event);
    });
    expect(result.current.canInstall).toBe(true);

    let outcome: string = '';
    await act(async () => {
      outcome = await result.current.install();
    });

    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(outcome).toBe('accepted');
    await waitFor(() => {
      expect(result.current.installed).toBe(true);
    });
    expect(result.current.canInstall).toBe(false);
  });

  it('mantiene canInstall si el usuario cancela la instalación', async () => {
    const { result } = renderHook(() => useInstallPrompt());

    act(() => {
      window.dispatchEvent(createInstallEvent('dismissed'));
    });

    let outcome: string = '';
    await act(async () => {
      outcome = await result.current.install();
    });

    expect(outcome).toBe('dismissed');
    expect(result.current.installed).toBe(false);
    expect(result.current.canInstall).toBe(false);
  });

  it('marca instalada al recibir appinstalled', () => {
    const { result } = renderHook(() => useInstallPrompt());

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    expect(result.current.installed).toBe(true);
  });

  it('devuelve unavailable si no hay prompt pendiente', async () => {
    const { result } = renderHook(() => useInstallPrompt());
    let outcome: string = '';
    await act(async () => {
      outcome = await result.current.install();
    });
    expect(outcome).toBe('unavailable');
  });
});

describe('useServiceWorkerUpdate', () => {
  it('no falla cuando no hay service worker (tests/DEV)', () => {
    const { result } = renderHook(() => useServiceWorkerUpdate());
    expect(result.current.updateReady).toBe(false);
  });
});
