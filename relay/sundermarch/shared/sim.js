// One match. It knows the rules and nothing else: no network, no drawing. Player 0's city is on the left, player 1's on the right.
import { LINE, SPOILS, DT, FIELD, SACK, START, BREAKING, HITS, PLOTS, KEEP, ORE, YARD, SLOTS, BUILDINGS, KEEP_ORE, KEEP_FOOD, QUEUE, POWER, POWER_MAX, HAUL, FARM_FOOD, CAP, TRAIN, WALL, FOCUS, STUDIES, TRADE, EVEN, STAGE, UPGRADES, GRADE, TOWERS, TOWER_UP, TOWER_COST, TOWER_TIME, FACTIONS, UNITS, UNIT, unitOf, buildingName } from './data.js';
import { road, along } from './road.js';
import { modsOf } from './talents.js';
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HEAVY = new Set(['armour', 'siege']), PREY = new Set(['shooter', 'special', 'sniper', 'mage', 'priest', 'warlock', 'siege']), MAGIC = new Set(['special', 'mage', 'priest', 'warlock']);

export class Match {
  constructor({ seed = 1, players, maxTime = 40 * 60 }) {
    this.rnd = rng(seed); this.seed = seed; this.t = 0; this.step = 0; this.next = 1; this.units = []; this.dead = []; this.fields = []; this.later = []; this.events = []; this.early = []; this.busy = false; this.over = null; this.sack = 0; this.maxTime = maxTime;
    this.players = players.map((p, i) => this.city(p, i)); for (const p of this.players) this.tally(p);
  }
  city(p, i) {
    const m = { ...modsOf(p.talents || []) }, f = FACTIONS[p.faction]; for (const [k, v] of Object.entries(f.mods)) m[k] = (m[k] || 0) + v;
    const q = { i, dir: i ? -1 : 1, name: p.name, faction: p.faction, f, base: m, talents: p.talents || [], mods: {}, ore: START.ore + (m.startOre || 0), food: START.food + (m.startFood || 0), power: START.power + (m.startPower || 0), buildings: [], towers: Array(SLOTS.length).fill(null), studies: {}, study: {}, grades: {}, focus: 0, cool: [0, 0, 0],
      wall: { tier: 1, hp: 0, max: 0, work: 0, need: 0, hit: -99 }, haulers: [], stats: { trained: 0, lost: 0, killed: 0, ore: 0, food: 0, wallDmg: 0, casts: 0 }, hurry: {} };
    q.buildings.push({ id: this.next++, what: 'keep', tier: 1, plot: -1, u: KEEP.u, z: KEEP.z, work: 0, need: 0, line: [], prog: 0, on: true }); q.towers[2] = { id: this.next++, kind: 'guard', tier: 1, slot: 2, work: 0, need: 0, cd: 0 }; return q; // every wall starts with one tower
  }
  // ---- what a city is worth right now, worked out again whenever something in it changes
  tally(p) {
    const m = { ...p.base }; for (const [k, n] of Object.entries(p.studies)) { for (const [a, v] of Object.entries(STUDIES[k].per)) m[a] = (m[a] || 0) + v * n; if (k === 'banner' && n) for (const [a, v] of Object.entries(p.f.lore.per)) m[a] = (m[a] || 0) + v; }
    p.mods = m; p.keep = p.buildings.find((b) => b.what === 'keep').tier; let cap = CAP.base + CAP.keep[p.keep - 1] + (m.cap || 0); for (const b of p.buildings) if (b.what === 'farm' && b.tier) cap += CAP.farm[b.tier - 1]; p.cap = Math.min(CAP.most + (m.cap || 0), cap);
    const max = Math.round(WALL.hp[p.wall.tier - 1] * (1 + (m.wall || 0))); if (max !== p.wall.max) { p.wall.hp += max - p.wall.max; p.wall.max = max; }
    const free = () => { let s = 0; while (next.some((h) => h.spot === s) || p.haulers.some((h) => h.spot === s && want.some(([b, i]) => h.b === b && h.i === i))) s++; return s; }, next = [], want = p.buildings.filter((b) => b.what === 'refinery' && b.tier).flatMap((b) => Array.from({ length: HAUL.n[b.tier - 1] }, (_, i) => [b, i])); for (const [b, i] of want) { let h = p.haulers.find((q) => q.b === b && q.i === i); if (!h) { h = { id: this.next++, b, i, spot: free(), st: 0, s: 0, t: -i * 2.5 }; h.way = road(b.u, b.z, h.spot); h.at = h.way.out.P[0]; } next.push(h); } p.haulers = next;
  }
  used(p) { let n = 0; for (const u of this.units) if (u.p === p.i) n += u.cap; for (const b of p.buildings) if (b.line?.[0]?.on) n += UNIT[b.line[0].unit].cap; return n; }
  // The same with everyone who is still waiting to be trained.
  booked(p) { let n = this.used(p); for (const b of p.buildings) for (const q of b.line || []) if (!q.on) n += UNIT[q.unit].cap; return n; }
  x(p, u) { return -p.dir * (FIELD.half + u); }
  has(p, what, tier = 1) { return p.buildings.some((b) => b.what === what && b.tier >= tier); }
  best(p, what) { return p.buildings.reduce((a, b) => (b.what === what ? Math.max(a, b.tier) : a), 0); }
  // ---- prices
  price(p, cost, less = 0) { const k = 1 - less; return [Math.round(cost[0] * k), Math.round(cost[1] * k)]; }
  upPrice(p, b) { const T = BUILDINGS[b.what].tiers[b.tier]; return T && this.price(p, T.cost, p.mods.upCost); }
  unitPrice(p, u) { return this.price(p, u.cost, u.slot === 'champion' ? p.mods.champ : 0); }
  towerPrice(p, kind, tier) { return this.price(p, TOWERS[kind].cost.map((c) => c * TOWER_COST[tier - 1]), p.mods.towerCost); }
  castPrice(p, i) { return Math.round(p.f.casts[i].cost * (1 - (p.mods.castCost || 0))); }
  pay(p, c) { if (p.ore < c[0] || p.food < c[1]) return p.ore < c[0] ? 'Not enough ore.' : 'Not enough food.'; p.ore -= c[0]; p.food -= c[1]; return null; }
  // ---- what a player may ask for. Gives back the reason when it cannot be done.
  order(i, o) {
    const p = this.players[i]; if (!p || this.over || !o) return 'The match is over.'; const b = p.buildings.find((q) => q.id === o.id);
    switch (o.k) {
      case 'build': {
        const B = Object.hasOwn(BUILDINGS, o.what) && BUILDINGS[o.what]; if (!B || o.what === 'keep') return 'That cannot be built.'; if (!Number.isInteger(o.plot) || !PLOTS[o.plot]) return 'Pick an empty plot.'; if (p.buildings.some((q) => q.plot === o.plot)) return 'Something already stands there.';
        if (p.keep < B.need) return `Needs a tier ${B.need} ${buildingName(p.faction, 'keep')}.`; if (p.buildings.filter((q) => q.what === o.what).length >= B.max) return `You can have ${B.max} of these.`; const e = this.pay(p, B.tiers[0].cost); if (e) return e;
        const n = { id: this.next++, what: o.what, tier: 0, plot: o.plot, u: PLOTS[o.plot][0], z: PLOTS[o.plot][1], work: 0, need: B.tiers[0].time, line: [], prog: 0, on: true }; p.buildings.push(n); return null;
      }
      case 'up': {
        if (!b) return 'Pick a building.'; if (b.need) return 'It is still being built.'; if (b.tier >= 4) return 'It is already tier 4.'; if (b.what !== 'keep' && b.tier >= p.keep) return `Upgrade the ${buildingName(p.faction, 'keep')} first.`;
        const e = this.pay(p, this.upPrice(p, b)); if (e) return e; b.need = BUILDINGS[b.what].tiers[b.tier].time; b.work = 0; return null;
      }
      case 'forge': {
        if (!b) return 'Pick a building.'; const u = Object.hasOwn(UNIT, o.unit || '') && UNIT[o.unit]; if (!u || u.f !== p.faction || u.from !== b.what) return 'It cannot upgrade that.'; if (!Object.hasOwn(UPGRADES, o.what || '')) return 'Pick an upgrade.'; if (b.forge) return 'It is already working on an upgrade.'; if (p.buildings.some((q) => q.forge && q.forge.unit === u.id && q.forge.what === o.what)) return 'That is already being worked on.';
        const n = this.grade(p, u.id, o.what); if (n >= 4) return 'That is fully upgraded.'; if (b.tier <= n) return `Needs tier ${n + 1}.`; const e = this.pay(p, u.grade[n]); if (e) return e; b.forge = { unit: u.id, what: o.what, work: 0, need: GRADE.time[n] }; return null;
      }
      case 'sell': { if (!b || b.what === 'keep') return 'That stays.'; const T = BUILDINGS[b.what].tiers; let back = 0; for (let t = 0; t < b.tier + (b.need && !b.tier ? 1 : 0); t++) back += T[t].cost[0]; p.ore += Math.round(back * 0.5); for (const q of b.line || []) { p.ore += q.cost[0]; p.food += q.cost[1]; } if (p.focus === b.id) p.focus = 0; p.buildings.splice(p.buildings.indexOf(b), 1); this.tally(p); return null; }
      case 'train': {
        if (!b) return 'Pick a building.'; const u = Object.hasOwn(UNIT, o.unit || '') && UNIT[o.unit]; if (!u || u.f !== p.faction || u.from !== b.what) return 'It cannot train that.'; if (b.tier < u.need) return `Needs tier ${u.need}.`; if (b.line.length >= QUEUE) return `${QUEUE} are already waiting there.`;
        if (u.slot === 'champion' && (this.units.some((q) => q.p === i && q.d.slot === 'champion') || p.buildings.some((q) => q.line?.some((w) => w.unit === u.id)))) return 'You can have one champion at a time.'; const c = this.unitPrice(p, u), e = this.pay(p, c); if (e) return e; b.line.push({ unit: u.id, cost: c, n: this.next++, on: false }); return null;
      }
      case 'untrain': { // takes one out of the line again, for all it cost
        const q = b?.line?.[o.at]; if (!Number.isInteger(o.at) || !q) return 'Nobody is waiting there.'; p.ore += q.cost[0]; p.food += q.cost[1]; b.line.splice(o.at, 1); if (!o.at) b.prog = 0; return null;
      }
      case 'tower': {
        const T = Object.hasOwn(TOWERS, o.kind || '') && TOWERS[o.kind], s = o.slot; if (!Number.isInteger(s) || s < 0 || s >= SLOTS.length) return 'Pick a place on the wall.'; const now = p.towers[s];
        if (now) { if (now.need) return 'It is still being built.'; if (o.kind && o.kind !== now.kind) return 'Take the old tower down first.'; if (now.tier >= 4) return 'It is already tier 4.'; if (now.tier >= p.wall.tier) return 'Upgrade the wall first.'; const e = this.pay(p, this.towerPrice(p, now.kind, now.tier + 1)); if (e) return e; now.need = TOWER_TIME[now.tier]; now.work = 0; return null; }
        if (!T) return 'Pick a tower.'; const e = this.pay(p, this.towerPrice(p, o.kind, 1)); if (e) return e; p.towers[s] = { id: this.next++, kind: o.kind, tier: 0, slot: s, work: 0, need: TOWER_TIME[0], cd: 0 }; return null;
      }
      case 'untower': { const now = p.towers[o.slot]; if (!now) return 'Nothing stands there.'; let back = 0; for (let t = 1; t <= Math.max(1, now.tier); t++) back += this.towerPrice(p, now.kind, t)[0]; p.ore += Math.round(back * 0.5); p.towers[o.slot] = null; return null; }
      case 'wall': { const w = p.wall; if (w.need) return 'The wall is already being raised.'; if (w.tier >= 4) return 'It is already tier 4.'; if (w.tier >= p.keep) return `Upgrade the ${buildingName(p.faction, 'keep')} first.`; const e = this.pay(p, this.price(p, WALL.tiers[w.tier].cost, p.mods.upCost)); if (e) return e; w.need = WALL.tiers[w.tier].time; w.work = 0; return null; }
      case 'study': {
        const s = Object.hasOwn(STUDIES, o.what || '') && STUDIES[o.what]; if (!s) return 'Pick a study.'; const n = p.studies[o.what] || 0, t = this.best(p, s.at); if (n >= s.max) return 'That is fully studied.'; if (p.study[s.at]) return 'Something is already being studied there.'; if (t < s.need[n]) return `Needs a tier ${s.need[n]} ${buildingName(p.faction, s.at)}.`; const e = this.pay(p, s.cost[n]); if (e) return e; p.study[s.at] = { what: o.what, work: 0, need: s.time[n] }; return null;
      }
      case 'focus': { p.focus = o.id === -1 ? -1 : b ? b.id : 0; return null; } // -1 is the wall and its towers
      case 'trade': { const [a, b2] = o.give === 'food' ? ['food', 'ore'] : ['ore', 'food']; if (p[a] < TRADE.give) return `Not enough ${a}.`; p[a] -= TRADE.give; p[b2] += TRADE.get; return null; }
      case 'cast': return this.cast(p, o);
    }
    return 'Unknown order.';
  }
  grade(p, id, what) { return p.grades[id]?.[what] || 0; }
  // An upgrade is ready: everyone of that kind has it at once, on the field and in the yard.
  finish(p, f) {
    const g = (p.grades[f.unit] ??= {}), n = g[f.what] || 0, k = UPGRADES[f.what].per, r = (1 + k * (n + 1)) / (1 + k * n); g[f.what] = n + 1; this.say('graded', p.i, f.unit, f.what, n + 1);
    for (const u of this.units) { if (u.p !== p.i || u.d.id !== f.unit || u.hp <= 0) continue; if (f.what === 'armor') u.skin = 1 - k * (n + 1); if (f.what === 'health') { u.max *= r; u.hp *= r; } if (f.what === 'damage') { u.dmg *= r; u.magic *= r; u.gift *= r; } if (f.what === 'speed') { u.spd *= r; u.quick *= r; } }
  }

