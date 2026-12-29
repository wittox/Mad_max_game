// Le regole dei livelli. Partita: un livello che si gioca, senza grafica (gira anche nelle prove). Motore: partenza, conto alla rovescia, esito, salvataggio, uscita.
import { Autista, Ammacchi, linea, dove, sgombro, piuVicino } from './autista.js';
import { aperti, GRUPPI } from './elenco.js'; import { PASSI } from './bestie.js'; import { T as D, decimale } from '../lingua.js'; // D: che cosa si legge (T qui sono i tempi)
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), FERMO = { sterzo: 0, gas: 0, freno: 0 }, FRENA = { sterzo: 0, gas: 0, freno: 1 }, CHIAVE = 'ruggine.livelli';
/** Metri -> 45 m, 320 m, 1,2 km: da lontano bastano le decine */
export const metri = d => d < 995 ? D('{n} m', { n: d < 100 ? Math.round(d) : Math.round(d / 10) * 10 }) : D('{n} km', { n: decimale(d / 1000, 1) });
export const NOMI = { ruggine: 'Ruggine', toro: 'Spazzaneve', ariete: 'Ariete', stambecco: 'Trampoli', scorpione: 'Scorpione', mammut: 'Mammut', cerasta: 'Scheggia', moto: 'Calabrone' };

