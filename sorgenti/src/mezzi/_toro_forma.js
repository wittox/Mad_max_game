// Le forme di Spazzaneve: attrezzi per lamiere continue (aperture con gli angoli tondi, spessori, ammaccature, tagli con la fiamma) e le curve di cabina, cofano e parafanghi.
import { Modello, V, lim, mix, sm, curvaPunti, morbida, ruota, versoY, TIPO } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';

// ------------------------------------------------------------------ attrezzi per le lamiere
export const seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const passa = (a, b, c, d, t) => a.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
/** Curva che passa per i punti K (u = 0, 1, 2...); oltre le estremità continua specchiata in x: serve ai contorni che attraversano la mezzeria. */
export function cat(K, u) {
  const n = K.length - 1; if (u < 0 || u > n) { const p = cat(K, u < 0 ? -u : 2 * n - u); return [-p[0], p[1]]; }
  const i = Math.min(n - 1, Math.floor(u)); return passa(i ? K[i - 1] : [-K[1][0], K[1][1]], K[i], K[i + 1], i < n - 1 ? K[i + 2] : [-K[n - 1][0], K[n - 1][1]], u - i);
}
/** Come cat ma aperta: oltre le estremità continua dritta. */
export function via(K, u) {
  const n = K.length - 1, q = lim(u, 0, n), i = Math.min(n - 1, Math.floor(q)), pr = (a, b) => a.map((x, k) => 2 * x - b[k]), f = t => passa(i ? K[i - 1] : pr(K[0], K[1]), K[i], K[i + 1], i < n - 1 ? K[i + 2] : pr(K[n], K[n - 1]), t);
  const p = f(q - i); if (u === q) return p; const d = f(q - i + (u < 0 ? .01 : -.01)); return p.map((x, k) => x + (u < 0 ? (d[k] - x) * -u : (x - d[k]) * (u - n)) / .01);
}
/** Ricorda i valori già calcolati di una curva: le normali chiedono sempre gli stessi punti e corpo() va molto più svelto. */
const ricorda = f => { const C = new Map(); return x => { let v = C.get(x); if (v === undefined) C.set(x, v = f(x)); return v; }; };
/** Normale vera di una superficie S(a, b) -> [x, y, z]: guarda verso (d/da) x (d/db). */
export const nor = (S, a, b, e = .004) => V.n(V.x(V.sub(S(a + e, b), S(a - e, b)), V.sub(S(a, b + e), S(a, b - e))));

