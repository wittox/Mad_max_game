// Per provare i livelli senza grafica: fa i passi di caccia.js (bestie, armi, vita) nello stesso ordine, e presta gli occhi e il dito a chi gioca per finta.
import { Mostri } from '../src/mostri/motore.js'; import { Armi } from '../src/armi/motore.js'; import { MONTATE, AMANO } from '../src/armi/elenco.js'; import { MONTAGGIO } from '../src/armi/forme.js'; import { Vita } from '../src/vita.js'; import { Bersagli } from '../src/livelli/bersagli.js'; import { Autista } from '../src/livelli/autista.js'; import { ingombro } from '../src/piedi.js';
const avvolgi = a => Math.atan2(Math.sin(a), Math.cos(a)), lim = (x, a, b) => Math.max(a, Math.min(b, x));
/** Il mondo delle armi e delle bestie di una partita sola */
export class CacciaFinta {
  constructor({ t, m, posti, liv, seme = 1 }) {
    this.t = t; this.liv = liv; this.notte = !!liv.notte; this.P = null; this.F = posti.fuochi.filter(f => !f[4] || this.notte); this.mostri = new Mostri({ terreno: t, fisica: m, fuochi: () => this.fuochi(), seme: seme * 7177 }); this.mostri.modo = 'livello'; this.nemici = new Bersagli(() => this.P ? this.P.avv : []); this.armi = new Armi({ terreno: t, fisica: m, fonti: [this.mostri, this.nemici] }); this.vita = new Vita(); this.n = { spari: 0, colpi: 0, botte: 0, danno: 0, uccise: 0, urto: 0 }; this.vuoto = 0; this.vuotoMax = 0;
  }
  fuochi() { const o = this.F.slice(); if (this.P && this.notte) for (const p of this.P.passi) for (const f of p.fuochi || []) if (f.acceso && !f.getto) o.push([f.x, f.y, f.z, .34]); return o; }
  collega(P, id) { this.P = P; const aMano = !P.v; this.armi.imbraccia(id || (aMano ? this.liv.arma || AMANO[0] : MONTATE[this.liv.mezzo]), { aMano }); this.armi.altriOggetti = P.bidoni.map(b => b.corpo); this.serve = !!(this.liv.bestie || this.liv.spara || (this.liv.avversari || []).length); this.M = P.v && MONTAGGIO[this.liv.mezzo]; }
  /** guarda: direzione della telecamera [x, y, z]; spara: il dito */
  passo(dt, { guarda, spara }) {
    const P = this.P, v = P.v, M = this.mostri, A = this.armi, p = P.pos, vel = v ? v.vel : P.piedi.vel;
    M.passo(dt, { pos: p, vel, piedi: !v, auto: v, notte: this.notte, guarda: Math.atan2(guarda[0], guarda[2]) });
    if (!v) P.piedi.ostacoli = M.attivi.filter(b => b.tipo !== 'pulce' && b.stato !== 'muore').flatMap(b => b.sfere.map(s => [s.x, s.z, s.r * .85, s.y]));
    let c, dir = guarda; if (v) { const R = v.R, q = this.M ? this.M.p : [0, 1.2, 0], b = [q[0], q[1] + .5, q[2] + .9]; c = [0, 1, 2].map(i => v.pos[i] + R[i] * b[0] + R[3 + i] * b[1] + R[6 + i] * b[2]); dir = [R[6], R[7], R[8]]; } else c = [p[0] + guarda[0] * .5, p[1] + 1.42, p[2] + guarda[2] * .5];
    if (this.serve) A.passo(dt, { spara: !!spara, bocca: c, dir, guarda, vel, notte: this.notte, auto: v }); M.altriFuochi = A.accesi(); if (!this.passoN) this.passoN = 0; if (this.passoN++ % 60 === 0) this.caldo = this.fuochi().some(f => Math.hypot(f[0] - p[0], f[2] - p[2]) < 14 && Math.abs(f[1] - p[1]) < 7);
    for (const e of A.eventi) if (e.cosa === 'sparo') this.n.spari++; for (const e of M.eventi) { if (e.cosa === 'colpisce' && e.chi) { this.n.botte++; this.n.danno += e.danno || 0; this.vita.colpo(e.chi, e.danno || 0); if (e.chi === 'piedi' && !v && e.spinta) P.piedi.spinta(...e.spinta, (e.danno || 0) >= .2); if (this.vita.finita) P.perde(e.chi === 'piedi' ? 'Ti hanno preso' : 'Mezzo distrutto'); } if (e.cosa === 'muore') { this.n.uccise++; if (e.come === 'urto') this.n.urto++; } }
    A.eventi.length = M.eventi.length = this.nemici.eventi.length = 0; this.vita.passo(dt, this.caldo);
    // tempi morti: niente bestie sveglie entro 60 metri
    const vivo = M.attivi.some(b => b.stato !== 'muore' && b.stato !== 'finto' && !b.finta && b.tipo !== 'nido' && Math.hypot(b.x - p[0], b.z - p[2]) < 60); this.vuoto = vivo ? 0 : this.vuoto + dt; if (P.tempo > 1 && !P.fine) this.vuotoMax = Math.max(this.vuotoMax, this.vuoto);
  }
  testo() { const n = this.n; return `vita ${((this.P.v ? this.vita.mezzo : this.vita.piede) * 100).toFixed(0)}%, botte ${n.botte} (${n.danno.toFixed(2)}), uccise ${n.uccise} (${n.urto} investite), spari ${n.spari}, vuoto ${this.vuotoMax.toFixed(0)} s`; }
}
/** Il dito sul grilletto: vede il bersaglio, dopo un po' spara, e smette prima che l'arma si blocchi. attento: a che calore smette */
export class Dito {
  constructor({ rit = .3, attento = .9 } = {}) { this.rit = rit; this.attento = attento; this.t = 0; this.giu = false; this.lascia = 0; }
  passo(dt, A) { this.t = A.bersaglio ? Math.min(2, this.t + dt) : Math.max(0, Math.min(this.t, .4) - dt); if (A.caldo > this.attento) this.lascia = 1; if (A.caldo < .4) this.lascia = 0; return this.giu = this.t > this.rit && !this.lascia && !A.bloccata; }
}
/** Una bestia come se fosse un mezzo da inseguire, per Autista */
export const daInseguire = b => ({ b, get pos() { return [b.x, b.y, b.z]; }, get vel() { return [b.vx, b.vy, b.vz]; }, get R() { const s = Math.sin(b.rotta), c = Math.cos(b.rotta); return [c, 0, -s, 0, 1, 0, s, 0, c]; } });
/** Chi guida nei livelli con le bestie: insegue la più vicina di quelle che contano, altrimenti va avanti per la sua strada. -> l'Autista da usare (o null: decide chi chiama) */
export class Cacciatore {
  constructor(P, op) { this.P = P; this.op = op; this.a = null; this.b = null; this.t = 0; }
  /** Quella da prendere adesso: vicina, davanti, non ancora aggrappata */
  preda() {
    const P = this.P, o = P.ora, tipo = o.vicina() && o.vicina().tipo, R = P.v.R; if (o.madre) return o.madre.stato === 'muore' ? null : o.madre; let m = 1e9, r = null; const solo = P.liv.passi[P.k].bersaglio || (o.relitti ? 'paguro' : null);
    for (const b of P.mostri.attivi) { if (b.stato === 'muore' || b.stato === 'aggrappata' || b.stato === 'finto' || b.finta || solo && b.tipo !== solo && solo !== 'murena') continue; const dx = b.x - P.pos[0], dz = b.z - P.pos[2], d = Math.hypot(dx, dz); if (d > (o.relitti ? 50 : 90)) continue; const a0 = Math.abs(avvolgi(Math.atan2(dx, dz) - Math.atan2(R[6], R[8]))); if (b.tipo === 'pulce' && d < 12 && a0 > .6) continue; const a = Math.abs(avvolgi(Math.atan2(dx, dz) - Math.atan2(R[6], R[8]))), v = d + a * 14 + (d < 9 && a > .9 ? 40 : 0) - (b === this.b ? 4 : 0) - (b.stato === 'stordito' ? 12 : 0); if (v < m) { m = v; r = b; } } void tipo; return r;
  }
  scegli() {
    const P = this.P, o = P.ora; if (!o.vicina || o.trespoli) return null; const b = this.preda(); if (!b && (!this.a || o.relitti)) { this.b = null; this.via = 0; return null; } this.b = b;
    if (!this.a) { this.c = [P.pos[0] + P.v.R[6] * 40, P.pos[2] + P.v.R[8] * 40]; const a = this.a = new Autista(P.v, { umore: 'insegue', bersaglio: daInseguire(b), sbaglia: 0, frecce: true, ...this.op }); a.briciole = () => {}; a.cieco = !P.t.rocce.length; a.caccia = () => this.assalto(); } return this.a;
  }
  /** Ci si passa in mezzo, si va via dritti, ci si gira da lontano e si torna: come fa chiunque. Con le pulci addosso si sterza di qua e di là */
  assalto() {
    const { P, b } = this, v = P.v, R = v.R, [x, , z] = v.pos, k = .55 + .5 * this.op.ritmo, su = P.mostri.attivi.filter(b => b.stato === 'aggrappata').length; this.n = (this.n || 0) + 1; const lon = Math.hypot(this.c[0] - x, this.c[1] - z); if (lon > 95 && !(b && b.tipo === 'madre')) this.torna = true; if (lon < 60) this.torna = false; if (!b || this.torna) return this.torna ? { w: { x: this.c[0], z: this.c[1] }, vt: 13 } : { w: { x: x + R[6] * 20, z: z + R[8] * 20 }, vt: 14 };
    const d = Math.hypot(b.x - x, b.z - z), tp = Math.min(1.6, d / Math.max(8, v.velocita)), tx = b.x + (b.stato === 'aria' ? 0 : b.vx * tp * .6), tz = b.z + b.vz * tp * .6, a = Math.abs(avvolgi(Math.atan2(tx - x, tz - z) - Math.atan2(R[6], R[8]))), largo = b.tipo === 'madre' ? 46 : v.P.massa > 9000 ? 30 : 24;
    if (this.via) { if (d > largo || a < .5 && this.tv > 12 || ++this.tv > 60) this.via = 0; } else if (d < largo * .6 && a > 1) { this.via = 1; this.tv = 0; }
    const vt = { pulce: 14, paguro: 17, murena: 12, madre: 24 }[b.tipo] * k, dir = Math.atan2(R[6], R[8]); if (su > 1 && v.velocita > 7) { const s = dir + ((this.n / 22 | 0) % 2 ? .9 : -.9); return { w: { x: x + Math.sin(s) * 14, z: z + Math.cos(s) * 14 }, vt: 15 }; }
    return this.via ? { w: { x: x + R[6] * 25, z: z + R[8] * 25 }, vt } : { w: { x: tx, z: tz }, vt: a > 1.1 ? Math.min(vt, 8) : a > .5 ? Math.min(vt, 11) : vt };
  }
}
/** Una griglia di passi possibili attorno a un punto, per chi cammina fra le case: la strada più corta fra due punti */
export class Mappa {
  constructor(t, m, x, z, R = 90, l = 1.5) { Object.assign(this, { t, m, x, z, l, n: Math.ceil(R / l) }); this.w = 2 * this.n + 1; this.c = new Int8Array(this.w * this.w); }
  libero(i, j) { if (i < 1 || j < 1 || i >= this.w - 1 || j >= this.w - 1) return false; const k = j * this.w + i; if (!this.c[k]) { const X = this.x + (i - this.n) * this.l, Z = this.z + (j - this.n) * this.l, h = this.t.altezza(X, Z), si = [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].every(([a, b]) => this.m.raggioTutto(X + a, h + 2.1, Z + b, 0, -1.6, 0) < 0) && [[1, 0], [0, 1]].every(([a, b]) => this.m.raggioTutto(X - a * .8, h + 1, Z - b * .8, a * 1.6, 0, b * 1.6) < 0) && this.t.normale(X, Z)[1] > .78; this.c[k] = si ? 1 : -1; } return this.c[k] > 0; }
  via(x0, z0, x1, z1, arrivo = 5) {
    const { w, n, l } = this, I = x => Math.round((x - this.x) / l) + n, J = z => Math.round((z - this.z) / l) + n, a = J(z0) * w + I(x0), da = new Int32Array(w * w).fill(-1), D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; let Q = [[a, 0]], fine = -1; const costo = new Float32Array(w * w).fill(1e9); costo[a] = 0; const i1 = I(x1), j1 = J(z1);
    while (Q.length && fine < 0) { const N = []; for (const [k, c] of Q) { const i = k % w, j = k / w | 0; if (Math.hypot(i - i1, j - j1) * l < arrivo) { fine = k; break; } for (const [p, q] of D) { const y = (j + q) * w + i + p, e = c + Math.hypot(p, q); if (e < costo[y] - .01 && this.libero(i + p, j + q) && (!p || !q || this.libero(i + p, j) && this.libero(i, j + q))) { costo[y] = e; da[y] = k; N.push([y, e]); } } } Q = N; }
    if (fine < 0) return [[x1, z1]]; const o = []; for (let k = fine; k !== a && k >= 0; k = da[k]) o.push([this.x + (k % w - n) * l, this.z + ((k / w | 0) - n) * l]); return o.reverse();
  }
}
/** Chi va a piedi con un'arma: gira lo sguardo con una velocità vera e un po' di tremito, cura il fuoco, va ai nidi. -> { com, vista, spara, azione } */
export class Fante {
  constructor(P, C, r, mappa) { this.P = P; this.C = C; this.r = r; this.mappa = mappa; this.vista = P.piedi.rotta; this.su = 0; this.t = 0; this.te = 0; this.err = 0; this.dito = new Dito(C); this.via = []; this.meta = null; this.guarda = [0, 0, 1]; this.tv = 0; this.b = null; this.lato = 1; }
  passo(dt, G) {
    const { P, C } = this, [x, y, z] = P.pos, o = P.ora, M = G.mostri, A = G.armi, d0 = A.def.lungo; this.t += dt; if ((this.te -= dt) <= 0) { this.te = .5 + this.r(); this.err = (this.r() - .5) * 2 * C.trema; }
    if ((this.tv -= dt) <= 0) { this.tv = C.rit; let m = 1e9, q = null; for (const b of M.attivi) { if (b.stato === 'muore' || b.stato === 'sotto' || b.tipo === 'nido' || b.finta || !b.sfere.length) continue; const d = P.lontano(b.x, b.z) - (b === this.b ? 3 : 0) - (b.stato === 'attacca' || b.stato === 'aria' ? 4 : 0); if (d < m && d < d0 + 1) { m = d; q = b; } } this.b = q; }
    let mira = this.b, com = { x: 0, y: 0, scatto: false, salta: false }, azione = false, cammina = null; const f = o.fiamma, nido = !f && o.vicina && o.vicina();
    if (f) { const d = P.lontano(f.x, f.z); if (this.butta ? f.k < .9 : f.k < C.legna) { this.butta = true; if (d < 1.9) azione = true; else cammina = [f.x, f.z]; } else { this.butta = false; if (d > 3) cammina = [f.x, f.z]; } if (azione && P.ora.vicino === false) azione = false; }
    else if (nido) { const d = P.lontano(nido.x, nido.z); if (d < d0 * .8 && !(mira && P.lontano(mira.x, mira.z) < 3)) { mira = nido; if (d > 3.6) cammina = [nido.x, nido.z]; } else { if (this.meta !== nido) { this.meta = nido; this.via = this.mappa.via(x, z, nido.x, nido.z, 3); } while (this.via.length > 1 && P.lontano(...this.via[0]) < 1.3) this.via.shift(); cammina = this.via[0] || [nido.x, nido.z]; if (P.lontano(...cammina) > 6 && this.t > 3) { this.t = 0; this.meta = null; } } }
    const w = mira && A.def ? mira : null; let vuole = cammina ? Math.atan2(cammina[0] - x, cammina[1] - z) : this.vista, su = 0; if (w) { vuole = Math.atan2(w.x - x, w.z - z) + this.err; su = Math.atan2(w.y + .4 - y - 1.45, Math.max(1, P.lontano(w.x, w.z))); }
    this.vista = avvolgi(this.vista + lim(avvolgi(vuole - this.vista) * 9, -C.gira, C.gira) * dt); this.su += lim((su - this.su) * 8, -2, 2) * dt; const c = Math.cos(this.su); this.guarda = [Math.sin(this.vista) * c, Math.sin(this.su), Math.cos(this.vista) * c];
    if (cammina) { const a = avvolgi(Math.atan2(cammina[0] - x, cammina[1] - z) - this.vista); com.x = -Math.sin(a); com.y = Math.cos(a); } const spara = this.dito.passo(dt, A) || w === nido && nido && P.lontano(nido.x, nido.z) < d0 && !A.bloccata && Math.abs(avvolgi(vuole - this.vista)) < .2; com.mira = spara ? 1 : 0; return { com, vista: this.vista, spara: spara && !azione, azione };
  }
}
export { ingombro };
