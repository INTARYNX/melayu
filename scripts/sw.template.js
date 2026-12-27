// Écrit par scripts/build.mjs à partir de scripts/sw.template.js : ne pas modifier sw.js.
// Rend le site utilisable hors ligne : la coquille est mise en cache d'avance, le reste (sons, images, pages lues) à la première visite.
const VERSION = '__VERSION__';
const CACHE = 'melayu-' + VERSION, MEDIA = 'melayu-media';      // les sons et images survivent aux nouvelles versions
const SHELL = __SHELL__;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('melayu-') && k !== CACHE && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const keep = async (name, req, res) => { if (res.ok && res.status === 200) (await caches.open(name)).put(req, res.clone()); return res; };

/** Un lecteur audio demande une plage d'octets : on la découpe dans le fichier complet (Safari l'exige). */
async function ranged(req, res) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m || res.status !== 200) return res;
  const all = await res.arrayBuffer(), from = +m[1], to = Math.min(m[2] ? +m[2] : Infinity, all.byteLength - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${all.byteLength}` } });
  return new Response(all.slice(from, to + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${all.byteLength}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
}
/** Sons et images : ce qui est en cache d'abord, rafraîchi en arrière-plan. */
async function media(e) {
  const key = e.request.url, hit = await caches.match(key);
  const net = fetch(key).then(res => keep(MEDIA, key, res));
  if (hit) e.waitUntil(net.catch(() => {}));
  return ranged(e.request, hit ? hit.clone() : await net);
}
/** Le reste : réseau d'abord, cache si le réseau manque ou se fige. */
async function fresh(req) {
  const cached = () => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true }));
  // reçue en entier avant de compter : une réponse figée au milieu d'un fichier bloquait la page pour toujours
  const net = fetch(req).then(async res => { await res.clone().arrayBuffer(); return keep(CACHE, req, res); });
  const late = new Promise(ok => setTimeout(ok, 2500)).then(cached).then(r => r || net);
  return Promise.race([net.catch(async () => (await cached()) || Response.error()), late]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(/\/(audio|assets|fonts|vendor)\/.*\.(mp3|webp|woff2)$/.test(u.pathname) ? media(e) : fresh(e.request));
});
