// I livelli giocati da una persona finta: tasti sì/no, un po' di ritardo, la mano che ogni tanto sbaglia. Il pilota di livelli.mjs dice se un livello si può fare, questo dice se una persona ci riesce.
// node prove/umano.mjs [principiante | medio | fermo] [id...] [--semi 1,2,3] [--traccia secondi]     senza parole le fa tutte e tre
// Nei livelli con le bestie spara e investe anche (vedi aiuto_caccia.mjs); --armi no: come se Spara non ci fosse. bravo: solo lì, i tre dadi si devono poter fare almeno una volta su tre.
// principiante: almeno una volta su tre nei primi quattro livelli e in quelli con le bestie. medio: almeno due su tre in tutti quelli di guida. fermo: chi non tocca niente non vince mai.
// Si smette appena il conto è deciso. Tre tentativi sono pochi, e basta un urto diverso per cambiarne uno: se al medio va male si arriva a nove, e ne servono cinque.
import { mondo, crea, opzioni, PASSO } from './mondo.mjs'; import { ciSono } from '../src/livelli/elenco.js'; import { Partita } from '../src/livelli/motore.js'; import { Autista, linea, dove, piuVicino } from '../src/livelli/autista.js'; import { mezzo } from '../src/mezzi/tutti.js'; import { Piedi } from '../src/piedi.js'; import { CacciaFinta, Dito, Cacciatore, Fante, Mappa } from './aiuto_caccia.mjs';
const o = opzioni({ semi: '1,2,3', traccia: 0, armi: 'si' }), { t, m, posti } = await mondo(), TUTTI = ciSono(t, mezzo), FERMO = { sterzo: 0, gas: 0, freno: 0 }, FRENA = { sterzo: 0, gas: 0, freno: 1 };
/** rit: secondi fra vedere e fare; ritmo: quanto va forte; err: ogni quanti secondi sbaglia un tasto; largo: di quanti metri manca la linea */
const CHI = { principiante: { rit: .3, ritmo: .62, err: 6, largo: 1.6, passo: .8, trema: .16, gira: 2.6, legna: .3, attento: 1.1 }, medio: { rit: .25, ritmo: .78, err: 9, largo: 1, passo: 1, trema: .08, gira: 4, legna: .5, attento: .92 }, bravo: { rit: .14, ritmo: .95, err: 25, largo: .4, passo: 1, trema: .04, gira: 6, legna: .4, attento: .92 }, fermo: null };
const caso = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }, verso = (v, w) => { const R = v.R, dx = w.x - v.pos[0], dz = w.z - v.pos[2]; return Math.atan2(dx * R[0] + dz * R[2], dx * R[6] + dz * R[8]); };

