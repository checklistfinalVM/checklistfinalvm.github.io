/* Service worker: guarda o app no aparelho para abrir sem internet. */
const CACHE = "checklist-v10"; // troque o número ao publicar uma nova versão
const FILES = [
  "./", "./index.html", "./manifest.webmanifest", "./config.js",
  "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png",
  "./vendor/pdf.min.js", "./vendor/pdf.worker.min.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Com internet: busca sempre a versão mais nova (e guarda para o offline).
// Sem internet: usa o que está guardado no aparelho.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      try {
        const res = await fetch(req, { cache: "no-store" });
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      } catch (_) {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === "navigate") return (await cache.match("./index.html")) || Response.error();
        return Response.error();
      }
    })
  );
});
