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

// ---- Gli attrezzi della sintesi, per suoni_armi.js, suoni_bestie.js e la musica. Tutti AGGIUNGONO a un foglio o (Float32Array a 32 kHz); i tempi sono in secondi.
export { FS, ciclico, filtra };
export const foglio = s => new Float32Array(s * FS | 0);
let BIANCO; const neve = () => { if (!BIANCO) { const r = caso(977); BIANCO = new Float32Array(1 << 17); for (let i = 0; i < BIANCO.length; i++) BIANCO[i] = r() * 2 - 1; } return BIANCO; };
/** Una risonanza che si spegne: f Hz, d secondi, a ampiezza. cade: quanto parte più acuta (1 = un'ottava... il doppio), in dc secondi; att: attacco morbido. */
export function modo(o, t, f, d, a, cade = 0, dc = .03, att = 0) {
  const i0 = t * FS | 0, n = Math.min(o.length - i0, d * FS * 7 | 0), w = 6.283185 * f / FS; if (i0 < 0) return;
  if (!cade && !att) { const r = Math.exp(-1 / (d * FS)), k = 2 * r * Math.cos(w), r2 = r * r; let y2 = 0, y1 = a * r * Math.sin(w); for (let i = 1; i < n; i++) { o[i0 + i] += y1; const y = k * y1 - r2 * y2; y2 = y1; y1 = y; } return; }
  let ph = 0, e = a, c = cade, A = 1; const ke = Math.exp(-1 / (d * FS)), kc = Math.exp(-1 / (dc * FS)), ka = att ? Math.exp(-1 / (att * FS)) : 0; for (let i = 0; i < n; i++) { o[i0 + i] += Math.sin(ph) * e * (1 - A); if (!i && !att) A = 0; ph += w * (1 + c); e *= ke; c *= kc; A *= ka; }
}
/** Tante risonanze insieme: [[f, a, d], ...] (un pezzo di ferro, un guscio). giro: quanto cambiano da un esemplare all'altro */
export function corpo(o, t, L, a = 1, r = null, giro = 0) { for (const [f, k, d] of L) modo(o, t, f * (1 + (r ? (r() - .5) * giro : 0)), d, k * a); }
/** Rumore filtrato che scorre da f0 a f1 (in dur). a = volume efficace, uguale per ogni larghezza di banda; att e de: attacco e spegnimento (de 0 = campana sulla durata). tipo 'b' banda, 'l' sotto; onda(i / n): modulazione */
export function soffio(o, t, dur, a, f0, f1, q, att, de, r, tipo = 'b', onda = null) {
  const B = neve(), i0 = t * FS | 0, n = Math.min(o.length - i0, dur * FS | 0), basso = tipo === 'l'; let k0 = r() * B.length | 0, i1 = 0, i2 = 0, a1 = 0, a2 = 0, a3 = 0, G = 0, g1 = 0, dg = 0; const k = 1 / q, lr = Math.log(f1 / f0), kd = de ? Math.exp(-1 / (de * FS)) : 1, ka = Math.exp(-1 / (Math.max(.0004, att) * FS)); let ea = 1, ed = 1;
  for (let i = 0; i < n; i++) {
    if (!(i & 31)) { const x = i / n, f = Math.min(14500, f0 * Math.exp(lr * x)), g = Math.tan(3.14159265 * f / FS); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; const v = a / (.577 * Math.sqrt(Math.min(1, 1.57 * f / (basso ? 1 : q) / (FS / 2)))) * (basso ? 1 : k) * (!de ? Math.sin(3.14159 * x) : de > 50 ? 1 : Math.min(1, (1 - x) * 6)) * (onda ? onda(x) : 1); if (!i) g1 = v; dg = (v - g1) / 32; G = g1; g1 = v; }
    const v0 = B[(k0 + i) & 131071], v3 = v0 - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; ea *= ka; ed *= kd; G += dg; o[i0 + i] += (basso ? v2 : v1) * G * ed * (1 - ea);
  }
}
/** Granelli: n colpetti fra t0 e t1 (piega > 1: più fitti all'inizio, < 1 alla fine), fra fa e fb Hz, lunghi da da a db secondi. */
export function grani(o, t0, t1, n, fa, fb, a, da, db, piega, r) { const l = Math.log(fb / fa); for (let i = 0; i < n; i++) { const x = r() ** piega; modo(o, t0 + (t1 - t0) * x, fa * Math.exp(l * r()), da + (db - da) * r() * r(), a * (.12 + .88 * r() ** 2.6) * (r() < .5 ? 1 : -1)); } }
/** Colpetti in fila che fanno cantare delle risonanze: gola, stridio, lamiera che striscia. ritmo(x) Hz, trema: irregolarità 0..1, corde [[f, q, a]], forma(x) volume, largo: durata del colpetto in secondi, aria: fiato fra un colpo e l'altro; a = volume efficace nel punto più forte */
export function treno(o, t, dur, a, ritmo, trema, corde, forma, r, largo = .0006, aria = 0) {
  const i0 = t * FS | 0, n = Math.min(o.length - i0, dur * FS | 0), e = new Float32Array(n), B = neve(), k0 = r() * B.length | 0; let p = 0; const m = Math.max(2, largo * FS | 0);
  while (p < n) { const x = p / n, passo = FS / ritmo(x), A = forma(x) * (1 - trema * .6 * r()); for (let i = 0; i < m && p + i < n; i++) e[p + i | 0] += A * (.5 - .5 * Math.cos(6.283185 * i / m)); if (aria) { const L = Math.min(n - p, passo) | 0; for (let i = 0; i < L; i++) e[(p | 0) + i] += A * aria * B[(k0 + p + i) & 131071] * Math.exp(-3 * i / L); } p += Math.max(8, passo * (1 + trema * (r() - .5))); }
  const u = new Float32Array(n); for (const [f, q, v] of corde) { const g = Math.tan(3.14159265 * f / FS), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, V = v * k; let i1 = 0, i2 = 0; for (let i = 0; i < n; i++) { const v3 = e[i] - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; u[i] += v1 * V; } }
  const w = Math.min(n, 1600); let s = 0, M = 1e-12; for (let i = 0; i < n; i++) { s += u[i] * u[i]; if (i >= w) s -= u[i - w] * u[i - w]; if (s > M) M = s; } const K = a * .6 / Math.sqrt(M / w); for (let i = 0; i < n; i++) o[i0 + i] += u[i] * K;
}
/** Il deserto risponde: copie in ritardo, sempre più cupe, ognuna sparpagliata su più dune. [[secondi, volume, taglio Hz], ...] */
export function eco(o, L) { const s = o.slice(); for (const [t, v, f] of L) { const D = [1, 1.047, 1.118, 1.171].map(x => t * x * FS | 0), d = D[0], k = 1 - Math.exp(-6.283185 * f / FS); let a = 0, b = 0; for (let i = d; i < o.length; i++) { a += k * (s[i - d] * .62 + (i < D[1] ? 0 : s[i - D[1]] * .55) - (i < D[2] ? 0 : s[i - D[2]] * .48) + (i < D[3] ? 0 : s[i - D[3]] * .36) - a); b += k * (a - b); o[i] += b * v; } } }
export const satura = (o, k) => { for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k); };
/** Rende più secco l'attacco dopo la saturazione: k volte più forte all'inizio, per d secondi. */
export const schiocco = (o, k, d) => { for (let i = 0, n = Math.min(o.length, d * FS * 7); i < n; i++) o[i] *= 1 + k * Math.exp(-i / (d * FS)); };
/** Chiude un colpo: via la corrente continua, coda che finisce a zero, volume (efficace sul decimo di secondo più forte) = L, punte ammorbidite sotto .96. meta: esce a 16 kHz (i suoni cupi, vedi SCHEDA). */
export function chiudi(o, L, meta = false) {
  let m = 0, n = o.length; for (let i = 0; i < n; i++) { m += .0045 * (o[i] - m); o[i] -= m; } const f = Math.min(n * .22, .25 * FS) | 0; for (let i = 0; i < f; i++) o[n - 1 - i] *= .5 - .5 * Math.cos(3.14159 * i / f); for (let i = 0; i < 16; i++) o[i] *= i / 16;
  const w = Math.min(n, 3200); let s = 0, M = 1e-9; for (let i = 0; i < n; i++) { s += o[i] * o[i]; if (i >= w) s -= o[i - w] * o[i - w]; if (s > M) M = s; } const k = L / Math.sqrt(M / w); for (let i = 0; i < n; i++) { const x = o[i] * k, a = Math.abs(x); o[i] = a < .62 ? x : Math.sign(x) * (.62 + .33 * Math.tanh((a - .62) / .33)); }
  return meta ? dimezza(o) : o;
}
function dimezza(o, giro) { const n = o.length >> 1, u = new Float32Array(n), K = [.5, .3152, 0, -.0978, 0, .0481, 0, -.0235, 0, .0098, 0, -.0030]; for (let i = 0; i < n; i++) { const j = i * 2; let s = o[j] * K[0]; for (let k = 1; k < 12; k++) if (K[k]) s += K[k] * ((o[giro && j < k ? j - k + o.length : j - k] || 0) + (o[giro && j + k >= o.length ? j + k - o.length : j + k] || 0)); u[i] = s; } if (!giro) for (let i = 0; i < 6; i++) { u[i] *= i / 6; u[n - 1 - i] *= i / 6; } return u; }
/** Un suono continuo: disegna(o, r) su s secondi più un pezzo che si sfuma con l'inizio; volume efficace L. */
export function continuo(s, L, seme, disegna, meta = false) { const m = 6400, o = foglio(s + m / FS); disegna(o, caso(seme)); let q = 0; for (let i = 0; i < o.length; i++) { q += .004 * (o[i] - q); o[i] -= q; } const c = ciclico(o, m); let e = 0; for (const x of c) e += x * x; const k = L / Math.sqrt(e / c.length); for (let i = 0; i < c.length; i++) { const x = c[i] * k, a = Math.abs(x); c[i] = a < .62 ? x : Math.sign(x) * (.62 + .33 * Math.tanh((a - .62) / .33)); } return meta ? dimezza(c, true) : c; }
/** Un'onda lenta e irregolare fra 0 e 1, per far respirare i continui */
export function respiro(n, r) { const P = Array.from({ length: n + 2 }, () => r()); return x => { const y = x * n, i = Math.min(n, y | 0), f = y - i, u = f * f * (3 - 2 * f); return P[i] + (P[i + 1] - P[i]) * u; }; }

