import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { STORAGE_KEYS } from './lib/storage';

function getTimer(): string {
  return screen.getByTestId('timer-display').textContent ?? '';
}

function openSettings(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: 'Ajustes' }));
  return screen.getByRole('dialog', { name: 'Ajustes' });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('App: flujo básico del temporizador', () => {
  it('inicia en enfoque, idle, con 25:00', () => {
    render(<App />);
    expect(getTimer()).toBe('25:00');
    expect(screen.getByRole('tab', { name: 'Enfoque' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
  });

  it('inicia, pausa y reanuda con los botones', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument();
    expect(screen.getByText('En marcha')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(screen.getByRole('button', { name: 'Reanudar' })).toBeInTheDocument();
    expect(screen.getByText('En pausa')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reanudar' }));
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument();
  });

  it('cambia de modo con las tabs y reinicia el tiempo', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Descanso corto' }));

    expect(getTimer()).toBe('05:00');
    expect(screen.getByRole('tab', { name: 'Descanso corto' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
  });

  it('anuncia cambios de estado en la región aria-live', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    const liveRegion = document.querySelector('[role="status"][aria-live="polite"]');
    expect(liveRegion?.textContent).toContain('enfoque iniciado');
  });
});

describe('App: ajustes y persistencia', () => {
  it('aplica la nueva duración de enfoque desde ajustes y la persiste', () => {
    render(<App />);
    const dialog = openSettings();
    const focusInput = within(dialog).getByLabelText('Enfoque (min)');
    fireEvent.change(focusInput, { target: { value: '30' } });
    fireEvent.blur(focusInput);

    expect(getTimer()).toBe('30:00');
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) ?? '{}') as {
      focusMin?: number;
    };
    expect(stored.focusMin).toBe(30);
  });

  it('rechaza valores fuera de rango con un mensaje accesible', () => {
    render(<App />);
    const dialog = openSettings();
    const focusInput = within(dialog).getByLabelText('Enfoque (min)');
    fireEvent.change(focusInput, { target: { value: '999' } });
    fireEvent.blur(focusInput);

    expect(within(dialog).getByRole('alert')).toHaveTextContent('entre 1 y 180');
    expect(focusInput).toHaveAttribute('aria-invalid', 'true');
    expect(getTimer()).toBe('25:00');
  });

  it('un valor fuera de rango no se aplica aunque esté en el rango del input HTML', () => {
    render(<App />);
    const dialog = openSettings();
    const everyInput = within(dialog).getByLabelText('Descanso largo cada (enfoques)');
    fireEvent.change(everyInput, { target: { value: '1' } });
    fireEvent.blur(everyInput);
    expect(within(dialog).getByRole('alert')).toHaveTextContent('entre 2 y 12');
  });

  it('cambiar duración con el temporizador en marcha no altera la sesión en curso', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    const dialog = openSettings();
    const focusInput = within(dialog).getByLabelText('Enfoque (min)');
    fireEvent.change(focusInput, { target: { value: '40' } });
    fireEvent.blur(focusInput);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar ajustes' }));

    expect(getTimer()).toBe('25:00');
    // Al reiniciar, el modo idle ya usa la nueva duración.
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(getTimer()).toBe('40:00');
  });

  it('restablece los ajustes por defecto', () => {
    render(<App />);
    const dialog = openSettings();
    const focusInput = within(dialog).getByLabelText('Enfoque (min)');
    fireEvent.change(focusInput, { target: { value: '50' } });
    fireEvent.blur(focusInput);
    expect(getTimer()).toBe('50:00');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Restablecer ajustes' }));
    expect(getTimer()).toBe('25:00');
  });

  it('restaura una sesión en marcha tras recargar (nuevo montaje)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));
    const first = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(getTimer()).toBe('24:00');
    first.unmount();

    // Simula recarga 30 s después: quedan 23:30.
    vi.setSystemTime(new Date('2026-01-01T10:01:30.000Z'));
    render(<App />);
    expect(getTimer()).toBe('23:30');
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument();
  });
});

describe('App: finalización de sesión', () => {
  it('al completar un enfoque muestra banner, registra historial y pasa a descanso corto', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));
    render(<App />);

    fireEvent.click(screen.getByRole('tab', { name: 'Descanso corto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    expect(getTimer()).toBe('05:00');

    act(() => {
      vi.advanceTimersByTime(5 * 60_000 + 500);
    });

    // Tras un descanso se vuelve a enfoque.
    expect(getTimer()).toBe('25:00');
    expect(screen.getByRole('tab', { name: 'Enfoque' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('banner')).toHaveTextContent('Descanso corto completado');

    // El historial solo registra enfoques: este descanso no debe aparecer.
    fireEvent.click(screen.getByRole('button', { name: /Historial/ }));
    const historyDialog = screen.getByRole('dialog', { name: 'Historial' });
    expect(within(historyDialog).getByText(/Aún no has completado/)).toBeInTheDocument();
  });

  it('al completar un enfoque lo registra en el historial persistido', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));
    render(<App />);

    const dialog = openSettings();
    const focusInput = within(dialog).getByLabelText('Enfoque (min)');
    fireEvent.change(focusInput, { target: { value: '1' } });
    fireEvent.blur(focusInput);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar ajustes' }));

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    act(() => {
      vi.advanceTimersByTime(61_000);
    });

    expect(getTimer()).toBe('05:00');
    expect(screen.getByTestId('banner')).toHaveTextContent('Enfoque completado');
    expect(screen.getByRole('tab', { name: 'Descanso corto' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.stats) ?? '[]') as unknown[];
    expect(stored).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /Historial/ }));
    const historyDialog = screen.getByRole('dialog', { name: 'Historial' });
    expect(within(historyDialog).getByText('1 min')).toBeInTheDocument();
    expect(within(historyDialog).getByText(/1 sesión/)).toBeInTheDocument();
  });

  it('si la sesión expiró mientras la app estaba cerrada, la registra una sola vez al abrir', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));
    const first = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    first.unmount();

    // 40 minutos después: el enfoque de 25 min expiró.
    vi.setSystemTime(new Date('2026-01-01T10:40:00.000Z'));
    render(<App />);

    expect(getTimer()).toBe('05:00');
    expect(screen.getByTestId('banner')).toHaveTextContent('Enfoque completado');
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.stats) ?? '[]') as unknown[];
    expect(stored).toHaveLength(1);
  });
});