/** Ogni passo: { punto() -> [x, z] del prossimo segno, passo(dt) -> true quando è fatto, conto?, avviso?, salute? } e i segni da disegnare: porte, cose, fuochi */
const TIPI = {
  vai(P, d) { const a = dove(P.t, d.a), y = P.t.altezza(a.x, a.z), r = d.raggio || 12; return { arrivo: a, punto: () => [a.x, a.z], get avviso() { return d.fermo && P.lontano(a.x, a.z) < r + 260 ? P.lontano(a.x, a.z) < r ? D('Fermati qui') : D('Frena!') : null; }, passo: () => P.lontano(a.x, a.z) < r && Math.abs(P.pos[1] - y) < 7 && (!d.fermo || P.kmh < 4) }; },
  porte(P, d) {
    const L = P.L, G = []; if (d.punti || d.dove) for (const q of d.punti || d.dove) G.push(dove(P.t, q)); else { const fine = d.a < 0 ? L.length + d.a : d.a || L.length - 4, n = Math.max(1, Math.round((fine - (d.da || 60)) / d.ogni)); for (let k = 0; k <= n; k++) G.push(L[Math.round(d.da + (fine - d.da) * k / n)]); }
    let u = 0; const porte = G.map(p => { u = piuVicino(L, p.x, p.z, u); const q = L[u]; return { x: p.x, z: p.z, tx: q.tx, tz: q.tz, largo: d.largo || 6.2, stile: d.stile || 'fuoco', fatta: false }; }); if (d.stile === 'fuoco') for (const g of porte) g.bidoni = [1, -1].map(s => P.bidone(g.x + g.tz * g.largo * s, g.z - g.tx * g.largo * s, 24));
    let k = 0, detto = 0; return { porte, get quale() { return k; }, punto: () => k < porte.length ? [porte[k].x, porte[k].z] : null, get conto() { return [k, porte.length]; },
      passo() { // chi passa di fianco a una porta non torna indietro: paga quattro secondi e va avanti
        for (let i = k; i < Math.min(k + 3, porte.length); i++) { const g = porte[i], dx = P.pos[0] - g.x, dz = P.pos[2] - g.z, av = dx * g.tx + dz * g.tz, p = g.prima; g.prima = av; if (p !== undefined && p < 0 && av >= 0 && av - p < 3) { const l = Math.abs(dx * g.tz - dz * g.tx), dentro = l < g.largo + 1.6, perse = i - k + (dentro ? 0 : 1); if (l > (d.fuori || 26)) continue; if (perse) { P.tempo += 4 * perse; P.dice('saltata'); detto = P.tempo + 2.5; } else P.dice('porta'); k = i + 1; g.fatta = dentro; break; } } return k >= porte.length; },
      get avviso() { return P.tempo < detto ? D('Porta mancata: +4 s') : null; } };
  },
  raccogli(P, d) {
    const cose = d.cose.map(q => ({ ...sgombro(P.t, q), tipo: d.che || 'tanica', presa: false })); let k = 0; for (const c of cose) c.y = P.t.altezza(c.x, c.z);
    const vicina = () => { let m = 1e9, r = null; for (const c of cose) if (!c.presa) { const q = P.lontano(c.x, c.z); if (q < m) { m = q; r = c; } } return r; }; return { cose, vicina, punto: () => { const c = vicina(); return c && [c.x, c.z]; }, get conto() { return [k, cose.length]; }, passo() { for (const c of cose) if (!c.presa && P.lontano(c.x, c.z) < 3.2 + (P.v ? .6 : 0)) { c.presa = true; k++; P.dice('presa'); } return k >= cose.length; } };
  },
  butta(P, d) {
    const F = d.file.map(([m, lato]) => { const p = P.L[Math.min(P.L.length - 2, m)], o = []; for (let r = 0; r < 3; r++) for (let c = 0; c <= r; c++) { const a = r * .95, l = lato + (c - r / 2) * .82; o.push(P.bidone(p.x + p.tx * a + p.tz * l, p.z + p.tz * a - p.tx * l, 24)); } return { x: p.x, z: p.z, b: o }; });
    let giu = 0, t = 0; return { file: F, punto: () => { let m = 1e9, r = null; for (const f of F) { const su = f.b.filter(b => !b.giu).length; if (!su) continue; const g = P.v.R, q = P.lontano(f.x, f.z) + (su < 4 ? 400 : 0) + ((f.x - P.pos[0]) * g[6] + (f.z - P.pos[2]) * g[8] < -4 ? 300 : 0); if (q < m) { m = q; r = [f.x, f.z]; } } return r; }, get conto() { return [Math.min(giu, d.quanti), d.quanti]; },
      passo() { if (t++ % 6) return false; for (const f of F) for (const b of f.b) if (!b.giu) { const p = b.corpo.GetPosition(), q = b.corpo.GetRotation(); if (1 - 2 * (q.GetX() ** 2 + q.GetZ() ** 2) < .6 || Math.hypot(p.GetX() - b.x, p.GetZ() - b.z) > 1.5) { b.giu = true; giu++; P.dice('giu'); } } return giu >= d.quanti; } };
  },
  salta(P, d) { // vuoto: si salta da una parte o dall'altra, tutte e due valgono. Chi passa di là senza aver saltato (sotto o di fianco) si gira e ci riprova dal lato dove si trova
    const c = d.vuoto && dove(P.t, d.vuoto), a = d.a && dove(P.t, d.a), yc = c && P.t.altezza(c.x, c.z), m = c && Math.hypot(a.x - c.x, a.z - c.z), ux = c && (a.x - c.x) / m, uz = c && (a.z - c.z) / m, G = d.rincorsa || 130;
    const oltre = p => (p[0] - c.x) * ux + (p[2] - c.z) * uz, segno = q => [c.x + ux * q, c.z + uz * q]; // metri al di là del centro del vuoto, dalla parte di a
    let da = null, t = 0, su = 0, detto = null, fino = 0, ok = 0, alto = 0, w = 1, girato = null; const dico = (s, n = 2.5) => { detto = s; fino = P.tempo + n; };
    return { punto: () => !c ? a && [a.x, a.z] : segno(girato === false ? -G * w : oltre(P.pos) * w < -84 ? -80 * w : m * w), get verso() { return { gira: girato === false, x: ux * w, z: uz * w }; }, // prima dove girarsi, poi l'inizio della rampa, poi dall'altra parte
      get avviso() { return P.tempo < fino ? detto : girato === false ? D('Scendi e girati') : null; }, get resta() { return P.k ? D('Un salto su due') : ''; }, passo(dt) {
      const v = P.v, vola = v.ruote.every(o => !o.aTerra); alto -= dt; if (c && P.lontano(c.x, c.z) < 45) { const h = v.pos[1] - yc; if (h > 7) alto = 5; if (alto > 0 && h < 3.5 && !ok && Math.abs(oltre(v.pos)) < 17) { P.perde(D('Caduto nel vuoto')); return false; } }
      if (ok) { if (v.R[4] < .6) { ok = .001; dico(D('Atterra dritto')); } /* di là c'è: vale quando si è rialzato */ else if ((ok += dt) > .8) return true; return false; }
      if (vola) { if (!da) { da = [...v.pos]; t = 0; } t += dt; su = Math.hypot(v.pos[0] - da[0], v.pos[2] - da[2]); if (t > .3 && su > 5) dico(D('{n} metri', { n: su.toFixed(0) })); }
      else if (da) { if (t > .3 && su > 5) { dico(su < (d.metri || 0) ? D('{n} metri, ne servono {m}', { n: su.toFixed(0), m: d.metri }) : D('{n} metri', { n: su.toFixed(0) })); if (su >= (d.metri || 0) && t >= (d.tempo || 0) && (!c || oltre(da) * oltre(v.pos) < 0)) ok = .001; } da = null; }
      if (c && !ok && !vola) { const q = oltre(v.pos) * w; if (girato === null || q < 14 - G) girato = q < 14 - G; else if (q > m + 20) { w = -w; girato = false; dico(D('Mancato: girati e riprova'), 4); } } return false; } };
  },
  velocita(P, d) { let max = 0, k = 1; const F = [P.L[0], P.L[P.L.length - 1]]; return { punto: () => [F[k].x, F[k].z], get avviso() { return D('{n} di {m} all\'ora', { n: Math.round(max), m: d.kmh }); }, get resta() { return this.avviso; }, passo() { if (P.lontano(F[k].x, F[k].z) < 30) k = 1 - k; if (P.v.ruote.some(o => o.aTerra)) max = Math.max(max, P.v.kmh); return max >= d.kmh; } }; },
  porta(P, d) { // carico delicato: lo rovinano i colpi, le buche prese forte e le inclinazioni
    const v = TIPI.vai(P, d); let s = 1, t = 0; return { ...v, barra: 'Carico', get salute() { return s; }, get avviso() { return t > 0 ? D('Piano!') : null; }, passo(dt) { const c = P.amm.colpo, i = Math.acos(lim(P.v.R[4], -1, 1)) * 57.3; let giu = c > .25 ? (c - .15) / d.regge * 4 : 0; if (i > 13) giu += (i - 13) * .012 * dt; const sc = Math.max(...P.v.ruote.map(o => o.aTerra ? Math.abs(o.velCompr) : 0)); if (sc > 1.3) giu += (sc - 1.3) * .28 * dt; if (giu > 1e-4) t = .8; else t -= dt; s = Math.max(0, s - giu); if (s <= 0) P.perde(D('Carico perso')); return v.passo(dt); } };
  },
  sperona(P, d) {
    const L = P.avv.filter(a => d.tutti || a.preda); const viva = () => { let m = 1e9, r = null; for (const a of L) if (!a.fuori) { const q = P.lontano(a.v.pos[0], a.v.pos[2]); if (q < m) { m = q; r = a; } } return r; };
    return { viva, punto: () => { const a = viva(); return a && [a.v.pos[0], a.v.pos[2]]; }, get conto() { return L.length > 1 ? [L.filter(a => a.fuori).length, L.length] : null; }, get avviso() { const a = viva(); return a ? D('{nome}: {n}%', { nome: D(NOMI[a.id]), n: Math.ceil(a.amm.salute * 100) }) : null; }, get resta() { return this.conto ? null : this.avviso; }, passo: dt => { const b = viva(); for (const a of L) if (a.preda) a.a.vmax = a.d.kmh / 3.6 * lim(1.1 - (P.lontano(a.v.pos[0], a.v.pos[2]) - 14) / 90, .45, 1); const q = b ? P.lontano(b.v.pos[0], b.v.pos[2]) : 99; if (q < 3.4 || (q < 7 && P.muso(P.v) === .35)) b.amm.salute = Math.max(0, b.amm.salute - dt * .06); if (L.some(a => a.arrivato && !a.fuori)) P.perde(D('Ti è scappato')); return L.every(a => a.fuori); } };
  },
  scappa(P, d) { const v = TIPI.vai(P, d), L = P.L; let j = 0; return { ...v, punto: () => { const q = (Math.floor((j + 40) / 190) + 1) * 190; return q > L.length - 60 ? v.punto() : [L[q].x, L[q].z]; }, passo: dt => { j = piuVicino(L, P.pos[0], P.pos[2], j - 20, j + 120); return v.passo(dt); }, get resta() { return D('Mancavano {d}', { d: metri(P.lontano(...v.punto())) }); }, get avviso() { return P.avv.some(a => !a.fuori && P.lontano(a.v.pos[0], a.v.pos[2]) < 14) ? D('Ti stanno addosso') : null; } }; },
  gara(P, d) { for (const a of P.avv) { a.a.oltre = true; a.r0 = a.a.ritmo; } let tE = 0; const n = Math.max(2, Math.round(P.L.length / d.ogni)), p = TIPI.porte(P, { da: Math.round(P.L.length / n), a: -10, ogni: d.ogni, stile: 'stracci', largo: 7 }); const posto = () => 1 + P.avv.filter(a => a.arrivato || (a.a.j || 0) > P.j).length; return { ...p, get quale() { return p.quale; }, get conto() { return p.conto; }, get avviso() { return D('{n}° di {m}', { n: posto(), m: P.avv.length + 1 }); }, passo(dt) { P.j = piuVicino(P.L, P.pos[0], P.pos[2], P.j - 20, P.j + 80); if ((tE -= dt) <= 0) { tE = .5; for (const a of P.avv) { const m = (a.a.j || 0) - P.j; a.a.ritmo = a.r0 * lim(1 - (m - 15) / 260, .62, 1.12); a.a.vmax = (a.d.kmh || 200) / 3.6 * lim(1 - (m - 15) / 260, .55, 1.1); } } if (!p.passo(dt)) return false; const q = posto(); P.voto = 4 - q; if (P.voto < 1) P.perde(D('Arrivato ultimo')); return true; } }; },
  apiedi(P, d) {
    const fuochi = d.fuochi.map(q => { const p = q.y === undefined ? sgombro(P.t, q, .9) : dove(P.t, q); return { ...p, y: q.y === undefined ? P.t.altezza(p.x, p.z) : P.t.posti.find(o => o.id === q.posto).y + q.y, gesto: q.gesto || d.gesto, tiene: q.tiene || d.tiene, dillo: q.dillo, tappe: (q.tappe || []).map(([x, y, z]) => ({ ...dove(P.t, { posto: q.posto, x, z }), y: P.t.posti.find(o => o.id === q.posto).y + y })), getto: q.getto && dove(P.t, { posto: q.posto, x: q.getto[0], z: q.getto[2] }), acceso: false, k: 0 }; }); fuochi.forEach((f, i) => { const g = d.fuochi[i].getto; if (g) f.getto.y = P.t.posti.find(o => o.id === d.fuochi[i].posto).y + g[1]; }); for (const f of fuochi) if (!f.getto) f.corpo = P.fis.creaRoccia('bracere', () => { const o = []; for (let i = 0; i < 8; i++) for (const y of [0, .9]) o.push([Math.cos(i * .785) * .3, y, Math.sin(i * .785) * .3]); return o; }, null, f.x, f.y, f.z, [0, 0, 0, 1], 4);
    let k = 0, qui = false, tC = 0, detto = 0, u = 0; const buoni = [], segno = () => fuochi[k].tappe[u] || fuochi[k]; return { fuochi, quota: () => k < fuochi.length ? segno().y : 0, get gesto() { return fuochi[Math.min(k, fuochi.length - 1)].gesto; }, get quale() { return k; }, get vicino() { return qui; }, get quanto() { return k < fuochi.length ? fuochi[k].k : 0; }, punto: () => k < fuochi.length ? [segno().x, segno().z] : null, get conto() { return [k, fuochi.length]; }, get avviso() { const f = fuochi[k]; return !f ? null : P.tempo < detto ? D('Caduto: +3 s') : qui ? P.azione ? null : D('Tieni premuto {gesto}', { gesto: D(f.gesto) }) : f.dillo && P.lontano(f.x, f.z) < 45 && P.pos[1] < f.y - 1 ? D(f.dillo) : null; },
      passo(dt) { // chi cade da una scala o da un tetto torna dov'era un attimo prima, e paga tre secondi
        const p = P.piedi, b = buoni[0]; if (p.aTerra && !p.sulTerreno) { if ((tC -= dt) <= 0) { tC = .2; buoni.push([...p.pos, p.rotta]); if (buoni.length > 5) buoni.shift(); } } else if (p.aTerra && b && b[1] - p.pos[1] > 2.5) { p.metti(b[0], b[1] + .05, b[2], b[3]); buoni.length = 0; P.tempo += 3; detto = P.tempo + 2.5; P.dice('saltata'); }
        const f = fuochi[k], S = f.tappe; for (let i = u; i < S.length; i++) if (P.lontano(S[i].x, S[i].z) < 1.7 && Math.abs(P.pos[1] - S[i].y) < 1.5) u = i + 1; while (u && P.pos[1] < S[u - 1].y - 4) u--; // la salita: si indica il pianerottolo dopo; chi torna giù ricomincia da lì
        qui = P.lontano(f.x, f.z) < 1.9 && Math.abs(P.pos[1] - f.y) < 2; f.k = qui && P.azione ? f.k + dt / f.tiene : Math.max(0, f.k - dt); if (f.k >= 1) { f.acceso = true; f.k = 1; k++; u = 0; qui = false; P.dice('acceso'); } return k >= fuochi.length; } };
  },
  ...PASSI,
};

