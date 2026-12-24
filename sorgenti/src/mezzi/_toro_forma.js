// Le forme di Toro: attrezzi per lamiere continue (aperture con gli angoli tondi, spessori, ammaccature) e le curve di cabina, cofano e parafanghi.
import { V, lim, mix, sm, curvaPunti, morbida, ruota, versoY, TIPO } from '../attrezzi.js';
import { rum } from '../rumore.js';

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
/** Spuntone forgiato, saldato su una flangia: come M.punta ma con un terzo dei triangoli. */
export const spuntone = (M, p, d, r, l) => M.tornio([[r * 1.45, -.004], [r * 1.35, r * .25], [r * .95, r * .45], [r * .50, l * .62], [.0003, l]], 6, p, V.n(d));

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
export const F_PARABREZZA = { a: [.070, 2.42], b: [1.880, 2.374], r: [.13, .05], n: [7, 2] }, F_PORTA = { a: [2.88, 6.05], b: [1.878, 2.358], r: [.19, .065], n: [7, 2] }, F_DIETRO = { a: [8.86, 11.14], b: [1.955, 2.275], r: [.17, .06], n: [7, 2] };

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

// ------------------------------------------------------------------ corna
/** Corno vero: bocca larga con gli anelli di crescita, osso screpolato, punta nera e lucida. K = punti, r0 = raggio alla bocca */
export function corno(M, K, r0, seg = 16) {
  const C = morbida(K, 8), n = C.length - 1, L = [0], A = []; for (let i = 1; i <= n; i++) L.push(L[i - 1] + V.l(V.sub(C[i], C[i - 1]))); let su = [0, 1, 0];
  for (let i = 0; i <= n; i++) { const t = V.n(V.sub(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)])), u = V.n(V.x(su, t)), v = V.x(t, u); su = v; A.push([u, v]); }
  const at = t => { const s = t * L[n]; let k = 1; while (k < n && L[k] < s) k++; const f = lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1); return [V.mix(C[k - 1], C[k], f), V.n(V.mix(A[k - 1][0], A[k][0], f)), V.n(V.mix(A[k - 1][1], A[k][1], f))]; };
  // anelli fitti alla base, poi sempre più radi e lisci; ogni voce: [posizione, rilievo, quanto è scuro]
  const Q = [[0, .03, .6]]; let t = .012, p = .027; while (t + p < .43) { const k = (1 - t / .48) * (.75 + .45 * rum(t * 60, 3)), e = p * (1 + .25 * Math.sin(t * 97)); Q.push([t, -.026 * k, .62], [t + e * .30, .018 * k, 1], [t + e * .75, .012 * k, .95]); t += e; p *= 1.08; } for (const x of [.44, .50, .56, .62, .68, .74, .80, .86, .91, .95, .98, 1]) Q.push([x, 0, 1]);
  const S = [.36, .285, .19], O = [.62, .53, .40], B = [.33, .245, .155], N = [.040, .032, .028], c0 = M.col, m0 = M.mm;
  const id = Q.map(([t, r, k]) => { const [c, u, v] = at(t), q = r0 * (Math.pow(1 - t, .49) * .985 + .010) * (1 + r); return Array.from({ length: seg + 1 }, (_, i) => {
    const a = i / seg * 6.28318, z = sm(.03, .20, t), w = q * (1 + z * (.035 * Math.cos(2 * a + 1 + t * 5) + .012 * Math.sin(3 * a + t * 23) * (1 - t))), d = V.add(V.per(u, Math.cos(a)), v, Math.sin(a) * (1 - .07 * z)), g = k * (.90 + .16 * rum(t * 14, Math.cos(a) * 2 + 5) + .07 * Math.sin(a * 5 + t * 6));
    M.col = V.per(V.mix(V.mix(V.mix(S, O, sm(0, .30, t)), B, sm(.68, .85, t + .03 * Math.sin(a * 2))), N, sm(.82, .93, t + .02 * Math.sin(a + 2))), g); M.mm = [mix(.60, .26, sm(.70, .92, t)), 0, .3, TIPO.OSSO]; return M.vert(V.add(c, d, w), V.n(d)); }); });
  M.col = c0; M.mm = m0; for (let j = 0; j < Q.length - 1; j++) for (let i = 0; i < seg; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], d = id[j + 1][i]; M.tri(a, b, c); M.tri(a, c, d); }
}

