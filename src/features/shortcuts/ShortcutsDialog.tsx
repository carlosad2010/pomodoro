import { Dialog } from '../../components/Dialog';

export interface ShortcutsDialogProps {
  open: boolean;
  enabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  onClose: () => void;
}

export function ShortcutsDialog({ open, enabled, onToggleEnabled, onClose }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} title="Atajos de teclado" onClose={onClose}>
      <dl className="shortcuts-list">
        <div className="shortcut-row">
          <dt>
            <kbd>Espacio</kbd>
          </dt>
          <dd>Iniciar, pausar o reanudar el temporizador</dd>
        </div>
        <div className="shortcut-row">
          <dt>
            <kbd>R</kbd>
          </dt>
          <dd>Reiniciar la sesión actual</dd>
        </div>
        <div className="shortcut-row">
          <dt>
            <kbd>?</kbd>
          </dt>
          <dd>Abrir esta ayuda</dd>
        </div>
      </dl>
      <p className="field__hint">
        Los atajos no se activan mientras escribes en un campo ni dentro de un diálogo. Si tienes un
        botón enfocado, Espacio activa ese botón.
      </p>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onToggleEnabled(event.target.checked)}
        />
        <span>Activar atajos de teclado</span>
      </label>
      <div className="settings-actions">
        <button type="button" className="btn btn--sm" onClick={onClose}>
          Hecho
        </button>
      </div>
    </Dialog>
  );
}