export class Partita {
  /** v: il Veicolo di chi gioca, oppure null e piedi: chi cammina. crea(id, x, z, rot) -> Veicolo degli altri. mostri, armi, vita: servono ai livelli con le bestie (vedi bestie.js) */
  constructor({ liv, t, fis, v = null, piedi = null, crea, mostri = null, armi = null, vita = null }) {
    this.mostri = mostri; this.armi = armi; this.vita = vita; this.liv = liv; this.t = t; this.fis = fis; this.v = v; this.piedi = piedi; this.tempo = 0; this.fine = null; this.voci = []; this.azione = false; this.j = 0; this.tFermo = 0; this.voto = null; this.L = linea(t, liv.via); this.bidoni = []; this.avv = []; this.linee = liv.passi.map(d => d.via ? linea(t, d.via) : this.L);
    for (const b of liv.barriere || []) { for (const [y, n] of [[0, 8], [1, 6]]) for (let k = 0; k < n; k++) { const p = dove(t, { ...b, lato: (k - (n - 1) / 2) * 1.12 }); this.bidone(p.x, p.z, 70, y * .9); } }
    this.muri = (liv.muri || []).map(q => { const p = dove(t, q), w = q.largo / 2; return fis.creaFisso([[-w, w].flatMap(x => [-.6, .6].flatMap(z => [-1, 6].map(y => [x, y, z])))], p.x, t.altezza(p.x, p.z), p.z, [0, Math.sin(p.rot / 2), 0, Math.cos(p.rot / 2)]); });
    for (const d of liv.avversari || []) { const p = dove(t, d.dove), w = crea(d.mezzo, p.x, p.z, p.rot); this.avv.push({ id: d.mezzo, d, v: w, preda: !!d.preda, amm: new Ammacchi(w, d.resiste || 20, 1, liv.botta || 1), fuori: false, tRov: 0, a: new Autista(w, { L: this.L, umore: d.umore === 'scappa' ? 'segue' : d.umore, ritmo: d.ritmo ?? .85, vmax: (d.kmh || 200) / 3.6, seme: this.avv.length + 1, corsia: d.umore === 'segue' ? (d.dove.lato || 0) * .6 : 0, bersaglio: d.umore === 'insegue' ? v || { get pos() { return piedi.pos; }, R: [1, 0, 0, 0, 1, 0, 0, 0, 1], vel: [0, 0, 0] } : null }) }); }
    this.veicoli = [v, ...this.avv.map(a => a.v)].filter(Boolean); this.amm = v && new Ammacchi(v, liv.resiste || 40, 1, (liv.botta || 2) * .5); this.passi = liv.passi.map((d, k) => { this.L = this.linee[k]; return TIPI[d.tipo](this, d); }); this.k = 0; this.L = this.linee[0];
  }
  get pos() { return this.v ? this.v.pos : this.piedi.pos; }
  get kmh() { return this.v ? this.v.kmh : Math.hypot(this.piedi.vx, this.piedi.vz) * 3.6; }
  get ora() { return this.passi[Math.min(this.k, this.passi.length - 1)]; }
  get limite() { return this.ora.limite || (this.liv.tempi ? this.liv.tempi[2] : 0); }
  get salute() { return this.ora.salute ?? (this.liv.resiste ? this.amm.salute : null); }
  lontano(x, z) { return Math.hypot(this.pos[0] - x, this.pos[2] - z); }
  /** Quanto mancava, per chi ha perso: '19 di 24', '151 di 160 all'ora', 'Mancavano 40 m' */
  get quanto() { const o = this.ora, q = o.punto(); return this.voto !== null ? '' : o.resta ?? (o.conto ? D('{a} di {b}', { a: o.conto[0], b: o.conto[1] }) : q ? D('Mancavano {d}', { d: metri(this.lontano(...q)) }) : ''); }
  dice(che) { this.voci.push(che); }
  perde(motivo) { if (!this.fine) { this.fine = { riuscito: false, motivo, tempo: this.tempo, dadi: 0, quanto: this.quanto }; this.dice('perso'); } }
  /** Un bidone che si può buttare giù: è nostro, non fra quelli del mondo */
  bidone(x, z, massa, su = 0) { const b = { x, z, y: this.t.altezza(x, z) + .46 + su, giu: false }; b.corpo = this.fis.creaBidone(x, b.y, z, .29, .88, massa); this.fis.oggetti.pop(); this.bidoni.push(b); return b; }
  /** Prima del passo di fisica: chi guida gli altri mezzi. via: false finché non si parte */
  prima(dt, via = true) { for (const a of this.avv) a.v.passo(dt, !via || a.fuori || !(a.sveglio ||= !a.d.quando || this.lontano(a.v.pos[0], a.v.pos[2]) < a.d.quando) ? (a.v.velocita > .5 ? FRENA : FERMO) : a.a.passo(dt, this.veicoli)); }
  /** Chi colpisce con il muso si ammacca un terzo di chi viene colpito di fianco o da dietro; le botte della strada, con nessuno vicino, contano un quarto */
  muso(v) { const R = v.R; let solo = .25; for (const o of this.veicoli) if (o !== v) { const dx = o.pos[0] - v.pos[0], dz = o.pos[2] - v.pos[2], d = Math.hypot(dx, dz); if (d < 7.5 && v.velocita > 2 && (dx * R[6] + dz * R[8]) > d * .72) return .35; if (d < 9) solo = 1; } return solo; }
  /** Dopo il passo di fisica: ammaccature, regole, tempo */
  dopo(dt, via = true) {
    this.tFermo = this.v && Math.abs(this.v.velocita) < 4 ? this.tFermo + dt : 0; const fermo = this.tFermo > 3 ? .15 : 1; // chi sta fermo ad aspettare non vince: chi gli viene addosso si ammacca poco
    for (const a of this.avv) { a.v.leggi(); a.amm.passo(dt, this.muso(a.v) * fermo); if (!via || a.fuori) continue; if (a.a.arrivato && !a.arrivato) { a.arrivato = true; if (a.a.oltre) a.a.umore = 'fermo'; } a.tRov = a.v.R[4] < .35 ? a.tRov + dt : 0; if (a.d.umore !== 'fermo' && (a.amm.salute <= 0 || a.tRov > 1.6)) { a.fuori = true; if (a.tRov) a.v.spento = true; this.dice('fuori'); } if (a.v.kmh > 0 && a.d.umore === 'insegue' && a.amm.colpo > 1.5) a.a.respiro = 1.1; }
    if (this.amm) this.amm.passo(dt, this.avv.length ? this.muso(this.v) : 1); if (!via || this.fine) return; this.tempo += dt;
    if (this.ora.passo(dt) && !this.fine) { this.k++; if (this.k >= this.passi.length) this.vince(); else { this.L = this.linee[this.k]; this.dice('passo'); } }
    if (!this.fine && this.limite && this.tempo > this.limite) this.perde(D('Tempo scaduto')); if (!this.fine && this.liv.resiste && this.amm && this.amm.salute <= 0) this.perde(D('Mezzo distrutto'));
  }
  vince() { const T = this.liv.tempi, t = this.tempo; this.fine = { riuscito: true, motivo: '', tempo: t, dadi: this.voto ?? (!T || t <= T[0] ? 3 : t <= T[1] ? 2 : 1) }; this.dice('vinto'); }
  elimina() { if (this.mostri && this.passi.some(p => p.bestie !== undefined)) this.mostri.svuota(); for (const a of this.avv) a.v.elimina(); for (const m of this.muri) this.fis.togli(m); for (const b of this.bidoni) this.fis.togli(b.corpo); for (const p of this.passi) for (const f of p.fuochi || []) if (f.corpo) this.fis.togli(f.corpo); this.avv = []; this.bidoni = []; this.muri = []; }
}

