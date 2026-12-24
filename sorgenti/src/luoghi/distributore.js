// Ultima Sosta: la stazione di servizio morta sul rettilineo. Pensilina storta, tre pompe, baracca, insegna con le corna, carro attrezzi, serbatoi.
// In cima ci sono gli attrezzi per costruire in grande con pochi triangoli: li usa anche cava.js.
import { ShapeUtils, Vector2 } from 'three';
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';

// ------------------------------------------------------------------ attrezzi per i luoghi
/** Lamiera vera: f(i, j) -> punto, come in griglia, ma con spessore, bordi e buchi. op: sp spessore, buco(i, j, p) < 0 dove manca (il bordo segue lo zero e viene strappato),
 *  colore(i, j, p), retro(M) sceglie il materiale di dietro, gira, chiusa, nudo: senza il lato dietro, tagli: false senza spessore ai bordi. */
export function foglio(M, f, ni, nj, op = {}) {
  const P = [], N = [], H = [], C = [], T = [], ch = op.chiusa, s = op.gira ? -1 : 1, sp = op.sp ?? .02, nn = ch ? ni : ni + 1, K = (i, j) => (ch ? (i + ni) % ni : lim(i, 0, ni)) * (nj + 1) + lim(j, 0, nj), nuovi = new Map();
  for (let i = 0; i < nn; i++) for (let j = 0; j <= nj; j++) { const p = f(i, j); P.push(p); H.push(op.buco ? op.buco(i, j, p) : 1); C.push(op.colore ? op.colore(i, j, p) : null); }
  for (let i = 0; i < nn; i++) for (let j = 0; j <= nj; j++) N.push(V.per(V.n(V.x(V.sub(P[K(i + 1, j)], P[K(i - 1, j)]), V.sub(P[K(i, j + 1)], P[K(i, j - 1)]))), s));
  const taglio = (a, b) => { const k = Math.min(a, b) * 1e5 + Math.max(a, b); let q = nuovi.get(k); if (q === undefined) { const t = H[a] / (H[a] - H[b]); q = P.length; P.push(V.mix(P[a], P[b], t)); N.push(V.n(V.mix(N[a], N[b], t))); C.push(C[a] && V.mix(C[a], C[b], t)); nuovi.set(k, q); } return q; };
  const tri = (a, b, c) => { const q = []; for (const [x, y] of [[a, b], [b, c], [c, a]]) { if (H[x] > 0) q.push(x); if (H[x] > 0 !== H[y] > 0) q.push(taglio(x, y)); } for (let k = 2; k < q.length; k++) T.push([q[0], q[k - 1], q[k]]); };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = K(i, j), b = K(i + 1, j), c = K(i + 1, j + 1), d = K(i, j + 1), q = (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]; for (const [x, y, z] of q) s > 0 ? tri(x, y, z) : tri(x, z, y); }
  const col = M.col, mm = M.mm, faccia = g => { const id = new Map(), v = k => { let q = id.get(k); if (q === undefined) { if (C[k]) M.col = g > 0 || !op.retro ? C[k] : M.col; q = M.vert(g > 0 ? P[k] : V.add(P[k], N[k], -sp), V.per(N[k], g)); id.set(k, q); } return q; }; for (const [a, b, c] of T) g > 0 ? M.tri(v(a), v(b), v(c)) : M.tri(v(a), v(c), v(b)); };
  faccia(1); if (op.tagli !== false) { M.col = col; const L = new Map(); for (const t of T) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], c = Math.min(a, b) * 1e5 + Math.max(a, b); L.has(c) ? L.delete(c) : L.set(c, [a, b]); } for (const [a, b] of L.values()) if (V.l(V.sub(P[a], P[b])) > .004) M.poli([P[a], P[b], V.add(P[b], N[b], -sp), V.add(P[a], N[a], -sp)], V.x(V.sub(P[b], P[a]), N[a])); }
  if (!op.nudo) { if (op.retro) op.retro(M); faccia(-1); } M.col = col; M.mm = mm;
}
/** Lamiera grecata a spigoli vivi, fatta di n falde: tratti(k) -> elenco di pezzi [v0, v1] che esistono in quella falda (null: manca); punto(u, v, h, k) con h = 1 in cima all'onda. op: nv, sotto(M) materiale del lato di sotto, onda */
export function grecata(M, n, tratti, punto, op = {}) {
  const O = op.onda || [[0, 0], [1, 1], [2, 0]], per = O.length - 1, col = M.col, mm = M.mm;
  for (const g of op.sotto ? [1, -1] : [1]) { if (g < 0) op.sotto(M); for (let k = 0; k < n; k++) { const q = Math.floor(k / per) * O[per][0], a = O[k % per], b = O[k % per + 1]; for (const [v0, v1] of tratti(k) || []) M.griglia((i, j) => { const o = i ? b : a, v = mix(v0, v1, j / (op.nv || 1)); return punto(q + o[0], v, o[1], k); }, 1, op.nv || 1, { gira: (g < 0) !== !!op.gira, alza: g < 0 ? .015 : 0 }); } } M.col = col; M.mm = mm;
}
/** Barra a spigoli vivi fra a e b: w larga, h alta verso "su". tappi: chiude le estremità. */
export function trave(M, a, b, w, h, su = [0, 1, 0], tappi = true) {
  const t = V.n(V.sub(b, a)), u = V.n(V.x(Math.abs(V.p(su, t)) > .98 ? [t[1], t[2], t[0]] : su, t)), v = V.x(t, u), q = (p, x, y) => V.add(V.add(p, u, x * w / 2), v, y * h / 2), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const [x, y] = S[k], [z, r] = S[(k + 1) % 4]; M.poli([q(a, x, y), q(a, z, r), q(b, z, r), q(b, x, y)], V.add(V.per(u, x + z), v, y + r)); }
  if (tappi) for (const [p, g] of [[a, -1], [b, 1]]) M.poli(S.map(([x, y]) => q(p, x, y)), V.per(t, g));
}
/** Trave a doppia T */
export function putrella(M, a, b, w, h, su = [0, 1, 0], sp = .025) { const t = V.n(V.sub(b, a)), v = V.x(t, V.n(V.x(su, t))); for (const k of [-1, 1]) trave(M, V.add(a, v, k * (h - sp) / 2), V.add(b, v, k * (h - sp) / 2), w, sp, su); trave(M, a, b, sp, h - sp * 2, su, false); }
/** Tubo dritto senza tappi, 8 triangoli */
export const asta = (M, a, b, r = .05, seg = 4) => M.tubo([a, b], r, seg, { aperto: true });
/** Cavo che pende di "cala" metri fra due punti */
export const fune = (M, a, b, cala = .5, r = .03, n = 6) => M.tubo(Array.from({ length: n + 1 }, (_, k) => V.add(V.mix(a, b, k / n), [0, -4 * cala * k / n * (1 - k / n), 0])), r, 4, { aperto: true });
/** Dado grosso visto da lontano: 13 triangoli */
export function dado(M, p, n, r = .03, lati = 5) { const R = versoY(n), q = (k, s, h) => V.add(p, R([Math.cos(k / lati * 6.28318) * r * s, h, Math.sin(k / lati * 6.28318) * r * s])); M.poli(Array.from({ length: lati }, (_, k) => q(k, .92, r * .8)), n); for (let k = 0; k < lati; k++) M.poli([q(k, 1.05, -.01), q(k + 1, 1.05, -.01), q(k + 1, .92, r * .8), q(k, .92, r * .8)], R([Math.cos((k + .5) / lati * 6.28318), 0, Math.sin((k + .5) / lati * 6.28318)])); }
export const dadi = (M, a, b, n, nn, r = .03) => { for (let k = 0; k < n; k++) dado(M, V.mix(a, b, n > 1 ? k / (n - 1) : .5), nn, r); };
/** Pneumatico: c centro, asse, r raggio, b mezza larghezza. op: seg, da e a (solo un arco, per quelli mezzi sepolti), molle: quanto si affloscia in basso, coperto: sta in mezzo a una pila, il buco non si vede */
export function pneumatico(M, c, asse, r = .42, b = .13, op = {}) {
  const seg = op.seg ?? 14, R = versoY(asse), pr = [[.56, -.60], [.76, -1], [.95, -.86], [1, 0], [.95, .86], [.76, 1], [.56, .60]].slice(...op.coperto ? [1, 6] : [0, 7]), a0 = op.da ?? 0, a1 = op.a ?? 6.28318, tutto = op.da === undefined, nero = op.nero ?? .036; M.mat([nero, nero * .95, nero * .88], .92, 0, 0, TIPO.OSSO);
  M.griglia((i, j) => { const a = mix(a0, a1, i / seg), [q, h] = pr[j], k = r * q * (q > .9 && i % 2 ? .972 : 1), p = V.add(c, R([Math.cos(a) * k, h * b, Math.sin(a) * k])); if (op.molle) p[1] = Math.max(p[1], c[1] - r * (1 - op.molle)); return p; }, seg, pr.length - 1, { chiusa: tutto, gira: true });
}
/** Fusto da 200 litri: op: seg, aperto (si vede dentro), base: false se appoggia per terra, ammacca (0..1), seme */
export function bidone(M, c, asse, r = .29, l = .88, op = {}) {
  const h = l / 2, seg = op.seg ?? 11, R = versoY(asse), k = op.ammacca ?? .5, s = op.seme ?? c[0] * 3 + c[2], pr = [[.97, -h], [1, -h + .02], [1, -h * .37], [1.045, -h * .32], [1, -h * .27], [1, h * .27], [1.045, h * .32], [1, h * .37], [1, h - .02], [.97, h]], P = (a, q, y) => { const e = r * q * (1 - k * .16 * Math.max(0, rum(Math.cos(a) * 1.1 + s, Math.sin(a) * 1.1 + y * 2.1) - .12)); return V.add(c, R([Math.cos(a) * e, y, Math.sin(a) * e])); };
  M.griglia((i, j) => P(i / seg * 6.28318, ...pr[j]), seg, 9, { chiusa: true, gira: true }); const giro = (q, y) => Array.from({ length: seg }, (_, i) => P(i / seg * 6.28318, q, y));
  if (op.aperto) { const mm = M.mm, col = M.col; M.ferro(.95, [.05, .035, .025]); M.griglia((i, j) => P(i / seg * 6.28318, .95, h - j * l * .45), seg, 1, { chiusa: true, gira: true }); M.poli(giro(.95, h - l * .45), R([0, 1, 0])); M.mm = mm; M.col = col; } else M.poli(giro(.95, h - .025), R([0, 1, 0])); if (op.base) M.poli(giro(.95, -h + .025), R([0, -1, 0]));
}
const ICO = (() => { const t = 1.618, p = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.n), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], q = [...p], m = new Map(), g = [], me = (a, b) => { const k = Math.min(a, b) * 99 + Math.max(a, b); if (!m.has(k)) { m.set(k, q.length); q.push(V.n(V.add(q[a], q[b]))); } return m.get(k); }; for (const [a, b, c] of f) { const x = me(a, b), y = me(b, c), z = me(c, a); g.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } return [{ p, f }, { p: q, f: g }]; })();
/** Sasso spaccato: facce piane tagliate a caso. k = [x, y, z] proporzioni; op.fine: 80 facce invece di 20; op.colori: [chiaro, scuro] */
export function sasso(M, c, r, seme, k = [1, .75, 1], op = {}) {
  const rd = caso(seme * 977 + 13), D = ICO[op.fine ? 1 : 0], R = ruota(rd() * .7, rd() * 6.28, rd() * .5), piani = Array.from({ length: op.fine ? 11 : 7 }, () => [V.n([rd() - .5, rd() - .5, rd() - .5]), .60 + .36 * rd()]), col = M.col;
  const P = D.p.map(d => { let q = 1.12; for (const [n, h] of piani) { const x = V.p(d, n); if (x > .08) q = Math.min(q, h / x); } const p = R(V.per(d, q * r)); return [c[0] + p[0] * k[0], c[1] + p[1] * k[1], c[2] + p[2] * k[2]]; }), N = P.map(() => [0, 0, 0]), F = D.f.map(([a, b, e]) => { const n = V.x(V.sub(P[b], P[a]), V.sub(P[e], P[a])); for (const x of [a, b, e]) N[x] = V.add(N[x], n); return V.n(n); });
  D.f.forEach((f, i) => { const g = .86 + .28 * rd(); M.col = V.per(col, g); const v = f.map(a => M.vert(P[a], V.n(V.add(V.per(F[i], 1.6), V.n(N[a]))))); M.tri(...v); }); M.col = col;
}
/** Sagoma di lamiera ritagliata senza smussi (contorno anche concavo, visto da fuori in verso antiorario), nello spazio o + u*U + v*W, verso U x W. op: buchi, retro: false senza il dietro */
export function ritaglio(M, C, sp, o, U, W, op = {}) {
  U = V.n(U); W = V.n(W); const N = V.n(V.x(U, W)), area = c => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), or = (c, g) => (area(c) > 0) === g ? c : [...c].reverse(), B = [or(C, true), ...(op.buchi || []).map(b => or(b, false))], v2 = c => c.map(p => new Vector2(p[0], p[1])), D = B.flat(), P = (p, h) => V.add(V.add(V.add(o, U, p[0]), W, p[1]), N, h);
  const T = ShapeUtils.triangulateShape(v2(B[0]), B.slice(1).map(v2)); for (const g of op.retro === false ? [1] : [1, -1]) { const id = D.map(p => M.vert(P(p, g * sp / 2), V.per(N, g))); for (const t of T) (area(t.map(k => D[k])) > 0) === g > 0 ? M.tri(id[t[0]], id[t[1]], id[t[2]]) : M.tri(id[t[0]], id[t[2]], id[t[1]]); }
  for (const c of B) c.forEach((p, i) => { const q = c[(i + 1) % c.length]; M.poli([P(p, -sp / 2), P(q, -sp / 2), P(q, sp / 2), P(p, sp / 2)], V.add(V.per(U, q[1] - p[1]), W, p[0] - q[0])); });
}
// lettere squadrate da fabbro: alte 6, larghe 4, il primo contorno è il bordo, gli altri i buchi
const O_ = [[.9, 0], [3.1, 0], [4, .9], [4, 5.1], [3.1, 6], [.9, 6], [0, 5.1], [0, .9]], o_ = [[1.2, 1.4], [1.2, 4.6], [1.5, 4.9], [2.5, 4.9], [2.8, 4.6], [2.8, 1.4], [2.5, 1.1], [1.5, 1.1]];
const FONT = {
  A: [[[0, 0], [1.2, 0], [1.2, 1.4], [2.8, 1.4], [2.8, 0], [4, 0], [4, 5], [3, 6], [1, 6], [0, 5]], [[1.2, 2.5], [2.8, 2.5], [2.8, 4.5], [2.4, 4.9], [1.6, 4.9], [1.2, 4.5]]],
  B: [[[0, 0], [3.2, 0], [4, .8], [4, 2.6], [3.5, 3.1], [4, 3.6], [4, 5.2], [3.2, 6], [0, 6]], [[1.2, 1.1], [2.8, 1.1], [2.8, 2.5], [1.2, 2.5]], [[1.2, 3.6], [2.8, 3.6], [2.8, 4.9], [1.2, 4.9]]],
  C: [[[.9, 0], [4, 0], [4, 1.15], [1.5, 1.15], [1.2, 1.45], [1.2, 4.55], [1.5, 4.85], [4, 4.85], [4, 6], [.9, 6], [0, 5.1], [0, .9]]], V: [[[1.4, 0], [2.6, 0], [4, 6], [2.75, 6], [2, 2.2], [1.25, 6], [0, 6]]],
  E: [[[0, 0], [4, 0], [4, 1.15], [1.2, 1.15], [1.2, 2.45], [3.4, 2.45], [3.4, 3.55], [1.2, 3.55], [1.2, 4.85], [4, 4.85], [4, 6], [0, 6]]],
  G: [[[.9, 0], [4, 0], [4, 3.3], [2.1, 3.3], [2.1, 2.2], [2.8, 2.2], [2.8, 1.1], [1.5, 1.1], [1.2, 1.4], [1.2, 4.6], [1.5, 4.9], [4, 4.9], [4, 6], [.9, 6], [0, 5.1], [0, .9]]],
  I: [[[0, 0], [1.25, 0], [1.25, 6], [0, 6]]], L: [[[0, 0], [3.8, 0], [3.8, 1.15], [1.2, 1.15], [1.2, 6], [0, 6]]], T: [[[1.4, 0], [2.6, 0], [2.6, 4.85], [4, 4.85], [4, 6], [0, 6], [0, 4.85], [1.4, 4.85]]],
  M: [[[0, 0], [1.1, 0], [1.1, 3.9], [2.3, 1.9], [3.5, 3.9], [3.5, 0], [4.6, 0], [4.6, 6], [3.5, 6], [2.3, 3.9], [1.1, 6], [0, 6]]], N: [[[0, 0], [1.15, 0], [1.15, 3.8], [2.85, 0], [4, 0], [4, 6], [2.85, 6], [2.85, 2.2], [1.15, 6], [0, 6]]], O: [O_, o_],
  P: [[[0, 0], [1.2, 0], [1.2, 2.2], [3.2, 2.2], [4, 3], [4, 5.2], [3.2, 6], [0, 6]], [[1.2, 3.3], [2.8, 3.3], [2.8, 4.9], [1.2, 4.9]]], R: [[[0, 0], [1.2, 0], [1.2, 2.2], [1.7, 2.2], [2.75, 0], [4, 0], [2.95, 2.25], [4, 3.1], [4, 5.2], [3.2, 6], [0, 6]], [[1.2, 3.3], [2.8, 3.3], [2.8, 4.9], [1.2, 4.9]]],
  S: [[[0, 0], [3.1, 0], [4, .9], [4, 2.7], [3.1, 3.55], [1.2, 3.55], [1.2, 4.85], [4, 4.85], [4, 6], [.9, 6], [0, 5.1], [0, 3.3], [.9, 2.45], [2.8, 2.45], [2.8, 1.15], [0, 1.15]]],
  U: [[[.9, 0], [3.1, 0], [4, .9], [4, 6], [2.8, 6], [2.8, 1.4], [2.5, 1.1], [1.5, 1.1], [1.2, 1.4], [1.2, 6], [0, 6], [0, .9]]], Z: [[[0, 0], [4, 0], [4, 1.15], [1.6, 1.15], [4, 4.95], [4, 6], [0, 6], [0, 4.85], [2.4, 4.85], [0, 1.05]]],
};
/** Lettere di lamiera alte h, centrate in o. passo = distanza fra le lettere (in altezze); ogni(k, lettera) può rispondere null (caduta) o { giu, storta, avanti } */
export function scritta(M, testo, o, U, W, h, op = {}) {
  const s = h / 6, sp = op.sp ?? h * .09, L = [...testo], w = L.map(c => c === ' ' ? 2 : Math.max(...FONT[c][0].map(p => p[0]))), tot = w.reduce((a, b) => a + b, 0) + (L.length - 1) * (op.aria ?? 1); let x = -tot / 2;
  L.forEach((c, k) => { const q = op.ogni ? op.ogni(k, c) : {}, m = x + w[k] / 2; x += w[k] + (op.aria ?? 1); if (!q || c === ' ') return; const a = q.storta || 0, ca = Math.cos(a), sa = Math.sin(a), t = v => v.map(([u, z]) => { u -= w[k] / 2; z -= 3; return [(m + u * ca - z * sa) * s, (z * ca + u * sa - (q.giu || 0)) * s]; }), F = FONT[c].map(t); ritaglio(M, F[0], sp, V.add(o, V.n(V.x(U, W)), q.avanti || 0), U, W, { buchi: F.slice(1), retro: op.retro }); });
}

