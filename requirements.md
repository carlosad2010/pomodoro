# Requisitos — Pomodoro Timer

## Visión

Una app Pomodoro minimalista, accesible y rápida que permita concentrarse en una
tarea sin ruido visual, funcionando igual en escritorio y móvil, y que conserve
ajustes e historial entre visitas.

## Alcance

- Aplicación web estática (SPA de una sola pantalla).
- Sin cuentas, backend, sincronización entre dispositivos ni PWA/offline.
- Idioma de la interfaz: español.

## Requisitos funcionales

| ID    | Requisito                                               | Prioridad | Criterio de aceptación                                                                                                                                                  |
| ----- | ------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF-01 | Iniciar, pausar, reanudar y reiniciar el temporizador   | Must      | Operable con teclado; el estado (en marcha, en pausa) es visible y se anuncia.                                                                                          |
| RF-02 | Alternar entre Enfoque, Descanso corto y Descanso largo | Must      | Cambio sin recargar; al cambiar de modo el temporizador vuelve a idle con la duración del modo.                                                                         |
| RF-03 | Configurar duraciones y frecuencia del descanso largo   | Must      | Campos numéricos validados; persistencia en `localStorage`; valores por defecto 25/5/15 y descanso largo cada 4 enfoques.                                               |
| RF-04 | Sonido al finalizar una sesión                          | Must      | Solo suena al completar (no al pausar), tras un gesto previo del usuario; respeta mute/volumen; si el audio falla se usa banner visual.                                 |
| RF-05 | Registrar sesiones de enfoque completadas               | Should    | Historial persistente con fecha y duración; se muestran las últimas 20.                                                                                                 |
| RF-06 | Aviso visual y del sistema al finalizar                 | Should    | Siempre aparece un banner in-app; si hay permiso de Notification y la pestaña está oculta, se muestra notificación del sistema.                                         |
| RF-07 | Tema claro/oscuro/sistema                               | Could     | Persistente; por defecto sigue `prefers-color-scheme`.                                                                                                                  |
| RF-08 | Atajos de teclado                                       | Could     | Espacio = iniciar/pausar, R = reiniciar, ? = ayuda; no se disparan al escribir ni con un control enfocado; se pueden desactivar.                                        |
| RF-09 | Historial de sesiones con fecha y duración              | Could     | Lista de las últimas 20 con fecha local y duración en minutos; se puede vaciar.                                                                                         |
| RF-10 | Máquina de estados de sesiones                          | Must      | Enfoque → descanso corto; cada 4.º enfoque → descanso largo; descanso → enfoque. Auto-inicio desactivado por defecto.                                                   |
| RF-11 | Supervivencia a recarga                                 | Must      | Si se recarga durante una sesión, el tiempo restante se recalcula con `endsAt`; si expiró mientras la pestaña estaba cerrada, se registra una sola vez como completada. |
| RF-12 | Cambio de ajustes durante una sesión                    | Must      | Si el temporizador está corriendo o en pausa, las duraciones nuevas se aplican a la siguiente sesión; en idle se aplican de inmediato.                                  |

## Requisitos no funcionales

| ID     | Requisito                  | Criterio                                                                                                    |
| ------ | -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| RNF-01 | Responsive                 | Usable de 320 px a 1440 px+ sin scroll horizontal.                                                          |
| RNF-02 | Accesibilidad WCAG 2.1 AA  | Contraste ≥ 4.5:1 (texto) y ≥ 3:1 (UI), foco visible, teclado completo, ARIA correcto, sin trampas de foco. |
| RNF-03 | Rendimiento                | Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 90.                     |
| RNF-04 | Modularidad                | Lógica de negocio en funciones puras; componentes y hooks separados por feature.                            |
| RNF-05 | Mantenibilidad             | ESLint + Prettier sin errores; sin código muerto ni `console.log`.                                          |
| RNF-06 | Compatibilidad             | Últimas 2 versiones de Chrome, Firefox, Safari y Edge.                                                      |
| RNF-07 | Dependencias mínimas       | Solo React, Vite y tooling de desarrollo/test; cualquier otra se justifica en el README.                    |
| RNF-08 | Despliegue                 | URL pública con HTTPS y build reproducible.                                                                 |
| RNF-09 | Precisión del temporizador | Basado en `endsAt` (epoch) y recalculado; sin drift por `setInterval` throttled en background.              |

## Accesibilidad

- [x] Todos los controles alcanzables y operables con teclado.
- [x] Foco visible y restaurado al cerrar diálogos.
- [x] Temporizador visual `aria-hidden`; anuncios de estado en región `aria-live="polite"`.
- [x] Botones con texto visible o `aria-label`.
- [x] Sonido con mute/volumen y sin autoplay antes de un gesto.
- [x] Contraste ≥ 4.5:1 / ≥ 3:1 verificado en ambos temas.
- [x] Respeta `prefers-reduced-motion`.
- [x] Formularios con `label` asociado y validación con `min`/`max`.
- [x] Atajos de un solo carácter desactivables (WCAG 2.1.4).

## Fuera de alcance

- Cuentas de usuario y sincronización en la nube.
- PWA, modo offline y notificaciones push.
- Multi-pestaña coordinada (dos pestañas pueden tener timers independientes).
- Internacionalización de la interfaz.
- Backend, analítica o cookies de terceros.