// ---- La musica. Non è un file: sono nove arnesi campionati qui (bidoni, freno di camion, catena, un bordone, una lama di sega suonata con l'archetto) e una partitura che li fa suonare al momento giusto.
const FORMA_SEGA = [[430, 2.2, .9], [910, 3.5, 1], [1650, 4, .6], [2750, 4, .28]];
export const STRUMENTI = {
  gran() { const o = foglio(1.7), r = caso(201); modo(o, 0, 52, .34, 1.5, .8, .04, .001); for (const [f, a, d] of [[83, .9, .30], [127, .6, .24], [196, .5, .20], [283, .34, .15], [431, .2, .10]]) modo(o, 0, f, d, a, .06, .05); soffio(o, 0, .09, .8, 1500, 300, .6, .0006, .018, r, 'l'); eco(o, [[.13, .10, 500], [.29, .08, 350]]); return chiudi(o, .30); },
  bidone_b() { const o = foglio(.95), r = caso(202); corpo(o, 0, [[141, 1, .16], [212, .9, .19], [333, .7, .16], [489, .45, .13], [742, .28, .09], [1130, .14, .06]], 1, r, .02); soffio(o, 0, .05, .7, 2200, 700, .6, .0005, .009, r); return chiudi(o, .24); },
  bidone_a() { const o = foglio(.8), r = caso(203); corpo(o, 0, [[228, .9, .11], [351, 1, .14], [537, .7, .13], [811, .5, .10], [1290, .3, .07], [1985, .15, .05]], 1, r, .02); soffio(o, 0, .04, .7, 3000, 1200, .6, .0004, .006, r); return chiudi(o, .20); },
  freno() { const o = foglio(1.5), r = caso(204); corpo(o, 0, [[414, .5, .30], [797, .8, .42], [1187, .7, .36], [1723, .55, .27], [2461, .38, .18], [3390, .25, .12], [4720, .14, .07]], .8, r, .015); soffio(o, 0, .02, .5, 5000, 3000, .6, .0003, .003, r); return chiudi(o, .15); },
  catena() { const o = foglio(.4), r = caso(205); for (let k = 0; k < 34; k++) { const f = 2100 * Math.exp(r() * 1.2); corpo(o, r() ** 1.4 * .24, [[f, .5, .012 + r() * .02], [f * 1.47, .3, .01]], .2 + r() ** 2); } soffio(o, 0, .3, .10, 5200, 6500, .7, .004, .06, r); return chiudi(o, .10); },
  latta() { const o = foglio(.13), r = caso(206); corpo(o, 0, [[2240, .5, .008], [3610, .5, .007], [5130, .3, .005], [1090, .3, .008]], .8); soffio(o, 0, .08, .25, 6500, 5000, .7, .0004, .012, r); return chiudi(o, .07); },
  bordone() { return continuo(4, .15, 207, (o, r) => { const s = o.length / FS, f = 73.42; for (const [k, a] of [[1, 1], [2, .85], [3, .6], [4, .42], [5, .26], [6, .2], [8, .12]]) for (const d of [-.13, .11]) modo(o, 0, f * k + d * k ** .5, 9999, a * .5); const b = respiro(9, r); soffio(o, 0, s, .22, 147, 147, 7, .0004, 99, r, 'b', x => .4 + b(x)); soffio(o, 0, s, .10, 590, 590, 5, .0004, 99, r, 'b', x => .3 + b(x)); }); },
  sega_g() { return sega(146.83, 208); }, sega_a() { return sega(220, 209); },
};
/** Una lama raschiata con l'archetto: morde, prende la nota, trema appena. */
function sega(f, seme) { const o = foglio(3.1), r = caso(seme), n = o.length, tr = respiro(16, r), gr = respiro(60, r); let p = 0; const e = new Float32Array(n); for (let i = 0; i < n; i++) { if (!(i & 15)) { const t = i / FS; var w = f * (1 - .035 * Math.exp(-t / .06) + (tr(i / n) - .5) * .010 + .006 * Math.min(1, t / .8) * Math.sin(33 * t)) / FS, A = (1 - Math.exp(-t / .055)) * (.86 + .24 * gr(i / n)) * (1 + .5 * Math.exp(-t / .05)); } p += w; if (p > 1) p -= 1; e[i] = (p * 2 - 1 + .35 * (p < .31 ? 1 : -.45)) * A; } soffio(e, 0, 3.1, .18, 2600, 2300, .8, .02, 99, r, 'b', x => .5 + .8 * gr(x)); soffio(e, 0, .12, .7, 1900, 2600, 1, .004, .03, r);
  for (const [c, q, v] of FORMA_SEGA) { const y = filtra(e, 'b', c, q); for (let i = 0; i < n; i++) o[i] += y[i] * v; } for (let i = 0; i < n; i++) o[i] += e[i] * .10; return chiudi(filtra(o, 'l', 5200), .17); }
