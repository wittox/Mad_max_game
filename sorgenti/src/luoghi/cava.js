// Il fondo della cava: una scavatrice a ruota di tazze morta da decenni, con le zanne di lamiera che le ha saldato qualcuno. Il mezzo sta sotto il braccio.
// Attorno: frantoio, nastro trasportatore crollato, mucchi di minerale, binari con due carrelli, una gru bassa.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { foglio, grecata, trave, putrella, asta, fune, dado, dadi, pneumatico, bidone, ritaglio, scritta, cornoLamiera, blocco, tronco, sposta } from './distributore.js';

export const GRIGIO = [.25, .345, .355], CREMA = [.50, .43, .31], ROSSO = [.38, .070, .030], GIALLO = [.52, .30, .055], LEGNO = [.17, .105, .062], ROCCIA = [.265, .142, .082], RAME = [.12, .235, .175];
export const cemento = (M, c = [.30, .265, .225]) => M.mat(c, .92, 0, 0, TIPO.OSSO), legno = (M, c = LEGNO) => M.mat(c, .9, 0, 0, TIPO.OSSO), roccia = (M, c = ROCCIA) => M.mat(c, .95, 0, 0, TIPO.OSSO);

// ------------------------------------------------------------------ attrezzi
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
const forma = (c, a, b, h, seme, op = {}) => {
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
function dente(M, c, d, l, n, w, h, lungo) { const q = (x, y) => V.add(V.add(c, l, x * w / 2), n, y * h / 2), p = x => V.add(V.add(V.add(c, d, lungo), l, x * w * .36), n, -h * .1); M.poli([q(-1, 1), q(1, 1), p(1), p(-1)], V.add(n, d, .4)); M.poli([q(-1, -1), q(1, -1), p(1), p(-1)], V.add(V.per(n, -1), d, .1)); for (const s of [1, -1]) M.poli([q(s, -1), q(s, 1), p(s)], V.per(l, s)); }
/** Ringhiera lungo i punti (quota del pavimento): paletti ogni metro e mezzo, due correnti; op.manca(k) toglie un tratto, op.h altezza */
export function ringhiera(M, pt, op = {}) { const h = op.h ?? 1.05, r = op.r ?? .036; for (let q = 1; q < pt.length; q++) { const a = pt[q - 1], b = pt[q], n = Math.max(1, Math.round(V.l(V.sub(b, a)) / 1.6)); for (let k = 0; k < n; k++) { const p = V.mix(a, b, k / n), e = V.mix(a, b, (k + 1) / n); if (op.manca && op.manca(q, k)) { if (k) asta(M, p, V.add(p, [.12, h * .8, .1]), r, 3); continue; } asta(M, p, V.add(p, [0, h, 0]), r, 3); for (const y of [h, h * .52]) asta(M, V.add(p, [0, y, 0]), V.add(e, [0, y, 0]), r, 3); if (q === pt.length - 1 && k === n - 1) asta(M, e, V.add(e, [0, h, 0]), r, 3); } } }

// ------------------------------------------------------------------ scavatrice: tutto nel suo riferimento, X di traverso (x < 0 guarda la strada), Z lungo il braccio
const SC = [-11, 0, -9], SG = Math.atan2(21.5, 17), PERNO = [0, 14.6, 2], MOZZO = [0, 6, 27.4];
const scava = f => M => M.con(SC, ruota(0, SG, 0), 1, () => f(M));
/** Punto sull'asse del braccio, t da 0 (perno) a 1 (mozzo della ruota), con la pancia che ha preso negli anni */
const asse = t => V.add(V.mix(PERNO, MOZZO, t), [0, -.9 * t * (1 - t), 0]);

/** Cingoli: maglie una per una lungo il giro. Dalla parte della strada la catena si è aperta ed è rimasta distesa davanti. */
const cingoli = scava(M => {
  const R = 1.2, L = 4.7, Y = 1.38, W = 1.12, r = caso(3);
  for (const s of [1, -1]) {
    const x0 = s * 3.5, rotto = s < 0, davanti = rotto ? 7.3 : L, sosta = rotto ? 7.0 : 2 * L, A = Math.PI * R;
    const G = q => { // q metri lungo la catena -> z, y, tangente z, tangente y
      if (q < davanti + L) return [davanti - q, Y - R, -1, 0]; q -= davanti + L; if (q < A) { const a = q / R; return [-L - Math.sin(a) * R, Y - Math.cos(a) * R, -Math.cos(a), Math.sin(a)]; } q -= A; if (q < sosta) return [-L + q, Y + R - .10 * Math.sin(q / 2.1 * 3.14159) ** 2, 1, 0]; q -= sosta;
      if (!rotto) { const a = q / R; return [L + Math.sin(a) * R, Y + Math.cos(a) * R, Math.cos(a), -Math.sin(a)]; } const a = Math.min(1.5, q / .5); return [-L + sosta + Math.sin(a) * .5, Y + R - (1 - Math.cos(a)) * .5 - Math.max(0, q - .75), Math.cos(a), -Math.sin(a)]; };
    const tot = davanti + L + A + sosta + (rotto ? 1.9 : A), n = Math.round(tot / .82); M.ferro(.62, [.17, .13, .10]);
    for (let k = 0; k < n; k++) {
      const q = (k + .5) * tot / n, [z, y, tz, ty] = G(q), st = rotto && q < 3 ? (3 - q) * .07 : 0, x = x0 - st * 1.8 + .04 * (r() - .5), P = (u, a, h) => [x + u + st * a * 2, y + a * ty + h * tz, z + a * tz - h * ty], pr = [[-.39, .13], [-.08, .13], [0, .32], [.08, .13], [.39, .13]];
      if (tz > -.98) for (let i = 0; i < 4; i++) { const [a, h] = pr[i], [b, e] = pr[i + 1], da = b - a, dh = e - h; M.poli([P(-W, a, h), P(W, a, h), P(W, b, e), P(-W, b, e)], [0, -dh * ty + da * tz, -dh * tz - da * ty]); }
      M.poli([P(-W, -.39, 0), P(W, -.39, 0), P(W, .39, 0), P(-W, .39, 0)], [0, -tz, ty]); for (const g of [1, -1]) { M.poli([P(g * W, -.39, 0), P(g * W, -.39, .13), P(g * W, .39, .13), P(g * W, .39, 0)], [g, 0, 0]); M.poli([P(g * W, -.08, .13), P(g * W, 0, .32), P(g * W, .08, .13)], [g, 0, 0]); }
    }
    // telaio del cingolo, ruote grandi, rulli
    M.vernice(GRIGIO, .55); trave(M, [x0, 1.42, -3.5], [x0, 1.42, 3.5], 1.2, .86); for (let k = 0; k < 6; k++) trave(M, [x0 + s * .63, 1.02, -3.0 + k * 1.2], [x0 + s * .63, 1.80, -3.0 + k * 1.2], .08, .14, [0, 0, 1]); trave(M, [x0 + s * .62, 1.86, -3.5], [x0 + s * .62, 1.86, 3.5], .20, .07); M.ferro(.66, [.15, .115, .09]);
    for (let k = 0; k < 6; k++) { rugginoso(M, .8 + .3 * r()); const c = [x0 + s * .36, .66, -3.05 + k * 1.22]; if (s < 0) rullo(M, c, [s, 0, 0], .47, .46, 11); else disco(M, c, [s, 0, 0], .47, .50, 6); } M.ferro(.66, [.15, .115, .09]); for (const z of [-2.4, 0, 2.4]) disco(M, [x0 + s * .36, 2.22, z], [s, 0, 0], .21, .50, s < 0 ? 7 : 5);
    for (const g of [1, -1]) { const c = [x0, Y, g * L]; M.ferro(.6, [.19, .14, .105]); M.tornio([[1.08, -.68], [1.08, .68], [.92, .72], [.80, .42], [.40, .38], [.34, .78], [.0004, .82]], s < 0 ? 15 : 11, c, [s, 0, 0]); if (rotto && g > 0) for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28318, d = [0, Math.sin(a), Math.cos(a)]; dente(M, V.add(c, d, 1.04), d, [1, 0, 0], V.x([1, 0, 0], d), .85, .30, .22); } }
  }
});

