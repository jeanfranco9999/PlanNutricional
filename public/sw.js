// Service worker: hace que la app funcione sin conexión (ej. en el gimnasio).
// - Navegación (index.html): red primero, caché si no hay conexión → siempre la última versión.
// - Resto (JS/CSS con hash, íconos): caché primero y se actualiza en segundo plano.
// Subí VERSION si cambiás esta estrategia; los archivos con hash no lo necesitan.
const VERSION = "v2";
const CACHE = `plannut-${VERSION}`;
const PRECACHE = ["./", "./manifest.webmanifest", "./icon.svg", "./icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("plannut-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => { caches.open(CACHE).then((c) => c.put("./", res.clone())); return res; })
        .catch(() => caches.match("./")),
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      const red = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => cached);
      return cached || red;
    }),
  );
});
