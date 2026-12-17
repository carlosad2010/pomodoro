import { DEFAULT_SETTINGS, LIMITS, sanitizeSettings } from './defaults';
import { loadSettings, saveSettings } from './persistence';
import { STORAGE_KEYS } from '../../lib/storage';

describe('sanitizeSettings', () => {
  it('devuelve los valores por defecto ante entradas inválidas', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings('roto')).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({})).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({ focusMin: 'veinticinco', volume: 'alto', theme: 'neón' })).toEqual(
      DEFAULT_SETTINGS,
    );
  });

  it('limita los números a su rango', () => {
    expect(sanitizeSettings({ focusMin: 999 }).focusMin).toBe(LIMITS.focusMin.max);
    expect(sanitizeSettings({ focusMin: 0 }).focusMin).toBe(LIMITS.focusMin.min);
    expect(sanitizeSettings({ shortMin: -5 }).shortMin).toBe(LIMITS.shortMin.min);
    expect(sanitizeSettings({ longMin: 500 }).longMin).toBe(LIMITS.longMin.max);
    expect(sanitizeSettings({ longEvery: 1 }).longEvery).toBe(LIMITS.longEvery.min);
    expect(sanitizeSettings({ longEvery: 99 }).longEvery).toBe(LIMITS.longEvery.max);
    expect(sanitizeSettings({ volume: 5 }).volume).toBe(1);
    expect(sanitizeSettings({ volume: -1 }).volume).toBe(0);
  });

  it('redondea los minutos a enteros', () => {
    expect(sanitizeSettings({ focusMin: 30.6 }).focusMin).toBe(31);
  });

  it('conserva ajustes válidos y completa los ausentes', () => {
    const custom = sanitizeSettings({
      focusMin: 50,
      shortMin: 10,
      theme: 'dark',
      autoStart: true,
      shortcutsEnabled: false,
    });
    expect(custom).toEqual({
      ...DEFAULT_SETTINGS,
      focusMin: 50,
      shortMin: 10,
      theme: 'dark',
      autoStart: true,
      shortcutsEnabled: false,
    });
  });
});

describe('persistencia de ajustes', () => {
  it('guarda y carga ajustes', () => {
    saveSettings({ ...DEFAULT_SETTINGS, focusMin: 40, theme: 'light' });
    const loaded = loadSettings();
    expect(loaded.focusMin).toBe(40);
    expect(loaded.theme).toBe('light');
  });

  it('devuelve defaults si no hay datos o están corruptos', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    localStorage.setItem(STORAGE_KEYS.settings, '{roto');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
});
