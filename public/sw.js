const CACHE_NAME = "entre-nosotros-v3";
const APP_ROOT = new URL("./", self.location.href);
const APP_SHELL = [
  APP_ROOT.href,
  new URL("manifest.webmanifest", APP_ROOT).href,
  new URL("favicon.svg", APP_ROOT).href,
  new URL("icons/icon-180.png", APP_ROOT).href,
  new URL("icons/icon-192.png", APP_ROOT).href,
  new URL("icons/icon-512.png", APP_ROOT).href,
  new URL("images/moon-background.avif", APP_ROOT).href,
  new URL("images/cat-male-kimono.svg", APP_ROOT).href,
  new URL("images/cat-female-kimono.svg", APP_ROOT).href,
  new URL("images/japanese-waves.svg", APP_ROOT).href
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);

    const response = await fetch(APP_ROOT.href);
    if (!response.ok) throw new Error(`No se pudo guardar la página inicial: ${response.status}`);
    const html = await response.text();
    const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:css|js))"/g)]
      .map(match => new URL(match[1], APP_ROOT).href);
    if (!assets.length) throw new Error("No se encontraron los archivos de la aplicación para guardar.");
    await cache.addAll(assets);
    await cache.put(APP_ROOT.href, new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter(name => name.startsWith("entre-nosotros-") && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const requestUrl = new URL(event.request.url);
  if (event.request.method !== "GET" ||
      requestUrl.origin !== self.location.origin ||
      !requestUrl.href.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (event.request.mode === "navigate") {
      try {
        const response = await fetch(event.request);
        if (response.ok) await cache.put(event.request, response.clone());
        return response;
      } catch (error) {
        const offlinePage = await cache.match(event.request, { ignoreVary: true }) ||
          await cache.match(APP_ROOT.href, { ignoreVary: true });
        if (offlinePage) return offlinePage;
        throw error;
      }
    }

    const cachedResponse = await cache.match(event.request, { ignoreVary: true });
    if (cachedResponse) return cachedResponse;
    const response = await fetch(event.request);
    if (response.ok) await cache.put(event.request, response.clone());
    return response;
  })());
});