/** Le partiture: eventi [secondi, strumento, volume, rate, lato, durata]. Dieci ottavi zoppi per battuta, 3 + 3 + 4. */
export function partitura(nome) {
  const E = [], r = caso(nome === 'tema' ? 311 : 312), q = nome === 'tema' ? .252 : .200, met = (b, k, s, v, rate = 1, lato = 0) => E.push([Math.max(0, (b * 10 + k) * q + (r() - .5) * .010), s, v * (s === 'gran' ? 1.1 : 1.45) * (.9 + r() * .2), rate * (.99 + r() * .02), lato, 0]);
  const canta = (b, k0, F, v, giu = 0, lato = -.12) => { let k = k0; for (const [n, d] of F) { if (n !== null) { const st = n + giu, a = st > 3; E.push([(b * 10 + k) * q, a ? 'sega_a' : 'sega_g', v, 2 ** ((a ? st - 7 : st) / 12), lato, d * q * .97]); } k += d; } };
  const A = [[0, 6], [3, 4], [2, 3], [0, 3], [-5, 4], [-2, 6], [0, 4], [-5, 8], [null, 2]], B = [[7, 6], [5, 4], [6, 3], [5, 3], [3, 4], [2, 3], [3, 3], [-2, 4], [0, 8], [null, 2]];
  const giro = (b, f) => { // f: 0 lontano, 1 rado, 2 pieno, 3 tutto
    met(b, 0, 'gran', [.55, .8, 1, 1.1][f]); if (f) met(b, 6, 'gran', [.0, .5, .75, .85][f], 1.06); if (f > 1 && b % 2) met(b, 8.5, 'gran', .45, 1.12);
    if (f) { met(b, 3, 'bidone_b', .55 + f * .08, 1, -.3); if (f > 1) { met(b, 5, 'bidone_a', .5, 1, .3); met(b, 8, 'bidone_b', .5, 1.12, -.2); met(b, 9, 'bidone_a', .62, .94, .35); } else if (b % 2) met(b, 9, 'bidone_a', .4, .94, .35); }
    if (f > 1) { met(b, 6, 'freno', .42 + f * .08, 1, .15); for (let k = 0; k < 10; k++) met(b, k, 'latta', [0, 3, 6].includes(k) ? .55 : .22 + r() * .18, k % 2 ? 1.06 : .97, .45); met(b, b % 2 ? 1 : 4, 'catena', .5, 1, -.5); }
    if (f > 2) { for (const k of [1.5, 4.5, 7.5]) if (r() < .8) met(b, k, r() < .5 ? 'bidone_a' : 'bidone_b', .34, 1.25, .5 - r()); met(b, 0, 'freno', .34, .75, -.25); if (b % 4 === 3) for (let k = 0; k < 6; k++) met(b, 7 + k * .5, 'bidone_a', .35 + k * .08, .85 + k * .06, .4 - k * .15); } };
  if (nome === 'scontro') { for (let b = 0; b < 8; b++) giro(b, b < 2 ? 2 : 3); canta(3, 0, [[-5, 6], [-2, 4]], .5, 0); canta(7, 0, [[0, 3], [1, 3], [-5, 4]], .55, 0); E.push([0, 'bordone', .5, 1, 0, 80 * q]); return { lungo: 80 * q, gira: true, E: E.sort((a, b) => a[0] - b[0]) }; }
  for (let b = 0; b < 4; b++) giro(b, 0); met(2, 4, 'catena', .3, .8, .5); met(3, 6, 'freno', .22, .7, -.4); met(3, 8, 'bidone_b', .3, .9, .3);
  for (let b = 4; b < 8; b++) giro(b, 1); canta(4, 0, A, .62);
  for (let b = 8; b < 16; b++) giro(b, 2); canta(8, 0, A, .70); canta(12, 0, B, .72); canta(12, 0, [[-5, 10], [-7, 10], [-10, 10], [-5, 8]], .30, 0, .3);
  for (const [b, k, s, v, t, l] of [[16, 0, 'gran', .9, .8, 0], [16, 0, 'freno', .5, .62, .3], [17, 3, 'catena', .35, .7, -.5], [17, 8, 'latta', .5, .8, .5], [18, 0, 'gran', .5, .8, 0], [18, 6, 'latta', .5, .9, -.5], [18, 7, 'latta', .4, .8, -.5], [19, 3, 'bidone_b', .4, .8, .2]]) met(b, k, s, v, t, l); canta(16, 4, [[-5, 6], [-4, 6], [-5, 8], [null, 3], [0, 9]], .55, 0, .15); for (let k = 0; k < 7; k++) met(19, 6.5 + k * .5, 'bidone_a', .16 + k * .09, .8 + k * .05, .3 - k * .1);
  for (let b = 20; b < 28; b++) giro(b, 3); canta(20, 0, A, .74); canta(24, 0, B, .80); canta(20, 0, A, .34, 7, .35); canta(24, 0, [[0, 10], [-5, 6], [-2, 4], [-5, 10], [-5, 8]], .42, 0, .35);
  met(28, 0, 'gran', 1.25, .86); met(28, 0, 'freno', .7, .6, .2); met(28, 0, 'bidone_b', .7, .8, -.3); canta(28, 0, [[0, 11]], .6); met(29, 5, 'latta', .3, .7, .5);
  E.push([0, 'bordone', .52, 1, 0, 285 * q]); return { lungo: 305 * q, gira: false, E: E.sort((a, b) => a[0] - b[0]) };
}