/** Carro: il corpo di lamiera che tiene i cingoli, la ralla dentata, il piano girevole con le nervature e la ringhiera */
const PIANO = 4.55, ORLO = [[-3.7, -8.8], [3.7, -8.8], [3.7, 3.4], [2.6, 4.8], [-2.6, 4.8], [-3.7, 3.4]];
const base = scava(M => {
  const sg = Math.sign, n = 24; M.vernice(GRIGIO, .55); M.griglia((i, j) => { const a = i / n * 6.28318, c = Math.cos(a), s = Math.sin(a), [y, k, x, z] = [[.62, .25, 2.4, 2.3], [1.5, .25, 2.4, 2.3], [2.5, .7, 2.5, 2.45], [3.12, 1, 2.5, 2.5]][j]; return [sg(c) * Math.abs(c) ** k * x, y, sg(s) * Math.abs(s) ** k * z]; }, n, 3, { chiusa: true, gira: true });
  for (const s of [1, -1]) for (const z of [-1.55, 1.55]) { trave(M, [s * 1.9, 1.62, z], [s * 3.2, 1.30, z * 1.12], .80, .92); trave(M, [s * 2.35, 2.05, z * .98], [s * 2.40, 2.95, z * .72], .10, .5, [s, 0, 0]); }
  M.ferro(.6, [.17, .125, .095]); const N = 38; M.griglia((i, j) => { const a = i / N * 6.28318, d = i % 2, [q, y] = [[2.45, 3.08], [d ? 2.98 : 3.12, 3.10], [d ? 2.98 : 3.12, 3.36], [2.78, 3.40], [2.78, 3.62], [3.12, 3.64], [3.12, 3.98]][j]; return [Math.cos(a) * q, y, Math.sin(a) * q]; }, N, 6, { chiusa: true, gira: true });
  // piano: due lamiere, l'anima arretrata, le nervature, le ali
  M.vernice(GRIGIO, .5); const alto = PIANO, basso = 3.98, giro = ORLO.map(([x, z]) => [x, 0, z]); ritaglio(M, ORLO.map(([x, z]) => [x, -z]), .05, [0, alto - .025, 0], [1, 0, 0], [0, 0, -1]); ritaglio(M, ORLO.map(([x, z]) => [x * .985, -z * .985]), .05, [0, basso + .025, 0], [1, 0, 0], [0, 0, -1]);
  giro.forEach((a, k) => { const b = giro[(k + 1) % 6], d = V.n(V.sub(b, a)), o = [-d[2], 0, d[0]].map(x => x * (V.p([-d[2], 0, d[0]], V.mix(a, b, .5)) > 0 ? 1 : -1)), l = V.l(V.sub(b, a)), m = Math.round(l / 1.15), P = (t, y, g) => { const p = V.add(V.mix(a, b, t), o, g); return [p[0], y, p[2]]; }; M.poli([P(0, basso, -.12), P(1, basso, -.12), P(1, alto, -.12), P(0, alto, -.12)], o); for (let i = 1; i < m; i++) trave(M, P(i / m, basso + .05, -.05), P(i / m, alto - .05, -.05), .05, .14, d, false); });
  M.vernice(GIALLO, .55); ringhiera(M, [[-2.6, alto, 4.7], [-3.6, alto, 3.35], [-3.6, alto, -1.0]], { manca: (q, k) => q === 2 && k === 1 }); ringhiera(M, [[2.6, alto, 4.7], [3.6, alto, 3.35], [3.6, alto, -8.7], [-3.6, alto, -8.7], [-3.6, alto, -2.6]], { manca: (q, k) => q === 3 && k === 2 });
});

/** Torre: quattro gambe con le croci, il perno del braccio, il cavalletto alto che regge tutto con le funi */
const CIMA = [0, 25.2, -2.3];
const torre = scava(M => {
  M.vernice(GRIGIO, .48); traliccio(M, [0, PIANO, 1.3], [0, 14.7, 1.6], q => mix(5.2, 2.7, q), q => mix(5.0, 2.0, q), 3, { su: [0, 0, 1], c: .42, r: .085, nodi: .34 });
  for (const s of [1, -1]) { ritaglio(M, [[-1.2, 13.7], [1.5, 13.7], [1.9, 14.4], [1.0, 15.3], [-.2, 15.3], [-1.3, 14.6]], .12, [s * 1.38, 0, 1.0], [0, 0, 1], [0, 1, 0]); } M.ferro(.5, [.24, .18, .13]); M.tubo([[-1.75, PERNO[1], PERNO[2]], [1.75, PERNO[1], PERNO[2]]], .27, 9);
  // cavalletto
  M.vernice(GRIGIO, .5); const g = (s, t) => [s * mix(1.25, .42, t), mix(14.9, CIMA[1], t), mix(.5, CIMA[2], t)]; for (const s of [1, -1]) { for (const [a, b] of [[0, .10], [.10, .93], [.93, 1]]) trave(M, g(s, a), g(s, b), .34, .40, [0, 0, 1], false); trave(M, [s * 1.2, 15.2, 2.2], g(s, .44), .20, .22, [0, 0, 1], false); } for (let k = 1; k < 6; k++) { const t = k / 6; trave(M, ...corta(g(-1, t), g(1, t), .19), .16, .16, [0, 0, 1], false); if (k < 5) asta(M, ...corta(g(k % 2 ? 1 : -1, t), g(k % 2 ? -1 : 1, t + 1 / 6), .24), .06); }
  M.ferro(.55, [.20, .15, .11]); trave(M, [-.75, CIMA[1], CIMA[2]], [.75, CIMA[1], CIMA[2]], .5, .42); for (const s of [1, -1]) for (const z of [-.35, .35]) M.tornio([[.42, -.10], [.62, -.12], [.52, 0], [.62, .12], [.42, .10]], 12, [s * .55, CIMA[1] + .30, CIMA[2] + z], [1, 0, 0]);
  asta(M, [0, 25.4, CIMA[2]], [.12, 28.2, CIMA[2] - .1], .06, 5);
  // funi: verso il braccio e verso la zavorra; una si è spezzata e penzola
  M.ferro(.6, [.11, .10, .09]); for (const s of [1, -1]) { const c = [s * .55, CIMA[1] + .3, CIMA[2]]; for (const t of [.46, .84]) if (s < 0 || t < .5) M.tubo([c, V.add(asse(t), [s * .95, .95, 0])], .055, 5, { aperto: true }); M.tubo([c, [s * 1.0, 14.4, -9.4]], .06, 5, { aperto: true }); }
  M.tubo(morbida([[.55, CIMA[1] + .3, CIMA[2]], [.95, 23.6, -.9], [1.25, 20.5, -.3], [1.45, 17.0, .4], [1.9, 14.2, .3], [2.3, 11.6, .9]], 3), .055, 5, { aperto: true });
});

// ------------------------------------------------------------------ braccio
const FINE = .785, LARGO = q => mix(2.4, 2.0, q), ALTO = q => mix(1.35, 1.55, q) + .65 * Math.sin(lim(q * 1.05, 0, 1) * 3.14159);
const OCCHI = [[2.1, 9.1, 22.5], [-2.1, 9.1, 22.5]];
const braccio = scava(M => {
  const n = 8, b = asse(FINE), C = q => asse(q * FINE), sopra = q => V.add(C(q), [0, ALTO(q) / 2 + .32, 0]), r = caso(14);
  M.vernice(GRIGIO, .46); traliccio(M, PERNO, b, LARGO, ALTO, n, { c: .23, r: .06, passo: 2, nodi: .26, freccia: q => V.sub(C(q), V.mix(PERNO, b, q)), manca: (k, i, g) => g && ((k === 5 && i === 2) || (k === 2 && i === 1) || (k === 6 && i === 0)) });
  // rulli e nastro di gomma: arriva a tre quarti, poi è scivolato di lato e pende
  M.ferro(.6, [.19, .14, .105]); for (let k = 0; k <= n * 2; k++) { const p = sopra(k / n / 2); trave(M, V.add(p, [-.78, -.26, 0]), V.add(p, [.78, -.26, 0]), .10, .10, [0, 1, 0]); if (k > 11 || k % 2) for (const s of [1, -1]) asta(M, V.add(p, [s * .36, -.12, 0]), V.add(p, [s * .74, .02, 0]), .07, 5); if (k > 11) asta(M, V.add(p, [-.36, -.13, 0]), V.add(p, [.36, -.13, 0]), .07, 5); }
  M.gomma(.045, .85); const sez = [[-.72, .12], [-.36, -.03], [.36, -.03], [.72, .12]]; M.griglia((i, j) => { const q = j / 16 * .70, p = sopra(q), [x, y] = sez[i], c = lim((j - 13) / 3, 0, 1) ** 2; return [x + c * -.75, p[1] + y - .03 * Math.abs(Math.sin(j * 1.57)) - c * (x < 0 ? .22 : -.06), p[2]]; }, 3, 16);
  M.griglia((i, j) => { const q = .695 + (i - .5) * .045, p = sopra(q), t = j / 7, x = [-.95, -1.5, -1.98, -2.12, -2.16, -2.10, -2.0, -1.95][j], y = [-.10, -.02, -.35, -.95, -1.65, -2.4, -3.1, -3.7 - .35 * (i ? 1 : 0)][j]; return [x + .08 * rum(i * 2, j), p[1] + y, p[2] + .28 * t * t * (i ? 1 : -.4) + .10 * rum(i, t * 5)]; }, 1, 7);
  // passerella con la ringhiera dalla parte della strada: manca un pezzo, un altro penzola
  const L = q => { const p = C(q); return [-LARGO(q) / 2 - .58, p[1] - ALTO(q) / 2 + .16, p[2]]; }; M.vernice(GIALLO, .58); for (let k = 0; k < n; k++) { if (k === 4) continue; const a = L((k + .03) / n), e = L((k + .97) / n); if (k === 5) { a[1] -= 1.1; a[0] -= .15; } trave(M, a, e, .74, .07); if (k !== 5) { asta(M, V.add(L(k / n), [.42, -.05, 0]), V.add(L(k / n), [-.36, -.05, 0]), .045); asta(M, V.add(L(k / n), [-.34, -.06, 0]), V.add(L(k / n), [.42, -.42, 0]), .04, 3); } }
  ringhiera(M, [0, 1, 2, 3, 4].map(k => V.add(L(k / n), [-.34, .03, 0]))); ringhiera(M, [6, 7, 7.9].map(k => V.add(L(k / n), [-.34, .03, 0])));
  // testa: traversa e due bracci scatolati che tengono la ruota in mezzo
  const T = asse(FINE); M.vernice(GRIGIO, .5); trave(M, [-1.20, T[1], T[2] + .12], [1.20, T[1], T[2] + .12], .55, 1.75, [0, 1, 0], false); for (const s of [1, -1]) { ritaglio(M, [[21.7, 6.75], [23.4, 6.2], [26.6, 5.25], [27.6, 5.15], [28.25, 5.7], [28.25, 6.35], [27.6, 6.9], [24.4, 8.1], [21.7, 8.75]], .34, [s * 1.38, 0, 0], [0, 0, 1], [0, 1, 0], { buchi: [[[23.0, 7.1], [24.6, 6.65], [24.4, 7.35], [23.0, 7.8]]] }); M.ferro(.5, [.22, .17, .12]); M.tornio([[.80, -.02], [.80, .10], [.62, .14], [.55, .34], [.30, .38], [.0004, .38]], 12, [s * 1.55, 6, 27.4], [s, 0, 0]); for (let k = 0; k < 8; k++) dado(M, [s * 1.66, 6 + Math.sin(k * .785) * .70, 27.4 + Math.cos(k * .785) * .70], [s, 0, 0], .07); M.vernice(GRIGIO, .5); }
  // riduttore e motori, dalla parte della strada
  M.vernice(ROSSO, .55); trave(M, [-1.62, 7.25, 24.3], [-2.55, 7.25, 24.3], 1.5, 1.15, [0, 1, 0]); M.vernice(CREMA, .5); for (const z of [23.95, 24.75]) M.tornio([[.30, 0], [.34, .05], [.34, .95], [.26, 1.02], [.22, 1.16], [.0004, 1.18]], 9, [-2.1, 7.8, z], [-.1, 1, .05]); for (let k = 0; k < 4; k++) trave(M, [-1.7 - k * .22, 6.7, 25.08], [-1.7 - k * .22, 7.75, 25.08], .05, .10, [0, 0, 1], false);
  // zanne: due archi di lamiera saldata che abbracciano la ruota
  M.vernice([.47, .41, .31], .40, .55); for (const s of [1, -1]) cornoLamiera(M, [[s * 1.5, 7.3, 23.2], [s * 2.7, 6.3, 25.0], [s * 3.7, 4.7, 28.0], [s * 3.9, 3.85, 31.2], [s * 3.55, 4.15, 33.4], [s * 2.85, 5.4, 35.0], [s * (s > 0 ? 1.9 : 2.2), s > 0 ? 7.6 : 6.7, s > 0 ? 36.0 : 35.6]], .62, 8, 8, 1.35);
  // occhi: due mezzi fusti saldati alla testa, sempre accesi
  for (const s of [1, -1]) { M.ferro(.75, [.15, .11, .085]); trave(M, [s * 1.35, 8.35, 22.5], [s * 2.05, 8.75, 22.5], .16, .16); M.tornio([[.0004, -.30], [.24, -.27], [.42, -.10], [.48, .22]], 10, OCCHI[s > 0 ? 0 : 1], [0, 1, 0]); M.mat([.60, .14, .025], .8, 0, 0, TIPO.GOMMA); M.tornio([[.42, 0], [.20, .07], [.0004, .10]], 8, OCCHI[s > 0 ? 0 : 1], [0, 1, 0]); }
  M.ferro(.6, [.17, .13, .10]); for (const s of [1, -1]) { M.tornio([[.70, -.10], [.78, -.08], [.78, .12], [.66, .16]], 12, [s * 1.62, 7.22, 23.35], [s * .8, -.45, .75].map(x => x)); asta(M, [s * 1.5, 5.9, 25.0], [s * 3.1, 5.7, 26.4], .08, 5); }
});