describe('App: atajos de teclado', () => {
  it('Espacio inicia/pausa y R reinicia cuando el foco no está en un control', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
  });

  it('no se disparan al escribir en un campo de ajustes', () => {
    render(<App />);
    const dialog = openSettings();
    const input = within(dialog).getByLabelText('Enfoque (min)');
    input.focus();
    fireEvent.keyDown(input, { key: ' ', code: 'Space' });
    fireEvent.keyDown(input, { key: 'r' });

    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
    expect(getTimer()).toBe('25:00');
  });

  it('no se disparan con un diálogo abierto', () => {
    render(<App />);
    openSettings();
    fireEvent.keyDown(document.body, { key: ' ', code: 'Space' });
    expect(screen.queryByRole('button', { name: 'Pausar' })).not.toBeInTheDocument();
  });

  it('se pueden desactivar desde el diálogo de atajos', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: '?', shiftKey: true });
    const dialog = screen.getByRole('dialog', { name: 'Atajos de teclado' });
    fireEvent.click(within(dialog).getByLabelText('Activar atajos de teclado'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Hecho' }));

    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
  });
});

describe('App: diálogos accesibles', () => {
  it('al abrir ajustes el foco entra al diálogo y al cerrar vuelve al botón que lo abrió', () => {
    render(<App />);
    const settingsButton = screen.getByRole('button', { name: 'Ajustes' });
    settingsButton.focus();
    fireEvent.click(settingsButton);

    const dialog = screen.getByRole('dialog', { name: 'Ajustes' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Ajustes' })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(settingsButton);
  });

  it('Tab desde el último control vuelve al primero (foco atrapado)', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Atajos' }));
    const dialog = screen.getByRole('dialog', { name: 'Atajos de teclado' });
    const doneButton = within(dialog).getByRole('button', { name: 'Hecho' });
    doneButton.focus();

    fireEvent.keyDown(dialog, { key: 'Tab' });
    const closeButton = within(dialog).getByRole('button', { name: 'Cerrar atajos de teclado' });
    expect(document.activeElement).toBe(closeButton);
  });
});

describe('App: tema', () => {
  it('aplica el tema elegido al documento', () => {
    render(<App />);
    expect(document.documentElement.dataset.theme).toBe('light');

    const dialog = openSettings();
    fireEvent.change(within(dialog).getByLabelText('Tema'), { target: { value: 'dark' } });
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
