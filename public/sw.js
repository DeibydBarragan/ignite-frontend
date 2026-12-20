// Solo recursos estáticos de Ignite. Nunca guardar sesiones, HTML del panel ni datos de los bots.
const prefix = "ignite-static-";
const version = new URL(self.location.href).searchParams.get("v") || "local";
const name = prefix + version;
const assets = ["/offline.html", "/ignite.svg", "/ignite-180.png", "/ignite-192.png", "/ignite-512.png"];
const offline = assets[0];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll(assets)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("message", event => {
  if (event.data === "ACTIVAR") event.waitUntil(self.skipWaiting());
});

async function staticAsset(request) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && !response.redirected && /immutable/i.test(response.headers.get("cache-control") || "") &&
      !/private|no-store/i.test(response.headers.get("cache-control") || "")) {
    try {
      const copy = response.clone();
      const keys = await cache.keys();
      if (keys.length < 80) await cache.put(request, copy);
    } catch { /* La cuota local no debe interrumpir la navegación. */ }
  }
  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("authorization")) return;
  if (request.mode === "navigate" && url.pathname === "/" && !url.search) {
    event.respondWith(fetch(request).catch(async () => (await caches.open(name)).match(offline)));
  } else if (!url.search && (assets.includes(url.pathname) ||
    (url.pathname.startsWith("/_next/static/") && /\.(?:woff2|css|js)$/.test(url.pathname)))) {
    event.respondWith(staticAsset(request));
  }
});
