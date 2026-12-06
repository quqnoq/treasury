const CACHE = 'treasury-v8';
const SHELL = [
  './', 'index.html', 'style.css',
  'app.js', 'nav.js', 'explorer/dcr.js', 'home.js', 'cloud.js', 'firebase.js',
  'explorer/explorer.html',
  'data/classes.csv', 'data/id_publik.csv', 'data/ledger.csv',
  'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(new Request(u, { cache: 'reload' }))))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r, { cache: 'no-cache' })
      .then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('index.html')))
  );
});