/** Ruota di tazze: cerchione scatolato, raggi a V, mozzo, dieci tazze con i denti. Una manca, una è appesa per un perno. */
const ruotaTazze = scava(M => M.con(MOZZO, ruota(.10, 0, 0), 1, () => {
  const N = 10, r = caso(23), P = (x, q, a) => [x, Math.sin(a) * q, Math.cos(a) * q], n = 40, fascia = (x0, q0, x1, q1, g) => M.griglia((i, j) => P(j ? x1 : x0, j ? q1 : q0, i / n * 6.28318), n, 1, { chiusa: true, gira: g });
  M.vernice(ROSSO, .50); fascia(-.46, 3.86, .46, 3.86, true); fascia(.46, 3.86, .40, 3.18, true); fascia(-.40, 3.18, -.46, 3.86, true); fascia(.40, 3.18, -.40, 3.18, true);
  M.ferro(.55, [.20, .15, .11]); for (let k = 0; k < N; k++) for (const s of [1, -1]) { const a = (k + .5) / N * 6.28318; trave(M, P(s * .455, 3.26, a), P(s * .485, 3.80, a), .62, .06, [1, 0, 0], false); }
  M.vernice(ROSSO, .48); for (let k = 0; k < N; k++) for (const s of [1, -1]) { const a = (k + (s > 0 ? 0 : .5)) / N * 6.28318, d = P(0, 1, a), t = P(0, 1, a + 1.5708); trave(M, V.add([s * .70, 0, 0], d, 1.09), V.add([s * .20, 0, 0], d, 3.11), .36, .16, [1, 0, 0], false); M.poli([V.add(V.add([s * .30, 0, 0], d, 3.13), t, -.44), V.add(V.add([s * .30, 0, 0], d, 3.13), t, .44), V.add([s * .42, 0, 0], d, 2.5)], [s, 0, 0]); }
  M.ferro(.55, [.21, .16, .115]); M.tornio([[.42, -1.22], [.62, -1.2], [.66, -1.0], [1.02, -.95], [1.05, -.62], [.70, -.5], [.70, .5], [1.05, .62], [1.02, .95], [.66, 1.0], [.62, 1.2], [.42, 1.22]], 14, [0, 0, 0], [1, 0, 0]);
  // tazze: gusci di lamiera spessa aperti nel verso di marcia
  for (let k = 0; k < N; k++) {
    if (k === 2) { M.ferro(.7, [.17, .12, .09]); for (const s of [1, -1]) trave(M, P(s * .55, 3.8, (k + .1) / N * 6.28318), P(s * .55, 4.35, (k + .16) / N * 6.28318), .40, .12, [1, 0, 0]); continue; }
    const a0 = (k + .04 * (r() - .5)) / N * 6.28318, storta = k === 8, D = P(0, 1, a0), T = P(0, 1, a0 + 1.5708), O = V.per(D, 3.86), rot = storta ? .55 : 0, q = (x, h, t) => { const c = Math.cos(rot), e = Math.sin(rot), h1 = h * c - t * e, t1 = h * e + t * c; return V.add(V.add(V.add(O, D, h1), T, t1), [1, 0, 0], x + (storta ? .25 * h : 0)); }, g = r() * 9;
    const K = [[1.38, .92], [1.29, .30], [1.02, -.32], [.60, -.70], [.06, -.82]], Z = q(0, 0, 0), U = V.sub(q(0, 0, 1), Z), Wv = V.sub(q(0, 1, 0), Z), am = .10 * r(); M.vernice([.42, .25, .07], .60);
    foglio(M, (i, j) => q((i - 1) * (.95 - .05 * (j > 2 ? j - 2 : 0)), K[j][0] - (i === 1 ? am * Math.sin(j + g) : 0), K[j][1]), 2, 4, { gira: true, sp: .06, retro: Q => Q.ferro(.75, [.16, .115, .085]) });
    for (const s of [1, -1]) ritaglio(M, [[.52, -.02], [.90, 1.34], [.30, 1.25], [-.32, .98], [-.70, .57], [-.82, .02]], .07, q(s * .90, 0, 0), U, Wv); M.ferro(.75, [.16, .115, .085]); for (const e of [0, .05]) M.poli([q(-.9, .05 - e, .5), q(.9, .05 - e, .5), q(.9, .07 - e, -.8), q(-.9, .07 - e, -.8)], V.per(Wv, e ? -1 : 1));
    M.ferro(.5, [.30, .235, .17]); trave(M, q(-.99, 1.37, .86), q(.99, 1.37, .86), .13, .22, Wv); for (let j = 0; j < 3; j++) trave(M, q(0, K[j][0] + .06, K[j][1]), q(0, K[j + 1][0] + .06, K[j + 1][1]), .20, .09, Wv, false);
    const dd = V.sub(q(0, 1.30, 1), q(0, 1.02, 0)), nn = Wv; M.ferro(.42, [.36, .30, .235]); for (let e = 0; e < 5; e++) if (!((k + e * 3) % 11 === 4)) dente(M, q(-.78 + e * .39, 1.40, .95), V.n(dd), [1, 0, 0], V.n(nn), .24, .20, .42);
    M.vernice(ROSSO, .5); if (!storta) for (const s of [1, -1]) trave(M, q(s * .62, -.30, .10), q(s * .62, .12, -.15), .80, .10, [1, 0, 0]);
  }
}));

