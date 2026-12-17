# Arquitectura — Pomodoro Timer

## Principios

1. **Lógica pura primero:** el reducer y las utilidades no tocan el DOM, ni
   `Date.now()`, ni `localStorage`; reciben `now` y la configuración inyectados.
2. **Efectos en hooks:** `useTimer` conecta el reducer con el intervalo, la
   persistencia y la visibilidad de la pestaña.
3. **Una feature, una carpeta:** timer, settings, history, feedback, shortcuts.
4. **Sin dependencias de runtime más allá de React.**

## Capas

```
┌──────────────────────────────────────────────────────────┐
│ App.tsx  (orquestación: tema, feedback, diálogos)        │
├───────────────┬───────────────┬──────────────┬───────────┤
│ features/     │ features/     │ features/    │ features/ │
│ timer (UI)    │ settings (UI) │ history (UI) │ shortcuts │
│ useTimer      │ useSettings   │ useHistory   │ useShort… │
├───────────────┴───────────────┴──────────────┴───────────┤
│ Puro: timer.ts · defaults.ts · lib/storage.ts · lib/time │
├──────────────────────────────────────────────────────────┤
│ Navegador: localStorage · Web Audio · Notification API   │
└──────────────────────────────────────────────────────────┘
```

## Modelo de estado

```ts
type Mode = 'focus' | 'short' | 'long';
type Status = 'idle' | 'running' | 'paused';

interface TimerState {
  mode: Mode;
  status: Status;
  durationMs: number; // duración de la sesión actual
  remainingMs: number; // congelado en idle/paused, recalculado en running
  endsAt: number | null; // epoch ms; solo en running
  completedFocus: number; // enfoques completados (para el descanso largo)
  completionNonce: number; // se incrementa al completar (dispara efectos)
  lastCompletion: {
    // datos de la última sesión completada
    mode: Mode;
    durationMs: number;
    finishedAt: number;
  } | null;
}
```

## Máquina de estados

```
        START                PAUSE                 RESUME
 idle ────────► running ───────────► paused ───────────► running
   ▲              │                     │
   │              │ TICK (now ≥ endsAt) │
   │              ▼                     │
   │        completeSession()           │
   │        · si focus: completedFocus++│
   │        · nextMode (focus→short/long, break→focus)
   │        · history + audio + banner  │
   └──────── idle (o running si autoStart) ◄────────────┘
 RESET / SET_MODE / SET_SETTINGS(idle) → idle con duración del modo
```

### Funciones puras (`features/timer/timer.ts`)

| Función              | Firma                                    | Descripción                                                                                                            |
| -------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `durationFor`        | `(mode, settings) => ms`                 | Minutos del modo a milisegundos.                                                                                       |
| `formatTime`         | `(ms) => string`                         | `MM:SS` (o `H:MM:SS` si ≥ 60 min); redondea hacia arriba; nunca negativo.                                              |
| `computeRemaining`   | `(endsAt, now) => ms`                    | `max(0, endsAt - now)`.                                                                                                |
| `nextModeAfterFocus` | `(completedFocus, longEvery) => Mode`    | `long` si `completedFocus % longEvery === 0`, si no `short`.                                                           |
| `createInitialState` | `(settings) => TimerState`               | Enfoque en idle con su duración.                                                                                       |
| `timerReducer`       | `(state, action) => TimerState`          | `action = { event, settings, now }`. Eventos: `START`, `PAUSE`, `RESUME`, `RESET`, `TICK`, `SET_MODE`, `SET_SETTINGS`. |
| `restoreTimer`       | `(runtime, settings, now) => TimerState` | Reanuda una sesión persistida; si expiró, la completa una sola vez.                                                    |

Reglas del reducer:

- `START`: solo desde `idle`. `endsAt = now + remainingMs`; `status = 'running'`.
- `PAUSE`: solo desde `running`. Congela `remainingMs`; si ya llegó a 0, completa.
- `RESUME`: solo desde `paused`. `endsAt = now + remainingMs`.
- `TICK`: solo desde `running`. Recalcula; si `now ≥ endsAt`, completa.
- `RESET`: `idle` con `durationMs` del modo actual.
- `SET_MODE`: ignora si es el modo actual; si no, `idle` con la duración del nuevo modo.
- `SET_SETTINGS`: en `idle` recalcula la duración del modo actual; en `running`/`paused` no toca la sesión en curso.
- `completeSession` (interno): avanza `completedFocus` solo si termina un enfoque, elige
  el siguiente modo, fija `lastCompletion` e incrementa `completionNonce`; si
  `autoStart` está activo arranca el siguiente modo (excepto al restaurar una
  sesión expirada, que queda en `idle`).

## Motor de tiempo (`useTimer`)

- Intervalo de **250 ms** solo mientras `status === 'running'`; cada tick
  despacha `TICK` con `Date.now()`.
