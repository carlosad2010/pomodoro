import { readJson, STORAGE_KEYS, writeJson } from '../../lib/storage';
import type { TimerSettings } from '../timer/types';
import { sanitizeSettings } from './defaults';

export function loadSettings(): TimerSettings {
  return sanitizeSettings(readJson(STORAGE_KEYS.settings));
}

export function saveSettings(settings: TimerSettings): void {
  writeJson(STORAGE_KEYS.settings, settings);
}
