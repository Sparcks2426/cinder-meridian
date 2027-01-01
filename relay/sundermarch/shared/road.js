// The way an ore cart takes: from the front of its refinery along the streets, out by the gate to its own place at the ore, and back. Measured as in data.js: u metres behind the wall, z across.
import { ORE } from './data.js';
const STREETS = [17.75, 51.2], LANE = -34.5, GATE = 23.625, SIDE = 0.8, cache = new Map();
export const spotAt = (s) => [ORE.u + ((s + 1) >> 1) * 3.6 * (s % 2 ? 1 : -1), ORE.z + 1.4];   // nine places in front of the crystals, from the middle outwards
const len = (P) => P.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
// Keeps to the right, and takes its corners round.
function lane(P) {
  const Q = P.map((p, i) => { if (!i || i === P.length - 1) return p; const a = P[i - 1], b = P[i + 1], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, n1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2 = [-(b[1] - p[1]) / l2, (b[0] - p[0]) / l2], k = SIDE / Math.max(0.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]; });
  const O = [Q[0]]; for (let i = 1; i < Q.length - 1; i++) { const a = Q[i - 1], p = Q[i], b = Q[i + 1], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]), c = Math.min(2, l1 / 2, l2 / 2); if (c < 0.05) { O.push(p); continue; } const s = [p[0] + ((a[0] - p[0]) * c) / l1, p[1] + ((a[1] - p[1]) * c) / l1], e = [p[0] + ((b[0] - p[0]) * c) / l2, p[1] + ((b[1] - p[1]) * c) / l2]; for (let t = 0; t <= 1; t += 0.25) O.push([0, 1].map((j) => s[j] * (1 - t) ** 2 + 2 * p[j] * t * (1 - t) + e[j] * t * t)); } O.push(Q.at(-1));
  const at = [0]; for (let i = 1; i < O.length; i++) at.push(at[i - 1] + Math.hypot(O[i][0] - O[i - 1][0], O[i][1] - O[i - 1][1])); return { P: O, at, len: at.at(-1) };
}
export function road(u, z, spot = 0) {
  const key = u + '|' + z + '|' + spot; if (cache.has(key)) return cache.get(key); const dock = [u, z + 5.7], ways = STREETS.map((s) => [dock, [s, dock[1]], [s, LANE], [GATE, LANE], [GATE, LANE - 11.5], [spotAt(spot)[0], LANE - 11.5], spotAt(spot)]).sort((a, b) => len(a) - len(b)), r = { out: lane(ways[0]), back: lane([...ways[0]].reverse()) }; cache.set(key, r); return r;
}
export function along(w, s) { if (s <= 0) return w.P[0]; if (s >= w.len) return w.P.at(-1); let i = 1; while (w.at[i] < s) i++; const k = (s - w.at[i - 1]) / (w.at[i] - w.at[i - 1] || 1), a = w.P[i - 1], b = w.P[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
