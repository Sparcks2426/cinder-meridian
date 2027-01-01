// The talent tree. It lasts from match to match. Points come from playing; each row opens only after enough time in finished matches, so the
// strongest talents cannot be had early however the points are saved up.
export const ROWS = [ // cost of a talent in this row, minutes of finished matches before it opens, talents of its branch needed first
  { cost: 1, minutes: 0, before: 0 }, { cost: 2, minutes: 60, before: 1 }, { cost: 4, minutes: 180, before: 2 }, { cost: 7, minutes: 420, before: 3 }, { cost: 12, minutes: 900, before: 4 }];
export const BRANCHES = { wealth: { name: 'Wealth', color: '#e0b04a' }, war: { name: 'War', color: '#d8503c' }, stone: { name: 'Stone', color: '#8fa3b5' }, sky: { name: 'Power', color: '#8a6cf0' } };
const T = (id, branch, row, name, per, desc) => ({ id, branch, row, name, per, desc });
export const TALENTS = [
  T('purse', 'wealth', 0, 'Full Purse', { startOre: 40 }, 'Start with 40 more ore.'), T('larder', 'wealth', 0, 'Full Larder', { startFood: 40 }, 'Start with 40 more food.'),
  T('haul', 'wealth', 1, 'Strong Haulers', { ore: 0.03 }, 'Ore comes in 3% faster.'), T('soil', 'wealth', 1, 'Rich Soil', { food: 0.04 }, 'Food comes in 4% faster.'),
  T('masons', 'wealth', 2, 'Quick Masons', { build: 0.08 }, 'Buildings go up 8% faster.'), T('thrift', 'wealth', 2, 'Thrift', { upCost: 0.03 }, 'Upgrades cost 3% less.'),
  T('spoils', 'wealth', 3, 'Spoils of War', { bounty: 0.04 }, 'Each enemy that falls pays 4% more of its price.'), T('golden', 'wealth', 4, 'Golden Age', { ore: 0.04, food: 0.04 }, 'Ore and food come in 4% faster.'),
  T('edge', 'war', 0, 'Keen Edge', { dmg: 0.015 }, 'Soldiers hit 1.5% harder.'), T('hide', 'war', 0, 'Thick Hide', { hp: 0.015 }, 'Soldiers have 1.5% more health.'),
  T('muster', 'war', 1, 'Fast Muster', { train: 0.03 }, 'Soldiers train 3% faster.'), T('ranks', 'war', 1, 'Fuller Ranks', { cap: 2 }, 'Room for 2 more in the army.'),
  T('engines', 'war', 2, 'War Engines', { heavy: 0.04 }, 'Armour and siege engines have 4% more health.'), T('talons', 'war', 2, 'Sharp Talons', { air: 0.03 }, 'Fliers hit 3% harder and have 3% more health.'),
  T('veterans', 'war', 3, 'Veterans', { dmg: 0.02, hp: 0.02 }, 'Soldiers hit 2% harder and have 2% more health.'), T('legend', 'war', 4, 'Living Legend', { champ: 0.12 }, 'Your champion has 12% more health and costs 12% less.'),
  T('mortar', 'stone', 0, 'Good Mortar', { wall: 0.03 }, 'The wall is 3% stronger.'), T('aim', 'stone', 0, 'Steady Aim', { tower: 0.03 }, 'Towers hit 3% harder.'),
  T('crews', 'stone', 1, 'Repair Crews', { mend: 0.25 }, 'The wall mends 25% faster.'), T('scaffold', 'stone', 1, 'Scaffolds', { towerCost: 0.06 }, 'Towers cost 6% less.'),
  T('longview', 'stone', 2, 'Long View', { towerReach: 0.05 }, 'Towers reach 5% further.'), T('gatehouse', 'stone', 2, 'Gatehouse', { wall: 0.04 }, 'The wall is 4% stronger.'),
  T('loaded', 'stone', 3, 'Always Loaded', { tower: 0.06 }, 'Towers hit 6% harder.'), T('laststand', 'stone', 4, 'Last Stand', { stand: 0.15 }, 'Below a third of its health, the wall takes 15% less damage.'),
  T('spark', 'sky', 0, 'First Spark', { startPower: 10 }, 'Start with 10 more power.'), T('flow', 'sky', 0, 'Steady Flow', { power: 0.03 }, 'Power gathers 3% faster.'),
  T('wide', 'sky', 1, 'Wide Reach', { castR: 0.05 }, 'Call-downs reach 5% wider.'), T('balm', 'sky', 1, 'Strong Balm', { castHeal: 0.06 }, 'Healing call-downs heal 6% more.'),
  T('wrath', 'sky', 2, 'Wrath', { castDmg: 0.05 }, 'Damaging call-downs hit 5% harder.'), T('well', 'sky', 2, 'Deep Well', { powerMax: 20 }, 'Hold 20 more power.'),
  T('cheap', 'sky', 3, 'Practised Hand', { castCost: 0.06 }, 'Call-downs cost 6% less.'), T('echo', 'sky', 4, 'Echo', { echo: 0.2 }, 'One call-down in five gives back half of its power.'),
];
export const TALENT = Object.fromEntries(TALENTS.map((t) => [t.id, t]));
export const costOf = (ids) => ids.reduce((a, id) => a + ROWS[TALENT[id].row].cost, 0);
// Why this talent cannot be bought now, or '' if it can. profile: { points (earned in all), minutes, talents: [ids] }
export function shut(p, id) {
  const t = TALENT[id]; if (!t) return 'There is no such talent.'; if (p.talents.includes(id)) return 'You already have it.'; const r = ROWS[t.row];
  if (p.minutes < r.minutes) return `Opens after ${span(r.minutes)} of play. You have ${span(Math.floor(p.minutes))}.`;
  if (p.talents.filter((x) => TALENT[x].branch === t.branch && TALENT[x].row < t.row).length < r.before) return `Needs ${r.before} talent${r.before > 1 ? 's' : ''} above it in ${BRANCHES[t.branch].name}.`;
  if (p.points - costOf(p.talents) < r.cost) return `Costs ${r.cost} points. You have ${p.points - costOf(p.talents)}.`; return '';
}
export const span = (m) => (m < 60 ? `${m} minutes` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m === 60 ? '1 hour' : `${m / 60} hours`);
// A list that came from somewhere else counts only if it could have been bought in some order.
export function legal(p) { const q = { ...p, talents: [] }; for (const id of [...p.talents].sort((a, b) => (TALENT[a]?.row ?? 9) - (TALENT[b]?.row ?? 9))) { if (shut(q, id)) return false; q.talents.push(id); } return true; }
// Points for one finished match: a longer match is worth more, a win half as much again. Matches under three minutes give nothing.
export const earned = (seconds, won, bot = 1) => (seconds < 180 ? 0 : Math.max(1, Math.round(Math.min(3, seconds / 420) * (won ? 1.5 : 1) * bot)));
export function modsOf(ids) { const m = {}; for (const id of ids) for (const [k, v] of Object.entries(TALENT[id]?.per || {})) m[k] = (m[k] || 0) + v; return m; }
