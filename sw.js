/* Abre sempre a cópia guardada (rápido e sem internet) e atualiza-a por trás:
   uma versão nova aparece na abertura seguinte, ou logo, se se tocar no aviso.
   Os pedidos do aviso levam "?" e vão sempre à internet. */
const PREFIXO = 'oficina-';
const CACHE = PREFIXO + 'v1';
const FICHEIROS = ['manifest.webmanifest', 'icone/icon-180.png', 'icone/icon-512.png', 'icone/favicon-32.png'];

self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.add(new Request('./', { cache: 'reload' }));
    await Promise.all(FICHEIROS.map((f) => c.add(f).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIXO) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  if (req.mode !== 'navigate' && new URL(req.url).search) return;
  const chave = req.mode === 'navigate' ? self.registration.scope : req.url;
  const rede = fetch(chave, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(chave, r.clone());
    return r;
  });
  ev.waitUntil(rede.catch(() => {}));
  ev.respondWith(caches.open(CACHE).then((c) => c.match(chave)).then((g) => g || rede));
});