/** Dalla memoria si prende solo ciò che ha senso: { [id]: { dadi: 0..3, tempo } } */
export function leggiSalvati(L) { let s = {}; const o = {}; try { s = JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch { /* memoria non disponibile */ } for (const l of L) { const q = s[l.id]; if (q && Number.isFinite(q.dadi) && Number.isFinite(q.tempo) && q.tempo > 0) o[l.id] = { dadi: lim(Math.round(q.dadi), 0, 3), tempo: q.tempo }; } return o; }

/** Contro la Madre sono troppo poco: due morsi e sono a pezzi. Si parte con il mezzo del livello */
const LEGGERI = new Set(['ruggine', 'moto', 'cerasta', 'scorpione']);
export class Motore {
  /** gioco: ciò che serve dal gioco (vedi principale.js); segni: la grafica (o null); Schermo: la classe delle schermate */
  constructor({ livelli, gioco, segni, Schermo }) {
    this.L = livelli; this.g = gioco; this.segni = segni; this.salvati = leggiSalvati(livelli); this.stato = 'spento'; this.p = null; this.liv = null; this.n = 0; this.tiene = false;
    this.schermo = new Schermo({ livelli, salvati: this.salvati, alEsplora: () => this.esplora(), alLivello: id => this.scegli(id), alAnnulla: () => { this.n++; }, alRiprova: () => this.riprova(), alAvanti: () => { const q = this.prossimo(); if (q) this.scegli(q); else this.menu(); }, alMenu: () => this.menu(),
      alEsci: () => this.esci(), alPannello: a => gioco.pannello(a), alDado: () => gioco.suona('dado'), immagini: gioco.immagini, nomi: NOMI, gruppi: GRUPPI, aperto: l => this.aperti().has(l.id), mezzoDi: l => this.mezzoDi(l) });
  }
  get attivo() { return this.stato !== 'spento'; }
  /** Chi gioca può muoversi? Prima del VIA e dopo la fine il mezzo frena da solo */
  get libero() { return this.stato === 'spento' || this.stato === 'gioca'; }
  aperti() { return aperti(this.L, this.salvati); }
  prossimo() { const i = this.L.indexOf(this.liv), a = this.aperti(), q = this.L[i + 1]; return q && a.has(q.id) ? q.id : null; }
  /** Dalla schermata iniziale o dalla lista al gioco libero */
  esplora() { this.n++; this.schermo.lista(false); if (this.attivo) this.esci(); else this.g.parti(false); }
  menu() { this.n++; if (this.attivo) this.esci(); this.schermo.lista(true); }
  /** Il mezzo di un livello: dove si sceglie, quello che chi gioca guida di solito (Ruggine no: contro la Madre è troppo poco) */
  mezzoDi(l) { if (!l.sceglie) return l.mezzo; const q = this.attivo && this.tornoA ? this.tornoA : this.g.ricorda ? this.g.ricorda() : null, id = q && q.def && q.def.id; return id && !LEGGERI.has(id) ? id : l.mezzo; }
  prepara(l) { return this.g.prepara([this.mezzoDi(l) || l.vicino, ...(l.avversari || []).map(a => a.mezzo)]); }
  async scegli(id) { // la lista resta aperta finché il mezzo è pronto e si è fatto buio: sotto c'è ancora il titolo; conta solo l'ultima targa toccata
    const l = this.L.find(l => l.id === id); if (!l || !this.aperti().has(id)) return; const n = ++this.n; try { await this.prepara(l); } catch (e) { console.warn('livello:', e); if (n === this.n) this.schermo.dillo(D('Non è partito, riprova')); return; } if (n !== this.n) return;
    this.g.parti(true); if (!this.attivo) this.tornoA = this.g.ricorda(); this.stato = 'carica'; this.liv = l; this.g.buio(() => { if (n === this.n) { this.schermo.lista(false); this.stato = 'carica'; this.liv = l; this.parte(false); } }); // si riscrivono: un'uscita chiesta un attimo prima li ha appena cancellati
  }
  riprova() { if (!this.attivo || !this.liv) return; const n = ++this.n; this.stato = 'carica'; this.g.buio(() => { if (n === this.n && this.liv) this.parte(true); }); }
  smonta() { if (this.segni) this.segni.via(); if (this.p) this.p.elimina(); this.p = null; this.schermo.via(); this.tiene = false; }
  /** Al buio: tutto al suo posto, da capo */
  parte(ancora) {
    this.smonta(); const l0 = this.liv, l = l0.sceglie ? { ...l0, mezzo: this.mezzoDi(l0) } : l0, q = dove(this.g.t, l.parte); this.g.metti(l, q); const { v, piedi } = this.g.io(); this.p = new Partita({ liv: l, t: this.g.t, fis: this.g.fis, v: l.mezzo ? v : null, piedi: l.mezzo ? null : piedi, crea: (id, x, z, r) => this.g.crea(id, x, z, r), mostri: this.g.mostri || null, armi: this.g.armi || null, vita: this.g.vita || null }); this.aspetta = l.bestie || l.gruppo ? 30 : 0;
    if (this.segni) this.segni.prepara(this.p); this.stato = 'conto'; this.tc = ancora ? 2.95 : 0; this.detto = ancora ? 1 : 4; const c = this.g.comandi ? this.g.comandi(l, this.salvati) : null; this.aiuto = l.mezzo ? null : c; if (!ancora) this.schermo.inizio({ nome: l.nome, cosa: l.cosa, comandi: c });
  }
  esci() { if (!this.attivo) return; this.n++; const n = this.n; this.g.buio(() => { this.smonta(); this.stato = 'spento'; this.liv = null; this.g.torna(this.tornoA); void n; }); }
  prima(dt) { if (this.p) this.p.prima(dt, this.stato === 'gioca'); }
  dopo(dt) { const p = this.p; if (!p) return; p.azione = this.stato === 'gioca' && this.tiene; p.dopo(dt, this.stato === 'gioca'); if (p.fine && this.stato === 'gioca') { this.stato = 'finito'; this.tf = p.fine.riuscito ? 1.1 : .7; } }
  segna(f) { if (!f.riuscito) return false; const s = this.salvati[this.liv.id], r = !s || f.tempo < s.tempo; this.salvati[this.liv.id] = { dadi: Math.max(f.dadi, s ? s.dadi : 0), tempo: r ? f.tempo : s.tempo }; try { localStorage.setItem(CHIAVE, JSON.stringify(this.salvati)); } catch { /* memoria non disponibile */ } this.schermo.carte(this.salvati); return r; }
  /** A ogni fotogramma. t: quanto si è fra un passo di fisica e l'altro; vista: dove guarda la telecamera (rotta nel mondo) */
  quadro(dt, t, vista) {
    const p = this.p; if (!p) return; const o = p.ora, S = this.schermo;
    if (this.stato === 'conto' && this.aspetta > 0 && this.g.mostri) { // la prima volta armi e bestie si stanno ancora costruendo: il conto aspetta loro
      if (this.g.mostri.modo !== 'spento') this.aspetta = 0; else { this.tc = Math.min(this.tc, .8); if ((this.aspetta -= dt) <= 0) { this.menu(); S.dillo(D('Non è partito, riprova'), 5000); return; } } }
    if (this.stato === 'conto') { this.tc += dt; const n = this.tc > 3.4 ? 0 : this.tc > 2.7 ? 1 : this.tc > 2 ? 2 : this.tc > 1.3 ? 3 : 4; if (n < this.detto) { this.detto = n; S.conto(n || 'VIA'); this.g.suona(n ? 'conto' : 'via'); if (!n) this.stato = 'gioca'; } }
    for (const v of p.voci) this.g.suona(v); p.voci.length = 0;
    if (this.stato === 'finito' && this.tf > 0 && (this.tf -= dt) <= 0) { const f = p.fine, record = this.segna(f), prossimo = this.prossimo(); S.esito({ ...f, record, prossimo }); if (prossimo && f.riuscito) this.prepara(this.L.find(l => l.id === prossimo)).catch(() => {}); } // mentre si guardano i dadi si prepara il mezzo del livello dopo
    const q = this.stato === 'finito' ? null : o.punto(), x = q && q[0] - p.pos[0], z = q && q[1] - p.pos[2]; if (o.fuochi) S.azione(this.stato === 'gioca' && o.vicino ? D(o.gesto) : null, si => { this.tiene = si; }, o.quanto);
    if (this.stato !== 'finito' || this.tf > 0) S.stato({ tempo: p.tempo, limite: p.limite, conto: o.conto || null, salute: p.salute, distanza: q ? Math.hypot(x, z) : null, angolo: q ? -Math.atan2(Math.sin(Math.atan2(x, z) - vista), Math.cos(Math.atan2(x, z) - vista)) : null, avviso: this.stato !== 'gioca' ? this.aspetta > 0 && this.aspetta < 27 ? D('Un momento...') : null : this.aiuto && p.tempo < 7 ? D(this.aiuto) : o.avviso || null, barra: o.barra || 'Mezzo' });
    if (this.segni) this.segni.aggiorna(dt, t, p, q);
  }
}