const punta4 = (M, S, a, b, g, op, c0, m0) => { // un vertice della lamiera, con il suo colore e la sua ruggine
  const p = S(a, b), n = V.per(nor(S, a, b), g); if (op.col) M.col = op.col(a, b, p, c0); if (op.rug) M.mm = [m0[0], m0[1], op.rug(a, b, p, m0[2]), m0[3]];
  return M.vert(op.alza ? V.add(p, n, op.alza) : p, n);
};
/** Lamiera S(a, b) sui valori crescenti A e B. op: gira (faccia opposta), alza (scostamento), bordo (spessore dei bordi), col(a, b, p, colore) e rug(a, b, p, ruggine) */
export function pelle(M, S, A, B, op = {}) {
  const g = op.gira ? -1 : 1, c0 = M.col, m0 = M.mm, id = A.map(a => B.map(b => punta4(M, S, a, b, g, op, c0, m0))); M.col = c0; M.mm = m0;
  for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < B.length - 1; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (g > 0) { M.tri(a, b, c); M.tri(a, c, d); } else { M.tri(a, c, b); M.tri(a, d, c); } }
  if (op.bordo) { const h = (op.alza || 0) * g, R = l => [...l].reverse(); fascia(M, S, [...A.map(a => [a, B[0]]), ...B.slice(1).map(b => [A[A.length - 1], b]), ...R(A).slice(1).map(a => [a, B[B.length - 1]]), ...R(B).slice(1).map(b => [A[0], b])], h, h - op.bordo * g, 1); }
}
/** Lamiera che si vede da tutte e due le parti, spessa sp. */
export const lastra = (M, S, A, B, sp, op = {}) => { pelle(M, S, A, B, { ...op, bordo: sp }); pelle(M, S, A, B, { ...op, gira: !op.gira, alza: sp }); };
/** La stessa lamiera di pelle(S, A, B) ma a faccette, come i suoi triangoli: scritte e fughe ci si appoggiano senza affondare. */
export function facce(S, A, B) {
  const P = A.map(a => B.map(b => S(a, b))), tr = (K, x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1]) i++; return [i, (x - K[i]) / (K[i + 1] - K[i])]; };
  return (a, b) => { const [i, p] = tr(A, a), [j, q] = tr(B, b), [o, u, d, v] = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]; return o.map((x, k) => p > q ? x + p * (u[k] - x) + q * (d[k] - u[k]) : x + q * (v[k] - x) + p * (d[k] - v[k])); };
}
/** Contorno (chiuso, antiorario) di un'apertura con gli angoli tondi: F = { a: [a0, a1], b: [b0, b1], r: [ra, rb], n: [na, nb], strappo }. Rende [a, b, u, v] con u e v sul bordo del quadrato -1..1. */
export function giro(F) {
  const ha = (F.a[1] - F.a[0]) / 2, hb = (F.b[1] - F.b[0]) / 2, ka = F.r[0] / ha, kb = F.r[1] / hb, lato = (n, k) => [-1, -1 + k * .59, ...seq(-1 + k, 1 - k, n), 1 - k * .59], U = lato(F.n[0], ka), W = lato(F.n[1], kb);
  const Q = [...U.map(u => [u, -1]), ...W.map(v => [1, v]), ...U.map(u => [-u, 1]), ...W.map(v => [-1, -v])]; Q.push(Q[0]);
  return Q.map(([u, v]) => {
    let x = Math.abs(u), y = Math.abs(v); if (x > 1 - ka - 1e-9 && y > 1 - kb - 1e-9) { const dx = (x - 1 + ka) / ka, dy = (y - 1 + kb) / kb, l = Math.hypot(dx, dy) || 1; x = 1 - ka + ka * dx / l; y = 1 - kb + kb * dy / l; }
    const s = F.strappo ? F.strappo * rum(u * 7 + v * 3 + 9, v * 8 - u * 2 + 4) : 0; return [F.a[0] + ha + Math.sign(u) * x * ha + s, F.b[0] + hb + Math.sign(v) * y * hb + s, u, v];
  });
}
/** Lamiera fra il rettangolo R = [a0, a1, b0, b1] e l'apertura F (vedi giro). op come pelle, nj = strisce fra bordo e apertura. */
export function cornice(M, S, R, F, op = {}) {
  const G = giro(F), nj = op.nj || 3, g = op.gira ? -1 : 1, c0 = M.col, m0 = M.mm, id = G.map(([a, b, u, v]) => seq(0, 1, nj).map(t => punta4(M, S, mix(a, mix(R[0], R[1], (u + 1) / 2), t), mix(b, mix(R[2], R[3], (v + 1) / 2), t), g, op, c0, m0))); M.col = c0; M.mm = m0;
  for (let i = 0; i < G.length - 1; i++) for (let j = 0; j < nj; j++) { const a = id[i][j], b = id[i][j + 1], c = id[i + 1][j + 1], d = id[i + 1][j]; if (g > 0) { M.tri(a, b, c); M.tri(a, c, d); } else { M.tri(a, c, b); M.tri(a, d, c); } }
}
/** Striscia lungo un contorno, dall'altezza h0 alla h1 sopra la lamiera: è lo spessore che si vede. verso 1 = guarda fuori dal contorno, -1 = dentro l'apertura. */
export function fascia(M, S, C, h0, h1, verso = 1) {
  const n = C.length, chiuso = Math.hypot(C[0][0] - C[n - 1][0], C[0][1] - C[n - 1][1]) < 1e-6, P = C.map(([a, b]) => S(a, b)), N = C.map(([a, b]) => nor(S, a, b)), at = k => chiuso ? P[(k + n - 1) % (n - 1)] : P[lim(k, 0, n - 1)];
  const Q = P.map((_, k) => V.per(V.n(V.x(V.sub(at(k + 1), at(k - 1)), N[k])), verso)), id = P.map((p, k) => [h0, h1].map(h => M.vert(V.add(p, N[k], h), Q[k])));
  for (let k = 0; k < n - 1; k++) { const w = V.p(V.x(V.sub(P[k + 1], P[k]), V.per(N[k], h1 - h0)), Q[k]), [a, d] = id[k], [b, c] = id[k + 1]; if (w > 0) { M.tri(a, b, c); M.tri(a, c, d); } else { M.tri(a, c, b); M.tri(a, d, c); } }
}
/** Tondino o guarnizione che segue un contorno sulla lamiera, a distanza h. */
export const orlo = (M, S, C, r, seg = 5, h = 0) => M.tubo(C.map(([a, b]) => V.add(S(a, b), nor(S, a, b), h)), r, seg, { aperto: true });
/** Fuga scura fra due lamiere (porte, cofani): nastro largo w appoggiato lungo il contorno. */
export function fuga(M, S, C, w = .009, h = .0018, g = 1) {
  const P = C.map(([a, b]) => S(a, b)), n = P.length, id = P.map((p, k) => { const N = V.per(nor(S, ...C[k]), g), q = V.n(V.x(V.sub(P[Math.min(n - 1, k + 1)], P[Math.max(0, k - 1)]), N)); return [-w / 2, w / 2].map(x => M.vert(V.add(V.add(p, q, x), N, h), N)); });
  for (let k = 0; k < n - 1; k++) { const [a, b] = id[k], [d, c] = id[k + 1]; M.tri(a, b, c); M.tri(a, c, d); }
}
/** Lastra che chiude un'apertura F (vetri): dal contorno al centro. */
export function tappo(M, S, F, h = 0, nj = 3) {
  const G = giro(F), ca = (F.a[0] + F.a[1]) / 2, cb = (F.b[0] + F.b[1]) / 2, id = G.map(([a, b]) => seq(0, .9995, nj).map(t => { const p = [mix(a, ca, t), mix(b, cb, t)], n = nor(S, ...p); return M.vert(V.add(S(...p), n, h), n); }));
  for (let i = 0; i < G.length - 1; i++) for (let j = 0; j < nj; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; M.tri(a, b, c); M.tri(a, c, d); }
}
/** Dado o testa di bullone leggera (16 triangoli). */
export function dado(M, p, n, r = .013) {
  const R = versoY(V.n(n)), P = (k, q, h) => V.add(p, R([Math.cos(k * 1.0472) * q, h, Math.sin(k * 1.0472) * q])), su = r * .86, h = r * .9;
  M.poli([0, 1, 2, 3, 4, 5].map(k => P(k, su, h)), R([0, 1, 0])); for (let k = 0; k < 6; k++) M.poli([P(k, r, 0), P(k + 1, r, 0), P(k + 1, su, h), P(k, su, h)], R([Math.cos((k + .5) * 1.0472), .15, Math.sin((k + .5) * 1.0472)]));
}
export const dadi = (M, a, b, n, nn, r = .013) => { for (let k = 0; k < n; k++) dado(M, V.mix(a, b, n > 1 ? k / (n - 1) : .5), nn, r); };
/** Dadi appoggiati su una lamiera S, nei punti [a, b]. */
export const chioda = (M, S, C, r = .010, h = 0, g = 1) => { for (const [a, b] of C) { const n = V.per(nor(S, a, b), g); dado(M, V.add(S(a, b), n, h), n, r); } };
/** Disegna f in un modello a parte, lo taglia con dei piani come farebbe la fiamma e lo riporta in M. piani: [[nx, ny, nz, h], ...], resta solo dove n . p <= h */
export function ritaglia(M, f, piani) {
  const T = new Modello(); f(T); const n0 = T.p.length / 3, W = Array.from({ length: n0 }, (_, i) => [...T.p.slice(i * 3, i * 3 + 3), ...T.n.slice(i * 3, i * 3 + 3), ...T.c.slice(i * 3, i * 3 + 3), ...T.m.slice(i * 4, i * 4 + 4)]);
  let L = []; for (let i = 0; i < T.i.length; i += 3) L.push([T.i[i], T.i[i + 1], T.i[i + 2]]);
  for (const [x, y, z, h] of piani) {
    const D = W.map(v => v[0] * x + v[1] * y + v[2] * z - h), fatti = new Map(), O = [], taglio = (a, b) => { const k = Math.min(a, b) * 1e6 + Math.max(a, b); let q = fatti.get(k); if (q === undefined) { const t = D[a] / (D[a] - D[b]); q = W.push(W[a].map((v, i) => i === 12 ? v : v + (W[b][i] - v) * t)) - 1; fatti.set(k, q); } return q; };
    for (const t of L) { const q = []; t.forEach((a, i) => { const b = t[(i + 1) % 3]; if (D[a] <= 0) q.push(a); if (D[a] <= 0 !== D[b] <= 0) q.push(taglio(a, b)); }); for (let k = 2; k < q.length; k++) O.push([q[0], q[k - 1], q[k]]); } L = O;
  }
  const c0 = M.col, m0 = M.mm, id = new Map(), porta = k => { let q = id.get(k); if (q === undefined) { const v = W[k]; M.col = v.slice(6, 9); M.mm = v.slice(9, 13); id.set(k, q = M.vert(v.slice(0, 3), V.n(v.slice(3, 6)))); } return q; }; for (const [a, b, c] of L) M.tri(porta(a), porta(b), porta(c)); M.col = c0; M.mm = m0;
}
/** Catena pesante appesa lungo i punti, con meno triangoli di M.catena. */
export function catena(M, pt, r = .013, passo = .115, lati = 6) {
  const m = morbida(pt, 8), L = [0]; for (let i = 1; i < m.length; i++) L.push(L[i - 1] + V.l(V.sub(m[i], m[i - 1]))); const T = L[L.length - 1], n = Math.max(1, Math.round(T / (passo * .74))), at = s => { let k = 1; while (k < m.length - 1 && L[k] < s) k++; return V.mix(m[k - 1], m[k], lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1)); };
  for (let k = 0; k < n; k++) {
    const p = at((k + .5) / n * T), R = versoY(V.sub(at((k + 1) / n * T), at(k / n * T))), an = k % 2 ? 1.5708 : 0, w = passo * .27, h = passo * .5 - w, c = [];
    for (let j = 0; j <= lati; j++) { const b = j / lati * 6.28318, x = Math.cos(b) * w, y = Math.sin(b) * w + (Math.sin(b) > .01 ? h : Math.sin(b) < -.01 ? -h : 0); c.push(V.add(p, R([x * Math.cos(an), y, x * Math.sin(an)]))); } M.tubo(c, r, 4, { aperto: true });
  }
}
/** Bidone leggero in piedi, con le nervature e il coperchio incassato (il fondo non si vede e non c'è). */
export const bidone = (M, c, asse, r, l, seg = 18) => { const h = l / 2; M.tornio([[r * 1.02, -h], [r * .97, -h * .37], [r * 1.02, -h * .33], [r * .97, -h * .29], [r * .97, h * .29], [r * 1.02, h * .33], [r * .97, h * .37], [r * 1.0, h - .022], [r * 1.02, h], [r * .95, h], [r * .93, h - .015], [.0003, h - .015]], seg, c, V.n(asse)); };
// ------------------------------------------------------------------ cabina: contorni alla cintura e al tetto, da davanti (0) al centro dietro (10)
export const CINT = 1.86, TETTO = 2.40, FONDO = 1.10;
const KB = [[0, .80], [.40, .755], [.78, .70], [.90, .585], [.945, .36], [.955, 0], [.945, -.28], [.885, -.42], [.76, -.485], [.40, -.505], [0, -.51]];
const KT = [[0, .60], [.36, .57], [.66, .515], [.785, .41], [.822, .22], [.832, -.04], [.822, -.25], [.77, -.37], [.655, -.425], [.34, -.44], [0, -.445]];
const basso = ricorda(u => cat(KB, u)), alto = ricorda(u => cat(KT, u));
/** Da che parte si sta lavorando (1 sinistra, -1 destra): i due lati hanno ammaccature diverse. */
export const lato = { s: 1 };
export const ambo = (M, f) => M.due(s => { lato.s = s; f(s); lato.s = 1; });
const bozzo = (a, b, f, s) => { const q = s + (lato.s < 0 ? 17.3 : 0); return rum(a * f + q, b * f - q) * .7 + rum(a * f * 2.3 - q, b * f * 2.3 + q) * .3; }; // ammaccature
export function cab(u, y) { // la pelle della cabina, dal fondo al gocciolatoio
  const b = basso(u), t = alto(u), l = Math.hypot(b[0], b[1] - .12), dx = b[0] / l, dz = (b[1] - .12) / l; let g = .006 * bozzo(b[0] + b[1], y, 3.1, 7) * Math.min(1, Math.abs(b[0]) * 6);
  if (y >= CINT) { const v = (y - CINT) / (TETTO - CINT); g += .022 * Math.sin(Math.PI * Math.min(1, v)); return [mix(b[0], t[0], v) + dx * g, y, mix(b[1], t[1], v) + dz * g]; }
  const h = (CINT - y) / (CINT - FONDO); g += .030 * Math.sin(Math.PI * Math.pow(h, .75)) - .055 * h * h; if (u > 8 && u < 12) for (const q of [1.30, 1.46, 1.62]) g += .016 * sm(.052, .030, Math.abs(y - q)) * sm(8.2, 8.7, u > 10 ? 20 - u : u);
  return [b[0] + dx * g, y, b[1] + dz * g];
}
export const ALTO = .108; // quanto è bombato il tetto
export function tetto(u, k) { // la calotta del tetto: k 0 bordo, 1 centro
  const t = alto(u), q = Math.pow(1 - Math.pow(1 - lim(k, 0, 1), 2.3), 1 / 2.3), x = mix(t[0], 0, k), z = mix(t[1], .06, k); return [x, TETTO + ALTO * q + .012 * bozzo(x, z, 2.4, 5) * q * Math.min(1, Math.abs(x) * 6), z];
}
/** Aperture della cabina: i due parabrezza, il vano dove andavano le sue portiere (adesso ce ne sono due di altre macchine), il vetro dietro */
export const F_PARABREZZA = { a: [.070, 2.42], b: [1.880, 2.374], r: [.13, .05], n: [7, 2] }, F_VANO = { a: [2.80, 6.32], b: [1.135, 2.372], r: [.16, .05], n: [7, 5] }, F_DIETRO = { a: [8.86, 11.14], b: [1.955, 2.275], r: [.17, .06], n: [7, 2] };