// ------------------------------------------------------------------ colori della stazione
const CREMA = [.50, .43, .31], ACQUA = [.075, .215, .205], ROSSO = [.34, .050, .028], GIALLO = [.48, .27, .055], LEGNO = [.17, .105, .062];
const cemento = (M, c = [.30, .265, .225]) => M.mat(c, .92, 0, 0, TIPO.OSSO), legno = (M, c = LEGNO) => M.mat(c, .9, 0, 0, TIPO.OSSO);

// ------------------------------------------------------------------ pensilina
const PX = 9.6, PZ = 4.9, PR = 2, LX = 2 * (PX - PR), LZ = 2 * (PZ - PR), LC = PR * Math.PI / 2;
/** Quota del bordo basso: pende verso sinistra (-X), dove l'ala ha ceduto. Sopra il mezzo resta oltre i 6 metri. */
const quota = (x, z) => 6.42 + .070 * x + .035 * z - .145 * Math.max(0, -x - 6.4) ** 2 * (1 - .055 * z) + .035 * Math.max(0, x - 7.4) ** 2;
/** Contorno arrotondato: s metri partendo dall'angolo davanti a sinistra -> [x, z, nx, nz] */
const giro = s => { for (let k = 0; ; k = (k + 1) % 4) { const l = k % 2 ? LZ : LX, d = [[1, 0], [0, -1], [-1, 0], [0, 1]][k], n = [[0, 1], [1, 0], [0, -1], [-1, 0]][k], m = k % 2 ? PX : PZ; if (s <= l) return [n[0] * m + d[0] * (s - l / 2), n[1] * m + d[1] * (s - l / 2), ...n]; s -= l; if (s <= LC) { const a = s / PR, c = Math.cos(a), e = Math.sin(a), q = [n[0] * c + d[0] * e, n[1] * c + d[1] * e]; return [d[0] * l / 2 + n[0] * (m - PR) + q[0] * PR, d[1] * l / 2 + n[1] * (m - PR) + q[1] * PR, ...q]; } s -= LC; } };
/** Tutto ciò che sta sulla pensilina si costruisce dritto (x, altezza dal bordo, z) e poi si piega con lei. */
const piega = f => { let u = [0, 0, 0]; const e = .05, g = () => [(quota(u[0] + e, u[2]) - quota(u[0] - e, u[2])) / e / 2, (quota(u[0], u[2] + e) - quota(u[0], u[2] - e)) / e / 2]; return M => { M.tr = { p: p => { u = p; const [a, b] = g(); return [p[0] - a * p[1], quota(p[0], p[2]) + p[1], p[2] - b * p[1]]; }, n: n => { const [a, b] = g(); return V.n([n[0] - a * n[1], n[1] + a * n[0] + b * n[2], n[2] - b * n[1]]); } }; f(M); M.tr = null; }; };

const pensilina = piega(M => {
  const r = caso(41), pieni = [], zmax = x => PZ - PR + Math.sqrt(Math.max(0, PR * PR - Math.max(0, Math.abs(x) - PX + PR) ** 2)) - .12;
  // fascia: pannelli bombati a due colori, ognuno ammaccato a modo suo; qualcuno manca, uno penzola
  for (let k = 0, s = 0; k < 4; k++) { const n = k % 2 ? 3 : 7, l = (k % 2 ? LZ : LX) / n; for (let i = 0; i < n; i++) { pieni.push([s, s + l, 3]); s += l; } pieni.push([s, s + LC, 6]); s += LC; }
  const pr = [[.09, -.17], [.01, -.03], [.015, 0], [.33, .035], [.345, .06], [.43, .06], [.445, .035], [.95, .0], [.985, -.03], [.96, -.17]], col = [ACQUA, ACQUA, ACQUA, ACQUA, CREMA, CREMA, CREMA, CREMA, CREMA, CREMA], via = new Set([4, 9, 17]), pende = 21;
  pieni.forEach(([a, b, n], q) => {
    if (via.has(q)) return; const g = r() * 9, am = .02 + .05 * r(), f = (i, j) => { const t = i / n, [x, z, nx, nz] = giro(mix(a + .012, b - .012, t)), [h, o] = pr[j], d = o + am * rum(t * 2.3 + g, h * 1.7 + q) + .03 * (r() - .5) * (j > 1 && j < 8) - (i === 0 || i === n ? .012 : 0); return [x + nx * d, h + .02 * rum(t * 2 + g, 3), z + nz * d]; };
    M.vernice(CREMA, .30 + .22 * r()); const P0 = f(n, 8), giu = q === pende ? p => { const x = p[0] - P0[0], y = p[1] - P0[1], z = p[2] - P0[2], c = Math.cos(.55), e = Math.sin(.55), l = Math.hypot(x, z); return [P0[0] + x * (l * c + y * e) / (l || 1), P0[1] + y * c - l * e, P0[2] + z * (l * c + y * e) / (l || 1) + .04]; } : p => p;
    M.griglia((i, j) => giu(f(i, j)), n, 9, { colore: (i, j) => col[j] }); M.vernice([.21, .15, .105], .7); if (q !== pende) M.griglia((i, j) => { const [x, z, nx, nz] = giro(mix(a, b, i / n)); return [x - nx * .035, .03 + j * .92, z - nz * .035]; }, n, 1, { gira: true });
  });
  // telaio dietro la fascia, dove si vede
  M.ferro(.75, [.15, .13, .115]); for (const [a, b] of [...via].map(q => pieni[q])) for (const h of [.16, .82]) { const p = giro(a - .1), q = giro(b + .1); trave(M, [p[0] - p[2] * .12, h, p[1] - p[3] * .12], [q[0] - q[2] * .12, h, q[1] - q[3] * .12], .06, .10, [0, 1, 0], false); }
  // copertura grecata: moduli di quattro falde, alcuni volati via, altri arricciati dal vento
  const passo = .235, nf = Math.floor(2 * (PX - .15) / passo), stato = Array.from({ length: Math.ceil(nf / 4) }, () => [r(), r(), r()]); stato[4][0] = stato[9][0] = stato[13][0] = .01; stato[6][0] = stato[16][0] = .99;
  M.vernice([.33, .30, .255], .62); grecata(M, nf, k => { const m = stato[k >> 2], z = zmax(-PX + .15 + (k + .5) * passo); return m[0] < .10 ? null : m[0] > .95 ? [[-z, z * (.05 + .5 * m[1])]] : [[-z, z]]; }, (u, v, h, k) => { const m = stato[k >> 2], ar = m[0] > .95 ? Math.max(0, v + 1.5) ** 2 * .055 : m[0] > .86 ? Math.max(0, v - 2.6) ** 2 * .14 : 0; return [-PX + .15 + u * passo, .90 + h * .06 + ar + m[2] * .02, v]; }, { nv: 3, gira: true, sotto: Q => Q.vernice([.22, .195, .165], .55) });
  // ossatura: due travi lunghe a doppia T, travetti, controsoffitto a pannelli sopravvissuto a metà
  M.ferro(.7, [.17, .125, .095]); const tx = [-9.2, -7.4, -6.2, -3, 1, 5, 9.25]; for (const z of [-1.35, 1.35]) for (let k = 0; k < 6; k++) putrella(M, [tx[k], .53, z], [tx[k + 1], .53, z], .22, .42);
  for (let k = 0; k < 11; k++) { const x = -8.75 + k * 1.75, z = zmax(x); M.vernice([.24, .12, .07], .7); trave(M, [x, .82, -z], [x, .82, 0], .09, .15, [0, 1, 0], false); trave(M, [x, .82, 0], [x, .82, z], .09, .15, [0, 1, 0], false); M.ferro(.75, [.15, .13, .115]); if (k % 2) for (const s of [1, -1]) asta(M, [x, .74, s * z * .97], [x, .13, s * z * .97], .03); }
  M.vernice([.46, .415, .32], .36); for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) { const x = -8.55 + i * 1.71, z = -3.95 + j * 1.58, c = r(), c2 = r(), fuori = Math.abs(j - 2.5) > 2; if (Math.abs(x) + .75 > PX - .3 || Math.hypot(Math.max(0, Math.abs(x) + .8 - PX + PR), Math.max(0, Math.abs(z) + .75 - PZ + PR)) > PR - .1 || c > (fuori ? .74 : .40) || (Math.abs(Math.abs(x) - 7.3) < 1.2 && Math.abs(z) < 2)) continue;
    const giu = c2 > .84 && Math.abs(x) > 5 ? 1.1 : c2 > .7 ? .10 : 0, w = .82, l = .76; foglio(M, (a, b) => { const u = a - 1, v = b / 2 * 2 * l; return [x + u * w, .12 - v * Math.sin(giu) - .025 * (1 - u * u) * (b % 2) + .02 * c2, z - l + v * Math.cos(giu)]; }, 2, 2, { nudo: giu < .5, tagli: giu > .5, sp: .03 }); }
  // plafoniere, una appesa per il filo
  for (const [x, z, a] of [[-3.4, 0, 0], [1.6, 0, .04], [5.6, .3, .45]]) { const d = [Math.cos(a) * .8, -Math.sin(a) * .8, 0], c = [x, a > .3 ? -.25 : .02, z]; M.vernice([.42, .39, .32], .5); trave(M, V.sub(c, d), V.add(c, d), .26, .09); M.mat([.50, .50, .46], .25, 0, 0, TIPO.FARO); for (const s of [-.06, .06]) asta(M, V.add(V.sub(c, d), [.08, -.07, s]), V.add(V.add(c, d), [-.08, -.07, s]), .025); M.gomma(.03); if (a > .3) fune(M, V.sub(c, d), [x - .85, .8, z], -.02, .02, 2); }
  // lettere sul bordo davanti, con il loro telaio; la Z è caduta
  M.ferro(.7, [.16, .13, .11]); for (const h of [1.32, 2.28]) asta(M, [-5.3, h, 4.42], [5.35, h, 4.42], .045); for (let k = 0; k < 6; k++) { const x = -5 + k * 2.03; asta(M, [x, .95, 4.42], [x, 2.36, 4.42], .045); asta(M, [x, 2.28, 4.42], [x, .97, 3.2], .04); }
  M.vernice(ROSSO, .38); scritta(M, 'BENZINA', [0, 1.83, 4.56], [1, 0, 0], [0, 1, 0], 1.55, { aria: 1.7, sp: .10, ogni: k => k === 3 ? null : k === 1 ? { storta: -.05 } : k === 5 ? { storta: .10, giu: .1 } : {} });
});

