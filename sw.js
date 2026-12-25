/* Anel Mágico — versão off-line.
   Com internet: busca sempre a versão mais nova do site e guarda uma cópia.
   Sem internet (ou se a rede demorar demais): abre a cópia guardada. */
const CACHE = 'anel-magico-v1';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const WAIT = 5000;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('anel-magico-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const page = req.mode === 'navigate';
  const key = page ? './' : req;
  const saved = function () { return caches.match(key, { ignoreSearch: true }); };
  const net = fetch(page ? req.url : req, { cache: 'no-cache' }).then(function (r) {
    if (!r.ok || r.redirected) return r;
    const copy = r.clone();
    return caches.open(CACHE).then(function (c) { return c.put(key, copy); }).catch(function () {}).then(function () { return r; });
  });
  e.waitUntil(net.catch(function () {}));
  const late = new Promise(function (ok) { setTimeout(ok, WAIT); }).then(saved).then(function (r) { return r || net; });
  e.respondWith(Promise.race([net, late]).then(function (r) {
    return r.ok ? r : saved().then(function (s) { return s || r; });
  }, function () {
    return saved().then(function (s) { return s || Response.error(); });
  }));
});
