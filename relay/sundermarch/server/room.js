// A room: two seats, people watching, and the match once it runs. Everything that goes over the wire about a match is made here.
import { Match } from '../shared/sim.js'; import { Bot, SKILLS } from './bot.js'; import { SIDES, FACTIONS, FIELD, ORE, KEEP_ORE, KEEP_FOOD, POWER, FARM_FOOD, HAUL, FOCUS, SPOILS } from '../shared/data.js'; import { earned } from '../shared/talents.js';
const GRACE = 45, WORTH = { easy: 0.4, normal: 0.7, hard: 0.9, brutal: 1 }, r1 = (n) => Math.round(n * 10) / 10;
// How far a kind of soldier has been upgraded, as it shows on him: 0 to 3.
const rank = (p, id) => { const g = p.grades[id]; if (!g) return 0; let n = 0; for (const v of Object.values(g)) n += v; return n > 12 ? 3 : n > 6 ? 2 : n > 1 ? 1 : 0; };
export class Room {
  constructor(code, host, o, hooks) { this.code = code; this.hooks = hooks; this.open = o.open !== false; this.talents = o.talents !== false; this.seats = [null, null]; this.watch = new Set(); this.match = null; this.speed = 1; this.paused = false; this.made = Date.now(); this.idle = Date.now(); this.debt = 0; this.sit(host, 0); if (o.bot) this.bot(1, o.bot); }
  sit(c, i) { this.seats[i] = { c, name: c.name, faction: SIDES[i ? 1 : 0], ready: false, bot: null, token: c.token, left: 0 }; c.room = this; }
  bot(i, skill) { this.seats[i] = { c: null, name: `${SKILLS[skill]?.name || 'Normal'} AI`, faction: this.seats[i]?.faction || SIDES[Math.floor(Math.random() * 4)], ready: true, bot: SKILLS[skill] ? skill : 'normal', token: '', left: 0 }; }
  seatOf(c) { return this.seats.findIndex((s) => s && s.c === c); }
  everyone() { return [...this.seats.filter((s) => s?.c).map((s) => s.c), ...this.watch]; }
  tell(o) { const s = JSON.stringify(o); for (const c of this.everyone()) c.send(s); }
  info() { return { t: 'room', code: this.code, open: this.open, talents: this.talents, playing: !!this.match && !this.match.done, seats: this.seats.map((s) => s && { name: s.name, faction: s.faction, ready: s.ready, bot: s.bot }), watching: this.watch.size }; }
  show() { for (const c of this.everyone()) c.send(JSON.stringify({ ...this.info(), you: this.seatOf(c) })); }
  listed() { return { code: this.code, host: this.seats.find((s) => s && !s.bot)?.name || 'Nobody', n: this.seats.filter(Boolean).length, playing: !!this.match, minutes: this.match ? Math.floor(this.match.t / 60) : 0, sides: this.seats.map((s) => s && { name: s.name, faction: s.faction, bot: !!s.bot }), talents: this.talents }; }
  // ---- before the match
  act(c, m) {
    const i = this.seatOf(c), s = this.seats[i], host = i === 0;
    if (m.t === 'say') { const text = String(m.m || '').replace(/[\p{C}]/gu, '').slice(0, 160).trim(); if (text) this.tell({ t: 'say', from: c.name, seat: i, m: text }); return; }
    if (this.match) { if (i < 0) return; if (m.t === 'o') { const e = this.match.order(i, m.o); if (e) c.send(JSON.stringify({ t: 'no', m: e })); else this.dirty = true; } else if (m.t === 'speed' && this.alone()) { this.speed = [1, 2, 3].includes(m.v) ? m.v : 1; this.dirty = true; } else if (m.t === 'pause' && this.alone()) { this.paused = !!m.v; this.dirty = true; } return; }
    if (i < 0) { if (m.t === 'seat') { const e = this.seats.findIndex((q) => !q); if (e >= 0) { this.watch.delete(c); this.sit(c, e); this.show(); } } return; }
    if (m.t === 'faction' && SIDES.includes(m.v)) { if (m.bot && host && this.seats[1]?.bot) this.seats[1].faction = m.v; else { s.faction = m.v; s.ready = false; } }
    else if (m.t === 'ready') s.ready = !!m.v;
    else if (m.t === 'bot' && host) { if (!this.seats[1] || this.seats[1].bot) { if (m.v) this.bot(1, m.v); else this.seats[1] = null; } }
    else if (m.t === 'talents' && host) { this.talents = !!m.v; for (const q of this.seats) if (q && !q.bot) q.ready = false; }
    else if (m.t === 'open' && host) this.open = !!m.v;
    this.show(); if (this.seats.every((q) => q && q.ready)) this.start();
  }
  alone() { return this.seats.filter((s) => s && !s.bot).length === 1; }
  start(seed = Math.floor(Math.random() * 1e9)) {
    this.match = new Match({ seed, players: this.seats.map((s) => ({ name: s.name, faction: s.faction, talents: this.talents && s.c ? s.c.profile.talents : [] })) }); this.bots = this.seats.map((s, i) => (s.bot ? new Bot(this.match, i, s.bot) : null)); this.debt = 0; this.speed = 1; this.paused = false; this.was = ''; for (const c of this.everyone()) this.begin(c);
  }
  begin(c) { const m = this.match; c.send(JSON.stringify({ t: 'start', you: this.seatOf(c), seed: m.seed, alone: this.alone(), players: m.players.map((p) => ({ name: p.name, faction: p.faction, bot: !!this.seats[p.i]?.bot })) })); c.send(this.state(this.seatOf(c))); }
  // ---- while it runs
  step(dt) {
    const m = this.match; if (!m || m.done) return; for (const [i, s] of this.seats.entries()) if (s && !s.c && !s.bot && !m.over) { s.left += dt; if (s.left > GRACE) { s.bot = 'normal'; this.bots[i] = new Bot(m, i, 'normal'); this.tell({ t: 'say', from: '', seat: -1, m: `${s.name} did not come back. An AI commander has taken over.` }); } }
    if (this.paused) { if (this.dirty) this.states(); return; } this.debt = Math.min(1, this.debt + dt * this.speed); let ev = [], ran = false;
    while (this.debt >= 0.1 - 1e-9) { this.debt -= 0.1; ran = true; m.tick(); for (const b of this.bots) if (b && !m.over) b.tick(); if (m.events.length) ev = ev.concat(m.events); if (m.over && m.sack <= 0) { this.finish(ev); return; } }
    if (!ran) { if (this.dirty) this.states(); return; }
    if (ev.length) this.tell({ t: 'e', e: ev.map((e) => e.map((v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v))) }); const snap = this.snap(); for (const c of this.everyone()) c.bytes(snap); this.count = (this.count || 0) + 1; if (this.dirty || this.count % 4 === 0) this.states();
  }
  states() { this.dirty = false; for (const c of this.everyone()) c.send(this.state(this.seatOf(c))); }
  // 1, how many soldiers (2 bytes), step (4 bytes), then 12 bytes a soldier; how many haulers (1 byte), then 9 bytes each
  snap() {
    const m = this.match, U = m.units, H = m.players.flatMap((p) => p.haulers.map((h) => [p, h])), b = Buffer.alloc(8 + U.length * 12 + H.length * 9), fx = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 300))); let o = 7; b[0] = 1; b.writeUInt16LE(U.length, 1); b.writeUInt32LE(m.step, 3);
    for (const u of U) { b.writeUInt16LE(u.id & 65535, o); b[o + 2] = u.d.n; b[o + 3] = u.p | (u.moving ? 2 : 0) | (m.step - u.act < 4 ? 4 : 0) | (u.out ? 8 : 0) | (u.slow > m.t ? 16 : 0) | (u.boost > 1 ? 32 : 0) | (u.rot > m.t ? 64 : 0) | (u.stun > m.t ? 128 : 0); b.writeInt16LE(fx(u.x), o + 4); b.writeInt16LE(fx(u.z), o + 6); b[o + 8] = Math.max(1, Math.round((255 * u.hp) / u.max)); b[o + 9] = Math.round(((u.face / 6.283185) % 1 + 1) * 256) & 255; b[o + 10] = u.risen ? 1 : 0; b[o + 11] = (u.ward > 0 && u.wardTo > m.t ? 1 : 0) | (u.curse > m.t ? 2 : 0) | (m.hid(u) ? 4 : 0) | (rank(m.players[u.p], u.d.id) << 3); o += 12; }
    b[o++] = H.length; for (const [p, h] of H) { const k = h.st === 1 ? h.t / HAUL.dig : h.st === 3 ? h.t / HAUL.drop : Math.min(1, h.s / (h.st ? h.way.back : h.way.out).len); b[o] = p.i; b.writeUInt16LE(h.id & 65535, o + 1); b[o + 3] = h.b.tier | (h.spot << 4); b.writeInt16LE(fx(m.x(p, h.at[0])), o + 4); b.writeInt16LE(fx(h.at[1]), o + 6); b[o + 8] = h.st | (Math.min(63, Math.floor(k * 63)) << 2); o += 9; } // the last byte: what it is doing, and how far along
    return b;
  }
  state(i) {
    const m = this.match, pc = (b) => (b.need ? Math.round((100 * b.work) / b.need) : -1), o = { t: 's', tm: r1(m.t),sp: this.speed, pa: this.paused, over: m.over ? m.over.winner : -1, p: m.players.map((p) => ({ keep: p.keep, wall: [p.wall.tier, Math.round(p.wall.hp), p.wall.max, pc(p.wall)], b: p.buildings.map((b) => [b.id, b.what, b.tier, b.plot, pc(b), b.burnt ? 1 : 0]), tw: p.towers.map((t) => (t ? [t.kind, t.tier, pc(t)] : 0)), army: Math.round(m.units.reduce((a, u) => a + (u.p === p.i ? (u.worth * u.hp) / u.max : 0), 0)) })) };
    const p = m.players[i]; if (!p) return JSON.stringify(o); let ore = KEEP_ORE[p.keep - 1] * (p.focus === p.buildings[0].id ? FOCUS : 1), food = KEEP_FOOD[p.keep - 1] * (p.focus === p.buildings[0].id ? FOCUS : 1); for (const b of p.buildings) if (b.what === 'farm' && b.tier) food += FARM_FOOD[b.tier - 1] * (p.focus === b.id ? FOCUS : 1); for (const h of p.haulers) if (h.all) ore += (HAUL.load[h.b.tier - 1] / h.all) * (p.focus === h.b.id ? FOCUS : 1);
    o.me = { ore: Math.floor(p.ore), food: Math.floor(p.food), pow: Math.floor(p.power), oreRate: r1(ore * (1 + (p.mods.ore || 0)) + (p.spoils || 0)), foodRate: r1(food * (1 + (p.mods.food || 0)) + (p.spoils || 0) * SPOILS.food), spoils: r1(p.spoils || 0), powRate: r1(POWER[p.keep - 1] * (1 + (p.mods.power || 0))), used: Math.ceil(m.used(p)), cap: p.cap, focus: p.focus, studies: p.studies, grades: Object.fromEntries(Object.entries(p.grades).map(([k, g]) => [k, ['armor', 'health', 'damage', 'speed'].map((w) => g[w] || 0)])), forge: Object.fromEntries(p.buildings.filter((b) => b.forge).map((b) => [b.id, [b.forge.unit, b.forge.what, pc(b.forge)]])), study: Object.fromEntries(Object.entries(p.study).filter(([, s]) => s).map(([k, s]) => [k, [s.what, pc(s)]])), cool: p.cool.map((c) => Math.max(0, r1(c - m.t))), cast: [0, 1, 2].map((k) => m.castPrice(p, k)), train: Object.fromEntries(p.buildings.filter((b) => b.line?.length).map((b) => [b.id, [b.line[0].unit, b.line[0].on ? Math.round((100 * b.prog) / (p.f.units.find((u) => u.id === b.line[0].unit).time)) : -1, b.line[0].on ? '' : b.wait || '', b.line.map((q) => q.unit)]])), up: Object.fromEntries(p.buildings.filter((b) => b.tier && b.tier < 4 && !b.need).map((b) => [b.id, m.upPrice(p, b)])), towerUp: p.towers.map((t) => (t && !t.need && t.tier < 4 ? m.towerPrice(p, t.kind, t.tier + 1)[0] : 0)) }; return JSON.stringify(o);
  }
  finish(ev = []) {
    const m = this.match, w = m.over.winner; m.done = true; if (ev.length) this.tell({ t: 'e', e: ev }); const stats = m.players.map((p) => ({ name: p.name, faction: p.faction, trained: p.stats.trained, killed: p.stats.killed, ore: Math.round(p.stats.ore), casts: p.stats.casts, keep: p.keep }));
    this.seats.forEach((s, i) => { if (!s?.c) return; const foe = this.seats[1 - i], won = i === w, got = earned(m.over.t, won, foe?.bot ? WORTH[foe.bot] : 1), p = s.c.profile; if (m.over.t >= 180) { p.points += got; p.minutes = Math.round((p.minutes + m.over.t / 60) * 10) / 10; if (won) p.wins++; else p.losses++; } s.c.send(JSON.stringify({ t: 'over', winner: w, why: m.over.why, you: i, time: Math.round(m.over.t), stats, got })); this.hooks.profile(s.c); }); for (const c of this.watch) c.send(JSON.stringify({ t: 'over', winner: w, why: m.over.why, you: -1, time: Math.round(m.over.t), stats, got: 0 }));
    this.match = null; this.bots = null; this.idle = Date.now(); this.seats = this.seats.map((s) => (s && !s.c && !(s.bot && !s.token) ? null : s)); for (const s of this.seats) if (s && !s.bot) s.ready = false; if (!this.seats[0] && this.seats[1]?.c) this.seats = [this.seats[1], null]; this.show();
  }
  // ---- coming and going
  gone(c, meant) {
    this.watch.delete(c); c.room = null; const i = this.seatOf(c); if (i < 0) { this.show(); return; } const s = this.seats[i]; if (this.match && !this.match.done) { s.c = null; s.left = 0; if (meant) { if (!this.match.over) { this.match.end(1 - i, 'left'); this.tell({ t: 'say', from: '', seat: -1, m: `${s.name} gave up the city.` }); } s.token = 'x'; } else this.tell({ t: 'say', from: '', seat: -1, m: `${s.name} lost the connection. Their place is kept for ${GRACE} seconds.` }); return; }
    this.seats[i] = null; if (i === 0 && this.seats[1] && !this.seats[1].bot) { this.seats = [this.seats[1], null]; } this.show();
  }
  back(c, i) { const s = this.seats[i]; s.c = c; s.left = 0; c.room = this; this.begin(c); this.tell({ t: 'say', from: '', seat: -1, m: `${s.name} is back.` }); }
  people() { return this.everyone().length + this.seats.filter((s) => s && !s.c && !s.bot && this.match && s.token !== 'x').length; }
}