// ------------------------------------------------------------------ piloni e marciapiedi
const PIL = 7.45;
function piloni(M) {
  for (const s of [1, -1]) {
    const rotto = s < 0, cima = quota(s * PIL, 0) + .16, r = caso(rotto ? 7 : 8), asse = y => s * PIL - (rotto ? .42 * sm(.6, 2.35, y) * sm(cima + .4, 2.35, y) : 0), mz = y => [mix(.33, .21, y / cima), mix(.52, .33, y / cima)], P = (y, u, v) => { const [a, b] = mz(Math.max(0, y)); return [asse(y) + u * a, y, v * b]; };
    const Y = rotto ? [0, 1.1, 1.9, 2.35, 2.8, 3.6, cima] : [0, 1.5, 3, 4.5, cima]; M.ferro(.72, [.16, .115, .085]);
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) M.tubo(Y.map(y => P(y, u, v)), .055, 4, { aperto: true });
    const nb = 9; for (let k = 0; k < nb; k++) { const y0 = .1 + k * (cima - .5) / nb, y1 = .1 + (k + 1) * (cima - .5) / nb, g = k % 2 ? 1 : -1; for (const q of [1, -1]) { trave(M, P(y0, q, g), P(y1, q, -g), .07, .02, [q, 0, 0], false); trave(M, P(y0, g, q), P(y1, -g, q), .07, .02, [0, 0, q], false); } }
    // rivestimento di lamiera, strappato in alto e crepato dalla ruggine in basso
    const alto = rotto ? [3.3, 1.9, 2.7, 4.2] : [4.9, 2.6, 5.2, 3.7]; for (let k = 0; k < 4; k++) { const v0 = [[1, 0], [0, 1], [-1, 0], [0, -1]][k], w = [-v0[1], v0[0]]; M.vernice(ACQUA, .46); foglio(M, (i, j) => { const y = mix(-.1, alto[k] + .25, j / 8), t = 1 - i, p = P(y, v0[0] + w[0] * t, v0[1] + w[1] * t), d = .035 + .05 * rum(i * .8 + k * 3, y * .9 + s) * (i === 1 ? 1 : .4) + (rotto ? .09 * Math.exp(-(((y - 2.35) / .3) ** 2)) * (i === 1 ? 1 : 0) * (k === 2 ? 1 : -1) : 0); return [p[0] + v0[0] * d, y, p[2] + v0[1] * d]; }, 2, 8, { nudo: true, sp: .03, buco: (i, j, p) => alto[k] - p[1] + .5 * rum(i * 1.4 + k * 5, 2.2 + s) , colore: (i, j, p) => p[1] > 1.55 ? CREMA : ACQUA }); }
    // testa a T e fazzoletti, piastra a terra
    M.ferro(.66, [.17, .125, .095]); putrella(M, [s * PIL, cima, -1.95], [s * PIL, cima, 1.95], .26, .30); for (const g of [1, -1]) { trave(M, P(cima - 1.35, 0, g * .8), [s * PIL, cima - .15, g * 1.75], .16, .12); } trave(M, [s * PIL, .17, 0], [s * PIL, .24, 0], 1.0, 1.35, [0, 0, 1]); for (const u of [-.4, .4]) for (const v of [-.56, .56]) dado(M, [s * PIL + u, .24, v], [0, 1, 0], .05);
    if (rotto) { // puntelli saldati in fretta: due tubi, una rotaia, il castello di traversine sotto l'ala
      M.vernice(GIALLO, .55); M.tubo([[-9.05, -.4, 1.15], [-7.62, cima - .3, .62]], .085, 7); M.ferro(.8, [.13, .09, .07]); putrella(M, [-8.9, -.4, -1.25], [-7.62, cima - .35, -.62], .10, .14); M.ferro(.6); for (const y of [2.05, 2.75]) trave(M, [asse(y) - .40, y, 0], [asse(y) + .40, y, 0], 1.16, .09, [0, 1, 0]);
    }
  }
}

/** Marciapiede ovale di cemento con il bordo a strisce e gli archi di tubo che proteggono le pompe */
function isole(M) {
  for (const s of [1, -1]) {
    const x0 = s * PIL, w = .70, l = 3.75, q = [], r = caso(5 + s); for (const g of [1, -1]) { for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; q.push([g * Math.cos(a) * w, g * (l - w + Math.sin(a) * w)]); } for (const z of [1.95, .85, -.85, -1.95]) q.push([-g * w, g * z]); }
    const n = q.length, orlo = q.map(() => .035 + .05 * r() ** 3), alto = q.map(() => .20 - .05 * r() ** 4), G = (k, d, y) => { const [a, b] = q[(k + n) % n]; return [x0 + a * (1 - d / w), y, b * (1 - d / l)]; };
    for (let k = 0; k < n; k++) { const j = (k + 1) % n, f = Math.floor(k / 1.5) % 2; cemento(M, f ? [.33, .24, .075] : [.10, .088, .075]); const o = [q[k][0] + q[j][0], 0, q[k][1] + q[j][1]], a = orlo[k], b = orlo[j]; M.poli([G(k, 0, -.4), G(j, 0, -.4), G(j, 0, alto[j] - b), G(k, 0, alto[k] - a)], o); M.poli([G(k, 0, alto[k] - a), G(j, 0, alto[j] - b), G(j, b, alto[j]), G(k, a, alto[k])], [o[0], 2, o[2]]); }
    cemento(M); M.griglia((i, j) => { const [a, y, b] = G(i, orlo[i % n], alto[i % n]), t = [0, .2, .999][j]; return [mix(a, x0, t), y + .012 * rum(a * 3, b * 3 + j) * (j ? 1 : 0), mix(b, lim(b, w - l, l - w), t)]; }, n, 2, { chiusa: true, gira: true, normale: () => [0, 1, 0] });
    M.vernice(GIALLO, .62); const arco = (z, storto) => { M.tubo(morbida([[x0 - .52, -.4, z], [x0 - .52 + storto * .15, .62, z + storto * .35], [x0 - .36 + storto * .25, .84, z + storto * .55], [x0 + .36 + storto * .1, .84, z + storto * .4], [x0 + .52, .62, z + storto * .2], [x0 + .52, -.4, z]], 2), .055, 6, { aperto: true }); }; arco(l + .22, s < 0 ? -.9 : .12); if (s > 0) arco(-l - .22, .3);
  }
  // la Z caduta dall'insegna, appoggiata all'arco piegato
  M.vernice(ROSSO, .5); scritta(M, 'Z', [-7.55, .74, 4.55], [1, .10, .12], [-.06, .93, -.36], 1.55, { sp: .10 });
}
/** Una pompa: quadrante tondo, cromature, tubo di gomma. op: col, sotto, globo: 'sano' | 'rotto', aperta: senza sportello, tubo: 'su' | 'giu', storta */
function pompa(M, o, rot, op = {}) {
  M.con(o, op.storta ? p => ruota(0, rot, 0)(ruota(op.storta[0], 0, op.storta[1])(p)) : ruota(0, rot, 0), 1, () => {
    const Y = [[0, .37, .28], [.10, .37, .28], [.115, .33, .245], [.70, .33, .245], [1.26, .335, .25], [1.285, .355, .27], [1.36, .355, .27], [1.385, .33, .245], [1.60, .325, .24], [1.82, .31, .225], [1.95, .25, .17], [2.0, .13, .09]], n = 16, sg = Math.sign, se = op.seme || 1;
    const P = (i, j) => { const a = (i - 1) / n * 6.28318, c = Math.cos(a), s = Math.sin(a), [y, w, d] = Y[j], b = j > 2 && j < 5 || j > 7 ? .035 * rum(c * 1.7 + se * 3, y * 1.9 + s) : 0; return [sg(c) * Math.abs(c) ** .34 * (w + b), y, sg(s) * Math.abs(s) ** .34 * (d + b)]; };
    // carcassa con l'oblò del quadrante e, a volte, il vano della pompa aperto
    M.vernice(op.col, op.rug ?? .44); foglio(M, P, n, 11, { chiusa: true, gira: true, nudo: true, sp: .02, colore: (i, j) => j < 2 ? [.05, .045, .04] : j > 4 && j < 7 ? [.36, .33, .28] : j < 5 ? op.col : op.testa || CREMA,
      buco: (i, j, p) => Math.abs(p[2]) < .12 ? 1 : Math.min(p[2] > 0 ? Math.hypot(p[0], p[1] - 1.61) - .165 : 1, op.aperta && p[2] > 0 ? Math.max(Math.abs(p[0]) - .23, Math.abs(p[1] - .60) - .33) : 1) });
    M.cromo(.45); M.tornio([[.158, -.03], [.165, .02], [.19, .025], [.205, -.005]].reverse(), 14, [0, 1.61, .235], [0, 0, 1]);
    M.stoffa([.46, .42, .33], .5); M.griglia((i, j) => { const a = i / 12 * 6.28318, q = j ? .172 : .0004; return [Math.cos(a) * q, 1.61 + Math.sin(a) * q, .218]; }, 12, 1, { chiusa: true, gira: true, normale: () => [0, 0, 1] }); M.gomma(.02, .6); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28318, c = Math.cos(a), s = Math.sin(a), q = (x, y) => [x * c - y * s, 1.61 + x * s + y * c, .222]; M.poli([q(.10, -.008), q(.145, -.008), q(.145, .008), q(.10, .008)], [0, 0, 1]); } M.vernice(ROSSO, .2); const ago = 2.2 + se * 1.7; trave(M, [-Math.cos(ago) * .03, 1.61 - Math.sin(ago) * .03, .226], [Math.cos(ago) * .13, 1.61 + Math.sin(ago) * .13, .226], .008, .016, [0, 0, 1], false);
    M.vernice(op.col, .7); trave(M, [0, 1.46, -.235], [0, 1.77, -.235], .36, .02, [0, 0, 1]);
    if (op.aperta) { M.ferro(.85, [.09, .07, .055]); M.scatola([0, .60, -.05], [.27, .36, .09], .01); M.ferro(.6, [.20, .14, .10]); asta(M, [-.13, .12, .12], [-.13, .95, .12], .035, 6); asta(M, [.05, .5, .13], [.12, .95, .12], .03, 6); M.tornio([[.0004, -.09], [.09, -.09], [.105, -.05], [.105, .06], [.05, .09], [.0004, .1]], 10, [.06, .36, .12], [0, 1, 0]); M.cromo(.5); M.tornio([[.0004, 0], [.085, 0], [.085, .025], [.03, .03], [.0004, .03]], 12, [.06, .62, .15], [0, 0, 1]);
      M.vernice(op.col, .6); foglio(M, (i, j) => [.24 + i * .14 + .02 * j, .24 + j * .34, .26 + i * .19 - .012 * j * i], 2, 2, { sp: .02 }); }
    else { M.vernice(op.col, .5); trave(M, [0, .24, .252], [0, .96, .252], .47, .022, [0, 0, 1]); M.cromo(.4); trave(M, [.16, .56, .27], [.16, .68, .27], .025, .03, [0, 0, 1]); M.vernice(CREMA, .35); trave(M, [0, 1.10, .256], [0, 1.22, .256], .42, .018, [0, 0, 1]); }
    // tubo di gomma e pistola
    M.gomma(.028, .75); const T = op.tubo === 'giu' ? [[.33, 1.48, .02], [.52, 1.50, .05], [.60, 1.1, .12], [.50, .35, .30], [.62, .02, .62], [1.0, .03, .85], [1.35, .03, .55]] : [[.33, 1.48, 0], [.50, 1.52, 0], [.60, 1.05, .03], [.56, .32, .06], [.47, .24, .10], [.43, .55, .12], [.41, .98, .10]]; M.tubo(morbida(T, 2), .030, 5, { aperto: true });
    M.cromo(.5); const f = T[T.length - 1], giu = op.tubo === 'giu'; M.tubo(giu ? [f, V.add(f, [.10, .02, -.12]), V.add(f, [.24, -.01, -.24])] : [V.add(f, [0, 0, 0]), V.add(f, [0, .15, 0]), V.add(f, [-.02, .22, .09]), V.add(f, [-.03, .17, .26])], .028, 6); if (!giu) { M.ferro(.5); trave(M, [.33, 1.13, .10], [.46, 1.13, .10], .10, .03); }
    // globo in cima: una lente di vetro lattiginoso, oppure solo il cerchio rimasto
    M.ferro(.5); asta(M, [0, 1.97, 0], [0, 2.08, 0], .06, 7); if (op.globo === 'sano') { M.mat(CREMA, .3, 0, 0, TIPO.GOMMA); const g = [[.0004, -.075], [.17, -.06], [.215, -.03], [.215, .03], [.17, .06], [.0004, .075]]; M.griglia((i, j) => { const a = i / 13 * 6.28318; return [Math.cos(a) * g[j][0], 2.28 + Math.sin(a) * g[j][0], g[j][1]]; }, 13, 5, { chiusa: true, colore: (i, j) => j > 1 && j < 4 ? ROSSO : [.46, .43, .36] }); }
    else if (op.globo) { M.cromo(.5); const c = []; for (let k = 0; k <= 11; k++) { const a = -1.4 + k * .5; c.push([Math.cos(a) * .2, 2.27 + Math.sin(a) * .2, .02 * Math.sin(k)]); } M.tubo(c, .022, 5); M.mat([.40, .38, .32], .2, 0, 0, TIPO.GOMMA); M.poli([[-.10, 2.09, 0], [.13, 2.11, 0], [.17, 2.25, 0], [.04, 2.20, 0]], [0, 0, 1]); }
  });
}
function pompe(M) {
  const h = .19; pompa(M, [PIL - .02, h, 2.15], -1.12, { col: ROSSO, globo: 'sano', seme: 1, tubo: 'su' }); pompa(M, [PIL + .02, h, -2.2], -1.75, { col: ACQUA, testa: [.36, .33, .26], globo: 'rotto', seme: 2, aperta: true, tubo: 'giu', rug: .58 });
  pompa(M, [-PIL, h - .03, 2.0], 1.25, { col: ROSSO, globo: 'rotto', seme: 3, tubo: 'giu', storta: [-.05, .13], rug: .62 });
  // la quarta non c'è più: restano la piastra, i tubi tagliati e una pompa a mano montata su un fusto
  M.ferro(.7); trave(M, [-PIL - .3, .22, -2.1], [-PIL + .3, .22, -2.1], .5, .05); for (const [x, z, a] of [[-.12, -2.0, .5], [.1, -2.2, .28]]) M.tubo([[-PIL + x, .2, z], [-PIL + x, .2 + a, z], [-PIL + x + .12, .3 + a, z + .05]], .04, 6, { aperto: true });
}

