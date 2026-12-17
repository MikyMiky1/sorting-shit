/* sorting shit · offline shell
   Network first: while the visitor is online they always get the current
   build, so a deploy is never hidden behind an old cache. The cache is only
   the fallback for when the network is gone. Bump CACHE whenever the file
   list changes. */
const CACHE = 'datalab-v31';
const FILES = [
  './', './index.html', './styles.css', './sheet.css', './data.js', './viz.js', './questions.js',
  './sound.js', './motion.js', './ragdoll.js', './three3d.js', './cppsub.js', './autograder.js', './labs.js', './app.js', './favicon.svg',
  './manifest.json',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fresh(request) {
  return fetch(request).then(res => {
    if (res && res.ok && res.type === 'basic') {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(request, copy)).catch(() => {});
    }
    return res;
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fresh(req).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fresh(req).catch(() => caches.match(req)));
});