/** Le mani: decide dieci volte al secondo, i tasti arrivano in ritardo, i pedali salgono e scendono come in comandi.js */
class Mani {
  constructor(C, r) { this.C = C; this.r = r; this.coda = []; this.t = this.tp = this.tm = this.s = this.gira = this.gas = this.freno = this.manca = 0; this.sb = null; this.poi = C.err * (.5 + r()); this.o = [0, 0, 0]; }
  /** vuole: che cosa farebbe l'autista (gas, freno, retromarcia); lo sterzo lo decide la mano */
  passo(dt, v, a, vuole) {
    const { C, r } = this, rot = Math.atan2(v.R[6], v.R[8]), dr = Math.atan2(Math.sin(rot - (this.r0 ?? rot)), Math.cos(rot - (this.r0 ?? rot))); this.t += dt; this.gira = this.gira * .85 + dr / dt * .15; this.r0 = rot;
    if ((this.tm -= dt) <= 0) { this.tm = .8 + r(); this.manca = (r() - .5) * 2 * C.largo; }
    if ((this.tp -= dt) <= 0) {
      this.tp = .1; let s = vuole.sterzo, g = vuole.gas > .4 ? 1 : 0, f = vuole.freno > .3 ? 1 : 0;
      if (a.fermo <= 2.2 && a.w) { // incastrato: fa quello che dice l'autista. Altrimenti mira al punto, e sente quanto sta già girando. Una rampa la si guarda da lontano
        let w = a.w; const l = a.cieco && a.L[a.j + 24]; if (l && Math.abs(verso(v, l)) < .5) w = l; const e = verso(v, w) + this.manca / Math.max(Math.hypot(w.x - v.pos[0], w.z - v.pos[2]), 6) - this.gira * (C.rit + (v.P.moto ? .3 : .12)); s = Math.abs(e) > (this.s ? .035 : .075) ? -Math.sign(e) : 0; if (this.s && s && s !== this.s) s = 0; this.s = s; if (Math.abs(e) > .9 && v.velocita > 12) { g = 0; f = 1; } }
      if (this.sb) { if (this.t > this.sb.fine) this.sb = null; else { if (this.sb.k === 0) s = this.sb.s; if (this.sb.k === 1) g = 0; if (this.sb.k === 2) f = 0; } }
      else if (this.t > this.poi) { this.sb = { k: Math.floor(r() * 3), s: this.s || (r() > .5 ? 1 : -1), fine: this.t + .35 + r() * .35 }; this.poi = this.t + C.err * (.5 + r()); }
      this.coda.push([this.t + C.rit, s, g, f]);
    }
    while (this.coda.length && this.coda[0][0] <= this.t) this.o = this.coda.shift().slice(1);
    const l = (x, k) => Math.max(0, Math.min(1, x + k * dt)); this.gas = l(this.gas, this.o[1] ? 4.5 : -8); this.freno = l(this.freno, this.o[2] ? 4.5 : -9); return { sterzo: this.o[0], gas: this.gas, freno: this.freno };
  }
}
/** Nei livelli con le bestie: vero se adesso c'è da inseguire */
const P0 = G => { const o = G.P.ora; if (!o.vicina || o.trespoli) return false; const a = (G.cac ||= new Cacciatore(G.P, { ritmo: G.C.ritmo, seme: G.seme })).scegli(); if (a) G.visto = null; return !!a; };
/** Chi dice dove andare: per i salti prende la rincorsa, si gira e mira alla rampa; altrimenti segue la via, va alle cose da prendere, insegue chi deve speronare */
class Guida {
  constructor(P, C, seme) { this.P = P; this.C = C; this.seme = seme; this.a = null; this.visto = null; }
  nuovo(L, op) { this.a = new Autista(this.P.v, { L, ritmo: this.C.ritmo, sbaglia: 1, frecce: true, vmax: 90, seme: this.seme, ...op }); this.L = this.P.L; }
  salto(c, u) {
    const [x, , z] = this.P.pos, R = this.P.v.R, A = (a, l) => [c.x + u.x * a + u.z * l, c.z + u.z * a - u.x * l], qui = (x - c.x) * u.x + (z - c.z) * u.z, via = [[x, z], [x + R[6] * 6, z + R[8] * 6]];
    if (u.gira) return linea(t, [...via, A(Math.min(qui - 8, -96), 0), A(-158, 0)]); // giù dalla rampa, dove si gira
    if (R[6] * u.x + R[8] * u.z < .3) via.push(...[[-16, 10], [-34, 20], [-54, 20], [-66, 8], [-58, -3], [-40, 0]].map(([a, l]) => A(qui + a, l))); return linea(t, [...via, A(qui + 30, 0), A(100, 0)]);
  }
  scegli() {
    if (P0(this)) return this.cac.a;
    const { P, C } = this, s = P.ora, d = P.liv.passi[P.k], cosa = s.cose || s.file, p = cosa && s.punto(), salto = d.tipo === 'salta' && d.vuoto, u = salto && s.verso, dritto = u && !u.gira && P.v.R[6] * u.x + P.v.R[8] * u.z > .95, id = P.k + ':' + (cosa ? p : salto ? [u.gira, dritto, u.x > 0] : s.viva ? P.avv.indexOf(s.viva()) : ''); if (id === this.visto && !(cosa && this.a.j >= this.a.L.length - 8)) return this.a; this.visto = id;
    if (s.viva) { const b = s.viva(); if (b) this.nuovo(null, { umore: 'insegue', bersaglio: b.v, ritmo: Math.min(1, C.ritmo + .15), vmax: d.tutti ? 13 : 90 }); return this.a; }
    if (cosa && p) { // lungo la via se è lontana, poi dritto
      const L = P.L, [x, , z] = P.pos, i = piuVicino(L, x, z), j = piuVicino(L, ...p), via = [], R = P.v.R, g = P.lontano(...p) || 1; if (g > 40 && Math.abs(j - i) > 30) for (let k = i + (j > i ? 14 : -14); j > i ? k < j - 16 : k > j + 16; k += j > i ? 6 : -6) via.push([L[k].x, L[k].z]);
      this.nuovo(linea(t, [[x, z], [x + R[6] * 5, z + R[8] * 5], ...via, p, [p[0] + (p[0] - x) / g * 14, p[1] + (p[1] - z) / g * 14]])); return this.a; }
    if (salto) { this.nuovo(this.salto(dove(t, d.vuoto), u)); this.a.oltre = this.a.cieco = dritto; this.a.ritmo = dritto ? Math.max(C.ritmo, .95) : C.ritmo * .8; return this.a; } // si gira piano, poi quando ha la rampa davanti dà gas
    if (!this.a || this.a.umore === 'insegue' || this.L !== P.L) this.nuovo(P.L); const tutta = d.tipo === 'velocita'; this.a.oltre = tutta || d.tipo === 'gara'; this.a.ritmo = tutta ? Math.max(C.ritmo, .95) : C.ritmo; return this.a;
  }
}
function gioca(l, chi, seme) {
  const C = CHI[chi], r = caso(seme * 7919 + l.id.length * 31), q = dove(t, l.parte), v = l.mezzo ? crea(m, l.mezzo, q.x, q.z, q.rot) : null, piedi = v ? null : new Piedi(m), dt = PASSO; if (piedi) piedi.metti(q.x, t.altezza(q.x, q.z) + .05, q.z, q.rot);
  const K = new CacciaFinta({ t, m, posti, liv: l, seme }), P = new Partita({ liv: l, t, fis: m, v, piedi, crea: (id, x, z, r) => crea(m, id, x, z, r), mostri: K.mostri, armi: K.armi, vita: K.vita }), D = C && o.armi === 'si' && new Dito(C), pq = piedi && l.gruppo && t.posti.find(p => p.id === 'citta'), F = C && piedi && new Fante(P, C, r, new Mappa(t, m, pq.x, pq.z)), G = C && v && new Guida(P, C, seme), M = G && new Mani(C, r); let vmax = 0, mancate = 0; K.collega(P); const davanti = () => v ? [v.R[6], v.R[7], v.R[8]] : [Math.sin(q.rot), 0, Math.cos(q.rot)];
  for (let k = 0; k < 40; k++) { P.prima(dt, false); if (v) v.passo(dt, FRENA); m.avanza(dt); if (v) { v.leggi(); v.marcia = 1; v.tRetro = 0; } P.dopo(dt, false); }
  let mano = null; while (!P.fine) {
    m.urti.length = 0; P.prima(dt);
    if (G) { const a = G.scegli(), d = l.passi[P.k], c = a.passo(dt, P.veicoli); if (d.fermo && P.lontano(...P.ora.punto()) < d.raggio * .9) { c.gas = 0; c.freno = v.velocita > .7 ? 1 : 0; } v.passo(dt, M.passo(dt, v, a, c)); } else if (v) v.passo(dt, FERMO); else if (F) { mano = F.passo(dt, K); P.azione = mano.azione; piedi.passo(dt, mano.com, mano.vista); } else piedi.passo(dt, { x: 0, y: 0, scatto: false, salta: false }, q.rot);
    m.avanza(dt); if (v) v.leggi(); K.passo(dt, F ? { guarda: F.guarda, spara: mano.spara } : { guarda: davanti(), spara: v && D && D.passo(dt, K.armi) }); P.dopo(dt); vmax = Math.max(vmax, P.kmh); for (const x of P.voci) if (x === 'saltata') mancate++; P.voci.length = 0;
    if (+o.traccia && Math.floor(P.tempo / o.traccia) !== Math.floor((P.tempo - dt) / o.traccia)) console.log(`   ${P.tempo.toFixed(0)} s  ${P.pos.map(x => x.toFixed(0))}  ${P.kmh.toFixed(0)} km/h  passo ${P.k} ${P.ora.conto || ''} ${P.ora.avviso || ''}  ${G && G.cac && G.cac.b ? G.cac.b.tipo + ' ' + G.cac.b.stato + ' ' + P.lontano(G.cac.b.x, G.cac.b.z).toFixed(0) + ' m ' + (G.cac.b.salute * 100).toFixed(0) + '%' : ''} ${l.gruppo ? K.testo() : ''} ${P.salute === null ? '' : 'salute ' + P.salute.toFixed(2)} ${P.avv.map(a => `${P.lontano(a.v.pos[0], a.v.pos[2]).toFixed(0)} m ${a.fuori ? 'fuori' : (a.amm.salute * 100).toFixed(0) + '%'}`).join(' | ')}`);
  }
  const f = P.fine, extra = l.gruppo ? ` [${K.testo()}]` : ''; P.elimina(); if (v) v.elimina(); return { si: f.riuscito && (chi !== 'bravo' || f.dadi === 3), testo: `${f.riuscito ? `${f.dadi} dadi` : `NO ${f.motivo}${f.quanto ? ` (${f.quanto})` : ''}`} ${f.tempo.toFixed(0)} s, ${vmax.toFixed(0)} km/h${mancate ? `, porte mancate ${mancate}` : ''}${extra}` };
}
const parole = o._.filter(p => p in CHI), ids = o._.filter(p => !(p in CHI)), semi = String(o.semi).split(',').map(Number); let ko = 0; const t0 = Date.now();
for (const chi of parole.length ? parole : Object.keys(CHI)) for (const l of TUTTI) {
  if (ids.length ? !ids.includes(l.id) : chi === 'principiante' && TUTTI.indexOf(l) > 3 && !l.gruppo || !ids.length && chi === 'bravo' && !l.gruppo) continue; if (chi !== 'fermo' && !l.mezzo && !l.gruppo) continue; // a piedi non si guida: ci pensa livelli.mjs
  const serve = chi === 'fermo' ? 1 : chi === 'medio' ? Math.ceil(semi.length * 2 / 3) : Math.ceil(semi.length / 3), R = []; let si = 0, no = 0;
  for (const s of chi === 'fermo' ? [1] : semi) { const r = gioca(l, chi, s); R.push(r.testo); if (r.si) si++; else no++; if (!+o.traccia && !ids.length && (si >= serve || no > semi.length - serve)) break; }
  let bene = chi === 'fermo' ? !si : si >= serve; if (!bene && chi === 'medio' && !+o.traccia) { for (let s = 11; si + no < 9 && si < 5 && no < 5; s++) { const r = gioca(l, chi, s); R.push(r.testo); if (r.si) si++; else no++; } bene = si >= 5; }
  if (!bene) ko++; console.log(`${bene ? 'ok ' : 'KO '} ${chi}, ${l.nome} (${l.id}) ${l.tempi.join('/')}: ${R.join(' ; ')}`);
}
console.log(ko ? `${ko} PROBLEMI` : 'tutto bene', `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(ko ? 1 : 0);