// ------------------------------------------------------------------ sala macchine, cabina, zavorra, scale
const casa = scava(M => {
  const X = 3.1, Z0 = -8.3, Z1 = -1.75, Y0 = PIANO, Y1 = 7.9, F = 1.05, arco = x => Y1 + F * (Math.cos(x / X * F) - Math.cos(F)) / (1 - Math.cos(F));
  M.vernice(CREMA, .40); const su = () => Y1 + .05, testa = u => arco(lim(u - X, -X, X));
  parete(M, [-X, 0, Z0], [-X, 0, Z1], Y0, su, [[.9, 1.9, 5.7, 7.0], [2.6, 4.3, 5.2, 9], [5.0, 6.0, 5.7, 7.0]]); parete(M, [X, 0, Z1], [X, 0, Z0], Y0, su, [[1.0, 2.1, 5.7, 7.0], [3.2, 4.2, 5.7, 7.0]], { nv: 1 }); parete(M, [-X, 0, Z1], [X, 0, Z1], Y0, testa, [[.8, 1.9, 4, 6.6], [4.1, 5.2, 5.7, 7.0]]); parete(M, [X, 0, Z0], [-X, 0, Z0], Y0, testa, [[2.0, 4.2, 5.4, 7.4]], { nv: 1 });
  // fascia bassa, montanti, architravi
  M.vernice([.10, .20, .21], .5); for (const [a, b] of [[[-X, Z0], [-X, Z1]], [[X, Z1], [X, Z0]], [[X, Z0], [-X, Z0]]]) trave(M, [a[0] * 1.03, Y0 + .30, a[1]], [b[0] * 1.03, Y0 + .30, b[1]], .10, .62); M.ferro(.7, [.20, .15, .11]); for (const x of [-X, X]) for (let k = 0; k < 5; k++) { const z = mix(Z0 + .05, Z1 - .05, k / 4); trave(M, [x * .97, Y0 + .05, z], [x * .97, Y1, z], .16, .16, [0, 0, 1], false); } for (let k = 0; k < 5; k++) { const z = mix(Z0 + .1, Z1 - .1, k / 4); M.tubo([-1, -.5, 0, .5, 1].map(q => [q * X * .96, arco(q * X) - .12, z]), .07, 4, { aperto: true }); }
  for (const x of [-X, X]) trave(M, [x * .97, Y1 - .06, Z0], [x * .97, Y1 - .06, Z1], .14, .20, [0, 1, 0], false);
  // tetto a botte, con un buco e un foglio sollevato
  M.vernice([.31, .30, .27], .58); grecata(M, 26, k => k > 8 && k < 13 ? [[-1, -.35], [.5, 1]] : k === 19 || k === 20 ? [[-1, .4]] : [[-1, 1]], (u, v, h, k) => { const x = v * (X + .28), q = k > 21 && v > .2 ? (v - .2) ** 2 * 1.1 : 0; return [x, arco(x) + .06 + h * .07 + q, Z0 - .25 + u]; }, { onda: [[0, 0], [.27, 1], [.54, 0]], nv: 3, gira: true, sotto: Q => Q.vernice([.16, .12, .095], .6) });
  // dentro: tamburo dell'argano con il cavo, ingranaggio, motore, quadro
  M.ferro(.6, [.22, .165, .12]); M.tornio([[1.05, -1.25], [1.05, -1.15], [.72, -1.1], [.76, 0], [.72, 1.1], [1.05, 1.15], [1.05, 1.25], [.12, 1.27]], 12, [-.4, 6.0, -5.0], [1, 0, 0]); M.vernice(ROSSO, .5); M.griglia((i, j) => { const a = i / 24 * 6.28318, [q, x] = [[1.2, 1.35], [i % 2 ? 1.22 : 1.36, 1.36], [i % 2 ? 1.22 : 1.36, 1.62], [1.0, 1.62]][j]; return [x, 6.0 + Math.sin(a) * q, -5.0 + Math.cos(a) * q]; }, 24, 3, { chiusa: true, gira: true }); M.vernice([.13, .19, .15], .5); trave(M, [-2.2, 5.3, -3.2], [.4, 5.3, -3.2], 1.0, 1.1); M.scatola([1.6, 5.1, -3.1], [.7, .5, .5], .05);
  // sfiatatoi sul tetto e scarico del diesel
  M.ferro(.65, [.20, .15, .11]); for (const [x, z, q] of [[-1.3, -7.2, .42], [1.2, -6.6, .42]]) { const y = arco(x); M.tornio([[q * .7, -.2], [q * .7, .35], [q * 1.25, .42], [q * 1.25, .55], [.0004, .82]], 9, [x, y, z], [0, 1, 0]); } M.tubo(morbida([[2.2, 7.6, -2.8], [2.2, 9.6, -2.8], [2.15, 10.6, -2.9], [2.0, 11.0, -3.3]], 3), .17, 7, { aperto: true });
});
const cabina = scava(M => {
  // cabina del manovratore: vetri inclinati in fuori, tetto con la visiera, porta persa
  M.vernice(GRIGIO, .5); for (const z of [3.1, 5.0]) { trave(M, [-1.2, 9.05, z], [-3.9, 9.05, z], .16, .22, [0, 1, 0]); asta(M, [-1.75, 7.6, z * .8 + .5], [-3.6, 8.95, z], .07, 5); } M.vernice(GIALLO, .5); trave(M, [-2.75, 9.20, 2.7], [-2.75, 9.20, 5.9], 2.3, .08);
  const c = [-2.85, 9.24, 4.35], S = [[-.92, -1.05], [.92, -1.05], [.92, .80], [-.92, .80]], P = (k, y) => { const [x, z] = S[k & 3], t = y / 2.1; return [c[0] + x * (1 + .06 * t), c[1] + y, c[2] + z + (z > 0 ? .42 * lim((y - .75) / 1.35, 0, 1) : 0)]; }; M.vernice(ROSSO, .42);
  for (let k = 0; k < 4; k++) { const e = V.n(V.sub(P(k + 1, 1), P(k, 1))), o = [e[2], 0, -e[0]]; foglio(M, (i, j) => { const p = V.mix(P(k, j * .42), P(k + 1, j * .42), i / 3); return V.add(p, o, .02 * rum(i * 2 + k, j * 2)); }, 3, 2, { gira: true, sp: .05, retro: Q => Q.vernice([.22, .20, .16], .5) }); trave(M, P(k, .84), P(k + 1, .84), .10, .10, [0, 1, 0], false); trave(M, P(k, 2.1), P(k + 1, 2.1), .12, .14, [0, 1, 0], false); trave(M, P(k, .8), P(k, 2.1), .10, .10, [0, 0, 1], false); }
  M.vernice(CREMA, .45); foglio(M, (i, j) => { const x = i / 4 * 2 - 1, z = j / 4 * 2 - 1; return [c[0] + x * 1.12, c[1] + 2.18 + .20 * (1 - x * x) * (1 - .5 * z * z) - (z > .9 ? .10 : 0), c[2] + .12 + z * 1.42]; }, 4, 4, { gira: true, sp: .05 });
  M.mat([.10, .105, .095], .10, 0, 0, TIPO.GOMMA); for (const [k, q] of [[2, [[0, 0], [.6, 0], [.42, .4], [.15, .55], [0, .9]]], [2, [[1, 0], [1, 1], [.55, 1], [.8, .55]]], [1, [[0, 0], [.7, 0], [.3, .5], [0, 1]]], [3, [[.3, 0], [1, 0], [1, .8], [.7, .3]]]]) M.poli(q.map(([u, v]) => V.mix(P(k, .88 + v * 1.18), P(k + 1, .88 + v * 1.18), u)), V.sub(P(k, 1), c));
  M.stoffa([.12, .07, .04]); trave(M, [c[0], c[1] + .50, c[2] - .1], [c[0], c[1] + .64, c[2] - .1], .55, .55, [0, 0, 1]); trave(M, [c[0], c[1] + .62, c[2] - .38], [c[0], c[1] + 1.25, c[2] - .48], .5, .12, [0, 0, 1]); M.ferro(.5); trave(M, [c[0], c[1] + .1, c[2] - .1], [c[0], c[1] + .5, c[2] - .1], .2, .2, [0, 0, 1], false); trave(M, [c[0] - .5, c[1] + .75, c[2] + .55], [c[0] + .5, c[1] + .75, c[2] + .55], .35, .5); for (const x of [-.3, .1]) asta(M, [c[0] + x, c[1] + .9, c[2] + .5], [c[0] + x + .05, c[1] + 1.3, c[2] + .3], .03);
  M.vernice(GIALLO, .55); ringhiera(M, [[-1.65, 9.24, 2.75], [-3.85, 9.24, 2.75]]);
});
const zavorra = scava(M => {
  M.vernice(GRIGIO, .5); traliccio(M, [0, 14.1, .4], [0, 14.2, -10.3], () => 2.3, q => mix(1.7, 1.3, q), 4, { c: .20, r: .055, nodi: .22, manca: (k, i, g) => g && k === 2 && i === 3 });
  // cassone a strisce, pieno di ferraglia; da un angolo squarciato è colata la ghiaia
  const x = 2.0, y0 = 11.7, y1 = 14.7, z0 = -13.9, z1 = -10.4, A = [[-x, z1], [-x, z0], [x, z0], [x, z1]], r = caso(8); for (let k = 0; k < 4; k++) { const a = A[k], b = A[(k + 1) % 4], o = [a[1] - b[1], 0, b[0] - a[0]].map(q => -q), P = (t, v) => { const e = .06 * rum(t * 4 + k * 3, v * 2); const d = V.n(o); return [mix(a[0], b[0], t) + d[0] * e, mix(y0, y1, v), mix(a[1], b[1], t) + d[2] * e]; }; 
    M.vernice(CREMA, .5); foglio(M, (i, j) => P(i / 7, j / 3), 7, 3, { nudo: true, sp: .08, gira: true, buco: (i, j) => k === 1 ? Math.hypot(i - 6.6, (j - .1) * 1.6) - 1.7 + .5 * rum(i * 1.3, j * 1.7) : 1, colore: (i, j) => (i + j) % 4 < 2 ? GIALLO : [.045, .04, .035] }); }
  M.vernice(GRIGIO, .55); for (const y of [y0 + .06, y1 - .06]) for (let k = 0; k < 4; k++) { const a = A[k], b = A[(k + 1) % 4]; trave(M, [a[0] * 1.02, y, a[1]], [b[0] * 1.02, y, b[1]], .22, .20); } M.poli(A.map(([a, b]) => [a * 1.09, y0 - .05, b + (b > -12 ? .15 : -.15)]), [0, -1, 0]); M.mat(ROCCIA, .95, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const u = i / 4 * 2 - 1, v = j / 4 * 2 - 1; return [u * x * .97, y1 - .25 + .65 * (1 - u * u) * (1 - v * v) + .25 * rum(i * 1.4, j * 1.4), mix(z0, z1, j / 4)]; }, 4, 4, { gira: true });
  for (let k = 0; k < 4; k++) { roccia(M, V.per(ROCCIA, .7 + .6 * r())); pietra(M, [(r() - .5) * 2.8, y1 + .25 + .3 * r(), -12.1 + (r() - .5) * 2.2], .35 + .3 * r(), 700 + k); }
  M.ferro(.6, [.13, .11, .10]); fune(M, [-.8, y0, -12.8], [-.8, 6.6, -12.9], 0, .05, 1); fune(M, [.6, y0, -12.2], [1.5, 13.6, -4.5], 1.4, .045, 6);
});
const scale_ = scava(M => {
  // scala a terra: due fianchi, gradini di grigliato, un corrimano solo
  const a = [-3.75, PIANO, -1.8], b = [-8.3, -.15, -1.8]; M.vernice(GIALLO, .55); for (const s of [.42, -.42]) trave(M, V.add(a, [0, -.1, s]), V.add(b, [0, 0, s]), .06, .26, [0, 1, 0]); for (let k = 1; k < 15; k++) { if (k === 6 || k === 11) continue; const p = V.mix(a, b, k / 15); trave(M, V.add(p, [0, 0, -.40]), V.add(p, [0, 0, .40]), .28, .05, [0, 1, 0], false); } const q = [0, 1, 2, 3].map(k => V.add(V.mix(a, b, k / 3), [0, 0, .42])); for (let k = 0; k < 4; k++) asta(M, q[k], V.add(q[k], [0, 1.0, 0]), .04, 4); asta(M, V.add(q[0], [0, 1.0, 0]), V.add(q[3], [0, 1.0, 0]), .04, 4);
  // scala a pioli sulla torre
  const c = [-2.05, PIANO, 3.2], d = [-1.35, 14.3, 2.6]; for (const s of [.24, -.24]) asta(M, V.add(c, [-.25, 0, s]), V.add(d, [-.25, 0, s]), .045); for (let k = 1; k < 19; k++) if (k !== 7 && k !== 8) asta(M, V.add(V.mix(c, d, k / 19), [-.25, 0, -.24]), V.add(V.mix(c, d, k / 19), [-.25, 0, .24]), .03, 3);
});