/** Spessore del vano di una porta e battuta interna, larga w: è quella che chiude la fessura quando la portiera non è la sua. Sotto la cintura sta più indietro, perché lì la portiera è più spessa */
export function battuta(M, F, w) {
  const C = giro(F), ca = (F.a[0] + F.a[1]) / 2, cb = (F.b[0] + F.b[1]) / 2, prof = b => mix(.100, .062, sm(CINT - .10, CINT + .06, b)), n = C.map(([a, b]) => nor(cab, a, b)), P = C.map(([a, b], i) => [V.add(cab(a, b), n[i], .002), V.add(cab(a, b), n[i], -prof(b))]), D = C.map(([a, b], i) => { const q = V.sub(cab(ca, cb), P[i][1]), t = V.n(V.add(q, n[i], -V.p(q, n[i]))), k = Math.max(Math.abs(t[1]), Math.abs(t[2])); return V.add(P[i][1], t, w / k); });
  for (let k = 0; k < C.length - 1; k++) { const m = V.mix(P[k][0], P[k + 1][0], .5), c = cab(ca, cb); M.poli([P[k][0], P[k + 1][0], P[k + 1][1], P[k][1]], [0, c[1] - m[1], (c[2] - m[2]) * .8]); M.poli([P[k][1], P[k + 1][1], D[k + 1], D[k]], [1, 0, 0]); M.poli([P[k][1], P[k + 1][1], D[k + 1], D[k]].map(p => V.add(p, n[k], -.004)), [-1, 0, 0]); }
}

