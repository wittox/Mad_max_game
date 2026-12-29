// I passi dei livelli con armi e bestie: uccidi, relitti, madre, resisti, tiro. Le bestie le muove mostri/motore.js: qui si decide solo quali arrivano, quando, e che cosa conta.
// Un'ondata: { t: dopo tanti secondi dall'inizio del passo | k: appena se ne sono contate tante | vicino: [punto, raggio] (la prima condizione vera basta), metti: [gruppo, ...], dillo: avviso di due secondi e mezzo, soffia: quanto resta del fuoco }
// Un gruppo: { tipo, n, a: punto del mondo | attorno: [min, max] metri da chi gioca, davanti: vero = dove si sta andando, largo: metri dello sciame, op }. sempre: { tipo, vivi, attorno, davanti, ogni, n }: ne arrivano finché ce ne sono meno di vivi
import { dove, sgombro } from './autista.js'; import { T } from '../lingua.js';
const { hypot: ip, sin, cos, atan2, min, max } = Math, lim = (x, a, b) => max(a, min(b, x));
const viva = b => !b.via && b.stato !== 'muore' && !b.finta;

/** Mette al mondo un gruppo: le pulci escono dalla sabbia, il resto dove c'è posto */
function metti(P, q) {
  const M = P.mostri, t = P.t, [x0, , z0] = P.pos, v = P.v ? P.v.vel : P.piedi.vel, forte = ip(v[0], v[2]), rot = forte > 2 ? atan2(v[0], v[2]) : P.v ? atan2(P.v.R[6], P.v.R[8]) : P.piedi.rotta, r = M.r;
  const posto = k => { if (q.a) { const p = dove(t, q.a); return [p.x + (k ? (r() - .5) * k : 0), p.z + (k ? (r() - .5) * k : 0)]; } const a = rot + (q.davanti ? (r() - .5) * (q.stretto || 1.5) : r() * 6.283), d = q.attorno[0] + r() * (q.attorno[1] - q.attorno[0]) + (q.davanti ? forte * 1.2 : 0); return [x0 + sin(a) * d, z0 + cos(a) * d]; };
  if (q.tipo === 'pulce') { // a sciame, sotto la sabbia: escono una dopo l'altra
    let n = q.n; const L = q.largo || 4; for (let g = 0; g < 12 && n > 0; g++) { const [X, Z] = posto(g * 1.5), T = M.T + .2 + r() * .3; for (let k = 0; k < n * 4 && n > 0; k++) { const a = r() * 6.283, e = L * Math.sqrt(r()), x = X + sin(a) * e, z = Z + cos(a) * e; if (!M.passabile({ tipo: 'pulce', x, z, y: t.altezza(x, z), _chiusa: !!q.casa }, x, z, 2) || q.casa && P.fis.raggioTutto(x, t.altezza(x, z) + 2, z, 0, -1.7, 0) >= 0) continue; M.crea('pulce', x, z, { stato: 'sotto', rotta: r() * 6.283, _sveglia: true, _esce: T + r() * .7, ...q.op }); n--; } } return; }
  for (let i = 0; i < q.n; i++) for (let k = 0; k < 40; k++) {
    const [x, z] = posto(k * .6), y = t.altezza(x, z), serpe = q.tipo === 'murena' || q.tipo === 'madre'; if (serpe ? !M.sabbia(x, z) : k < 39 && !M.passabile({ tipo: q.tipo, x, z, y, _chiusa: !!q.casa }, x, z, 2)) continue;
    const b = M.crea(q.tipo, x, z, { rotta: atan2(x0 - x, z0 - z), ...(q.tipo === 'paguro' ? { stato: 'alza', alza: 0, sabbia: 1, _sveglia: true } : {}), ...q.op }); if (q.tipo === 'paguro' && b.stato === 'alza') M.ev('sveglio', b, null, 1); if (serpe) b._cool = 1; break;
  }
}
/** Le ondate di un passo: si scatenano una volta sola, nell'ordine in cui le condizioni diventano vere */
class Ondate {
  constructor(P, L = [], sempre = null) { this.P = P; this.L = L.map(o => ({ ...o, fatta: false, p: o.vicino && dove(P.t, o.vicino[0]) })); this.sempre = sempre; this.t = 0; this.tS = 0; this.testo = null; this.fino = 0; }
  dico(s, n = 2.5) { this.testo = s; this.fino = this.t + n; }
  get avviso() { return this.t < this.fino ? T(this.testo) : null; }
  /** k: quante contate. -> quanto resta del fuoco, se è arrivato il vento */
  passo(dt, k) {
    const P = this.P, M = P.mostri; let soffio = null; this.t += dt; if (!M) return soffio;
    for (const o of this.L) { if (o.fatta || !(o.t !== undefined && this.t >= o.t || o.k !== undefined && k >= o.k || o.p && P.lontano(o.p.x, o.p.z) < o.vicino[1])) continue; o.fatta = true; for (const q of o.metti || []) metti(P, q); if (o.dillo) { this.dico(o.dillo); P.dice('ondata'); } if (o.soffia !== undefined) soffio = o.soffia; }
    const s = this.sempre; if (s && (this.tS -= dt) <= 0) { this.tS = s.ogni || 1; let n = 0; if (s.ricicla) { const R = P.v.R; for (const b of M.attivi) if (b.tipo === s.tipo && b.stato === 'insegue' && b.dist > s.ricicla && (b.x - P.pos[0]) * R[6] + (b.z - P.pos[2]) * R[8] < 4) { b.stato = 'tuffo'; b.t = 0; } }
      for (const b of M.attivi) if (b.tipo === s.tipo && viva(b) && b.stato !== 'aggrappata' && b.dist < 60) n++; if (n < s.vivi) metti(P, { ...s, n: min(s.n || 3, s.vivi - n) }); }
    return soffio;
  }
}
/** Conta le bestie morte, ognuna una volta. come: 'urto' = valgono solo quelle investite */
const contatore = (P, d) => { const v = { k: 0, no: 0, ultima: 0 }; v.passo = () => { if (P.mostri) for (const b of P.mostri.attivi) if (b.stato === 'muore' && !b._contata) { b._contata = true; const vale = d.tipo && b.tipo !== d.tipo ? d.vale && d.vale[b.tipo] || 0 : 1; if (!vale) continue; if (d.come && b.come !== d.come) { v.no++; continue; } v.k += vale; P.dice('uccisa'); } return v.k; }; return v; };
/** La più vicina: prima quelle del tipo che serve */
const vicina = (P, tipo) => { let m = 1e9, r = null; if (P.mostri) for (const b of P.mostri.attivi) { if (!viva(b) || tipo && b.tipo !== tipo || b.stato === 'finto') continue; const d = P.lontano(b.x, b.z); if (d < m) { m = d; r = b; } } return r; };
/** Al massimo n pulci alla volta sopra il mezzo: le altre girano attorno e aspettano (così si possono prendere) */
const frena = (P, n) => { const L = P.mostri ? P.mostri.attivi : []; let su = 0; for (const b of L) if (b.stato === 'aggrappata' || b.tipo === 'pulce' && (b.stato === 'aria' && !b._perde || b.stato === 'attacca')) su++; if (su >= n) for (const b of L) if (b.tipo === 'pulce' && b._cool < .5) b._cool = .5 + b.seme; };
const addosso = P => P.v && P.mostri ? P.mostri.attivi.reduce((n, b) => n + (b.stato === 'aggrappata'), 0) : 0;