/** Come suona ogni cosa nel mondo. v volume da vicino, r metri a cui si dimezza (circa), n quante volte insieme, meta: campione a 16 kHz, come: un altro nome per lo stesso suono, k velocità di lettura. */
export const SCHEDA = {
  balestra: { v: .75, r: 14 }, chiodo: { v: .55, r: 14, n: 4 }, arpione: { v: .95, r: 22 }, doppietta: { v: 1.05, r: 34 }, maglio: { v: 1.05, r: 24 }, lancio: { v: .7, r: 12 }, botto: { v: 1.25, r: 48, meta: true }, vetro: { v: .7, r: 14 }, scarico: { v: .6, r: 6 },
  balestrone: { come: 'balestra', v: 1.25, r: 20, k: .74 }, tubo: { v: .95, r: 22 }, bidoni: { come: 'tubo' }, molotov: { come: 'lancio' }, chiodi: { come: 'chiodo', v: 1.25, k: .88 }, chiodi_mano: { come: 'chiodo', k: 1.12 }, vuoto: { come: 'scarico' }, fiamme: { come: 'fiamma', k: .9 }, fiamme_mano: { come: 'fiamma', k: 1.2, v: .75 }, specchio: { come: 'raggio' },
  fiamma: { v: 1, r: 18 }, raggio: { v: .9, r: 18 }, cavo: { v: .8, r: 14 }, onda: { v: 1, r: 22, meta: true }, cuore: { v: 1.1, r: 9, meta: true, testa: true },
  paguro_sveglio: { v: 1, r: 16 }, paguro_passo: { v: .6, r: 9, n: 5 }, paguro_chela: { v: 1.05, r: 20 }, pulce_salto: { v: .55, r: 7, n: 4 }, pulce_verso: { v: .6, r: 10, n: 3 }, murena_esce: { v: 1.15, r: 30 }, murena_tuffo: { v: 1, r: 24, meta: true }, murena_verso: { v: 1, r: 22, meta: true }, madre_verso: { v: 1.3, r: 150, meta: true, n: 2 },
  morso: { v: .8, r: 8 }, ferito_guscio: { v: .75, r: 16, n: 4 }, ferito_molle: { v: .75, r: 14, n: 4 }, schiacciata: { v: 1, r: 12, n: 4 }, muore: { v: .9, r: 18, n: 3 },
};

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