// ------------------------------------------------------------------ frantoio e nastro
const FR = [16.6, 0, -12.4], FG = -.6;
const frantoio = M => M.con(FR, ruota(0, FG, 0), 1, () => {
  // castello: quattro gambe a doppia T, croci, piano con la ringhiera
  M.vernice(GRIGIO, .58); const g = (s, t, y) => [s * mix(2.5, 2.15, y / 3.1), y, t * mix(2.25, 1.95, y / 3.1)]; for (const s of [1, -1]) for (const t of [1, -1]) putrella(M, g(s, t, -1.2), g(s, t, 3.05), .30, .32, [0, 0, 1], .05); for (const s of [1, -1]) { asta(M, ...corta(g(s, 1, .2), g(s, -1, 2.8), .2), .06); asta(M, ...corta(g(s, -1, .2), g(s, 1, 2.8), .2), .06); } asta(M, ...corta(g(1, -1, .2), g(-1, -1, 2.8), .2), .06); asta(M, ...corta(g(-1, 1, 1.4), g(1, 1, 2.9), .2), .06);
  for (const z of [2.45, -2.45]) putrella(M, [-3.0, 3.18, z], [3.2, 3.18, z], .22, .30, [0, 1, 0], .05); for (const x of [-2.9, 3.1]) putrella(M, [x, 3.18, -2.4], [x, 3.18, 2.4], .22, .30, [0, 1, 0], .05); M.ferro(.65, [.20, .15, .11]); trave(M, [-3.0, 3.36, 2.05], [3.2, 3.36, 2.05], .95, .05); trave(M, [2.55, 3.36, -2.5], [2.55, 3.36, 1.6], 1.3, .05); trave(M, [-2.6, 3.36, -2.5], [-2.6, 3.36, 1.6], .8, .05); M.vernice(GIALLO, .55); ringhiera(M, [[-3.0, 3.38, -1.6], [-3.0, 3.38, 2.5], [3.2, 3.38, 2.5], [3.2, 3.38, -2.4]], { manca: (q, k) => q === 2 && k === 1 });
  // corpo di ghisa della mascella, con le nervature e i tiranti
  M.vernice(GIALLO, .46); ritaglio(M, [[-1.5, 3.1], [1.25, 3.1], [1.75, 4.1], [1.6, 5.9], [-1.05, 6.15], [-1.65, 4.9]], 2.3, [0, 0, 0], [1, 0, 0], [0, 1, 0]); for (const z of [1.2, -1.2]) for (const [a, b] of [[[-1.45, 3.9], [1.62, 3.9]], [[-1.6, 4.95], [1.66, 4.95]], [[-.75, 3.15], [-.75, 6.05]]]) trave(M, [...a, z], [...b, z], .12, .16, [0, 0, 1]); for (const y of [3.7, 4.5, 5.3]) trave(M, [1.72, y, -1.1], [1.72, y, 1.1], .14, .14); M.ferro(.5, [.24, .19, .14]); for (const z of [.7, -.7]) M.tubo([[1.2, 3.7, z], [2.35, 3.45, z]], .09, 6);
  // volani: quello davanti si vede tutto, con sei razze
  for (const s of [1, -1]) { const c = [.45, 5.05, s * 1.62], q = s > 0 ? 24 : 14; M.vernice(ROSSO, .5); cerchio(M, c, [0, 0, s], 1.18, 1.46, .20, q); for (let k = 0; k < 6; k++) { const a = k * 1.0472 + .3, d = [Math.cos(a), Math.sin(a), 0]; trave(M, V.add(c, d, .36), V.add(c, d, 1.16), .24, .12, [0, 0, 1], false); } M.ferro(.5, [.22, .17, .125]); M.tornio([[.34, -.2], [.34, .22], [.18, .28], [.16, .44], [.0004, .45]], s > 0 ? 10 : 6, c, [0, 0, s]); } M.gomma(.03); trave(M, [.95, 6.43, 1.66], [2.62, 4.42, 1.66], .28, .04, [1, 1, 0], false); trave(M, [.2, 3.62, 1.66], [2.35, 3.86, 1.66], .28, .04, [0, 1, 0], false); M.vernice(GRIGIO, .5); M.tornio([[.36, 0], [.40, .04], [.40, 1.0], [.30, 1.08], [.0004, 1.1]], 10, [2.45, 4.0, .35], [0, 0, 1]); trave(M, [2.45, 3.52, .3], [2.45, 3.52, 1.4], .7, .25);
  // tramoggia: lamiere bombate con le costole, un angolo squarciato
  const a = [[-1.15, 1.1], [1.6, 1.1], [1.6, -1.1], [-1.15, -1.1]], b = [[-3.1, 2.7], [3.1, 2.7], [3.1, -2.7], [-3.1, -2.7]], P = (k, t, v) => { const i = k & 3, j = (k + 1) & 3, p = [mix(a[i][0], a[j][0], t), mix(a[i][1], a[j][1], t)], q = [mix(b[i][0], b[j][0], t), mix(b[i][1], b[j][1], t)]; return [mix(p[0], q[0], v), mix(6.0, 8.7, v), mix(p[1], q[1], v)]; };
  for (let k = 0; k < 4; k++) { const e = V.x(V.sub(P(k, 1, 0), P(k, 0, 0)), V.sub(P(k, .5, 1), P(k, .5, 0))), o = V.n(e); M.vernice(GIALLO, .50); foglio(M, (i, j) => V.add(P(k, i / 5, j / 3), o, .10 * rum(i * .9 + k * 4, j * 1.1)), 5, 3, { sp: .06, retro: Q => Q.ferro(.75, [.20, .14, .10]), buco: (i, j) => k === 0 ? Math.hypot(i - 5.2, (j - 3.1) * 1.2) - 1.15 + .4 * rum(i * 1.7, j * 2.1) : 1, colore: (i, j) => j === 3 ? CREMA : GIALLO }); M.vernice(GRIGIO, .55); for (const t of [.2, .5, .8]) if (!(k === 0 && t > .7)) trave(M, V.add(P(k, t, .02), o, .12), V.add(P(k, t, .98), o, .12), .12, .18, o, false); trave(M, V.add(P(k, 0, 1), o, .06), V.add(P(k, k ? 1 : .70, 1), o, .06), .20, .20); }
  mucchio(M, [.1, 7.35, 0], 1.9, 1.6, 1.15, 4, { n: 10, m: 3, piatto: .3, sassi: [5, .5] });
  // scivolo di scarico verso il nastro
  M.ferro(.6, [.22, .165, .12]); foglio(M, (i, j) => { const u = i - 1, t = j / 2; return [mix(-1.0, -3.3, t), mix(3.3, 2.75, t) + .35 * u * u, u * .75]; }, 2, 2, { gira: true, sp: .05 });
});
/** Cavalletto di sostegno: due gambe divaricate con le traverse; d = direzione del nastro */
function cavalletto(M, c, d, h, w = 1.5) { const u = V.n([-d[2], 0, d[0]]), P = (s, t) => { const p = V.add(c, u, s * mix(w * .95, w * .45, t)); return [p[0], mix(-1.2, h, t), p[2]]; }; for (const s of [1, -1]) trave(M, P(s, 0), P(s, 1), .22, .22, d, false); for (const t of [.32, .62, .95]) trave(M, ...corta(P(-1, t), P(1, t), .13), .12, .14, [0, 1, 0], false); for (const [t, e] of [[.34, .60], [.64, .93]]) { asta(M, ...corta(P(-1, t), P(1, e), .2), .045); asta(M, ...corta(P(1, t), P(-1, e), .2), .045); } }
/** Un pezzo di nastro: traliccio, rulli, copertura di lamiera a mezza botte dove è rimasta */
function galleria(M, a, b, n, coperto, op = {}) {
  M.vernice(GIALLO, .52); traliccio(M, a, b, () => 1.6, () => 1.05, n, { c: .15, r: .045, nodi: .18, ...op }); const t = V.n(V.sub(b, a)), u = V.n(V.x([0, 1, 0], t)), v = V.x(t, u), q = (s, x, y) => V.add(V.add(V.mix(a, b, s), u, x), v, y), l = V.l(V.sub(b, a)); M.ferro(.6, [.19, .14, .105]); for (let k = 0; k <= n * 2; k++) trave(M, q(k / n / 2, -.68, .60), q(k / n / 2, .68, .60), .11, .11, [0, 1, 0]);
  const p = .54, nf = Math.floor(l / p) * 2; M.vernice([.33, .32, .28], .52); grecata(M, nf, k => coperto(k / nf) ? [[-1, 1]] : null, (w, s, h) => { const x = Math.sin(s * 1.5) * (1.0 + h * .06), y = .62 + Math.cos(s * 1.5) * (1.15 + h * .05); return q(w / l, x, y); }, { onda: [[0, 0], [p / 2, 1], [p, 0]], nv: 3, gira: true, sotto: Q => Q.vernice([.17, .13, .10], .6) }); return q;
}
// i capi dei due pezzi: dal frantoio alla rottura, da terra al mucchio
const NA = [14.3, 2.5, -13.9], NB = [5.8, 5.5, -18.0], NC = [3.9, .55, -18.9], ND = [-5.6, 7.7, -23.2];
const nastro = M => {
  const d = V.n([NB[0] - NA[0], 0, NB[2] - NA[2]]), q = galleria(M, NA, NB, 5, t => t > .18 && t < .72, { manca: (k, i, g) => k === 5 && i === 0 || (g && k === 4 && i > 1) }), e = galleria(M, NC, ND, 6, t => (t > .30 && t < .62) || t > .82, { manca: (k, i, g) => k === 0 || (g && k === 1 && i === 2) });
  M.vernice(GIALLO, .55); cavalletto(M, [7.9, 0, -17.0], d, 4.3); cavalletto(M, [-3.7, 0, -22.35], d, 5.7, 1.7);
  // la gomma: sul primo pezzo, poi giù dal bordo fino a terra; sul secondo è scivolata e si è ammucchiata ai piedi
  M.gomma(.045, .85); M.griglia((i, j) => { const x = [-.62, -.3, .3, .62][i]; if (j < 9) return V.add(q(j / 8, x, .70 + (i % 3 ? 0 : .10)), [0, -.03 * (j % 2), 0]); const t = (j - 8) / 5, p = q(1 + .035 * Math.sin(t * 1.57), x, .7); return [p[0] - .25 * t + .1 * rum(j, i), p[1] * (1 - t) + .10 * t + (j === 13 ? .02 : 0), p[2] - .1 * t]; }, 3, 13); M.griglia((i, j) => e(.12 + j / 7 * .88, [-.62, -.3, .3, .62][i], .70 + (i % 3 ? 0 : .10)), 3, 7); M.griglia((i, j) => { const p = [[5.9, .08], [5.0, .12], [4.6, .75], [4.3, .14], [3.8, .5], [3.5, 1.15], [3.2, .95], [4.0, 1.55]][j]; return [p[0], p[1] + .05 * rum(i * 2, j), -18.35 - (5.9 - p[0]) * .42 + (i - .5) * 1.2]; }, 1, 6);
};