- `visibilitychange`: al volver a visible, tick inmediato (el navegador
  throttlea timers en pestañas ocultas).
- Persiste `runtime` en cada cambio de estado (no en cada tick: el tick cambia
  `remainingMs` cada 250 ms, así que se persiste una versión "estable" sin
  `remainingMs` cuando está `running`).
- Al montar: `restoreTimer(loadRuntime(), settings, Date.now())`.
- `SET_SETTINGS` se despacha cuando cambian los ajustes.

## Persistencia (`lib/storage.ts`)

| Clave                  | Contenido                                                           | Validación                                               |
| ---------------------- | ------------------------------------------------------------------- | -------------------------------------------------------- |
| `pomodoro:settings:v1` | `TimerSettings`                                                     | `sanitizeSettings`: mezcla con defaults y limita rangos. |
| `pomodoro:stats:v1`    | `SessionRecord[]` (máx. 20)                                         | Array de registros válidos.                              |
| `pomodoro:runtime:v1`  | `{ mode, status, endsAt, remainingMs, durationMs, completedFocus }` | `parseRuntime`: tipos y rangos; inválido → `null`.       |

- Todo acceso a `localStorage` va en `try/catch` (modo privado puede lanzar).
- JSON corrupto o ausente → valor por defecto.
- `completionNonce` y `lastCompletion` **no** se persisten.

Rangos de ajustes: `focusMin` 1–180, `shortMin` 1–60, `longMin` 1–120,
`longEvery` 2–12, `volume` 0–1, `theme` ∈ {system, light, dark}.

## Audio y notificaciones

- `feedback/audio.ts`: `unlockAudio()` se llama en el primer gesto (clic en
  Iniciar/Reanudar o cualquier botón de control) y crea/reanuda el
  `AudioContext`. `playChime(volume)` reproduce dos notas (880 Hz y 1318.5 Hz)
  con envolvente exponencial; devuelve `false` si el contexto no está disponible
  o bloqueado. Sin assets externos.
- `feedback/notifications.ts`: permisos con `requestNotificationPermission()`
  solo desde un botón de ajustes; `showSystemNotification()` solo si el permiso
  es `granted`.
- `App.tsx` observa `completionNonce`: registra el enfoque en el historial,
  intenta el chime (si `soundEnabled` y `volume > 0`), muestra siempre el banner
  in-app y, si `document.hidden` y hay permiso, lanza la notificación del sistema.

## Atajos (`features/shortcuts/useShortcuts.ts`)

- `Espacio` → iniciar/pausar/reanudar; `R` → reiniciar; `?` → ayuda.
- Se ignoran si: `shortcutsEnabled` es falso, hay un diálogo abierto, `e.repeat`,
  hay modificadores (`Ctrl`/`Meta`/`Alt`) o el foco está en
  `input, textarea, select, button, a, [contenteditable], [role="dialog"]`.
- `Espacio` con un botón enfocado usa la activación nativa del botón (no se
  secuestra). Cumple WCAG 2.1.4 porque existe toggle para desactivarlos.

## Tema (`hooks/useTheme.ts`)

- Resuelve `system` con `matchMedia('(prefers-color-scheme: dark)')` y escucha
  cambios; escribe `document.documentElement.dataset.theme`.
- `index.html` incluye un script mínimo que aplica el tema antes de pintar para
  evitar parpadeo.

## Estructura de carpetas

```
src/
├─ main.tsx · App.tsx · App.test.tsx
├─ components/Dialog.tsx
├─ hooks/useTheme.ts
├─ lib/storage.ts · storage.test.ts · time.ts · time.test.ts
├─ features/
│  ├─ timer/     types.ts · timer.ts · timer.test.ts · useTimer.ts
│  │             TimerDisplay.tsx · ModeTabs.tsx · Controls.tsx
│  ├─ settings/  defaults.ts · useSettings.ts · SettingsDialog.tsx
│  ├─ history/   useHistory.ts · HistoryList.tsx
│  ├─ feedback/  audio.ts · notifications.ts
│  └─ shortcuts/ useShortcuts.ts · ShortcutsDialog.tsx
├─ styles/tokens.css · base.css
└─ test/setup.ts
```

## Decisiones y trade-offs

- **Sin Context:** `App` pasa props; la app es pequeña y así los componentes son
  testeables de forma aislada.
- **`completionNonce` en el estado:** permite disparar efectos una sola vez sin
  mezclar efectos en el reducer.
- **Sin anillo de progreso:** menor riesgo de ruido para lectores de pantalla y
  menos repintados; el foco está en el tiempo.
- **Historial solo de enfoques:** los descansos no aportan valor de seguimiento.
- **`base: './'` en Vite:** el build funciona en cualquier subruta (GitHub Pages).
