// Service worker de Lanterne : l'appli et son contenu fonctionnent sans connexion.
// - Fichiers de l'appli (liste et version dans sw-files.js, généré par npm run build) :
//   mis en cache à l'installation, servis depuis le cache.
// - Sons (audio/…) : mis en cache à la première écoute, ou tous d'un coup depuis les
//   Réglages ; ce cache survit aux mises à jour de l'appli.
importScripts('sw-files.js');

const { version, files } = self.LANTERNE;
const APP = 'lanterne-app-' + version;
const AUDIO = 'lanterne-audio';
const base = self.registration.scope;
const abs = f => new URL(f, base).href;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(APP);
    await c.addAll(files.map(f => new Request(abs(f), { cache: 'reload' })));
    // nouvelle version : elle remplace l'ancienne tout de suite (la page se recharge d'elle-même ;
    // la progression, gardée dans localStorage, n'est pas touchée)
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lanterne-app-') && k !== APP) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
  if (e.data === 'version' && e.source) e.source.postMessage({ version });
});

/** Réponse partielle (206) pour les lecteurs audio qui demandent une plage d'octets. */
async function ranged(req, res) {
  const range = req.headers.get('range');
  if (!range || res.status !== 200) return res;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return res;
  const buf = await res.arrayBuffer(), len = buf.byteLength;
  let start = m[1] === '' ? Math.max(0, len - Number(m[2])) : Number(m[1]);
  let end = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), len - 1) : len - 1;
  if (start >= len || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${len}` } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${len}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}

async function audio(req) {
  const c = await caches.open(AUDIO);
  let res = await c.match(req.url);
  if (!res) {
    res = await fetch(req.url);   // sans en-tête Range : on garde le fichier entier
    if (res.ok && res.status === 200) await c.put(req.url, res.clone());
  }
  return ranged(req, res);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(base)) return;
  const path = req.url.slice(base.length);
  if (req.mode === 'navigate' && /^(index\.html)?(\?.*)?(#.*)?$/.test(path)) {
    e.respondWith(caches.match(abs('index.html'), { cacheName: APP }).then(r => r || fetch(req)));
    return;
  }
  if (path.startsWith('audio/')) { e.respondWith(audio(req)); return; }
  e.respondWith(caches.match(req, { cacheName: APP, ignoreSearch: true }).then(r => r || fetch(req)));
});
