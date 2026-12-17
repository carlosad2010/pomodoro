import { useCallback, useState } from 'react';
import type { TimerSettings } from '../timer/types';
import { DEFAULT_SETTINGS, sanitizeSettings } from './defaults';
import { loadSettings, saveSettings } from './persistence';

export interface UseSettingsResult {
  settings: TimerSettings;
  update: (patch: Partial<TimerSettings>) => void;
  reset: () => void;
}

export function useSettings(): UseSettingsResult {
  const [settings, setSettings] = useState<TimerSettings>(loadSettings);

  const update = useCallback((patch: Partial<TimerSettings>) => {
    setSettings((previous) => {
      const next = sanitizeSettings({ ...previous, ...patch });
      saveSettings(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    const next = { ...DEFAULT_SETTINGS };
    saveSettings(next);
    setSettings(next);
  }, []);

  return { settings, update, reset };
}