// ------------------------------------------------------------------ insegna con le corna
/** Corno di lamiera: tronchi di cono saldati uno sull'altro, con il collare chiodato a ogni giunta */
export function cornoLamiera(M, punti, r0, n = 8, seg = 8, fitto = 1) {
  const C = morbida(punti, 5), m = C.length - 1, L = [0]; for (let i = 1; i <= m; i++) L.push(L[i - 1] + V.l(V.sub(C[i], C[i - 1]))); const dove = t => { let k = 1; while (k < m && L[k] < t * L[m]) k++; return V.mix(C[k - 1], C[k], lim((t * L[m] - L[k - 1]) / (L[k] - L[k - 1]), 0, 1)); };
  const S = []; for (let k = 0; k < n; k++) for (const [t, g] of [[k ? .05 : 0, 1], [.86, .985], [.905, 1.09], [.995, 1.09]]) S.push([1 - (1 - (k + t) / n) ** fitto, g]); const pt = S.map(([t]) => dove(t)), rr = S.map(([t, g]) => r0 * ((1 - t) ** .75 * .95 + .05) * g); pt.push(dove(1)); rr.push(.02); const N = pt.length - 1;
  M.tubo(pt, t => rr[Math.round(t * N)], seg, { aperto: true });
}
const INS = [-13.4, 0, 1.6], IGIRO = 1.05;
function insegna(M) {
  M.con(INS, ruota(0, IGIRO, 0), 1, () => {
    // palo: due tubi tenuti da una scala a zig zag, piantati in un dado di cemento spaccato
    cemento(M); foglio(M, (i, j) => { const a = (i + .5) / 4 * 6.28318, k = [1.02, 1, .93, .0][j]; return [Math.sign(Math.cos(a)) * 1.05 * k, [-.6, .50, .58, .58][j] + (j > 0 && j < 3 ? .10 * rum(i * 2.3, 4) : 0), Math.sign(Math.sin(a)) * .62 * k]; }, 4, 3, { chiusa: true, gira: true, nudo: true, tagli: false });
    const px = (s, y) => [s * mix(.66, .46, y / 12), y, .05 * Math.sin(y * .5)]; M.vernice([.30, .27, .22], .60); for (const s of [1, -1]) M.tubo([-1.5, 0, 3, 6, 9, 11.9].map(y => px(s, y)), .125, 7, { aperto: true });
    M.ferro(.65, [.18, .13, .10]); for (let k = 0; k < 9; k++) { const y = .95 + k * .84; trave(M, px(-1, y), px(1, y), .07, .07, [0, 1, 0], false); if (k < 8 && k !== 3) asta(M, px(k % 2 ? 1 : -1, y), px(k % 2 ? -1 : 1, y + .84), .035); }
    // il muso: tabellone sagomato, bombato, bucato, uguale dalle due parti
    const B = [[8.10, .55], [8.30, .92], [8.85, 1.20], [9.25, 1.13], [9.80, 1.22], [10.45, 1.62], [11.10, 2.10], [11.55, 2.24], [11.95, 1.85], [12.15, 1.45]], W = (j) => B[j][1], r = caso(77);
    for (const g of [1, -1]) { M.vernice(ROSSO, .40); foglio(M, (i, j) => { const u = i / 4 - 1, [y, w] = B[j]; return [u * w * g, y, g * (.17 + .10 * (1 - u * u) * sm(0, 2, j) + .045 * rum(u * 2.2 + g * 4, y * 1.3))]; }, 8, 9, { nudo: true, sp: .03, buco: (i, j, p) => i === 0 || i === 8 || j === 0 || j === 9 ? .3 : g > 0 ? Math.hypot((p[0] - 1.35) / 1.1, p[1] - 11.95) - .32 : Math.min(Math.hypot((p[0] + .5) / 1.6, p[1] - 9.25) - .30, Math.hypot(p[0] - .9, (p[1] - 11.8) / .8) - .34), colore: (i, j) => i === 0 || i === 8 ? CREMA : ROSSO });
      M.vernice(CREMA, .34); scritta(M, 'ULTIMA', [0, 11.22, g * .36], [g, 0, 0], [0, 1, 0], .80, { sp: .07, aria: 1.05, retro: false, ogni: k => g < 0 && k === 4 ? { storta: .32, giu: .8 } : k === 1 && g > 0 ? { storta: -.06 } : {} }); scritta(M, 'SOSTA', [0, 9.62, g * .37], [g, 0, 0], [0, 1, 0], .54, { sp: .06, retro: false, ogni: k => g > 0 && k === 3 ? { storta: -.12, giu: .3 } : {} });
      // occhi: due fari da camion; narici: due cerchi di ruota
      for (const s of [1, -1]) { const c = [s * 1.12, 10.42, g * .30], d = V.n([s * .25, -.05, g]); M.ferro(.5, [.13, .12, .11]); M.tornio([[.22, -.10], [.30, .06], [.25, .12]], 11, c, d); if (!(s > 0 && g > 0)) { M.mat([.42, .40, .33], .12, .3, 0, TIPO.FARO); M.tornio([[.26, .07], [.15, .14], [.0004, .16]], 11, c, d); } else { M.gomma(.02); M.tornio([[.27, .06], [.1, -.02], [.0004, -.04]], 10, c, d); }
        M.ferro(.6, [.10, .09, .08]); M.tornio([[.14, .02], [.23, .06], [.25, -.05]].reverse(), 10, [s * .50, 8.80, g * .27], [s * .3, -.3, g]); M.gomma(.012); M.tornio([[.16, .03], [.0004, -.03]], 8, [s * .50, 8.80, g * .27], [s * .3, -.3, g]); } }
    M.vernice(CREMA, .5); for (const s of [1, -1]) for (let j = 0; j < 9; j++) M.poli([[s * W(j), B[j][0], -.17], [s * W(j), B[j][0], .17], [s * W(j + 1), B[j + 1][0], .17], [s * W(j + 1), B[j + 1][0], -.17]], [s, 0, 0]); M.poli([[-.55, 8.10, -.17], [.55, 8.10, -.17], [.55, 8.10, .17], [-.55, 8.10, .17]], [0, -1, 0]); M.poli([[-1.45, 12.15, -.17], [1.45, 12.15, -.17], [1.45, 12.15, .17], [-1.45, 12.15, .17]], [0, 1, 0]);
    // corna, con la piastra che le tiene, e l'anello al naso
    M.mat([.40, .355, .28], .42, .35, .46, TIPO.FERRO); cornoLamiera(M, [[1.35, 11.92, 0], [2.35, 11.98, .05], [3.35, 12.35, .12], [3.72, 13.15, .10], [3.30, 14.05, -.06]], .40); cornoLamiera(M, [[-1.35, 11.92, 0], [-2.30, 12.02, .05], [-3.25, 12.42, .10], [-3.60, 13.20, .05], [-3.36, 13.92, -.12]], .40);
    M.ferro(.6, [.16, .12, .09]); trave(M, [-1.75, 12.10, 0], [1.75, 12.10, 0], .62, .16); for (const s of [1, -1]) { M.tornio([[.47, -.06], [.50, -.05], [.50, .06], [.43, .08]], 12, [s * 1.62, 11.94, 0], [s, .04, 0]); for (const g of [1, -1]) dadi(M, [s * .9, 12.12, g * .32], [s * 1.55, 12.12, g * .32], 3, [0, 0, g], .045); }
    M.ferro(.45, [.30, .25, .18]); const c = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * 6.28318; c.push([Math.sin(a) * .56, 7.86 + Math.cos(a) * .56, .06 * Math.sin(a)]); } M.tubo(c, .075, 6, { aperto: true });
    // lampadine lungo il bordo, quasi tutte rotte
    M.mat([.50, .46, .34], .25, 0, 0, TIPO.FARO); for (const s of [1, -1]) for (let j = 1; j < 8; j++) for (const t of [.25, .75]) { if (r() < .3) continue; const p = [s * (mix(W(j), W(j + 1), t) + .09), mix(B[j][0], B[j + 1][0], t), 0], q = [[.07, 0, 0], [0, .07, 0], [0, 0, .07], [-.07, 0, 0], [0, -.07, 0], [0, 0, -.07]].map(d => V.add(p, d)); for (const [a, b, e] of [[0, 1, 2], [2, 1, 3], [3, 1, 5], [5, 1, 0], [0, 2, 4], [2, 3, 4], [3, 5, 4], [5, 0, 4]]) M.poli([q[a], q[b], q[e]], V.sub(V.add(V.add(q[a], q[b]), q[e]), V.per(p, 3))); }
  });
  // tiranti
  M.ferro(.6, [.12, .10, .085]); for (const [a, b] of [[[-13.6, 8, 1.2], [-19.2, -.1, 6.6]], [[-13.6, 8, 2.0], [-20.0, -.1, -2.2]], [[-13.2, 7.9, 1.4], [-10.7, -.1, -5.2]]]) { fune(M, a, b, .22, .032, 3); M.tubo([V.add(b, [0, -.4, 0]), V.add(b, V.per(V.n(V.sub(a, b)), .42))], .055, 5); }
}

