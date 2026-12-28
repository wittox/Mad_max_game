// Il motore delle bestie: dove vanno, quando attaccano, che cosa succede se le si investe o colpisce. Contratto in BESTIE.md. Niente three.js.
// Le decisioni si prendono dieci volte al secondo (una bestia alla volta, a turno), il movimento a ogni passo di fisica.
import { ingombro } from '../piedi.js'; import { caso } from '../rumore.js'; import { creaTane, contaTane, profonda, POSTO, SCOCCHE, TANA_MADRE } from './tane.js';
export { contaTane, SCOCCHE };
const { hypot: ip, sin, cos, sqrt, abs, min, max, atan2, exp, PI } = Math, lim = (x, a, b) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t, giro = a => atan2(sin(a), cos(a)), dolce = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
const G = 9.81, FUOCO = 12, NF = 96, NS = 32;
/** r: quanto spazio tiene a terra; R: raggio che la contiene tutta; giu: quanto nuota sotto; salto: altezza, gravità e lunghezza del tuffo */
export const TIPI = {
  paguro: { punti: 120, massa: 850, max: 4, r: 1.5, R: 3.6, cammina: 3.2, corre: 5.5, acc: 13, gira: 2.7 },
  pulce: { punti: 10, massa: 25, max: 14, r: .32, R: .5, corre: 5.8, acc: 26, gira: 9 },
  murena: { punti: 90, massa: 700, max: 2, r: .38, testa: .45, R: 11.5, lungo: 11, v: 14, sterza: 1.9, giu: .95, avviso: .6, salto: { h: 2.5, G: 12, L: 18 }, danno: [.40, .15], tondo: 17 },
  madre: { punti: 1500, massa: 4000, max: 1, r: 1.5, testa: 1.9, R: 47, lungo: 46, v: 17, sterza: .62, giu: 1.75, avviso: .9, salto: { h: 4.6, G: 10, L: 34 }, danno: [.60, .30], tondo: 48, scatto: 1.75 },
  nido: { punti: 60, massa: 150, max: 5, r: .8, R: .95 },
};
/** Quanto conta ogni colpo secondo la parte presa */
const PARTI = { paguro: { scocca: { punta: .25, pallini: .25, urto: .7, botto: .8, fuoco: 1.2 }, muso: { punta: 2, pallini: 2, botto: 1.2, fuoco: 1.2, urto: 1.02 }, corpo: { fuoco: 1.2, urto: 1.02 } }, murena: { bocca: { punta: 2, pallini: 2, fuoco: 2, botto: 2, urto: 1 } }, madre: { bocca: { punta: 2, pallini: 2, fuoco: 2, botto: 2, urto: 1 }, corpo: { tutto: .5 }, muso: { tutto: .5 } }, nido: { corpo: { fuoco: 3, urto: 1.06 } } };
/** I musi con una lama o un ariete (toro, ariete, mammut): si riconoscono dal peso, o da P.lama */
const LAMA = P => P.lama ?? (P.massa === 7800 || P.massa === 4300 || P.massa === 24000);
const nemica = s => s === 'alza' || s === 'insegue' || s === 'attacca' || s === 'aria' || s === 'aggrappata' || s === 'esce' || s === 'stordito';