// ------------------------------------------------------------------ mucchi, massi
const MUCCHI = [
  [[12.8, 0, 9.9], 5.2, 4.3, 2.9, 1, { g: -.6, n: 24, m: 8, sassi: [15, .66], rame: .05 }], [[-6.9, 0, -25.0], 5.9, 5.2, 4.7, 2, { n: 20, m: 7, sassi: [7, .62], rame: .22 }], [[22.3, 0, -17.6], 7.5, 6.2, 5.8, 3, { g: .5, n: 26, m: 9, piatto: .3, sassi: [10, .85] }],
  [[5.1, 0, -17.4], 2.6, 2.2, 1.4, 5, { n: 13, m: 4, sassi: [7, .45], rame: .1 }], [[-23.5, 0, 21.5], 7.0, 4.2, 2.9, 6, { g: .75, n: 21, m: 4, sassi: [8, .85] }], [[23.0, 0, 21.5], 6.6, 4.4, 2.6, 7, { g: -.8, n: 20, m: 4, sassi: [7, .85] }], [[-26.5, 0, -7.5], 5.0, 7.5, 3.6, 8, { n: 18, m: 4, sassi: [7, .9], rame: .08 }],
];
// massi rotolati in giro, fuori dalla strada e dal posto del mezzo: [x, z, grandezza, seme, colore]
const MASSI = (() => { const r = caso(66), o = []; for (let k = 0; k < 28; k++) { const a = r() * 6.28318, d = 9 + 25 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, s = .18 + .55 * r() ** 3, c = r() < .2 ? V.mix(ROCCIA, RAME, .7) : V.per(ROCCIA, .7 + .6 * r()); if (!(Math.abs(x) < 5.4 && z > -3 || Math.hypot(x, z) < 8.5)) o.push([x, z, s, 900 + k, c]); } return o; })();
const mucchi = M => { for (const m of MUCCHI) mucchio(M, ...m); for (const [x, z, s, seme, c] of MASSI) { roccia(M, c); pietra(M, [x, s * .22, z], s, seme, [1.15, .8, 1]); } };

