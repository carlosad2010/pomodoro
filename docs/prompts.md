# Evidencia de uso del agente (`docs/prompts.md`)

Registro del trabajo realizado con OpenCode para la rúbrica "Uso del agente".
El flujo seguido fue: revisión del taller en modo plan → decisiones humanas →
documentos → implementación por tareas → verificación y corrección.

## Decisiones tomadas por la persona (no por el agente)

| Decisión | Elección                                          |
| -------- | ------------------------------------------------- |
| Stack    | React 18 + TypeScript + Vite                      |
| Estilo   | Propuesta A — Minimal Focus                       |
| Alcance  | Completo (RF-01 a RF-09 + añadidos RF-10 a RF-12) |

## Prompt 0 — Revisión del taller (modo plan)

El brief original (`taller-pomodoro-agentico.md`) se pasó pidiendo:

> Analiza y revisa en detalle este documento, dale una revisión general y haz un
> resumen guía de cómo implementar este proyecto, puedes validar y usar el prompt
> de ejemplo.

Hallazgos de la revisión que se convirtieron en requisitos o correcciones:

1. Flujo de sesiones sin definir → RF-10 (máquina de estados).
2. Recarga/background solo como "caso borde" → RF-11 y RNF-09.
3. RF-08 (Espacio/R globales) violaba WCAG 2.1.4 → atajos con guardas y toggle.
4. Umbrales Lighthouse contradictorios → unificados en RNF-03.
5. Faltaban duraciones por defecto → 25/5/15, descanso largo cada 4.
6. Paletas con contraste insuficiente (A claro ≈ 2:1; B verde ≈ 4.2:1; C naranja ≈ 3:1).
7. Cambios de ajustes en sesión activa sin regla → RF-12.
8. Rúbrica "Uso del agente" sin evidencia → este archivo.

## Prompt 1 — Kickoff

```text
Actúa como tech lead frontend. Repo: D:\ProyetoPomodoro (vacío salvo taller-pomodoro-agentico.md).

Contexto
- Stack: React 18 + TypeScript + Vite. Sin librerías de UI ni de estado.
- Estilo: Propuesta A "Minimal Focus"; tokens en CSS (custom properties).
- Requisitos: §5.1 RF-01..RF-06, §5.2 RNF, §5.3 accesibilidad, §5.4 audio.
- Decisiones cerradas: 25/5/15 min, descanso largo cada 4 enfoques,
  auto-inicio OFF, persistencia localStorage v1, idioma UI: español.

Tarea (SOLO análisis, no código)
1. Lee el brief y confirma tu entendimiento en 5 bullets, incluyendo ambigüedades.
2. Árbol de carpetas con la responsabilidad de cada archivo.
3. Modelo de estado (tipos TS) + máquina de estados: estados, eventos, transiciones.
4. Checklist de tareas en orden de dependencia. Por tarea: ID, objetivo,
   archivos que toca, criterio de aceptación verificable, estimación.
5. Los 3 riesgos técnicos principales (timer en background, autoplay, a11y)
   y su mitigación concreta.

Restricciones
- NO escribas código ni instales dependencias.
- Dependencias permitidas: react, react-dom, vite, vitest,
  @testing-library/react, eslint, prettier. Cualquier otra requiere mi OK.
- Si algo es ambiguo, hazme máximo 3 preguntas antes de asumir.

Entrega: plan en Markdown, en el chat. Espera mi confirmación para T1.
```

Resultado: `AGENTS.md`, `requirements.md`, `design.md`, `architecture.md` y el plan
T0–T14 (ver `architecture.md` y el historial de commits).

## Prompts por tarea (modelo usado)

