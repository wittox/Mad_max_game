// Attrezzi per costruire in grande con pochi triangoli: lamiere strappate, travi, reticoli, muri, mucchi, sassi, scritte, blocchi solidi. Li usano i luoghi, gli oggetti e i pezzi di recupero.
import { ShapeUtils, Vector2 } from 'three';
import { TIPO, V, lim, mix, sm, morbida, ruota, versoY, chiuso } from './attrezzi.js';
import { caso, rum } from './rumore.js';

export const GRIGIO = [.25, .345, .355], CREMA = [.50, .43, .31], ROSSO = [.38, .070, .030], GIALLO = [.52, .30, .055], LEGNO = [.17, .105, .062], ROCCIA = [.265, .142, .082], RAME = [.12, .235, .175];
export const cemento = (M, c = [.30, .265, .225]) => M.mat(c, .92, 0, 0, TIPO.OSSO), legno = (M, c = LEGNO) => M.mat(c, .9, 0, 0, TIPO.OSSO), roccia = (M, c = ROCCIA) => M.mat(c, .95, 0, 0, TIPO.OSSO);

/** Lamiera vera: f(i, j) -> punto, come in griglia, ma con spessore, bordi e buchi. op: sp spessore, buco(i, j, p) < 0 dove manca (il bordo segue lo zero e viene strappato),
 *  colore(i, j, p), retro(M) sceglie il materiale di dietro, gira, chiusa, nudo: senza il lato dietro, tagli: false senza spessore ai bordi. */