/** Gli arnesi della musica tutti insieme, per chi li fa calcolare a un altro processo (LAVORI.strumenti). */
export const strumenti = () => Object.fromEntries(Object.entries(STRUMENTI).map(([k, f]) => [k, f()]));
const VOCI_INSIEME = 20;

/** Se il browser non dà l'audio si gioca lo stesso, in silenzio. */
export const MUTO = { c: { suspend: async () => {}, resume: async () => {} }, orecchio: { p: [0, 0, 0], destra: [-1, 0, 0] }, film: false, carica() {}, aggiungi() {}, mezzo() {}, uno() {}, attiva() {}, volume() {}, motore() {}, passo() {}, da() {}, tieni() {}, musica: async () => {}, aggiorna(dt, v) { for (const o of v.ruote) o.colpo = 0; } };

export class Suono {
  /** iPhone: con l'interruttore del silenzioso i suoni di una pagina tacciono. Chi ha il volume del gioco alzato vuole sentirlo; a zero si lascia suonare la musica di altre app */
  sessione(v) { const q = v > .001 ? 'playback' : 'ambient'; if (navigator.audioSession && navigator.audioSession.type !== q) try { navigator.audioSession.type = q; } catch { /* non permesso */ } }
  constructor(vol) { this.sessione(vol); const A = window.AudioContext || window.webkitAudioContext; this.c = globalThis.__lingua && __lingua.audio || new A({ latencyHint: 'interactive' }); /* quello svegliato dal tocco sulla lingua, se c'è */ this.pronto = false; const c = this.c; this.master = c.createGain(); this.master.gain.value = 0; this.vol = vol; const k = c.createDynamicsCompressor(); k.threshold.value = -15; k.ratio.value = 4; k.attack.value = .004; k.release.value = .18; this.master.connect(k);
    // ultima difesa: sotto .7 non tocca niente, sopra piega le punte invece di spezzarle (motore, doppietta, bidone e la madre insieme arrivano a 1.8)
    const meta = c.createGain(), piega = c.createWaveShaper(), C = new Float32Array(2049); meta.gain.value = 1 / 3; for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 3, a = Math.abs(x); C[i] = a < .7 ? x : Math.sign(x) * (.7 + .27 * Math.tanh((a - .7) / .5)); } piega.curve = C; k.connect(meta).connect(piega).connect(c.destination);
    this.fuori = c.createBiquadFilter(); this.fuori.type = 'lowpass'; this.fuori.frequency.value = 9000; this.fuori.connect(this.master);
    this.palco = c.createGain(); this.palco.gain.value = vol; this.palco.connect(k);
    this.orecchio = { p: [0, 0, 0], destra: [-1, 0, 0] }; this.film = false; this.vive = []; this.tenuti = {}; this.tipi = {}; this.ultimo = {}; this.mus = this.vuole = null; }
  buffer(a, fs = FS) { let b; try { b = this.c.createBuffer(1, a.length, fs); } catch (e) { if (fs === FS) throw e; const d = new Float32Array(a.length * 2); for (let i = 0; i < a.length; i++) { d[2 * i] = a[i]; d[2 * i + 1] = (a[i] + (a[i + 1] || 0)) / 2; } return this.buffer(d); } /* i Safari vecchi non vogliono i 16 kHz */ b.copyToChannel(a, 0); return b; }
  anello(b, d, vel, t0, da) { const c = this.c, s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = vel; const g = c.createGain(); g.gain.value = 0; s.connect(g).connect(d); s.start(t0, da); return { s, g: g.gain, r: s.playbackRate }; }
  carica(S) { // suoni comuni a tutti i mezzi
    this.b = this.b || {}; for (const k in S) this.b[k] = this.buffer(S[k]); const t0 = this.c.currentTime + .05;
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
  /** Altri campioni (suoniArmi(), suoniBestie()): possono arrivare anche a gioco iniziato, finché non ci sono quei suoni tacciono. */
  aggiungi(S) {
    if (!this.b) this.b = {}; for (const k in S) { const n = k.replace(/\d$/, ''), q = SCHEDA[n]; this.b[k] = this.buffer(S[k], q && q.meta ? FS / 2 : FS); if (q) { const V = this.tipi[n] || (this.tipi[n] = []); if (!V.includes(k)) V.push(k); } }
  }
  /** Quanto si sente e da che parte arriva un suono nel punto p. */
  dove(p, r) {
    if (!p) return { g: 1, pan: 0, taglio: 2e4, d: 0 }; const O = this.orecchio, x = p[0] - O.p[0], y = p[1] - O.p[1], z = p[2] - O.p[2], d = Math.hypot(x, y, z), R = O.destra, k = d / (d + 2.5) / (d || 1), lato = (x * R[0] + y * R[1] + z * R[2]) * k, avanti = (x * R[2] - z * R[0]) * k;
    return { g: r / (r + Math.max(0, d - 2)) * lim((r * 14 - d) / (r * 5), 0, 1), pan: lim(lato * .85, -.85, .85), taglio: 16000 / (1 + (d / 55) ** 1.25) * (1 - .35 * lim(-avanti, 0, 1)), d };
  }
  /** Un colpo nel mondo. Al massimo VOCI_INSIEME: se il posto manca lo cede chi si sente meno (di solito il più lontano). */
  da(nome, p, vol = 1, rate = 1) {
    let q = SCHEDA[nome]; if (!q || !this.b || this.c.state !== 'running') return; const Q = q; if (q.come) { nome = q.come; q = SCHEDA[nome]; } const V = this.tipi[nome]; if (!V) return;
    const c = this.c, t = c.currentTime, w = this.dove(p, Q.r || q.r), g = Math.min(1.6, (Q.v || q.v) * vol * w.g); if (!(g > .012)) return; if (!(rate > 0)) rate = 1;
    const A = this.vive = this.vive.filter(v => v.fine > t), M = A.filter(v => v.nome === nome); if (M.filter(v => t - v.t < .028).length > 1) return;
    const via = L => { let m = null; for (const v of L) { v.ora = v.v * (1 - .7 * lim((t - v.t) / (v.fine - v.t), 0, 1)); if (!m || v.ora < m.ora) m = v; } if (m.ora > g) return false; m.g.cancelScheduledValues(t); m.g.setTargetAtTime(0, t, .012); try { m.s.stop(t + .08); } catch { /* già finita */ } A.splice(A.indexOf(m), 1); return true; };
    if (M.length >= (q.n || 3) && !via(M)) return; if (A.length >= VOCI_INSIEME && !via(A)) return;
    let k = Math.random() * V.length | 0; if (V.length > 1 && V[k] === this.ultimo[nome]) k = (k + 1) % V.length; this.ultimo[nome] = V[k];
    const s = c.createBufferSource(), G = c.createGain(), t0 = t + Math.min(.45, Math.max(0, w.d - 14) / 340), vel = lim(rate * (Q.k || 1) * (.96 + Math.random() * .08), .25, 4); s.buffer = this.b[V[k]]; s.playbackRate.value = vel; G.gain.value = g; let o = s;
    if (w.taglio < 13000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = Math.max(320, w.taglio); o = o.connect(f); } o = o.connect(G); if (c.createStereoPanner && Math.abs(w.pan) > .03) { const l = c.createStereoPanner(); l.pan.value = w.pan; o = o.connect(l); }
    o.connect(this.film ? this.palco : this.fuori); s.onended = () => o.disconnect(); s.start(t0); A.push({ nome, s, g: G.gain, v: g, t, fine: t0 + s.buffer.duration / vel });
  }
  /** Un suono continuo: va chiamato a ogni quadro. Se per un quarto di secondo nessuno lo chiama si spegne da solo. p: punto nel mondo (facoltativo). Chiamato più volte nello stesso quadro (due murene) vale la più forte. */
  tieni(nome, vol, rate = 1, p = null) {
    let q = SCHEDA[nome]; if (!q || !this.b || this.c.state !== 'running') return; const Q = q; if (q.come) { nome = q.come; q = SCHEDA[nome]; } const V = this.tipi[nome]; if (!V) return;
    const c = this.c, t = c.currentTime, ms = performance.now(), w = this.dove(p, Q.r || q.r), g = Math.min(1.4, Math.max(0, vol * (Q.v || q.v) * w.g)); let T = this.tenuti[nome]; if (!(g >= 0) || (!T && g < .004)) return; if (!(rate > 0)) rate = 1;
    if (!T) { const s = c.createBufferSource(), G = c.createGain(), f = c.createBiquadFilter(), l = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = 15000; s.buffer = this.b[V[0]]; s.loop = true; G.gain.value = 0; s.playbackRate.value = rate * (Q.k || 1); s.connect(f).connect(G).connect(l).connect(this.film ? this.palco : q.testa ? this.master : this.fuori); s.start(t, Math.random() * s.buffer.duration * (q.testa ? 0 : 1)); T = this.tenuti[nome] = { s, g: G.gain, f: f.frequency, l, pan: l.pan, ms: -1, v: 0 }; }
    if (ms - T.ms < 5 && g <= T.v) return; T.ms = ms; T.v = g; T.t = t; T.g.cancelScheduledValues(t); T.g.setTargetAtTime(g, t, g > .004 ? .045 : .07); T.g.setTargetAtTime(0, t + .25, .08); T.s.playbackRate.setTargetAtTime(lim(rate * (Q.k || 1), .25, 4), t, .06); T.f.setTargetAtTime(Math.min(15000, Math.max(320, w.taglio)), t, .1); if (T.pan) T.pan.setTargetAtTime(w.pan, t, .06); this.spazza(t);
  }
  /** Manda via i continui che tacciono da un pezzo. */
  spazza(t) { for (const n in this.tenuti) { const T = this.tenuti[n]; if (t - T.t > 1.2) { T.s.stop(); T.l.disconnect(); delete this.tenuti[n]; } } }
  /** Musica: 'tema' (77 s, per il filmato, poi finisce da sola), 'scontro' (gira finché non la si ferma), null = sfuma via. Promessa risolta quando attacca. Gli arnesi si costruiscono la prima volta, uno alla volta;
   *  se c'è this.officina (() => sq.fai('strumenti')) lo fa un altro processo. */
  async musica(nome, vol = 1) {
    this.vuole = nome; const c = this.c, m = this.mus; if (m && m.nome === nome) { m.g.gain.setTargetAtTime(vol * .8, c.currentTime, .15); return; } if (m) this.zitta(m); if (!nome) return;
    if (!this.arnesi) this.arnesi = (async () => { let S = null; if (this.officina) try { S = await this.officina(); } catch { S = null; } const B = {}; for (const k in STRUMENTI) { if (!S) await new Promise(r => setTimeout(r, 25)); B[k] = this.buffer(S ? S[k] : STRUMENTI[k]()); } return B; })();
    const B = await this.arnesi; if (this.vuole !== nome || (this.mus && this.mus.nome === nome)) return; const g = c.createGain(), t = c.currentTime + .12; g.gain.value = vol * .8; g.connect(this.palco);
    const d = c.createDelay(1), f = c.createBiquadFilter(), k = c.createGain(), su = c.createGain(); d.delayTime.value = nome === 'tema' ? .378 : .3; f.type = 'lowpass'; f.frequency.value = 1700; k.gain.value = .30; su.gain.value = .26; su.connect(d).connect(f).connect(k).connect(d); f.connect(g);
    const M = this.mus = { nome, g, su, B, P: partitura(nome), i: 0, t0: t, vive: new Set() }; M.orologio = setInterval(() => this.batti(M), 150); this.batti(M);
  }
  /** Mette in fila le note del prossimo secondo e mezzo: una pagina che si inceppa non si sente. */
  batti(M) {
    const c = this.c, fino = c.currentTime + 1.5, { E, lungo, gira } = M.P;
    for (;;) {
      if (M.i >= E.length) { if (gira) { M.i = 0; M.t0 += lungo; } else { if (c.currentTime > M.t0 + lungo) { this.zitta(M); if (this.vuole === M.nome) this.vuole = null; } return; } }
      const [a, st, v, rate, lato, dur] = E[M.i], t = Math.max(c.currentTime + .005, M.t0 + a); if (M.t0 + a > fino) return; M.i++; if (!dur && M.t0 + a < c.currentTime - .1) continue;
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = M.B[st]; s.playbackRate.value = rate; let o = s.connect(g); if (lato && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = lim(lato, -.8, .8); o = o.connect(p); } o.connect(M.g); if (st !== 'bordone') o.connect(M.su);
      if (st === 'bordone') { s.loop = true; const pi = gira ? .05 : 3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + pi); g.gain.setTargetAtTime(0, t + dur - (gira ? .05 : 0), gira ? .02 : .9); s.start(t); s.stop(t + dur + (gira ? .2 : 6.8)); }
      else if (dur) { const fin = t + Math.min(dur, 2.9 / rate); g.gain.setValueAtTime(v, t); if (M.sega && t - M.sega[1] < .06 && M.sega[2] === lato) { s.playbackRate.setValueAtTime(rate * lim(M.sega[0] / (rate * (st === 'sega_a' ? 1.4983 : 1)), .8, 1.25), t); s.playbackRate.setTargetAtTime(rate, t, .035); } if (lato < .3) M.sega = [rate * (st === 'sega_a' ? 1.4983 : 1), fin, lato]; g.gain.setTargetAtTime(0, fin - .05, .07); s.start(t); s.stop(fin + .5); }
      else { g.gain.value = v; s.start(t); } M.vive.add(s); s.onended = () => { M.vive.delete(s); o.disconnect(); };
    }
  }
  zitta(M) { clearInterval(M.orologio); if (this.mus === M) this.mus = null; M.g.gain.setTargetAtTime(0, this.c.currentTime, .3); setTimeout(() => { for (const s of M.vive) try { s.stop(); } catch { /* mai partita */ } M.g.disconnect(); }, 2200); }
  attiva() { if (this.c.state !== 'running') this.c.resume().catch(() => {}); }
  volume(v) { this.sessione(v); this.vol = v; this.palco.gain.setTargetAtTime(v, this.c.currentTime, .08); }
  uno(n, vol, rate = 1, pan = 0) { if (!this.pronto || vol < .01 || !this.b[n] || this.c.state !== 'running') return; const c = this.c, s = c.createBufferSource(); s.buffer = this.b[n]; s.playbackRate.value = rate; const g = c.createGain(); g.gain.value = Math.min(1.4, vol); let o = s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = lim(pan, -1, 1); o = o.connect(p); } o.connect(this.fuori); s.start(); }
  aggiorna(dt, v, urti, dentro, muto) {
    if (!this.pronto) return; const t = this.c.currentTime; this.spazza(t); const set = (p, x, k = .035) => p.setTargetAtTime(x, t, k); set(this.master.gain, muto ? 0 : this.vol, .08); set(this.fuori.frequency, dentro ? 2400 : 11000, .1);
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