// ------------------------------------------------------------------ cofano: s = 0 in basso a sinistra, 1 in mezzo, 2 in basso a destra
const tW = [[.7, .605], [1.5, .565], [2.3, .525], [3.1, .472]], tH = [[.7, 1.888], [1.5, 1.866], [2.3, 1.832], [3.1, 1.783]];
export const cofW = ricorda(z => curvaPunti(tW, z)), cofH = ricorda(z => curvaPunti(tH, z));
export function cofano(z, s, y0 = 1.17, off = 0) {
  const sd = s; let dx = 1; if (s > 1) { s = 2 - s; dx = -1; }
  const w = cofW(z) + off, yT = cofH(z) + off, yS = yT - .23; let x, y; if (s <= .45) { x = w + .010 * Math.sin(Math.PI * Math.max(0, s) / .45); y = mix(y0, yS, s / .45); } else { const a = (s - .45) / .55 * 1.5708; x = w * Math.pow(Math.max(0, Math.cos(a)), .8); y = yS + (yT - yS) * Math.pow(Math.sin(a), .8); }
  const d = .008 * bozzo(z, sd * 1.2, 2.6, 2) * (off ? 0 : 1); return [dx * (x + d * sm(.75, .55, s)), y + d * sm(.5, .7, s), z];
}

