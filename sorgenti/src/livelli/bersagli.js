// I mezzi degli avversari (e i bidoni del tiro a segno, in avversari().bersagli) come bersagli delle armi: hanno la stessa faccia delle bestie (attivi, raggio, dentro, colpisci: vedi mostri/motore.js).
import { ingombro } from '../piedi.js';
export class Bersagli {
  /** avversari(): gli avversari del livello in corso ({ id, v, amm, fuori, d }), oppure un elenco vuoto */
  constructor(avversari) { this.avversari = avversari; this.eventi = []; this.noti = new Map(); }
  get attivi() {
    const L = this.avversari(), T = L.bersagli; if (!L.length && !T) { if (this.noti.size) this.noti.clear(); return VUOTO; } const o = [];
    if (T) for (const c of T) { if (c.giu) continue; let b = this.noti.get(c); if (!b) this.noti.set(c, b = { bidone: c, id: 'bidone' + this.noti.size, tipo: 'bidone', stato: 'fermo', salute: 1, su: [0, 1, 0], vx: 0, vy: 0, vz: 0, sfere: [{ x: 0, y: 0, z: 0, r: .27, parte: 'corpo' }] }); const p = c.corpo.GetPosition(), s = b.sfere[0]; b.x = s.x = p.GetX(); b.y = s.y = p.GetY(); b.z = s.z = p.GetZ(); o.push(b); }
    for (const a of L) { if (a.fuori) continue; let b = this.noti.get(a); if (!b) { const I = ingombro(a.v.P), l = (I.z1 - I.z0) / 2, r = Math.min(1.15, I.x * .95); this.noti.set(a, b = { a, id: 'mezzo' + this.noti.size, tipo: 'mezzo', stato: 'insegue', su: [0, 1, 0], I, r, punti: [-1, 0, 1].map(k => [(I.z0 + I.z1) / 2 + k * Math.max(0, l - r * .8), k > 0 ? 'muso' : 'corpo']), sfere: [], regge: a.d.regge || 380 * Math.sqrt((a.d.resiste || 20) / 20) }); b.sfere = b.punti.map(([, parte]) => ({ x: 0, y: 0, z: 0, r, parte })); }
      const v = a.v, R = v.R, h = Math.min(1, b.I.y * .5); b.x = v.pos[0] + R[3] * h; b.y = v.pos[1] + R[4] * h; b.z = v.pos[2] + R[5] * h; b.vx = v.vel[0]; b.vy = v.vel[1]; b.vz = v.vel[2]; b.salute = a.amm.salute; b.punti.forEach(([z], i) => { const s = b.sfere[i]; s.x = b.x + R[6] * z; s.y = b.y + R[7] * z; s.z = b.z + R[8] * z; }); o.push(b); }
    return o;
  }
  raggio(p, dir, lungo) { let m = null; for (const b of this.attivi) for (const s of b.sfere) { const x = s.x - p[0], y = s.y - p[1], z = s.z - p[2], k = x * dir[0] + y * dir[1] + z * dir[2]; if (k < -s.r || k > lungo + s.r) continue; const d2 = x * x + y * y + z * z - k * k, q = s.r * s.r - d2; if (q < 0) continue; const t = Math.max(0, k - Math.sqrt(q)); if (t <= lungo && (!m || t < m.t)) m = { b, t, p: [p[0] + dir[0] * t, p[1] + dir[1] * t, p[2] + dir[2] * t], parte: s.parte }; } return m; }
  dentro(x, y, z, r) { const o = []; for (const b of this.attivi) { let d = 1e9; for (const s of b.sfere) d = Math.min(d, Math.hypot(s.x - x, s.y - y, s.z - z) - s.r); if (d < r) o.push({ b, d: Math.max(0, d) }); } return o; }
  /** Dove il dato regge c'è, la spinta resta sotto la soglia delle ammaccature: conta solo il danno */
  colpisci(b, danno, { p, dir, tipo, spinta = 0 } = {}) {
    if (b.bidone) { b.bidone.spinto(dir || [0, 0, 1], Math.min(7, 1.5 + danno * .15)); this.eventi.push({ cosa: 'ferito', b, p: p || [b.x, b.y, b.z], forza: .6, come: tipo }); return danno; }
    const a = b.a, q = Math.min(a.amm.salute, danno / b.regge); a.amm.salute -= q; const m = a.v.P.massa; if (spinta && dir) { const q = a.d.regge ? .75 : 2.2, k = Math.max(-q, Math.min(q, spinta * 420 / m)) * 120 * m; a.v.forza(dir[0] * k, Math.abs(k) * .12, dir[2] * k, ...(p || [b.x, b.y, b.z])); }
    this.eventi.push({ cosa: a.amm.salute <= 0 ? 'muore' : 'ferito', b, p: p || [b.x, b.y, b.z], forza: Math.min(1, danno / 60), come: tipo }); return q * b.regge;
  }
}
const VUOTO = [];