export function foglio(M, f, ni, nj, op = {}) {
  const P = [], N = [], H = [], C = [], T = [], ch = op.chiusa, s = op.gira ? -1 : 1, sp = op.sp ?? .02, nn = ch ? ni : ni + 1, K = (i, j) => (ch ? (i + ni) % ni : lim(i, 0, ni)) * (nj + 1) + lim(j, 0, nj), nuovi = new Map();
  for (let i = 0; i < nn; i++) for (let j = 0; j <= nj; j++) { const p = f(i, j); P.push(p); H.push(op.buco ? op.buco(i, j, p) : 1); C.push(op.colore ? op.colore(i, j, p) : null); }
  for (let i = 0; i < nn; i++) for (let j = 0; j <= nj; j++) { let n = V.x(V.sub(P[K(i + 1, j)], P[K(i - 1, j)]), V.sub(P[K(i, j + 1)], P[K(i, j - 1)])); if (V.l(n) < 1e-12) n = chiuso(Array.from({ length: ni + 1 }, (_, a) => Array.from({ length: nj + 1 }, (_, b) => P[K(a, b)])), i, j, ni, nj, ch); N.push(V.per(V.n(n), s)); }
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
/** Traliccio a quattro correnti da a a b. w, h: misure della sezione, funzioni di t (0..1); n campate; op: su, c lato dei correnti, r raggio delle aste, passo (campate fra una piega e l'altra), freccia(t) -> spostamento, manca(k, i, g) aste cadute (g 0 traverso, 1 diagonale). Restituisce il punto di nodo (campata, spigolo). */
export function traliccio(M, a, b, w, h, n, op = {}) {
  const t = V.n(V.sub(b, a)), u = V.n(V.x(op.su || [0, 1, 0], t)), v = V.x(t, u), c = op.c ?? .18, r = op.r ?? .05, L = [[1, 1], [-1, 1], [-1, -1], [1, -1]], no = op.manca || (() => false), s = op.passo ?? n;
  const P = (k, i) => { const q = k / n, p = V.add(V.mix(a, b, q), op.freccia ? op.freccia(q) : [0, 0, 0]), [x, y] = L[i & 3]; return V.add(V.add(p, u, x * w(q) / 2), v, y * h(q) / 2); };
  for (let i = 0; i < 4; i++) for (let k = 0; k < n; k += s) trave(M, P(k, i), P(Math.min(n, k + s), i), c, c, u, false);
  for (let k = 0; k <= n; k++) for (let i = 0; i < 4; i++) { if (!no(k, i, 0)) asta(M, ...corta(P(k, i), P(k, i + 1), c * .52), r); if (k < n && !no(k, i, 1)) asta(M, ...((k + i) % 2 ? corta(P(k, i), P(k + 1, i + 1), c * .72) : corta(P(k, i + 1), P(k + 1, i), c * .72)), r); }
  if (op.nodi) for (let k = 0; k <= n; k++) for (let i = 0; i < 4; i++) for (const g of [i, i + 3]) { const [x0, y0] = L[i], j = L[g & 3], e = L[(g + 1) & 3], m = V.n(V.add(V.per(u, j[0] + e[0]), v, j[1] + e[1])), w1 = V.n(V.add(V.per(u, (x0 === j[0] && y0 === j[1] ? e[0] - j[0] : j[0] - e[0])), v, (x0 === j[0] && y0 === j[1] ? e[1] - j[1] : j[1] - e[1]))), o = V.add(P(k, i), m, c * .53), s = op.nodi; M.poli([V.add(o, t, -s), V.add(o, t, s), V.add(V.add(o, t, s * .55), w1, s * 1.1), V.add(V.add(o, t, -s * .55), w1, s * 1.1)], m); }
  return P;
}
/** Accorcia un'asta di s metri da tutte e due le parti */
export const corta = (a, b, s) => { const d = V.n(V.sub(b, a)); return [V.add(a, d, s), V.add(b, d, -s)]; };
/** Parete di lamiera grecata da a a b, dalla quota y0 fino ad alto(u); buchi: [u0, u1, y0, y1]. Guarda a sinistra di chi va da b verso a. */
export function parete(M, a, b, y0, alto, buchi, op = {}) {
  const d = V.n(V.sub(b, a)), o = [-d[2], 0, d[0]], L = V.l(V.sub(b, a)), p = op.passo ?? .52, n = Math.floor(L / p) * 4, onda = [[0, 0], [.38 * p, 0], [.5 * p, 1], [.88 * p, 1], [p, 0]], g = a[0] * 3 + a[2];
  grecata(M, n, k => { const u = (Math.floor(k / 4) + (k % 4 + .5) / 4) * p; let t = [[y0, alto(u)]]; for (const [u0, u1, h0, h1] of buchi) if (u > u0 && u < u1) t = t.flatMap(([q, e]) => [[q, Math.min(e, h0)], [Math.max(q, h1), e]].filter(([q, e]) => e > q + .05)); return t; }, (u, v, h) => { const x = Math.min(u, L), c = h * .055 + .06 * rum(x * .6 + g, v * .7); return [a[0] + d[0] * x + o[0] * c, v, a[2] + d[2] * x + o[2] * c]; }, { onda, nv: op.nv ?? 2 });
}
/** Pietra spaccata: un blocco tagliato da piani a caso. Le facce sono poligoni veri, grandi e piccole come nella roccia rotta dal piccone. k: schiacciamento; op.n tagli, op.su verso in cui sta coricata (il pendio), op.sotto tiene anche le facce appoggiate. */
export function pietra(M, c, g, seme, k = [1.1, .75, 1], op = {}) {
  const r = caso(seme * 977 + 13), su = op.su || [0, 1, 0], R1 = ruota((r() - .5) * .6, r() * 6.28318, (r() - .5) * .6), R2 = versoY(su), R = op.su ? p => R2(R1(p)) : R1, col = M.col; let F = [];
  for (let q = 0; q < 3; q++) for (const s of [-1, 1]) F.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const o = [0, 0, 0]; o[q] = s; o[(q + 1) % 3] = x; o[(q + 2) % 3] = y; return o; }));
  for (let q = 0; q < (op.n ?? (g < .3 ? 3 : g < .55 ? 5 : 8)); q++) {
    const n = V.n([r() - .5, r() - .5, r() - .5]), h = .66 + .34 * r(), t = [];
    F = F.map(f => { const o = []; f.forEach((a, i) => { const e = f[(i + 1) % f.length], x = V.p(a, n) - h, y = V.p(e, n) - h; if (x <= 0) o.push(a); if (x * y < 0) { const z = V.mix(a, e, x / (x - y)); o.push(z); t.push(z); } }); return o; }).filter(f => f.length > 2); if (t.length < 5) continue;
    const m = V.per(t.reduce((a, e) => V.add(a, e)), 1 / t.length), u = V.n(V.x(n, Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), w = V.x(n, u), an = p => Math.atan2(V.p(V.sub(p, m), w), V.p(V.sub(p, m), u)); t.sort((a, e) => an(a) - an(e)); const f = t.filter((p, i) => V.l(V.sub(p, t[(i + 1) % t.length])) > .03); if (f.length > 2) F.push(f);
  }
  for (const f of F) { const P = f.map(p => V.add(R(p.map((x, i) => x * k[i] * g * .80)), c)), o = V.per(P.reduce((a, e) => V.add(a, e)), 1 / P.length); let n = [0, 0, 0]; P.forEach((a, i) => { n = V.add(n, V.x(V.sub(a, o), V.sub(P[(i + 1) % P.length], o))); }); n = V.n(n); if (V.p(n, V.sub(o, c)) < 0) n = V.per(n, -1); if (V.p(n, su) < -.45 && !op.sotto) continue; M.col = V.per(col, .84 + .32 * r()); M.poli(P, n); } M.col = col;
}
/** Forma di un mucchio: angolo t, distanza dal centro q (0..1, oltre 1 va sotto terra) -> punto */
export const forma = (c, a, b, h, seme, op = {}) => {
  const cg = Math.cos(op.g ?? 0), sg = Math.sin(op.g ?? 0), pt = op.piatto ?? .10, terra = c[1] === 0;
  return (t, q) => { const k = 1 + .30 * rum(Math.cos(t) * 1.3 + seme * 7, Math.sin(t) * 1.3), x = Math.cos(t) * a * q * k, z = Math.sin(t) * b * q * k, d = lim((q - pt) / (1 - pt), 0, 1), y = h * Math.pow(1 - d, 1.12) * (1 + .28 * rum(x * .55 + seme * 3, z * .55)) + .30 * rum(x * 1.3 + seme, z * 1.3) * (1 - d * d); return [c[0] + x * cg - z * sg, c[1] + (q > 1.01 ? -.45 : q >= 1 ? (terra ? .02 : -.35) : y), c[2] + x * sg + z * cg]; };
};
/** Mucchio di minerale: c centro, a e b raggi, h altezza; op: n spicchi, m giri, g rotazione, sassi [quanti, quanto grossi], piatto (0..1) cima spianata, rame (0..1) quanto verde */
export function mucchio(M, c, a, b, h, seme, op = {}) {
  const n = op.n ?? 18, m = op.m ?? 5, r = caso(seme * 31 + 5), col = op.col || ROCCIA, J = c[1] === 0 ? m + 1 : m, salto = Math.min(.24, h * .10), S = forma(c, a, b, h, seme, op);
  // l'ultimo giro va sotto terra: così il piede del mucchio non diventa nero
  const G = []; for (let j = 0; j <= J; j++) for (let i = 0; i < n; i++) { const p = S((i + (j % 2) * .5 + (j && j < m ? .7 * (r() - .5) : 0)) / n * 6.28318, j > m ? 1.06 : Math.pow((j + (j && j < m ? .5 * (r() - .5) : 0)) / m, .9)); G.push(j && j < m ? [p[0], Math.max(c[1] + .10, p[1] + salto * 2 * (r() - .5)), p[2]] : p); }
  const F = []; for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const k = (a, b) => b * n + a % n, [A, B, C, D] = [k(i, j), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)]; for (const f of j % 2 ? [[A, B, C], [A, C, D]] : [[A, B, D], [B, C, D]]) if (j || f[0] !== A || f[1] !== B || f[2] !== D) F.push(f); }
  const N = G.map(() => [0, 0, 0]), Q = F.map(([x, y, z]) => { const v = V.x(V.sub(G[y], G[x]), V.sub(G[z], G[x])); for (const k of [x, y, z]) N[k] = V.add(N[k], v); return V.n(v); }); M.vernice(col, op.grana ?? .37, .95);
  const tinta = G.map(p => V.mix([col[0] * .95, col[1] * .86, col[2] * .78], RAME, lim(1.5 * rum(p[0] * .30 + seme, p[2] * .30 + 4) - .12 + (op.rame ?? 0), 0, .6)));
  F.forEach((f, k) => { const l = .84 + .30 * r(); M.tri(...f.map(x => { M.col = V.per(tinta[x], l); return M.vert(G[x], V.n(V.add(Q[k], V.n(N[x]), .8))); })); });
  const [ns, gs] = op.sassi || [0, 0]; for (let k = 0; k < ns; k++) {
    const t = r() * 6.28318, q = .30 + .82 * Math.sqrt(r()), e = Math.min(.95, q), p = S(t, e), s = gs * (.42 + .95 * r() ** 2), f = q > .97 ? 1 + (q - .97) * 2.2 : 1; let su = V.n(V.x(V.sub(S(t + .12, e), S(t - .12, e)), V.sub(S(t, e + .05), S(t, e - .05)))); if (su[1] < 0) su = V.per(su, -1);
    roccia(M, r() < .16 ? V.mix(col, RAME, .7) : V.per(col, .78 + .45 * r())); if (f > 1) pietra(M, [c[0] + (p[0] - c[0]) * f * 1.05, s * .20, c[2] + (p[2] - c[2]) * f * 1.05], s, seme * 50 + k, [1.1, .8, 1]); else pietra(M, V.add(p, su, s * -.14), s, seme * 50 + k, [1.1, .72, 1], { su });
  }
}
/** Rullo a spigoli vivi con il mozzo che sporge */
export const rullo = (M, c, asse, r, h, seg) => { M.tornio([[r, -h], [r, h]], seg, c, asse); M.tornio([[r, h], [r * .42, h - .05]], seg, c, asse); M.tornio([[r * .42, h - .05], [r * .36, h + .09], [.0004, h + .10]], 7, c, asse); };
/** Ferro coperto di ruggine vecchia: sta in basso ma non si copre di sabbia come il resto */
export const rugginoso = (M, k = 1) => M.mat(V.per([.150, .082, .054], k), .72, 0, 0, TIPO.OSSO);
/** Anello a spigoli vivi: volani, cerchi. r0 e r1 raggi, h mezza larghezza */
export const cerchio = (M, c, asse, r0, r1, h, seg) => { for (const p of [[[r1, -h], [r1, h]], [[r1, h], [r0, h]], [[r0, h], [r0, -h]], [[r0, -h], [r1, -h]]]) M.tornio(p, seg, c, asse); };
/** Ruota piena vista da un lato solo: rulli, carrucole */
export const disco = (M, c, asse, r, h, seg = 9) => M.tornio([[r, -h], [r, h], [r * .66, h * 1.05], [r * .55, h * .5], [.0004, h * .8]], seg, c, asse);
/** Dente di acciaio: c base, d direzione, l e n versori di larghezza e altezza */
export function dente(M, c, d, l, n, w, h, lungo) { const q = (x, y) => V.add(V.add(c, l, x * w / 2), n, y * h / 2), p = x => V.add(V.add(V.add(c, d, lungo), l, x * w * .36), n, -h * .1); M.poli([q(-1, 1), q(1, 1), p(1), p(-1)], V.add(n, d, .4)); M.poli([q(-1, -1), q(1, -1), p(1), p(-1)], V.add(V.per(n, -1), d, .1)); for (const s of [1, -1]) M.poli([q(s, -1), q(s, 1), p(s)], V.per(l, s)); }
/** Ringhiera lungo i punti (quota del pavimento): paletti ogni metro e mezzo, due correnti; op.manca(k) toglie un tratto, op.h altezza */
export function ringhiera(M, pt, op = {}) { const h = op.h ?? 1.05, r = op.r ?? .036; for (let q = 1; q < pt.length; q++) { const a = pt[q - 1], b = pt[q], n = Math.max(1, Math.round(V.l(V.sub(b, a)) / 1.6)); for (let k = 0; k < n; k++) { const p = V.mix(a, b, k / n), e = V.mix(a, b, (k + 1) / n); if (op.manca && op.manca(q, k)) { if (k) asta(M, p, V.add(p, [.12, h * .8, .1]), r, 3); continue; } asta(M, p, V.add(p, [0, h, 0]), r, 3); for (const y of [h, h * .52]) asta(M, V.add(p, [0, y, 0]), V.add(e, [0, y, 0]), r, 3); if (q === pt.length - 1 && k === n - 1) asta(M, e, V.add(e, [0, h, 0]), r, 3); } } }