// ------------------------------------------------------------------ binari e carrelli
const BIN = [[-9.6, 36.5], [-9.0, 30], [-8.5, 23], [-8.2, 16], [-8.3, 10], [-8.7, 5.6]];
/** Punto sui binari a q metri dall'ingresso: posizione e angolo */
const rotaia = q => { let k = 1; for (; k < BIN.length - 1; k++) { const l = Math.hypot(BIN[k][0] - BIN[k - 1][0], BIN[k][1] - BIN[k - 1][1]); if (q < l) break; q -= l; } const [a, b] = [BIN[k - 1], BIN[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [mix(a[0], b[0], q / l), mix(a[1], b[1], q / l), Math.atan2(b[0] - a[0], b[1] - a[1])]; };
/** Carrello ribaltabile a V: cassone, telaio, quattro ruote; nel suo riferimento Z corre sul binario */
function carrello(M, o, rot, col, carico) {
  M.con(o, rot, 1, () => {
    const S = [[-.86, 1.62], [-.80, 1.16], [-.34, .62], [0, .55], [.34, .62], [.80, 1.16], [.86, 1.62]]; M.vernice(col, .46); foglio(M, (i, j) => { const [x, y] = S[i], z = (j / 3 - .5) * 2.1; return [x + .04 * rum(i * 1.3 + o[0], j * 1.7), y, z * (y > 1 ? 1.06 : 1)]; }, 6, 3, { gira: false, sp: .05, retro: Q => Q.ferro(.75, [.19, .135, .10]) });
    for (const g of [1, -1]) { ritaglio(M, S.map(([x, y]) => [x * .97, y]), .06, [0, 0, g * 1.05], [g, 0, 0], [0, 1, 0]); trave(M, [-.60, 1.1, g * 1.12], [.60, 1.1, g * 1.12], .06, .12); trave(M, [0, .3, g * 1.14], [0, 1.45, g * 1.14], .14, .07, [0, 0, 1]); } M.vernice(GRIGIO, .6); for (const s of [1, -1]) trave(M, [s * .88, 1.62, -1.12], [s * .88, 1.62, 1.12], .09, .09);
    M.ferro(.65, [.18, .135, .10]); for (const s of [1, -1]) trave(M, [s * .30, .42, -1.35], [s * .30, .42, 1.35], .12, .18); for (const g of [1, -1]) { trave(M, [-.42, .42, g * 1.38], [.42, .42, g * 1.38], .16, .20); trave(M, [0, .42, g * 1.42], [0, .42, g * 1.62], .22, .22, [0, 1, 0]); M.tubo([[-.52, .24, g * .62], [.52, .24, g * .62]], .055, 5); for (const s of [1, -1]) { const c = [s * .46, .25, g * .62], w = [s, 0, 0]; rugginoso(M, .75); M.tornio([[.27, -.08], [.22, -.045], [.22, .06]], 9, c, w); M.tornio([[.22, .06], [.12, .02], [.0004, .08]], 9, c, w); } M.ferro(.65, [.18, .135, .10]); }
    if (carico) mucchio(M, [0, 1.42, 0], .80, 1.0, .55, 21, { n: 9, m: 3, sassi: [7, .28], rame: .3 });
  });
}
const binari = M => {
  const L = 31.4, r = caso(71); for (let k = 0; k < 33; k++) { if (k === 9 || k === 23 || k === 24) continue; const [x, z, a] = rotaia(.4 + k * .95), g = a + (r() - .5) * .10, u = [Math.cos(g), 0, -Math.sin(g)], o = [x + (r() - .5) * .1, .03 + .03 * r(), z], l = .78 + .12 * r(); legno(M, V.per(LEGNO, .55 + .6 * r())); trave(M, V.add(o, u, -l), V.add(o, u, l), .24, .13); }
  rugginoso(M, 1.1); for (const s of [.45, -.45]) { let p = null; for (let k = 0; k <= 12; k++) { const [x, z, a] = rotaia(Math.min(L, k * L / 12)), su = k === 12 ? (s > 0 ? 1.0 : .35) : k === 11 ? .12 : 0, q = [x + Math.cos(a) * s + (k === 12 ? .3 * s : 0), .165 + su, z - Math.sin(a) * s]; if (p) { trave(M, p, q, .075, .13, [0, 1, 0], k === 12); } p = q; } }
  const [x, z, a] = rotaia(20.6); carrello(M, [x, .20, z], ruota(0, a, 0), [.10, .20, .165], true); carrello(M, [-11.3, .86, 24.6], p => ruota(0, .5, 0)(ruota(0, 0, 1.72)(p)), [.40, .20, .05], false); mucchio(M, [-12.8, 0, 25.0], 1.6, 1.4, .55, 23, { n: 11, m: 3, sassi: [6, .32], rame: .15, col: [.33, .19, .115] });
};

// ------------------------------------------------------------------ gru bassa: palo, puntoni, braccio a traliccio, benna appesa sul carrello
const GR = [-17.6, 0, 11.2];
const gru = M => {
  const T = [-9.0, 8.1, 15.0], pie = [GR[0] + .7, 1.35, GR[2] + .3], cima = [GR[0], 7.0, GR[2]]; const r = caso(88); for (let k = 0; k < 7; k++) { legno(M, V.per(LEGNO, .65 + .5 * r())); const s = k < 4, o = k < 4 ? (k - 1.5) * .8 : (k - 5) * 1.0; trave(M, s ? [GR[0] - 1.6, .12, GR[2] + o] : [GR[0] + o, .38, GR[2] - 1.6], s ? [GR[0] + 1.7, .12, GR[2] + o] : [GR[0] + o, .38, GR[2] + 1.6], .30, .27); }
  M.vernice(ROSSO, .48); M.tubo([[GR[0], .3, GR[2]], [GR[0], 3.6, GR[2]], cima], t => mix(.24, .17, t), 8); for (const y of [1.0, 1.7]) M.tornio([[.27, -.09], [.33, -.08], [.33, .08], [.27, .09]], 9, [GR[0], y, GR[2]], [0, 1, 0]); trave(M, [GR[0], 1.35, GR[2]], pie, .5, .30); for (const [x, z] of [[-22.6, 13.4], [-18.6, 5.6]]) { const e = [GR[0], 6.75, GR[2]], f = [x, -.3, z]; for (const [p, q] of [[.05, .12], [.12, .90], [.90, 1]]) trave(M, V.mix(e, f, p), V.mix(e, f, q), .20, .20, [0, 1, 0], false); cemento(M); trave(M, [x, -1, z], [x, .35, z], .9, .9, [0, 0, 1]); M.vernice(ROSSO, .5); }
  M.vernice(CREMA, .46); traliccio(M, pie, T, q => .28 + .62 * Math.sin(lim(q * .96 + .02, 0, 1) * 3.14159), q => .26 + .56 * Math.sin(lim(q * .96 + .02, 0, 1) * 3.14159), 7, { c: .09, r: .032, passo: 1, freccia: q => [0, -.35 * q * (1 - q) * 4 * .5, 0] });
  M.ferro(.55, [.20, .155, .115]); for (const s of [.14, -.14]) M.tornio([[.20, -.05], [.32, -.06], [.26, 0], [.32, .06], [.20, .05]], 9, V.add(T, [0, .1, s]), [0, 0, 1]); M.tornio([[.14, -.12], [.26, -.13], [.2, 0], [.26, .13], [.14, .12]], 9, V.add(cima, [0, .15, 0]), [0, 0, 1]); M.ferro(.6, [.11, .10, .09]); for (const s of [.18, -.18]) M.tubo([V.add(cima, [0, .25, s]), V.add(T, [0, .3, s])], .035, 4, { aperto: true }); M.tubo([V.add(cima, [0, .3, 0]), [GR[0] - 1.0, 1.35, GR[2] - .1]], .035, 4, { aperto: true });
  // benna appesa, gancio
  const B = [T[0] + .12, 3.35, T[2] + .1]; M.tubo([V.add(T, [.25, .1, 0]), V.add(B, [0, 1.75, 0])], .035, 4, { aperto: true }); M.ferro(.5, [.22, .17, .125]); trave(M, V.add(B, [0, 1.35, 0]), V.add(B, [0, 1.8, 0]), .30, .18, [0, 0, 1]); M.tubo(morbida([V.add(B, [-.62, .15, 0]), V.add(B, [-.55, .9, 0]), V.add(B, [0, 1.38, 0]), V.add(B, [.55, .9, 0]), V.add(B, [.62, .15, 0])], 2), .045, 5, { aperto: true }); M.vernice(GIALLO, .5); M.con(B, ruota(.16, .5, .10), 1, () => foglio(M, (i, j) => { const a = i / 11 * 6.28318, [q, y] = [[.36, -.75], [.52, -.70], [.66, 0], [.72, .38]][j]; return [Math.cos(a) * q, y + (j === 3 ? .10 * Math.max(0, Math.cos(a)) : 0), Math.sin(a) * q]; }, 11, 3, { chiusa: true, gira: true, sp: .05, retro: Q => Q.ferro(.75, [.18, .13, .10]) })); M.ferro(.8, [.10, .075, .06]); M.poli(Array.from({ length: 8 }, (_, k) => V.add(B, [Math.cos(k * .785) * .40, -.73, Math.sin(k * .785) * .40])), [0, -1, 0]);
  // argano, motore, telone strappato
  M.ferro(.6, [.21, .16, .12]); const w = [GR[0] - 1.05, 1.2, GR[2] - .1]; M.tornio([[.42, -.55], [.42, -.5], [.24, -.48], [.26, 0], [.24, .48], [.42, .5], [.42, .55], [.0004, .57]], 11, w, [0, 0, 1]); for (const s of [1, -1]) trave(M, [w[0], .5, w[2] + s * .72], [w[0], 1.35, w[2] + s * .72], .5, .08, [0, 0, 1]); M.vernice(ROSSO, .5); M.tornio([[.50, -.05], [.62, -.06], [.62, .06], [.50, .05]], 14, V.add(w, [0, 0, .86]), [0, 0, 1]); for (let k = 0; k < 3; k++) asta(M, V.add(w, [Math.cos(k * 1.047) * .56, Math.sin(k * 1.047) * .56, .86]), V.add(w, [-Math.cos(k * 1.047) * .56, -Math.sin(k * 1.047) * .56, .86]), .035); M.vernice([.13, .19, .15], .5); M.scatola([w[0] - 1.05, .98, w[2] + .2], [.42, .40, .62], .05);
  M.ferro(.6); const pal = [[-3.1, -1.4], [-3.2, 1.5], [-.7, 1.7], [-.6, -1.5]].map(([x, z], k) => [GR[0] + x, 2.65 + (k > 1 ? .35 : 0), GR[2] + z]); for (const p of pal) asta(M, [p[0], -.4, p[2]], p, .045); M.stoffa([.24, .20, .13]); foglio(M, (i, j) => { const p = V.mix(V.mix(pal[0], pal[1], j / 4), V.mix(pal[3], pal[2], j / 4), i / 4), k = Math.sin(i / 4 * 3.14) * Math.sin(j / 4 * 3.14); return [p[0], p[1] - .34 * k + .04, p[2]]; }, 4, 4, { nudo: true, tagli: false, gira: false, sp: .02, buco: (i, j) => Math.hypot(i - 3.4, j - .8) - .95 + .3 * rum(i * 2, j * 2) });
};

// ------------------------------------------------------------------ tracce di chi ci vive
const ZANNA3 = [[-15.4, .92, 7.35], [-13.9, .88, 7.25], [-12.4, .92, 7.5], [-11.2, 1.25, 8.2], [-10.6, 1.9, 9.0]];
const vita = M => {
  // cartello all'ingresso: assi, strisce, lettere di lamiera
  M.con([7.6, 0, 27.0], ruota(0, -.32, .03), 1, () => { legno(M, V.per(LEGNO, .9)); for (const x of [-1.35, 1.35]) trave(M, [x, -1.2, 0], [x + .05, 2.85, 0], .18, .18, [0, 0, 1]); for (const [y, h, a] of [[1.15, .36, .01], [1.60, .40, -.012], [2.05, .38, .006], [2.46, .34, .02]]) { legno(M, V.per([.23, .145, .085], .8 + y * .12)); trave(M, [-1.75, y - a * 1.7, .12], [1.78, y + a * 1.7, .12], h - .03, .05, [0, 0, 1]); } M.vernice(CREMA, .30); scritta(M, 'LAVORI', [-.02, 2.24, .17], [1, 0, 0], [0, 1, 0], .50, { sp: .04, retro: false, aria: 1.2, ogni: k => k === 3 ? { storta: -.12 } : {} }); scritta(M, 'IN CORSO', [0, 1.52, .17], [1, 0, 0], [0, 1, 0], .42, { sp: .04, retro: false, aria: 1.1, ogni: k => k === 6 ? { storta: .22, giu: .7 } : {} }); M.vernice(GIALLO, .35); for (let k = 0; k < 6; k++) M.poli([[-1.6 + k * .58, 1.0, .152], [-1.36 + k * .58, 1.0, .152], [-1.20 + k * .58, 1.28, .152], [-1.44 + k * .58, 1.28, .152]], [0, 0, 1]); });
  // gomme da camion di miniera, fusti, bracieri
  pneumatico(M, [8.3, 1.30, 20.85], V.n([.06, .315, .95]), 1.25, .42, { seg: 16, molle: .03, nero: .034 }); pneumatico(M, [8.5, .43, 19.35], [.04, 1, .02], 1.22, .42, { seg: 14, nero: .045 }); pneumatico(M, [-13.2, .38, 17.2], [0, 1, .04], 1.05, .38, { seg: 13, nero: .035 });
  for (const [x, z] of [[6.4, 13.6], [-6.2, 9.4]]) { M.vernice(ROSSO, .85); bidone(M, [x, .44, z], [0, 1, 0], .30, .88, { aperto: true, seg: 10 }); M.mat([.55, .12, .02], .8, 0, 0, TIPO.GOMMA); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3, d = [Math.cos(a), 0, Math.sin(a)], c = V.add([x, .20, z], d, .307), u = [-d[2], 0, d[0]]; M.poli([V.add(c, u, -.04), V.add(c, u, .04), V.add(V.add(c, u, .03), [0, .085, 0]), V.add(V.add(c, u, -.035), [0, .075, 0])], d); } legno(M, [.07, .05, .035]); for (const [a, b] of [[.4, 1.0], [2.6, .8], [4.5, 1.1]]) trave(M, [x, .62, z], [x + Math.cos(a) * .30, .62 + b * .55, z + Math.sin(a) * .30], .07, .06); }
  M.vernice([.09, .15, .20], .34); bidone(M, [-19.6, .44, -1.2], [0, 1, 0], .29, .88, { seg: 10 });
  // la terza zanna, ancora da montare: posata sulle traversine, con le bombole e il tubo di chi salda
  legno(M, V.per(LEGNO, .8)); for (const [x, z] of [[-14.7, 7.45], [-12.7, 7.5]]) for (const y of [.12, .37]) trave(M, [x + (y > .2 ? .05 : -.04), y, z - .72], [x + .03, y, z + .70], .30, .25); M.vernice([.47, .41, .31], .46, .55); cornoLamiera(M, ZANNA3, .50, 4, 8, 1.2);
  for (const [x, z, c, d] of [[-15.95, 6.5, [.10, .17, .13], [.04, 1, .02]], [-16.35, 7.15, [.34, .06, .03], [-.08, 1, .05]]]) { M.vernice(c, .30); M.tornio([[.135, 0], [.135, 1.15], [.07, 1.32], [.045, 1.34], [.045, 1.46], [.0004, 1.47]], 8, [x, -.01, z], V.n(d)); } M.gomma(.035); M.tubo(morbida([[-15.90, 1.42, 6.52], [-15.7, .9, 6.4], [-15.3, .06, 6.2], [-14.3, .05, 6.35], [-13.6, .06, 6.3], [-13.5, .7, 6.70], [-13.55, 1.34, 7.05]], 2), .03, 4, { aperto: true });
};

export const zone = { cingoli, base, torre, braccio, ruotaTazze, casa, cabina, zavorra, scale: scale_, frantoio, nastro, mucchi, binari, gru, vita };

// ------------------------------------------------------------------ blocchi solidi
const spigoli = (x0, x1, P) => [x0, x1].flatMap(x => P.map(([z, y]) => [x, y, z])), barra = (a, b, w, h0, h1) => { const t = V.n(V.sub(b, a)), u = V.n(V.x([0, 1, 0], t)), v = V.x(t, u); return [a, b].flatMap(p => [-w, w].flatMap(x => [h0, h1].map(y => V.add(V.add(p, u, x), v, y)))); };
const monte = m => { const S = forma(...m); return [.95, .33].flatMap((q, i) => Array.from({ length: 8 }, (_, k) => { const p = S(k / 8 * 6.28318, q); return i ? p : [p[0], -.2, p[2]]; })); };
function solidi() {
  const cingolo = s => spigoli(s * 3.5 - 1.15, s * 3.5 + 1.15, [[-5.9, 1.4], [-5.0, 0], [5.0, 0], [5.9, 1.4], [4.9, 2.68], [-4.9, 2.68]]), zanna = s => [[[3.0, 5.9, 26.0], [3.85, 4.0, 30.2], .56, .42], [[3.85, 4.0, 30.2], [3.2, 4.7, 34.3], .42, .24], [[3.2, 4.7, 34.3], [2.0, 7.0, 35.9], .24, .08]].map(([a, b, p, q]) => tronco([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], p, q, 5));
  const gamba = (s, t) => tronco([s * 2.6, -.6, t * 2.33], [s * 2.15, 3.1, t * 1.95], .22, .22, 4), telo = [[-3.1, -1.4], [-3.2, 1.5]].map(([x, z]) => tronco([GR[0] + x, -.3, GR[2] + z], [GR[0] + x, 2.6, GR[2] + z], .08, .08, 4)), [cx, cz, ca] = rotaia(20.6), V6 = [-1.15, 1.15].flatMap(z => [[-.9, 1.68], [.9, 1.68], [-.8, 1.1], [.8, 1.1], [-.5, .1], [.5, .1]].map(([x, y]) => [x, y, z]));
  return [
    // scavatrice: cingoli, carro, piano, casa, scala, testa del braccio, ruota, zanne
    ...sposta(SC, SG, [cingolo(1), cingolo(-1), blocco([0, 2.0, 0], [2.5, 1.45, 2.4]), [3.98, 4.6].flatMap(y => ORLO.map(([x, z]) => [x, y, z])), [-8.4, -1.7].flatMap(z => [[-3.2, 4.5], [3.2, 4.5], [-3.3, 7.95], [3.3, 7.95], [-1.4, 8.85], [1.4, 8.85]].map(([x, y]) => [x, y, z])),
      [-.46, .46].flatMap(z => [[-3.7, 4.55], [-3.7, 4.1], [-8.4, .15], [-8.1, -.2]].map(([x, y]) => [x, y, z - 1.8])), spigoli(-1.75, 1.75, [[21.8, 6.7], [26.6, 5.2], [28.2, 5.7], [28.2, 6.4], [24.4, 8.2], [21.8, 8.8]]), tronco([-.95, 6, 27.4], [.95, 6, 27.4], 4.95, 4.95, 8), ...zanna(1), ...zanna(-1)]),
    // frantoio e nastri
    ...sposta(FR, FG, [gamba(1, 1), gamba(1, -1), gamba(-1, 1), gamba(-1, -1), blocco([.1, 3.24, 0], [3.1, .17, 2.55]), blocco([.1, 4.7, 0], [1.75, 1.4, 1.85]), [[6.0, -1.15, 1.6, 1.1], [8.75, -3.1, 3.1, 2.7]].flatMap(([y, x0, x1, z]) => [x0, x1].flatMap(x => [z, -z].map(z => [x, y, z])))]),
    barra(NA, NB, .85, -.6, 1.6), barra(NC, ND, .85, -.6, 1.6), ...[[[7.9, 0, -17.0], 4.3, 1.5], [[-3.7, 0, -22.35], 5.7, 1.7]].map(([c, h, w]) => { const d = V.n([NB[0] - NA[0], 0, NB[2] - NA[2]]), u = [-d[2], 0, d[0]]; return [[-.4, w * .95 + .1], [h, w * .45 + .1]].flatMap(([y, x]) => [x, -x].flatMap(x => [.13, -.13].map(z => { const p = V.add(V.add(c, u, x), d, z); return [p[0], y, p[2]]; }))); }), barra([5.55, 5.7, -18.0], [5.50, 0, -18.1], .62, -.08, .08),
    ...MUCCHI.map(monte), ...MASSI.filter(m => m[2] > .5).map(([x, z, s]) => tronco([x, -.2, z], [x, s * .72, z], s * .80, s * .55, 5)),
    // carrelli, fine dei binari, gru
    ...sposta([cx, .2, cz], ca, [V6]), V6.map(p => V.add(ruota(0, .5, 0)(ruota(0, 0, 1.72)(p)), [-11.3, .86, 24.6])), blocco([-8.65, .5, 6.3], [.55, .5, .5], .1),
    blocco([GR[0], .24, GR[2]], [1.75, .32, 1.6]), tronco([GR[0], .4, GR[2]], [GR[0], 7.0, GR[2]], .30, .22, 6), ...[[-22.6, 13.4], [-18.6, 5.6]].map(([x, z]) => tronco([x, -.3, z], [GR[0], 6.7, GR[2]], .15, .15, 4)), blocco([GR[0] - 1.35, 1.15, GR[2]], [.95, .75, .85]), tronco([GR[0] + .7, 1.35, GR[2] + .3], [-9.0, 8.0, 15.0], .45, .30, 4), tronco([-8.88, 2.6, 15.1], [-8.88, 3.8, 15.1], .5, .74, 6), ...telo,
    // cartello, gomme, fusti
    blocco([7.6, 1.2, 27.04], [1.78, 1.5, .15], -.32), tronco(V.add([8.3, 1.30, 20.85], V.n([.06, .315, .95]), -.38), V.add([8.3, 1.30, 20.85], V.n([.06, .315, .95]), .38), 1.18, 1.18, 8), tronco([8.5, -.05, 19.35], [8.5, .84, 19.35], 1.18, 1.18, 8), tronco([-13.2, -.05, 17.2], [-13.2, .74, 17.2], 1.02, 1.02, 8), ...[[6.4, 13.6], [-6.2, 9.4], [-19.6, -1.2]].map(([x, z]) => tronco([x, -.05, z], [x, .9, z], .31, .31, 6)), tronco([-15.4, .92, 7.35], [-11.3, 1.15, 8.0], .5, .22, 6), blocco([-16.15, .7, 6.82], [.32, .78, .46]),
  ];
}

export default {
  id: 'cava', raggio: 38,
  corpo() { const M = new Modello(); for (const z of Object.values(zone)) z(M); return M.fine(); },
  basso: [1.4, 0],
  gusci: solidi(),
  fuochi: [{ p: [6.4, .90, 13.6], r: .24, l: 1.2 }, { p: [-6.2, .90, 9.4], r: .24, l: 1.2 }, ...OCCHI.map(p => ({ p: V.add(ruota(0, SG, 0)([p[0], p[1] + .12, p[2]]), SC), r: .36, l: 1.7 }))],
  segnale: [-19.6, .9, -1.2],
};