// ------------------------------------------------------------------ parafango: a = lungo la ruota, da davanti (0) alla pedana (10); t = 0 contro il cofano, 1 bordo esterno
const KS = [[3.155, 1.03], [3.13, 1.25], [2.98, 1.425], [2.70, 1.50], [2.35, 1.515], [2.02, 1.478], [1.73, 1.37], [1.49, 1.215], [1.27, 1.085], [1.05, 1.02], [.90, 1.0]];
const KO = [[3.03, .955], [2.955, 1.02], [2.81, 1.205], [2.60, 1.332], [2.35, 1.382], [2.10, 1.332], [1.885, 1.20], [1.74, 1.0], [1.60, .895], [1.28, .865], [.90, .865]];
const sopra = ricorda(a => via(KS, a)), fuori = ricorda(a => via(KO, a));
export function parafango(a, t) {
  const c = sopra(a), o = fuori(a), q = lim(t, 0, 1) * 1.5708, e = .74, xi = mix(.545, .60, sm(6, 9, a)), xo = 1.275 - .015 * sm(1.5, 0, a), sx = Math.pow(Math.sin(q), e), h = Math.pow(Math.max(0, Math.cos(q)), e), d = .008 * bozzo(c[0], t, 2.7, 11);
  return [mix(xi, xo, sx), mix(o[1], c[1], h) + d * h + (t > 1 ? (1 - t) * .3 : 0), mix(o[0], c[0], h)];
}

