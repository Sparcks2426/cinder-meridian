// The match server. Runs on Render for play over the internet, and on a player's own PC for practice without a connection.
// PORT, SM_KEY (signs players' progress; keep it the same for ever), SM_LOCAL=1 (this PC only)
import http from 'node:http'; import crypto from 'node:crypto'; import { WebSocketServer } from 'ws'; import { VERSION } from '../shared/data.js'; import { Room } from './room.js'; import { Profiles } from './profile.js';
const LOCAL = process.env.SM_LOCAL === '1', PORT = +(process.env.PORT ?? 8450), KEY = process.env.SM_KEY || (LOCAL ? 'this-pc-only' : ''); if (!KEY || (!LOCAL && KEY.length < 24)) { console.error('SM_KEY must be set to a long secret, or players would lose their progress.'); process.exit(1); }
const MOST = { rooms: LOCAL ? 4 : 30, people: LOCAL ? 8 : 120, each: 8 }, profiles = new Profiles(KEY), rooms = new Map(), clean = (s, n) => String(s ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, n);
const from = (q) => (process.env.RENDER && String(q.headers['x-forwarded-for'] || '').split(',').pop().trim()) || q.socket.remoteAddress;
const server = http.createServer((q, r) => { const say = (c, o) => r.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)); if (q.method !== 'GET') return say(405, {}); if (q.url === '/healthz') return say(200, { ok: true }); if (q.url === '/version.json') return say(200, { game: 'sundermarch', version: VERSION, playing: wss.clients.size }); say(404, {}); });
// The game names the address it dials as where it comes from. Web pages on other sites name their own, and are turned away.
const bare = (s) => String(s || '').toLowerCase().replace(/^https?:\/\//, '').replace(/:\d+$/, ''), ours = (q) => !q.headers.origin || bare(q.headers.origin) === '127.0.0.1' || bare(q.headers.origin) === bare(q.headers.host);
const wss = new WebSocketServer({ server, maxPayload: 8192, perMessageDeflate: false, verifyClient: ({ req }) => ours(req) && wss.clients.size < MOST.people && [...wss.clients].filter((c) => c.at === from(req)).length < MOST.each });
const code = () => { for (;;) { const c = Array.from(crypto.randomBytes(4), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 24]).join(''); if (!rooms.has(c)) return c; } };
const list = () => ({ t: 'rooms', rooms: [...rooms.values()].filter((r) => r.open && r.people() && !r.seats.every((s) => !s || s.bot)).map((r) => r.listed()).slice(0, 30), online: wss.clients.size });
const hooks = { profile: (c) => c.send(JSON.stringify({ t: 'profile', p: profiles.view(c.profile) })) };
wss.on('connection', (w, q) => {
  w.at = from(q); w.alive = true; w.on('pong', () => { w.alive = true; }); w.on('error', () => w.terminate()); const c = { name: 'Commander', token: crypto.randomBytes(12).toString('base64url'), profile: null, room: null, left: 60, send: (s) => { if (w.readyState === 1) { if (w.bufferedAmount > 2e6) return w.terminate(); w.send(s); } }, bytes: (b) => { if (w.readyState === 1 && w.bufferedAmount < 262144) w.send(b); } }; w.c = c; const no = (m) => c.send(JSON.stringify({ t: 'no', m }));
  w.on('message', (d, bin) => {
    if (bin || c.left-- <= 0) return; let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object' || Array.isArray(m)) return;
    try {
      if (m.t === 'hello') { if (m.v !== VERSION) { c.send(JSON.stringify({ t: 'old', version: VERSION })); return; } c.name = clean(m.name, 18) || 'Commander'; if (!c.profile) c.profile = profiles.read(m.note);
        c.send(JSON.stringify({ t: 'welcome', version: VERSION, token: c.token })); hooks.profile(c); if (typeof m.token === 'string' && m.token.length > 10) for (const r of rooms.values()) { const i = r.seats.findIndex((s) => s && !s.c && s.token === m.token); if (i >= 0 && r.match && !r.match.done) { r.seats[i].token = c.token; if (r.seats[i].bot) { r.seats[i].bot = null; r.bots[i] = null; } r.back(c, i); return; } } c.send(JSON.stringify(list())); return; }
      if (!c.profile) return no('Say hello first.');
      if (m.t === 'rooms') return c.send(JSON.stringify(list()));
      if (m.t === 'learn') { if (c.room?.match) return no('Talents are chosen between matches.'); const e = profiles.learn(c.profile, String(m.id)); if (e) no(e); return hooks.profile(c); }
      if (m.t === 'forget') { if (c.room?.match) return no('Talents are chosen between matches.'); c.profile.talents = []; return hooks.profile(c); }
      if (m.t === 'make') { if (c.room) return no('Leave the room you are in first.'); if (rooms.size >= MOST.rooms) return no('The server is full. Try again in a few minutes.'); const r = new Room(code(), c, { open: m.open, bot: m.bot, talents: m.talents }, hooks); rooms.set(r.code, r); return r.show(); }
      if (m.t === 'join') { if (c.room) return no('Leave the room you are in first.'); const r = rooms.get(clean(m.code, 4).toUpperCase()); if (!r) return no('That room has closed.'); const i = r.match || m.watch ? -1 : r.seats.findIndex((s) => !s); if (i >= 0) r.sit(c, i); else { if (r.watch.size >= 8) return no('Too many people are watching already.'); r.watch.add(c); c.room = r; if (r.match) r.begin(c); } return r.show(); }
      if (m.t === 'leave') { const r = c.room; if (r) r.gone(c, true); return c.send(JSON.stringify(list())); }
      if (c.room) c.room.act(c, m);
    } catch (e) { console.error('message failed', m.t, e); no('That did not work.'); }
  });
  w.on('close', () => c.room?.gone(c, false));
});
let was = process.hrtime.bigint(); setInterval(() => { const now = process.hrtime.bigint(), dt = Math.min(0.5, Number(now - was) / 1e9); was = now; for (const [k, r] of rooms) { try { r.step(dt); } catch (e) { console.error('room failed', k, e); r.tell({ t: 'no', m: 'This match stopped because of a fault on the server.' }); for (const c of r.everyone()) c.room = null; rooms.delete(k); continue; } if (!r.people()) rooms.delete(k); } }, 50);
setInterval(() => { for (const w of wss.clients) w.c.left = 60; }, 1000); setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 15000);
process.on('SIGTERM', () => { for (const w of wss.clients) { w.c.send(JSON.stringify({ t: 'no', m: 'The server is being updated. Matches stop now.' })); w.close(1012); } setTimeout(() => process.exit(0), 500); }); if (LOCAL) process.stdin.on('end', () => process.exit(0)).resume();
server.on('error', (e) => { console.error(e.message); process.exit(3); }); server.listen(PORT, LOCAL ? '127.0.0.1' : '0.0.0.0', () => console.log('ready ' + server.address().port));