/** Sabbia ammucchiata dal vento contro un muro che va da a a b: fuori = direzione in cui scende, h alta, l larga */
export function cumulo(M, a, b, fuori, h, l, seme = 1, n = 8, col = [.40, .215, .098]) { M.mat(col, .97, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const t = i / n, k = Math.sin(t * 3.14159) ** .7 * (.85 + .5 * rum(t * 3.1, seme)), q = [0, .3, .65, 1][j], p = V.add(V.mix(a, b, t), fuori, l * q * (.45 + .55 * k)); return [p[0], h * k * [1, .62, .20, 0][j] - .04 * (j === 3 || k < .05 ? 1 : 0), p[2]]; }, n, 3, { gira: V.x(V.sub(b, a), fuori)[1] < 0 }); }

// ------------------------------------------------------------------ blocchi solidi
/** Scatola girata di g attorno a Y: c centro, h mezze misure */
export const blocco = (c, h, g = 0) => { const R = ruota(0, g, 0), o = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) o.push(V.add(R([x * h[0], y * h[1], z * h[2]]), c)); return o; };
/** Tronco di n lati fra a (raggio r0) e b (raggio r1): pali, fusti, gomme, monti di sassi */
export const tronco = (a, b, r0, r1 = r0, n = 6) => { const R = versoY(V.sub(b, a)), q = (c, r) => Array.from({ length: n }, (_, k) => V.add(c, R([Math.cos((k + .5) / n * 6.28318) * r, 0, Math.sin((k + .5) / n * 6.28318) * r]))); return [...q(a, r0), ...q(b, r1)]; };
/** Porta dei blocchi dal riferimento di un pezzo (origine o, girato di g) a quello del luogo */
export const sposta = (o, g, L) => L.map(b => b.map(p => V.add(ruota(0, g, 0)(p), o)));
