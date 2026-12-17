import { useEffect, useRef, useState } from 'react';
import { Dialog } from './components/Dialog';
import { playChime, unlockAudio } from './features/feedback/audio';
import {
  notificationPermission,
  requestNotificationPermission,
  showSystemNotification,
} from './features/feedback/notifications';
import type { NotificationPermissionState } from './features/feedback/notifications';
import { createSessionId } from './features/history/history';
import { HistoryList } from './features/history/HistoryList';
import { useHistory } from './features/history/useHistory';
import { useInstallPrompt } from './features/pwa/useInstallPrompt';
import { useServiceWorkerUpdate } from './features/pwa/useServiceWorkerUpdate';
import { SettingsDialog } from './features/settings/SettingsDialog';
import { useSettings } from './features/settings/useSettings';
import { ShortcutsDialog } from './features/shortcuts/ShortcutsDialog';
import { useShortcuts } from './features/shortcuts/useShortcuts';
import { Controls } from './features/timer/Controls';
import { MODE_LABELS } from './features/timer/modes';
import { durationFor } from './features/timer/timer';
import { TimerDisplay } from './features/timer/TimerDisplay';
import { ModeTabs } from './features/timer/ModeTabs';
import { useTimer } from './features/timer/useTimer';
import type { Completion, Mode } from './features/timer/types';
import { useTheme } from './hooks/useTheme';

const BANNER_TIMEOUT_MS = 8000;

function completionMessage(completion: Completion, nextMode: Mode, nextDurationMs: number): string {
  const nextMinutes = Math.round(nextDurationMs / 60_000);
  const nextLabel = MODE_LABELS[nextMode].toLowerCase();
  return `${MODE_LABELS[completion.mode]} completado. Siguiente: ${nextLabel} de ${nextMinutes} min.`;
}