/** Sabbia ammucchiata dal vento contro un muro che va da a a b: fuori = direzione in cui scende, h alta, l larga */
export function cumulo(M, a, b, fuori, h, l, seme = 1, n = 8, col = [.40, .215, .098]) { M.mat(col, .97, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const t = i / n, k = Math.sin(t * 3.14159) ** .7 * (.85 + .5 * rum(t * 3.1, seme)), q = [0, .3, .65, 1][j], p = V.add(V.mix(a, b, t), fuori, l * q * (.45 + .55 * k)); return [p[0], h * k * [1, .62, .20, 0][j] - .04 * (j === 3 || k < .05 ? 1 : 0), p[2]]; }, n, 3, { gira: V.x(V.sub(b, a), fuori)[1] < 0 }); }

// ------------------------------------------------------------------ baracca con officina
const BAR = [13.6, 0, -9.6], BGIRO = -.45, BX = 4.2, BZ = 2.6;
function baracca(M) {
  M.con(BAR, ruota(0, BGIRO, 0), 1, () => {
    const r = caso(63), tetto = z => 3.02 + .075 * z, onda = [[0, 0], [.16, 0], [.21, 1], [.37, 1], [.42, 0]], porta = [-3.38, -2.16], vetr = [-1.45, 3.55];
    // zoccolo di muratura con l'intonaco crepato: gira tutto attorno, si apre sulla porta
    const muro = (a, b, n) => { const d = V.n(V.sub(b, a)), o = [-d[2], 0, d[0]], g = r() * 20; foglio(M, (i, j) => { const p = V.mix(a, b, i / n), [y, s] = [[-1.5, .02], [.0, .03], [.42, .015], [.86, .02], [.93, .0], [.95, -.10]][j]; return [p[0] + o[0] * (s + .03 * rum(i * 1.1 + g, y * 2)), y + (j > 2 ? .03 * rum(i * 1.7 + g, 5) : 0), p[2] + o[2] * (s + .03 * rum(i * 1.1 + g, y * 2))]; }, n, 5, { nudo: true, tagli: false, colore: (i, j, p) => p[1] > .30 + .25 * rum(i * 1.3 + g, 1) ? [.10, .21, .195] : [.29, .24, .195] }); };
    cemento(M); muro([-BX, 0, BZ], [porta[0], 0, BZ], 2); muro([porta[1], 0, BZ], [BX, 0, BZ], 9); muro([BX, 0, BZ], [BX, 0, -BZ], 6); muro([BX, 0, -BZ], [-BX, 0, -BZ], 9); muro([-BX, 0, -BZ], [-BX, 0, BZ], 6);
    // pareti di lamiera grecata sopra lo zoccolo, con porta e vetrina ritagliate, qualche foglio mancante o rattoppato
    const parete = (a, b, buchi, col) => { const d = V.n(V.sub(b, a)), o = [-d[2], 0, d[0]], L = V.l(V.sub(b, a)), n = Math.floor(L / .42) * 4, g = r() * 30; M.vernice(col, .36); grecata(M, n, k => { const u = (Math.floor(k / 4) + (k % 4 + .5) / 4) * .42, z = a[2] + d[2] * u; let t = [[.90, tetto(z) + .04]]; for (const [u0, u1, y0, y1] of buchi) if (u > u0 && u < u1) t = t.flatMap(([p, q]) => [[p, Math.min(q, y0)], [Math.max(p, y1), q]].filter(([p, q]) => q > p + .05)); return t; }, (u, v, h) => { const x = Math.min(u, L), c = h * .045 + .035 * rum(x * .7 + g, v * .8); return [a[0] + d[0] * x + o[0] * c, v, a[2] + d[2] * x + o[2] * c]; }, { onda, nv: 2 }); };
    parete([-BX, 0, BZ], [BX, 0, BZ], [[porta[0] + BX, porta[1] + BX, 0, 2.30], [vetr[0] + BX, vetr[1] + BX, .8, 2.52]], CREMA); parete([BX, 0, BZ], [BX, 0, -BZ], [[1.3, 2.5, 1.35, 2.2]], CREMA); parete([BX, 0, -BZ], [-BX, 0, -BZ], [[1.7, 3.0, 1.2, 2.4], [5.1, 5.6, .5, 1.6]], CREMA); parete([-BX, 0, -BZ], [-BX, 0, BZ], [[3.3, 4.0, 0, 1.45]], CREMA);
    M.ferro(.8, [.22, .17, .13]); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) trave(M, [x * BX, .9, z * BZ], [x * BX, tetto(z * BZ), z * BZ], .13, .13, [0, 0, 1], false);
    const toppa = (x, y, w, h, z, col, a = 0) => { M.vernice(col, .55); const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c - v * s, y + u * s + v * c, z + .02 * rum(u * 3, v * 3)]; foglio(M, (i, j) => q(mix(-w, w, i / 2), mix(-h, h, j / 2)), 2, 2, { nudo: true }); M.ferro(.5); for (const u of [-.86, .86]) for (const v of [-.84, .84]) dado(M, q(u * w, v * h), [0, 0, 1], .022, 4); }; toppa(-1.80, 1.75, .30, .62, BZ + .075, ACQUA, .05); toppa(3.88, 1.42, .28, .36, BZ + .075, ROSSO, -.08);
    // tetto grecato con lo sbalzo, un foglio sollevato e un buco da cui entra la luce
    M.vernice([.30, .24, .18], .68); grecata(M, 36, k => k > 22 && k < 27 ? [[-BZ - .3, -1.4], [.6, BZ + .5]] : k > 5 && k < 10 ? [[-BZ - .3, 1.9]] : [[-BZ - .3, BZ + .5]], (u, v, h, k) => [-4.5 + u * .25, tetto(v) + .06 + h * .065 + (k > 31 ? .10 * Math.max(0, v - .5) ** 2 : 0), v], { gira: true, nv: 3, sotto: Q => Q.vernice([.16, .12, .09], .6) });
    // vetrina: telaio, montanti, vetri rotti
    const V0 = .93, V1 = 2.55, z = BZ + .02, cas = [vetr[0], .22, 1.90, vetr[1]]; M.vernice(ACQUA, .5); trave(M, [vetr[0] - .1, V0, z + .05], [vetr[1] + .1, V0, z + .05], .26, .08); trave(M, [vetr[0] - .06, V1, z], [vetr[1] + .06, V1, z], .14, .11); for (const x of cas) trave(M, [x, V0, z], [x, V1, z], .09, .12, [0, 0, 1], false);
    M.mat([.10, .105, .095], .10, 0, 0, TIPO.GOMMA); cas.slice(0, 3).forEach((x0, c) => { const a = x0 + .045, b = cas[c + 1] - .045, S = [[a, V0 + .04], [b, V0 + .04], [b, V1 - .05], [a, V1 - .05]]; if (c === 2) { M.poli([[a, S[0][1], z], [b - .5, S[0][1], z], [b - .22, 1.42, z], [b - .42, 1.85, z], [b - .05, 2.2, z], [b, S[2][1], z], [a, S[2][1], z]], [0, 0, 1]); return; } for (let k = 0; k < 4; k++) { const [p, q] = [S[k], S[(k + 1) % 4]], n = k % 2 ? 3 : 4, m = [(a + b) / 2, 1.75]; for (let i = 0; i < n; i++) { if (r() < .22) continue; const t0 = (i + .1 * r()) / n, t1 = (i + .75 + .25 * r()) / n, l = (.12 + .55 * r() ** 2) * (k === 2 ? 1.2 : .8), A = V.mix([...p, z], [...q, z], t0), B = V.mix([...p, z], [...q, z], t1), C = V.mix(V.mix(A, B, .3 + .4 * r()), [...m, z], l); M.poli([A, B, C], [0, 0, 1]); } } });
    // porta scardinata, aperta in fuori
    M.con([porta[0] + .02, .10, BZ + .06], ruota(.03, -1.95, .06), 1, () => { M.vernice(ACQUA, .48); ritaglio(M, [[0, 0], [1.12, 0], [1.12, 2.12], [0, 2.12]], .05, [0, 0, 0], [1, 0, 0], [0, 1, 0], { buchi: [[[.16, 1.05], [.96, 1.05], [.96, 1.94], [.16, 1.94]]] }); M.vernice(CREMA, .5); trave(M, [.16, .55, .035], [.96, .55, .035], .5, .02, [0, 0, 1]); M.cromo(.5); trave(M, [1.02, .92, .06], [1.02, 1.12, .06], .03, .05, [0, 0, 1]); }); M.vernice(ACQUA, .5); for (const x of porta) trave(M, [x, 0, BZ + .02], [x, 2.34, BZ + .02], .10, .13, [0, 0, 1], false); trave(M, [porta[0] - .05, 2.34, BZ + .02], [porta[1] + .05, 2.34, BZ + .02], .13, .10);
    // dentro: pavimento, fodera, bancone, scaffali con i barattoli, frigorifero
    cemento(M, [.20, .17, .14]); M.griglia((i, j) => [mix(-BX, BX, i / 5), .08, mix(-BZ, BZ, j / 3)], 5, 3, { gira: true }); M.stoffa([.20, .165, .115]); M.griglia((i, j) => [mix(-BX + .06, BX - .06, i / 6), mix(.08, 2.8, j / 2), -BZ + .10], 6, 2); for (const s of [1, -1]) M.griglia((i, j) => [s * (BX - .10), mix(.08, 2.9, j / 2), mix(-BZ, BZ, i / 4)], 4, 2, { gira: s > 0 });
    legno(M); trave(M, [-.9, .98, -.35], [2.5, .98, -.35], .62, .06); M.vernice([.22, .10, .06], .4); trave(M, [-.85, .52, -.10], [2.45, .52, -.10], .05, .88); M.ferro(.6); trave(M, [1.9, 1.0, -.4], [1.9, 1.26, -.4], .42, .36, [0, 0, 1]); legno(M, [.13, .085, .055]); for (const x of [-1.9, .2, 2.3]) trave(M, [x, .1, -2.26], [x, 2.35, -2.26], .06, .34, [0, 0, 1], false); for (const y of [.75, 1.32, 1.9]) trave(M, [-1.95, y, -2.26], [2.35, y - (y > 1.5 ? .22 : 0), -2.26], .36, .04);
    for (let k = 0; k < 15; k++) { const y = [.77, 1.34][k % 2], x = -1.75 + (k * .53) % 3.9, h = .16 + .12 * r(), q = .07 + .04 * r(); M.vernice([ROSSO, ACQUA, CREMA, GIALLO][Math.floor(r() * 4)], .45); const e = [0, 1, 2, 3, 4, 5].map(i => [x + Math.cos(i * 1.047) * q, -2.24 + Math.sin(i * 1.047) * q]); for (let i = 0; i < 6; i++) { const [a, b] = [e[i], e[(i + 1) % 6]]; M.poli([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]], [a[0] + b[0] - 2 * x, 0, a[1] + b[1] + 4.48]); } M.poli(e.map(([a, b]) => [a, y + h, b]), [0, 1, 0]); }
    M.vernice([.44, .40, .32], .4); M.scatola([3.3, .85, -1.7], [.42, .78, .36], .08);
    // cartellone sul tetto, tenuto da dietro
    M.vernice(CREMA, .42); foglio(M, (i, j) => { const x = mix(-3.95, 3.6, i / 9), [y, d] = [[3.28, 0], [3.36, .03], [4.16, .03], [4.24, 0]][j]; return [x, y + .025 * (x > 1.5 ? (x - 1.5) * -.9 : 0), BZ + .34 + d + .05 * rum(i * .9, j * .8 + 3)]; }, 9, 3, { sp: .03, retro: Q => Q.ferro(.9, [.13, .09, .065]), buco: (i, j, p) => Math.hypot(p[0] - 3.7, p[1] - 4.3) - .55, colore: (i, j) => j === 0 || j === 3 || i === 0 ? ACQUA : CREMA }); M.vernice(ROSSO, .36); scritta(M, 'GOMME', [-.45, 3.77, BZ + .44], [1, 0, 0], [0, 1, 0], .62, { sp: .06, aria: 1.5, retro: false, ogni: k => k === 3 ? { storta: .10, giu: .3 } : {} }); M.ferro(.75, [.15, .11, .085]); for (const x of [-3.6, -1.2, 1.2, 3.1]) { asta(M, [x, 4.05, BZ + .28], [x, tetto(1) + .1, 1.0], .035); asta(M, [x, 3.0, BZ + .28], [x, 4.1, BZ + .28], .04); }
    // tendone a strisce: costole di tubo e tela strappata
    M.ferro(.6, [.20, .16, .125]); const ten = (x, t) => [x, 2.86 - .10 * t - .62 * t * t, BZ + .08 + 1.45 * t]; for (const x of [-1.75, .15, 1.95, 3.80]) M.tubo([0, .5, 1].map(t => ten(x, t)), .032, 4, { aperto: true }); asta(M, ten(-1.8, 1), ten(3.85, 1), .032); for (let k = 0; k < 13; k++) { if (k === 4 || k === 9) continue; const x0 = -1.75 + k * .427, corta = k === 3 || k === 10 ? .55 : 1; M.stoffa(k % 2 ? [.40, .35, .26] : [.27, .055, .035]); M.griglia((i, j) => { const x = x0 + i * .427, t = Math.min(1, j / 4 * 1.0) * corta, p = ten(x, t), c = Math.sin((x + 1.75) / 1.87 * Math.PI) ** 2 * .10 * Math.sin(t * 3.1); return j === 5 ? [x, p[1] - .22 - .10 * r(), p[2] + .03] : [x, p[1] - c + .03, p[2]]; }, 1, corta < 1 ? 4 : 5, { gira: true }); }
    cumulo(M, [BX + .05, 0, BZ - .2], [BX + .05, 0, -BZ - .3], [1, 0, 0], .85, 2.1, 3); cumulo(M, [BX + .4, 0, -BZ - .05], [-1.2, 0, -BZ - .05], [0, 0, -1], .62, 1.6, 7); cumulo(M, [-.9, 0, BZ + .05], [BX + .2, 0, BZ + .05], [0, 0, 1], .26, .9, 5);
    // sul tetto e di fianco: bidone dell'acqua, antenna, condizionatore, bombole
    M.vernice([.13, .19, .23], .5); bidone(M, [2.9, 3.62, -1.3], [1, .04, .1], .42, 1.25, { base: true, seme: 3 }); M.ferro(.7, [.15, .11, .085]); for (const x of [2.5, 3.3]) { trave(M, [x, 3.15, -1.75], [x, 3.15, -.85], .07, .10); } asta(M, [-3.3, 2.9, -1.9], [-3.42, 6.7, -1.98], .045, 5); asta(M, [-3.38, 6.3, -2.9], [-3.4, 6.5, -1.0], .032); for (let k = 0; k < 5; k++) { const z = -2.75 + k * .4, l = .55 - k * .07; asta(M, [-3.38 - l, 6.33 + k * .04, z], [-3.38 + l, 6.33 + k * .04, z], .03); }
    M.vernice([.40, .36, .28], .55); M.scatola([-BX - .30, 2.05, -1.1], [.27, .30, .42], .03); M.gomma(.02); trave(M, [-BX - .575, 2.05, -1.1], [-BX - .58, 2.05, -1.1], .6, .42, [0, 1, 0]); for (const [z, c] of [[-.1, ROSSO], [.32, [.11, .16, .19]]]) { M.vernice(c, .5); M.tornio([[.15, -.1], [.15, 1.12], [.12, 1.24], [.05, 1.30], [.05, 1.40], [.0004, 1.42]], 9, [-BX - .24, 0, z], [0, 1, 0]); }
  });
}
// ------------------------------------------------------------------ carro attrezzi, solo lo scheletro
const CAR = [-15.2, 0, -7.4], CGIRO = 1.22;
/** Fanale tondo da pochi triangoli: c centro, d direzione, r raggio */
function fanale(M, c, d, r, vetro = true) { M.ferro(.5, [.15, .14, .125]); M.tornio([[.0004, -r * 1.2], [r * .7, -r * .8], [r * 1.02, 0], [r * 1.12, r * .06], [r * .95, r * .12]], 10, c, V.n(d)); if (vetro) M.mat([.42, .40, .33], .12, .3, 0, TIPO.FARO); else M.gomma(.015); M.tornio(vetro ? [[r * .96, r * .08], [r * .6, r * .22], [.0004, r * .28]] : [[r * .96, r * .05], [.0004, -r * .5]], 10, c, V.n(d)); }
function ruotaMorta(M, c, r, b, lato, op = {}) { pneumatico(M, c, [1, 0, 0], r, b, { seg: 13, ...op }); M.vernice(op.col || CREMA, .62); M.tornio([[.0004, b * .1], [r * .20, b * .12], [r * .24, b * .02], [r * .48, -b * .05], [r * .52, b * .62], [r * .60, b * .66]].reverse(), 11, c, [lato, 0, 0]); }
function carro(M) {
  M.con(CAR, ruota(0, CGIRO, 0), 1, () => {
    const r = caso(17), G = [.46, .27, .055];
    // telaio, assali, ruote: davanti a destra non c'è più, il mozzo poggia su due pneumatici
    M.ferro(.75, [.15, .105, .08]); for (const s of [1, -1]) { trave(M, [s * .42, .62, 2.3], [s * .42, .66, -.9], .08, .17); trave(M, [s * .42, .66, -.9], [s * .42, .82, -1.75], .08, .17); trave(M, [s * .42, .82, -1.75], [s * .42, .74, -3.05], .08, .17); } for (const [y, z] of [[.6, 2.28], [.62, .3], [.64, -.8], [.73, -3.0]]) trave(M, [-.42, y, z], [.42, y, z], .10, .14);
    M.tubo([[-.82, .44, 1.5], [.82, .47, 1.5]], .055, 6); M.tubo([[-.86, .47, -1.8], [.86, .47, -1.8]], .07, 7); M.tornio([[.0004, -.22], [.14, -.17], [.21, 0], [.14, .17], [.0004, .22]], 9, [0, .47, -1.8], [0, 0, 1]);
    ruotaMorta(M, [.88, .42, 1.5], .46, .12, 1, { molle: .10 }); ruotaMorta(M, [.92, .45, -1.8], .47, .12, 1, { molle: .06 }); ruotaMorta(M, [-.92, .45, -1.8], .47, .12, -1, { molle: .06 }); for (const y of [.12, .335]) pneumatico(M, [-.88 + y * .3, y, 1.5], [0, 1, 0], .42, .115, { seg: 12 }); M.ferro(.6); M.tornio([[.19, 0], [.19, .05], [.08, .07], [.07, .14], [.0004, .15]], 9, [-.82, .47, 1.5], [-1, 0, 0]);
    // cabina: scocca tonda bucata da porte, parabrezza e lunotto
    const Y = [[.68, .80, .70], [.95, .83, .72], [1.27, .82, .71], [1.33, .79, .69], [1.60, .745, .62], [1.86, .70, .55], [1.99, .60, .46], [2.07, .38, .28], [2.09, .0, .0]], n = 32, zc = -.10, sg = Math.sign, w = (a, b, c) => Math.max(Math.abs(a) - b, Math.abs(c));
    const cab = (i, j) => { const a = i / n * 6.28318 + .098, c = Math.cos(a), s = Math.sin(a), [y, wx, wz] = Y[j], e = j > 6 ? .8 : .46, d = 1 + .03 * rum(c * 2 + 5, s * 2 + y * 1.6); return [sg(c) * Math.abs(c) ** e * wx * d, y, zc + sg(s) * Math.abs(s) ** e * wz * d * (s < 0 ? 1.05 : 1)]; };
    M.vernice(G, .44); foglio(M, cab, n, 8, { chiusa: true, gira: true, nudo: true, sp: .035, buco: (i, j, [x, y, z]) => Math.min(Math.abs(x) > .55 ? Math.max(Math.abs(z - zc + .02) - .40, y - 1.24, .72 - y) : 1, Math.abs(x) > .5 ? Math.max(Math.abs(z - zc + .02) - .36, Math.abs(y - 1.61) - .20) : 1, z > zc + .3 ? Math.max(Math.abs(Math.abs(x) - .31) - .27, Math.abs(y - 1.61) - .19) : 1, z < zc - .3 ? Math.max(Math.abs(x) - .34, Math.abs(y - 1.60) - .15) : 1), colore: (i, j) => j > 5 ? CREMA : G });
    M.stoffa([.10, .075, .055]); M.scatola([0, .92, -.42], [.62, .09, .22], .04); M.scatola([0, 1.24, -.62], [.60, .26, .07], .04, ruota(-.16, 0, 0)); M.gomma(.03); const vo = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * 6.28318; vo.push([.34 + Math.cos(a) * .21, 1.24 + Math.sin(a) * .12, .16 - Math.sin(a) * .17]); } M.tubo(vo, .022, 4, { aperto: true }); M.ferro(.6); asta(M, [.34, 1.24, .16], [.34, .75, .42], .03); trave(M, [-.76, .70, -.1], [.76, .70, -.1], 1.25, .05, [0, 1, 0]); trave(M, [-.72, 1.24, .46], [.72, 1.24, .46], .16, .14);
    M.con([-.84, .72, .32], ruota(.02, -2.25, .07), 1, () => { M.vernice(G, .55); ritaglio(M, [[0, 0], [.80, 0], [.80, 1.05], [.68, 1.12], [0, 1.12], [0, .60]], .06, [0, 0, 0], [1, 0, 0], [0, 1, 0], { buchi: [[[.10, .66], [.70, .66], [.70, .98], [.62, 1.03], [.10, 1.03]]] }); });
    // muso: cofano spalancato, mascherina a barre, blocco motore, parafanghi a goccia
    M.vernice(G, .52); M.con([0, 1.34, .60], ruota(-.86, 0, .05), 1, () => foglio(M, (i, j) => { const a = i / 8 * Math.PI, t = j / 5, q = mix(.50, .33, t), c = Math.cos(a), s = Math.sin(a); return [c * q, -.16 + Math.pow(Math.max(0, s), .55) * mix(.24, .20, t) - .05 * t * t, t * 1.52]; }, 8, 5, { gira: true, sp: .03, retro: Q => Q.ferro(.8, [.16, .10, .07]) }));
    M.vernice(CREMA, .6); M.tubo(morbida([[.36, .66, 2.12], [.37, 1.02, 2.14], [.25, 1.26, 2.12], [0, 1.31, 2.11], [-.25, 1.26, 2.12], [-.37, 1.02, 2.14], [-.36, .66, 2.12]], 2), .045, 5); M.cromo(.7); for (let k = -3; k <= 3; k++) if (k !== 1) asta(M, [k * .09, .66, 2.13], [k * .09 + (k === 2 ? .05 : 0), 1.27 - Math.abs(k) * .025, 2.12], .024); M.ferro(.85, [.10, .08, .065]); trave(M, [0, .68, 2.03], [0, 1.18, 2.03], .56, .09, [0, 0, 1]);
    M.vernice([.14, .16, .13], .62); M.scatola([0, .88, 1.30], [.19, .22, .46], .03); M.ferro(.7, [.20, .16, .13]); trave(M, [0, 1.12, .92], [0, 1.12, 1.70], .22, .09); M.scatola([.24, .97, 1.30], [.07, .07, .40], .02); M.tubo(morbida([[.27, .95, 1.0], [.34, .72, .8], [.36, .52, .4], [.36, .50, -.8]], 2), .035, 5, { aperto: true }); M.tornio([[.14, 0], [.15, .06], [.05, .10], [.0004, .11]], 10, [0, 1.24, 1.28], [0, 1, 0]);
    for (const s of [1, -1]) { M.vernice(s > 0 ? [.19, .085, .05] : G, .62); foglio(M, (i, j) => { const a = mix(-.30, 3.35, i / 11), t = j / 5, R = .60 + .03 * Math.cos(a) + (a > 2.2 ? (a - 2.2) * .16 : 0), x = [.46, .62, .82, .96, 1.02, 1.03][j], h = [.02, .04, .035, .0, -.07, -.13][j]; return [s * x, .50 + Math.sin(a) * (R + h) * .96, 1.52 + Math.cos(a) * (R + h) + .02 * rum(i * .9, t * 3 + s)]; }, 11, 5, { gira: s > 0, nudo: true, sp: .035, buco: (i, j) => s < 0 ? 9.4 - i + .5 * rum(j * 1.3, 2) : 1 }); fanale(M, [s * .60, 1.13, 1.98], [s * .08, -.05, 1], .15, s > 0); if (s > 0) trave(M, [.94, .52, .74], [.94, .50, -1.05], .30, .05); }
    M.cromo(.75); M.tubo([[-.98, .58, 2.20], [-.6, .56, 2.42], [.55, .58, 2.44], [1.02, .66, 2.28]], .07, 6);
    // pianale di assi, cassette, il braccio con argano, carrucola, cavo e gancio
    for (let k = 0; k < 9; k++) { if (k === 3 || k === 7) continue; const z = -.98 - k * .24; legno(M, V.per(LEGNO, .7 + .5 * r())); trave(M, [-.90, .93 + .02 * r(), z], [.90 - .35 * r() * (k % 2), .93, z + .03 * r()], .21, .05); }
    M.vernice(G, .6); M.scatola([.84, 1.10, -1.15], [.14, .17, .32], .02); M.vernice([.19, .085, .05], .5); M.scatola([-.84, 1.10, -2.55], [.14, .17, .36], .02);
    M.vernice(ROSSO, .55); const testa = [0, 3.05, -3.70], cavalletto = [0, 2.62, -1.42]; for (const s of [1, -1]) { M.tubo([[s * .50, .92, -2.0], [s * .07, testa[1], testa[2]]], .055, 6, { aperto: true }); M.tubo([[s * .50, .92, -.98], [s * .10, cavalletto[1], cavalletto[2]]], .05, 6, { aperto: true }); M.tubo([[s * .50, .92, -2.95], [s * .34, 1.75, -2.65]], .035, 5, { aperto: true }); } for (const t of [.3, .6, .86]) { const w0 = mix(.50, .07, t), y = mix(.92, testa[1], t), z = mix(-2.0, testa[2], t); asta(M, [-w0, y, z], [w0, y, z], .035); } trave(M, [-.16, cavalletto[1], cavalletto[2]], [.16, cavalletto[1], cavalletto[2]], .10, .12);
    M.ferro(.6, [.13, .11, .10]); fune(M, cavalletto, testa, .10, .03, 3); M.tornio([[.17, -.26], [.17, -.23], [.10, -.22], [.10, .22], [.17, .23], [.17, .26]], 10, [0, 1.25, -1.62], [1, 0, 0]); trave(M, [-.32, 1.12, -1.62], [.32, 1.12, -1.62], .30, .06); fune(M, [0, 1.35, -1.6], [0, testa[1] + .1, testa[2] + .05], .06, .03, 3);
    M.tornio([[.06, -.05], [.13, -.055], [.09, 0], [.13, .055], [.06, .05]], 10, testa, [1, 0, 0]); fune(M, V.add(testa, [0, 0, -.12]), [.03, 1.62, -3.84], 0, .03, 1); M.ferro(.45, [.24, .19, .15]); M.tubo(morbida([[.03, 1.66, -3.84], [.03, 1.48, -3.84], [.03, 1.34, -3.74], [.03, 1.22, -3.82], [.03, 1.26, -3.96], [.03, 1.36, -3.98]], 2), t => .045 * (1.1 - t * .55), 5); M.vernice([.42, .16, .02], .3, .3); M.tornio([[.09, 0], [.09, .10], [.05, .16], [.0004, .17]], 8, [.25, 2.07, -.12], [0, 1, 0]);
  });
}

