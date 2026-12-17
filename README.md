# Pomodoro · Enfoque

Aplicación de Pomodoro Timer minimalista, accesible y persistente, construida como
proyecto del taller [taller-pomodoro-agentico.md](./taller-pomodoro-agentico.md)
con React + TypeScript + Vite.

- **Estilo:** Propuesta A — "Minimal Focus".
- **Estado:** alcance completo (RF-01 a RF-12, RNF-01 a RNF-09).
- **URL pública:** https://carlosad2010.github.io/pomodoro/ (requiere que Pages use
  "GitHub Actions" como origen; ver [Despliegue](#despliegue)).

## Funcionalidades

- Temporizador con Iniciar / Pausar / Reanudar / Reiniciar y modos Enfoque (25 min),
  Descanso corto (5 min) y Descanso largo (15 min).
- Máquina de estados completa: cada 4.º enfoque lleva a descanso largo; los descansos
  vuelven a enfoque; auto-inicio opcional (desactivado por defecto).
- Temporizador sin drift basado en `endsAt`: sobrevive a pestañas en segundo plano y a
  recargas; si la sesión expiró con la app cerrada se registra una sola vez.
- Ajustes persistentes: duraciones, frecuencia del descanso largo, volumen/mute,
  auto-inicio, tema (sistema/claro/oscuro) y atajos.
- Sonido de finalización generado con Web Audio API (sin assets), desbloqueado en el
  primer gesto del usuario, con fallback visual.
- Banner in-app al finalizar y notificación del sistema opcional (permiso explícito).
- Historial de las últimas 20 sesiones de enfoque con fecha y duración.
- Atajos de teclado: `Espacio` iniciar/pausar, `R` reiniciar, `?` ayuda; desactivables y
  seguros frente a escritura y controles enfocados.
- Accesibilidad WCAG 2.1 AA: foco visible, teclado completo, regiones `aria-live`,
  diálogos con foco atrapado, `prefers-reduced-motion` y contraste verificado en ambos temas.

## Stack

| Pieza   | Elección                         | Motivo                                                     |
| ------- | -------------------------------- | ---------------------------------------------------------- |
| UI      | React 18 + TypeScript            | Requisito del taller; tipado estricto.                     |
| Bundler | Vite 6                           | Rápido; `base` dinámica según el entorno (ver Despliegue). |
| Estado  | `useReducer` + hooks propios     | La app es pequeña; no hace falta librería externa.         |
| Estilos | CSS puro + custom properties     | Sin dependencias, tokens por tema.                         |
| Tests   | Vitest + Testing Library (jsdom) | Cubre lógica pura e integración de la UI.                  |
| Calidad | ESLint (flat) + Prettier         | RNF-05.                                                    |

**Dependencias de runtime:** solo `react` y `react-dom`. Todo lo demás es tooling de
desarrollo. No se añadieron librerías de estado, UI, fechas, iconos ni audio.

## Cómo correr

Requisitos: Node 20+ y npm.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script                 | Qué hace                                             |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo.                              |
| `npm run build`        | Typecheck (`tsc --noEmit`) + build en `dist/`.       |
| `npm run build:pages`  | Build con `base=/pomodoro/` listo para GitHub Pages. |
| `npm run preview`      | Sirve el build de producción.                        |
| `npm run test`         | Tests (75 tests en 6 archivos).                      |
| `npm run test:watch`   | Tests en modo watch.                                 |
| `npm run lint`         | ESLint.                                              |
| `npm run format`       | Prettier.                                            |
| `npm run format:check` | Comprueba formato.                                   |

## Estructura

```
src/
├─ App.tsx                     orquestación: tema, feedback, diálogos, atajos
├─ components/Dialog.tsx       diálogo accesible (foco atrapado, Esc, retorno de foco)
├─ hooks/useTheme.ts           resolución de tema y prefers-color-scheme
├─ lib/                        storage.ts, time.ts (puros)
├─ features/
│  ├─ timer/                   types, timer.ts (reducer puro), runtime.ts, useTimer, UI
│  ├─ settings/                defaults.ts, persistence.ts, useSettings, SettingsDialog
│  ├─ history/                 history.ts, useHistory, HistoryList
│  ├─ feedback/                audio.ts (Web Audio), notifications.ts
│  └─ shortcuts/               useShortcuts, ShortcutsDialog
├─ styles/                     tokens.css (temas), base.css
└─ test/setup.ts
```

Documentación del proyecto: [requirements.md](./requirements.md),
[design.md](./design.md), [architecture.md](./architecture.md),
[a11y.md](./a11y.md), [retro.md](./retro.md), [docs/prompts.md](./docs/prompts.md)
y [AGENTS.md](./AGENTS.md).

## Decisiones relevantes

1. **Acento distinto en tema claro.** El `#38BDF8` de la propuesta A daba ~2:1 sobre
   fondo claro; en claro se usa `#0369A1` (texto/acciones) y `#0284C7` (foco).
2. **Reducer puro con `now` inyectado.** Toda la lógica del timer es testeable sin
   relojes reales; los efectos viven en `useTimer` y `App`.
3. **`completionNonce`.** Un contador en el estado dispara historial, sonido, banner y
   notificación exactamente una vez por sesión completada, sin mezclar efectos en el reducer.
4. **Persistencia en tres claves versionadas** (`settings`, `stats`, `runtime`), con
   validación y valores por defecto ante JSON corrupto o `localStorage` no disponible.
5. **Ajustes en sesión activa.** Si el timer está en marcha o en pausa, las nuevas
   duraciones se aplican a la siguiente sesión (o al reiniciar); en idle se aplican ya.
6. **Sonido sin assets.** Dos notas de oscilador con envolvente; el `AudioContext` se
   crea/reanuda en el primer gesto. Volumen 0 se trata como silencio intencional.
7. **Atajos seguros (WCAG 2.1.4).** No se disparan al escribir, con un botón enfocado
   (se respeta la activación nativa de Espacio) ni con diálogos abiertos; se pueden desactivar.
8. **Sin fuentes externas.** `Inter` se usa si está instalada; si no, `Segoe UI`/`system-ui`.
9. **`base` dinámica en Vite** (`resolveBase` en `vite.config.ts`): `VITE_BASE` si está
   definida; en GitHub Actions se deduce de `GITHUB_REPOSITORY` (`/pomodoro/` para un
   project site, `/` para `<usuario>.github.io`); en local, `./`. Así los assets
   funcionan aunque se entre sin barra final o en una subruta.

## Accesibilidad

Ver [a11y.md](./a11y.md). Resumen: Lighthouse Accessibility 100, regiones `aria-live`
separadas del timer, tablist APG con flechas, diálogos con foco atrapado y retorno,
contraste verificado por cálculo en ambos temas y `prefers-reduced-motion` respetado.

## Rendimiento y Lighthouse

Medición local sobre `npm run preview` (Lighthouse 13, preset mobile por defecto,
Chrome headless, Windows):

| Categoría      | Resultado | Umbral |
| -------------- | --------- | ------ |
| Performance    | 96–99     | ≥ 90   |
| Accessibility  | 100       | ≥ 95   |
| Best Practices | 100       | ≥ 95   |
| SEO            | 100       | ≥ 90   |

LCP ~1.0 s, CLS 0. Bundle: ~53 kB gzip de JS y ~2.3 kB gzip de CSS.

## Pruebas manuales realizadas

- Viewport emulado 320×700 (tema oscuro) y 375×812 (tema claro) con CDP:
  `scrollWidth === innerWidth`, sin scroll horizontal.
- Capturas revisadas en escritorio 1280×900 y móvil.
- Comportamiento tras recarga, expiración con la app cerrada, atajos y foco en diálogos:
  cubierto por tests de integración.

## Despliegue

El build es estático (`dist/`) y funciona en cualquier hosting estático con HTTPS
(necesario para la Notification API).

- **Vercel:** importar el repo → framework "Vite" → build `npm run build` → salida `dist`
  (el host sirve desde la raíz, así que la base `./` es correcta).
- **Cloudflare Pages:** build `npm run build` → salida `dist`.
- **GitHub Pages (este repo):** URL `https://carlosad2010.github.io/pomodoro/`.

### GitHub Pages: configuración obligatoria

El repo se publica en un **project site** (`/<repo>/`), y para que corra hay que servir el
build, no el código fuente:

1. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**
   (no "Deploy from a branch").
2. Hacer push a `main` (o ejecutar el workflow manualmente desde la pestaña Actions).
3. El workflow `.github/workflows/deploy.yml` ejecuta `npm ci` y `npm run build`;
   `vite.config.ts` detecta `GITHUB_REPOSITORY=carlosad2010/pomodoro` y genera
   `index.html` con rutas absolutas `/pomodoro/assets/...` y `/pomodoro/favicon.svg`.
   Después publica `dist/` con `actions/upload-pages-artifact` + `actions/deploy-pages`.

**Por qué falla si se elige "Deploy from a branch → main / (root)":** Pages sirve el
`index.html` de desarrollo, que carga `<script type="module" src="/src/main.tsx">`
(TypeScript/JSX sin compilar y en una ruta que no existe en `/pomodoro/`), y la página
queda en blanco. Además, el workflow fallaba en `actions/configure-pages` con
_"Get Pages site failed… configured to build using GitHub Actions"_. Si Pages sigue en
modo legacy, el deployment de Actions no puede crear el sitio.

**Build manual para Pages** (sin Actions o para probar en local):

```bash
npm run build:pages   # genera dist/ con base /pomodoro/
npm run preview       # servirá en http://localhost:4173/pomodoro/
```

`dist/` incluye `.nojekyll` para que GitHub Pages no procese el build con Jekyll si se
publica desde una rama estática (por ejemplo `gh-pages`). Si el repo se renombra o se usa
un dominio propio, definir `VITE_BASE="/"` (o `"/nuevo-repo/"`) al compilar; en Actions
basta con cambiar el `env` del step de build.

> La página actual en Pages sirve el código fuente porque el origen es la rama `main` en
> la raíz. Cambiar el origen a "GitHub Actions" es un ajuste de una sola vez en Settings.

CI: `.github/workflows/ci.yml` ejecuta lint, formato, tests y build en cada push/PR.

## Limitaciones conocidas

- Sin PWA/offline ni notificaciones push.
- Sin sincronización entre pestañas: dos pestañas abiertas mantienen timers independientes.
- Las notificaciones del sistema dependen del navegador; en iOS Safari solo funcionan en
  apps instaladas. El banner in-app siempre está disponible.
- La vibración no está disponible en iOS Safari.
- El historial guarda como máximo 20 sesiones de enfoque.
- El idioma de la interfaz es español; las fechas usan el locale `es`.

## Créditos y licencia

- Código: [MIT](./LICENSE).
- Sonido: generado con Web Audio API, sin assets de terceros.
- Inspiración de UI: [time.fyi](https://time.fyi) y [Pomofocus](https://pomofocus.io).
- Base conceptual: [Pomodoro Technique](https://www.pomodorotechnique.com).
