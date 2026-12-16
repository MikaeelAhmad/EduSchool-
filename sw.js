// EduSchool service worker: lets the app open without internet.
// It never stores database traffic (supabase.co). Scores are kept by the app itself, on the phone.
const V = 'eduschool-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(V)
      .then((c) => c.addAll(CORE).then(() => c.add(LIB).catch(() => {})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.hostname.endsWith('supabase.co')) return;            // never touch the database
  if (r.mode === 'navigate') {                               // page: newest from the network, else the saved copy
    e.respondWith(
      fetch(r).then((x) => { const cp = x.clone(); caches.open(V).then((c) => c.put('index.html', cp)); return x; })
              .catch(() => caches.match('index.html'))
    );
    return;
  }
  const ok = u.origin === location.origin || u.hostname === 'cdn.jsdelivr.net' ||
             u.hostname.includes('cdnjs') || u.hostname.includes('fonts.g');
  if (!ok) return;
  e.respondWith(
    caches.match(r).then((m) => m || fetch(r).then((x) => {
      if (x && x.status === 200) { const cp = x.clone(); caches.open(V).then((c) => c.put(r, cp)); }
      return x;
    }).catch(() => m))
  );
});