/** Lo stesso parafango rifatto con un bidone da duecento litri: aperto, spianato e piegato sulla riga di quello vecchio. Restano le due nervature e il bordo arrotolato; davanti è tagliato con la fiamma */
export function bidoneSteso(a, t) {
  const q = lim(t, 0, 1), [z, y] = sopra(lim(a, 0, 10) + (a < .6 ? .22 * rum(q * 9, 3.3) : 0)), nerva = [.33, .66].reduce((s, k) => s + .017 * sm(.034, .012, Math.abs(q - k)), 0), d = .012 * bozzo(z, q * 1.4, 3.1, 23);
  return [mix(.535, 1.268, q) + (t > 1 ? (t - 1) * .1 : 0), y + .012 + .022 * Math.sin(q * 3.14159) - .035 * sm(.93, 1, q) + nerva + d, z];
}

// ------------------------------------------------------------------ quarant'anni di sole e di sabbia
/** Disegna f e poi la invecchia: i colori dei donatori si spengono verso il ferro e restano vivi solo a chiazze. op: k quanto si spengono (0..1), luce quanto restano chiari, rug ruggine in più, seme */
export function brucia(M, op, f) {
  const n0 = M.p.length / 3, k = op.k ?? .62, l = op.luce ?? .52, q = op.rug ?? .22, s = op.seme ?? 1; f();
  for (let i = n0; i < M.p.length / 3; i++) {
    const t = M.m[i * 4 + 3]; if (t > .6) continue; // fari, stop e legno restano come sono
    const [x, y, z] = [M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]], c = [M.c[i * 3], M.c[i * 3 + 1], M.c[i * 3 + 2]], g = c[0] * .36 + c[1] * .48 + c[2] * .16, viva = t < .1 ? sm(-.02, .42, rum(x * 1.9 + z * 1.4 + s * 7.1, y * 2.4 - z * .8 + s * 3.3)) : .3;
    const d = V.per(V.mix(c, [g * 1.05, g * .97, g * .87], k * (1 - .7 * viva)), t > .1 && t < .4 ? .5 + l * .5 : l * (1 + .55 * viva)); for (let j = 0; j < 3; j++) M.c[i * 3 + j] = d[j];
    M.m[i * 4 + 2] = t < .4 ? lim(M.m[i * 4 + 2] + q * (1 - .7 * viva), 0, 1) : M.m[i * 4 + 2];
  }
}

// ------------------------------------------------------------------ materiali di questo mondo
export const grafite = (M, rug = .46) => M.vernice([.045, .042, .039], rug, .6), acciaio = (M, rug = .35) => M.ferro(rug, [.19, .18, .165], .5), vecchio = (M, rug = .8) => M.ferro(rug, [.10, .085, .075], .7), lucido = (M, rug = .2) => M.cromo(rug), ottone = (M, rug = .2) => M.mat([.42, .28, .10], .35, .9, rug, TIPO.FERRO);
export const cuoio = (M, k = 1) => M.stoffa([.09 * k, .05 * k, .028 * k], .7), tela = (M, k = 1) => M.stoffa([.22 * k, .17 * k, .11 * k], .95), legno = (M, k = 1) => M.mat([.185 * k, .125 * k, .078 * k], .9, 0, 0, TIPO.OSSO);