export default function App() {
  const { settings, update: updateSettings, reset: resetSettings } = useSettings();
  const { sessions, addSession, clearHistory } = useHistory();
  const timer = useTimer(settings);
  const { state } = timer;
  const installPrompt = useInstallPrompt();
  const swUpdate = useServiceWorkerUpdate();
  useTheme(settings.theme);

  const [announcement, setAnnouncement] = useState('');
  const [banner, setBanner] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionState>(notificationPermission);

  const anyDialogOpen = settingsOpen || historyOpen || shortcutsOpen;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  function announce(text: string): void {
    // Si el texto se repite, un espacio invisible garantiza que la región live lo re-anuncie.
    setAnnouncement((previous) => (previous === text ? `${text} ` : text));
  }

  // El banner de finalización se oculta solo.
  useEffect(() => {
    if (banner === null) return;
    const timeoutId = window.setTimeout(() => setBanner(null), BANNER_TIMEOUT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [banner]);

  // Efectos de finalización de sesión: historial, sonido, banner y notificación.
  const handledNonce = useRef(0);
  useEffect(() => {
    if (state.completionNonce === handledNonce.current) return;
    handledNonce.current = state.completionNonce;
    const completion = state.lastCompletion;
    if (!completion) return;

    if (completion.mode === 'focus') {
      addSession({
        id: createSessionId(),
        finishedAt: new Date(completion.finishedAt).toISOString(),
        mode: 'focus',
        durationMs: completion.durationMs,
      });
    }

    const message = completionMessage(completion, state.mode, state.durationMs);
    let bannerText = message;

    const { soundEnabled, volume } = settingsRef.current;
    // Volumen 0 se trata como silencio intencional, no como fallo de audio.
    if (soundEnabled && volume > 0 && !playChime(volume)) {
      bannerText = `${message} No se pudo reproducir el sonido; se muestra este aviso.`;
    }

    setBanner(bannerText);
    if (document.hidden) {
      showSystemNotification('Pomodoro', message);
    }
  }, [state.completionNonce, state.lastCompletion, state.mode, state.durationMs, addSession]);

  function handleToggle(): void {
    unlockAudio();
    const label = MODE_LABELS[state.mode].toLowerCase();
    if (state.status === 'running') {
      timer.pause();
      announce('Temporizador en pausa.');
    } else if (state.status === 'paused') {
      timer.resume();
      announce(`${label} reanudado.`);
    } else {
      const minutes = Math.round(state.durationMs / 60_000);
      timer.start();
      announce(`${label} iniciado. ${minutes} minutos.`);
    }
  }

  function handleReset(): void {
    unlockAudio();
    timer.reset();
    announce('Temporizador reiniciado.');
  }

  function handleModeChange(mode: Mode): void {
    if (mode === state.mode) return;
    unlockAudio();
    timer.setMode(mode);
    const minutes = Math.round(durationFor(mode, settings) / 60_000);
    announce(`Modo ${MODE_LABELS[mode].toLowerCase()}. ${minutes} minutos.`);
  }

  async function handleRequestNotifications(): Promise<void> {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') announce('Notificaciones del sistema activadas.');
    else if (result === 'denied') announce('Permiso de notificaciones denegado.');
    else if (result === 'unsupported') announce('Este navegador no admite notificaciones.');
  }

  async function handleInstall(): Promise<void> {
    const outcome = await installPrompt.install();
    if (outcome === 'accepted') announce('Aplicación instalada.');
    else if (outcome === 'dismissed') announce('Instalación cancelada.');
  }

  useShortcuts({
    enabled: settings.shortcutsEnabled && !anyDialogOpen,
    onToggle: handleToggle,
    onReset: handleReset,
    onHelp: () => setShortcutsOpen(true),
  });

  const canReset = state.status !== 'idle' || state.remainingMs !== state.durationMs;

  return (
    <main className="app">
      <p className="app__brand">Pomodoro</p>

      {swUpdate.updateReady && (
        <div className="banner banner--update" role="status" data-testid="update-banner">
          <p className="banner__text">Hay una versión nueva de la aplicación.</p>
          <button type="button" className="btn btn--ghost btn--sm" onClick={swUpdate.applyUpdate}>
            Recargar
          </button>
        </div>
      )}

      {banner !== null && (
        <div className="banner" role="status" data-testid="banner">
          <p className="banner__text">{banner}</p>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setBanner(null)}>
            Cerrar
          </button>
        </div>
      )}

      <section className="timer-card" aria-label="Temporizador Pomodoro">
        <ModeTabs mode={state.mode} onChange={handleModeChange} />
        <div
          className="timer-panel"
          id="timer-panel"
          role="tabpanel"
          aria-labelledby={`tab-${state.mode}`}
        >
          <TimerDisplay remainingMs={state.remainingMs} status={state.status} />
          <Controls
            status={state.status}
            canReset={canReset}
            onToggle={handleToggle}
            onReset={handleReset}
          />
          {settings.shortcutsEnabled && (
            <p className="shortcut-hint">
              <kbd>Espacio</kbd> iniciar/pausar · <kbd>R</kbd> reiniciar · <kbd>?</kbd> ayuda
            </p>
          )}
        </div>
      </section>

      <nav className="secondary-nav" aria-label="Acciones secundarias">
        <button type="button" className="btn btn--ghost" onClick={() => setSettingsOpen(true)}>
          Ajustes
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => setHistoryOpen(true)}>
          Historial{sessions.length > 0 ? ` (${sessions.length})` : ''}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => setShortcutsOpen(true)}>
          Atajos
        </button>
        {installPrompt.canInstall && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              void handleInstall();
            }}
          >
            Instalar app
          </button>
        )}
      </nav>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        permission={permission}
        installable={installPrompt.canInstall}
        installed={installPrompt.installed}
        onUpdate={updateSettings}
        onReset={() => {
          resetSettings();
          announce('Ajustes restablecidos.');
        }}
        onRequestNotifications={() => {
          void handleRequestNotifications();
        }}
        onInstall={() => {
          void handleInstall();
        }}
        onClose={() => setSettingsOpen(false)}
      />

      <Dialog
        open={historyOpen}
        title="Historial"
        onClose={() => setHistoryOpen(false)}
        variant="side"
      >
        <HistoryList sessions={sessions} onClear={clearHistory} />
      </Dialog>

      <ShortcutsDialog
        open={shortcutsOpen}
        enabled={settings.shortcutsEnabled}
        onToggleEnabled={(value) => updateSettings({ shortcutsEnabled: value })}
        onClose={() => setShortcutsOpen(false)}
      />
    </main>
  );
}
