import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import type { Plugin, ResolvedConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { buildServiceWorker } from './pwa/sw-template';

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

/** Lista recursiva de archivos de `dir`, con rutas POSIX relativas a `root`. */
function listFiles(dir: string, root: string = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(full, root);
    return [relative(root, full).split('\\').join('/')];
  });
}

/**
 * Escribe `dist/sw.js` al terminar el build con la lista de recursos publicados
 * y un hash de su contenido: cada deploy invalida la caché anterior.
 */
function serviceWorkerPlugin(): Plugin {
  let resolved: ResolvedConfig;

  return {
    name: 'pomodoro-service-worker',
    apply: 'build',
    configResolved(config) {
      resolved = config;
    },
    closeBundle() {
      const outDir = resolve(resolved.root, resolved.build.outDir);
      const files = listFiles(outDir).filter(
        (file) => file !== 'sw.js' && !file.endsWith('.map') && !file.endsWith('.nojekyll'),
      );

      const hash = createHash('sha256');
      for (const file of files) {
        hash.update(file);
        hash.update(readFileSync(join(outDir, file)));
      }

      const version = hash.digest('hex').slice(0, 10);
      const swPath = join(outDir, 'sw.js');
      writeFileSync(
        swPath,
        buildServiceWorker({
          version,
          precache: files.map((file) => resolved.base + file),
          offlineUrl: `${resolved.base}index.html`,
        }),
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), serviceWorkerPlugin()],
  base: resolveBase(process.env),
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: false,
  },
});