// ------------------------------------------------------------------ carichi e attrezzi
/** Corda tesa lungo i punti */
export const corda = (M, pt, r = .011, n = 3) => { M.stoffa([.20, .145, .080], .95); M.tubo(n > 1 ? morbida(pt, n) : pt, r, 4, { aperto: true }); };
/** Giro di corda stretto attorno a un carico: c centro, d asse del carico, r raggio, con il nodo e un capo che pende */
export function legatura(M, c, d, r, op = {}) {
  const R = versoY(d), n = op.n ?? 9, a0 = op.nodo ?? .6, P = Array.from({ length: n + 1 }, (_, k) => { const a = a0 + k / n * 6.28318, q = r * (1 + .05 * Math.sin(k * 2.3)); return V.add(c, R([Math.cos(a) * q, .012 * Math.sin(k * 1.9), Math.sin(a) * q])); }); M.stoffa([.20, .145, .080], .95); M.tubo(P, op.filo ?? .011, 4, { aperto: true });
  M.scatola(P[0], [.020, .018, .020], .006); M.tubo([P[0], V.add(P[0], [.03, -.05, .01]), V.add(P[0], [.022, -.13, .02])], .008, 3, { aperto: true });
}
/** Fascina di legna da a a b, larga r, di n rami, legata con due corde */
export function fascina(M, a, b, r, n, seme) {
  const rd = caso(seme * 131 + 9), d = V.n(V.sub(b, a)), R = versoY(d), L = V.l(V.sub(b, a)); for (let k = 0; k < n; k++) { const q = r * .88 * Math.sqrt((k + .3) / n), t = k * 2.39996 + seme, g = .020 + .017 * rd(), e = rd() * .8 - .4, u = [Math.cos(t) * q, Math.sin(t) * q], P = (h, s) => V.add(a, R([u[0] * s + e * .03 * (s - 1), h, u[1] * s])); legno(M, .55 + .75 * rd()); M.tubo([P(-.10 * rd(), 1.06), P(L * (.35 + .3 * rd()), .97 + .10 * rd()), P(L + .10 * rd(), 1.08)], h => g * (1.1 - .35 * (k % 2 ? h : 1 - h)), 5); }
  for (const h of [.24, .77]) legatura(M, V.mix(a, b, h), d, r * 1.02, { nodo: 1.2 + h * 3 });
}
/** Tanica: c centro, rot, k quanto è chiara. Le nervature sono solo sulla faccia +X, l'altra resta contro il carico */
export const tanica = (M, c, rot, col, s = 1) => M.con(c, rot, s, () => { M.vernice(col, .56, .55); M.scatola([0, 0, 0], [.080, .20, .165], .026); for (const g of [-.62, .62]) M.scatola([.080, 0, 0], [.006, .012, .16], .004, ruota(g * 1.35, 0, 0)); acciaio(M, .5); for (const z of [-.055, .035]) M.tubo([[0, .19, z - .035], [0, .232, z - .02], [0, .232, z + .04], [0, .19, z + .055]], .008, 4); vecchio(M, .5); M.tornio([[.027, 0], [.029, .026], [.0003, .03]], 8, [0, .195, .125], [0, 1, 0]); });
/** Lanterna a petrolio appesa in p: gabbia di fil di ferro, vetro, serbatoio di ottone. Si accende con i fari */
export function lanterna(M, p, s = 1) {
  M.con(p, null, s, () => {
    M.ferro(.5, [.13, .12, .11]); M.tubo([[0, 0, 0], [.055, -.05, 0], [.062, -.13, 0], [.050, -.17, 0]], .0045, 3, { aperto: true }); M.tubo([[0, 0, 0], [-.055, -.05, 0], [-.062, -.13, 0], [-.050, -.17, 0]], .0045, 3, { aperto: true }); M.tornio([[.050, -.115], [.034, -.082], [.020, -.066], [.0003, -.062]], 9, [0, 0, 0], [0, 1, 0]);
    M.mat([.50, .38, .20], .12, .2, 0, TIPO.FARO); M.tornio([[.034, -.210], [.046, -.175], [.044, -.140], [.032, -.112]], 9, [0, 0, 0], [0, 1, 0]); ottone(M, .3); M.tornio([[.0003, -.275], [.058, -.272], [.060, -.232], [.036, -.206]], 9, [0, 0, 0], [0, 1, 0]);
    M.ferro(.5, [.13, .12, .11]); for (let k = 0; k < 3; k++) { const a = k * 2.0944 + .5, c = Math.cos(a) * .056, z = Math.sin(a) * .056; M.tubo([[c, -.235, z], [c * 1.06, -.17, z * 1.06], [c * .85, -.108, z * .85]], .0035, 3, { aperto: true }); }
  });
}
/** Manometro di ottone: c centro, d verso di chi lo guarda, r raggio, a dove punta la lancetta */
export function manometro(M, c, d, r, a) {
  const Q = versoY(d), P = (t, q, h) => V.add(c, Q([Math.sin(t) * q * r, h, -Math.cos(t) * q * r])), n = V.n(d); M.mat([.20, .135, .055], .46, .85, .35, TIPO.FERRO); M.tornio([[r * 1.16, -.012], [r * 1.20, .010], [r * 1.02, .016]], 12, c, d); M.mat([.25, .215, .145], .6, 0, 0, TIPO.GOMMA); M.poli(Array.from({ length: 12 }, (_, k) => P(k / 12 * 6.28318, 1.04, .009)), n);
  M.gomma(.02); for (let k = -4; k <= 4; k++) { const t = k * .55, w = k % 2 ? .035 : .06; M.poli([P(t - w, .70, .0105), P(t + w, .70, .0105), P(t + w * .8, .90, .0105), P(t - w * .8, .90, .0105)], n); } M.mat([.45, .05, .02], .5, 0, 0, TIPO.GOMMA); M.poli([P(a - 1.57, .07, .012), P(a + 1.57, .07, .012), P(a, .80, .012)], n);
}
/** Leva con il pomello: da a alla punta b; t tipo di pomello: 0 palla, 1 dado grosso, 2 pistone */
export function leva(M, a, b, t = 0) {
  acciaio(M, .3); M.tubo([a, b], .0095, 5); const d = V.n(V.sub(b, a)); if (t === 1) { ottone(M, .1); M.tornio([[.0003, -.020], [.027, -.020], [.027, .018], [.0003, .018]], 6, b, d); } else if (t === 2) { lucido(M, .15); M.tornio([[.0003, -.030], [.024, -.030], [.024, .004], [.021, .008], [.024, .012], [.024, .026], [.0003, .028]], 9, b, d); } else { M.mat([.12, .022, .014], .25, 0, 0, TIPO.GOMMA); M.tornio([[.0003, -.028], [.022, -.018], [.030, 0], [.022, .019], [.0003, .028]], 9, b, d); }
}
/** Sedile da camion, sfondato: o = centro della seduta, tutto in lamiera curva e cuoio */
export function sedia(M, o, col) {
  const cus = (w, h, d) => (i, j) => { const a = i / 14 * 6.28318, c = Math.cos(a), s = Math.sin(a), k = [.80, 1, 1, .84, .0004][j], y = [-h, -h * .75, h * .55, h, h * .93][j]; return [Math.sign(c) * Math.abs(c) ** .45 * w * k, y, Math.sign(s) * Math.abs(s) ** .45 * d * k]; };
  M.con(o, null, 1, () => { M.stoffa(col, .75); M.griglia(cus(.25, .07, .23), 14, 4, { chiusa: true, gira: true }); M.con([0, .30, -.23], ruota(1.40, 0, 0), 1, () => M.griglia(cus(.25, .055, .27), 14, 4, { chiusa: true, gira: true })); M.ferro(.6); M.scatola([0, -.12, 0], [.20, .055, .19], .02); });
}
/** Pala da carico: manico di legno lungo l'asse Z (l metri), origine a metà manico, ferro verso -Z, piatta contro una parete a x = 0 */
export function pala(M, l = 1.1) {
  const c0 = M.col, m0 = M.mm, h = l / 2, x = .030; legno(M, 1.3); M.tubo([[x, .008, h], [x, 0, .1], [x, .004, -h]], .0165, 6); M.tubo([[x, -.062, h + .008], [x, .070, h + .008]], .0155, 6);
  M.ferro(.35, [.24, .23, .21], .45); M.tubo([[x, .004, -h + .15], [x, .002, -h - .07]], .022, 6);
  M.ferro(.30, [.31, .295, .27], .4); lastra(M, (a, b) => [x + .034 * a * a - .022 * Math.sin(b * 3.1) + .012 * b, a * (.118 - .016 * b) * Math.sqrt(1 - .82 * Math.max(0, b - .62) ** 2 / .145), -h - .055 - .30 * b], [-1, -.5, 0, .5, 1], [0, .2, .45, .7, .88, 1], .005); M.col = c0; M.mm = m0;
}

/** Ultima passata, su tutti i vertici: niente bianchi che abbagliano e niente arancio vivo. Sopra "tetto" il chiaro di vernici e metalli si schiaccia a k; la ruggine oltre "da" si riduce di rug */
export function spegni(M, tetto = .16, k = .35, rug = .5, da = .4) {
  const { c, m } = M;
  for (let q = 0, j = 0; j < c.length; j += 3, q += 4) { const t = m[q + 3]; if (t > .4) continue; const L = Math.max(c[j], c[j + 1], c[j + 2]); if (L > tetto) { const f = (tetto + (L - tetto) * k) / L; for (let e = 0; e < 3; e++) c[j + e] *= f; } if (m[q + 2] > da) m[q + 2] = da + (m[q + 2] - da) * rug; }
}
