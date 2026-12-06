// Service worker: funciona offline, mas sempre tenta a rede primeiro,
// então editar cartas.js aparece assim que houver internet.
const CACHE = "taro-v4";
const ARQUIVOS = ["./", "index.html", "style.css", "cartas.js", "logic.js", "arte.js", "app.js", "animacoes.css", "atmosfera.css", "dialogo.css", "dialogo.js", "ficha.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // /api/ fica de fora: resposta de servidor não pode vir do cache.
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  e.respondWith(
    // "no-cache" ignora o cache HTTP do navegador (o GitHub Pages guarda ~10 min), senão cartas.js velho voltaria.
    // ponytail: 3 s de espera; sinal ruim na mesa cai no cache em vez de travar a abertura
    Promise.race([
      fetch(req, { cache: "no-cache" }),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3000)),
    ])
      .then((res) => {
        if (res.ok) {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((r) => r || (req.mode === "navigate" ? caches.match("index.html") : Response.error()))
      )
  );
});