// ------------------------------------------------------------------ serbatoi, gomme, fusti
function serbatoi(M) {
  // il grande, coricato sulle selle di cemento, sfondato da un lato
  const c = [-2.6, 1.95, -16.6], a = .16, R = 1.32, L = 3.5, X = [Math.cos(a), 0, Math.sin(a)], Z = [-Math.sin(a), 0, Math.cos(a)], P = (u, q, t) => V.add(V.add(V.add(c, X, u), [0, Math.cos(t) * q, 0]), Z, Math.sin(t) * q), S = [[-1, 0], [-1, .5], [-1, .8], [-.985, .95], [-.96, 1], [-.48, 1], [-.47, 1.018], [-.44, 1.018], [-.43, 1], [.05, 1], [.06, 1.018], [.09, 1.018], [.10, 1], [.55, 1], [.56, 1.018], [.59, 1.018], [.60, 1], [.96, 1], [.985, .95], [1, .8], [1, .5], [1, 0]];
  M.vernice([.47, .43, .35], .52); foglio(M, (i, j) => { const t = i / 18 * 6.28318, [u, q] = S[j], g = .42 * Math.sqrt(Math.max(0, 1 - (q / .88) ** 2)), am = .22 * Math.exp(-(((u - .3) / .22) ** 2 + ((t - 1.15) / .5) ** 2)); return P(Math.sign(u) * (Math.abs(u) * L + g), R * q * (1 - am) * (1 + .012 * rum(t * 2, u * 4)), t); }, 18, 21, { chiusa: true, nudo: true, sp: .05, buco: (i, j, p) => Math.hypot((S[j][0] + .22) * 3.4, (i / 18 * 6.28318 - 1.75) * .95) - .52 + .25 * rum(i * 1.7, j * 1.1), colore: (i, j) => j > 9 && j < 13 ? ROSSO : j > 5 && j < 8 ? ROSSO : [.47, .43, .35] });
  cemento(M); for (const u of [-2.2, 2.1]) { const n = 7, q = []; for (let k = 0; k <= n; k++) { const t = mix(2.1, 4.18, k / n); q.push([Math.sin(t) * (R + .02), 1.95 + Math.cos(t) * (R + .02)]); } ritaglio(M, [[-1.5, -.8], [1.5, -.8], [1.35, .95], ...q.map(([x, y]) => [x, y]), [-1.35, .95]], .42, V.add([c[0], 0, c[2]], X, u), Z, [0, 1, 0]); }
  M.ferro(.6, [.20, .16, .13]); for (const s of [-.2, .2]) asta(M, V.add(P(2.9 + s, R + .05, 1.45), [0, 0, 0]), V.add(P(2.9 + s, R + .55, 2.35), [0, -1.2, 0]), .035); for (let k = 0; k < 6; k++) { const t = k / 6, p = V.mix(P(2.7, R + .05, 1.45), V.add(P(2.7, R + .55, 2.35), [0, -1.2, 0]), t), q = V.mix(P(3.1, R + .05, 1.45), V.add(P(3.1, R + .55, 2.35), [0, -1.2, 0]), t); asta(M, p, q, .03); } M.tornio([[.33, -.1], [.33, .14], [.40, .15], [.40, .22], [.0004, .24]], 11, P(-1.0, R, 0), [0, 1, 0]); M.tubo(morbida([P(3.1, R * .9, 3.0), P(3.5, R * 1.2, 3.0), [2.6, .42, -14.9], [5.2, .35, -13.6], [5.9, -.3, -13.2]], 3), .06, 6, { aperto: true });
  // il piccolo, alto sulle gambe: la nafta scendeva da sola
  const o = [-7.6, 0, -14.6], G = (s, t, y) => [o[0] + s * mix(.95, .62, y / 3.3), y, o[2] + t * mix(.95, .62, y / 3.3)]; M.ferro(.7, [.17, .12, .09]); for (const s of [1, -1]) for (const t of [1, -1]) { trave(M, G(s, t, -1.2), G(s, t, 3.3), .11, .11, [s, 0, t], false); } for (const y of [1.1, 2.2, 3.28]) for (const s of [1, -1]) { trave(M, G(-1, s, y), G(1, s, y), .06, .10, [0, 1, 0], false); trave(M, G(s, -1, y), G(s, 1, y), .06, .10, [0, 1, 0], false); } for (const [y0, y1] of [[.05, 1.1], [1.1, 2.2], [2.2, 3.28]]) for (const s of [1, -1]) { asta(M, G(-1, s, y0), G(1, s, y1), .03); if (y0 < 2) asta(M, G(s, 1, y0), G(s, -1, y1), .03); }
  M.vernice(ACQUA, .50); const T = [[.0, 3.36], [.86, 3.36], [.90, 3.40], [.90, 4.0], [.915, 4.02], [.915, 4.08], [.90, 4.10], [.90, 4.75], [.80, 4.90], [.30, 5.06], [.0, 5.08]]; M.griglia((i, j) => { const t = i / 14 * 6.28318, [q, y] = T[j], k = q * (1 - .10 * Math.max(0, rum(t * 1.3, y * 1.2))); return [o[0] + Math.cos(t) * k, y, o[2] + Math.sin(t) * k]; }, 14, 10, { chiusa: true, gira: true, colore: (i, j) => j > 3 && j < 7 ? CREMA : ACQUA }); M.gomma(.03); M.tubo(morbida([[o[0] + .3, 3.4, o[2] + .4], [o[0] + .45, 2.5, o[2] + .95], [o[0] + .4, 1.2, o[2] + 1.05], [o[0] + .9, .05, o[2] + 1.5], [o[0] + 1.8, .04, o[2] + 1.6]], 3), .045, 5, { aperto: true });
}
function gomme(M) {
  const r = caso(91), pila = (x, z, n, k = .43) => { for (let i = 0; i < n; i++) pneumatico(M, [x + (r() - .5) * .16, .125 + i * .245, z + (r() - .5) * .16], V.n([(r() - .5) * .07, 1, (r() - .5) * .07]), k * (.93 + .12 * r()), .125, { seg: 12, nero: .028 + .03 * r(), coperto: i < n - 1 }); };
  pila(7.4, -7.2, 5); pila(8.25, -7.75, 4); pila(7.55, -8.15, 2); pneumatico(M, [8.0, .44, -6.62], V.n([.25, .28, 1]), .44, .13, { seg: 12 }); pila(-9.9, -5.2, 3, .46); pneumatico(M, [-9.2, .13, -4.5], [0, 1, .05], .45, .13, { seg: 12 });
  // mezzi sepolti ai lati dell'ingresso, uno sì e uno no dipinti di bianco
  for (const [x, z, a, b, k, giu] of SEPOLTE) pneumatico(M, [x, .02 - .07 * r() - giu, z], [Math.cos(a), b, Math.sin(a)], .50, .14, { seg: 7, da: -.06, a: -3.08, nero: k % 2 ? .30 : .035 });
}
// giu: quanto scende il terreno verso la strada sotto ognuno, se no restano sospesi
const SEPOLTE = (() => { const r = caso(92), o = [], GIU = { 1: [.04, .16, .30, 0, .37, .27], '-1': [.34, .41, .48, .55, .58, .56] }; for (const s of [1, -1]) for (let k = 0; k < 6; k++) if (s < 0 || k !== 3) o.push([s * (5.5 + .25 * (r() - .5)), 9.6 + k * 3.1, .5 * (r() - .5), .12 * (r() - .5), k, GIU[s][k]]); return o; })();
function fusti(M) {
  const f = (p, col, op = {}, asse = [0, 1, 0]) => { M.vernice(col, op.rug ?? .34); bidone(M, p, asse, .29, .88, op); }, BLU = [.09, .15, .20];
  // due bracieri accesi all'ingresso, con i buchi per l'aria
  for (const s of [1, -1]) { f([s * 6.1, .44, 7.4], s > 0 ? ROSSO : BLU, { aperto: true, rug: .95 }); M.mat([.55, .12, .02], .8, 0, 0, TIPO.GOMMA); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3, d = [Math.cos(a), 0, Math.sin(a)], c = V.add([s * 6.1, .20, 7.4], d, .297), u = [-d[2], 0, d[0]]; M.poli([V.add(c, u, -.04), V.add(V.add(c, u, .04), [0, .005, 0]), V.add(V.add(c, u, .03), [0, .085, 0]), V.add(V.add(c, u, -.035), [0, .075, 0])], d); } legno(M, [.07, .05, .035]); for (const [a, b] of [[.4, 1.0], [2.6, .8], [4.5, 1.1]]) trave(M, [s * 6.1, .62, 7.4], [s * 6.1 + Math.cos(a) * .30, .62 + b * .55, 7.4 + Math.sin(a) * .30], .07, .06); }
  f([-6.95, .44, -5.0], GIALLO); f([-7.7, .30, -5.5], BLU, { ammacca: 1.4, base: true }, V.n([1, .02, .45])); f([-6.3, .44, -12.9], ROSSO, { aperto: true, rug: .8 }); f([10.1, .44, -5.35], BLU, { ammacca: 1.2 }); f([10.6, .44, -4.75], CREMA); f([2.6, .29, -14.1], GIALLO, { base: true, ammacca: 1.5 }, V.n([.9, .03, -.3]));
}

