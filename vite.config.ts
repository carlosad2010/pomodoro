import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/**
 * Base pública de los assets:
 * - `VITE_BASE` si está definida (p. ej. "/" para dominio propio o "/mi-repo/").
 * - En GitHub Actions se deduce del repositorio: "/<repo>/" para project sites
 *   (https://<usuario>.github.io/<repo>/) y "/" para sitios de usuario (<usuario>.github.io).
 * - En local, "./" para que `npm run preview` funcione en cualquier ruta.
 */
function resolveBase(env: NodeJS.ProcessEnv): string {
  const explicit = env.VITE_BASE?.trim();
  if (explicit) return explicit.endsWith('/') ? explicit : `${explicit}/`;
  const repo = env.GITHUB_REPOSITORY?.split('/')[1];
  if (repo) return repo.toLowerCase().endsWith('.github.io') ? '/' : `/${repo}/`;
  return './';
}

export default defineConfig({
  plugins: [react()],
  base: resolveBase(process.env),
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: false,
  },
});