// ------------------------------------------------------------------ cranio di toro forgiato: lamiere verniciate color osso, saldate e chiodate
const ZK = [0, .08, .20, .34, .46, .60, .78, .90, 1], tab = (Y, t) => curvaPunti(ZK.map((z, i) => [z, Y[i]]), t), YC = [.09, .185, .225, .205, .165, .135, .112, .075, .01];
// spigoli della sezione, dal sopracciglio alla mandibola: mezza larghezza e altezza
const SPIG = [[[.18, .245, .225, .150, .128, .112, .100, .110, .075], [.06, .135, .165, .150, .118, .085, .058, .038, -.01]], [[.21, .285, .315, .332, .240, .168, .142, .147, .095], [.00, .060, .100, .085, .030, -.002, -.015, -.020, -.04]], [[.16, .225, .245, .245, .215, .165, .130, .135, .085], [-.05, -.10, -.12, -.13, -.15, -.15, -.13, -.11, -.08]]];
const spigoli = SPIG.map(S => ricorda(z => [tab(S[0], z), tab(S[1], z), z])), spig = (k, z) => spigoli[k](z), cresta = ricorda(z => tab(YC, z));
/** Il muso guarda +Z, la fronte +Y. c = nuca, rot, s = scala (1 = lungo un metro) */
export function cranio(M, c, rot, s, OSSO = [.58, .50, .38]) {
  const fronte = (z, x) => { const [w, y] = spig(0, z), a = Math.abs(x); return [w * x, mix(cresta(z), y, Math.pow(a, 1.5)), z]; }, orbita = (z, h) => V.mix(spig(1, z), spig(0, z), h), guancia = (z, h) => V.mix(spig(2, z), spig(1, z), h);
  const OCC = { a: [.252, .432], b: [.08, .92], r: [.084, .38], n: [1, 1] }, NARI = { a: [.70, .945], b: [-.62, .62], r: [.10, .44], n: [2, 1] }, ombra = k => (a, b, p, q) => V.per(q, 1 - .6 * k(a, b)), ACC = [.13, .12, .11];
  M.con(c, rot, s, () => {
    M.vernice(OSSO, .28, .5); pelle(M, fronte, [0, .05, .12, .20, .28, .36, .45, .55, .62], [-1, -.72, -.4, 0, .4, .72, 1], { col: ombra((z, x) => sm(.8, 1, Math.abs(x)) * .5) }); cornice(M, fronte, [.62, 1, -1, 1], NARI, { nj: 2 });
    M.gomma(.008, 1); fascia(M, fronte, giro(NARI), 0, -.07, -1); M.poli([[-.09, -.01, .68], [.09, -.01, .68], [.09, -.05, .97], [-.09, -.05, .97]], [0, 1, 0]); for (const q of [[[.03, .55], [.10, .40], [.13, .52], [.23, .36], [.26, .40]], [[.30, -.30], [.37, -.16], [.40, -.26], [.52, -.12]]]) fuga(M, fronte, q, .008, .003, 1);
    ambo(M, () => {
      M.vernice(OSSO, .30, .5); pelle(M, orbita, [0, .07, .14, .20], [0, .5, 1], { gira: true }); cornice(M, orbita, [.20, .50, 0, 1], OCC, { gira: true, nj: 1 }); pelle(M, orbita, [.50, .60, .70, .80, .90, 1], [0, .5, 1], { gira: true }); pelle(M, guancia, [0, .10, .20, .34, .46, .60, .75, .90, 1], [0, .5, 1], { gira: true, col: ombra((z, h) => sm(.6, 0, h)) });
      // orbite: buche nere con un anello di tubo attorno e dentro un occhio di vetro, che si accende con i fari
      const e = orbita(.342, .5), n = V.per(nor(orbita, .342, .5), -1), q = V.add(e, n, -.085), w = V.n(V.sub(spig(1, .342), spig(0, .342))), giu = [0, 0, 1]; M.gomma(.004, 1); fascia(M, orbita, giro(OCC), 0, .085, -1); M.poli([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => V.add(V.add(q, w, a * .09), giu, b * .10)), n);
      M.mat([1.05, .15, 0], .22, .1, 0, TIPO.FARO); M.tornio([[.054, 0], [.047, .022], [.028, .036], [.0003, .041]], 10, V.add(e, n, -.066), n); M.ferro(.45, ACC); orlo(M, orbita, giro(OCC), .013, 4);
      M.vernice(OSSO, .20, .45); M.piastra([[.115, -.052], [-.092, .030], [-.112, -.065], [.055, -.150]], .024, V.add(e, n, .026), w, giu, { smusso: .008 }); M.ferro(.4, ACC); for (const [a, b] of [[.045, -.115], [-.085, -.045]]) dado(M, V.add(V.add(V.add(e, n, .038), w, a), giu, b), n, .013);
      M.vernice(OSSO, .35, .45); M.scatola([.050, .055, .975], [.030, .020, .075], .012, ruota(.45, -.25, .2)); M.osso([.60, .50, .34], .5); for (let k = 0; k < 4; k++) { const z = .60 + k * .072, p = spig(2, z); M.scatola([p[0] * .97, p[1] - .012, z], [.018, .036, .028], .008); }
      M.ferro(.45, ACC); chioda(M, fronte, [[.05, .84], [.13, .88], [.52, .82], [.66, .84]], .014); chioda(M, orbita, [[.56, .45], [.72, .5]], .012, 0, -1);
    });
    // saldatura in mezzo alla fronte, tappo della bocca, fasce di ferro che tengono insieme fronte e muso
    M.vernice(OSSO, .5, .5); M.poli([[-.08, -.012, 1], [.08, -.012, 1], [.10, -.08, 1], [-.10, -.08, 1]], [0, 0, 1]);
    M.ferro(.5, ACC); for (const [z, w] of [[.095, .030], [.605, .026]]) pelle(M, (a, b) => { const x = lim(b, -1, 1), e = Math.abs(b) - 1; return e <= 0 ? fronte(z + a, x) : (e < 1 ? orbita(z + a, 1 - e) : guancia(z + a, 2 - e)).map((v, i) => i ? v : v * Math.sign(b)); }, [-w, w], [-2.8, -2.02, -1.98, -1.02, -.98, -.5, 0, .5, .98, 1.02, 1.98, 2.02, 2.8], { alza: .010, bordo: .012 });
  });
  // anello al naso, appeso per davvero
  const n = V.add(c, V.per(rot([0, .02, .985]), s)), A = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * 6.28318; A.push([n[0] + Math.sin(a) * .115, n[1] - .100 + Math.cos(a) * .115, n[2] + .030 - .035 * Math.cos(a)]); } M.ferro(.25, [.36, .31, .22], .35); M.tubo(A, .018, 6, { aperto: true });
}

