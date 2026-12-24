// Come si muove il pilota: nessuna animazione registrata, ogni posa è calcolata sul momento.
// L'idea: ogni piede sa dove è piantato NEL MONDO e lì resta finché non si stacca; le gambe ci arrivano da sole (così non si pattina, nemmeno girando o frenando).
// Il bacino sta sopra i piedi, il busto risponde al bacino, la testa resta ferma, le braccia e la stoffa seguono per inerzia.
import { OSSA, OSSO, OCCHI } from './scheletro.js';
const N = OSSA.length, TAU = Math.PI * 2, { sin, cos, min, max, abs, exp, hypot } = Math, lim = (x, a, b) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const tab = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return mix(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };
const num = (x, d = 0) => Number.isFinite(x) ? x : d, avv = a => a - TAU * Math.round(a / TAU), minD = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }; // minimo senza spigolo
// ---- quaternioni [x, y, z, w]
export const qPer = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qInv = q => [-q[0], -q[1], -q[2], q[3]];
export const qV = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
/** Rotazione da angoli: prima z, poi x, poi y (y positivo = girarsi a sinistra, x positivo = chinarsi in avanti, z positivo = piegarsi verso la sua destra) */
export const qE = (x, y, z) => { const a = sin(x / 2), A = cos(x / 2), b = sin(y / 2), B = cos(y / 2), c = sin(z / 2), C = cos(z / 2); return [a * B * C + A * b * c, A * b * C - a * B * c, A * B * c - a * b * C, A * B * C + a * b * c]; };
/** A metà strada fra due rotazioni (t da 0 a 1) */
export const qM = (a, b, t) => { const k = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t, o = [mix(a[0], 0, t) + b[0] * k, mix(a[1], 0, t) + b[1] * k, mix(a[2], 0, t) + b[2] * k, mix(a[3], 0, t) + b[3] * k], l = hypot(o[0], o[1], o[2], o[3]) || 1; return [o[0] / l, o[1] / l, o[2] / l, o[3] / l]; };
const qAsse = (a, g) => { const s = sin(g / 2); return [a[0] * s, a[1] * s, a[2] * s, cos(g / 2)]; };
const qBase = (X, Y, Z) => { // da tre assi (colonne) a quaternione
  const t = X[0] + Y[1] + Z[2]; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; }
  if (X[0] > Y[1] && X[0] > Z[2]) { const s = Math.sqrt(1 + X[0] - Y[1] - Z[2]) * 2; return [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; }
  if (Y[1] > Z[2]) { const s = Math.sqrt(1 + Y[1] - X[0] - Z[2]) * 2; return [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; } const s = Math.sqrt(1 + Z[2] - X[0] - Y[1]) * 2; return [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], vx = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pr = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hypot(a[0], a[1], a[2]), nor = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, vm = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** Base con Y lungo d e Z il più vicino possibile a p */
const base = (d, p) => { const Y = nor(d); let X = vx(Y, p); if (len(X) < 1e-5) X = vx(Y, abs(Y[0]) < .9 ? [1, 0, 0] : [0, 0, 1]); X = nor(X); return qBase(X, Y, vx(X, Y)); };
const asse = (d, X) => { const Y = nor(d); return qBase(X, Y, vx(X, Y)); };
/** Arto di due ossa: da h (attacco) deve arrivare a t; piega verso p. Dà le rotazioni nel mondo delle due ossa. o0, o1, o2: i tre punti nella posa di costruzione */
export function arto(o0, o1, o2, p0, h, t, p) {
  const a = len(sub(o1, o0)), b = len(sub(o2, o1)), D = sub(t, h), d = lim(len(D), abs(a - b) + .01, a + b - .0008), u = nor(D), k = lim((a * a + d * d - b * b) / (2 * a * d), -1, 1), P = nor(add(p, u, -pr(p, u))), g = add(add(h, u, a * k), P, a * Math.sqrt(1 - k * k)), t2 = add(h, u, d), X = nor(vx(u, P)); // il perno del ginocchio è lo stesso per le due ossa: non si rovescia mai
  return [qPer(asse(sub(g, h), X), qInv(base(sub(o1, o0), p0))), qPer(asse(sub(t2, g), X), qInv(base(sub(o2, o1), p0))), g];
}
const O = n => OSSA[OSSO[n]].p, LATI = [['S', 1], ['D', -1]];
/** Molla smorzata che non scoppia mai, per qualunque dt: o = { x, v } insegue il punto t; w quanto è rapida, z quanto è frenata (1 = non rimbalza) */
const molla = (o, t, w, z, dt) => { const k = w * w * dt; o.v = (o.v + k * (t - o.x)) / (1 + 2 * z * w * dt + k * dt); o.x += o.v * dt; return o.x; };
const M0 = (x = 0) => ({ x, v: 0 });

// ---- il passo secondo la velocità: cicli al secondo, parte del ciclo in cui ogni piede sta a terra, quanto sta indietro il centro dell'appoggio
const CAD = [[0, .62], [.5, .74], [1, .92], [1.6, 1.10], [2.2, 1.27], [3, 1.39], [4, 1.48], [5.2, 1.58], [6.5, 1.70]], APP = [[0, .70], [.8, .64], [1.6, .60], [2.2, .53], [3, .40], [4, .315], [5.2, .27], [6.5, .235]], CEN = [[0, 0], [1, -.045], [1.6, -.068], [3, -.062], [5.2, -.045], [6.5, -.050]];
// ---- misure del piede, rispetto al punto a terra sotto la caviglia
const CAV = O('cavigliaS'), PUN = O('puntaS'), ORI = [CAV[0], 0, CAV[2] + .025], PALLA = [PUN[0] - ORI[0], PUN[1], PUN[2] - ORI[2]], C0 = [0, CAV[1], CAV[2] - ORI[2]], TACCO = [0, 0, -.095], GAMBA = len(sub(O('ginocchioS'), O('cosciaS'))) + len(sub(O('cavigliaS'), O('ginocchioS')));
const GOM = s => [-Math.SQRT1_2, -Math.SQRT1_2 * s, 0], PRESA = .088; // asse del gomito nella posa di costruzione; dal polso al centro del pugno
const ANCHE = [.095, .925 - .965, 0];
// quanto può girare al massimo ogni osso in un secondo: rete di sicurezza contro gli scatti
const TETTO = OSSA.map(o => /falda|lembo|sciarpa/.test(o.nome) ? 22 : /coscia|ginocchio|caviglia|punta/.test(o.nome) ? 34 : /braccio|gomito|mano|spalla/.test(o.nome) ? 17 : 9);

export class Mosse {
  constructor() { this.q = new Float32Array(N * 4); for (let i = 0; i < N; i++) this.q[i * 4 + 3] = 1; this.radice = [0, 0, 0]; this.piede = null; this.dove = [0, 0]; this.azzera(); }
  /** Dimentica tutto e riparte da fermo in piedi (da chiamare quando il pilota compare in un altro posto) */
  azzera() {
    this.nuovo = true; this.t = 0; this.fase = 0; this.X = 0; this.Z = 0; this.A = 0; this.mv = M0(); this.mg = M0(); this.acc = 0; this.va = false; this.mu = 0; this.c1 = this.s1 = this.c2 = this.s2 = 0; this.aria = 0; this.volo = 0; this.vy = 0; this.aT = true; this.terra = 1; this.coda = []; this.s = 0;
    this.colpo = M0(); this.scossa = M0(); this.lar = M0(); this.peso = M0(1); this.pesoV = 1; this.pesoT = 5; this.t0 = 0; this.gesto = M0(); this.gestoT = 14; this.sg = [M0(), M0()]; this.vaga = M0(); this.vagaV = 0; this.vagaT = 3; this.yb = M0(); this.pend = [M0(), M0()]; this.giu = 0; this.px = M0(); this.nuca = 0; this.pz = M0(); this.incl = M0(); this.lato = M0(); this.pen = M0(); this.seme = 7; this.sistema = false; this.gv = M0(); this.pb = null; this.vb = [0, 0, 0]; this.ab = [0, 0, 0];
    this.p = LATI.map(([l, s]) => ({ l, s, st: 'terra', x: 0, z: 0, a: 0, gx: 0, gz: 0, dh: 0, dy: 0, u: 0, lp: 0, lx: 0, lz: 0, la: 0, lg: [0, 0], ldh: 0, tx: 0, tz: 0, ta: 0, pi: 0, da: 9, A: [M0(), M0(), M0(), M0()], fp: 0, b: [0, 0, 0], ya: 0 }));
    this.st = {}; for (const n of ['faldaS', 'faldaD', 'lemboS', 'lemboD', 'sciarpa']) this.st[n] = { a: M0(), b: M0(), r: M0() }; this.mondo = OSSA.map(() => ({ q: [0, 0, 0, 1], p: [0, 0, 0] }));
  }
  caso() { this.seme = (this.seme * 16807) % 2147483647; return this.seme / 2147483647; }
  /** dal mondo alle coordinate del pilota e ritorno */
  dentro(x, z) { const c = cos(this.A), s = sin(this.A), a = x - this.X, b = z - this.Z; return [a * c - b * s, a * s + b * c]; }
  fuori(x, z) { const c = cos(this.A), s = sin(this.A); return [this.X + x * c + z * s, this.Z - x * s + z * c]; }
  /** Pendenza del suolo sotto un piede in (x, z) girato di a; sui gradini lo scarpone resta piano, all'altezza del punto più alto che tocca */
  poggia(x, z, a) {
    const f = this.suolo, c = cos(a), s = sin(a), h = f(x, z), p = f(x + s * .19, z + c * .19), d = f(x - s * .09, z - c * .09), l = f(x + c * .04, z - s * .04); let gl = (p - d) / .28, gt = (l - h) / .04, dh = 0;
    if (abs(p * .64 + d * 1.36 - 2 * h) > .04 || abs(gl) > 1.1 || abs(gt) > 1.1) { dh = lim(max(p, d, l, h) - h, 0, .25); gl = gt = 0; } return [gl * s + gt * c, gl * c - gt * s, dh];
  }
  stacca(q, lp) { q.st = 'volo'; q.u = 0; q.lp = lp; q.lx = q.x; q.lz = q.z; q.la = q.a; q.lg = [q.gx, q.gz]; q.ldh = q.dh + q.dy; q.dy = 0; q.nuova = true; q.sale = 0; }
  tocca(q) { q.st = 'terra'; q.da = 0; q.u = 1; this.coda.push(q); this.scossa.v -= mix(.05, .32, sm(.8, 5, abs(this.mv.x))); }

  /** S: { dt, v: velocità in avanti (m/s), aTerra, vy, giro: rad/s (positivo a sinistra), testa: [girata, alzata], suolo(x, z): altezza del terreno rispetto ai piedi in coordinate del pilota,
   *       botta: 0..1 quando atterra, siede: 0..1, volante: { c, inc, r, giro }, pedali: [y, z] facoltativo, schiena: quanto è sdraiato (rad) facoltativo }
   *  Risultato: this.q (rotazione di ogni osso rispetto al padre), this.radice (spostamento del bacino), this.piede: 'S' o 'D' nel momento in cui un piede tocca terra, se no null; this.dove = [x, z] di quel piede */
  passo(S) {
    const dt = lim(num(S.dt, 1 / 60), 1e-4, .05), V = lim(num(S.v), -4, 9), G = lim(num(S.giro), -12, 12), vy = lim(num(S.vy), -40, 20), siedeV = lim(num(S.siede), 0, 1), f0 = S.suolo; this.suolo = f0 ? (x, z) => lim(num(f0(x, z)), -3, 3) : () => 0; const suolo = this.suolo; this.t += dt; this.dt = dt; const t = this.t;
    this.s = this.nuovo ? siedeV : this.s + lim(siedeV - this.s, -3.2 * dt, 3.2 * dt); const siede = this.s * this.s * (3 - 2 * this.s), aTerra = S.aTerra !== false || siedeV > .5;
    // ---- dove siamo nel mondo, e quanto in fretta andiamo
    this.A += G * dt * .5; this.X += sin(this.A) * V * dt; this.Z += cos(this.A) * V * dt; this.A += G * dt * .5; if (abs(this.A) > 50) { const k = TAU * Math.round(this.A / TAU); this.A -= k; for (const q of this.p) { q.a -= k; q.la -= k; q.ta -= k; } }
    const v = molla(this.mv, V, 11, 1, dt), g = molla(this.mg, G, 10, 1, dt), va = abs(v), dir = (abs(V) > .3 ? V : v) < 0 ? -1 : 1; this.acc = lim(this.mv.v, -14, 14); const acc = molla(this.pen, this.acc, 9, .9, dt), vf = max(va, .55 * abs(V));
    const corsa = sm(2.1, 3.3, va), cad = tab(CAD, max(va, .8 * abs(V))), D = tab(APP, vf) - .10 * abs(this.pend[0].x), indietro = dir < 0;
    // ---- a terra o in aria
    if (!aTerra) { if (this.aT) { this.volo = 0; for (const q of this.p) this.inAria(q); } this.volo += dt; this.vy = vy; }
    else if (!this.aT) { const b = max(num(S.botta), sm(1.5, 11, -this.vy) * .9); this.atterra(b); } else if (S.botta > .02) this.colpo.v -= lim(num(S.botta), 0, 1) * 4.2;
    this.aT = aTerra; this.aria += ((aTerra ? 0 : 1) - this.aria) * (1 - exp(-dt * (aTerra ? 9 : 13))); const aria = this.aria; molla(this.colpo, 0, 9.5, .82, dt); this.colpo.x = max(this.colpo.x, -.36); molla(this.scossa, 0, 26, .55, dt); this.terra = aTerra ? this.terra + dt : 0; const schiac = lim(-this.colpo.x / .28, -.3, 1.25);
    const cade = sm(3, -3.5, this.vy), lungo = sm(-5, -10, this.vy) * sm(.35, .8, this.volo);
    // ---- cammina o sta fermo
    const era = this.va; if (siede > .02 || !aTerra) this.va = false; else if (this.va) { if (abs(V) < .12 && va < .55) this.va = false; } else if (abs(V) > .22) this.va = true;
    if (this.va && !era) this.parte(D, dir); if (this.nuovo) { this.nuovo = false; for (const q of this.p) { const c = this.casa(q, 0); [q.x, q.z, q.a] = c; const l = this.dentro(q.x, q.z);[q.gx, q.gz, q.dh] = this.poggia(l[0], l[1], q.a - this.A); } }
    if (this.va) this.fase = (this.fase + cad * dt) % 1; this.mu += ((this.va ? sm(.05, 1.1, va) : 0) - this.mu) * (1 - exp(-dt * 9)); const mu = this.mu, f = this.fase, kf = 1 - exp(-dt * 34); { const a = f * TAU + 9.4 / 34; this.c1 += (mu * cos(a) - this.c1) * kf; this.s1 += (mu * sin(a) - this.s1) * kf; this.c2 += (mu * cos(2 * a) - this.c2) * kf; this.s2 += (mu * sin(2 * a) - this.s2) * kf; }
    const o1 = p => this.c1 * cos(p * TAU) + this.s1 * sin(p * TAU), o2 = p => this.c2 * cos(p * 2 * TAU) + this.s2 * sin(p * 2 * TAU), calmo = (1 - mu) * (1 - aria); // onde del passo: massime quando la fase vale p
    this.piedi(dt, V, G, v, g, cad, D, corsa, dir, siede, cade, lungo); this.piede = null; if (this.coda.length) { const q = this.coda.shift(); this.piede = siede > .5 ? null : q.l; const l = this.dentro(q.x, q.z); this.dove = [l[0], l[1]]; }
    // ---- fermo: il peso passa da una gamba all'altra, ogni tanto si guarda attorno o si ripara gli occhi dal sole
    const ozio = calmo > .9 && siede < .1 && abs(G) < .1; this.t0 = ozio ? this.t0 + dt : 0; if ((this.pesoT -= dt) < 0) { this.pesoV = -Math.sign(this.pesoV || 1) * mix(.65, 1, this.caso()); this.pesoT = mix(5, 11, this.caso()); } const peso = molla(this.peso, this.pesoV, 2.6, .95, dt) * calmo;
    if ((this.vagaT -= dt) < 0) { this.vagaV = this.caso() < .35 ? 0 : (this.caso() - .5) * 1.1; this.vagaT = mix(1.8, 5, this.caso()); } const vaga = molla(this.vaga, this.t0 > 2 ? this.vagaV : 0, 2.4, 1, dt) * calmo;
    if (ozio && this.t0 > 4) this.gestoT -= dt; if (!ozio) this.gestoT = max(this.gestoT, 5); if (this.gestoT < -4.2) this.gestoT = mix(16, 30, this.caso()); const riparo = lim(molla(this.gesto, this.gestoT < 0 && ozio ? 1 : 0, 5.2, 1, dt), 0, 1), respiro = sin(t * mix(1.55, 4.2, corsa * mu)), fiato = mix(.55, 1, corsa) * respiro;
    const tg = lim(num(S.testa && S.testa[0]), -1.45, 1.45), ta = lim(num(S.testa && S.testa[1]), -.8, .8), sgY = molla(this.sg[0], tg + lim(g * .16, -.4, .4) * (1 - siede), 11, 1, dt), sgX = molla(this.sg[1], ta, 11, 1, dt);
    // ---- terreno in salita o in discesa, curva, spinta
    const pend = molla(this.pend[0], lim((suolo(0, .4) - suolo(0, -.4)) / .8, -.9, .9) * (aTerra ? 1 : 0), 7, 1, dt), piega = molla(this.incl, lim(-Math.atan(v * g / 9.81) * .65, -.27, .27), 9, 1, dt), spinta = lim(acc * .030, -.24, .26) * (1 - aria), salita = max(0, pend), scende = max(0, -pend);
    // ---- bacino
    const [pS, pD] = this.p, zM = (pS.b[2] + pD.b[2]) / 2, xM = (pS.b[0] + pD.b[0]) / 2, passoA = this.va ? 1 : 0; molla(this.pz, passoA ? .015 + .02 * corsa : lim(zM, -.3, .3) * .8 * (1 - aria), 7, 1, dt); molla(this.px, passoA ? 0 : lim(xM, -.12, .12) * .8 * (1 - aria), 7, 1, dt);
    const rimb = mix(.018, .036, corsa), alta = mix(.020, .074, corsa), cima = mix(.315, D / 2 + .25, corsa), chino = .02 + mix(.045, .19, corsa) * mu * dir * (indietro ? .6 : 1) + spinta + salita * .22 - scende * .24;
    let hy = -.020 - alta * mu + rimb * o2(cima) + this.scossa.x + this.colpo.x * (1 - siede) - calmo * abs(peso) * .014 + fiato * .002 * calmo - (salita * .13 + scende * .07) * sm(0, .5, mu + .3) - max(0, abs(acc) - 3) * .005 + aria * .02; const lx = this.px.x + peso * .052 + mix(.024, .012, corsa) * o1(D / 2) - sin(piega) * .45, lz = this.pz.x + sin(spinta) * .32 - schiac * .07 + pend * .05;
    const by = -mix(.11, .15, corsa) * dir * o1(.02) + molla(this.yb, lim(passoA ? 0 : (pS.ya + pD.ya) / 2, -.7, .7) * .55 * (1 - aria), 8, 1, dt), bz = mix(.050, .055, corsa) * o1(.17) + peso * .095 + piega * .9, bx = chino * .55 + schiac * .30 + aria * mix(.10, .02, cade) + .010 * o2(.1) - calmo * .015;
    // busto: gira al contrario del bacino, compensa le inclinazioni; da stanco sta un po' curvo
    const cy = mix(.085, .20, corsa) * dir * o1(.03) + this.yb.x * .45 + g * .05 + sgY * .16 + vaga * .22 - calmo * peso * .05, cz = -mix(.028, .03, corsa) * o1(.2) - peso * .080 + piega * 1.15 + g * -.012 - riparo * .03, cx = chino * 1.05 + .070 * calmo + schiac * .55 + aria * mix(.16, .10, cade) - lungo * .15 + fiato * -.008 + .014 * o2(.18) + salita * .10 - this.scossa.x * 2.2;
    let Qb = qE(bx, by, bz), Qc = qE(cx, cy, cz), Qt = qE(-sgX * .92 + cx * .12 + schiac * .12 - aria * cade * -.16 + calmo * .02 + lungo * .1, sgY + vaga * .9 + cy * .10, cz * .25 - vaga * .05 + piega * .3 + sgY * sgX * .1);
    // da seduto: busto un po' sdraiato, occhi inchiodati nel loro punto
    const sch = lim(num(S.schiena, .24), 0, .8), W = this.volante(S.volante, siede); this.nuca += ((W ? sm(.53, .66, hypot(W.c[2] - .02, W.c[1] - 1.43)) * siede : 0) - this.nuca) * (1 - exp(-dt * 8)); // volante lontano: testa indietro e spalle avanti
    if (siede > 0) { const gv = lim(W ? W.g : 0, -1, 1) * .035; Qb = qM(Qb, qE(-sch * 1.45, 0, 0), siede); Qc = qM(Qc, qE(-sch * .72 + fiato * -.004, gv + sgY * .10, gv * .6), siede); Qt = qM(Qt, qE(-sgX * .92, sgY, sgY * .04), siede); }
    let rad = [lx, hy, lz]; const oc = sub(OCCHI, O('testa')), occhi = r => { this.tronco(Qb, Qc, Qt, r); return add(this.mondo[OSSO.testa].p, qV(this.mondo[OSSO.testa].q, oc)); };
    if (siede > 0) { // le anche restano sul sedile: se gira la testa è il busto che si sposta di un niente, così gli occhi non si muovono
      const Q1 = Qt; Qt = [0, 0, 0, 1]; const e0 = occhi([0, 0, 0]), r0 = sub(OCCHI, e0); Qt = Q1; for (let k = 0; k < 2; k++) { const e = sub(OCCHI, occhi(r0)); const c = qE(lim(e[2] * 1.5, -.3, .3) * siede, 0, lim(-e[0] * 1.5, -.3, .3) * siede); Qb = qPer(qM([0, 0, 0, 1], c, .6), Qb); Qc = qPer(c, Qc); } const r1 = sub(OCCHI, occhi([0, 0, 0])); rad = vm(rad, r1, siede);
    }
    // ---- gambe: il bacino scende quanto basta perché i piedi piantati ci arrivino
    const an = (r, q) => add(add(O('bacino'), r), qV(Qb, [q.s * ANCHE[0], ANCHE[1], ANCHE[2]])); let manca = 0;
    for (const q of this.p) { const w = q.st === 'terra' ? 1 : q.st === 'volo' ? sm(mix(.55, .75, corsa), .97, q.u) : 0; if (!w) continue; const c = this.caviglia(q, q.st === 'terra' ? max(q.pi, this.va && q.b[2] * dir < 0 ? .75 : .25 * (1 - aria)) : q.pi), h = an(rad, q), o = hypot(c[0] - h[0], c[2] - h[2]), top = c[1] + Math.sqrt(max(.02, (GAMBA * .994) ** 2 - o * o)); manca = max(manca, (h[1] - top + .008) * w); }
    manca = lim(manca, 0, .45) * (1 - siede) * (1 - aria); this.giu += lim((manca - this.giu) * (1 - exp(-dt * (manca > this.giu ? 32 : 9))), -1.2 * dt, 2 * dt); rad[1] -= this.giu; if (!Number.isFinite(rad[0] + rad[1] + rad[2])) { this.azzera(); return this; }
    this.tronco(Qb, Qc, Qt, rad); this.radice = rad; const w = this.mondo, q = this.r = {}; q.bacino = Qb; q.vita = qPer(qInv(Qb), w[OSSO.vita].q); q.petto = qPer(qInv(w[OSSO.vita].q), Qc); q.collo = qPer(qInv(Qc), w[OSSO.collo].q); q.testa = qPer(qInv(w[OSSO.collo].q), Qt);
    const ped = Array.isArray(S.pedali) ? S.pedali : [.52, .65]; for (const p of this.p) this.gamba(p, q, Qb, an(rad, p), siede, ped, dt);
    // ---- braccia
    this.braccia(q, { mu, corsa, o1, aria, cade, lungo, schiac, siede, W, calmo, peso, riparo, fiato, acc, Qc, Qb, dir, dt, scossa: this.scossa.x, g });
    this.stoffa(q, { dt, v: V, vy: aTerra ? 0 : vy, g, siede, Qb, Qc, aria, corsa });
    // ---- rete di sicurezza: nessun osso scatta
    for (const n in q) { const i = OSSO[n], k = i * 4, a = this.q, b = q[n]; if (!Number.isFinite(b[0] + b[1] + b[2] + b[3])) { this.azzera(); break; } if (this.fatto) { const c = abs(a[k] * b[0] + a[k + 1] * b[1] + a[k + 2] * b[2] + a[k + 3] * b[3]), an = 2 * Math.acos(min(1, c)), M = TETTO[i] * dt; if (an > M) { a.set(qM([a[k], a[k + 1], a[k + 2], a[k + 3]], b, M / an), k); continue; } } a.set(b, k); } this.fatto = true; return this;
  }

  /** Dove starebbe comodo un piede da fermo (nel mondo): mai simmetrico, uno un po' avanti e più aperto dell'altro */
  casa(q, an) { const s = q.s, [x, z, y] = s > 0 ? [.125, .075, .20] : [-.135, -.055, -.34], A = this.A + an, c = cos(A), k = sin(A); return [this.X + x * c + z * k, this.Z - x * k + z * c, A + y]; }
  /** Si comincia a camminare: parte il piede già in aria, oppure quello rimasto indietro */
  parte(D, dir) { const [a, b] = this.p, vola = this.p.find(q => q.st === 'volo'); let q = vola; if (!q) { const za = this.dentro(a.x, a.z)[1] * dir, zb = this.dentro(b.x, b.z)[1] * dir; q = za < zb ? a : b; } const p = vola ? D + q.u * (1 - D) : D; if (vola) { q.lp = lim((p - q.u) / max(.05, 1 - q.u), 0, .9); } this.fase = (p - (q.s > 0 ? 0 : .5) + 1) % 1; for (const k of this.p) k.fp = (this.fase + (k.s > 0 ? 0 : .5)) % 1; }
  inAria(q) { const a = q.b; q.st = 'aria'; [q.A[0].x, q.A[1].x, q.A[2].x, q.A[3].x] = [a[0], a[1], a[2], q.ya]; for (const m of q.A) m.v = 0; q.avanti = q.b[2]; q.gx = q.gz = 0; if (q === this.p[1]) { const [S, D] = this.p; this.testaS = S.avanti >= D.avanti ? 1 : -1; } }
  atterra(b) { this.colpo.v = min(this.colpo.v, 0) - (.5 + b * 4.4); for (const q of this.p) { if (q.st !== 'aria') continue; const [x, y, z, a] = q.A.map(m => m.x), w = this.fuori(x, z), g = this.suolo(x, z); q.x = w[0]; q.z = w[1]; q.a = this.A + a; [q.gx, q.gz, q.dh] = this.poggia(x, z, a); { const gx = q.gx, gz = q.gz, c = cos(this.A), s = sin(this.A); q.gx = gx * c + gz * s; q.gz = gz * c - gx * s; } this.tocca(q); q.dy = lim(y - g - q.dh, 0, .5); } this.attesa = .22 + b * .2; }

  /** I piedi: piantati, in volo verso il prossimo appoggio, oppure in aria con tutto il corpo. Alla fine q.b è il punto a terra sotto la caviglia (coordinate del pilota) e q.ya quanto è girato */
  piedi(dt, V, G, v, g, cad, D, corsa, dir, siede, cade, lungo) {
    const va = abs(v), P = this.p, suolo = this.suolo, passi = this.va; if (this.attesa > 0) this.attesa -= dt; const lento = sm(.15, 1.3, va), ind = dir < 0;
    for (const q of P) {
      const altro = P[q.s > 0 ? 1 : 0]; q.da += dt; let pT = 0, vel = 13; const fp = (this.fase + (q.s > 0 ? 0 : .5)) % 1, tallone = (ind ? .34 : mix(-.33, -.13, corsa)) * lento;
      if (q.st === 'aria') { // gambe raccolte salendo, che cercano terra scendendo
        const a = this.testaS === q.s, k = sm(.3, 2.5, va), ta = this.volo, su = mix(a ? .30 : .12, a ? .09 : .04, cade) * sm(0, .22, ta), zt = a ? mix(.16 + .12 * k, .13 + .05 * k, cade) : mix(-.16 - .16 * k, -.09 - .06 * k, cade), pd = lungo * .11 * sin(ta * 7 + (a ? 0 : 2.4)), W = 13; molla(q.A[0], q.s * mix(.10, .13 + lungo * .05, cade), W, 1, dt); molla(q.A[1], su + abs(pd) * .6, W, 1, dt); molla(q.A[2], zt + pd, W, 1, dt); molla(q.A[3], q.s * .14, W, 1, dt);
        const b = q.A.map(m => m.x), y0 = suolo(b[0], b[2]); if (b[1] < y0 + .005) { b[1] = q.A[1].x = y0 + .005; q.A[1].v = max(0, q.A[1].v); } q.b = [b[0], b[1], b[2]]; q.ya = b[3]; q.g = [0, 0]; pT = a ? mix(.55, .12, cade) : mix(1.05, .42, cade); q.pi += lim(pT - q.pi, -9 * dt, 9 * dt); q.fp = fp; continue;
      }
      // ---- decide se staccarsi o appoggiarsi
      if (passi) { if (q.st === 'volo') { q.u += cad * dt / max(.12, 1 - q.lp); if (fp < q.fp || q.u >= 1) { this.posa(q); } } else if (fp >= D && fp >= q.fp && q.da > .05 || q.lungo) this.stacca(q, min(fp, .86)); }
      else if (q.st === 'volo') { const T = lim(.40 - abs(G) * .05, .22, .40); q.u += dt / T; if (q.u >= 1) this.posa(q); }
      else if (siede < .02 && !(this.attesa > 0)) { // fermo o che gira sul posto: un passettino quando il piede è rimasto troppo storto o lontano
        const c = this.casa(q, 0), da = abs(avv(c[2] - q.a)), dd = hypot(c[0] - q.x, c[1] - q.z), fretta = q.lungo || da > 1.25 || dd > .42, storto = da / .61 + dd / .17, sA = this.sistema ? .28 : 1; if (storto > sA && altro.st === 'terra' && (altro.da > .05 || fretta)) { const e = this.casa(altro, 0), sb = abs(avv(e[2] - altro.a)) / .61 + hypot(e[0] - altro.x, e[1] - altro.z) / .17; if (storto >= sb || this.sistema) { this.stacca(q, 0); this.sistema = true; } } else if (storto < .28 && altro.st === 'terra' && q.s < 0) { const e = this.casa(altro, 0); if (abs(avv(e[2] - altro.a)) / .61 + hypot(e[0] - altro.x, e[1] - altro.z) / .17 < .28) this.sistema = false; }
      }
      q.fp = fp; q.lungo = false; let y;
      if (q.st === 'terra') { // ---- piantato: fermo nel mondo; lo scarpone rulla dal tallone alla punta
        q.dy *= exp(-dt * 22); const l = this.dentro(q.x, q.z); y = suolo(l[0], l[1]) + q.dh + q.dy; q.b = [l[0], y, l[1]]; q.ya = avv(q.a - this.A); const c = cos(this.A), s = sin(this.A); q.g = [q.gx * c - q.gz * s, q.gx * s + q.gz * c];
        if (passi && fp < D) { const k = fp / D, st = mix(.56, .42, corsa) - lim(this.pend[0].x, 0, .6) * .35; if (!ind) pT = tallone * (1 - sm(0, mix(.17, .12, corsa), k)) + mix(.80, 1.10, corsa) * lento * Math.pow(max(0, (k - st) / (1 - st)), 1.55); else pT = tallone * (1 - sm(0, .35, k)) - .22 * lento * sm(.72, 1, k); } vel = 16;
      } else { // ---- in volo: dal punto lasciato al punto previsto, calcolato nel mondo
        const k = q.u; let X, Z, A; if (passi) { const tr = max(0, 1 - fp) / cad, tm = tr + D / cad / 2, vp = mix(v, V, .75), gp = mix(g, G, .6) * .9, th = this.A + gp * tm, lar = mix(.088, .055, corsa) * (ind ? 1.25 : 1) + (1 - lento) * .02, zc = (ind ? -.05 : tab(CEN, va)) - lim(this.pen.x, -7, 7) * .010 + this.pend[0].x * .26, m = this.A + gp * tm / 2; X = this.X + sin(m) * vp * tm + cos(th) * q.s * lar + sin(th) * zc; Z = this.Z + cos(m) * vp * tm - sin(th) * q.s * lar + cos(th) * zc; A = th + q.s * mix(.15, .05, corsa); }
        else { const T = .3, c = this.casa(q, lim(G * (T * (1 - k) + .16), -1.1, 1.1)); [X, Z, A] = c; }
        { const l = this.dentro(X, Z), a = A - this.A; if (this.poggia(l[0], l[1], a)[2] > .05) for (const d of [-.05, .05, -.10, .10, -.15, .15]) if (this.poggia(l[0] + sin(a) * d, l[1] + cos(a) * d, a)[2] < .03) { X += sin(A) * d; Z += cos(A) * d; break; } } // a cavallo di uno spigolo? un po' più indietro o più avanti, dove lo scarpone ci sta tutto
        if (q.nuova) { q.nuova = false; q.tx = X; q.tz = Z; q.ta = A; } else { const r = 1 - exp(-dt * mix(26, 9, sm(.5, 1, k))); q.tx += (X - q.tx) * r; q.tz += (Z - q.tz) * r; q.ta += (A - q.ta) * r; }
        const sale = q.sale || 0, h = sale > 0 ? Math.pow(k, 1 + sale) : k, m0 = passi ? mix(.55, 1.0, corsa) * lento : 0, m1 = passi ? .25 * corsa : 0, k2 = h * h, k3 = k2 * h, e = 3 * k2 - 2 * k3 + m0 * (k3 - 2 * k2 + h) + m1 * (k3 - k2); q.x = mix(q.lx, q.tx, e); q.z = mix(q.lz, q.tz, e); q.a = q.la + (q.ta - q.la) * sm(0, .95, k);
        const l = this.dentro(q.x, q.z), a = this.dentro(q.lx, q.lz), b = this.dentro(q.tx, q.tz), ga = this.poggia(b[0], b[1], q.ta - this.A), ya = suolo(a[0], a[1]) + q.ldh, yb = suolo(b[0], b[1]) + ga[2], alto = yb - ya, gra = lim((abs(alto - ga[0] * (b[0] - a[0]) - ga[1] * (b[1] - a[1])) - .06) * 9, 0, 1), sc = alto > 0 ? gra : 0, e2 = mix(e, alto > 0 ? sm(0, .34, k) : sm(.35, 1, k), gra), H = passi ? mix(mix(.060, .055, lento), mix(.095, .145, sm(3, 5.4, va)), corsa) : .065 + .03 * lim(abs(G) / 4, 0, 1);
        q.sale = mix(sale, sc * .75, k < .08 ? 1 : 1 - exp(-dt * 20)); const c = cos(this.A), s = sin(this.A), wg = [ga[0] * c + ga[1] * s, ga[1] * c - ga[0] * s], eg = sm(.3, .95, k); q.gx = mix(q.lg[0], wg[0], eg); q.gz = mix(q.lg[1], wg[1], eg); q.dh = ga[2]; q.g = [q.gx * c - q.gz * s, q.gx * s + q.gz * c]; q.ya = avv(q.a - this.A);
        if (passi) { if (ind) pT = mix(.1, tallone, sm(.5, .95, k)); else { const pic = mix(.92, mix(1.20, 1.45, sm(3, 5.2, va)), corsa) * lento; pT = k < .28 ? pic : mix(pic, tallone, sm(mix(.10, .22, corsa), mix(.78, .93, corsa), k)); } } else pT = .32 * sin(Math.PI * min(1, k * 1.15)) - .10 * sm(.6, .9, k); vel = 12; if (passi && sc) pT *= 1 - .55 * sc * sm(.05, .3, k);
        const punta = q.pi > 0 ? .085 * sin(q.pi) * sm(0, .3, k) * .8 : 0; y = mix(ya, yb, e2) + H * sin(Math.PI * k * (1 + mix(.22, .85, corsa) * (1 - k))) + punta * min(1, 2.2 * sin(Math.PI * k)); const luce = .045 * sin(Math.PI * k), dz = .24; y = max(y, suolo(l[0], l[1]) + luce, k < .85 ? suolo(l[0] + sin(q.ya) * dz * dir, l[1] + cos(q.ya) * dz * dir) - (q.g[0] * sin(q.ya) + q.g[1] * cos(q.ya)) * dz * dir - .02 : -9); q.b = [l[0], y, l[1]];
      }
      q.pi += lim(pT - q.pi, -vel * dt, vel * dt);
      if (q.st === 'volo') { // punta, pianta e tacco non strisciano mai: se il suolo sale, il piede si alza
        const k = q.u, luce = .014 * min(1, k * 9, (1 - k) * 14), c = cos(q.pi), s = sin(q.pi), a = sin(q.ya), b = cos(q.ya), tp = this.dita(q); let su = 0; const P = q.pi > 0 ? PALLA : TACCO; for (const [y0, z0, dita] of [[0, -.095, 0], [0, PALLA[2], 0], [0, PALLA[2] + .085, 1]]) { let y = y0, z = z0; const g = (y0 - P[1]) * c - (z0 - P[2]) * s + P[1], h = (z0 - P[2]) * c + (y0 - P[1]) * s + P[2]; y = g; z = h; if (dita) { const r = q.pi - max(0, q.pi) * tp; const by = -PALLA[1] * cos(r) - .085 * sin(r), bz = .085 * cos(r) - PALLA[1] * sin(r), qy = (PALLA[1] - P[1]) * c - (PALLA[2] - P[2]) * s + P[1], qz = (PALLA[2] - P[2]) * c + (PALLA[1] - P[1]) * s + P[2]; y = qy + by; z = qz + bz; }
          const x1 = q.b[0] + z * a, z1 = q.b[2] + z * b; su = max(su, suolo(x1, z1) + luce - (q.b[1] + y + (q.g[0] * a + q.g[1] * b) * z)); } q.b[1] += min(su, .5);
      }
    }
  }
  /** Quanto le dita restano piatte quando il tallone si alza: del tutto a terra, poco in volo */
  dita(p) { return p.st === 'terra' ? 1 : p.st === 'volo' ? 1 - .7 * sm(0, .3, p.u) * (1 - sm(.62, .92, p.u)) : .4; }
  posa(q) { if (hypot(q.tx - q.x, q.tz - q.z) > .035) { q.x = q.tx; q.z = q.tz; q.a = q.ta; } const l = this.dentro(q.x, q.z), g = this.poggia(l[0], l[1], q.a - this.A), c = cos(this.A), s = sin(this.A); q.gx = g[0] * c + g[1] * s; q.gz = g[1] * c - g[0] * s; const y0 = this.suolo(l[0], l[1]) + g[2]; q.dh = g[2]; q.dy = lim(q.b[1] - y0, 0, .3); this.tocca(q); }
  /** Caviglia (coordinate del pilota) quando lo scarpone è inclinato di pi: gira sulla punta se il tallone è alzato, sul tallone se è alzata la punta */
  caviglia(q, pi) { const Q = this.piano(q), P = pi > 0 ? PALLA : TACCO, r = add(P, qV(qAsse([1, 0, 0], pi), sub(C0, P))); r[0] = 0; return add(q.b, qV(Q, r)); }
  piano(q) { const m = hypot(q.g[0], q.g[1]), k = m > .85 ? .85 / m : 1, n = nor([-q.g[0] * k, 1, -q.g[1] * k]), a = [n[2], 0, -n[0], 1 + n[1]], l = hypot(a[0], a[2], a[3]); return qPer([a[0] / l, 0, a[2] / l, a[3] / l], qE(0, q.ya, 0)); }
  gamba(p, q, Qb, h, siede, ped, dt) {
    const l = p.l, s = p.s; let c = this.caviglia(p, p.pi); const M = GAMBA * .9985;
    if ((p.st === 'terra' || p.st === 'volo' && p.u < .02 && abs(this.mv.x) < 2.4) && siede < .5) { let k = 0; if (this.va && p.st === 'terra' && p.da > .12 && len(sub(c, h)) > GAMBA * (this.mv.x < 0 ? .99 : .975 - .03 * max(0, this.pend[0].x)) - abs(this.mv.x) * dt * .45 && (c[2] - h[2]) * this.mv.x < 0 && (p.pi > .6 || this.mv.x < 0)) p.lungo = true; /* la gamba sta per tendersi del tutto: il piede si stacca un attimo prima, così il ginocchio non scatta */ while (!(this.va && this.mv.x < -.2) && len(sub(c, h)) > M && k++ < 22 && p.pi < 1.32 && (p.pi > .001 || c[2] < h[2] || k < 5)) { p.pi = max(p.pi, 0) + .05; c = this.caviglia(p, p.pi); } if (len(sub(c, h)) > GAMBA) p.lungo = true; }
    else if (siede < .5) { const d = sub(c, h), L = len(d), co = p.st === 'aria' ? 0 : sm(2.1, 3.3, abs(this.mv.x)), a = GAMBA * mix(.955, .90, co), b = GAMBA * mix(.042, .072, co); if (L > a) { const w = p.st === 'aria' ? 1 : max(min(1, 6 * p.u * (1 - p.u)), p.u < .5 ? co : 0), n = mix(L, a + b * (1 - exp(-(L - a) / b)), w); c = add(h, d, n / L); } }
    let Qp = qPer(this.piano(p), qAsse([1, 0, 0], p.pi)); const toe = this.dita(p); let pt = -max(0, p.pi) * toe;
    const ap = lim(p.ya * .55, -.7, .7) + s * .07 + s * (this.colpo.x < 0 ? -this.colpo.x * 1.1 : 0); let polo = nor([sin(ap), .06, cos(ap)]);
    if (siede > 0) { const inc = -.62 + (s < 0 ? .10 : 0), Qs = qE(inc, s * .16, 0), pal = [s * (s < 0 ? .125 : .15), ped[0], ped[1]], cs = add(pal, qV(Qs, sub(C0, [0, 0, PALLA[2]]))); cs[1] += .01; c = vm(c, cs, siede); c[1] += sin(siede * Math.PI) * .10; Qp = qM(Qp, Qs, siede); pt *= 1 - siede; polo = nor(vm(polo, [s * .16, .75, .6], siede)); }
    const [q1, q2, gi] = arto(O('coscia' + l), O('ginocchio' + l), O('caviglia' + l), [0, 0, 1], h, c, polo); q['coscia' + l] = qPer(qInv(Qb), q1); q['ginocchio' + l] = qPer(qInv(q1), q2); q['caviglia' + l] = qPer(qInv(q2), Qp); q['punta' + l] = qE(pt, 0, 0); p.h = h; p.gi = gi; p.c = c;
  }
  /** Mette in fila bacino, vita, petto, collo e testa a partire dalle loro rotazioni nel mondo */
  tronco(Qb, Qc, Qt, r) {
    const w = this.mondo, m = (n, padre, q) => { const a = w[OSSO[n]]; a.q = q; a.p = padre ? add(w[OSSO[padre]].p, qV(w[OSSO[padre]].q, sub(O(n), O(padre)))) : add(O(n), r); }; m('bacino', null, Qb); m('vita', 'bacino', qM(Qb, Qc, .5)); m('petto', 'vita', Qc); m('collo', 'petto', this.nuca > .001 ? qPer(qM(Qc, Qt, .42), qE(-.42 * this.nuca, 0, 0)) : qM(Qc, Qt, .42)); m('testa', 'collo', Qt); return w;
  }
  volante(V, siede) { // quanto è girato il volante, seguito con dolcezza
    if (!V || !Array.isArray(V.c) || siede <= 0) return null; const g = molla(this.gv, lim(num(V.giro), -9, 9), 30, 1, this.dt), i = num(V.inc, .42), r = lim(num(V.r, .172), .08, .4); return { c: V.c.map(x => num(x)), g, r, U: [0, cos(i), sin(i)], n: [0, sin(i), -cos(i)] };
  }

  braccia(q, e) {
    const { mu, corsa, o1, aria, cade, lungo, schiac, siede, W, calmo, peso, riparo, fiato, Qc, dir, dt } = e, w = this.mondo[OSSO.petto], va = abs(this.mv.x), t = this.t, fw = qV(Qc, [0, 0, 1]), rot = Math.atan2(fw[0], fw[2]), rl = -Math.asin(lim(qV(Qc, [1, 0, 0])[1], -1, 1)) * -.4, amp = mix(mix(.16, .40, sm(.4, 1.8, va)), mix(.50, .74, sm(3, 5.4, va)), corsa), iner = molla(this.pend[1], lim(-e.acc * .035, -.35, .35), 8, .45, dt);
    for (const [l, s] of LATI) {
      const o = -s * dir * o1(.03), av = max(0, o), die = max(0, -o), mul = lungo * sin(t * 8.5 + s * 1.3); // o: +1 braccio tutto avanti
      let sw = amp * o * (o > 0 ? .92 : 1) - .16 * corsa * mu + iner * .8 + calmo * (s > 0 ? .02 + peso * .05 : -.03 + peso * .05), fl = mix(.20 + .22 * av, 1.42 + .10 * av - .35 * die, corsa) * mu + calmo * (s > 0 ? .20 : .34) + schiac * .55 - e.scossa * 3, ab = mix(.15, .22, corsa) * mu + calmo * (s > 0 ? .13 : .19) + schiac * .22 + fiato * .006, inw = mix(.16, .20 + .16 * av, corsa) * mu + calmo * (s > 0 ? .30 : .42);
      sw = mix(sw, mix(.35 - s * .25, -.05 + mul * .35, cade), aria); fl = mix(fl, mix(1.0, .62 - lungo * .1 + mul * .25, cade), aria); ab = mix(ab, mix(.50, .92 + lungo * .42 + cos(t * 8.5 + s * 1.3) * lungo * .2, cade), aria); inw = mix(inw, .15 - lungo * .2, aria); fl = max(.08, fl);
      const avS = .13 * o * mix(1, 1.3, corsa) + mul * .1, suS = .03 * corsa * mu + fiato * .018 - schiac * .10 + aria * .12 - calmo * .03 + (s * peso) * -.02, clav = qPer(qE(0, -s * avS, 0), qE(0, 0, s * suS)), Qs = qPer(Qc, clav), Qa = qPer(qPer(qE(0, rot, rl), qE(-sw, -s * inw, 0)), qE(0, 0, -s * (Math.PI / 4 - ab)));
      let a = [clav, qPer(qInv(Qs), Qa), qAsse(GOM(s), fl), qPer(qAsse(GOM(s), -.16 + .10 * die * mu - .08 * av * mu * (1 - corsa) + .14 * corsa * mu), qE(0, -s * .10, -s * (.20 + .08 * die * mu)))];
      if (siede > 0) { // mani sul volante, o sulle cosce se il volante non c'è
        let R; if (W) {
          const sp = add(w.p, qV(Qc, sub(O('braccio' + l), O('petto')))), lon = sm(.50, .70, len(sub(add(W.c, [s * W.r, 0, 0]), sp))), gg = W.g * s, gi = 1.05 * Math.tanh(gg / 1.05), th = mix(.30, -.50, lon) - gi, rad = add([s * cos(th), 0, 0], W.U, sin(th)), tan = add([-s * sin(th), 0, 0], W.U, cos(th)), P = add(W.c, rad, W.r), P0 = add(P, rad, .020), prova = F => this.mano(l, s, Qc, add(P0, F, -PRESA), F, nor(add(tan, F, -pr(tan, F))), [s * .62, -.85, -.10]); let F = nor(add([0, -.93 * W.n[1], -.93 * W.n[2]], rad, -.30)); R = prova(F);
          for (let k = 0; k < 2; k++) { const av = nor(qV(qPer(qPer(qPer(Qc, R[0]), R[1]), R[2]), sub(O('mano' + l), O('gomito' + l)))), a = Math.acos(lim(pr(F, av), -1, 1)); if (a < .82) break; F = nor(add(F.map(x => x * sin(.80)), av, sin(a - .80))); R = prova(F); } // il polso non si piega più di 45 gradi: gira la mano, la presa resta sul volante
        } else { const p = this.p[s > 0 ? 0 : 1], F = nor([-s * .30, -.12, 1]), T = nor(add([-s, 0, 0], F, -pr([-s, 0, 0], F))), P = add(vm(p.h, p.gi, .70), [s * -.005, .095, 0]); R = this.mano(l, s, Qc, add(P, F, -PRESA), F, T, [s * .8, -.45, -.5]); }
        a = a.map((x, i) => qM(x, R[i], siede));
      }
      if (s < 0 && riparo > .002) { // la mano destra ripara gli occhi dal sole
        const H = this.mondo[OSSO.testa], P = add(H.p, qV(H.q, [-.015, .185, .165])), F = nor(qV(H.q, [.93, .22, .22])), n = qV(H.q, [0, 1, -.35]), T = nor(vx(n, F)), R = this.mano(l, s, Qc, add(P, F, -PRESA), F, T, [-1, -.35, .35]); a = a.map((x, i) => qM(x, R[i], riparo * riparo * (3 - 2 * riparo) * (1 - siede)));
      }
      q['spalla' + l] = a[0]; q['braccio' + l] = a[1]; q['gomito' + l] = a[2]; q['mano' + l] = a[3];
    }
  }
  /** Braccio che porta il polso in P con la mano lungo F e il pollice verso T; se è lontano, la spalla si allunga in avanti */
  mano(l, s, Qc, P, F, T, polo) {
    const w = this.mondo[OSSO.petto], sp = add(w.p, qV(Qc, sub(O('spalla' + l), O('petto')))), br = sub(O('braccio' + l), O('spalla' + l)), D = len(sub(P, add(sp, qV(Qc, br)))), all = sm(.44, .60, D), clav = qPer(qE(0, -s * all * .78, 0), qE(0, 0, -s * .05 * all)), Qs = qPer(Qc, clav), h = add(sp, qV(Qs, br)), [a, b] = arto(O('braccio' + l), O('gomito' + l), O('mano' + l), [0, 0, -1], h, P, nor(polo)), Qm = qPer(base(F, T), qInv(base([s * Math.SQRT1_2, -Math.SQRT1_2, 0], [0, 0, 1]))); return [clav, qPer(qInv(Qs), a), qPer(qInv(a), b), qPer(qInv(b), Qm)];
  }

  /** Stoffa: ogni falda è fatta di due pendoli appesi uno all'altro. Pesano, prendono il vento della corsa, restano indietro quando il corpo scatta e le gambe li spingono */
  stoffa(q, e) {
    const { v, vy, g, siede, Qb, Qc } = e, B = this.mondo[OSSO.bacino], n = max(1, Math.ceil(e.dt / .009)), h = e.dt / n, t = this.t, va = abs(v), k0 = 1 - exp(-e.dt * 22); // accelerazione del bacino, per l'inerzia
    if (this.pb) { for (let i = 0; i < 3; i++) { const u = (B.p[i] - this.pb[i]) / e.dt, a = lim((u - this.vb[i]) / e.dt, -60, 60); this.vb[i] = u; this.ab[i] += (a - this.ab[i]) * k0; } } this.pb = B.p; const aY = lim(this.ab[1] * .7 + (vy ? -7 : 0), -6.5, 18), aZ = lim(this.ab[2] + this.acc, -16, 16), aX = lim(v * g + this.ab[0], -14, 14), fwd = qV(Qb, [0, 0, 1]), yaw = Math.atan2(fwd[0], fwd[2]), pit = Math.asin(lim(-fwd[1], -1, 1)), raf = .5 + .5 * sin(t * 1.3) * sin(t * .53 + 1), brezza = .75 + .75 * raf;
    const ango = (H, p, L) => { const y = H[1] - p[1], z = H[2] - p[2], d = hypot(y, z); if (y < .05) { if (d > L || y < -.12) return null; return [Math.atan2(z, .05 + max(0, .05 - y) * .5), 1 - sm(L * .7, L, d)]; } const w = 1 - sm(L * .98, L * 1.3, d); return w <= 0 ? null : [Math.atan2(z, y), w]; }; // angolo (verso dietro) a cui si trova la superficie della gamba vista dal perno della falda
    for (const [l, s] of LATI) {
      const p = this.p[s > 0 ? 0 : 1], G = [vm(p.h, p.gi, .35), vm(p.h, p.gi, .65), p.gi, vm(p.gi, p.c, .35), vm(p.gi, p.c, .7), p.c];
      for (const [nome, dietro, L1, L2, tw] of [['falda', 1, .26, .26, 0], ['lembo', -1, .26, .26, 1.7]]) {
        const o = this.st[nome + l], H = add(B.p, qV(Qb, sub(O(nome + l), O('bacino')))), rip = pit * .5; let a = o.a, b = o.b;
        const SP = dietro > 0 ? [.095, .085, .070, .065, .055, .05] : [.075, .07, .062, .05, .045, .04];
        const no = (u, v) => { const a = v[1] - u[1], b = v[2] - u[2], l = hypot(a, b) || 1; return [0, -b / l, a / l]; }, nt = no(p.h, p.gi), ns = no(p.gi, p.c); // versore che esce dal retro della coscia e dello stinco
        // spinta delle gambe: angolo minimo (dietro) o massimo (davanti)
        const vin = (Q, L, da) => { let m = -9; for (let i = da; i < 6; i++) { const r = ango(Q, add(G[i], i < 3 ? nt : ns, dietro * SP[i]), L); if (r) m = max(m, mix(-1.2, dietro * r[0], r[1])); } return m; };
        let sed = null; if (siede > .35) { // da seduto: le falde stese sul sedile sotto le cosce, i lembi appoggiati sopra le cosce e giù dal ginocchio
          const an = (Q, P) => -Math.atan2(P[2] - Q[2], Q[1] - P[1]), P = dietro > 0 ? add(vm(p.h, p.gi, .55), nt, .098) : add(vm(p.h, p.gi, .72), nt, -.098), x = an(H, P), H2 = add(H, [0, -L1 * cos(x), -L1 * sin(x)]); sed = [x, dietro > 0 ? an(H2, add(p.gi, nt, .085)) : an(H2, add(p.gi, [0, -.06, .105]))]; }
        const m1 = vin(H, L1, 1); for (let k = 0; k < n; k++) {
          const forza = (o, L, x0, freno, rig) => { const S = sin(o.x), C = cos(o.x), wz = -v + sin(t * 1.7 + tw + s) * .25 * brezza, wy = -vy - o.v * L * .5 * S, wt = (-(wz) + o.v * L * -.5) * C + wy * S, fl = sin(t * mix(5, 21, sm(1, 6, va)) + tw + s * .8 + (L === 1 ? 0 : 1.4)) * va * va * .10; return -(9.81 + aY) / .30 * S + aZ * C / .36 + (.30 * wt * abs(wt) + fl) / .30 - freno * o.v + rig * (x0 - o.x); };
          if (sed) { molla(a, sed[0], 10, 1, h); molla(b, sed[1], 10, 1, h); continue; } const f1 = forza(a, .26, rip * (1 - siede), 5.5, 9), f2 = forza(b, .52, a.x, 5, 16); a.v += f1 * h; b.v += (f2 - .45 * f1 * cos(a.x - b.x)) * h; a.v = lim(a.v, -14, 14); b.v = lim(b.v, -18, 18); a.x += a.v * h; b.x += b.v * h;
          const [lo, hi] = dietro > 0 ? [max(-.05, m1), 1.45] : [-1.5, min(.06, -m1)]; { if (a.x < lo) { a.x = min(lo, a.x + 14 * h); a.v = max(a.v, 0); } if (a.x > hi) { a.x = max(hi, a.x - 14 * h); a.v = min(a.v, 0); } const H2 = add(H, [0, -L1 * cos(a.x), -L1 * sin(a.x)]), m2 = vin(H2, L2, 2), l2 = dietro > 0 ? max(a.x - .75, m2) : a.x - .85, h2 = dietro > 0 ? a.x + .85 : min(a.x + .75, -m2); if (b.x < l2) { b.x = min(l2, b.x + 18 * h); b.v = max(b.v, 0); } if (b.x > h2) { b.x = max(h2, b.x - 18 * h); b.v = min(b.v, 0); } }
        }
        const lat = s * .045 + va * .006 * s + (vy < 0 ? -vy * .02 * s : 0); molla(o.r, lim(lat + aX * -.030, -.30, .30) * (1 - siede), 7, .42, e.dt); const rr = s > 0 ? max(-.02, o.r.x) : min(.02, o.r.x), Q1 = qE(a.x, yaw, rr), Q2 = qE(b.x, yaw, rr * 1.3); q[nome + l] = qPer(qInv(Qb), Q1); q[nome + '2' + l] = qPer(qInv(Q1), Q2);
      }
    }
    { // sciarpa: leggera, il vento la prende per prima; non entra mai nella schiena
      const o = this.st.sciarpa, a = o.a, b = o.b, fc = qV(Qc, [0, 1, 0]), sc = Math.atan2(fc[2], fc[1]), yc = qV(Qc, [0, 0, 1]), yy = Math.atan2(yc[0], yc[2]); for (let k = 0; k < n; k++) { const forza = (o, x0, fr, rig, w) => { const S = sin(o.x), C = cos(o.x), vv = va * .8 + brezza * .5, wt = vv * C - vy * S - o.v * .12, fl = sin(t * mix(4.3, 23, sm(1, 6, va)) + w) * (.25 + va * va * .16); return -(9.81 + aY) / .22 * S + aZ * C / .3 + (.42 * wt * abs(wt) + fl) / .22 - fr * o.v + rig * (x0 - o.x); }; const f1 = forza(a, -sc, 6, 10, 0), f2 = forza(b, a.x, 4.5, 12, -1.5); a.v = lim(a.v + f1 * h, -16, 16); b.v = lim(b.v + (f2 - .4 * f1) * h, -20, 20); a.x += a.v * h; b.x += b.v * h; const lo = -sc + .02; if (siede > .35) { molla(a, lo - .10, 10, 1, h); molla(b, lo - .16, 10, 1, h); continue; } if (a.x < lo) { a.x = min(lo, a.x + 12 * h); a.v = max(0, a.v); } if (a.x > 1.6) { a.x = 1.6; a.v = min(0, a.v); } const l2 = lo - .08; if (b.x < l2) { b.x = min(l2, b.x + 14 * h); b.v = max(0, b.v); } if (b.x > a.x + .8) { b.x = max(a.x + .8, b.x - 14 * h); b.v = min(b.v, 0); } }
      molla(o.r, lim(aX * -.045 + sin(t * 3.1) * .05 * min(1, va), -.5, .5), 8, .35, e.dt); const Q1 = qE(a.x, yy, o.r.x), Q2 = qE(b.x, yy, o.r.x * 1.5 + sin(t * 7 + 1) * .06 * min(1, va * .4)); q.sciarpa = qPer(qInv(Qc), Q1); q.sciarpa2 = qPer(qInv(Q1), Q2);
    }
  }
}
