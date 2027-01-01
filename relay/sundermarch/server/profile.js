// A player's lasting progress. The server keeps nothing: it hands each player a signed note of their points, time played and talents, and believes only notes it signed.
import crypto from 'node:crypto'; import { shut, legal, TALENT, costOf } from '../shared/talents.js';
export class Profiles {
  constructor(key) { this.key = key; }
  sign(p) { const b = Buffer.from(JSON.stringify(p)).toString('base64url'); return b + '.' + crypto.createHmac('sha256', this.key).update(b).digest('base64url'); }
  fresh() { return { id: crypto.randomBytes(9).toString('base64url'), points: 0, minutes: 0, wins: 0, losses: 0, talents: [] }; }
  read(s) {
    try { if (typeof s !== 'string' || s.length > 3000) return this.fresh(); const [b, m] = s.split('.'), want = crypto.createHmac('sha256', this.key).update(b).digest(), got = Buffer.from(m, 'base64url'); if (got.length !== want.length || !crypto.timingSafeEqual(want, got)) return this.fresh(); const p = JSON.parse(Buffer.from(b, 'base64url'));
      p.talents = p.talents.filter((id) => Object.hasOwn(TALENT, id)); if (!legal(p)) p.talents = []; return p; } catch { return this.fresh(); }
  }
  learn(p, id) { if (!Object.hasOwn(TALENT, id)) return 'There is no such talent.'; const e = shut(p, id); if (!e) p.talents.push(id); return e; }
  view(p) { return { ...p, free: p.points - costOf(p.talents), note: this.sign(p) }; }
}
