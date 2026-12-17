# Diseño — Pomodoro Timer

## Propuesta elegida

**A — "Minimal Focus"** (inspirada en time.fyi). El tiempo es el protagonista:
una sola pantalla centrada, sin ruido visual, con el timer en tipografía grande y
los controles justo debajo. Se eligió por su simplicidad, su facilidad para cumplir
WCAG AA y su rapidez de implementación.

## Paleta (tokens CSS en `src/styles/tokens.css`)

| Token               | Tema oscuro | Tema claro | Uso                                 |
| ------------------- | ----------- | ---------- | ----------------------------------- |
| `--bg`              | `#0F172A`   | `#F8FAFC`  | Fondo de página                     |
| `--surface`         | `#1E293B`   | `#FFFFFF`  | Tarjetas, diálogo, banner           |
| `--surface-2`       | `#273549`   | `#F1F5F9`  | Hover, chips, campos                |
| `--text`            | `#E2E8F0`   | `#0F172A`  | Texto principal                     |
| `--text-muted`      | `#94A3B8`   | `#475569`  | Texto secundario (7.1:1 / 7.2:1)    |
| `--border`          | `#334155`   | `#CBD5E1`  | Bordes de controles                 |
| `--accent`          | `#38BDF8`   | `#0369A1`  | Acciones primarias, texto de acento |
| `--accent-contrast` | `#0F172A`   | `#FFFFFF`  | Texto sobre acento                  |
| `--focus-ring`      | `#38BDF8`   | `#0284C7`  | Anillo de foco (≥ 3:1 sobre UI)     |
| `--danger`          | `#F87171`   | `#B91C1C`  | Errores y estados destructivos      |

> **Corrección respecto al brief:** el acento `#38BDF8` sobre fondo claro daba
> ~2:1 de contraste. En tema claro se usa `#0369A1` para texto/acciones y
> `#0284C7` para el anillo de foco.

Estados: hover (mezcla de `--surface-2`), focus-visible (`outline: 2px solid
var(--focus-ring); outline-offset: 2px`), active (`translateY(1px)` solo si no
hay `prefers-reduced-motion`), disabled (opacidad 55 % + `cursor: not-allowed`).

## Tipografía

- UI: `Inter, 'Segoe UI', system-ui, -apple-system, sans-serif` (sin carga de
  fuentes externas para no penalizar rendimiento ni privacidad).
- Timer: misma familia, peso 600, `font-variant-numeric: tabular-nums`,
  tamaño `clamp(4rem, 15vw, 10rem)`, `line-height: 1`.
- Jerarquía: timer, título de modo (`1.125rem`), cuerpo (`0.95rem`), nota (`0.8rem`).

## Layout (mobile-first)

```
┌──────────────────────────────────────┐
│              Pomodoro                │  ← marca discreta
│   [Enfoque] [Descanso corto] [Largo] │  ← tablist
│                                      │
│              25:00                   │  ← timer (aria-hidden)
│           En pausa · 0 hoy           │  ← estado
│                                      │
│   (   Iniciar   )   ( Reiniciar )    │  ← controles
│                                      │
│  Espacio: iniciar/pausar · R: …      │  ← ayuda de atajos
│   [Ajustes] [Historial] [Atajos]     │  ← acciones secundarias
└──────────────────────────────────────┘
```

- Ajustes e Historial se abren en un diálogo lateral (drawer a la derecha en
  escritorio; hoja a pantalla completa en móvil).
- Escala de espaciado: 4, 8, 12, 16, 24, 32, 48 px.

## Componentes

| Componente        | Archivo                                  | Responsabilidad                                       |
| ----------------- | ---------------------------------------- | ----------------------------------------------------- |
| `App`             | `src/App.tsx`                            | Orquesta estado, feedback, tema y diálogos            |
| `ModeTabs`        | `features/timer/ModeTabs.tsx`            | Tablist de modos con navegación por flechas           |
| `TimerDisplay`    | `features/timer/TimerDisplay.tsx`        | Dígitos del timer (`aria-hidden`) y estado            |
| `Controls`        | `features/timer/Controls.tsx`            | Iniciar/Pausar/Reanudar y Reiniciar                   |
| `SettingsDialog`  | `features/settings/SettingsDialog.tsx`   | Duraciones, sonido, auto-inicio, tema, notificaciones |
| `HistoryList`     | `features/history/HistoryList.tsx`       | Últimas 20 sesiones de enfoque                        |
| `ShortcutsDialog` | `features/shortcuts/ShortcutsDialog.tsx` | Ayuda de atajos y toggle                              |
| `Dialog`          | `components/Dialog.tsx`                  | Diálogo accesible con foco atrapado y Esc             |

## Accesibilidad

- Contraste: verificado por cálculo para los tokens de ambos temas (herramienta
  recomendada: axe DevTools / WebAIM Contrast Checker).
- Foco: `outline` de 2 px en `--focus-ring` con `offset` de 2 px; nunca se elimina.
- Reduced motion: transiciones y animaciones desactivadas con
  `@media (prefers-reduced-motion: reduce)`.
- Región de anuncios: `role="status" aria-live="polite"` separada del timer.
- Banner de finalización: `role="status"`.
- Sin animaciones de rebote ni parpadeos.