// ------------------------------------------------------------------ il benzinaio di marmitte, il castello di traversine, le bandierine, la sabbia
function benzinaio(M) {
  M.con([6.75, 0, 11.4], ruota(0, -.42, .02), 1, () => {
    // gambe e braccia sono tubi di scarico, il busto è una marmitta rattoppata, la faccia un fanale con la griglia e il berretto
    M.ferro(.7, [.16, .12, .095]); M.tornio([[.46, -.05], [.46, .05], [.0004, .09]], 11, [0, 0, 0], [0, 1, 0]); M.ferro(.62, [.24, .20, .165]); for (const s of [1, -1]) { M.tubo([[s * .15, .05, .02], [s * .19, .55, .08], [s * .13, 1.08, 0]], .062, 5, { aperto: true }); M.tornio([[.07, -.17], [.11, -.12], [.11, .14], [.0004, .20]], 6, [s * .15, .15, .12], [0, .06, 1]); }
    M.vernice(ACQUA, .40); M.griglia((i, j) => { const a = i / 11 * 6.28318, [q, y] = [[.0, 1.02], [.22, 1.04], [.28, 1.12], [.29, 1.40], [.32, 1.76], [.25, 1.87], [.0, 1.90]][j]; return [Math.cos(a) * q, y, Math.sin(a) * q * .72]; }, 11, 6, { chiusa: true, gira: true }); M.ferro(.8, [.13, .10, .08]); trave(M, [0, 1.30, 0], [0, 1.37, 0], .60, .45, [0, 0, 1], false); M.vernice(ROSSO, .5); trave(M, [.10, 1.50, .215], [.13, 1.72, .222], .24, .03, [0, 0, 1]);
    M.ferro(.62, [.24, .20, .165]); M.tubo(morbida([[.27, 1.76, 0], [.56, 1.80, .04], [.66, 2.10, .08], [.60, 2.48, .14]], 2), .05, 5, { aperto: true }); M.tubo(morbida([[-.27, 1.76, 0], [-.55, 1.66, .02], [-.70, 1.42, .16], [-.86, 1.44, .34]], 2), .05, 5, { aperto: true }); asta(M, [0, 1.86, 0], [.01, 2.04, 0], .06, 5);
    M.cromo(.6); trave(M, [.60, 2.44, .14], [.55, 2.80, .18], .05, .11, [0, 0, 1]); for (const q of [-.07, .07]) trave(M, [.55 + q * .9, 2.76, .18], [.53 + q * 1.3, 2.93, .19], .045, .05, [0, 0, 1]); fanale(M, [.01, 2.22, .02], [.05, .02, 1], .22); M.ferro(.55, [.09, .075, .06]); for (let k = -2; k < 3; k++) asta(M, [.02 + k * .062, 2.06 + Math.abs(k) * .022, .085], [.02 + k * .062, 2.20, .10], .013, 3); for (const s of [1, -1]) M.poli([[s * .10 - .04, 2.245, .10], [s * .10 + .05, 2.225 + s * .02, .10], [s * .10 + .045, 2.31, .09], [s * .10 - .045, 2.32, .09]], [0, 0, 1]);
    M.con([.01, 2.36, -.03], ruota(.05, 0, -.16), 1, () => { M.vernice(ROSSO, .42); M.griglia((i, j) => { const a = i / 9 * 6.28318, [q, y] = [[.25, -.02], [.25, .09], [.0, .17]][j]; return [Math.cos(a) * q, y, Math.sin(a) * q]; }, 9, 2, { chiusa: true, gira: true }); M.gomma(.03, .5); foglio(M, (i, j) => { const a = .35 + i / 3 * 2.44, q = .24 + j * .16; return [Math.cos(a) * q, -.01 - j * .06, Math.sin(a) * q]; }, 3, 1, { gira: true, sp: .02 }); });
    // il cartello appeso alla mano
    M.ferro(.6, [.12, .10, .085]); for (const q of [-.42, .42]) asta(M, [-.86 + q * .1, 1.42, .34], [-.86 + q, 1.13, .36], .03); M.vernice(CREMA, .30); foglio(M, (i, j) => [-.86 + (i - 1) * .62, .72 + j * .42, .36 + .02 * i], 2, 1, { sp: .03 }); M.vernice(ROSSO, .24); scritta(M, 'APERTO', [-.86, .93, .40], [1, 0, .03], [0, 1, 0], .25, { sp: .03, retro: false });
  });
}
function rattoppi(M) {
  // castello di traversine con il puntone che regge l'ala ceduta
  const r = caso(29), c = [-8.75, -2.75]; for (let k = 0; k < 7; k++) for (const s of [1, -1]) { legno(M, V.per(LEGNO, .65 + .6 * r())); const y = .06 + k * .235, a = (r() - .5) * .10, d = k % 2 ? [Math.cos(a), 0, Math.sin(a)] : [-Math.sin(a), 0, Math.cos(a)], o = [c[0] + (k % 2 ? 0 : s * .42), y, c[1] + (k % 2 ? s * .42 : 0)], l = .72 + .16 * r(); trave(M, V.add(o, d, -l), V.add(o, d, l), .24, .225); }
  M.ferro(.75, [.16, .11, .08]); putrella(M, [c[0], 1.60, c[1]], [c[0] + .08, quota(...c) + .3, c[1]], .22, .24, [0, 0, 1]); trave(M, [c[0] - .5, 1.60, c[1]], [c[0] + .5, 1.60, c[1]], .5, .06); trave(M, [c[0] + .08, quota(...c) + .10, c[1] - .7], [c[0] + .08, quota(...c) + .04, c[1] + .7], .3, .08);
  // filo di bandierine dalla pensilina al palo dell'ingresso
  const A = [8.9, quota(8.9, 3.9) + .9, 3.9], B = [8.3, 4.7, 23.2], n = 15; M.ferro(.65, [.20, .15, .11]); M.tubo([[8.5, -1.2, 23.6], [8.42, 2.4, 23.4], [8.28, 4.9, 23.15]], .06, 6); M.gomma(.03); fune(M, A, B, 1.05, .03, 8); for (let k = 1; k < n; k++) { if (k === 4 || k === 9) continue; const t = k / n, p = V.add(V.mix(A, B, t), [0, -4.2 * t * (1 - t), 0]), a = (r() - .5) * 1.1, l = .48 + .14 * r(); M.stoffa([ROSSO, CREMA, ACQUA][k % 3]); M.poli([V.add(p, [0, 0, -.22]), V.add(p, [Math.sin(a) * l, -Math.cos(a) * l, (r() - .5) * .2]), V.add(p, [0, 0, .22])], [1, .3, 0]); }
}
/** Lastre di cemento del piazzale: spaccate, storte, macchiate d'olio, qualcuna sparita sotto la sabbia. Sono alte tre dita: ci si passa sopra. */
function piazzale(M) {
  const r = caso(55), O = [[.5, 1.4, 1.7], [-.6, -2.0, 1.2], [5.6, 2.4, 1.2], [-5.2, 1.2, 1.1], [1.8, 5.4, .8]], tinta = (p, c) => { let k = 1; for (const [x, z, q] of O) k = Math.min(k, .22 + .78 * sm(q * .35, q, Math.hypot(p[0] - x, p[2] - z) + .35 * rum(p[0] * 2.1, p[2] * 2.1))); return V.per(c, k); };
  const pezzo = (q, y, g, c) => {
    const n = q.length, m = q.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), P = q.flatMap((p, k) => { const b = q[(k + 1) % n]; return [p, [(p[0] + b[0]) / 2 + .05 * (r() - .5), (p[1] + b[1]) / 2 + .05 * (r() - .5)]]; }), h = p => y + (p[0] - m[0]) * g[0] + (p[1] - m[1]) * g[1], unta = O.some(([x, z, k]) => Math.hypot(m[0] - x, m[1] - z) < k + 1.1), T = unta ? [0, .012, .5, 1] : [0, .012, 1], dove = (i, j) => { const p = P[i % P.length]; return [mix(p[0], m[0], T[j]), mix(p[1], m[1], T[j])]; };
    cemento(M, c); M.griglia((i, j) => { const p = dove(i, j); return [p[0], j ? h(p) : -.05, p[1]]; }, P.length, T.length - 1, { chiusa: true, normale: (p, n) => p[1] < 0 ? n : [-g[0], 1, -g[1]], colore: (i, j) => { const p = dove(i, j); return tinta([p[0], 0, p[1]], c); } });
  };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = -5.0 + i * 3.33, z = -5.4 + j * 3.1, d = r(), c = V.per([.25, .205, .158], .8 + .4 * r()), y = .028 + .012 * r(), g = [(r() - .5) * .012, (r() - .5) * .012]; if ((i === 0 && j === 4) || (i === 3 && j === 0) || (i === 2 && j === 4) || (i === 0 && j === 0)) continue;
    const a = 1.62, b = 1.50, q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * (1 - (u * x > 0 && Math.abs(x) > 4 ? .5 * r() : 0)) + .10 * (r() - .5), z + v * (1 - (v > 0 && j > 2 ? .55 * r() : v < 0 && j < 1 ? .5 * r() : 0)) + .10 * (r() - .5)]); if (d < .30) { pezzo(q.reverse(), y, g, c); continue; }
    if (d < .58) { const k = Math.floor(r() * 4), t = .08 + .30 * r(), e = .08 + .30 * r(), m = (p, o, w) => [mix(p[0], o[0], w), mix(p[1], o[1], w)]; pezzo([...q.slice(0, k), m(q[k], q[(k + 3) % 4], t), m(q[k], q[(k + 1) % 4], e), ...q.slice(k + 1)].reverse(), y, g, c); continue; }
    const k = r() < .5 ? 0 : 1, t0 = .25 + .5 * r(), t1 = .25 + .5 * r(), A = q[k], B = q[k + 1], C = q[(k + 2) % 4], D = q[(k + 3) % 4], m = (p, e, t) => [mix(p[0], e[0], t), mix(p[1], e[1], t)], e = .018; pezzo([A, m(A, B, t0 - e), m(D, C, t1 - e), D].reverse(), y, g, c); pezzo([m(A, B, t0 + e), B, C, m(D, C, t1 + e)].reverse(), y - .012, [g[1] * 2, -g[0] * 2], V.per(c, .93)); }
}
export const zone = { pensilina, piloni, isole, pompe, insegna, baracca, carro, serbatoi, gomme, fusti, benzinaio, rattoppi, piazzale };

