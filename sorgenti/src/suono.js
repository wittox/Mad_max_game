// Tutti i suoni sono calcolati qui, da zero. Il motore usa 12 campioni (6 regimi x gas/rilascio) sfumati fra loro.
import { caso } from './rumore.js';
const FS = 32000, lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const REGIMI = [780, 1300, 2050, 3000, 4100, 5300];
const regolari = n => Array.from({ length: n }, (_, i) => [720 / n * i, i % 2]), CROCE = [0, 1, 1, 0, 1, 0, 0, 1].map((b, i) => [i * 90, b]);
/** Una voce per mezzo. scoppi: [angolo su due giri, bancata]; tubi: metri di scarico; cupo: risonanza della cassa; coda: durata dello scoppio; taglio: filtro sotto gas e in rilascio; batte: ticchettio da diesel.
 *  CROCE è il V8 all'americana: scoppi irregolari su ciascuna bancata, da lì viene il borbottio. */
export const VOCI = {
  ruggine: {},
  toro: { scoppi: regolari(12), regimi: [520, 850, 1300, 1900, 2700, 3500], tubi: [3.5, 4.3], cupo: 60, coda: 1.7, taglio: [950, .55, 430, .20], aria: 1.2, batte: .25, forte: 1.1, fischio: { tipo: 'compressore', da: 180, a: 1650, v: .040 } },
  stambecco: { scoppi: regolari(8), regimi: [760, 1300, 2100, 3100, 4300, 5500], tubi: [1.25, 1.5], cupo: 150, coda: .95, taglio: [2500, .60, 1000, .25], aria: 1.5 },
  mammut: { scoppi: regolari(16), regimi: [480, 700, 980, 1320, 1680, 2050], tubi: [5.4, 6.3], cupo: 41, coda: 2.3, taglio: [800, .55, 380, .20], aria: 1.3, batte: .6, forte: 1.25, fischio: { tipo: 'turbo', da: 700, a: 3300, v: .034 } },
  scorpione: { scoppi: [[0, 0], [90, 1], [240, 0], [330, 1], [480, 0], [570, 1]], regimi: [950, 1700, 2800, 4200, 5600, 6900], tubi: [1.05, 1.2], cupo: 185, coda: .8, taglio: [3000, .50, 1200, .30], aria: 1.1 },
  cerasta: { regimi: [820, 1400, 2200, 3300, 4600, 6000], tubi: [1.9, 2.25], cupo: 118, taglio: [1900, .55, 800, .22], fischio: { tipo: 'turbina', da: 900, a: 3900, v: .045 }, getto: 1 },
  // due cilindri grossi sullo stesso perno: tum-tum... pausa. Al minimo zoppica, in alto diventa un raglio secco
  moto: { scoppi: [[0, 0], [315, 1]], regimi: [900, 1500, 2450, 3700, 5200, 6900], tubi: [.95, 1.18], cupo: 92, coda: 1.45, taglio: [2300, .62, 1050, .30], aria: 1.45, batte: .16, forte: 1.12 },
  ariete: { regimi: [620, 1000, 1600, 2400, 3400, 4800], tubi: [2.9, 3.6], cupo: 76, coda: 1.35, taglio: [1300, .52, 580, .20], aria: 1.1, forte: 1.08, fischio: { tipo: 'compressore', da: 220, a: 2100, v: .026 } },
};
export function campioneMotore(giri, carico, seme, voce = {}) {
  const V = { scoppi: CROCE, tubi: [2.35, 2.75], cupo: 105, coda: 1, taglio: [1500, .55, 700, .22], aria: 1, batte: 0, ...voce }, NC = V.scoppi.length, forza = Math.sqrt(8 / NC);
  const r = caso(seme), ciclo = 120 / giri, nc = Math.max(4, Math.round(1.15 / ciclo)), n = Math.round(ciclo * nc * FS), out = new Float32Array(n), acc = V.scoppi.map(q => q[0]), banca = V.scoppi.map(q => q[1]);
  const E = [new Float32Array(n), new Float32Array(n)], N = new Float32Array(n), cil = acc.map(() => (1 + (r() - .5) * .22) * forza);
  for (let c = 0; c < nc; c++) for (let k = 0; k < NC; k++) {
    const t0 = ((c + acc[k] / 720) * ciclo + (r() - .5) * .00035) * FS, a = cil[k] * (1 + (r() - .5) * (carico ? .16 : .55)) * (carico ? 1 : .42), at = (carico ? .0011 : .0020) * FS, de = (.0052 + .004 * Math.min(1.6, 780 / giri)) * V.coda * FS, L = Math.min(n, de * 7) | 0;
    for (let i = 0; i < L; i++) { const j = (Math.floor(t0) + i + n) % n, x = i / de, y = (1 - Math.exp(-i / at)) * Math.exp(-x) * (1 - x * .55); E[banca[k]][j] += y * a; N[j] += Math.exp(-i / (de * .8)) * a; }
    if (V.batte) { const f = 6.28 * (1500 + r() * 900) / FS, d = .0016 * FS, A = V.batte * a * .5 * (.6 + r() * .8); for (let i = 0; i < d * 6; i++) E[banca[k]][(Math.floor(t0) + i + n) % n] += A * Math.sin(i * f) * Math.exp(-i / d); }
  }
  // due tubi di scarico di lunghezza diversa (eco negativa), filtro marmitta, saturazione
  const D = V.tubi.map(l => Math.round(FS * 2 * l / 480)), B = D.map(d => new Float32Array(d)), P = [0, 0], lpF = 1 - Math.exp(-6.28 * (carico ? V.taglio[0] + giri * V.taglio[1] : V.taglio[2] + giri * V.taglio[3]) / FS); let l1 = 0, l2 = 0, hp = 0, pr = 0, nb = 0, nl = 0, b1 = 0, b2 = 0;
  const W = new Float32Array(n); for (let i = 0; i < n; i++) W[i] = r() * 2 - 1; // stesso rumore a ogni passata: cosi' il campione si richiude senza schiocco
  const fb = 6.28 * (V.cupo + giri * .012) / FS, q = .985;
  for (let g = 0; g < 3; g++) for (let i = 0; i < n; i++) {
    let s = 0; for (let b = 0; b < 2; b++) { const o = B[b][P[b]], x = E[b][i] - o * .56; B[b][P[b]] = x * .7 + (B[b][(P[b] + 1) % D[b]]) * .3; P[b] = (P[b] + 1) % D[b]; s += x; }
    const w = W[i]; nb += (w - nb) * .42; nl += (nb - nl) * .05; s += ((nb - nl) * N[i] * (carico ? .55 + giri / 9000 : .18) + (nb - nl) * (carico ? .06 : .035)) * V.aria;
    b1 += fb * b2; b2 += fb * (s * .22 - b1 - b2 * (1 - q) * 14); s += b1 * .9;                // risonanza della cassa
    l1 += lpF * (s - l1); l2 += lpF * (l1 - l2); let y = l2 * .72 + l1 * .28; hp += .0045 * (y - hp); y -= hp; y = Math.tanh(y * (carico ? 1.5 : 1.0)); pr = y; if (g === 2) out[i] = y;
  }
  return norma(out, carico ? .85 : .62);
}
function norma(a, v) { let s = 0, p = 0; for (const x of a) { s += x * x; p = Math.max(p, Math.abs(x)); } const k = Math.min(v * .30 / Math.sqrt(s / a.length), .98 / p); for (let i = 0; i < a.length; i++) a[i] *= k; return a; }
function ciclico(a, m) { const n = a.length - m, o = a.slice(0, n); for (let i = 0; i < m; i++) { const t = i / m; o[i] = a[i] * Math.sqrt(t) + a[n + i] * Math.sqrt(1 - t); } return o; }
function filtra(a, tipo, f, q = .7) { const w = 6.28318 * f / FS, c = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2; if (tipo === 'b') { b0 = al; b1 = 0; b2 = -al; } else if (tipo === 'l') { b1 = 1 - c; b0 = b2 = b1 / 2; } else { b1 = -(1 + c); b0 = b2 = -b1 / 2; } const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al, o = new Float32Array(a.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < a.length; i++) { const x = a[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o; }
const bianco = (s, seme) => { const r = caso(seme), o = new Float32Array(s * FS | 0); for (let i = 0; i < o.length; i++) o[i] = r() * 2 - 1; return o; };
const somma = (...L) => { const o = new Float32Array(L[0][0].length); for (const [a, k] of L) for (let i = 0; i < o.length; i++) o[i] += a[i] * k; return o; };
function sassetti(s, quanti, fa, fb, seme) { const r = caso(seme), o = new Float32Array(s * FS | 0); for (let k = 0; k < quanti; k++) { const p = (r() * o.length) | 0, f = 6.28 * (fa + (fb - fa) * r()) / FS, d = (.0012 + r() * .005) * FS, a = Math.pow(r(), 2.5); for (let i = 0; i < d * 6; i++) o[(p + i) % o.length] += a * Math.sin(i * f) * Math.exp(-i / d); } return o; }
function modi(s, L, seme, rum) { const r = caso(seme), o = new Float32Array(s * FS | 0); for (const [f, a, d] of L) { const w = 6.28318 * f / FS, ph = r() * 6; for (let i = 0; i < o.length; i++) o[i] += a * Math.sin(i * w + ph) * Math.exp(-i / (d * FS)); } if (rum) { let l = 0; for (let i = 0; i < o.length; i++) { l += (r() * 2 - 1 - l) * rum[1]; o[i] += l * rum[0] * Math.exp(-i / (rum[2] * FS)); } } for (let i = 0; i < 40; i++) o[i] *= i / 40; return norma(o, 1.1); }

/** Un passo di stivale: tallone, poi punta. tipo: 0 duro, 1 terra, 2 sabbia, 3 lamiera */
function passoSu(tipo, seme) {
  const r = caso(seme), n = .30 * FS | 0, o = new Float32Array(n), un = (da, forte) => { const i0 = da * FS | 0, d = [.010, .034, .055, .012][tipo] * (.8 + r() * .5) * FS, t = (.016 + r() * .006) * FS, f0 = 6.283 * ([96, 78, 58, 120][tipo] * (.9 + r() * .25)) / FS; let l = 0, h = 0; const lp = [.55, .34, .24, .5][tipo];
    for (let i = 0; i0 + i < n; i++) { const w = r() * 2 - 1; l += (w - l) * lp; h += (l - h) * .06; const e = (1 - Math.exp(-i / ([14, 60, 150, 14][tipo]))) * Math.exp(-i / d); o[i0 + i] += forte * ((l - h) * e * [1.1, 1.25, 1.35, .7][tipo] + Math.sin(i * f0) * Math.exp(-i / t) * [.75, .85, .50, .5][tipo]); }
    const gr = [7, 26, 10, 3][tipo]; for (let k = 0; k < gr; k++) { const q = i0 + (r() * [.03, .10, .13, .03][tipo] * FS | 0), f = 6.283 * ([900, 700, 1400, 1200][tipo] + r() * [2600, 2900, 2600, 2000][tipo]) / FS, dd = (.0008 + r() * .0026) * FS, a = forte * [.30, .42, .13, .25][tipo] * r() * r(); for (let i = 0; i < dd * 6 && q + i < n; i++) o[q + i] += a * Math.sin(i * f) * Math.exp(-i / dd); }
    if (tipo === 3) for (const [f, a, dd] of [[172, .5, .10], [406, .42, .13], [688, .30, .10], [1240, .16, .07], [2110, .08, .04]]) { const q = 6.283 * f * (.96 + r() * .08) / FS; for (let i = 0; i0 + i < n; i++) o[i0 + i] += forte * a * Math.sin(i * q) * Math.exp(-i / (dd * FS)); } };
  un(0, 1); un(.062 + r() * .022, .55); for (let i = 0; i < 400; i++) o[n - 1 - i] *= i / 400; return norma(o, 1.0);
}
/** I 12 campioni del motore di un mezzo. */
export function voceDi(id) { const S = {}, V = VOCI[id] || {}; (V.regimi || REGIMI).forEach((g, i) => { S['gas' + i] = campioneMotore(g, 1, 10 + i, V); S['ril' + i] = campioneMotore(g, 0, 40 + i, V); }); return S; }
export function tuttiISuoni() { // nome -> Float32Array a 32 kHz
  const S = {};
  const m = 6400; const w = bianco(2.6, 1), w2 = bianco(2.6, 2);
  S.asfalto = norma(ciclico(somma([filtra(w, 'b', 190, .6), 1], [filtra(w2, 'b', 720, .7), .38], [filtra(w, 'b', 1500, .8), .10]), m), .8);
  S.terra = norma(ciclico(somma([filtra(w, 'b', 260, .5), .7], [filtra(w2, 'b', 1500, .5), .30], [filtra(sassetti(2.6, 900, 700, 3600, 5), 'l', 5200), .75]), m), .8);
  S.sabbia = norma(ciclico(somma([filtra(w, 'b', 420, .4), .55], [filtra(w2, 'b', 2600, .5), .45], [filtra(w, 'l', 130), .9]), m), .75);
  S.roccia = norma(ciclico(somma([filtra(w, 'b', 150, .7), 1], [filtra(sassetti(2.6, 420, 180, 1300, 6), 'l', 3000), .9], [filtra(w2, 'b', 900, .7), .25]), m), .8);
  { const n = 2.6 * FS | 0, o = new Float32Array(n), r = caso(8), F = [742, 871, 1130, 1486, 2240], ph = F.map(() => 0); let j = 0, j2 = 0; for (let i = 0; i < n; i++) { j += (r() * 2 - 1 - j) * .004; j2 += (r() * 2 - 1 - j2) * .0006; F.forEach((f, k) => { ph[k] += 6.28318 * f * (1 + j * .55 + j2 * 1.4) / FS; o[i] += Math.sin(ph[k] + .6 * Math.sin(ph[k] * .5)) * [1, .8, .5, .3, .12][k] * (1 + j2 * 6); }); } S.stridio = norma(ciclico(somma([o, .55], [filtra(w, 'b', 1300, .9), .8]), m), .7); }
  S.scivola = norma(ciclico(somma([filtra(w, 'b', 900, .4), .8], [filtra(w2, 'l', 300), .8], [filtra(sassetti(2.6, 1800, 900, 5200, 9), 'l', 7000), .55]), m), .8);
  S.vento = norma(ciclico(somma([filtra(w, 'b', 330, .5), 1], [filtra(w2, 'b', 980, 1.1), .35]), m), .7);
  S.brezza = norma(ciclico(filtra(filtra(w2, 'b', 420, .8), 'l', 900), m), .6);
  S.striscia = norma(ciclico(somma([filtra(w, 'b', 2100, 1.4), .8], [filtra(w2, 'b', 3700, 3), .5], [filtra(w, 'b', 640, 2), .8]), m), .8);
  S.ammo = modi(.35, [[62, 1, .055], [94, .6, .045], [148, .25, .03]], 3, [.9, .08, .03]); S.cigolio = modi(.22, [[512, .5, .05], [777, .4, .04], [1190, .2, .03]], 4, [.5, .3, .02]);
  S.botto0 = modi(.9, [[88, 1, .09], [163, .8, .10], [311, .55, .16], [487, .45, .19], [731, .32, .15], [1127, .22, .12], [1810, .12, .08]], 5, [2.6, .35, .035]); S.botto1 = modi(.8, [[104, 1, .08], [231, .7, .12], [402, .5, .14], [655, .36, .17], [980, .26, .13], [1530, .16, .09]], 6, [2.8, .45, .03]);
  S.bidone = modi(1.0, [[176, 1, .16], [293, .8, .22], [418, .55, .25], [702, .4, .20], [1015, .3, .15], [1490, .15, .1]], 7, [1.5, .4, .02]);
  for (let k = 0; k < 3; k++) S['sasso' + k] = modi(.12, [[640 + k * 410, 1, .010], [1420 + k * 530, .6, .012], [290 + k * 60, .5, .02]], 20 + k, [1.2, .6, .005]);
  S.sfiato = modi(.28, [[96, 1, .03], [71, .8, .05]], 30, [3.5, .5, .035]);
  S.getto = norma(ciclico(somma([filtra(w, 'b', 240, .4), 1], [filtra(w2, 'b', 1100, .35), .55], [filtra(w, 'l', 90), .9]), m), .9);
  for (let t = 0; t < 4; t++) for (let k = 0; k < 4; k++) S['passo' + t + k] = passoSu(t, 300 + t * 10 + k);
  { const a = modi(.55, [[84, 1, .045], [131, .8, .05], [208, .5, .045], [462, .22, .06], [731, .14, .05]], 61, [2.4, .35, .018]), b = modi(.55, [[1650, .5, .006], [2900, .35, .005], [980, .4, .010]], 62, [1.2, .7, .004]), o = new Float32Array(a.length); const d = .045 * FS | 0; for (let i = 0; i < o.length; i++) o[i] = a[i] * .9 + (i < b.length - d ? b[i] * .30 : 0) * (i < 900 ? 1 : 0) + (i >= d ? b[i - d] * .5 : 0); S.portiera = norma(o, 1.1); }
  S.fruscio = norma(ciclico(filtra(filtra(bianco(.42, 71), 'b', 1500, .5).map((x, i, A) => x * Math.sin(Math.PI * Math.min(1, i / A.length)) ** 2), 'l', 4200), 200), .8); S.tonfo = modi(.4, [[52, 1, .05], [88, .6, .04]], 63, [2.2, .22, .045]);
  S.trovato = modi(2.6, [[73.4, 1, .9], [110, .8, .8], [146.8, .7, .7], [220, .35, .5], [293.7, .22, .4], [440, .10, .3]], 31, [1.4, .12, .10]);
  return S;
}

/** Se il browser non dà l'audio si gioca lo stesso, in silenzio. */
export const MUTO = { c: { suspend: async () => {}, resume: async () => {} }, carica() {}, mezzo() {}, uno() {}, attiva() {}, volume() {}, motore() {}, passo() {}, aggiorna(dt, v) { for (const o of v.ruote) o.colpo = 0; } };

export class Suono {
  constructor(vol) { const A = window.AudioContext || window.webkitAudioContext; this.c = new A({ latencyHint: 'interactive' }); this.pronto = false; const c = this.c; this.master = c.createGain(); this.master.gain.value = 0; this.vol = vol; const k = c.createDynamicsCompressor(); k.threshold.value = -15; k.ratio.value = 4; k.attack.value = .004; k.release.value = .18; this.master.connect(k).connect(c.destination); this.fuori = c.createBiquadFilter(); this.fuori.type = 'lowpass'; this.fuori.frequency.value = 9000; this.fuori.connect(this.master); }
  buffer(a) { const b = this.c.createBuffer(1, a.length, FS); b.copyToChannel(a, 0); return b; }
  anello(b, d, vel, t0, da) { const c = this.c, s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = vel; const g = c.createGain(); g.gain.value = 0; s.connect(g).connect(d); s.start(t0, da); return { s, g: g.gain, r: s.playbackRate }; }
  carica(S) { // suoni comuni a tutti i mezzi
    this.b = {}; for (const k in S) this.b[k] = this.buffer(S[k]); const t0 = this.c.currentTime + .05;
    this.L = {}; for (const n of ['asfalto', 'terra', 'sabbia', 'roccia', 'stridio', 'scivola', 'vento', 'brezza', 'striscia', 'getto']) this.L[n] = this.anello(this.b[n], this.fuori, 1, t0, Math.random() * .3); this.tA = 0; this.st = 0; this.voci = {};
  }
  /** Cambia motore: S sono i 12 campioni di voceDi(id). */
  mezzo(id, S) {
    if (!this.L) return; const c = this.c, V = this.V = VOCI[id] || {}, R = this.R = V.regimi || REGIMI, B = this.voci[id] || (this.voci[id] = Object.fromEntries(Object.entries(S).map(([k, a]) => [k, this.buffer(a)])));
    if (this.mot) { const m = this.mot, G = this.G, F = this.F; m.gain.setTargetAtTime(0, c.currentTime, .06); setTimeout(() => { for (const g of G) for (const x of g) x.s.stop(); if (F) for (const o of F.o) o.stop(); m.disconnect(); }, 500); }
    // I campioni del motore partono insieme e girano sempre in fase, scoppio su scoppio: se no, sfumando, a bassi giri si cancellano fra loro.
    // vel[i] * giri = velocità di lettura; il rapporto toglie l'arrotondamento della lunghezza, che li farebbe sfasare in qualche minuto.
    this.vel = R.map((r, i) => { const L = B['gas' + i].length, ciclo = 120 / r * FS; return L / (Math.round(L / ciclo) * ciclo) / r; }); const g0 = this.gr = R[0] * 1.15, t0 = c.currentTime + .05;
    this.mot = c.createGain(); this.mot.gain.value = this.spento ? 0 : .95 * (V.forte || 1); this.mot.connect(this.fuori); this.G = R.map((_, i) => ['gas', 'ril'].map(n => this.anello(B[n + i], this.mot, g0 * this.vel[i], t0, 0))); this.ca = 0; this.pronto = true; this.F = null; this.gira = 0;
    if (V.fischio) { const g = c.createGain(); g.gain.value = 0; g.connect(this.mot); const o = [1, 1.503].map((k, i) => { const x = c.createOscillator(); x.type = i ? 'sine' : 'triangle'; x.frequency.value = V.fischio.da * k; x.connect(g); x.start(); return x; }); this.F = { o, g: g.gain }; }
  }
  /** Motore acceso o spento (quando si scende) */
  motore(si) { this.spento = !si; if (this.mot) this.mot.gain.cancelScheduledValues(this.c.currentTime); if (this.mot) this.mot.gain.setTargetAtTime(si ? .95 * (this.V.forte || 1) : 0, this.c.currentTime + (si ? .18 : 0), si ? .10 : .28); }
  /** Un passo: s superficie sotto il piede, forza 0..1, lamiera: si cammina su qualcosa di costruito */
  passo(s, forza, lamiera) { const t = lamiera ? 3 : s[2] > .5 ? 2 : s[1] + s[4] > .5 ? 1 : 0; this.uno('passo' + t + (Math.random() * 4 | 0), (.16 + .5 * forza) * [.8, 1, .8, .8][t], .9 + Math.random() * .2, (Math.random() - .5) * .15); if (forza > .4 && Math.random() < .5) this.uno('fruscio', .10 * forza, .8 + Math.random() * .5); }
  attiva() { if (this.c.state !== 'running') this.c.resume().catch(() => {}); }
  volume(v) { this.vol = v; }
  uno(n, vol, rate = 1, pan = 0) { if (!this.pronto || vol < .01 || this.c.state !== 'running') return; const c = this.c, s = c.createBufferSource(); s.buffer = this.b[n]; s.playbackRate.value = rate; const g = c.createGain(); g.gain.value = Math.min(1.4, vol); let o = s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = lim(pan, -1, 1); o = o.connect(p); } o.connect(this.fuori); s.start(); }
  aggiorna(dt, v, urti, dentro, muto) {
    if (!this.pronto) return; const t = this.c.currentTime, set = (p, x, k = .035) => p.setTargetAtTime(x, t, k); set(this.master.gain, muto ? 0 : this.vol, .08); set(this.fuori.frequency, dentro ? 2400 : 11000, .1);
    const R = this.R, F = this.V.fischio; this.gr += (v.giri - this.gr) * Math.min(1, dt * 22); this.ca += (lim(v.gasEff * 1.15, 0, 1) - this.ca) * Math.min(1, dt * 12); const g = lim(this.gr, R[0] * .64, R[5] * 1.17); let i = 0; while (i < R.length - 2 && g > R[i + 1]) i++; const x = lim(Math.log(g / R[i]) / Math.log(R[i + 1] / R[i]), 0, 1), forte = .50 + .42 * lim((g - R[0]) / (R[5] - R[0]), 0, 1);
    this.G.forEach((G, k) => { const a = k === i ? Math.cos(x * 1.5708) : k === i + 1 ? Math.sin(x * 1.5708) : 0; set(G[0].g, a * Math.sqrt(this.ca) * forte); set(G[1].g, a * Math.sqrt(1 - this.ca * .92) * forte * .8); set(G[0].r, g * this.vel[k], .02); set(G[1].r, g * this.vel[k], .02); });
    // compressore: segue i giri; turbo: segue il gas in ritardo; turbina: segue la spinta
    if (F) { const giri = lim(this.gr / R[5], 0, 1.1), sp = v.spinta || 0, b = F.tipo === 'compressore' ? giri : F.tipo === 'turbo' ? giri * (.25 + .75 * this.ca) : .18 * giri + .82 * sp; this.gira += (b - this.gira) * Math.min(1, dt * (F.tipo === 'compressore' ? 14 : 1.8)); const f = F.da + (F.a - F.da) * this.gira; this.F.o.forEach((o, k) => set(o.frequency, f * [1, 1.503][k], .03)); set(this.F.g, F.v * this.gira * (F.tipo === 'compressore' ? .35 + .65 * this.ca : 1), .05); }
    { const sp = v.spinta || 0; set(this.L.getto.g, sp * .75, .06); set(this.L.getto.r, .7 + sp * .5, .1); }
    const S = [0, 0, 0, 0], nr = v.ruote.length || 4; let te = 0, str = 0, sci = 0, am = 0; for (const o of v.ruote) { if (o.aTerra) { te++; for (let k = 0; k < 4; k++) S[k] += o.sup[k] / nr; const sl = o.sup[4]; S[0] += sl * .5 / nr; S[1] += sl * .45 / nr; const s = lim((o.slip - .92) * .85, 0, 1) * lim(o.vScorr / 4, 0, 1) * lim(o.carico / (v.Fz0 * 1.08), 0, 1.4), d = o.sup[0] + o.sup[3] * .45; str += s * d * 4 / nr; sci += lim(o.vScorr / 9, 0, 1) * (1 - d) * 4 / nr; } if (o.colpo > am) am = o.colpo; o.colpo = 0; }
    const k = v.kmh, vv = lim(k / 95, 0, 1), L = this.L; ['asfalto', 'terra', 'sabbia', 'roccia'].forEach((n, j) => { set(L[n].g, S[j] * Math.pow(vv, .8) * [.40, .50, .46, .55][j], .06); set(L[n].r, .62 + .55 * lim(k / 130, 0, 1.3), .08); });
    set(L.stridio.g, lim(str * .42, 0, .55), .045); set(L.stridio.r, .86 + .22 * lim(str, 0, 1.2) + .08 * lim(k / 120, 0, 1), .08); set(L.scivola.g, lim(sci * .34, 0, .6), .05); set(L.scivola.r, .8 + .4 * lim(sci / 3, 0, 1), .08); set(L.vento.g, Math.pow(k / 170, 1.8) * .55 * (dentro ? 1.3 : 1), .1); set(L.vento.r, .7 + k / 260, .1); set(L.brezza.g, .055 * (1 + .5 * Math.sin(t * .31) * Math.sin(t * .13)), .4);
    this.tA -= dt; if (am > .22 && this.tA <= 0) { this.uno('ammo', lim(am * .38, .05, .9), .85 + Math.random() * .3); if (am > .9 && Math.random() < .5) this.uno('cigolio', lim(am * .10, 0, .25), .8 + Math.random() * .5); this.tA = .085; }
    const gh = (S[1] + S[2] * .15 + S[3] * .4) * (vv + sci * .3) * dt * 26; if (Math.random() < gh) this.uno('sasso' + (Math.random() * 3 | 0), .04 + Math.random() ** 3 * .32, .7 + Math.random() * .9, Math.random() * 1.4 - .7);
    let st = 0; for (const u of urti) { if (u.nuovo && u.vn > .9) { const n = u.liv === 2 ? 'bidone' : Math.random() < .5 ? 'botto0' : 'botto1'; this.uno(n, lim(u.vn * .085, .05, 1.2), .82 + Math.random() * .35); } if (u.vt > 1.5) st = Math.max(st, lim(u.vt / 14, 0, 1)); } this.st += (st - this.st) * Math.min(1, dt * 14); set(L.striscia.g, this.st * .42, .03); set(L.striscia.r, .7 + this.st * .5, .05);
    if (v.scoppio > 0) this.uno('sfiato', .5, .9 + Math.random() * .3);
  }
}
