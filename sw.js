/* Generation Album - service worker. Keeps the app shell so it opens like an app.
   NEVER caches the Google Script API or photos: family data is always fresh. Bump VERSION after each website update. */
const VERSION = 'ga-v38';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* ---------- DrivePlayer streaming: the video element asks  <site>/__dv/<driveId>.mp4?g=..&t=..&a=..  with Range headers; every range is
   read from Google Drive through the Gallery script (action vRead). So the video starts after the FIRST part and seeking works. ---------- */
const DV_PART = 4 * 1024 * 1024, dvAhead = new Map();
function dvB64(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function dvRead(api, q, id, start, len) {
  const key = id + '|' + start + '|' + len;
  if (dvAhead.has(key)) { const p = dvAhead.get(key); dvAhead.delete(key); return p; }
  return fetch(api, { method: 'POST', body: JSON.stringify({ action: 'vRead', token: q.t, gid: q.g, uid: q.u, id: id, start: start, len: len }) })
    .then(r => r.json()).then(j => { if (!j.ok) throw new Error(j.error || 'read failed'); return { bytes: j.data ? dvB64(j.data) : new Uint8Array(0), total: j.total, mime: j.mime }; });
}
async function dvServe(req, url) {
  try {
    const p = url.searchParams, q = { t: p.get('t') || '', g: p.get('g') || '', u: p.get('u') || '' }, api = p.get('a') || '';
    const id = decodeURIComponent((url.pathname.split('/__dv/')[1] || '').replace(/\.\w+$/, ''));
    if (!api || !id) return new Response('bad request', { status: 400 });
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
    let start = m && m[1] ? Number(m[1]) : 0, len = DV_PART;
    if (m && m[1] && m[2]) len = Math.min(DV_PART, Number(m[2]) - start + 1);
    if (m && !m[1] && m[2]) {                                                   // "the last N bytes": needs the file size first
      const probe = await dvRead(api, q, id, 0, 1); start = Math.max(0, probe.total - Number(m[2])); len = Math.min(DV_PART, probe.total - start);
    }
    const r = await dvRead(api, q, id, start, len);
    if (!r.bytes.length) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + r.total } });
    const end = start + r.bytes.length - 1;
    if (end + 1 < r.total) {                                                    // read the next part already while the player plays this one
      const nk = id + '|' + (end + 1) + '|' + DV_PART; if (dvAhead.size > 6) dvAhead.delete(dvAhead.keys().next().value);
      const np = dvRead(api, q, id, end + 1, DV_PART); np.catch(function () { dvAhead.delete(nk); }); dvAhead.set(nk, np);
    }
    return new Response(r.bytes, { status: 206, headers: { 'Content-Type': r.mime || 'video/mp4', 'Content-Range': 'bytes ' + start + '-' + end + '/' + r.total,
      'Content-Length': String(r.bytes.length), 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' } });
  } catch (err) { return new Response(String(err && err.message || err), { status: 502 }); }
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.indexOf('/__dv/') !== -1) { e.respondWith(dvServe(req, url)); return; }
  if (req.method !== 'GET' || url.origin !== location.origin) return;          // API, Drive photos, fonts: straight to the network
  e.respondWith(
    fetch(req).then(res => {                                                    // network first, so updates show at once
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});