export const PASSI = {
  uccidi(P, d) {
    const O = new Ondate(P, d.ondate, d.sempre), C = contatore(P, { tipo: d.bersaglio, come: d.come, vale: d.vale }); let sporca = 0; for (const q of d.gia || []) metti(P, q);
    return { bestie: true, vicina: () => vicina(P, d.bersaglio), punto: () => { const b = vicina(P, d.bersaglio); return b ? [b.x, b.z] : null; }, get conto() { return [min(C.k, d.quanti), d.quanti]; },
      get avviso() { return O.avviso || (O.t < sporca ? T('Valgono solo investite') : addosso(P) > 1 ? T('Sterza forte e scrollale via') : d.aiuto && C.k < 1 && O.t > 4 ? T(d.aiuto) : null); },
      passo(dt) { const no = C.no; O.passo(dt, C.passo()); if (d.addosso) frena(P, d.addosso); if (d.arena && P.mostri) for (const b of P.mostri.attivi) if (b.tipo === 'murena') { if (b.stato === 'tuffo' && b._volata) { b._volata = false; P.mostri.stordisci(b, d.arena); } else if (b.stato === 'aria') b._volata = true; b._cool = min(b._cool, 2.2); b._attesa = b.stato === 'sotto' ? (b._attesa || 0) + dt : 0; const dx = P.pos[0] - b.x, dz = P.pos[2] - b.z, e = ip(dx, dz); if (b._attesa > 5 && e > 10 && e < 36 && P.mostri.approdo(b, dx, dz)) { b.stato = 'attacca'; b.t = 0; b._preso = false; b._d = e; P.mostri.ev('attacca', b, null, .9); } } if (C.no > no) sporca = O.t + 2; return C.k >= d.quanti; } };
  },
  /** Relitti a bordo strada: i vivi respirano e si alzano, gli altri sono ferro. Chi è vivo cambia a ogni tentativo, uno per ogni terzo della fila */
  relitti(P, d) {
    const M = P.mostri, n = d.relitti.length, r = M ? M.r : Math.random, g = Math.floor(n / d.quanti), vivi = new Set(Array.from({ length: d.quanti }, (_, i) => i * g + Math.floor(r() * g))), O = new Ondate(P, d.ondate), C = contatore(P, { tipo: 'paguro' }), S = ['utilitaria', 'taxi', 'furgone', 'pattuglia', 'campagna', 'coupe']; let fino = 0;
    const L = d.relitti.map((q, i) => { const p = sgombro(P.t, q, 2.4), y = P.t.altezza(p.x, p.z), rotta = p.rot + (i * 2.4 % 1.4) - .7, v = vivi.has(i), o = { x: p.x, z: p.z, v, visto: false }; if (M) o.b = M.crea('paguro', p.x, p.z, { stato: 'finto', rotta, scocca: S[(i * 5 + 1) % 6], seme: (i * .37 + .11) % 1, attore: !v, finta: !v, ...(v && d.salute ? { salute: d.salute } : {}) });
      if (!v) { const s = [-.8, .8].flatMap(x => [0, 1.35].flatMap(h => [-2, 2].map(z => [x, h, z]))); P.muri.push(P.fis.creaFisso([s], p.x, y, p.z, [0, sin(rotta / 2), 0, cos(rotta / 2)])); } return o; });
    return { bestie: true, vicina: () => vicina(P, 'paguro'), relitti: L, get fumo() { const q = this.punto(); return !vicina(P, 'paguro') && !!q && P.lontano(...q) > 30; }, punto: () => { const b = vicina(P, 'paguro'); if (b) return [b.x, b.z]; let m = 1e9, q = null; for (const o of L) if (!o.visto && !(o.v && o.b.stato === 'muore')) { const e = P.lontano(o.x, o.z); if (e < m) { m = e; q = o; } } return q && [q.x, q.z]; }, get conto() { return [C.k, d.quanti]; },
      get avviso() { return P.tempo < fino ? T('Era solo ferro: +3 s') : O.avviso; },
      passo(dt) { O.passo(dt, C.passo()); if (d.addosso) frena(P, d.addosso); for (const o of L) { if (!o.b) continue; const b = o.b; if (!o.v) { if (b.stato !== 'finto') { b.stato = 'finto'; b.salute = 1; b.alza = 0; b.sabbia = .75; if (P.tempo > fino) { P.tempo += 3; fino = P.tempo + 2; P.dice('saltata'); } } } else if (b.stato === 'finto') b.alza = .05 + .045 * sin(P.tempo * 2.6 + o.x); if (!o.visto && P.lontano(o.x, o.z) < 15) o.visto = b.stato === 'finto' && !o.v; }
        return C.k >= d.quanti; } };
  },
  /** La Madre, in tre tempi: gira e affonda; chiama le pulci; furiosa. Il danno la ferma tre secondi a bocca aperta dopo ogni affondo */
  madre(P, d) {
    const M = P.mostri, a = dove(P.t, d.dove), b = M && M.crea('madre', a.x, a.z, { rotta: a.rot, _sveglia: true }), O = new Ondate(P); let fase = 1, tP = 0, giu = 0, s0 = 1; const dura = d.dura || 1; if (b) { b._casa = [a.x, a.z]; b._cool = 3; } const pulci = n => metti(P, { tipo: 'pulce', n, attorno: [9, 15], largo: 5 });
    return { bestie: true, madre: b, vicina: () => b && viva(b) ? b : null, barra: 'La Madre', get salute() { return b ? b.salute : 1; }, get fase() { return fase; }, punto: () => b ? [b.x, b.z] : null, get resta() { return T('Le restava il {n}%', { n: Math.ceil(b.salute * 100) }); },
      get avviso() { return O.avviso || (b.stato === 'stordito' && giu < 4 ? T('Adesso! Mira alla gola') : addosso(P) > 1 ? T('Sterza forte e scrollale via') : P.lontano(a.x, a.z) > 380 ? T('Torna nel suo mare') : null); },
      passo(dt) {
        if (!b) return false; O.passo(dt, 0); b._sveglia = true; frena(P, 2); if (b.stato === 'stordito' && b.t < dt * 1.5) giu++; if (b.salute > 0 && b.salute < s0) b.salute = s0 - (s0 - b.salute) * dura; const s = s0 = b.salute; if (s <= 0 || b.stato === 'muore') return b.t > 1.2; let n = 0; for (const q of M.attivi) if (q.tipo === 'pulce' && viva(q)) n++;
        if (fase === 1 && s < .67) { fase = 2; tP = 0; O.dico('Chiama le pulci!'); P.dice('ondata'); M.ev('verso', b, null, 1); } if (fase === 2 && s < .34) { fase = 3; tP = 9; O.dico('È furiosa!'); P.dice('ondata'); M.ev('verso', b, null, 1); }
        if (fase > 1 && (tP -= dt) <= 0 && n < 6) { tP = fase === 2 ? 11 : 17; pulci(fase === 2 ? 5 : 3); }
        b._cool = min(b._cool, fase === 3 ? 1.2 : fase === 2 ? 3 : 4); return false; } };
  },
  /** Resistere accanto a un fuoco che cala. Finché arde le bestie girano al largo; tenendo premuto si butta altra legna. I dadi li dà quante se ne abbattono */
  resisti(P, d) {
    const p = sgombro(P.t, d.fuoco, 1.2), f = { x: p.x, z: p.z, rot: p.rot, y: P.t.altezza(p.x, p.z), k: d.parte ?? .8, acceso: true, gesto: 'Legna', tappe: [], forza: 1 }, O = new Ondate(P, d.ondate, d.sempre), C = contatore(P, {}); let qui = false, spinge = false, vento = 0; const fuochi = [f];
    f.corpo = P.fis.creaRoccia('bracere', () => { const o = []; for (let i = 0; i < 8; i++) for (const y of [0, .9]) o.push([cos(i * .785) * .3, y, sin(i * .785) * .3]); return o; }, null, f.x, f.y, f.z, [0, 0, 0, 1], 4);
    return { bestie: true, vicina: () => vicina(P), fuochi, fiamma: f, limite: d.secondi, quota: () => f.y, gesto: 'Legna', get quale() { return 0; }, get vicino() { return qui && f.k < .93 && vento <= 0; }, get quanto() { return f.k; }, get conto() { return [C.k, d.voti[0]]; }, get resta() { return T('Mancavano {n} secondi', { n: Math.ceil(d.secondi - P.tempo) }); },
      get fumo() { return P.lontano(f.x, f.z) > 16 || f.k < .3; }, punto: () => { if (P.lontano(f.x, f.z) > 16 || f.k < .3) return [f.x, f.z]; const b = vicina(P); return b ? [b.x, b.z] : null; },
      get avviso() { return O.avviso || (!f.acceso ? vento > 0 ? T('Troppo vento per accendere') : qui ? P.azione ? null : T('Riaccendi il fuoco') : T('Il fuoco è spento!') : f.k < .4 ? T('Il fuoco cala') : null); },
      passo(dt) {
        const s = O.passo(dt, C.passo()); if (s !== null) { f.k = min(f.k, s); vento = d.vento || 0; } vento -= dt; qui = P.lontano(f.x, f.z) < 2.1; spinge = qui && P.azione && vento <= 0; f.k = lim(f.k + (spinge ? d.legna || .4 : -1 / d.dura) * dt, 0, 1); const era = f.acceso; f.acceso = f.k > (era ? .16 : .3); if (f.acceso && !era) P.dice('acceso'); if (!f.acceso && era) P.dice('spento'); f.forza = .35 + f.k * .75;
        if (P.tempo < d.secondi) return false; P.voto = C.k >= d.voti[0] ? 3 : C.k >= d.voti[1] ? 2 : 1; return true; } };
  },
  /** Bidoni su trespoli: { metro (sulla via), lato, alto }. Vale ognuno che finisce per terra */
  tiro(P, d) {
    const L = d.bersagli.map(([metro, lato, alto = .9]) => { const q = P.L[min(P.L.length - 2, metro)], p = sgombro(P.t, [q.x + q.tz * lato, q.z - q.tx * lato], .8), y = P.t.altezza(p.x, p.z), w = .34; P.muri.push(P.fis.creaFisso([[-w, w].flatMap(x => [-w, w].flatMap(z => [-1, alto].map(h => [x, h, z])))], p.x, y, p.z, [0, 0, 0, 1])); const b = P.bidone(p.x, p.z, 30, alto); b.spinto = (D, k) => { P.fis.bi.ActivateBody(b.corpo.GetID()); b.corpo.SetLinearVelocity(new P.fis.J.Vec3(D[0] * k, 1.2 + k * .2, D[2] * k)); }; return { x: p.x, z: p.z, y, alto, rot: atan2(q.tx, q.tz), b, y0: y + alto + .46, giu: false }; }), O = new Ondate(P, d.ondate); let k = 0, t = 0;
    P.avv.bersagli = L.map(o => o.b); const avanti = o => { const R = P.v.R, l = P.lontano(o.x, o.z); return l + ((o.x - P.pos[0]) * R[6] + (o.z - P.pos[2]) * R[8] < -3 ? 250 : 0); };
    const meta = () => { let m = 1e9, r = null; for (const o of L) if (!o.giu) { const q = avanti(o); if (q < m) { m = q; r = o; } } return r && [r.x, r.z]; };
    return { bestie: false, trespoli: L, punto: meta, get fumo() { const q = meta(); return !!q && P.lontano(...q) > 55; }, vicina: () => vicina(P), get conto() { return [min(k, d.quanti), d.quanti]; }, get avviso() { return O.avviso || (k < 1 && O.t > 5 && O.t < 12 ? T('Tieni premuto Spara') : null); },
      passo(dt) { O.passo(dt, k); if (d.addosso) frena(P, d.addosso); if (t++ % 6) return false; for (const o of L) if (!o.giu) { const c = o.b.corpo.GetPosition(), q = o.b.corpo.GetRotation(); if (c.GetY() < o.y0 - .3 || ip(c.GetX() - o.x, c.GetZ() - o.z) > .55 || 1 - 2 * (q.GetX() ** 2 + q.GetZ() ** 2) < .6) { o.giu = o.b.giu = true; k++; P.dice('giu'); } } return k >= d.quanti; } };
  },
};