  cast(p, o) {
    const c = p.f.casts[o.i]; if (!c) return 'Pick a call-down.'; if (p.keep < c.keep) return `Needs a tier ${c.keep} ${buildingName(p.faction, 'keep')}.`; if (p.cool[o.i] > this.t) return 'It is not ready yet.'; const cost = this.castPrice(p, o.i); if (p.power < cost) return 'Not enough power.';
    if (!Number.isFinite(o.x) || !Number.isFinite(o.z)) return 'Point at the battlefield.'; const x = clamp(o.x, -FIELD.half, FIELD.half), z = clamp(o.z, -FIELD.wide, FIELD.wide), r = c.r * (1 + (p.mods.castR || 0)), m = p.mods; if (c.kind === 'call' && x * p.dir > FIELD.half * 0.55) return 'Too close to the enemy wall.';
    p.power -= cost; p.cool[o.i] = this.t + 8; p.stats.casts++; if (m.echo && this.rnd() < m.echo) p.power += cost / 2; this.say('cast', p.i, o.i, x, z, r);
    if (c.kind === 'heal') this.fields.push({ p: p.i, x, z, r, until: this.t + c.time, heal: c.amount * (1 + (m.castHeal || 0)), haste: c.haste });
    else if (c.kind === 'field') this.fields.push({ p: p.i, x, z, r, until: this.t + c.time, dps: c.amount * (1 + (m.castDmg || 0)), hit: c.hit, slow: c.slow });
    else if (c.kind === 'strike') for (let k = 0; k < c.hits; k++) { const a = this.rnd() * 6.283, d = Math.sqrt(this.rnd()) * r * 0.7, wide = c.push ? r : r * 0.55, hx = c.push ? x : x + Math.cos(a) * d, hz = c.push ? z : z + Math.sin(a) * d; this.later.push({ at: this.t + 0.9 + (k / c.hits) * c.time, f: () => { this.say('hit', hx, hz, wide); this.burst(p.i, hx, hz, wide, c.amount * (1 + (m.castDmg || 0)), c.hit, { push: c.push, air: 1, even: 1 }); } }); }
    else if (c.kind === 'rage') for (const u of this.units) { if (u.p === p.i) { u.rage = this.t + c.time; u.rageBy = c.amount; } }
    else if (c.kind === 'call') { for (const [id, n] of [[c.unit, c.n], [c.plus, c.m]]) for (let k = 0; k < n; k++) { const a = this.rnd() * 6.283, d = Math.sqrt(this.rnd()) * r, u = this.spawn(p, UNIT[id], x + Math.cos(a) * d, clamp(z + Math.sin(a) * d, -FIELD.wide, FIELD.wide)); u.out = true; u.cap = 0; u.stun = this.t + 1.6; } }
    else if (c.kind === 'raise') { let n = 0; for (const d of this.dead) if (n < c.n && !d.used && Math.hypot(d.x - x, d.z - z) < r) { d.used = true; n++; this.rise(p, d); } for (; n < Math.ceil(c.n / 2); n++) { const a = this.rnd() * 6.283; this.rise(p, { x: x + Math.cos(a) * 4, z: clamp(z + Math.sin(a) * 4, -FIELD.wide, FIELD.wide) }); } }
    return null;
  }
  say(...e) { (this.busy ? this.events : this.early).push(e); } // what an order causes between two steps is told with the next step
  // ---- soldiers
  // Where in the line the next soldier stands: evenly across it, whatever the order they come in. A bigger army draws up a wider line.
  place(p) { p.line = ((p.line || 0) + 0.618034) % 1; return (p.line * 2 - 1) * Math.min(FIELD.wide - LINE.edge, LINE.least + this.used(p) * LINE.each); }
  spawn(p, d, x, z) {
    const m = p.mods, even = EVEN[d.f][STAGE[d.slot]]; let hp = d.hp * even * (1 + (m.hp || 0)), dmg = d.dmg * even * (1 + (m.dmg || 0)); if (d.fly) { hp *= 1 + (m.air || 0); dmg *= 1 + (m.air || 0); } if (HEAVY.has(d.slot)) hp *= 1 + (m.heavy || 0); const magic = MAGIC.has(d.slot) ? 1 + (m.magic || 0) : 1; dmg *= magic; const g = (w) => 1 + this.grade(p, d.id, w) * UPGRADES[w].per, might = g('damage'), quick = g('speed'); hp *= g('health'); dmg *= might; if (d.slot === 'champion') hp *= 1 + (m.champ || 0);
    const u = { id: this.next++, p: p.i, d, x, z, hp, max: hp, dmg, spd: d.spd * (1 + (m.spd || 0)) * quick, quick, skin: 2 - g('armor'), range: d.range * (d.range > 3 ? 1 + (m.reach || 0) : 1), cap: d.half ? 0.5 * d.cap : d.cap, cd: this.rnd() * d.rate, seek: 0, foe: null, boost: 1, haste: 1, out: false, slow: 0, slowBy: 1, stun: 0, rage: 0, rageBy: 1, rot: 0, rotBy: 0, seen: 0, ward: 0, wardTo: 0, curse: 0, more: 1, weak: 1, pulse: d.pulse ? this.rnd() * d.pulse.every : 0, magic: magic * might, gift: magic * even * might, raise: d.raise || 0, face: p.dir > 0 ? 0 : 1, act: 0, worth: (d.cost[0] + d.cost[1]) / (d.pack || 1) };
    this.units.push(u); return u;
  }
  rise(p, d) { const u = this.spawn(p, unitOf('undead', 'line'), d.x, d.z); u.out = true; u.cap = 0; u.worth = 6; u.risen = true; u.hp *= 0.8; u.stun = this.t + 0.8; this.say('rise', u.id); return u; }
  hurt(u, n, by, hit) {
    if (u.hp <= 0) return; n *= HITS[hit][u.d.armour] * (u.curse > this.t ? u.more : 1) * u.skin; if (u.ward > 0 && u.wardTo > this.t) { const took = Math.min(u.ward, n); u.ward -= took; n -= took; if (n <= 0) return; } u.hp -= n; u.hurt = this.t; if (u.d.stalk) u.seen = Math.max(u.seen, this.t + 2.5); const a = by === undefined ? null : this.players[by]; if (u.hp > 0) return; const p = this.players[u.p], m = p.mods; p.stats.lost++; this.say('die', u.id, hit === 'blast' ? 1 : 0);
    if (a) { a.stats.killed++; a.ore += u.worth * (0.1 + (a.mods.bounty || 0)); }
    if (!u.d.fly) { const corpse = { x: u.x, z: u.z, at: this.t }; if (!u.risen && u.d.cap === 1 && m.rise && this.rnd() < m.rise) this.later.push({ at: this.t + 1.2, f: () => this.rise(p, corpse) }); else this.dead.push(corpse); }
  }
  burst(by, x, z, r, n, hit, { push, air, ground = 1, even, slow, rot, curse } = {}) {
    for (const u of this.units) { if (u.p === by || u.hp <= 0 || !u.out || (u.d.fly ? !air : !ground)) continue; const d = Math.hypot(u.x - x, u.z - z); if (d > r) continue; this.hurt(u, n * (even ? 1 : 1 - 0.5 * (d / r)), by, hit); if (push && !u.d.big) { u.x = clamp(u.x - this.players[u.p].dir * push * (u.cap > 2 ? 0.4 : 1), -FIELD.half + 1, FIELD.half - 1); u.stun = Math.max(u.stun, this.t + 0.8); } if (slow) this.mire(u, slow, 1.5); if (curse) this.hex(u, curse); if (rot) { u.rot = this.t + 4; u.rotBy = Math.max(u.rotBy * (u.rot > this.t ? 1 : 0), rot); u.rotOf = by; } }
  }
  // A curse on the great ones is only half as strong, and curses do not add up: the stronger one counts.
  hex(u, c) { const k = u.d.big ? 0.5 : 1, on = u.curse > this.t; u.more = Math.max(on ? u.more : 1, 1 + c.more * k); u.weak = Math.min(on ? u.weak : 1, 1 - c.weak * k); u.curse = this.t + c.time; }
  mire(u, k, s) { if (u.d.big) k = 1 - (1 - k) * 0.4; u.slowBy = this.t < u.slow ? Math.min(u.slowBy, k) : k; u.slow = Math.max(u.slow, this.t + s); }
  hitWall(i, n, hit, by) {
    const p = this.players[i], w = p.wall; if (w.hp <= 0) return; const late = this.t > BREAKING.at ? 1 + (Math.floor((this.t - BREAKING.at) / BREAKING.every) + 1) * BREAKING.more : 1; n *= HITS[hit].wall * (1 - WALL.armour[w.tier - 1]) * late; if (p.mods.stand && w.hp < w.max / 3) n *= 1 - p.mods.stand;
    w.hp -= n; w.hit = this.t; if (by !== undefined) this.players[by].stats.wallDmg += n; if (w.hp <= 0) { w.hp = 0; this.end(1 - i, 'wall'); }
  }
  end(winner, why) { if (this.over) return; this.over = { winner, why, t: this.t }; this.sack = SACK; this.fields = []; this.later = []; this.say('fall', 1 - winner); for (const b of this.players[1 - winner].buildings) b.line = []; }
  // Unseen: an assassin that has not struck or been struck for a while. Towers see it all the same, and so does whoever stands right beside it.
  hid(u) { return u.d.stalk && u.seen <= this.t; }
  // Closest thing it can hit. Fliers and ground soldiers alike count from where they are now.
  seek(u, far) {
    const s = u.d.slot, soft = s === 'assassin', aim = u.d.snipe, plain = !soft && !aim && s !== 'siege'; if (aim) return this.mark(u, far); let best = null, bd = far * far; for (const e of this.units) { if (e.p === u.p || e.hp <= 0 || !e.out || (e.d.fly && !u.d.air)) continue; const dx = e.x - u.x, dz = e.z - u.z; let d = dx * dx + dz * dz; if (d > 4.8 && this.hid(e)) continue; if (soft) d *= PREY.has(e.d.slot) ? 0.3 : e.d.armour === 'heavy' ? 2.5 : 1; else if (plain && e.d.slot === 'armour' && d < 81) d *= 0.4; if (e.d.slot === 'champion') d *= 0.8; if (u.d.slot === 'siege' && e.cap < 2) d *= 1.2; if (d < bd) { bd = d; best = e; } } return best;
  }
  // The dearest enemy a sniper can reach, or failing that the nearest one to walk towards.
  mark(u, far) { let best = null, bv = 0; for (const e of this.units) { if (e.p === u.p || e.hp <= 0 || !e.out || (e.d.fly && !u.d.air) || this.hid(e)) continue; const d = Math.hypot(e.x - u.x, e.z - u.z); if (d > far || d < u.d.min) continue; const v = d <= u.range ? 10 + e.worth * HITS[u.d.hit][e.d.armour] : 1 / d; if (v > bv) { bv = v; best = e; } } return best; }
  blow(u, foe) { // one attack by a soldier
    const d = u.d, m = this.players[u.p].mods, burn = m.burn && d.hit === 'blast' ? m.burn : 0; let n = u.dmg * u.boost; if (d.stalk) { if (this.hid(u)) { n *= d.stalk; this.say('stab', u.id, foe.id); } u.seen = this.t + 4.5; } const o = { air: d.air, slow: d.slow, curse: d.curse, rot: (d.rot || 0) + (burn ? (n * burn) / 4 : 0) }; u.act = this.step;
    const land = () => { const x = foe.x, z = foe.z; if (d.splash) this.burst(u.p, x, z, d.splash, n, d.hit, o); else if (foe.hp > 0) { this.hurt(foe, n, u.p, d.hit); if (d.slow) this.mire(foe, d.slow, 1.5); if (d.curse) this.hex(foe, d.curse); if (o.rot) { foe.rotBy = Math.max(foe.rot > this.t ? foe.rotBy : 0, o.rot); foe.rot = this.t + 4; foe.rotOf = u.p; } if (d.chain) this.hop(u.p, foe, n, d); } if (d.leech && u.hp > 0) u.hp = Math.min(u.max, u.hp + n * d.leech); };
    if (d.range > 3) { const far = Math.hypot(foe.x - u.x, foe.z - u.z); this.say('shot', u.id, foe.id, foe.x, foe.z); this.later.push({ at: this.t + far / (d.slot === 'siege' ? 16 : d.snipe ? 80 : 34), f: land }); } else { this.say('blow', u.id, foe.id); land(); }
  }
  // Lightning that jumps on, weaker each time.
  hop(by, foe, n, d) { let from = foe; const done = [foe]; for (let c = 0; c < d.chain; c++) { let e = null, bd = 25; for (const q of this.units) { if (q.p === by || q.hp <= 0 || !q.out || (q.d.fly && !d.air) || done.includes(q)) continue; const w = (q.x - from.x) ** 2 + (q.z - from.z) ** 2; if (w < bd) { bd = w; e = q; } } if (!e) return; n *= 0.7; this.say('jump', from.id, e.id); this.hurt(e, n, by, d.hit); if (d.slow) this.mire(e, d.slow, 1.5); done.push(e); from = e; } }
  // What a priest does for everyone round it. It waits until somebody needs it.
  bless(u, U) {
    const d = u.d.pulse, near = U.filter((q) => q.p === u.p && q.hp > 0 && q.out && Math.hypot(q.x - u.x, q.z - u.z) < d.r), hurt = near.some((q) => q.hp < q.max * 0.94), fight = near.some((q) => q.foe); if (!(d.heal && hurt) && !((d.ward || d.rage) && fight)) { u.pulse = 0.5; return; }
    for (const q of near) { const big = q.cap > 2 ? 1.6 : 1; if (d.heal) q.hp = Math.min(q.max, q.hp + d.heal * u.gift * big); if (d.ward) { q.ward = Math.max(q.wardTo > this.t ? q.ward : 0, d.ward * u.gift * big); q.wardTo = this.t + d.every + 1; } if (d.rage && !(q.rage > this.t && q.rageBy > d.rage)) { q.rage = this.t + d.every + 0.5; q.rageBy = d.rage; } }
    u.pulse = d.every; u.act = this.step; this.say('bless', u.id, d.r);
  }
  tick() { this.events = this.early; this.early = []; this.busy = true; this.advance(); this.busy = false; }
  advance() {
    this.t += DT; this.step++; if (this.sack > 0) { this.sack -= DT; this.raze(); return; } if (this.over) return;
    if (this.later.length) { const now = this.later.filter((l) => l.at <= this.t); if (now.length) { this.later = this.later.filter((l) => l.at > this.t); for (const l of now) l.f(); if (this.over) return; } }
    if (this.step % 20 === 0) this.dead = this.dead.filter((d) => !d.used && this.t - d.at < 14);
    for (const p of this.players) this.live(p);
    this.fight(); if (this.over) return;
    if (this.t >= this.maxTime) { const [a, b] = this.players.map((p) => p.wall.hp / p.wall.max); this.end(a === b ? (this.players[0].stats.killed >= this.players[1].stats.killed ? 0 : 1) : a > b ? 0 : 1, 'time'); }
  }
  // ---- one step of a city
  live(p) {
    const m = p.mods, k = p.keep - 1, eye = (id) => (p.focus === id ? FOCUS : 1), keep = p.buildings[0], ore0 = p.ore, food0 = p.food, first = Math.min(...p.buildings.map((b) => (b.line?.[0] && !b.line[0].on ? b.line[0].n : Infinity))); let grew = false; // room in the army goes to whoever was asked for first
    p.ore += KEEP_ORE[k] * (1 + (m.ore || 0)) * eye(keep.id) * DT; p.food += KEEP_FOOD[k] * (1 + (m.food || 0)) * eye(keep.id) * DT; p.power = Math.min(POWER_MAX + (m.powerMax || 0), p.power + POWER[k] * (1 + (m.power || 0)) * eye(keep.id) * DT);
    for (const b of p.buildings) {
      const w = eye(b.id); if (b.need) { b.work += DT * w * (1 + (m.build || 0)); if (b.work >= b.need) { b.need = b.work = 0; b.tier++; grew = true; this.say('built', p.i, b.id); } else if (!b.tier) continue; }
      if (b.forge) { b.forge.work += DT * w; if (b.forge.work >= b.forge.need) { this.finish(p, b.forge); b.forge = null; } }
      if (b.what === 'farm') p.food += FARM_FOOD[b.tier - 1] * (1 + (m.food || 0)) * w * DT;
      const q = b.line?.[0]; if (!q) continue; const u = UNIT[q.unit]; // one at a time, in the order they were asked for; whoever is trained walks straight out to the field
      if (!q.on) { b.wait = 'Army is full'; if (this.used(p) + u.cap > p.cap || q.n > first) continue; q.on = true; b.wait = ''; b.prog = 0; }
      b.prog += DT * w * TRAIN[u.slot === 'champion' ? 0 : b.tier - 1] * (1 + (m.train || 0)); if (b.prog < u.time) continue; b.prog = 0; b.line.shift(); for (let n = 0; n < (u.pack || 1); n++) { const s = this.spawn(p, u, this.x(p, YARD.u + this.rnd() * 2.6), this.place(p)); s.out = true; this.say('new', s.id, b.id); p.stats.trained++; }
    }
    // Whoever stands on the other side of the middle takes what lies there, so an army that goes forward pays for itself.
    let mine = 0, theirs = 0; for (const u of this.units) if (u.out && !u.risen) { if (u.p === p.i ? u.x * p.dir > 3 : u.x * p.dir < -3) { if (u.p === p.i) mine += u.worth; else theirs += u.worth; } }
    p.spoils = (SPOILS.most * mine) / (mine + theirs * 1.5 + SPOILS.half); p.ore += p.spoils * DT; p.food += p.spoils * SPOILS.food * DT;
    for (const h of p.haulers) this.haul(p, h, DT * eye(h.b.id));
    for (const [at, s] of Object.entries(p.study)) { if (!s) continue; const b = p.buildings.find((q) => q.what === at); if (!b) { p.study[at] = null; continue; } s.work += DT * eye(b.id); if (s.work >= s.need) { p.studies[s.what] = (p.studies[s.what] || 0) + 1; p.study[at] = null; grew = true; this.say('learned', p.i, s.what); } }
    const w = p.wall, we = eye(-1); if (w.need) { w.work += DT * we * (1 + (m.build || 0)); if (w.work >= w.need) { w.need = w.work = 0; w.tier++; grew = true; this.say('built', p.i, -1); } } if (this.t - w.hit > 8 && this.t < BREAKING.at + 180 && w.hp < w.max) w.hp = Math.min(w.max, w.hp + WALL.mend * w.tier * we * (1 + (m.mend || 0)) * DT);
    for (const t of p.towers) if (t) this.tower(p, t, we); if (grew) this.tally(p); p.stats.ore += Math.max(0, p.ore - ore0); p.stats.food += Math.max(0, p.food - food0);
  }
  tower(p, t, w) {
    if (t.need) { t.work += DT * w * (1 + (p.mods.build || 0)); if (t.work >= t.need) { t.need = t.work = 0; t.tier++; this.say('built', p.i, -2 - t.slot); } if (!t.tier) return; } t.cd -= DT * w; if (t.cd > 0) return;
    const T = TOWERS[t.kind], x = this.x(p, 0), z = SLOTS[t.slot], far = T.range * (1 + (p.mods.towerReach || 0)); let foe = null, bd = far * far; for (const e of this.units) { if (e.p === p.i || e.hp <= 0 || !e.out || (e.d.fly ? !T.air : !T.ground)) continue; const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < bd) { bd = d; foe = e; } } if (!foe) { t.cd = 0.2; return; }
    t.cd = T.rate; const n = T.dmg * TOWER_UP[t.tier - 1] * (1 + (p.mods.tower || 0)); this.say('tower', p.i, t.slot, foe.id, foe.x, foe.z); this.later.push({ at: this.t + Math.sqrt(bd) / (T.splash ? 20 : 45), f: () => { if (T.splash) return this.burst(p.i, foe.x, foe.z, T.splash, n, T.hit, {}); this.hurt(foe, n, p.i, T.hit); let from = foe, done = [foe]; for (let c = 0; c < (T.chain || 0); c++) { const e = this.units.filter((q) => q.p !== p.i && q.hp > 0 && q.out && q.d.fly && !done.includes(q) && Math.hypot(q.x - from.x, q.z - from.z) < 6)[0]; if (!e) break; this.hurt(e, n * 0.6, p.i, T.hit); this.say('jump', from.id, e.id); done.push(e); from = e; } } });
  }
  // A cart: 0 on its way out, 1 being loaded, 2 on its way home, 3 tipping out. It waits behind the cart in front, never drives through it.
  haul(p, h, dt) {
    h.t += dt; h.all = (h.way.out.len + h.way.back.len) / HAUL.speed + HAUL.dig + HAUL.drop + 1.2;
    if (h.st === 1) { if (h.t >= HAUL.dig) { h.st = 2; h.s = h.t = 0; } return; } if (h.st === 3) { if (h.t >= HAUL.drop) { h.st = 0; h.s = h.t = 0; p.ore += HAUL.load[h.b.tier - 1] * (1 + (p.mods.ore || 0)); } return; }
    if (h.t < 0) return; const w = h.st ? h.way.back : h.way.out, left = w.len - h.s;
    for (const q of p.haulers) { if (q === h || Math.abs(q.at[0] - h.at[0]) > HAUL.gap || Math.abs(q.at[1] - h.at[1]) > HAUL.gap) continue; const ahead = q.st === h.st ? (h.st ? q.s - h.s : left - (q.way.out.len - q.s)) : h.st === 2 && q.st === 3 && q.b === h.b ? 1 : -1; if ((ahead > 0 || (ahead === 0 && q.id < h.id && q.t >= 0)) && Math.hypot(q.at[0] - h.at[0], q.at[1] - h.at[1]) < HAUL.gap) return; }
    h.s += HAUL.speed * dt * Math.min(1, 0.3 + Math.min(h.s, left) / 2.5); h.at = along(w, h.s); if (h.s >= w.len) { h.st++; h.t = 0; }
  }
  // ---- one step of the battlefield
  fight() {
    const U = this.units, t = this.t; for (const u of U) u.boost = u.rage > t ? u.rageBy : 1;
    for (const a of U) if (a.d.aura && a.hp > 0) for (const u of U) if (u.p === a.p && u !== a && Math.hypot(u.x - a.x, u.z - a.z) < a.d.aura.r) u.boost = Math.max(u.boost, 1 + a.d.aura.dmg);
    for (const u of U) if (u.curse > t) u.boost *= u.weak;
    for (const u of U) u.haste = 1; this.fields = this.fields.filter((f) => f.until > t); for (const f of this.fields) for (const u of U) { if (u.hp <= 0 || !u.out || Math.hypot(u.x - f.x, u.z - f.z) > f.r) continue; if (f.heal && u.p === f.p) { u.hp = Math.min(u.max, u.hp + f.heal * (u.cap > 2 ? 1.8 : 1) * DT); if (f.haste) u.haste = f.haste; } else if (f.dps && u.p !== f.p) { this.hurt(u, f.dps * DT, f.p, f.hit); if (f.slow) this.mire(u, f.slow, 0.3); } }
    for (const u of U) {
      if (u.hp <= 0) continue; const p = this.players[u.p], d = u.d, m = p.mods; if (m.regen) u.hp = Math.min(u.max, u.hp + u.max * m.regen * DT); if (u.rot > t) { this.hurt(u, u.rotBy * DT, u.rotOf, 'blast'); if (u.hp <= 0) continue; }
      if (!u.out) continue; if (u.stun > t) continue; const crawl = u.slow > t ? u.slowBy : 1; u.cd -= DT * (0.5 + crawl * 0.5) * u.haste * u.quick;
      if (u.raise > 0) { u.raise -= DT; if (u.raise <= 0) { const c = this.dead.find((q) => !q.used && Math.hypot(q.x - u.x, q.z - u.z) < 10); if (c) { c.used = true; this.rise(p, c); u.raise = d.raise; u.act = this.step; } else u.raise = 0.5; } }
      if (d.pulse) { u.pulse -= DT; if (u.pulse <= 0) this.bless(u, U); }
      if (d.heal && u.cd <= 0) { let low = null, k = 0.97; for (const q of U) if (q.p === u.p && q !== u && q.hp > 0 && q.out && q.hp / q.max < k && Math.hypot(q.x - u.x, q.z - u.z) < d.range + 1) { k = q.hp / q.max; low = q; } if (low) { low.hp = Math.min(low.max, low.hp + d.heal * u.magic * d.rate); this.say('mend', u.id, low.id); u.act = this.step; if (!d.dmg) u.cd = d.rate; } }
      u.seek -= DT; if (u.seek <= 0 || (u.foe && u.foe.hp <= 0)) { u.foe = d.dmg ? this.seek(u, Math.max(LINE.sight, u.range + 3)) : null; u.seek = 0.4 + this.rnd() * 0.2; }
      const gate = p.dir * FIELD.half, front = gate - p.dir * (d.fly ? 1.2 : 1.4); let gx = front, gz = clamp(u.z, -FIELD.wide + 1, FIELD.wide - 1), stop = 0, foe = u.foe, size = foe && foe.d.big ? 1.6 : foe && foe.cap >= 4 ? 0.9 : 0, atWall = (gate - u.x) * p.dir <= Math.max(1.8, u.range);
      if (foe) { const far = Math.hypot(foe.x - u.x, foe.z - u.z) - size; if (d.min && far < d.min) { foe = null; } else { gx = foe.x; gz = foe.z; stop = far <= u.range; if (stop && u.cd <= 0) { u.cd = d.rate; this.blow(u, foe); } } }
      if (!foe && atWall && d.dmg) { stop = 1; if (u.cd <= 0) { u.cd = d.rate; u.act = this.step; if (d.stalk) u.seen = t + 4.5; this.say('siege', u.id, gate, u.z); const n = u.dmg * u.boost; if (u.range > 3) this.later.push({ at: t + Math.abs(gate - u.x) / 24, f: () => this.hitWall(1 - u.p, n, d.hit, u.p) }); else this.hitWall(1 - u.p, n, d.hit, u.p); if (this.over) return; } }
      if (!d.dmg) { let lead = null, bd = 1e9; for (const q of U) if (q.p === u.p && q.out && q.d.dmg && q.hp > 0) { const s = Math.abs(q.x - u.x) + Math.abs(q.z - u.z) - (q.x * p.dir) * 0.5; if (s < bd) { bd = s; lead = q; } } if (lead) { gx = lead.x - p.dir * 3.5; gz = lead.z; stop = Math.hypot(gx - u.x, gz - u.z) < 1; } else stop = 1; }
      u.moving = !stop; if (!stop) { const dx = gx - u.x, dz = gz - u.z, l = Math.hypot(dx, dz) || 1, v = Math.min(l, u.spd * crawl * DT); u.x += (dx / l) * v; u.z += (dz / l) * v; } if (foe) u.face = Math.atan2(foe.z - u.z, foe.x - u.x); else u.face = p.dir > 0 ? 0 : Math.PI;
    }
    // Nobody stands inside anybody else.
    const L = U.filter((u) => u.hp > 0 && u.out).sort((a, b) => a.x - b.x); for (let i = 0; i < L.length; i++) { const a = L[i], ra = a.d.big ? 1.9 : a.cap >= 6 ? 1.6 : a.cap >= 4 ? 1.2 : a.cap >= 2 ? 0.75 : 0.5; for (let j = i + 1; j < L.length; j++) { const b = L[j], dx = b.x - a.x; if (dx > 4) break; if (!a.d.fly !== !b.d.fly || (a.p !== b.p && (this.hid(a) || this.hid(b)))) continue; const r = ra + (b.d.big ? 1.9 : b.cap >= 6 ? 1.6 : b.cap >= 4 ? 1.2 : b.cap >= 2 ? 0.75 : 0.5), dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; const d = Math.sqrt(d2) || 0.01, push = (r - d) * 0.25, nx = d2 ? dx / d : 0, nz = d2 ? dz / d : i % 2 ? 1 : -1, wa = b.cap / (a.cap + b.cap + 0.01) || 0.5; a.x -= nx * push * 2 * wa; a.z -= nz * push * 2 * wa; b.x += nx * push * 2 * (1 - wa); b.z += nz * push * 2 * (1 - wa); } }
    for (const u of L) { u.z = clamp(u.z, -FIELD.wide, FIELD.wide); const e = this.players[u.p].dir * FIELD.half; u.x = u.p ? Math.max(u.x, e + 1) : Math.min(u.x, e - 1); }
    if (U.some((u) => u.hp <= 0)) this.units = U.filter((u) => u.hp > 0);
  }
  // The wall is down: whoever is left on the winning side runs in and sets the city alight.
  raze() {
    const w = this.players[this.over.winner], l = this.players[1 - this.over.winner], went = SACK - this.sack; for (const u of this.units) { if (u.p !== w.i) { if (this.rnd() < 0.02) { u.hp = 0; this.say('die', u.id); } continue; } u.out = true; const b = l.buildings[u.id % l.buildings.length], bx = this.x(l, b.u), bz = b.z, a = u.id * 2.4, gx = bx + Math.cos(a) * 5, gz = bz + Math.sin(a) * 5, dx = gx - u.x, dz = gz - u.z, d = Math.hypot(dx, dz), v = Math.min(d, 10 * DT); u.moving = d > 0.5; if (u.moving) { u.x += (dx / d) * v; u.z += (dz / d) * v; u.face = Math.atan2(dz, dx); } else { u.face = Math.atan2(bz - u.z, bx - u.x); if (this.rnd() < 0.08) this.say('siege', u.id, bx, bz); } }
    if (this.units.some((u) => u.hp <= 0)) this.units = this.units.filter((u) => u.hp > 0); l.buildings.forEach((b, i) => { const at = b.what === 'keep' ? 10 : 2.5 + (i / l.buildings.length) * 7; if (!b.burnt && went > at) { b.burnt = true; this.say('burn', l.i, b.id); } });
  }
}
