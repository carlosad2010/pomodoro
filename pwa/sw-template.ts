export interface ServiceWorkerConfig {
  /** Hash del contenido publicado; cambia en cada deploy y renueva la caché. */
  version: string;
  /** Rutas (con la base pública ya aplicada) que se guardan al instalar. */
  precache: string[];
  /** Documento que se sirve cuando no hay red. */
  offlineUrl: string;
}

/**
 * Genera el código del service worker. Se escribe en `dist/sw.js` al compilar,
 * así que no vive como archivo estático: la lista de recursos y el nombre de la
 * caché se calculan con el build real.
 *
 * Estrategia: precarga del shell + cache-first para los assets con hash
 * (inmutables) y network-first para las navegaciones, con el documento cacheado
 * como respaldo offline.
 */
export function buildServiceWorker({ version, precache, offlineUrl }: ServiceWorkerConfig): string {
  return `/* Generado por vite.config.ts a partir de pwa/sw-template.ts. No editar a mano. */
'use strict';

var CACHE_NAME = 'pomodoro-${version}';
var OFFLINE_URL = ${JSON.stringify(offlineUrl)};
var PRECACHE_URLS = ${JSON.stringify(precache, null, 2)};

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(function (cache) {
        return cache.addAll(PRECACHE_URLS);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key !== CACHE_NAME;
            })
            .map(function (key) {
              return caches.delete(key);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navegaciones: red primero para recibir la versión nueva; caché si no hay red.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response.ok) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(OFFLINE_URL, copy);
            });
          }
          return response;
        })
        .catch(function () {
          return caches.match(OFFLINE_URL).then(function (cached) {
            return cached || Response.error();
          });
        })
    );
    return;
  }

  // Assets: caché primero (los nombres llevan hash, así que no cambian).
  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response.ok && response.type === 'basic') {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      });
    })
  );
});
`;
}