// ------------------------------------------------------------------ pezzi leggeri
/** Faro tondo con guscio a bomba: c centro della lente, d direzione, r raggio; rete = griglia di tondino davanti */
export function faro(M, c, d, r, guscio, rete) {
  const n = V.n(d); M.vernice(guscio, .45); M.tornio([[.0003, -r * 1.3], [r * .45, -r * 1.18], [r * .85, -r * .70], [r * 1.05, -r * .05]], 16, c, n); M.cromo(.45); M.tornio([[r * 1.05, -r * .08], [r * 1.15, -r * .02], [r * 1.13, r * .12], [r * .95, r * .06]], 16, c, n);
  const Q = versoY(n); M.mat([.40, .38, .32], .10, .45, 0, TIPO.FARO); M.griglia((i, j) => { const a = i / 16 * 6.28318, [q, h] = [[.97, .04], [.74, .15], [.42, .22], [.0003, .25]][j]; return V.add(c, Q([Math.cos(a) * q * r, h * r, -Math.sin(a) * q * r])); }, 16, 3, { chiusa: true, normale: p => V.n(V.add(n, V.sub(p, c), .8 / r)), colore: (i, j) => [[.10, .095, .085], [.30, .285, .24], [.42, .40, .34], [.55, .52, .44]][j] });
  if (rete) { M.ferro(.6, [.10, .095, .09]); const R = Q; for (const g of [0, 1]) for (const k of [-.45, .45]) { const w = r * k, l = Math.sqrt(r * r * 1.12 - w * w), P = q => { const h = r * (.18 + .20 * (1 - q * q)); return V.add(c, R(g ? [q * l, h, w] : [w, h, q * l])); }; M.tubo([P(-1), P(-.4), P(.4), P(1)], r * .045, 4, { aperto: true }); } }
}
/** Sedile da camion, sfondato: o = centro della seduta, tutto in lamiera curva e cuoio */
export function sedia(M, o, col) {
  const cus = (w, h, d) => (i, j) => { const a = i / 14 * 6.28318, c = Math.cos(a), s = Math.sin(a), k = [.80, 1, 1, .84, .0004][j], y = [-h, -h * .75, h * .55, h, h * .93][j]; return [Math.sign(c) * Math.abs(c) ** .45 * w * k, y, Math.sign(s) * Math.abs(s) ** .45 * d * k]; };
  M.con(o, null, 1, () => { M.stoffa(col, .75); M.griglia(cus(.25, .07, .23), 14, 4, { chiusa: true, gira: true }); M.con([0, .30, -.23], ruota(1.40, 0, 0), 1, () => M.griglia(cus(.25, .055, .27), 14, 4, { chiusa: true, gira: true })); M.ferro(.6); M.scatola([0, -.12, 0], [.20, .055, .19], .02); });
}
/** Tanica: c centro, rot, col. Le nervature sono solo sulla faccia +X, l'altra resta contro il carico */
export const tanica = (M, c, rot, col) => M.con(c, rot, 1, () => { M.vernice(col, .48, .5); M.scatola([0, 0, 0], [.080, .20, .165], .026); for (const g of [-.62, .62]) M.scatola([.080, 0, 0], [.006, .012, .16], .004, ruota(g * 1.35, 0, 0)); M.ferro(.5); for (const z of [-.055, .035]) M.tubo([[0, .19, z - .035], [0, .232, z - .02], [0, .232, z + .04], [0, .19, z + .055]], .008, 4); M.gomma(.03); M.tornio([[.027, 0], [.029, .026], [.0003, .03]], 8, [0, .195, .125], [0, 1, 0]); });

/** Marchio dipinto a mano: un cerchio con le corna sopra. S lamiera (meglio se passata da facce), (a, b) centro, r mezza larghezza in metri, ka = metri per unità di a */
export function marchio(M, S, a, b, r, ka = 1, g = 1) {
  const c = Array.from({ length: 17 }, (_, k) => { const t = k / 16 * 6.28318; return [a + Math.sin(t) * r * .55 / ka, b - r * .42 + Math.cos(t) * r * .55]; }), h = Array.from({ length: 13 }, (_, k) => { const t = k / 6 - 1; return [a + (Math.abs(t) > .8 ? Math.sign(t) * (.98 - (Math.abs(t) - .8) * .5) : t * 1.22) * r / ka, b + r * (.10 + .85 * Math.pow(Math.abs(t), 2.6))]; });
  fuga(M, S, c, r * .20, .005, g); fuga(M, S, h, r * .22, .006, g);
}
