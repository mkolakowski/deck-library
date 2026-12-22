/* Offline support. No version number to bump: pages update themselves.
   - Pages, styles, scripts: answered from the cache at once, then refreshed. If one's content changed, open pages are told ("updated").
   - Decks and binder plans (decks/, binders/): network first, so a new deck shows straight away; the cache is the fallback.
   - Card pictures: kept once seen, newest 400. Scryfall lookups: network first, last 80 kept.
   - Scryfall's POST batches are never cached here; the pages keep those in localStorage. */
const SHELL = 'shell-1', DATA = 'data-1', PICS = 'pics-1', LOOK = 'look-1', KEEP = [SHELL, DATA, PICS, LOOK];
const FILES = ['index.html', 'cheatsheet.html', 'binders.html', 'app.css', 'app.js', 'ref.js', 'manifest.webmanifest',
  'fonts/inter.woff2', 'fonts/barlow-condensed-500.woff2', 'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  'cheatsheets/commander-cheat-sheet-1.webp', 'cheatsheets/commander-cheat-sheet-2.webp', 'cheatsheets/keyword-cheat-sheet-1.webp', 'cheatsheets/keyword-cheat-sheet-2.webp',
  'cheatsheets/commander-cheat-sheet.pdf', 'cheatsheets/keyword-cheat-sheet.pdf'];
const BASE = new URL('./', self.location).href;
const fresh = u => fetch(u, {cache: 'no-cache'});

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(SHELL);
  await Promise.all(FILES.map(async f => { const r = await fresh(BASE + f); if (!r.ok) throw new Error(f); await c.put(BASE + f, r); }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (!KEEP.includes(k)) await caches.delete(k);
  await self.clients.claim();
  decks().catch(() => {});
})()));

/* Every deck list, guide and binder plan, about half a megabyte, so all of them open offline. */
async function decks(){
  const c = await caches.open(DATA), get = async p => { const r = await fresh(BASE + p); if (r.ok) await c.put(BASE + p, r.clone()); return r; };
  const list = await (await get('decks/manifest.json')).json();
  const want = ['binders/star-trek.json', 'binders/star-trek-xxl.json', ...list.flatMap(d => ['decks/' + encodeURIComponent(d.file), 'decks/guides/' + encodeURIComponent(d.id) + '.json'])];
  while (want.length) await Promise.all(want.splice(0, 6).map(p => get(p).catch(() => {})));
}

let told = 0;
async function tell(){ if (told) return; told = setTimeout(async () => { told = 0; for (const c of await self.clients.matchAll({type: 'window'})) c.postMessage('updated'); }, 900); }
const mark = r => r.headers.get('etag') || r.headers.get('last-modified') || '';

/* GitHub Pages builds ETags from publish time and size, and every publish touches every file, so a changed ETag
   only means "maybe". The bytes decide: a publish that only adds a deck leaves the app files as they were. */
const tag = r => mark(r).replace(/^W\//, '');
async function same(a, b){
  const [x, y] = await Promise.all([a.arrayBuffer(), b.arrayBuffer()]);
  if (x.byteLength !== y.byteLength) return false;
  const p = new Uint8Array(x), q = new Uint8Array(y);
  for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return false;
  return true;
}
async function shell(e, url){
  const c = await caches.open(SHELL), old = await c.match(url);
  const next = fresh(url).then(async r => {
    if (!r.ok) return r;
    const prev = old && tag(old) && tag(r) && tag(old) !== tag(r) ? await c.match(url) : null;
    const changed = prev && !(await same(prev, r.clone()));
    await c.put(url, r.clone());
    if (changed) tell();
    return r;
  });
  if (!old) return next;
  e.waitUntil(next.catch(() => {})); return old;
}
async function netFirst(req, name, wait, max){
  const c = await caches.open(name), old = await c.match(req);
  const net = fetch(req).then(async r => { if (r.ok){ await c.put(req, r.clone()); if (max) trim(c, max); } return r; });
  if (!old) return net;
  const slow = new Promise(res => setTimeout(() => res(null), wait));
  const r = await Promise.race([net.catch(() => null), slow]);
  return r && (r.ok || r.status === 404) ? r : old;
}
async function trim(c, max){ const k = await c.keys(); for (const old of k.slice(0, Math.max(0, k.length - max))) await c.delete(old); }
async function picture(req){
  const c = await caches.open(PICS), old = await c.match(req.url); if (old) return old;
  let r; try { r = await fetch(req.url, {mode: 'cors', credentials: 'omit'}); } catch(e){ return fetch(req); }
  if (r.ok){ await c.put(req.url, r.clone()); if (Math.random() < .1) trim(c, 400); }
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin && u.href.startsWith(BASE)){
    let p = u.pathname.slice(new URL(BASE).pathname.length); if (!p) p = 'index.html';
    if (FILES.includes(p)) e.respondWith(shell(e, BASE + p));
    else if (p.startsWith('decks/') || p.startsWith('binders/')) e.respondWith(netFirst(new Request(BASE + p, {cache: 'no-cache'}), DATA, 2500));
  }
  else if (u.hostname === 'cards.scryfall.io') e.respondWith(picture(req));
  else if (u.hostname === 'api.scryfall.com') e.respondWith(netFirst(req, LOOK, 5000, 80));
});
