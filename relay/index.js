// The meeting place for Cinder Meridian. A host's game keeps one link here and says which rooms it has open; friends see the list and
// are connected through to that host. Matches run on the host's PC: this only passes bytes along, keeps nothing and writes no names down.
import http from 'node:http'; import crypto from 'node:crypto'; import { WebSocketServer } from 'ws'; import { pass, stop } from './second.js';
const MOST = { hosts: 40, perAddress: 12, links: 300, friends: 6, late: 4 << 20 }, hosts = new Map(), waiting = new Map(), id = (n = 9) => crypto.randomBytes(n).toString('base64url');
const str = (s, n) => String(s ?? '').replace(/[\p{C}]/gu, '').slice(0, n), int = (n, top) => Math.max(0, Math.min(top, Math.trunc(+n) || 0));
// Render puts the visitor's address last in this list; anything before it could be made up.
const from = (q) => (process.env.RENDER && String(q.headers['x-forwarded-for'] || '').split(',').pop().trim()) || q.socket.remoteAddress;
const map = (m) => (m && Number.isInteger(m.seed) && m.seed >= 0 && m.seed < 1e9 && ['course', 'size', 'biome', 'difficulty'].every((k) => /^[a-z]{1,9}$/.test(m[k])) ? { course: m.course, size: m.size, biome: m.biome, difficulty: m.difficulty, seed: m.seed } : undefined);
const rooms = (l) => (Array.isArray(l) ? l : []).slice(0, 4).filter((r) => r && /^[A-Z0-9]{4}$/.test(r.code)).map((r) => ({ code: r.code, host: str(r.host, 18), mode: ['versus', 'hearth', 'raid'].includes(r.mode) ? r.mode : 'versus', n: int(r.n, 12), max: int(r.max, 12), playing: !!r.playing, map: map(r.map) }));
const server = http.createServer((q, r) => {
  const say = (c, o) => r.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o));
  if (q.method !== 'GET') return say(405, {}); if (q.url === '/health') return say(200, { ok: true }); if (q.url === '/matches') return say(200, { cm: 1, hosts: [...hosts.values()].filter((h) => h.version).map((h) => ({ id: h.id, version: h.version, build: h.build, rooms: h.rooms })) }); say(404, {});
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 1 << 20, perMessageDeflate: false, verifyClient: ({ req }) => !req.headers.origin && wss.clients.size < MOST.links && [...wss.clients].filter((c) => c.at === from(req)).length < MOST.perAddress });
// These three are Cinder Meridian's; any other connection is for Sundermarch.
server.on('upgrade', (q, sock, head) => { const p = q.url.split('?')[0]; if (p !== '/host' && p !== '/join' && p !== '/carry') return pass(q, sock, head); wss.handleUpgrade(q, sock, head, (w) => wss.emit('connection', w, q)); });
// Two ends that belong together: what one sends goes to the other, and when one goes, so does the other. A side that falls far behind is dropped.
function join(a, b) {
  for (const [x, y] of [[a, b], [b, a]]) { x.on('message', (d, bin) => { if (!bin || y.readyState !== 1) return; if (y.bufferedAmount > MOST.late) return y.terminate(); y.send(d, { binary: true }); }); x.on('close', () => y.close()); }
  a.held?.forEach((d) => b.send(d, { binary: true })); a.held = null;
}
wss.on('connection', (w, q) => {
  w.at = from(q); w.alive = true; w.on('pong', () => { w.alive = true; }); w.on('error', () => w.terminate()); const u = new URL(q.url, 'http://x'), a = u.pathname, key = u.searchParams.get('id') || '';
  if (a === '/host') {
    if (hosts.size >= MOST.hosts) return w.close(1013, 'full'); const h = { id: id(), w, rooms: [], version: '', build: 0, friends: 0 }; hosts.set(h.id, h); w.on('close', () => hosts.delete(h.id)); let left = 20; const t = setInterval(() => { left = 20; }, 10000); w.on('close', () => clearInterval(t));
    w.on('message', (d, bin) => { if (bin || d.length > 4000 || left-- <= 0) return; try { const m = JSON.parse(d); h.version = str(m.version, 12); h.build = int(m.build, 1e9); h.rooms = rooms(m.rooms); } catch {} }); return;
  }
  if (a === '/join') {
    const h = hosts.get(key); if (!h || h.friends >= MOST.friends) return w.close(1013, h ? 'full' : 'gone'); const c = id(18); h.friends++; w.held = []; let size = 0; const hold = (d, bin) => { if (bin && w.held && (size += d.length) < 65536) w.held.push(d); }; w.on('message', hold);
    const t = setTimeout(() => { waiting.delete(c); w.close(1013, 'no answer'); }, 10000); w.on('close', () => { h.friends--; clearTimeout(t); waiting.delete(c); }); waiting.set(c, { w, go: () => { clearTimeout(t); w.off('message', hold); } }); h.w.send(JSON.stringify({ t: 'call', id: c })); return;
  }
  if (a === '/carry') { const f = waiting.get(key); if (!f) return w.close(1008, 'gone'); waiting.delete(key); f.go(); return join(f.w, w); }
  w.close(1008, 'unknown');
});
setInterval(() => { for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); } }, 20000);
process.on('SIGTERM', () => { stop(); for (const c of wss.clients) c.close(1012); setTimeout(() => process.exit(0), 500); });
server.listen(process.env.PORT || 10000, '0.0.0.0', () => console.log('relay ready'));
