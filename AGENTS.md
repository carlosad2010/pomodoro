# AGENTS.md — Contexto del proyecto

## Stack

- React 18 + TypeScript + Vite.
- Estado con `useReducer` + hooks propios. Sin librerías de estado ni de UI.
- Estilos con CSS puro y custom properties (`src/styles/tokens.css`).
- Tests con Vitest + Testing Library (jsdom).
- ESLint (flat config) + Prettier.

## Comandos

```bash
npm run dev        # servidor de desarrollo
npm run build      # typecheck + build de producción
npm run build:pages # build con base /pomodoro/ para GitHub Pages
npm run preview    # sirve el build
npm run preview:pages # sirve el build de Pages en /pomodoro/
npm run test       # tests una vez
npm run test:watch # tests en watch
npm run lint       # ESLint
npm run format     # Prettier
```

Antes de cerrar una tarea: `npm run lint && npm run test && npm run build`.

## Reglas de código

- TypeScript estricto: prohibido `any`, `@ts-ignore` y `console.log` en el código final.
- Lógica de negocio (timer, persistencia, formato) separada de la UI y en funciones puras.
- El reducer no lee `Date.now()`: recibe `now` inyectado para ser testeable.
- Sin dependencias nuevas sin justificarlo en el README.
- Sin `!important`; la especificidad se resuelve con estructura.
- Nombres en inglés en el código; textos de UI en español.
- Cada tarea deja tests verdes y no rompe tareas anteriores.

## Reglas de accesibilidad (WCAG 2.1 AA)

- Todo control es operable con teclado y tiene foco visible (`:focus-visible`).
- El temporizador visual es `aria-hidden`; los cambios se anuncian en una región
  `role="status" aria-live="polite"` (sin anunciar cada segundo).
- Iconos sin texto necesitan `aria-label`; los diálogos atrapan el foco y lo devuelven.
- Atajos globales solo actúan si el foco no está en un control interactivo, y se pueden desactivar.
- Contraste mínimo 4.5:1 en texto y 3:1 en componentes de UI, en ambos temas.
- Respetar `prefers-reduced-motion`.

## Estructura

```
src/
├─ features/timer/      lógica y UI del temporizador
├─ features/settings/   ajustes y persistencia
├─ features/history/    historial de sesiones
├─ features/feedback/   audio y notificaciones
├─ features/pwa/        instalación (prompt) y actualización del service worker
├─ features/shortcuts/  atajos de teclado y ayuda
├─ components/          UI reutilizable (Dialog)
├─ hooks/               hooks transversales (tema)
├─ lib/                 utilidades puras (storage, time)
└─ styles/              tokens y estilos globales
```