export class Mostri {
  constructor({ terreno, fisica, fuochi, seme }) {
    this.t = terreno; this.fis = fisica; this.fuochi = fuochi || (() => []); this.attivo = true; this.modo = 'mondo'; this.attivi = []; this.eventi = []; this.altriFuochi = []; this.n = 0; this.T = 0; this.k = 0; this.r = caso(seme ?? Math.random() * 1e9 | 0); this.meta = (terreno.meta || 3000) - 16;
    this.tane = terreno.dati ? creaTane(terreno) : []; for (const q of this.tane) Object.assign(q, { vive: 0, vuota: -1, pronta: true });
    this.lato = Math.ceil(this.meta * 2 / 8) + 4; this.prof = new Int8Array(terreno.dati ? this.lato * this.lato : 0); this._o = [0, 0, 0, 0, 0];
    this.griglia = new Map(); const metti = (x, z, r) => { for (let i = Math.floor((x - r - 3) / 24); i <= Math.floor((x + r + 3) / 24); i++) for (let j = Math.floor((z - r - 3) / 24); j <= Math.floor((z + r + 3) / 24); j++) { const k = i * 4096 + j; let a = this.griglia.get(k); if (!a) this.griglia.set(k, a = []); a.push(x, z, r); } };
    for (const q of terreno.rocce || []) metti(q.x, q.z, q.g * 1.15); for (const q of terreno.oggetti || []) metti(q.x, q.z, POSTO[q.tipo] ?? 1.5); for (const q of terreno.pali || []) metti(q.x, q.z, .25);
    this.f = []; this.B = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, v: 0, auto: false, notte: false, guarda: 0, sicuro: false, f: null }; this.A = { v: null, R: new Float64Array(9), p: [0, 0, 0], c: [0, 0, 0], vel: [0, 0, 0], ang: [0, 0, 0], prima: [0, 0, 0], acc: [0, 0, 0], colpo: 0, m: 1700, k: 1 }; this.C = { d: 0, nx: 0, ny: 0, nz: 0, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0 };
    this.azzera();
  }
  /** Da capo: calma, nessun incontro ancora fatto. Il primo di ogni partita è un paguro solo */
  azzera() { this.svuota(); this.calma = 0; this.quiete = 0; this.scontro = false; this.tFine = 0; this.nScontri = 0; this.primo = true; this.voglia = 40; this.pieta = 0; this.gr = 0; this.dove = null; for (const q of this.tane) { q.vive = 0; q.vuota = -1; q.pronta = true; } }
  svuota() { for (const b of this.attivi) b.via = true; this.attivi.length = 0; this.eventi.length = 0; for (const q of this.tane) q.vive = 0; }
  togli(b) { const i = this.attivi.indexOf(b); if (i >= 0) this.attivi.splice(i, 1); if (!b.via) { b.via = true; const q = b._tana; if (q && --q.vive <= 0) { q.vive = 0; q.pronta = false; if (q.uccise) { q.vuota = this.T; q.uccise = 0; } else q.vuota = -1; } } }

  /** Mette al mondo una bestia. op: qualunque campo della Bestia (stato, rotta, scocca, seme...), pace: true = non attacca, attore: true = il motore non la muove (per i filmati: si scrivono i campi a mano) */
  crea(tipo, x, z, op = {}) {
    const T = TIPI[tipo], y = this.t.altezza(x, z), id = ++this.n, seme = op.seme ?? (id * .618034) % 1; if (!T) throw new Error('bestia che non esiste: ' + tipo);
    // mai più del consentito: lascia il posto una già morta, o la più lontana da chi gioca
    { let n = 0, peggio = null, d0 = -1; for (const b of this.attivi) if (b.tipo === tipo && b.stato !== 'finto') { n++; const d = b.stato === 'muore' ? 1e9 + b.t : ip(b.x - this.B.x, b.z - this.B.z); if (d > d0) { d0 = d; peggio = b; } } if (n >= T.max && op.stato !== 'finto') this.togli(peggio); }
    const serpe = !!T.lungo, b = { id, tipo, x, y, z, rotta: 0, vx: 0, vy: 0, vz: 0, su: [0, 1, 0], stato: serpe ? 'sotto' : 'gira', t: 0, salute: 1, seme, notte: this.B.notte, passi: 0, alza: op.stato === 'finto' || serpe ? 0 : 1, apre: .1, colpo: 0, brucia: 0, spina: serpe ? new Float32Array(NS * 3) : null, scocca: tipo === 'paguro' ? SCOCCHE[seme * SCOCCHE.length | 0] : null, sabbia: op.stato === 'finto' ? .75 : 0, sfere: [], anima: {},
      _s: [], _n: [0, 1, 0], _wx: 0, _wz: 0, _w: 0, _r: op.rotta || 0, _cool: 1 + seme * 1.5, _urto: 0, _lato: seme > .5 ? 1 : -1, _casa: [x, z], _sveglia: false, _tana: null, _fer: 0, _preso: false, _dur: 0, _paura: 0, _verso: 2 + seme * 6, _gr: 0, _bruc: -9, dist: ip(x - this.B.x, z - this.B.z), via: false, ...op };
    if (b.stato === 'finto') { b.alza = 0; b.sabbia = op.sabbia ?? .75; } if (serpe) { b._v = T.v * .6; b._f = new Float32Array(NF * 3); b._fi = NF - 1; b.y = op.y ?? y - T.giu; b._libera = !this.sabbia(x, z); this.stendi(b); } b._chiusa = (this.t.posti || []).some(p => ip(x - p.x, z - p.z) < p.raggio + 4); // nata dentro un luogo: lì ci può stare
    const ns = tipo === 'paguro' ? 5 : serpe ? (tipo === 'madre' ? 16 : 11) : 1; for (let i = 0; i < ns; i++) b._s.push({ x, y, z, r: T.r, parte: 'corpo' }); if (b.stato === 'sotto' && !serpe) b.y = y - .7; this.aggiornaSu(b, true); this.attivi.push(b); this.corpo(b); return b;
  }
  /** Una spina dritta dietro la testa, sotto la sabbia (o alla quota della testa per gli attori) */
  stendi(b) { const T = TIPI[b.tipo], p = T.lungo / 62, F = b._f, s = sin(b.rotta), c = cos(b.rotta); for (let i = 0; i < NF; i++) { const q = ((b._fi - i + NF) % NF) * 3, x = b.x - s * p * i, z = b.z - c * p * i; F[q] = x; F[q + 1] = this.t.altezza(x, z) + b.y - this.t.altezza(b.x, b.z); F[q + 2] = z; } this.arco(b); }

  // ------------------------------------------------------------------ il mondo visto dalle bestie
  sabbia(x, z) { if (!this.prof.length) return true; const L = this.lato, i = ((x + this.meta) / 8 + 1) | 0, j = ((z + this.meta) / 8 + 1) | 0; if (i < 1 || j < 1 || i >= L - 1 || j >= L - 1) return false; const k = j * L + i; let v = this.prof[k]; if (!v) { const X = (i - .5) * 8 - this.meta, Z = (j - .5) * 8 - this.meta, o = this._o, P = (a, b) => profonda(this.t, X + a, Z + b, o); v = this.prof[k] = P(0, 0) && P(3, 3) && P(-3, 3) && P(3, -3) && P(-3, -3) && this.t.posti.every(p => ip(X - p.x, Z - p.z) > p.raggio + 6) ? 1 : -1; } return v > 0; }
  /** Il fuoco che tiene lontano da qui, o null. m: metri in più */
  fuocoA(x, z, m = 0) { for (const f of this.f) { const dx = x - f[0], dz = z - f[2], R = FUOCO + m; if (dx * dx + dz * dz < R * R) return f; } return null; }
  passabile(b, x, z, m) {
    if (abs(x) > this.meta || abs(z) > this.meta) return false; const T = TIPI[b.tipo], h = this.t.altezza(x, z) - b.y, forza = b._forza > this.T; if (!forza && (abs(h) > m * .84 + .2 || this.t.normale(x, z)[1] < .766)) return false; const f = this.fuocoA(x, z, .4); if (f && ip(x - f[0], z - f[2]) < ip(b.x - f[0], b.z - f[2])) return false;
    const g = this.griglia.get(Math.floor(x / 24) * 4096 + Math.floor(z / 24)); if (g) for (let i = 0; i < g.length; i += 3) { const dx = x - g[i], dz = z - g[i + 1], R = g[i + 2] + T.r; if (dx * dx + dz * dz < R * R) return false; }
    if (this.haAuto && !this.B.auto && this.cassa(x, b.y + .6, z) < T.r + .15 && this.cassa(x, b.y + .6, z) < this.cassa(b.x, b.y + .6, b.z)) return false; // il mezzo lasciato lì: ci si gira attorno
    if (!b._chiusa && !forza) for (const p of this.t.posti || []) if (ip(x - p.x, z - p.z) < p.raggio + 4 && ip(x - p.x, z - p.z) < ip(b.x - p.x, b.z - p.z)) return false; return true;
  }
  /** Sceglie dove andare: la direzione voluta, o quella più vicina che non porta contro un ostacolo */
  vai(b, dx, dz, v) {
    const l = ip(dx, dz); if (l < .05 || v <= 0) { b._wx = b._wz = 0; return; } const a = atan2(dx, dz), m = min(l, 1.6 + v * .45), T = TIPI[b.tipo];
    for (let k = 0; k < 10; k++) { const q = a + (k + 1 >> 1) * .42 * (k & 1 ? b._lato : -b._lato), s = sin(q), c = cos(q); if (!this.passabile(b, b.x + s * m, b.z + c * m, m) || m > 2 && !this.passabile(b, b.x + s * m * .5, b.z + c * m * .5, m * .5)) continue; if (b.tipo === 'paguro' || b._chiusa) { const f = this.fis.raggio(b.x, b.y + .7, b.z, s * (m + T.r), .1, c * (m + T.r)); if (f >= 0 && f < 1) continue; } if (k > 1) b._lato = k & 1 ? b._lato : -b._lato; b._wx = s * v; b._wz = c * v; b._chiuso = max(0, (b._chiuso || 0) - .05); return; }
    b._wx = b._wz = 0; b._lato = -b._lato; b._chiuso = (b._chiuso || 0) + .1; if (b._chiuso > 1 && !(b._forza > this.T)) b._forza = this.T + 2.5; // chiusa da ogni parte: prova a uscirne lo stesso
  }
  aggiornaSu(b, subito) { const n = this.t.normale(b.x, b.z); b._n[0] = n[0]; b._n[1] = n[1]; b._n[2] = n[2]; if (subito && b.stato !== 'aggrappata') { b.su[0] = n[0]; b.su[1] = n[1]; b.su[2] = n[2]; } }

  // ------------------------------------------------------------------ il mezzo
  leggiAuto(v, dt) {
    const A = this.A, c = v.corpo, p = c.GetPosition(), nuovo = A.v !== v; A.p[0] = p.GetX(); A.p[1] = p.GetY(); A.p[2] = p.GetZ(); const q = c.GetRotation(), x = q.GetX(), y = q.GetY(), z = q.GetZ(), w = q.GetW(), R = A.R;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + z * w); R[2] = 2 * (x * z - y * w); R[3] = 2 * (x * y - z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + x * w); R[6] = 2 * (x * z + y * w); R[7] = 2 * (y * z - x * w); R[8] = 1 - 2 * (x * x + y * y);
    const m = c.GetCenterOfMassPosition(); A.c[0] = m.GetX(); A.c[1] = m.GetY(); A.c[2] = m.GetZ(); const l = c.GetLinearVelocity(); A.vel[0] = l.GetX(); A.vel[1] = l.GetY(); A.vel[2] = l.GetZ(); const g = c.GetAngularVelocity(); A.ang[0] = g.GetX(); A.ang[1] = g.GetY(); A.ang[2] = g.GetZ();
    if (nuovo) { for (const b of this.attivi) if (b.stato === 'aggrappata') this.stacca(b); /* erano sul mezzo di prima */ A.v = v; A.I = ingombro(v.P); A.m = v.P.massa; A.k = 1 / sqrt(A.m / 1700); A.lama = LAMA(v.P); A.acc.fill(0); A.colpo = 0; } else { let s = 0; const e = min(1, dt * 14); for (let i = 0; i < 3; i++) { const d = A.vel[i] - A.prima[i]; s += d * d; A.acc[i] += (d / dt - A.acc[i]) * e; } A.colpo = sqrt(s); } for (let i = 0; i < 3; i++) A.prima[i] = A.vel[i]; return A;
  }
  /** Distanza dalla cassa del mezzo (negativa: dentro). Riempie this.C: normale verso fuori, punto sulla lamiera, punto nel riferimento del mezzo */
  cassa(x, y, z) {
    const { R, p, I } = this.A, C = this.C, dx = x - p[0], dy = y - p[1], dz = z - p[2], a = dx * R[0] + dy * R[1] + dz * R[2], b = dx * R[3] + dy * R[4] + dz * R[5], c = dx * R[6] + dy * R[7] + dz * R[8]; let qa = lim(a, -I.x, I.x), qb = lim(b, .05, I.y), qc = lim(c, I.z0, I.z1), na = a - qa, nb = b - qb, nc = c - qc, d = sqrt(na * na + nb * nb + nc * nc);
    if (d > 1e-5) { na /= d; nb /= d; nc /= d; } else { const s = I.x - abs(a), u = I.y - b, f = I.z1 - c, e = c - I.z0, k = min(s, u, f, e); na = nb = nc = 0; d = -k; if (k === s) { na = a < 0 ? -1 : 1; qa = na * I.x; } else if (k === f) { nc = 1; qc = I.z1; } else if (k === e) { nc = -1; qc = I.z0; } else { nb = 1; qb = I.y; } }
    C.d = d; C.a = qa; C.b = qb; C.c = qc; C.na = na; C.nb = nb; C.nc = nc; C.nx = R[0] * na + R[3] * nb + R[6] * nc; C.ny = R[1] * na + R[4] * nb + R[7] * nc; C.nz = R[2] * na + R[5] * nb + R[8] * nc; C.x = p[0] + R[0] * qa + R[3] * qb + R[6] * qc; C.y = p[1] + R[1] * qa + R[4] * qb + R[7] * qc; C.z = p[2] + R[2] * qa + R[5] * qb + R[8] * qc; return d;
  }
  /** Velocità della lamiera in un punto del mondo, nei tre numeri di this.V */
  velA(x, y, z) { const { vel: v, ang: w, c } = this.A, rx = x - c[0], ry = y - c[1], rz = z - c[2]; this.Vx = v[0] + w[1] * rz - w[2] * ry; this.Vy = v[1] + w[2] * rx - w[0] * rz; this.Vz = v[2] + w[0] * ry - w[1] * rx; }
  /** Impulso alla cassa: il punto si tiene vicino all'altezza del baricentro, così un urto non rovescia nessuno */
  spingiAuto(jx, jy, jz, x, y, z) { const A = this.A, J = this.fis.J, c = A.c, i = this._i || (this._i = new J.Vec3(0, 0, 0)), p = this._p || (this._p = new J.RVec3(0, 0, 0)); i.Set(jx, jy, jz); p.Set(mix(c[0], x, .45), c[1] + lim(y - c[1], -.12, .12), mix(c[2], z, .45)); A.v.corpo.AddImpulse(i, p); const v = A.v.corpo.GetLinearVelocity(), w = A.v.corpo.GetAngularVelocity(); A.vel[0] = v.GetX(); A.vel[1] = v.GetY(); A.vel[2] = v.GetZ(); A.ang[0] = w.GetX(); A.ang[1] = w.GetY(); A.ang[2] = w.GetZ(); }

  // ------------------------------------------------------------------ colpi
  ev(cosa, b, p, forza = 1, altro) { if (this.eventi.length > 90) this.eventi.splice(0, 30); this.eventi.push({ cosa, b, p: p || [b.x, b.y, b.z], forza, ...altro }); }
  /** Il primo pezzo di bestia lungo un raggio */
  raggio(p, dir, lungo) {
    let m = lungo, B = null, S = null; for (const b of this.attivi) { if (b.stato === 'muore') continue; const R = TIPI[b.tipo].R + .5, x = b.x - p[0], y = b.y - p[1], z = b.z - p[2], s = x * dir[0] + y * dir[1] + z * dir[2]; if (s < -R || s > m + R || x * x + y * y + z * z - s * s > R * R) continue;
      for (const q of b.sfere) { const a = q.x - p[0], e = q.y - p[1], c = q.z - p[2], t = a * dir[0] + e * dir[1] + c * dir[2], h = q.r * q.r - (a * a + e * e + c * c - t * t); if (h < 0) continue; const u = max(0, t - sqrt(h)); if (t > -q.r && u < m) { if (t < 0 && a * a + e * e + c * c > q.r * q.r) continue; m = u; B = b; S = q; } } }
    return B ? { b: B, t: m, p: [p[0] + dir[0] * m, p[1] + dir[1] * m, p[2] + dir[2] * m], parte: S.parte } : null;
  }
  /** Chi sta, anche solo in parte, a meno di r da un punto. d: distanza dalla pelle */
  dentro(x, y, z, r) { const o = []; for (const b of this.attivi) { if (b.stato === 'muore') continue; let m = 1e9; for (const q of b.sfere) m = min(m, ip(q.x - x, q.y - y, q.z - z) - q.r); if (m < r) o.push({ b, d: max(0, m) }); } return o; }
  colpisci(b, danno, { p, dir, tipo = 'punta', spinta = 0, parte } = {}) {
    if (b.via || b.stato === 'muore' || !(danno >= 0)) return 0; const T = TIPI[b.tipo]; if (!parte) { let m = 1e9; parte = 'corpo'; if (p) for (const q of b.sfere) { const d = ip(q.x - p[0], q.y - p[1], q.z - p[2]) - q.r; if (d < m) { m = d; parte = q.parte; } } } const M = PARTI[b.tipo]?.[parte], d = danno * (M ? M[tipo] ?? M.tutto ?? 1 : 1);
    if (tipo === 'fuoco') { b.brucia = min(1, b.brucia + .06 + danno * .02); b._bruc = this.T; } if (dir && spinta) this.spingi(b, dir, spinta * (tipo === 'pallini' ? .3 : 1)); this.ferisci(b, d, tipo, p || [b.x, b.y + T.r, b.z]); return d;
  }
  spingi(b, dir, s) {
    const T = TIPI[b.tipo], k = min(1, sqrt(120 / T.massa)) * s; if (T.lungo) { if (s < -2 && b.tipo === 'murena') { b._tira = 1; this.stordisci(b, 2); this.ev('esce', b, null, .8); } else if (s > 5 && b.tipo === 'murena' && b.stato !== 'sotto') this.stordisci(b, 1.2); return; }
    if (b.tipo === 'nido') return; if (b.stato === 'aggrappata') this.stacca(b); b.vx += dir[0] * k; b.vz += dir[2] * k; b.vy += abs(k) * .35 + max(0, dir[1] * k) * .5; if (abs(k) > 2) this.stordisci(b, .5 + min(1, abs(k) * .08));
  }
  stordisci(b, quanto) { if (b.stato === 'muore' || b.stato === 'aggrappata' || b.tipo === 'nido' || b.attore) return; if (b.stato === 'stordito') { b._dur = max(b._dur, b.t + quanto * .5); return; } if (b.stato === 'sotto' && !b.spina) b.y = this.t.altezza(b.x, b.z); b.stato = 'stordito'; b.t = 0; b._dur = quanto; b._wx = b._wz = 0; }
  ferisci(b, d, come, p) {
    if (d <= 0 || b.stato === 'muore') return; const P = TIPI[b.tipo].punti, f = min(1, d / P * 2.2), prima = b.salute; b.salute -= d / P; b.colpo = min(1, max(b.colpo, .25 + f)); b._arrabbiata = this.T; if (b.stato === 'finto') { b.stato = 'alza'; b.t = 0; this.ev('sveglio', b, null, 1); this.inizia(b); }
    if (b.salute <= 1e-6) return this.muori(b, come, p); if (f > .3 || this.T > b._fer) { b._fer = this.T + .22; this.ev('ferito', b, p, f, { come, danno: d }); } const forte = d / P > .28 || prima > .5 && b.salute <= .5; if (forte && b.tipo === 'paguro' && b.stato !== 'alza' && this.T > (b._nst || 0)) { b._nst = this.T + 2.6; this.stordisci(b, 1.1); } else if (forte && b.tipo === 'murena' && b.stato === 'aria') this.stordisci(b, 1.4);
  }
  muori(b, come = 'punta', p) { b.come = come; b.salute = 0; b.stato = 'muore'; b.t = 0; b.apre = .6; b._wx = b._wz = 0; if (b._tana) b._tana.uccise = 1; const s = b.vx * cos(b.rotta) - b.vz * sin(b.rotta); b._cade = abs(s) > .4 ? Math.sign(s) : b._lato; this.ev('muore', b, p || [b.x, b.y + .3, b.z], 1, { come }); }
  /** Un colpo andato a segno su chi gioca. Il danno al mezzo è già diviso per il peso */
  segno(b, danno, chi, p, forza, spinta, come) { this.ev('colpisce', b, p, forza, { chi, danno: chi === 'mezzo' && come !== 'urto' ? danno * this.A.k : danno, spinta, come }); }

  // ------------------------------------------------------------------ a ogni passo
  passo(dt, g) {
    if (!this.attivo || this.modo === 'spento') { if (this.attivi.length) this.svuota(); return; } const B = this.B, X = this.attivi; this.T += dt; this.k++;
    const A = g.auto ? this.leggiAuto(g.auto, dt) : null; this.haAuto = !!A; if (!A) this.A.v = null; const px = B.x, pz = B.z, su = !g.piedi && A;
    if (su) { const I = A.I, m = (I.z0 + I.z1) / 2; B.x = A.p[0] + A.R[6] * m; B.y = A.p[1]; B.z = A.p[2] + A.R[8] * m; B.vx = A.vel[0]; B.vy = A.vel[1]; B.vz = A.vel[2]; } else { B.x = g.pos[0]; B.y = g.pos[1]; B.z = g.pos[2]; B.vx = g.vel?.[0] || 0; B.vy = g.vel?.[1] || 0; B.vz = g.vel?.[2] || 0; }
    if (!Number.isFinite(B.x + B.y + B.z)) return; B.v = ip(B.vx, B.vz); B.auto = !!su; B.notte = !!g.notte; B.guarda = g.guarda || 0; this.pieta = max(0, this.pieta - dt);
    if (this.dove === null || ip(B.x - px, B.z - pz) > 40) { if (this.dove !== null && this.modo === 'mondo') { for (let i = X.length; i--;) this.togli(X[i]); this.scontro = false; this.calma = max(this.calma, 12); } this.dove = [B.x, B.z]; this.salto = true; }
    if (this.k % 12 === 1) { this.f.length = 0; const F = this.fuochi() || []; for (const q of [F, this.altriFuochi]) for (const f of q) if (abs(f[0] - B.x) < 130 && abs(f[2] - B.z) < 130) this.f.push(f); B.f = this.fuocoA(B.x, B.z, 0); B.sicuro = !!B.f; }
    if (this.modo === 'mondo' && this.k % 30 === 2) this.regia(.25);
    if (!X.length) return; const tocco = this.k % 12;
    for (let i = X.length; i--;) { const b = X[i]; if (!b || b.via) continue; if (b.attore) { this.corpo(b); continue; } b.t += dt; b._cool -= dt; b.notte = B.notte; b.colpo = max(0, b.colpo - dt * 3.2); b.dist = ip(b.x - B.x, b.z - B.z); this.arde(b, dt); if (b.via) continue;
      if (b.dist > 170 && b.stato !== 'finto' && b.stato !== 'muore' && b.tipo !== 'madre') continue; if (b.stato === 'finto' && tocco !== b.id * 5 % 12) continue;
      if (b.spina) this.serpe(b, dt, b.id * 5 % 12 === tocco); else if (b.tipo === 'nido') this.nido(b, dt); else this.zampe(b, dt, b.id * 5 % 12 === tocco);
      if (!Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz)) { this.togli(b); continue; } if (b.stato === 'muore' && b.t > 2.5) { this.togli(b); continue; } this.corpo(b); }
    this.scosta(dt); if (A) this.urti(dt);
  }
  arde(b, dt) { if (b.brucia <= 0) return; if (this.T - b._bruc > .15 && b.stato !== 'muore') { this.ferisci(b, 10 * dt * (b.tipo === 'nido' ? 3 : b.tipo === 'madre' ? .5 : 1), 'fuoco', [b.x, b.y + .4, b.z]); b.brucia = max(0, b.brucia - dt / 3); } else if (b.stato === 'muore') b.brucia = max(0, b.brucia - dt / 2.5); }

  /** Le sfere nel mondo, dalla posa di adesso. Sotto la sabbia non si prende nessuno */
  corpo(b) {
    const S = b._s, L = b.sfere, T = TIPI[b.tipo]; L.length = 0; if (b.tipo === 'paguro') {
      const s = sin(b.rotta), c = cos(b.rotta), n = b.su, a = b.alza, f = (q, l, h, d, r, parte) => { q.x = b.x + s * d + n[0] * h; q.y = b.y + n[1] * h - (n[0] * s + n[2] * c) * d; q.z = b.z + c * d + n[2] * h; q.r = r; q.parte = parte; L.push(q); void l; };
      f(S[0], 0, .62 + a * .95, 1.15, .84, 'scocca'); f(S[1], 0, .72 + a * 1.0, -.15, .9, 'scocca'); f(S[2], 0, .62 + a * .95, -1.4, .84, 'scocca'); if (a > .25) { f(S[3], 0, .3 + a * .6, .75, .62, 'corpo'); f(S[4], 0, .3 + a * .65, 1.75, .45, 'muso'); } return; }
    if (b.spina) { /* la spina comincia dalla punta del muso: la testa sta poco dietro (2,8 m la madre, 70 cm la murena), le branchie a 7 metri */ const P = b.spina, M = b.tipo === 'madre', sotto = b.stato === 'sotto' && !b.attore, aperta = b.apre > .5; for (let i = 0; i < S.length; i++) { const k = min(31, M ? i ? 3 + i * 2 : 2 : 2 + i * 3) * 3, q = S[i], w = i === 0 ? T.testa : T.r * (i > S.length * .7 ? 1 - (i / S.length - .7) * 1.9 : 1); q.x = P[k]; q.y = P[k + 1]; q.z = P[k + 2]; q.r = w; q.parte = i === 0 ? (aperta ? 'bocca' : 'muso') : b.tipo === 'madre' && i === 1 && aperta ? 'bocca' : 'corpo'; if (sotto && b.tipo === 'murena') continue; if (q.y + w * .8 > this.t.altezza(q.x, q.z)) L.push(q); } return; }
    if (b.stato === 'sotto') return; const q = S[0], n = b.su; q.r = T.r; q.x = b.x + n[0] * T.r; q.y = b.y + n[1] * T.r * .95; q.z = b.z + n[2] * T.r; q.parte = 'corpo'; L.push(q);
  }

  // ------------------------------------------------------------------ chi cammina: paguri e pulci
  /** Movimento a terra o in aria, comune a tutte e due */
  muovi(b, dt) {
    const T = TIPI[b.tipo], h = this.t.altezza(b.x, b.z), su = b.vy > .05 || b.y > h + .06;
    if (su) { b.vy -= G * dt; b.y += b.vy * dt; } else { const a = (b.stato === 'stordito' || b.stato === 'muore' ? 6.5 : T.acc) * dt, dx = b._wx - b.vx, dz = b._wz - b.vz, l = ip(dx, dz), k = l > a ? a / l : 1; b.vx += dx * k; b.vz += dz * k; }
    let x = b.x + b.vx * dt, z = b.z + b.vz * dt; const g = this.griglia.get(Math.floor(x / 24) * 4096 + Math.floor(z / 24)); if (g) for (let i = 0; i < g.length; i += 3) { const dx = x - g[i], dz = z - g[i + 1], R = g[i + 2] + T.r * .85, d2 = dx * dx + dz * dz; if (d2 < R * R && d2 > 1e-6) { const d = sqrt(d2), e = min(R - d, 4 * dt + abs(b.vx + b.vz) * dt); x += dx / d * e; z += dz / d * e; const vn = (b.vx * dx + b.vz * dz) / d; if (vn < 0) { b.vx -= dx / d * vn; b.vz -= dz / d * vn; } } }
    if (b.stato !== 'fugge') for (const f of this.f) { const dx = x - f[0], dz = z - f[2], d = ip(dx, dz); if (d < FUOCO && d > .01) { const e = min(FUOCO - d, 5 * dt); x += dx / d * e; z += dz / d * e; const vn = (b.vx * dx + b.vz * dz) / d; if (vn < 0) { b.vx -= dx / d * vn; b.vz -= dz / d * vn; } } }
    x = lim(x, -this.meta, this.meta); z = lim(z, -this.meta, this.meta); let y = this.t.altezza(x, z); const l = ip(x - b.x, z - b.z); if (!su && l > 1e-6 && (y - h) / l > 1.0) { x = b.x; z = b.z; y = h; b.vx *= .5; b.vz *= .5; b._lato = -b._lato; }
    b.passi += ip(x - b.x, z - b.z); b.x = x; b.z = z; if (su) { if (b.y <= y) { b.y = y; const v = -b.vy; b.vy = v > 5 && b.stato !== 'aria' ? v * .22 : 0; return v; } } else { b.y = y; b.vy = 0; } return 0;
  }
  volta(b, verso, v, dt) { b.rotta = giro(b.rotta + lim(giro(verso - b.rotta) * 8, -v, v) * dt); }
  inclina(b, dt, k = 8) { const e = min(1, dt * k); let l = 0; for (let i = 0; i < 3; i++) { b.su[i] += (b._n[i] - b.su[i]) * e; l += b.su[i] ** 2; } l = sqrt(l) || 1; for (let i = 0; i < 3; i++) b.su[i] /= l; }
  zampe(b, dt, pensa) {
    if (pensa) { this.aggiornaSu(b); if (b.stato !== 'finto' && b.stato !== 'sotto') b._stanco = (b._stanco || 0) + .1; b.tipo === 'paguro' ? this.pensaPaguro(b) : this.pensaPulce(b); if (b.via) return; if (this.modo === 'mondo') this.arenata(b); } if (b.stato === 'aggrappata') return this.attaccata(b, dt);
    if (b.stato === 'muore') { this.muovi(b, dt); const s = b.tipo === 'pulce' ? .9 : dolce(b.t / .7) * .95, w = b._cade * s, c = cos(b.rotta), q = sin(b.rotta); b._n[0] = c * w; b._n[1] = sqrt(max(.05, 1 - w * w)); b._n[2] = -q * w; this.inclina(b, dt, 7); if (b.t > 1.5) b.y -= (b.t - 1.5) * (b.tipo === 'paguro' ? 1.7 : .5); b.sabbia = max(b.sabbia, b.t / 2.5); b.apre = max(.15, b.apre - dt * .3); return; }
    this.inclina(b, dt); if (b.stato !== 'finto') b.sabbia = max(0, b.sabbia - dt * .22); if (b.tipo === 'paguro') this.paguro(b, dt); else this.pulce(b, dt);
  }
  /** Vuole andare e non va (fra due massi, contro un muro, avanti e indietro in un buco): dopo sei secondi la pulce si rituffa e il paguro lascia perdere. Niente versi per sempre */
  arenata(b) {
    if (b.stato !== 'insegue' && b.stato !== 'fugge' || b.dist < 9 || this.B.sicuro) { b._qui = null; return; } const q = b._qui; if (!q || ip(q[0] - b.x, q[1] - b.z) > 4) { b._qui = [b.x, b.z, this.T]; return; } if (this.T - q[2] < 6) return; b._qui = null;
    if (b.tipo === 'pulce') { b.stato = 'tuffo'; b.t = 0; this.ev('tuffo', b, null, .2); } else { b.stato = 'gira'; b.t = 0; b._stanco = 0; b._sveglia = false; b._casa = [b.x, b.z]; b._gr = 0; b._stufo = this.T + 40; }
  }
  /** Fuoco vicino, o addosso: si scappa. Vero se ha deciso */
  scappa(b) {
    if (b.stato === 'aria' || b.stato === 'stordito' || b.stato === 'muore' || b.stato === 'finto' || b.stato === 'alza' || b.stato === 'sotto' || b.stato === 'aggrappata') return false; const f = this.fuocoA(b.x, b.z, b.tipo === 'pulce' ? 1.2 : -.6), arde = b.brucia > .3;
    if (f || arde) { if (b.stato !== 'fugge') { b.stato = 'fugge'; b.t = 0; if (this.T > b._paura) { b._paura = this.T + 3; this.ev('paura', b, null, arde ? 1 : .6); } } const x = arde && !f ? this.B.x : f[0], z = arde && !f ? this.B.z : f[2]; b._dur = b.t + (b.tipo === 'pulce' ? 1.6 : .7); this.vai(b, b.x - x + sin(b.id) * 2, b.z - z + cos(b.id) * 2, TIPI[b.tipo].corre * 1.1); return true; }
    if (b.stato === 'fugge') { if (b.t > b._dur) { b.stato = 'insegue'; b.t = 0; b._cool = max(b._cool, 1.2); return false; } return true; } return false;
  }
  /** Può cominciare un incontro adesso? */
  puo(b) { return this.modo !== 'mondo' || !b.pace && (this.scontro ? b._gr === this.gr && b._gr > 0 : (b.tipo === 'murena' ? this.calma <= 10 && this.quiete <= (this.B.auto ? 32 : 99) : this.calma <= 0 && this.quiete <= 0) && (!this.B.sicuro || b.tipo === 'madre') && (!this.primo || b.tipo === 'paguro' || b.tipo === 'murena')); } // nel mare delle murene non c'è tregua: chi ci entra lo sa
  inizia(b) { b._sveglia = true; if (this.modo !== 'mondo') return; if (!this.scontro) { this.scontro = true; this.tFine = 0; this.nScontri++; this.gr++; this.primo = false; this.inizio = this.T; this.chi = b.tipo; } b._gr = this.gr; if (b._tana) for (const q of this.attivi) if (q._tana === b._tana) q._gr = this.gr; }

  pensaPaguro(b) {
    const B = this.B, dx = B.x - b.x, dz = B.z - b.z, d = b.dist, T = TIPI.paguro; if (this.scappa(b)) return;
    if (b.stato === 'finto') { // si alza quando si passa vicino: più si va forte, prima, così si è ancora in tempo per scansarlo (o per prenderlo in pieno)
      const verso = B.v > 2 ? (B.vx * -dx + B.vz * -dz) / B.v : 0, passa = B.v > 2 ? abs(B.vx * dz - B.vz * dx) / B.v : 0, vede = B.auto ? d < 10 || verso < 12 + B.v * 3.4 && verso > 0 && passa < 18 : d < 13; if (!B.auto && d < 2.6 || vede && (this.modo !== 'mondo' || b.voglia !== false && this.puo(b))) { b.stato = 'alza'; b.t = 0; this.inizia(b); this.ev('sveglio', b, null, 1); } return; }
    if (b.stato === 'alza' || b.stato === 'attacca' || b.stato === 'stordito' || b.stato === 'muore') return;
    const lonto = this.modo === 'mondo' ? b._largo || 62 : 400; if (b.stato === 'insegue') {
      if (this.modo === 'mondo' && (d > lonto || b._stanco > (b._largo ? 45 : 26) || ip(b.x - b._casa[0], b.z - b._casa[1]) > 90) || b.pace) { b.stato = 'gira'; b.t = 0; b._stanco = 0; b._sveglia = false; return; }
      const tp = B.auto ? B.v > 3 ? lim((B.vx * -dx + B.vz * -dz) / (B.v * B.v), 0, 4) : 0 : .15, tx = dx + B.vx * tp, tz = dz + B.vz * tp, q = ip(tx, tz) || 1, dv = B.auto ? this.cassa(b.x + sin(b.rotta) * 1.2 - B.vx * .5, B.y + .6, b.z + cos(b.rotta) * 1.2 - B.vz * .5) : d - 1.2; b._r = atan2(tx, tz); if (B.sicuro) { const f = B.f, a = atan2(b.x - f[0], b.z - f[2]) + b._lato * .22, R = FUOCO + 2.4; this.vai(b, f[0] + sin(a) * R - b.x, f[2] + cos(a) * R - b.z, 2); b._r = atan2(dx, dz); return; }
      if (b._cool <= 0 && dv < 1.5 && abs(giro(b._r - b.rotta)) < .5) { b.stato = 'attacca'; b.t = 0; b._preso = false; b._wx = b._wz = 0; this.ev('attacca', b, null, .7); return; }
      if (b._cool > 0 && dv < 2.2) this.vai(b, -dx + dz * b._lato * .7, -dz - dx * b._lato * .7, 2.2); else if (dv < 1.1) b._wx = b._wz = 0; else this.vai(b, tx, tz, q > 5 ? T.corre : T.cammina); return; }
    // in giro: passeggia attorno alla tana; se chi gioca è vicino e si può, gli va incontro. Se non vede nessuno per un po' si rimette giù e torna un relitto
    if (this.puo(b) && !b.pace && !(b._stufo > this.T) && d < (this.modo === 'mondo' ? B.notte ? 38 : 26 : 90)) { b.stato = 'insegue'; b.t = 0; b._stanco = 0; this.inizia(b); this.ev('verso', b, null, .8); return; }
    if (this.modo === 'mondo' && !B.notte && b.t > 8 && d > 55 && b._tana) { b.stato = 'finto'; b.t = 0; b._wx = b._wz = b.vx = b.vz = 0; b._sveglia = false; return; }
    if (d < 13 && this.modo === 'mondo' && !this.puo(b)) { this.vai(b, -dx, -dz, 2.4); b._r = atan2(dx, dz); return; }
    if (!b._meta || ip(b._meta[0] - b.x, b._meta[1] - b.z) < 2 || b.t > 14) { const a = this.r() * 6.28, e = 4 + this.r() * 13; b._meta = [b._casa[0] + sin(a) * e, b._casa[1] + cos(a) * e]; b._pausa = this.T + 1 + this.r() * 4; if (b.t > 14) b.t = 0; } if (this.T < b._pausa) { b._wx = b._wz = 0; return; } this.vai(b, b._meta[0] - b.x, b._meta[1] - b.z, 1.5); if (b._wx || b._wz) b._r = atan2(b._wx, b._wz);
  }
  paguro(b, dt) {
    const T = TIPI.paguro, B = this.B, s = b.stato, vuole = s === 'finto' ? 0 : s === 'stordito' ? .55 : 1; b.alza += lim(vuole - b.alza, -dt * 1.4, dt * (s === 'alza' ? 1.15 : 2)); this.muovi(b, dt);
    if (s === 'finto') { b.apre = 0; b.sabbia = min(.75, b.sabbia + dt); return; }
    if (s === 'alza') { b._r = atan2(B.x - b.x, B.z - b.z); this.volta(b, b._r, 1.6, dt); b.apre = dolce((b.t - .3) * 2) * .7; if (b.t > .9) { b.stato = 'insegue'; b.t = 0; b._stanco = 0; b._cool = .15; } return; }
    if (s === 'attacca') { // chela su per .55 s, poi giù: prende quello che ha davanti in quel momento
      if (b.t < .36) this.volta(b, atan2(B.x - b.x, B.z - b.z), T.gira, dt); b.apre = b.t < .5 ? dolce(b.t / .4) : max(0, 1 - (b.t - .5) * 7); if (b.t > .58 && !b._preso) { b._preso = true; const c = sin(b.rotta), e = cos(b.rotta), x = b.x + c * 2.0, z = b.z + e * 2.0;
        if (B.auto ? this.cassa(x, B.y + .7, z) < .75 : ip(B.x - x, B.z - z) < 1.05 && abs(B.y - b.y) < 2) { if (B.auto) { const C = this.C, q = min(2400, this.A.m * 1.6); this.segno(b, .10, 'mezzo', [C.x, C.y, C.z], .8); this.spingiAuto(c * q, q * .1, e * q, C.x, C.y, C.z); } else if (this.pieta <= 0) { this.pieta = .7; this.segno(b, .25, 'piedi', [B.x, B.y + 1, B.z], .8, [c * 6.5, 3, e * 6.5]); } } else this.ev('atterra', b, [x, this.t.altezza(x, z), z], .5); }
      if (b.t > 1.2) { b.stato = 'insegue'; b.t = 0; b._cool = .9 + this.r() * 1.1; } return; }
    if (s === 'stordito') { b.apre = .25 + .1 * sin(b.t * 9); if (b.t > b._dur) { b.stato = 'insegue'; b.t = 0; b._cool = .5; this.inizia(b); } return; }
    if (s === 'insegue') { b._verso -= dt; if (b._verso < 0) { b._verso = 4 + this.r() * 5; this.ev('verso', b, null, .6); } } b.apre += ((s === 'insegue' ? .35 + .12 * sin(this.T * 2.3 + b.id) : .1) - b.apre) * min(1, dt * 5); if (s === 'fugge') b._r = atan2(b.vx, b.vz); this.volta(b, b._r, T.gira, dt);
  }

  pensaPulce(b) {
    const B = this.B, s = b.stato, d = b.dist, X = this.attivi; if (s === 'muore' || s === 'aria' || s === 'attacca' || s === 'stordito') return; if (s === 'aggrappata') { if (!B.auto || this.fuocoA(b.x, b.z, -4)) this.stacca(b); return; } if (this.scappa(b)) return;
    if (s === 'sotto') { const verso = B.v > 3 ? -(B.vx * (B.x - b.x) + B.vz * (B.z - b.z)) / B.v : 0, vicino = d < (B.auto ? 13 : 11) || verso > 0 && verso < 85 && verso < B.v * 3 && d - verso < 20; if (b._esce ? this.T > b._esce : vicino && this.puo(b) && !b.pace) { if (!b._esce) { this.inizia(b); for (const q of X) if (q.tipo === 'pulce' && q.stato === 'sotto' && !q._esce && ip(q.x - b.x, q.z - b.z) < 30) q._esce = this.T + this.r() * .9; } b.stato = 'esce'; b.t = 0; b.sabbia = 1; b._cool = .1 + this.r() * (B.v > 8 ? .5 : 1.8); this.ev('esce', b, null, .25); } return; }
    if (s === 'esce') return; if (this.modo === 'mondo' && (d > (b._largo || 58) || b._stanco > (b._largo ? 40 : 24)) || b.pace) { if (s !== 'gira') { b.stato = 'gira'; b.t = 0; } if (b.t > 4 && !b.pace) { b.stato = 'tuffo'; b.t = 0; this.ev('tuffo', b, null, .2); return; } b._wx *= .9; b._wz *= .9; return; }
    if (s === 'gira') { if (d < 45 && this.puo(b)) { b.stato = 'insegue'; b.t = 0; this.inizia(b); } else { if (b.t > 9 && this.modo === 'mondo') { b.stato = 'tuffo'; b.t = 0; return; } if (this.r() < .12) { const a = this.r() * 6.28; this.vai(b, sin(a) * 3, cos(a) * 3, 1.6); } return; } }
    if (s === 'tuffo') return; const f = B.f; b._giro = (b._giro ?? b.seme * 6.28) + b._lato * (.09 + b.seme * .05); // gira attorno, ognuna alla sua distanza, poi si raccoglie e salta
    if (f) { const a = atan2(b.x - f[0], b.z - f[2]) + b._lato * .25, R = FUOCO + 2 + b.seme * 3; this.vai(b, f[0] + sin(a) * R - b.x, f[2] + cos(a) * R - b.z, 3.4); return; }
    const tp = B.auto ? lim(d / max(B.v, 1), .3, 1) : .5, X1 = B.x + B.vx * tp - b.x, Z1 = B.z + B.vz * tp - b.z, dd = ip(X1, Z1), q0 = this.haAuto && B.auto ? this.A.I.z1 : 0; let n = 0, su = 0; for (const q of X) if (q.tipo === 'pulce') { if (q.stato === 'attacca' || q.stato === 'aria') n++; else if (q.stato === 'aggrappata') su++; }
    if (b._cool <= 0 && dd > 1.2 && dd < 5.6 + q0 * .7 && n < (B.auto ? 4 : B.notte ? 3 : 2) && su + n < 5 && abs(B.y - b.y) < 3.5) { b.stato = 'attacca'; b.t = 0; b._wx = b._wz = 0; b._r = atan2(X1, Z1); this.ev('attacca', b, null, .3); return; }
    const R = (B.auto ? q0 + 1.6 : 2.6) + b.seme * 2.4; this.vai(b, X1 + sin(b._giro) * R, Z1 + cos(b._giro) * R, dd > R + 2.5 ? TIPI.pulce.corre * (.9 + b.seme * .25) : 3.6);
  }
  pulce(b, dt) {
    const B = this.B, s = b.stato; if (s === 'sotto') { b.y = this.t.altezza(b.x, b.z) - .7; b.sabbia = 1; return; }
    if (s === 'esce') { b.y = this.t.altezza(b.x, b.z) - .7 * (1 - dolce(b.t / .4)); if (b.t > .42) { b.stato = 'insegue'; b.t = 0; } return; } if (s === 'tuffo') { b.y = this.t.altezza(b.x, b.z) - b.t * 1.4; b.sabbia = 1; if (b.t > .6) this.togli(b); return; }
    if (s === 'aria') { b.vy -= G * dt; b.x = lim(b.x + b.vx * dt, -this.meta, this.meta); b.y += b.vy * dt; b.z = lim(b.z + b.vz * dt, -this.meta, this.meta); b.passi += dt * 2; b.apre = .8; this.volta(b, atan2(b.vx, b.vz), 9, dt); const h = this.t.altezza(b.x, b.z);
      if (!B.auto && !b._preso && ip(B.x - b.x, B.z - b.z) < .66 && b.y > B.y - .3 && b.y < B.y + 1.8) { b._preso = true; const l = ip(b.vx, b.vz) || 1; if (this.pieta <= 0) { this.pieta = .5; this.segno(b, .08, 'piedi', [b.x, b.y, b.z], .3, [b.vx / l * 1.6, .6, b.vz / l * 1.6]); } b.vx *= -.3; b.vz *= -.3; b.vy = 1.6; }
      if (b.y <= h) { const v = ip(b.vx, b.vz); b.y = h; b.vy = 0; b.stato = b._perde ? 'stordito' : 'insegue'; b.t = 0; b._dur = .9; this.ev('atterra', b, null, .15 + min(.6, v / 25)); if (b._perde && v > 11) this.ferisci(b, (v / 11) ** 2 * 4, 'urto', [b.x, b.y + .2, b.z]); b._perde = false; b._cool = B.auto ? 1 + this.r() * 2.2 : 1.6 + this.r() * 2.8; } return; }
    this.muovi(b, dt); if (s === 'attacca') { this.volta(b, atan2(B.x + B.vx * .6 - b.x, B.z + B.vz * .6 - b.z), 9, dt); b.apre = min(1, b.t * 2.2); if (b.t > .47) this.balza(b); return; }
    if (s === 'stordito') { if (b.t > b._dur) { b.stato = 'insegue'; b.t = 0; b._cool = .6 + this.r(); } return; } const v = ip(b.vx, b.vz); if (v > .3) this.volta(b, atan2(b.vx, b.vz), 9, dt); else this.volta(b, atan2(B.x - b.x, B.z - b.z), 5, dt); if (b.vy === 0 && v > 1) b.y += abs(sin(b.passi * 2.4 + b.seme * 6)) * .16; b.apre += (.15 - b.apre) * min(1, dt * 6); b._verso -= dt; if (b._verso < 0) { b._verso = 3 + this.r() * 8; this.ev('verso', b, null, .3); }
  }
  balza(b) { const B = this.B, a = B.auto ? 1 : .8; let x = B.x - b.x, z = B.z - b.z, d = 1, tf = .5; for (let k = 0; k < 3; k++) { x = B.x + B.vx * tf * (B.auto ? 1 : .5) - b.x; z = B.z + B.vz * tf * (B.auto ? 1 : .5) - b.z; d = ip(x, z) || .1; tf = lim(d / 7, .3, .85); } const dy = B.y + (B.auto ? B.v > 6 ? min(3, this.A.I.y + .15) : min(1.5, this.A.I.y * .75) : a) - b.y, v = min(8, d / tf); b.vx = x / d * v + (B.auto ? lim(B.vx, -4, 4) * .4 : 0); b.vz = z / d * v + (B.auto ? lim(B.vz, -4, 4) * .4 : 0); b.vy = min(8, (dy + .5 * G * tf * tf) / tf); b.y += .05; b.stato = 'aria'; b.t = 0; b._preso = false; b._perde = false; b._r = atan2(x, z); this.ev('verso', b, null, .4); }
  /** Si attacca dove tocca; C è già pieno (cassa) */
  aggrappa(b) { const C = this.C; b.stato = 'aggrappata'; b.t = 0; b._l = [C.a, C.b, C.c]; b._ln = [C.na, C.nb, C.nc]; b._presa = 1; b._morso = .6 + this.r() * .8; b._gi = this.r() * 6.28; b._perde = false; this.ev('atterra', b, [C.x, C.y, C.z], .4, { chi: 'mezzo' }); this.attaccata(b, 0); }
  attaccata(b, dt) {
    const A = this.A; if (!this.haAuto || !A.v) { b.stato = 'aria'; b.t = 0; return; } const { R, p, I } = A, l = b._l, n = b._ln, W = i => R[i] * n[0] + R[i + 3] * n[1] + R[i + 6] * n[2];
    // cammina piano sulla lamiera e ogni tanto morde. Tiene finché il mezzo non accelera di lato, frena o sobbalza forte
    if (dt) { const v = .35 * dt * (sin(b.t * 1.7 + b.seme * 9) > 0 ? 1 : 0), s = sin(b._gi) * v, c = cos(b._gi) * v; if (abs(n[0]) > .5) { l[1] = lim(l[1] + s * .5, .5, I.y); l[2] = lim(l[2] + c, I.z0, I.z1); } else if (abs(n[2]) > .5) { l[0] = lim(l[0] + s, -I.x, I.x); l[1] = lim(l[1] + c * .5, .5, I.y); } else { l[0] = lim(l[0] + s, -I.x, I.x); l[2] = lim(l[2] + c, I.z0, I.z1); } b._gi += (b.seme - .5) * dt; b.passi += v; }
    b.x = p[0] + R[0] * l[0] + R[3] * l[1] + R[6] * l[2]; b.y = p[1] + R[1] * l[0] + R[4] * l[1] + R[7] * l[2]; b.z = p[2] + R[2] * l[0] + R[5] * l[1] + R[8] * l[2]; b.su[0] = W(0); b.su[1] = W(1); b.su[2] = W(2); this.velA(b.x, b.y, b.z); b.vx = this.Vx; b.vy = this.Vy; b.vz = this.Vz; b.rotta = giro(atan2(R[6], R[8]) + b._gi); if (!dt) return;
    const a = ip(A.acc[0], A.acc[1] * .8, A.acc[2]) + max(0, this.B.v - 12) * .25; /* anche il vento della corsa aiuta */ b._presa += a > 4.2 ? -(a - 4.2) * dt / 1.3 : dt * .12; b._presa = min(1, b._presa); b.apre = .3 + .7 * max(0, 1 - abs(b._morso) * 6); b._morso -= dt; if (b._morso < 0) { b._morso = 2 + this.r() * 1.2; b._morsi = (b._morsi || 0) + 1; this.segno(b, .02, 'mezzo', [b.x, b.y, b.z], .2); if (b._morsi > 4) { b._morsi = 0; this.stacca(b); return; } } // dopo cinque morsi salta giù: la si può sparare o investire
    if (b._presa <= 0 || A.colpo > 1.1 || R[4] < .2) this.stacca(b);
  }
  stacca(b) { const n = b.su; b.stato = 'aria'; b.t = 0; b._perde = true; b._preso = true; b.vx += n[0] * 2.6 - this.A.acc[0] * .12; b.vz += n[2] * 2.6 - this.A.acc[2] * .12; b.vy += 2.2 + n[1]; b.x += n[0] * .4; b.y += n[1] * .3 + .05; b.z += n[2] * .4; b._cool = 2; this.ev('verso', b, null, .5); }

  nido(b, dt) { const T = this.t; b.y = T.altezza(b.x, b.z) - (b.stato === 'muore' && b.t > 1.4 ? (b.t - 1.4) * 1.2 : 0); b.passi += dt; b.vx = b.vz = b.vy = 0; b.apre = .3 + .2 * sin(this.T * 1.3 + b.id); if (b.stato === 'muore') return; if (b.stato !== 'gira') { b.stato = 'gira'; b.t = 0; } b._cova = (b._cova ?? 5 + b.seme * 6) - dt; if (b._cova > 0) return; b._cova = 9 + this.r() * 8; if (b.dist > 32 || b.pace || !b._sveglia && !this.puo(b) || this.quante('pulce') >= 9) return; const a = this.r() * 6.28, q = this.crea('pulce', b.x + sin(a) * 1.3, b.z + cos(a) * 1.3, { stato: 'esce', rotta: a, _gr: this.gr }); q._tana = b._tana; if (q._tana) q._tana.vive++; b.apre = 1; this.ev('esce', q, null, .2); }
  quante(tipo) { let n = 0; for (const b of this.attivi) if (b.tipo === tipo && b.stato !== 'muore') n++; return n; }

  // ------------------------------------------------------------------ chi nuota nella sabbia: murene e madre
  /** La spina segue la strada fatta dalla testa: punti a distanza uguale lungo il filo dei posti dove è passata */
  arco(b) {
    const F = b._f, S = b.spina, d = TIPI[b.tipo].lungo / (NS - 1); let x = b.x, y = b.y, z = b.z, resto = d, k = 1, c = 0, ux = 0, uy = 0, uz = 0; S[0] = x; S[1] = y; S[2] = z;
    while (k < NS && c < NF) { const q = ((b._fi - c + NF) % NF) * 3, dx = F[q] - x, dy = F[q + 1] - y, dz = F[q + 2] - z, l = sqrt(dx * dx + dy * dy + dz * dz); if (l >= resto) { const u = resto / l; x += dx * u; y += dy * u; z += dz * u; S[k * 3] = x; S[k * 3 + 1] = y; S[k * 3 + 2] = z; k++; resto = d; ux = dx / l; uy = dy / l; uz = dz / l; } else { x = F[q]; y = F[q + 1]; z = F[q + 2]; resto -= l; c++; } }
    for (; k < NS; k++) { x += ux * d; y += uy * d; z += uz * d; S[k * 3] = x; S[k * 3 + 1] = y; S[k * 3 + 2] = z; }
    for (let v = b.tipo === 'madre' ? 2 : 1; v--;) { let a = S[0], e = S[1], g = S[2]; for (let i = 3; i < 93; i += 3) { const p = S[i], q = S[i + 1], w = S[i + 2]; S[i] = (a + 2 * p + S[i + 3]) / 4; S[i + 1] = (e + 2 * q + S[i + 4]) / 4; S[i + 2] = (g + 2 * w + S[i + 5]) / 4; a = p; e = q; g = w; } } // un filo di stiratura: niente spigoli
  }
  fila(b) { const F = b._f, p = TIPI[b.tipo].lungo / 62; let q = b._fi * 3, dx = b.x - F[q], dy = b.y - F[q + 1], dz = b.z - F[q + 2]; if (dx * dx + dy * dy + dz * dz < p * p) return; b._fi = (b._fi + 1) % NF; q = b._fi * 3; F[q] = b.x; F[q + 1] = b.y; F[q + 2] = b.z; }
  /** Sulla sabbia, fuori: tutto il corpo scende (o esce) fino a posarsi */
  posaSerpe(b, dt, tira) { const F = b._f, T = TIPI[b.tipo], alto = T.r * (b.tipo === 'madre' ? .35 : .8), giu = b._cad = min(16, (b._cad || 0) + 12 * dt); for (let i = 0; i < 66; i++) { const q = ((b._fi - i + NF) % NF) * 3, h = this.t.altezza(F[q], F[q + 2]) + alto; if (F[q + 1] > h) F[q + 1] = max(h, F[q + 1] - giu * dt); else if (tira) F[q + 1] = min(h, F[q + 1] + 4.5 * dt); } const h = this.t.altezza(b.x, b.z) + alto; b.y = b.y > h ? max(h, b.y - giu * dt) : tira ? min(h, b.y + 4.5 * dt) : b.y; }
  dritto(b, a, L) { const s = sin(a), c = cos(a); for (let k = 1; k < 4; k++) { const x = b.x + s * L * k / 3, z = b.z + c * L * k / 3; if (abs(x) > this.meta || abs(z) > this.meta || !b._libera && !this.sabbia(x, z)) return false; const f = b.tipo !== 'madre' && this.fuocoA(x, z, 1); if (f && ip(x - f[0], z - f[2]) < ip(b.x - f[0], b.z - f[2])) return false; } return true; } // la madre è l'unica che non ha paura del fuoco
  punta(b, a, L) { for (; L > 2; L *= .5) for (let k = 0; k < 13; k++) { const q = a + (k + 1 >> 1) * .5 * (k & 1 ? b._lato : -b._lato); if (this.dritto(b, q, L)) { b._r = q; return k === 0; } } b._r = b.rotta + 2.4 * b._lato; return false; }
  pensaSerpe(b) {
    const B = this.B, T = TIPI[b.tipo], madre = b.tipo === 'madre', dx = B.x - b.x, dz = B.z - b.z, d = b.dist, s = b.stato, mondo = this.modo === 'mondo'; if (s === 'aria' || s === 'tuffo' || s === 'stordito' || s === 'muore') return;
    if (s === 'attacca') { if (b._sputa) return; const tp = this.volo(b)[1], x = dx + B.vx * tp, z = dz + B.vz * tp; b._r = atan2(x, z); b._d = ip(x, z); if (b.t > (madre ? 5 : 3) || B.sicuro || b.t > T.avviso && !b._libera && !this.dritto(b, b.rotta, 4)) { b.stato = 'sotto'; b.t = 0; b._cool = 1.6; } return; }
    const casa = ip(B.x - b._casa[0], B.z - b._casa[1]), strada = madre && mondo && B.auto && this.t.distanza(B.x, B.z) < 12, caccia = !b.pace && !B.sicuro && (!mondo || (madre ? casa < 400 && !strada && d < 190 : casa < 150 && d < 85)) && (b._sveglia || this.puo(b)); b._stanca = b._sveglia ? (b._stanca || 0) + .1 : 0;
    if (b._sveglia && mondo && (!caccia || !madre && b._stanca > 32 || !madre && !this.puo(b))) { b._sveglia = false; b._riposo = this.T + 12; }
    if (caccia && this.T > (b._riposo || 0) && d < (madre ? 130 : 58)) { if (!b._sveglia) { this.inizia(b); this.ev('verso', b, [b.x, b.y + 1, b.z], 1); b._cool = 1.5 + this.r() * 2; }
      const R = T.tondo, avanti = abs(giro(atan2(dx + B.vx, dz + B.vz) - b.rotta)); if (madre && b.salute < .4 && this.T > (b._rs || 0) && d < 40 && d > 8) { b._rs = this.T + 13; b._sputa = true; b.stato = 'attacca'; b.t = 0; b._preso = false; this.ev('attacca', b, null, 1, { come: 'sabbia' }); return; }
      const fr = madre ? b._freme = d < 75 ? (b._freme || 0) + .1 : 0 : 0, im = lim((fr - 9) / 5, 0, 1); // la madre non gira in tondo all'infinito: se non le riesce l'affondo si volta e ci prova lo stesso
      if (b._cool <= 0 && d > T.salto.L * mix(.75, .3, im) && d < T.salto.L * 2.1 && avanti < mix(.75, 3.2, im) && this.approdo(b, dx, dz)) { b.stato = 'attacca'; b.t = 0; b._preso = false; b._d = d; this.ev('attacca', b, null, .9); return; }
      if (b._cool > 0 || d < T.salto.L * .76) b._entra = false; else if (d > T.salto.L * 1.3) b._entra = true; // prima si allarga, poi torna dentro dritta
      if (b._entra) this.punta(b, atan2(dx, dz), madre ? 14 : 7); else { const a = atan2(-dx, -dz) + b._lato * (madre ? .7 : .8), q = b._cool <= 0 ? T.salto.L * 1.8 : R; if (!this.punta(b, atan2(B.x + sin(a) * q - b.x, B.z + cos(a) * q - b.z), madre ? 14 : 7) && this.r() < .15) b._lato = -b._lato; } b._vt = T.v * (madre ? .85 : 1); return; }
    // in giro per il suo mare; la madre, se chi gioca passa sulla strada, lo accompagna da lontano con la vela fuori
    b._vt = T.v * (madre ? .62 : .45); if (madre && casa < 430 && d < 260) { const a = atan2(-dx, -dz) + b._lato * .6; this.punta(b, atan2(B.x + B.vx * 2 + sin(a) * 85 - b.x, B.z + B.vz * 2 + cos(a) * 85 - b.z), 16); return; }
    if (!b._meta || ip(b._meta[0] - b.x, b._meta[1] - b.z) < 12 || this.T > b._tm) { const a = this.r() * 6.28, e = this.r() * (madre ? 220 : 55); b._meta = [b._casa[0] + sin(a) * e, b._casa[1] + cos(a) * e]; b._tm = this.T + 20; } this.punta(b, atan2(b._meta[0] - b.x, b._meta[1] - b.z), madre ? 14 : 7);
  }
  /** Quanto dura il salto: spinta iniziale, e dopo quanti secondi la testa, scendendo, è all'altezza di chi gioca */
  volo(b) { const T = TIPI[b.tipo], S = T.salto, B = this.B, vy = sqrt(2 * S.G * (S.h + T.r)), tr = b.tipo === 'madre' ? .3 : .17, alto = B.y - this.t.altezza(b.x, b.z) + (B.auto ? this.A.I.y * .7 : 1) - T.r * .4 + (b.tipo === 'madre' ? 1 : 0), q = vy * vy - 2 * S.G * (alto - vy * tr / 2); return [vy, tr + (vy + sqrt(max(0, q))) / S.G]; }
  /** Il tuffo deve finire nella sabbia: vero se al di là di chi gioca ce n'è */
  approdo(b, dx, dz) { if (b._libera) { const h = this.t.altezza(b.x, b.z); for (let u = .15; u < 1.2; u += .15) if (abs(this.t.altezza(b.x + dx * u, b.z + dz * u) - h) > 3.5) return false; return true; } // fuori dalle dune (livelli): mai dentro un dirupo
    const S = TIPI[b.tipo].salto, d = ip(dx, dz) || 1, D = d + S.L * .25; for (const e of [0, 4, 9]) if (!this.sabbia(b.x + dx / d * (D + e), b.z + dz / d * (D + e))) return false; return true; }
  serpe(b, dt, pensa) {
    const T = TIPI[b.tipo], madre = b.tipo === 'madre', B = this.B; if (pensa) this.pensaSerpe(b); const s = b.stato, h = this.t.altezza(b.x, b.z);
    if (s === 'muore' || s === 'stordito') { // fermo sulla sabbia, a bocca aperta
      b._v *= exp(-dt * 3); const w = ip(b.vx, b.vz); if (w > 12) { b.vx *= 12 / w; b.vz *= 12 / w; } b.x = lim(b.x + b.vx * dt, -this.meta, this.meta); b.z = lim(b.z + b.vz * dt, -this.meta, this.meta); const h1 = this.t.altezza(b.x, b.z); if (b.y < h1 - T.r && (s === 'stordito' || b.t < 1.3)) b.y = max(h1 - 4, min(h1 - T.r, b.y + 20 * dt)); b.vx *= exp(-dt * 3); b.vz *= exp(-dt * 3); b.vy = 0; if (ip(b.vx, b.vz) > .3) this.fila(b); this.posaSerpe(b, dt, b._tira); b.apre = s === 'stordito' ? madre && b._ferma ? min(1, b.apre + dt * 4) : .75 + .2 * sin(b.t * 6) : max(.3, b.apre - dt * .4); b.alza = 1;
      if (s === 'muore') { if (b.t > 1.3) { const F = b._f; for (let i = 0; i < NF; i++) F[i * 3 + 1] -= (b.t - 1.3) * T.r * 3.4 * dt; b.y -= (b.t - 1.3) * T.r * 3.4 * dt; } this.arco(b); return; }
      if (b.t > b._dur) { b.stato = 'tuffo'; b.t = 0; b._tira = 0; b._ferma = false; b.vy = -1; b._v = T.v * .5; b._cool = (madre ? 4.5 : 3) + this.r() * 3; this.ev('tuffo', b, null, madre ? 1 : .6); } this.arco(b); return; }
    if (s === 'aria') { if (b._su) { b.vy = min(b._su, b.vy + b._su / (madre ? .3 : .17) * dt); if (b.vy >= b._su || b.t > .5) b._su = 0; } else b.vy -= T.salto.G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.passi += ip(b.vx, b.vz) * dt; b.rotta = atan2(b.vx, b.vz); b.alza = 1; b.apre = b._preso ? max(.15, b.apre - dt * 3) : min(1, b.apre + dt * 6); this.fila(b); this.arco(b); this.morde(b);
      if ((b.vy < 0 || b.t > .6) && b.y < h + T.r * .2 || b.t > .3 && b.y < h - T.r * 2) { this.ev('tuffo', b, [b.x, h, b.z], 1); if (madre) { b._freme = 0; b._ferma = true; b.stato = 'stordito'; b.t = 0; b._dur = 3.8; b._cad = 0; b.vx *= .35; b.vz *= .35; } else { b.stato = 'tuffo'; b.t = 0; b._cool = 2.6 + this.r() * 3.4; b._v = ip(b.vx, b.vz); if (!b._libera && !this.sabbia(b.x, b.z)) this.stordisci(b, 1.6); } } return; }
    if (s === 'attacca' && b._sputa) { b._v *= exp(-dt * 2); this.volta(b, atan2(B.x - b.x, B.z - b.z), 1.4, dt); b.y += (h + T.r * .7 - b.y) * min(1, dt * 4); b.alza = 1; b.apre = dolce(b.t / .8); if (b.t > .95 && !b._preso) { b._preso = true; const x = sin(b.rotta), z = cos(b.rotta), p = [b.x + x * 2, b.y + .8, b.z + z * 2]; this.ev('esce', b, p, 1, { come: 'sabbia', dir: [x, .15, z] }); const l = (B.x - b.x) * x + (B.z - b.z) * z, q = abs((B.x - b.x) * z - (B.z - b.z) * x); if (l > 0 && l < 42 && q < 1.6 + l * .25) this.segno(b, .1, B.auto ? 'mezzo' : 'piedi', [B.x, B.y + 1, B.z], .6, [x * 5, 1.5, z * 5], 'sabbia'); for (let k = 0; k < 5; k++) { const a = this.r() * 6.28, e = 8 + this.r() * 5; this.crea('pulce', B.x + sin(a) * e, B.z + cos(a) * e, { stato: 'sotto', _esce: this.T + .4 + this.r() * 2, rotta: a + PI, _gr: b._gr }); } } if (b.t > 1.7) { b._sputa = false; b.stato = 'sotto'; b.t = 0; b._cool = 3; } b.x += sin(b.rotta) * b._v * dt; b.z += cos(b.rotta) * b._v * dt; this.fila(b); this.arco(b); return; }
    // sotto: nuota. La testa ondeggia, la quota segue il terreno; quando punta sale e gonfia la sabbia
    const att = s === 'attacca', tuf = s === 'tuffo', vt = att ? T.v * (madre ? .8 : 1) : tuf ? T.v * .8 : b._vt || T.v * .6; b._v += lim(vt - b._v, -12 * dt, 9 * dt); const fuori = !b._libera && !this.sabbia(b.x, b.z); if (!fuori) { if (!b._ok) b._ok = [0, 0]; b._ok[0] = b.x; b._ok[1] = b.z; } else if (!att) { const q = b._ok || b._casa; b._r = atan2(q[0] - b.x, q[1] - b.z); } if (!tuf || b.t > .3) this.volta(b, b._r, T.sterza * (att ? madre ? 2 : 1.25 : fuori ? 1.8 : 1), dt); b._w += b._v * dt; let a = b.rotta + sin(b._w * (madre ? .16 : .62)) * (att ? .08 : .24), x = b.x + sin(a) * b._v * dt, z = b.z + cos(a) * b._v * dt;
    if (!b._libera && !fuori && !this.sabbia(x, z)) { b._v = min(b._v, 2.5); this.volta(b, b._r, 3.5, dt); if (this.sabbia(x, b.z)) z = b.z; else if (this.sabbia(b.x, z)) x = b.x; else { x = b.x; z = b.z; } } b.passi += ip(x - b.x, z - b.z); b.x = lim(x, -this.meta, this.meta); b.z = lim(z, -this.meta, this.meta); b.vx = sin(a) * b._v; b.vz = cos(a) * b._v;
    const vela = madre && !att && !tuf, giu = att ? mix(T.giu, T.r * .75, dolce(b.t / T.avviso)) : vela ? T.giu * .85 : T.giu, h1 = this.t.altezza(b.x, b.z), y = h1 - giu; b.y += h1 - h; { const u = lim((y - b.y) * 5, -9, 4), k = (madre ? 26 : 60) * dt; b.vy += lim(u - b.vy, -k, k); b.y = max(b.y + b.vy * dt, y - 2.5); } b.alza += ((att ? .3 : vela ? .35 : 0) - b.alza) * min(1, dt * 4); b.apre += ((att ? .35 : 0) - b.apre) * min(1, dt * 5); this.fila(b); this.arco(b); if (tuf && b.t > T.lungo / T.v * 1.05) { b.stato = 'sotto'; b.t = 0; }
    if (att && b.t > T.avviso && b._d < T.v * (T.scatto || 1.02) * this.volo(b)[1] && abs(giro(b._r - b.rotta)) < .4 && (!b._libera || this.approdo(b, sin(b._r) * b._d, cos(b._r) * b._d))) { const [vy, tv] = this.volo(b), v = lim(b._d / tv, T.v * .5, T.v * (T.scatto || 1.05)), q = b._r; b.rotta = q; b.vx = sin(q) * v; b.vz = cos(q) * v; b._su = vy; b.stato = 'aria'; b.t = 0; b._preso = false; b.sabbia = 1; b._cad = 0; this.ev('esce', b, [b.x, h1, b.z], 1); } b.sabbia = max(.25, b.sabbia - dt * .3);
  }
  /** In volo: la testa prende chi trova */
  morde(b) { if (b._preso) return; const B = this.B, T = TIPI[b.tipo], S = b.spina, r = T.testa; if (B.auto) { for (let i = 0; i < 3; i += 2) { if (this.cassa(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]) > r) continue; b._preso = true; const C = this.C, l = ip(b.vx, b.vz) || 1, q = min(b.tipo === 'madre' ? 22000 : 4200, this.A.m * 2.6); this.segno(b, T.danno[1], 'mezzo', [C.x, C.y, C.z], 1); this.spingiAuto(b.vx / l * q, q * .12, b.vz / l * q, C.x, C.y, C.z); return; } } else { const y = lim(b.y, B.y + .2, B.y + 1.6); if (ip(b.x - B.x, b.y - y, b.z - B.z) < r + .34) { b._preso = true; const l = ip(b.vx, b.vz) || 1; this.pieta = 1; this.segno(b, T.danno[0], 'piedi', [B.x, B.y + 1, B.z], 1, [b.vx / l * 8, 4.5, b.vz / l * 8]); } } }

  // ------------------------------------------------------------------ urti
  /** Fra loro, e con chi è a piedi: ci si scosta, senza passarsi attraverso */
  scosta(dt) {
    const X = this.attivi, B = this.B, n = X.length, solida = b => !b.spina && !b.via && !b.attore && b.stato !== 'muore' && b.stato !== 'aggrappata' && b.stato !== 'sotto' && b.stato !== 'tuffo'; for (let i = 0; i < n; i++) { const a = X[i]; if (!solida(a)) continue; const ra = a.tipo === 'paguro' ? 1.75 : TIPI[a.tipo].r + .05;
      for (let j = i + 1; j < n; j++) { const b = X[j], R = ra + (b.tipo === 'paguro' ? 1.75 : TIPI[b.tipo].r + .05), dx = b.x - a.x, dz = b.z - a.z; if (abs(dx) > R || abs(dz) > R || !solida(b)) continue; const d2 = dx * dx + dz * dz; if (d2 >= R * R || abs(a.y - b.y) > 1.6) continue; const d = sqrt(d2) || .01, ma = TIPI[a.tipo].massa * (a.tipo === 'nido' || a.stato === 'finto' ? 1e4 : 1), mb = TIPI[b.tipo].massa * (b.tipo === 'nido' || b.stato === 'finto' ? 1e4 : 1), e = min(R - d, 5 * dt), k = mb / (ma + mb), ux = d2 ? dx / d : 1, uz = d2 ? dz / d : 0; a.x -= ux * e * k; a.z -= uz * e * k; b.x += ux * e * (1 - k); b.z += uz * e * (1 - k); }
      if (!B.auto && a.stato !== 'aria' && a.stato !== 'finto' && a.tipo !== 'nido') { const R = (a.tipo === 'paguro' ? 1.35 : .3) + .3, dx = a.x - B.x, dz = a.z - B.z, d = ip(dx, dz); if (d < R && d > .001 && abs(a.y - B.y) < 1.7) { const e = min(R - d, 7 * dt); a.x += dx / d * e; a.z += dz / d * e; } } }
  }
  urti(dt) {
    const A = this.A, C = this.C, lungo = max(A.I.z1, -A.I.z0) + A.I.x, X = this.attivi, v2 = A.vel[0] ** 2 + A.vel[1] ** 2 + A.vel[2] ** 2;
    for (let i = X.length; i--;) { const b = X[i]; if (!b || b.via || b.attore || b.stato === 'aggrappata' || !b.sfere.length || b.tipo === 'nido' && b.stato === 'muore') continue; const T = TIPI[b.tipo], RR = lungo + T.R; if (abs(b.x - A.p[0]) > RR || abs(b.z - A.p[2]) > RR) continue; const morta = b.stato === 'muore'; if (b.stato === 'finto' && v2 < .04) continue;
      let m = 0, S = null; for (const s of b.sfere) { const e = this.cassa(s.x, s.y, s.z) - s.r; if (e < m) { m = e; S = s; } } if (!S) { b._tocca = 0; continue; } this.cassa(S.x, S.y, S.z); let nx = C.nx, ny = C.ny, nz = C.nz; const x = C.x, y = C.y, z = C.z; this.velA(x, y, z); const Vx = this.Vx, Vy = this.Vy, Vz = this.Vz;
      if (!b.spina && ny < .8 && ny > -.8) { const l = ip(nx, nz) || 1; nx /= l; nz /= l; ny = 0; } // chi sta a terra si urta di lato, non dall'alto
      else if (b.spina && (abs(ny) < .75 || S.y < A.p[1] + A.I.y + S.r * .6)) { let l = ip(nx, nz); if (l < .3) { nx = S.x - A.c[0]; nz = S.z - A.c[2]; l = ip(nx, nz) || 1; } nx /= l; nz /= l; ny = 0; } // le bestie lunghe non fanno mai da rampa
      const vc = Vx * nx + Vy * ny + Vz * nz, vb = b.vx * nx + b.vy * ny + b.vz * nz, vr = vc - vb; b._tocca = (b._tocca || 0) + dt; const sopra = b.spina && A.m > T.massa * 5; // il Mammut ci passa sopra
      // una pulce che salta addosso e non viene presa di muso si aggrappa
      const pulce = b.tipo === 'pulce' && !morta, w0 = pulce ? ip(Vx - b.vx, Vz - b.vz) : 0; if (pulce && b.stato === 'aria' && !b._perde && vc < 3.2 && w0 < 21) { if (this.B.auto) { this.aggrappa(b); continue; } }
      // di striscio, sotto la coda, in curva: toccata da un mezzo in corsa una pulce è spacciata comunque
      if (pulce && w0 > 5.5 && vr < 5 && !(b._perde && b.t < .2)) { this.muori(b, 'urto', [x, y, z]); b.vx = Vx * .45 + nx * 3.5; b.vz = Vz * .45 + nz * 3.5; b.vy = 2.5 + this.r() * 2; continue; }
      if (vr >= 3 && vc >= 2 && !morta && this.T > b._urto) { // preso: più va forte il mezzo, più fa male
        b._urto = this.T + .4; const vn = vr, front = nx * A.R[6] + nz * A.R[8] > .5, lama = A.lama && front, d = .55 * vn * vn * min(2.2, sqrt(A.m / 1700)) * (lama ? 1.4 : 1); if (!lama && !(A.lama && T.massa < 100)) { const q = .004 * vn * min(2, T.massa / A.m); if (q > .002) this.segno(b, q, 'mezzo', [x, y, z], min(1, vn / 20), null, 'urto'); }
        const spezza = b.tipo === 'pulce'; if (b.stato === 'attacca' && !b.spina) { b.stato = 'insegue'; b.t = 0; b._cool = 1.2; } this.colpisci(b, b.tipo === 'madre' ? min(d, 250) : d, { p: [x, y, z], tipo: 'urto', parte: S.parte }); if (!spezza && b.stato !== 'muore' && b.tipo !== 'madre' && b.stato !== 'alza') this.stordisci(b, .6 + min(1.2, vn * .08)); if (b.stato === 'muore' && b.tipo === 'pulce') { b.vy = 2 + this.r() * min(3, vn * .4); b.vx += (this.r() - .5) * 4; b.vz += (this.r() - .5) * 4; } }
      else if (vc > 1.1 && A.m / T.massa > 12 && !morta && b._tocca > .12 && b.stato !== 'aria') { // sotto le ruote, anche piano
        const q = 150 * min(1, vc / 2) * dt * (b.tipo === 'pulce' ? .5 : 1); if (b.salute * T.punti <= q) this.muori(b, 'urto', [x, y, z]); else { b.salute -= q / T.punti; b.colpo = max(b.colpo, .3); if (b.stato === 'finto') this.ferisci(b, .01, 'urto', [x, y, z]); else if (b.stato !== 'alza') this.stordisci(b, .4); } }
      if (vr > 0) { if (vc > .3 && !(morta && b.tipo === 'pulce')) { // si scambiano quantità di moto secondo le masse
          const M = A.m, w = T.massa, sf = b.stato === 'muore' && !morta, j = vr * (sf ? 1.25 : 1) * w * M / (w + M) * (morta ? b.spina ? .02 : .10 : sopra ? .12 : b._tocca > .05 && b.tipo !== 'madre' ? b.spina ? .04 : .15 : b.tipo === 'murena' ? .6 : 1) /* il botto è uno, poi la si spinge via: il mezzo non si impunta */, k = j * (sf ? .72 : 1); if (w > 60 || vr > 2) this.spingiAuto(-nx * k, -ny * k * .3, -nz * k, x, y, z); if (b.tipo !== 'nido' && b.tipo !== 'madre' && (!b.spina || b.stato === 'stordito' || b.stato === 'muore')) { b.vx += nx * j / w; b.vz += nz * j / w; if (vr > 4 && !b.spina) b.vy = max(b.vy, sf ? min(6.5, vr * .3) : min(4.5, vr * .16)); } }
        else if (!b.spina && b.tipo !== 'nido') { b.vx += nx * vr; b.vz += nz * vr; if (ny > .8 && b.vy < 0) b.vy = 0; } }
      if (!b.spina) { if (b.tipo !== 'nido') { const e = min(-m, .02 + abs(vc) * dt * 1.5 + 1.2 * dt); if (ny > .8) b.y += e; else { b.x += nx * e; b.z += nz * e; } } } else if (b.tipo === 'murena') { if (b.stato === 'stordito' || morta) { const e = min(-m, .02 + abs(vc) * dt), F = b._f; for (let k = 0; k < NF; k++) { F[k * 3] += nx * e; F[k * 3 + 2] += nz * e; } b.x += nx * e; b.z += nz * e; } } else if (vr > -1) { const e = min(.35, (sopra ? -m - 1 : -m) * .3); if (e > 0) this.spingiAuto(-nx * A.m * e, 0, -nz * A.m * e, x, y, z); } } // la madre non si sposta: è il mezzo che ne viene spinto fuori, anche quando è ferma a bocca aperta
  }

  // ------------------------------------------------------------------ la regia: tensione e respiro
  inVista(x, z) { return abs(giro(atan2(x - this.B.x, z - this.B.z) - this.B.guarda)) < 1.15; }
  regia(dt) {
    const B = this.B, r = this.r, salto = this.salto; this.salto = false; let vicine = 0; for (let i = this.attivi.length; i--;) { const b = this.attivi[i]; if (b.stato !== 'muore' && nemica(b.stato) && b.tipo !== 'nido' && b.dist < 48 || b.spina && b._sveglia && b.dist < 60) vicine++;
      // chi resta indietro torna nella sabbia, lontano dagli occhi
      const via = b.stato === 'finto' || b.tipo === 'nido' ? 270 : b.tipo === 'madre' ? 480 : b.tipo === 'murena' ? 230 : b.tipo === 'paguro' ? 200 : b._largo ? 170 : 90; if (b.dist > via || b.stato !== 'finto' && b.stato !== 'muore' && b.dist > via * .7 && !this.inVista(b.x, b.z) && b.tipo !== 'madre') { const q = b._tana, ucc = q?.uccise; this.togli(b); if (q && !ucc && q.vive <= 0) q.vuota = -1; } }
    if (this.scontro) { this.tFine = vicine ? 0 : this.tFine + dt; if (this.tFine > 3) { this.scontro = false; this.calma = B.notte ? 40 + r() * 28 : 42 + r() * 48; this.quiete = B.notte ? r() * 14 : 25 + r() * 55; this.voglia = B.notte ? 4 + r() * 22 : 70 + r() * 110; } } else { this.calma = max(0, this.calma - dt); if (this.calma <= 0) { this.quiete = max(0, this.quiete - dt); this.voglia -= dt; } }
    // le tane attorno
    for (const q of this.tane) { const d = ip(q.x - B.x, q.z - B.z); if (q.vuota >= 0) { if (this.T - q.vuota > 240 && d > 250) { q.vuota = -1; q.pronta = true; } continue; } if (q.vive > 0) continue; if (!q.pronta) { if (d > 250) q.pronta = true; else if (q.tipo === 'paguro' || q.tipo === 'pulci') continue; }
      if (q.tipo === 'paguro') { if (d > 240 || !salto && d < 70) continue; if (d < 170 && !salto && this.inVista(q.x, q.z)) { if (!B.notte) continue; } if (this.quante('paguro') >= 6) continue; const inGiro = B.notte && !this.primo && d > 90 && r() < .35, b = this.crea('paguro', q.x, q.z, { stato: inGiro ? 'gira' : 'finto', rotta: q.rot, scocca: q.scocca, seme: q.seme }); b._tana = q; b.voglia = this.primo || r() < (B.notte ? .85 : .55); q.vive = 1; q.uccise = 0; }
      else if (q.tipo === 'pulci') { if (d > 230 || !salto && d < 60 || d < 150 && !salto && !B.notte && this.inVista(q.x, q.z)) continue; if (q.casa && this.fis.raggio(q.x, this.t.altezza(q.x, q.z) + 6, q.z, 0, -5.8, 0) >= 0) { q.vuota = this.T; continue; } const b = this.crea('nido', q.x, q.z, { rotta: q.rot, seme: q.seme }); b._tana = q; q.vive = 1; q.uccise = 0; q.sciame = false; }
      else if (q.tipo === 'murena') { if (d > q.r + 115 || this.quante('murena') >= 2) continue; const b = this.crea('murena', q.x, q.z, { rotta: q.rot, seme: q.seme }); b._tana = q; q.vive = 1; q.uccise = 0; }
      else if (d < q.r + 110) { let x = q.x, z = q.z; for (let k = 0; k < 20 && (ip(x - B.x, z - B.z) < 150 || !this.sabbia(x, z)); k++) { const a = r() * 6.28, e = r() * 260; x = q.x + sin(a) * e; z = q.z + cos(a) * e; } const b = this.crea('madre', x, z, { rotta: r() * 6.28, seme: q.seme }); b._casa = [q.x, q.z]; b._tana = q; q.vive = 1; q.uccise = 0; } }
    // attorno a un nido le pulci aspettano sotto la sabbia, finché non si passa vicino
    for (const b of this.attivi) if (b.tipo === 'nido' && b._tana && !b._tana.sciame && b.stato !== 'muore' && b.dist < 95 && !this.primo && this.calma + this.quiete < 6 && !this.scontro) { b._tana.sciame = true; this.sciame(b.x, b.z, b._tana.n0 || 6, 3.5, b._tana); }
    if (this.scontro || this.calma > 0 || this.quiete > 0 || this.voglia > 0 || B.sicuro || this.primo && B.v > 6 || this.t.percorso?.[8] && ip(B.x - this.t.percorso[8].x, B.z - this.t.percorso[8].z) < 250 || (this.t.posti || []).some(p => ip(B.x - p.x, B.z - p.z) < p.raggio + 18)) return; this.voglia = 12; this.incontro();
  }
  /** Uno sciame sotto la sabbia attorno a un punto */
  sciame(x, z, n, largo, tana, op) { let q = 0; for (let k = 0; k < n * 4 && q < n; k++) { const a = this.r() * 6.283, e = largo * (.35 + this.r() * .65), X = x + sin(a) * e, Z = z + cos(a) * e, f = { tipo: 'pulce', x: X, z: Z, y: this.t.altezza(X, Z), _chiusa: !!tana?.casa }; if (!this.passabile(f, X, Z, 2)) continue; const b = this.crea('pulce', X, Z, { stato: 'sotto', rotta: this.r() * 6.283, ...op }); if (tana) { b._tana = tana; tana.vive++; } q++; } return q; }
  /** Non è successo niente da un po': qualcosa esce dalla sabbia più avanti, o arriva dal buio alle spalle */
  incontro() {
    const B = this.B, r = this.r, n = 5 + (r() * 4 | 0); if (this.quante('pulce') > 4) return; if (B.v > 6) { const L = 62 + B.v * 1.3; let x = B.x + B.vx / B.v * L, z = B.z + B.vz / B.v * L; if (this.t.distanza(B.x, B.z) < 9) { let m = 45 * 45, q = null; for (const p of this.t.punti || []) { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < m) { m = e; q = p; } } if (q) { const l = r() < .5 ? -5 : 5; x = q.x + q.tz * l; z = q.z - q.tx * l; } } if (ip(x - B.x, z - B.z) > 45 && !this.fuocoA(x, z, 14)) this.sciame(x, z, n, 5.5); return; }
    if (!B.notte && !this.primo) { const a = r() * 6.28, e = 24 + r() * 8, x = B.x + sin(a) * e, z = B.z + cos(a) * e; if (!this.fuocoA(x, z, 14)) { this.sciame(x, z, min(n, 6), 4, null, { _esce: this.T + 1 + r() }); this.arriva(); } return; }
    for (let k = 0; k < 12; k++) { const a = B.guarda + PI + (r() - .5) * 2.4, e = B.auto ? 74 + r() * 14 : 46 + r() * 14, x = B.x + sin(a) * e, z = B.z + cos(a) * e, q = { tipo: 'paguro', x, z, y: this.t.altezza(x, z) }; if (!this.passabile(q, x, z, 2) || this.fuocoA(x, z, 6)) continue; const solo = this.primo, tanti = !solo && !B.auto && r() < .3; if (solo || (tanti || r() < .35) && this.quante('paguro') < 4) { const b = this.crea('paguro', x, z, { stato: 'insegue', rotta: atan2(B.x - x, B.z - z), _largo: 120 }); b._casa = [B.x, B.z]; this.inizia(b); if (tanti && this.sciame(x, z, 5, 5, null, { _esce: this.T + 1.5 + r() * 2, _largo: 120 })) this.arriva(); } else if (this.sciame(x, z, n, 4, null, { _esce: this.T + .1, _largo: 120 })) this.arriva(); return; }
  }
  arriva() { for (const b of this.attivi) if (b.tipo === 'pulce' && b._esce) { this.inizia(b); break; } for (const b of this.attivi) if (b.tipo === 'pulce' && b._esce) b._gr = this.gr; }
}
void TANA_MADRE;