```text
Tarea T2: motor de tiempo (lógica pura, sin UI)
Contexto: src/features/timer/{types.ts,timer.ts,timer.test.ts}.
Criterios de aceptación
- [ ] computeRemaining(endsAt, now) sin drift y nunca negativo.
- [ ] Reducer cubre START/PAUSE/RESUME/RESET/TICK/SET_MODE/SET_SETTINGS.
- [ ] nextModeAfterFocus(): cada 4º enfoque → 'long'; resto → 'short'; descanso → 'focus'.
- [ ] formatTime(ms) → "MM:SS"; añade horas solo si ≥ 60 min.
- [ ] Tests Vitest: 0 ms, negativo, pausa+resume, cambio de modo en running.
Restricciones
- El reducer NO llama a Date.now(): recibe `now` inyectado. Sin efectos secundarios.
Entrega
- Archivos completos + salida de `npm test` + decisiones y trade-offs.
```

Cada tarea se cerró con `npm run lint && npm run test && npm run build`.

## Prompt de revisión aplicado

```text
Revisa el código con foco en:
1. Accesibilidad (WCAG 2.1 AA): teclado, ARIA, contraste, foco.
2. Rendimiento: re-renders innecesarios, listeners, timers.
3. Mantenibilidad: acoplamiento, nombres, duplicación.
4. Casos borde: pestaña en background, cambio de modo a mitad de sesión, recarga.
Devuelve: hallazgos priorizados, parches y qué NO cambiar.
```

## Hallazgos que la revisión y las pruebas obligaron a corregir

| Hallazgo                                                                                                                                                                                                                                 | Corrección                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RESET` durante una sesión en marcha conservaba la duración antigua aunque los ajustes ya hubieran cambiado. Detectado por el test de integración.                                                                                       | `RESET` recalcula `durationFor(mode, settings)`; test añadido en `timer.test.ts`.                                                                                                                                                                                                                                                                               |
| `Dialog.tsx`: TypeScript no conservaba el narrowing de `panel` dentro del closure de `keydown`.                                                                                                                                          | Se capturó el panel en una constante tipada no nula tras la comprobación.                                                                                                                                                                                                                                                                                       |
| Volumen 0 mostraba "No se pudo reproducir el sonido".                                                                                                                                                                                    | Volumen 0 se trata como silencio intencional; el aviso solo aparece si el audio falla o está bloqueado.                                                                                                                                                                                                                                                         |
| `getByRole('status')` ambiguo en tests: banner y región live comparten rol.                                                                                                                                                              | El banner lleva `data-testid="banner"` y los tests lo seleccionan explícitamente.                                                                                                                                                                                                                                                                               |
| Captura "móvil" cortada en Chrome headless.                                                                                                                                                                                              | No era overflow real: Chrome en Windows impone ancho mínimo de ventana. Se verificó con emulación CDP real a 320 y 375 px (`scrollWidth === innerWidth`).                                                                                                                                                                                                       |
| `npm run format` reformateó `taller-pomodoro-agentico.md`.                                                                                                                                                                               | Se añadió a `.prettierignore` para no volver a tocarlo. El contenido quedó intacto; solo cambió el formato Markdown.                                                                                                                                                                                                                                            |
| En GitHub Pages la app quedaba en blanco: Pages servía el `index.html` fuente de la raíz (origen "Deploy from a branch") y el workflow fallaba en `actions/configure-pages` ("Pages site not configured to build using GitHub Actions"). | `resolveBase()` en `vite.config.ts` deduce `/pomodoro/` de `GITHUB_REPOSITORY` (o `VITE_BASE`); se añadió `build:pages`, `public/.nojekyll`, favicon con ruta absoluta y se simplificó `deploy.yml`; validado sirviendo `dist` bajo `/pomodoro/` con CDP (200 en todos los recursos, 0 errores). Requiere cambiar Settings → Pages → Source a "GitHub Actions". |

## Verificación final

- `npm run lint` → sin errores ni warnings.
- `npm run test` → 75 tests en verde (6 archivos).
- `npm run build` → typecheck + build correctos (~53 kB gzip JS).
- Lighthouse mobile (local): Performance 96, Accessibility 100, Best Practices 100, SEO 100.
