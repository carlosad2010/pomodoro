# Retrospectiva

## Qué funcionó

- **Documentar antes de codear.** Convertir el brief en `requirements.md`,
  `architecture.md` y `AGENTS.md` eliminó decisiones improvisadas: duraciones por
  defecto, flujo de descansos, comportamiento en recarga y reglas de atajos quedaron
  fijadas antes de la primera línea de código.
- **Reducer puro con `now` inyectado.** Hizo que toda la lógica del temporizador
  (transiciones, auto-inicio, expiración con la pestaña cerrada, cambio de ajustes)
  fuera testeable con números, sin relojes reales ni esperas.
- **Tests de integración con fake timers.** Encontraron un bug real que la revisión
  manual no vio: `RESET` no recogía la nueva duración si los ajustes cambiaban con el
  timer en marcha.
- **`completionNonce`.** Un solo mecanismo dispara historial, sonido, banner y
  notificación exactamente una vez, incluso con StrictMode.
- **Verificación real en navegador.** Lighthouse mobile (96/100/100/100) y emulación
  CDP a 320 y 375 px confirmaron que no hay scroll horizontal.
- **Accesibilidad como parte del diseño.** Tablist APG, foco atrapado con retorno,
  `aria-live` separado del timer visible y atajos que respetan botones enfocados.

## Qué no funcionó

- **La primera captura "móvil" parecía rota.** Chrome headless en Windows imponía un
  ancho mínimo de ventana (~500 px); se perdió tiempo interpretándolo como overflow
  hasta comprobarlo con emulación CDP.
- **Prettier reformateó el documento original del taller** al ejecutar `npm run format`
  sobre todo el repo. El contenido quedó intacto, pero no era la intención; ya está en
  `.prettierignore`.
- **Tests lentos por el entorno jsdom.** La suite corre en ~45–60 s por el arranque de
  los workers, aunque los tests en sí tardan pocos segundos.
- **Notificaciones del sistema y vibración no verificables aquí.** Dependen de permisos
  y APIs que jsdom/headless no simulan fielmente; quedan probadas solo por código y
  con el banner como fallback verificado.
- **El primer despliegue en GitHub Pages no funcionó.** Pages estaba configurado como
  "Deploy from a branch → main / root", así que servía el `index.html` de desarrollo
  (`/src/main.tsx`) y el workflow fallaba en `actions/configure-pages` por no estar el
  sitio configurado para GitHub Actions. Se corrigió con base dinámica (`/pomodoro/`),
  `.nojekyll`, script `build:pages` y validación del build sirviéndolo bajo `/pomodoro/`;
  el cambio de origen en Settings es manual.

## Qué haría distinto

- Añadir `vitest-axe` o `axe-core` a los tests para tener una pasada automática de
  accesibilidad en CI, no solo en Lighthouse.
- Incorporar Playwright para un e2e real de teclado y foco en navegador.
- Separar `npm run format` (solo `src`) de formatear documentación.
- Inicializar git antes de ejecutar herramientas de formato para detectar cambios
  accidentales en archivos ajenos.

## Aprendizajes sobre trabajar con el agente

- Pedir **análisis antes de código** y responder las preguntas de decisión (stack,
  estilo, alcance) permitió que la implementación no tuviera retrabajos de arquitectura.
- **Una tarea por paso con criterios verificables** y comandos de verificación
  (`lint`, `test`, `build`) mantuvo el repo siempre verde.
- Revisar críticamente la salida del agente encontró problemas que ni el brief ni los
  tests cubrían: contraste del acento en tema claro, violación WCAG 2.1.4 de los atajos
  y el significado de "silencio".
- Las herramientas de verificación (Lighthouse, CDP, tests) son tan importantes como
  el prompt: sin ellas, el bug de `RESET` y el falso overflow habrían pasado.

## Próximos pasos

- Publicar en producción (Vercel, Cloudflare Pages o GitHub Pages con el workflow ya
  incluido) y pegar la URL en el README.
- Prueba manual con NVDA/VoiceOver y en un móvil real (Android e iOS).
- Añadir `vitest-axe` y un e2e con Playwright si el taller continúa.
- La PWA (instalación, offline, aviso de nueva versión) ya está implementada; quedan como
  opcionales la sincronización entre pestañas con el evento `storage`, la exportación del
  historial y, si se quiere publicar en tiendas, envolver el build con Capacitor.
