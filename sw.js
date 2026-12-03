// Modo offline do Pixel & PIB: busca na rede primeiro e guarda uma cópia; sem internet, usa a cópia.
// Só mexe nos caches com prefixo "pixel-e-pib-". Nunca toca em localStorage nem em caches de outros apps.
const V = "pixel-e-pib-v1";
const ARQ = ["./", "index.html", "logica.js", "seguranca.js", "arte.js", "mundo.js", "micro.js", "roteiro.js", "jogo.js", "fontes/pixelify.woff2", "manifest.webmanifest", "icon.svg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(ARQ))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("pixel-e-pib-") && x !== V).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  const pag = r.mode === "navigate";
  e.respondWith(fetch(pag ? new Request(r.url, { cache: "no-store" }) : r).then(res => {
    if (res.ok) { const c = res.clone(); caches.open(V).then(ch => ch.put(pag ? "index.html" : r, c)); }
    return res;
  }).catch(() => caches.match(pag ? "index.html" : r).then(m => m || caches.match("index.html"))));
});