// ------------------------------------------------------------------ blocchi solidi
/** Scatola girata di g attorno a Y: c centro, h mezze misure */
export const blocco = (c, h, g = 0) => { const R = ruota(0, g, 0), o = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) o.push(V.add(R([x * h[0], y * h[1], z * h[2]]), c)); return o; };
/** Tronco di n lati fra a (raggio r0) e b (raggio r1): pali, fusti, gomme, monti di sassi */
export const tronco = (a, b, r0, r1 = r0, n = 6) => { const R = versoY(V.sub(b, a)), q = (c, r) => Array.from({ length: n }, (_, k) => V.add(c, R([Math.cos((k + .5) / n * 6.28318) * r, 0, Math.sin((k + .5) / n * 6.28318) * r]))); return [...q(a, r0), ...q(b, r1)]; };
/** Porta dei blocchi dal riferimento di un pezzo (origine o, girato di g) a quello del luogo */
export const sposta = (o, g, L) => L.map(b => b.map(p => V.add(ruota(0, g, 0)(p), o)));
const specchio = (...p) => p.flatMap(([x, y, z]) => [[x, y, z], [-x, y, z]]);
function solidi() {
  const cima = quota(-PIL, 0) + .3, ala = (a, b) => [a, b].flatMap(x => [4.6, -4.6].flatMap(z => [0, .98].map(y => [x, quota(x, z) + y, z]))), isola = s => [-.4, .2].flatMap(y => [[.7, 3.1], [.35, 3.72]].flatMap(([x, z]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [s * PIL + a * x, y, b * z]))), arco = (x, z, g) => blocco([x, .42, z], [.58, .46, .09], g);
  return [
    // piloni, puntello, castello di traversine, pensilina, marciapiedi, archi, pompe, la Z per terra
    blocco([PIL, 3.3, 0], [.38, 3.8, .55]), [[-1, .36, 0], [2.35, .34, -.40], [cima, .24, 0]].flatMap(([y, a, d]) => [1, -1].flatMap(u => [1, -1].map(v => [-PIL + d + u * a, y, v * a * 1.55]))), tronco([-9.05, -.4, 1.15], [-7.62, 5.3, .62], .13, .13, 4), blocco([-8.75, .45, -2.75], [.84, 1.15, .84]), ala(-9.5, -6.4), ala(-6.4, 9.5),
    isola(1), isola(-1), arco(PIL, 4.02, 0), arco(PIL, -3.86, 0), arco(-PIL, 3.62, 0), blocco([PIL - .02, 1.1, 2.15], [.34, 1.0, .27], -1.12), blocco([PIL + .02, 1.1, -2.2], [.34, 1.0, .27], -1.75), blocco([-PIL, 1.1, 2.0], [.36, 1.0, .30], 1.25), [-1, 1].flatMap(u => [-1, 1].flatMap(w => [-1, 1].map(n => [-7.55 + u * .52 - w * .05, .74 + w * .74 + u * .05, 4.55 - w * .28 + n * .07]))),
    ...sposta(INS, IGIRO, [blocco([0, -.2, 0], [1.05, .78, .62]), blocco([0, 4.3, 0], [.76, 3.8, .15]), [.24, -.24].flatMap(z => specchio([.6, 8.1, z], [1.2, 9, z], [2.2, 11.5, z], [1.5, 12.15, z]))]),
    // baracca: muri uno per uno, la porta resta aperta; tetto col cartellone; sabbia
    ...sposta(BAR, BGIRO, [blocco([1.02, 0, 2.38], [3.18, .95, .27]), blocco([-3.79, 1.05, 2.38], [.42, 2.05, .27]), blocco([-1.80, 1.05, 2.38], [.36, 2.05, .27]), blocco([3.93, 1.05, 0], [.30, 2.05, 2.62]), blocco([0, 1.05, -2.34], [4.2, 2.05, .30]), blocco([-3.93, 1.05, 0], [.30, 2.05, 2.62]), [...blocco([0, 3.1, .1], [4.45, .20, 2.95]), ...specchio([3.8, 4.22, 2.95], [3.8, 4.22, 2.75])],
      [[4.2, -.3, 2.4], [4.2, -.3, -2.9], [4.2, .72, 1.0], [4.2, .72, -1.7], [6.1, -.06, .7], [6.1, -.06, -1.6]], [[4.6, -.3, -2.6], [-1.2, -.3, -2.6], [3.0, .52, -2.6], [.4, .52, -2.6], [3.0, -.06, -4.0], [.6, -.06, -4.0]]]),
    // carro attrezzi, serbatoi
    ...sposta(CAR, CGIRO, [blocco([0, .52, -2.0], [.95, .52, 1.15]), blocco([0, 1.15, -.10], [.80, .95, .72]), blocco([0, .62, 1.52], [1.02, .60, .92]), specchio([.55, 1, -2.95], [.55, 1, -.95], [.12, 3.1, -3.75], [.16, 2.7, -1.4])]),
    ...sposta([-2.6, 0, -16.6], -.16, [[-3.85, 3.85].flatMap(x => [[1.5, -.6], [1.34, 1.6], [.95, 2.88], [.38, 3.26]].flatMap(([z, y]) => [[x, y, z], [x, y, -z]]))]), sposta([-7.6, 0, -14.6], 0, [[...blocco([0, -.4, 0], [1.03, .05, 1.03]).slice(0, 8), ...specchio([.64, 3.3, .64], [.64, 3.3, -.64])]])[0], tronco([-7.6, 3.3, -14.6], [-7.6, 5.0, -14.6], .94, .94, 8),
    // gomme, fusti, il benzinaio, il palo delle bandierine
    ...[[7.4, -7.2, 1.24, .46], [8.25, -7.75, .99, .46], [7.55, -8.15, .5, .46], [-9.9, -5.2, .75, .5], [-9.2, -4.5, .26, .46], [6.1, 7.4, .9, .31], [-6.1, 7.4, .9, .31], [-6.3, -12.9, .88, .31], [10.35, -5.05, .88, .62]].map(([x, z, h, q]) => tronco([x, -.05, z], [x, h, z], q, q, 6)),
    ...SEPOLTE.map(([x, z, a, , , giu]) => [.13, -.13].flatMap(h => [0, .8, 1.57, 2.34, 3.14].map(t => [x + h * Math.cos(a) - Math.cos(t) * .49 * Math.sin(a), Math.sin(t) * .49 - .04 - giu, z + h * Math.sin(a) + Math.cos(t) * .49 * Math.cos(a)]))),
    blocco([-7.32, .36, -5.25], [.72, .42, .42], .3), tronco([2.2, .29, -13.97], [3.0, .29, -14.23], .31, .31, 6), tronco([6.75, -.1, 11.4], [6.75, 2.5, 11.4], .5, .3, 5), tronco([8.5, -1, 23.6], [8.28, 4.9, 23.15], .09, .09, 4),
  ];
}

export default {
  id: 'distributore', raggio: 28,
  corpo() { const M = new Modello(); for (const z of Object.values(zone)) z(M); return M.fine(); },
  basso: [1.2, 0],
  gusci: solidi(),
  fuochi: [{ p: [6.1, .92, 7.4], r: .24, l: 1.2 }, { p: [-6.1, .92, 7.4], r: .24, l: 1.2 }],
  segnale: [-6.3, .9, -12.9],
};
