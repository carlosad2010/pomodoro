import { useEffect, useState } from 'react';
import { Dialog } from '../../components/Dialog';
import type { NotificationPermissionState } from '../feedback/notifications';
import { isIos } from '../pwa/install';
import type { ThemePreference, TimerSettings } from '../timer/types';
import { LIMITS } from './defaults';

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
}

/**
 * Campo numérico con borrador local: mientras se escribe no se aplican valores
 * intermedios; al salir o pulsar Enter se valida el rango y se confirma.
 */
function NumberField({ id, label, value, min, max, onCommit }: NumberFieldProps) {
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  function commit(): void {
    const parsed = Number.parseInt(draft, 10);
    if (Number.isNaN(parsed) || parsed < min || parsed > max) {
      setError(`Introduce un número entero entre ${min} y ${max}.`);
      setDraft(String(value));
      return;
    }
    setError(null);
    if (parsed !== value) onCommit(parsed);
  }

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={`field__control${error ? ' field__control--error' : ''}`}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={draft}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => {
          setDraft(event.target.value);
          setError(null);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          }
        }}
      />
      {error && (
        <p className="field__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const NOTIFICATION_HINTS: Record<NotificationPermissionState, string> = {
  unsupported:
    'Este navegador no admite notificaciones del sistema. Siempre verás el aviso dentro de la app.',
  default:
    'Si lo activas, se mostrará un aviso del sistema cuando termine una sesión con la pestaña en segundo plano.',
  granted: 'Notificaciones activadas. Se usarán cuando la pestaña esté en segundo plano.',
  denied: 'Permiso denegado en el navegador. Puedes cambiarlo en los ajustes del sitio.',
};

export interface SettingsDialogProps {
  open: boolean;
  settings: TimerSettings;
  permission: NotificationPermissionState;
  installable: boolean;
  installed: boolean;
  onUpdate: (patch: Partial<TimerSettings>) => void;
  onReset: () => void;
  onRequestNotifications: () => void;
  onInstall: () => void;
  onClose: () => void;
}

export function SettingsDialog({
  open,
  settings,
  permission,
  installable,
  installed,
  onUpdate,
  onReset,
  onRequestNotifications,
  onInstall,
  onClose,
}: SettingsDialogProps) {
  const volumePercent = Math.round(settings.volume * 100);
  const notificationsDone = permission === 'granted' || permission === 'unsupported';

  return (
    <Dialog open={open} title="Ajustes" onClose={onClose} variant="side">
      <section className="settings-section" aria-labelledby="settings-durations">
        <h3 className="settings-section__title" id="settings-durations">
          Duraciones
        </h3>
        <div className="field-grid">
          <NumberField
            id="settings-focus"
            label="Enfoque (min)"
            value={settings.focusMin}
            min={LIMITS.focusMin.min}
            max={LIMITS.focusMin.max}
            onCommit={(value) => onUpdate({ focusMin: value })}
          />
          <NumberField
            id="settings-short"
            label="Descanso corto (min)"
            value={settings.shortMin}
            min={LIMITS.shortMin.min}
            max={LIMITS.shortMin.max}
            onCommit={(value) => onUpdate({ shortMin: value })}
          />
          <NumberField
            id="settings-long"
            label="Descanso largo (min)"
            value={settings.longMin}
            min={LIMITS.longMin.min}
            max={LIMITS.longMin.max}
            onCommit={(value) => onUpdate({ longMin: value })}
          />
          <NumberField
            id="settings-every"
            label="Descanso largo cada (enfoques)"
            value={settings.longEvery}
            min={LIMITS.longEvery.min}
            max={LIMITS.longEvery.max}
            onCommit={(value) => onUpdate({ longEvery: value })}
          />
        </div>
        <p className="field__hint">
          Si el temporizador está en marcha o en pausa, las nuevas duraciones se aplican a la
          siguiente sesión.
        </p>
      </section>

      <section className="settings-section" aria-labelledby="settings-sound">
        <h3 className="settings-section__title" id="settings-sound">
          Sonido y avisos
        </h3>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(event) => onUpdate({ soundEnabled: event.target.checked })}
          />
          <span>Reproducir un sonido al finalizar cada sesión</span>
        </label>
        <div className="field">
          <label className="field__label" htmlFor="settings-volume">
            Volumen
          </label>
          <input
            id="settings-volume"
            className="field__control"
            type="range"
            min={0}
            max={100}
            step={5}
            value={volumePercent}
            disabled={!settings.soundEnabled}
            onChange={(event) => onUpdate({ volume: Number(event.target.value) / 100 })}
          />
          <p className="field__hint">{volumePercent} %</p>
        </div>
        <button
          type="button"
          className="btn btn--sm"
          onClick={onRequestNotifications}
          disabled={notificationsDone}
        >
          {permission === 'granted'
            ? 'Notificaciones activadas'
            : 'Activar notificaciones del sistema'}
        </button>
        <p className="field__hint">{NOTIFICATION_HINTS[permission]}</p>
      </section>

      <section className="settings-section" aria-labelledby="settings-behaviour">
        <h3 className="settings-section__title" id="settings-behaviour">
          Comportamiento
        </h3>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={settings.autoStart}
            onChange={(event) => onUpdate({ autoStart: event.target.checked })}
          />
          <span>Iniciar automáticamente la siguiente sesión</span>
        </label>
        <div className="field">
          <label className="field__label" htmlFor="settings-theme">
            Tema
          </label>
          <select
            id="settings-theme"
            className="field__control"
            value={settings.theme}
            onChange={(event) => onUpdate({ theme: event.target.value as ThemePreference })}
          >
            <option value="system">Sistema</option>
            <option value="light">Claro</option>
            <option value="dark">Oscuro</option>
          </select>
        </div>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={settings.shortcutsEnabled}
            onChange={(event) => onUpdate({ shortcutsEnabled: event.target.checked })}
          />
          <span>Activar atajos de teclado</span>
        </label>
      </section>

      <section className="settings-section" aria-labelledby="settings-app">
        <h3 className="settings-section__title" id="settings-app">
          Aplicación
        </h3>
        {installed ? (
          <p className="field__hint">Ya estás usando Pomodoro como aplicación instalada.</p>
        ) : installable ? (
          <>
            <button type="button" className="btn btn--sm" onClick={onInstall}>
              Instalar en este dispositivo
            </button>
            <p className="field__hint">
              Se abrirá como una app independiente, con su propio icono y sin barra del navegador.
            </p>
          </>
        ) : isIos() ? (
          <p className="field__hint">
            Para instalarla en iPhone o iPad: pulsa Compartir en Safari y elige «Añadir a pantalla
            de inicio».
          </p>
        ) : (
          <p className="field__hint">
            Para instalarla, usa el menú del navegador («Instalar app» o «Añadir a pantalla de
            inicio»). En Chrome y Edge también aparece un icono de instalar en la barra de
            direcciones.
          </p>
        )}
      </section>

      <div className="settings-actions">
        <button type="button" className="btn btn--sm btn--danger" onClick={onReset}>
          Restablecer ajustes
        </button>
        <button type="button" className="btn btn--sm" onClick={onClose}>
          Hecho
        </button>
      </div>
    </Dialog>
  );
}
