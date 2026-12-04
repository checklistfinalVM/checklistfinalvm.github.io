/* Service worker: guarda o app no aparelho para abrir sem internet. */
const CACHE = "checklist-v56"; // troque o número ao publicar uma nova versão
const FILES = [
  "./", "./index.html", "./manifest.webmanifest", "./config.js",
  "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png",
  "./vendor/pdf.min.js", "./vendor/pdf.worker.min.js",
  "./fonts/great-vibes.woff2", "./fonts/alex-brush.woff2", "./fonts/allura.woff2", "./fonts/dancing-script.woff2"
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

// Com internet: busca a versão mais nova (e guarda para o offline).
// Internet lenta (mais de 4s) ou sem internet: usa o que está guardado no aparelho.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req, { cache: "no-store" }).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; });
      net.catch(() => {});
      try {
        return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error("lento")), hit ? 4000 : 60000))]);
      } catch (_) {
        if (hit) return hit;
        if (req.mode === "navigate") return (await cache.match("./index.html")) || Response.error();
        return Response.error();
      }
    })
  );
});
