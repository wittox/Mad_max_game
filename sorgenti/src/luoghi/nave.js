// Nave: un piccolo mercantile rimasto in secca quando il mare si è asciugato, mezzo sepolto e sbandato di 12 gradi accanto al suo molo.
/* La storia. Portava automobili e macchine: il crollo è arrivato prima della consegna, l'acqua se n'è andata da sotto e il carico è rimasto a bordo. Per chi vive di pezzi di ricambio è il posto più ricco del deserto.
   Chi ci abita entra dallo squarcio nel fianco e nella stiva ha messo su un'officina: le portiere appese in fila, un motore al paranco, il banco, la saldatrice, le gomme sotto catena perché valgono più di tutto.
   Dorme sul soppalco e nei due container del ponte, all'ombra di una vela rattoppata. Il fuoco è un bidone con la legna, la luce due lampade a olio di bordo.
   Sul ponte le gru idrauliche erano due. Una c'è ancora; all'altra manca il braccio, tagliato alla fiamma, con i tubi che pendono e il martinetto sganciato: quel braccio adesso è la coda del buggy parcheggiato qui dentro. */
// Misure di bordo: u lungo lo scafo (+ verso prua), h dalla chiglia in su, w di lato (+ verso la strada, che è la dritta della nave). mondo() la inclina e la posa nella sabbia.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { pneumatico, tronco } from '../grandi.js';
import { portiera, relitto } from '../recupero/carrozzeria.js';
import { caso, rum } from '../rumore.js';

// ------------------------------------------------------------------ attrezzi per le lamiere grandi (li usa anche aereo.js)
const zero = b => Math.abs(b) < 1e-6 ? 0 : b;
/** Lamiera con buchi veri: superficie f(u, v) -> [x, y, z] sulle righe us x vs, tenuta solo dove buco(u, v) > 0 (circa la distanza in metri dal bordo). Le celle toccate
 *  dal taglio diventano fitte op.fine volte (3), le altre restano grandi. Guarda verso (d/du) x (d/dv), op.gira la volta. op.sp spessore verso dentro (chiude i bordi dei
 *  buchi), op.orlo [u0, u1, v0, v1] chiude anche il perimetro, op.dentro() materiale della faccia interna (senza: resta aperta), op.tinta(u, v, b) colore e ruggine punto
 *  per punto, op.alza(u, v, b) sposta in fuori (bozze, lembi strappati), op.bordo() materiale dello spessore (ferro arrugginito). */
export function telo(M, f, us, vs, buco, op = {}) {
  const ni = us.length, nj = vs.length, D = buco ? op.fine || 3 : 1, LI = (ni - 1) * D, LJ = (nj - 1) * D, sp = op.sp || 0, em = M.mm, ec = M.col, or = op.orlo === true ? [1, 1, 1, 1] : op.orlo || [], P0 = [], B = [], cb = new Map(), cp = new Map(), F = new Map(), S = new Int8Array(ni * nj).fill(-1);
  for (const u of us) for (const v of vs) { P0.push(f(u, v)); B.push(buco ? zero(buco(u, v)) : 1); }
  const norm = P => P.map((_, q) => { const i = (q / nj) | 0, j = q % nj, K = (a, b) => P[lim(a, 0, ni - 1) * nj + lim(b, 0, nj - 1)], n = V.n(V.x(V.sub(K(i + 1, j), K(i - 1, j)), V.sub(K(i, j + 1), K(i, j - 1)))); return op.gira ? V.per(n, -1) : n; });
  const N0 = norm(P0), P = op.alza ? P0.map((p, q) => V.add(p, N0[q], op.alza(us[(q / nj) | 0], vs[q % nj], B[q]))) : P0, N = op.alza ? norm(P) : N0;
  const riga = (x, I) => I % D ? mix(x[(I / D) | 0], x[((I / D) | 0) + 1], (I % D) / D) : x[I / D], bf = (I, J) => { if (I % D === 0 && J % D === 0) return B[I / D * nj + J / D]; const k = I * 4096 + J; let b = cb.get(k); if (b === undefined) cb.set(k, b = zero(buco(riga(us, I), riga(vs, J)))); return b; };
  // stato di una cella: 0 tutta buco, 1 tutta lamiera, 2 attraversata dal taglio
  const st = (i, j) => { if (i < 0 || j < 0 || i > ni - 2 || j > nj - 2) return 0; const q = i * nj + j; if (S[q] >= 0) return S[q]; const c = [B[q], B[q + nj], B[q + 1], B[q + nj + 1]], d = Math.max(V.l(V.sub(P0[q], P0[q + nj + 1])), V.l(V.sub(P0[q + nj], P0[q + 1]))); let s = 1; if (buco && Math.min(...c) < d) { if (Math.max(...c) < -d) s = 0; else { let si = 0, no = buco((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2) < 0 ? 1 : 0; for (let a = 0; a <= D; a++) for (let b = 0; b <= D; b++) bf(i * D + a, j * D + b) >= 0 ? si++ : no++; s = no ? si ? 2 : 0 : 1; } } return S[q] = s; };
  // punto della maglia fitta: sul confine con una cella grande resta sulla corda, così non si aprono fessure
  const pos = (I, J) => { I = lim(I, 0, LI); J = lim(J, 0, LJ); const k = I * 4096 + J; let p = cp.get(k); if (p) return p; const i = Math.min((I / D) | 0, ni - 2), j = Math.min((J / D) | 0, nj - 2), s = I / D - i, t = J / D - j, q = i * nj + j, bi = X => V.mix(V.mix(X[q], X[q + nj], s), V.mix(X[q + 1], X[q + nj + 1], s), t), a = I % D === 0, b = J % D === 0;
    p = !op.alza || (a && b) || st(i, j) === 1 || (a && (st(I / D - 1, j) === 1 || st(I / D, j) === 1)) || (b && (st(i, J / D - 1) === 1 || st(i, J / D) === 1)) ? bi(P) : V.add(bi(P0), V.n(bi(N0)), op.alza(riga(us, I), riga(vs, J), bf(I, J))); cp.set(k, p); return p; };
  const punto = (k, u, v, b, p, n) => { M.mm = [...em]; M.col = ec; if (op.tinta) op.tinta(u, v, b); const o = { u, v, p, n, t: b === 0, a: M.vert(p, n) }; if (op.dentro) { op.dentro(u, v, b); o.d = M.vert(V.add(p, n, -sp), V.per(n, -1)); } F.set(k, o); return o; };
  const nor = (I, J) => { if (I % D === 0 && J % D === 0) return N[I / D * nj + J / D]; const n = V.n(V.x(V.sub(pos(I + 1, J), pos(I - 1, J)), V.sub(pos(I, J + 1), pos(I, J - 1)))); return op.gira ? V.per(n, -1) : n; }, nodo = (I, J) => F.get(I * 4096 + J) || punto(I * 4096 + J, riga(us, I), riga(vs, J), bf(I, J), pos(I, J), nor(I, J));
  const taglio = (a, b) => { if (a[0] > b[0] || a[1] > b[1]) [a, b] = [b, a]; const k = -((a[0] * 4096 + a[1]) * 2 + (a[0] === b[0] ? 1 : 0)) - 1; if (F.has(k)) return F.get(k); const x = bf(...a), y = bf(...b), t = x / (x - y); return punto(k, mix(riga(us, a[0]), riga(us, b[0]), t), mix(riga(vs, a[1]), riga(vs, b[1]), t), 0, V.mix(pos(...a), pos(...b), t), V.n(V.mix(nor(...a), nor(...b), t))); };
  const lato = (a, b) => (a.t && b.t) || (or[0] && a.u === us[0] && b.u === us[0]) || (or[1] && a.u === us[ni - 1] && b.u === us[ni - 1]) || (or[2] && a.v === vs[0] && b.v === vs[0]) || (or[3] && a.v === vs[nj - 1] && b.v === vs[nj - 1]);
  const faccia = g => {
    for (let e = 2; e < g.length; e++) { M.tri(g[0].a, g[e - 1].a, g[e].a); if (op.dentro) M.tri(g[0].d, g[e].d, g[e - 1].d); }
    if (sp) for (let e = 0; e < g.length; e++) { const a = g[e], b = g[(e + 1) % g.length]; if (!lato(a, b) || V.l(V.sub(a.p, b.p)) < 1e-4) continue; if (op.bordo) op.bordo(); else { M.mm = [.75, .8, .85, TIPO.FERRO]; M.col = [.12, .085, .065]; } M.poli([a.p, V.add(a.p, a.n, -sp), V.add(b.p, b.n, -sp), b.p], V.x(V.sub(b.p, a.p), a.n)); } };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const s = st(i, j); if (!s) continue; const k = s === 1 ? D : 1;
    for (let I = i * D; I < (i + 1) * D; I += k) for (let J = j * D; J < (j + 1) * D; J += k) {
      const c = [[I, J], [I + k, J], [I + k, J + k], [I, J + k]]; if (op.gira) c.reverse(); if (s === 1) { faccia(c.map(q => nodo(...q))); continue; }
      const g = []; for (let e = 0; e < 4; e++) { const a = c[e], b = c[(e + 1) % 4], x = bf(...a) > 0, y = bf(...b) > 0; if (x) g.push(nodo(...a)); if (x !== y) g.push(taglio(a, b)); } if (g.length > 2) faccia(g);
    }
  }
  M.mm = em; M.col = ec;
}
/** Profilato (o tavola) a spigoli vivi: profilo chiuso prof = [[a, b], ...] in senso antiorario fatto scorrere lungo pt; su = direzione di "a" (o funzione dell'indice). op.salta: lato (o elenco di lati) da non fare, op.aperto: senza tappi, op.scala(t) */
export function trave(M, pt, su, prof, op = {}) {
  const n = pt.length, m = prof.length, A = pt.map((p, i) => { const t = V.n(V.sub(pt[Math.min(n - 1, i + 1)], pt[Math.max(0, i - 1)])), b = V.n(V.x(t, typeof su === 'function' ? su(i) : su)); return { p, t, b, a: V.x(b, t), k: op.scala ? op.scala(i / (n - 1)) : 1 }; }), Q = (q, c) => V.add(V.add(q.p, q.a, c[0] * q.k), q.b, c[1] * q.k);
  const via = [].concat(op.salta ?? []); for (let e = 0; e < m; e++) { if (via.includes(e)) continue; const c = prof[e], d = prof[(e + 1) % m], l = Math.hypot(d[0] - c[0], d[1] - c[1]); let x, y; A.forEach((q, i) => { const nn = V.add(V.per(q.a, (d[1] - c[1]) / l), q.b, (c[0] - d[0]) / l), v = M.vert(Q(q, c), nn), w = M.vert(Q(q, d), nn); if (i) { M.tri(x, y, w); M.tri(x, w, v); } x = v; y = w; }); }
  if (!op.aperto) for (const q of [A[0], A[n - 1]]) M.poli(prof.map(c => Q(q, c)), q === A[0] ? V.per(q.t, -1) : q.t);
}
export const tavola = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]], angolare = (d, f, t = .012) => [[d, -t], [d, f], [d - 2 * t, f], [d - 2 * t, t], [0, t], [0, -t]];
/** Distanza con segno da un contorno chiuso [[u, v], ...]: positiva fuori, negativa dentro. Serve a tagliare gli squarci. box = rettangolo che la contiene. */
export const sagoma = C => { const X = C.map(c => c[0]), Y = C.map(c => c[1]); return Object.assign((u, v) => { let d = 1e9, dentro = false; for (let i = 0, j = C.length - 1; i < C.length; j = i++) { const [ax, ay] = C[j], [bx, by] = C[i], ex = bx - ax, ey = by - ay, t = lim(((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1); d = Math.min(d, Math.hypot(u - ax - ex * t, v - ay - ey * t)); if (ay > v !== by > v && u < ax + ex * (v - ay) / ey) dentro = !dentro; } return dentro ? -d : d; }, { box: [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)] }); };
/** Buco mangiato dalla ruggine, tondo e sbocconcellato */
export const foro = (uc, vc, ru, rv, s = 0) => Object.assign((u, v) => { const x = (u - uc) / ru, y = (v - vc) / rv, a = Math.atan2(y, x); return (Math.hypot(x, y) - 1 - .22 * Math.sin(a * 3 + s) - .13 * Math.sin(a * 5 + s * 2.3)) * Math.min(ru, rv); }, { box: [uc - ru * 1.4, uc + ru * 1.4, vc - rv * 1.4, vc + rv * 1.4] });
/** Rende sbrecciato il bordo di un buco; vicini() tiene solo i buchi che toccano (a meno di m) il rettangolo dato e li unisce */
export const frana = (f, k = .16) => Object.assign((u, v) => f(u, v) + k * rum(u * 1.3 + 2, v * 1.5) + k * .45 * rum(u * 4.1 + 5, v * 4.3), { box: f.box });
export const vicini = (B, u0, u1, v0, v1, m = 1.2) => { const q = (B || []).filter(({ box: b }) => !b || (b[0] < u1 + m && b[1] > u0 - m && b[2] < v1 + m && b[3] > v0 - m)); return q.length ? (u, v) => { let d = 9; for (const f of q) d = Math.min(d, f(u, v)); return d; } : null; };
/** Cavo che pende fra due punti */
export const fune = (M, a, b, cala = 0, r = .035) => { M.ferro(.8, [.08, .07, .06]); M.tubo(passi(0, 1, cala ? .167 : 1).map(t => V.add(V.mix(a, b, t), [0, -cala * 4 * t * (1 - t), 0])), r, 3, { aperto: true }); };
/** Chiodo o bullone visto da lontano: pochi triangoli */
export const borchia = (M, p, n, r = .03, seg = 5) => M.tornio([[r * 1.2, 0], [r * .9, r * .7], [.0003, r * .85]], seg, p, V.n(n));
/** Valori da a a b con passo circa p, estremi compresi */
export const passi = (a, b, p) => { const n = Math.max(1, Math.round(Math.abs(b - a) / p)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
/** Cilindro (o cono) a spigoli vivi attorno ad asse, dalla quota h0 con raggio r0 alla quota h1 con raggio r1. tappi: 'a' fondo, 'b' cima, '' aperto */
export function cil(M, c, asse, r0, r1, h0, h1, n = 7, tappi = 'b') { asse = V.n(asse); M.tornio([[r0, h0], [r1, h1]], n, c, asse); const u = V.n(Math.abs(asse[1]) > .9 ? V.x(asse, [1, 0, 0]) : V.x([0, 1, 0], asse)), v = V.x(asse, u), q = (r, h) => Array.from({ length: n }, (_, k) => { const a = k / n * 6.28318; return V.add(V.add(V.add(c, u, Math.cos(a) * r), v, Math.sin(a) * r), asse, h); }); if (tappi.includes('a')) M.poli(q(r0, h0), V.per(asse, -1)); if (tappi.includes('b')) M.poli(q(r1, h1), asse); }
/** Cassa o fusione a facce piane lungo +Y: S = [[y, mezza larghezza x, mezza profondità z, spostata x, spostata z], ...]. tappi come cil */
export function fuso(M, S, tappi = 'b') { const P = ([y, a, b, x = 0, z = 0]) => [[x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b], [x - a, y, z + b]]; for (let k = 0; k + 1 < S.length; k++) { const A = P(S[k]), B = P(S[k + 1]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.poli([A[i], A[j], B[j], B[i]]); } } if (tappi.includes('a')) M.poli(P(S[0]), [0, -1, 0]); if (tappi.includes('b')) M.poli(P(S[S.length - 1]), [0, 1, 0]); }
/** Disco piatto: tappi, vetri, quadranti */
export const tondo = (M, c, n, r, lati = 8) => { n = V.n(n); const R = versoY(n); M.poli(Array.from({ length: lati }, (_, k) => V.add(c, R([Math.cos(k / lati * 6.28318) * r, 0, Math.sin(k / lati * 6.28318) * r]))), n); };
/** Rettangolo piatto con il centro in c: U e W mezzi lati (vettori), la faccia guarda n */
export const targa = (M, c, U, W, n) => M.poli([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V.add(V.add(c, U, x), W, y)), n);
/** Riverbero del fuoco: tutto quello che f disegna attorno al punto C (coordinate del luogo) porta la luce della fiamma già scritta nei colori. Va bene solo per roba chiara e opaca (tele, tavole). raggio: a che distanza si dimezza */
export function riverbero(M, C, forza, raggio, f) { const col = [1, .46, .16], da = M.p.length / 3; f(); for (let i = da; i < M.p.length / 3; i++) { const d = V.sub(C, [M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]]), L = V.l(d) || 1, e = forza * (.10 + .90 * Math.max(0, V.p(d, [M.n[i * 3], M.n[i * 3 + 1], M.n[i * 3 + 2]]) / L)) / (1 + (L / raggio) ** 2); for (let k = 0; k < 3; k++) M.c[i * 3 + k] *= col[k] * e; M.m[i * 4] = 0; M.m[i * 4 + 1] = 1; M.m[i * 4 + 2] = .1; M.m[i * 4 + 3] = TIPO.NEON; } }
/** Butta via i triangoli che stanno tutti sotto la quota y (il terreno dei luoghi è piatto: non li vedrebbe nessuno) e i vertici rimasti senza lavoro */
export function sfoltisci(M, y) { const I = [], nuovo = new Map(), o = { p: [], n: [], c: [], m: [] }; for (let k = 0; k < M.i.length; k += 3) { const t = [M.i[k], M.i[k + 1], M.i[k + 2]]; if (t.some(a => M.p[a * 3 + 1] > y)) I.push(...t); } M.i = I.map(a => { let b = nuovo.get(a); if (b === undefined) { nuovo.set(a, b = nuovo.size); for (const [k, q] of [['p', 3], ['n', 3], ['c', 3], ['m', 4]]) for (let j = 0; j < q; j++) o[k].push(M[k][a * q + j]); } return b; }); Object.assign(M, o); }

// ------------------------------------------------------------------ forma dello scafo
const SB = .2094, R = ruota(SB, -.05, .038), POSA = [0, -3.04, -2.1], mondo = p => V.add(R(p), POSA), HP = 11.8, DS = -12, DP = 9;
const cav = u => .95 * Math.pow(sm(2, 30, u), 1.2) + .35 * sm(-10, -30, u);                                                // insellatura: il ponte sale verso le estremità
const dritto = h => 22.6 + .30 * h + .0145 * h * h, poppa = h => -24.8 - 4.9 * Math.pow(lim((h - 6) / 2.4, 0, 1), .62) - .05 * Math.max(0, h - 8.4); // profilo della prua e della poppa
const largo = (u, h) => { // mezza larghezza, con u già "normale": ai due capi segue il profilo
  if (u > DP) { const t = lim((u - DP) / (29.7 - DP), 0, 1), k = sm(3.5, 14, h); return 5.5 * Math.pow(1 - Math.pow(t, mix(1.55, 2.7, k)), mix(1.05, .62, k)); }
  if (u < DS) { const t = lim((DS - u) / (30 + DS), 0, 1), k = sm(5.6, 8.6, h); return 5.5 * Math.pow(1 - Math.pow(t, mix(1.25, 2.5, k)), mix(1.2, .55, k)); } return 5.5; };
const suS = (u, h) => u > DP ? DP + (u - DP) / (29.7 - DP) * (dritto(h) - DP) : u < DS ? DS + (DS - u) / (30 + DS) * (poppa(h) - DS) : u;
const bozze = (u, v) => .10 * rum(u * .23 + 4, v * .31) + .035 * rum(u * .9, v * .8 + 7);
/** Punto del fianco: lato +1 verso la strada, -1 dietro. v = altezza senza insellatura, sp = quanto in fuori */
const fianco = (lato, u, v, sp = 0) => { const h = v + cav(u) * lim(v / HP, 0, 1.2); return [suS(u, h), h, lato * (largo(u, h) + sp)]; };

const BLU = [.042, .070, .088], MINIO = [.150, .048, .030], BIANCO = [.275, .245, .195], OCRA = [.185, .108, .040], GRIGIO = [.20, .20, .19];
const CORSI = [2.35, 3.9, 5.45, 7, 8.55, 10.1, HP];
// lo squarcio: contorno [u, v]; il terreno passa a v = 4.3
const SQ = [[-5.8, 2], [-5.75, 4.9], [-6.35, 5.8], [-5.5, 6.6], [-5.9, 7.7], [-5.15, 8.3], [-5.45, 9.3], [-5.0, 10.2], [-4.7, 11.3], [-3.6, 11.75], [-2.7, 11.55], [-2.1, 12.5], [-1.5, 11.95], [-.7, 11.6], [.5, 12.05], [1.3, 11.65], [2.0, 11.9], [2.3, 12.6], [2.5, 13.4], [2.8, 12.5], [3.1, 11.8], [3.9, 11.55], [5.0, 11.4], [5.4, 10.1], [5.8, 8.9], [5.45, 7.8], [6.4, 6.9], [5.85, 5.8], [6.35, 4.7], [6.1, 2]];


// ------------------------------------------------------------------ fasciame: corsi di lamiere sfalsate, ognuna con la sua tinta, con il risvolto che copre il corso di sotto
const squarcio = frana(sagoma(SQ)), lembo = (u, v, b) => b < 1 ? (.14 + .6 * rum(u * .55 + 3, v * .6)) * (b > 0 ? sm(.9, 0, b) : 1 - Math.max(b, -.6)) : 0; // lembo: quanto la lamiera si arriccia in fuori vicino a un taglio (b = distanza dal bordo)
const FORI = [[-9.5, 6.3, .55, .8, 1], [-15.2, 9.4, .7, .4, 2], [9.2, 8.1, .8, .55, 3], [14.5, 6.4, .5, .9, 4]].map(q => frana(foro(...q), .10));
// dietro: un pannello strappato fra due costole, una cucitura aperta e buchi di ruggine; il sole ci passa e taglia la stiva con lame di luce
const DIETRO = [[[-2.44, 5.3], [-2.47, 6.96], [-.9, 6.97], [-.62, 6.6], [-.06, 6.5], [-.04, 5.75], [-.7, 5.6], [-1.3, 5.2]], [[3, 4.72], [4.4, 4.62], [6.2, 4.72], [6.9, 4.86], [5.5, 5.04], [4.1, 5.0]]].map(c => frana(sagoma(c), .07)).concat([[-6.6, 7.6, 1.3, .8, 2], [-7.4, 5.0, .5, .7, 1], [5.4, 8.6, .9, .5, 4], [9.1, 6.4, .6, 1.0, 3], [-16, 8, .8, .5, 5]].map(q => frana(foro(...q), .10)));
function fasciame(M, r, acciaio) {
  const lamiera = (lato, u0, u1, v0, v1, base, rug, us, vs, B, dentro, op = {}) => {
    const giu = op.giu || 0, buco = vicini(B, u0, u1, v0 - giu, v1), cavo = lato > 0 && !op.liscia ? .035 : 0, tinta = (u, v, b) => { const e = 1 - sm(0, .8, b); M.vernice(V.mix(base, [.13, .06, .035], e * .8), rug + e * .5 + .22 * sm(.4, 0, v - v0) + .14 * sm(.5, 0, Math.min(u - u0, u1 - u)), .5); };
    if (giu) vs = [v0 - giu, ...vs.slice(1)]; // il bordo basso scende a coprire il corso di sotto, un dito più in fuori
    telo(M, (u, v) => fianco(lato, u, v, bozze(u, v) + .036 * (v < v0 - .05) - cavo * Math.sin(Math.PI * u / 1.25) ** 2 * Math.sin(Math.PI * lim((v - v0) / (v1 - v0), 0, 1))), us, vs, buco, { gira: lato < 0, sp: .03, fine: op.fine, tinta, dentro, alza: buco && lato > 0 ? lembo : null }); };
  const capi = (us, a, b) => { if (a < -29.9) us = [-30, -29.85, -29.5, -28.9, -28.2, ...us.filter(u => u > -27.6)]; if (b > 29.6) us = [...us.filter(u => u < 27), 27.6, 28.5, 29.1, 29.5, 29.7]; return us; };
  for (const lato of [1, -1]) for (let c = 0; c < CORSI.length - 1; c++) {
    const v0 = CORSI[c], v1 = CORSI[c + 1], giunti = [-30]; for (let u = -27.5 + (c % 2) * 2.5 - (lato < 0 ? .625 : 0); u < 28; u += 6.25) giunti.push(u); giunti.push(29.7);
    for (let k = 0; k + 1 < giunti.length; k++) {
      const a = giunti[k], b = giunti[k + 1], q = r(), base = q < .06 ? [.20, .085, .055] : q < .13 ? GRIGIO : V.per(v0 < 5.4 ? MINIO : BLU, .82 + r() * .4), stiva = a < 12.8 && b > -12.5;
      lamiera(lato, a, b, v0, v1, base, (.22 + r() * .30) * (lato > 0 && a > 12 ? .72 : 1), capi(passi(a, b, lato > 0 && a < 6.6 && b > -6.6 ? .625 : lato > 0 && a < 9 && b > -12 ? 1.0 : lato < 0 && a < 8 && b > -4 ? 1.25 : 2.6), a, b), lato > 0 && c ? [v0, (v0 + v1) / 2, v1] : [v0, v1], lato > 0 ? [squarcio, ...FORI] : DIETRO, stiva ? () => q > .6 ? M.vernice([.045, .062, .052], .30 + .2 * q, .8) : M.mat([.045, .032, .024], .9, .3, .40 + .2 * q, TIPO.FERRO) : null, { giu: c ? .17 : 0 });
    }
  }
  // castello di prua e impavesata: il fianco continua sopra il ponte
  for (const lato of [1, -1]) {
    lamiera(lato, 16, 29.7, HP, HP + 1.95, V.per(BLU, 1.05), .32, capi(passi(16.2, 29.7, 1.2), 16, 29.7), [HP, HP + .9, HP + 1.95], null, null, { liscia: 1 });
    lamiera(lato, 17, 29.7, HP + 1.95, HP + 2.8, V.per(BIANCO, .9), .40, capi(passi(17.4, 29.7, 1.2), 17, 29.7), [HP + 1.95, HP + 2.8], null, () => M.vernice(V.per(BIANCO, .7), .6), { liscia: 1, giu: .15 });
    for (const [a, b, h, rug] of lato > 0 ? [[-13.4, -11.45, 1.05, .42], [-8.05, 5.0, 1.05, .45], [8.2, 11.4, .98, .55], [11.4, 16.1, 1.05, .40]] : [[-13.4, -4.4, 1.05, .5], [-1.2, 4.9, 1.05, .5], [5.2, 16.1, 1.05, .45]]) {
      // gli ombrinali: tagli rettangolari al piede da cui scolava l'acqua
      const omb = passi(a + 1.2, b - 1.2, 2.9), scolo = (u, v) => Math.max(Math.min(...omb.map(x => Math.abs(u - x))) - .55, v - HP - .32, HP + .08 - v), us = [...passi(a, b, 1.25).filter(x => omb.every(y => Math.abs(x - y) > .8)), ...omb.flatMap(x => [x - .55, x + .55])].sort((x, y) => x - y);
      lamiera(lato, a, b, HP, HP + h, V.per(BIANCO, .85), rug, us, [HP, HP + .08, HP + .32, HP + h], lato > 0 && a < 3 && b > 0 ? [squarcio, scolo] : [scolo], () => M.vernice(V.per(BIANCO, .62), .62), { liscia: 1, fine: lato > 0 && a < 3 && b > 0 ? 3 : 1 });
      M.vernice(V.per(BIANCO, .8), .65); const c = passi(a, b, 2.2).filter(u => !(lato > 0 && u > 1.4 && u < 3.4)).map(u => fianco(lato, u, HP + h + .03, bozze(u, HP + h))); for (const q of lato > 0 && a < 1.7 && b > 3 ? [c.filter(p => p[0] < 2), c.filter(p => p[0] > 2)] : [c]) if (q.length > 1) M.tubo(q, .07, 5);
      M.vernice(V.per(BIANCO, .7), .6); for (const u of passi(a + .4, b - .3, 2.4)) if (lato < 0 || squarcio(u, HP) > .5) { const p = fianco(lato, u, HP + h - .1, -.05), q = fianco(lato, u, HP, -.55); trave(M, [p, q], [1, 0, 0], tavola(.02, .06), { aperto: true, salta: 1 }); }
    }
    // riga bianca del galleggiamento
    for (const [a, b] of lato > 0 ? [[-24, -7.3], [7.3, 29.4]] : [[-24, 29.4]]) { M.vernice(BIANCO, .36); const n = Math.round((b - a) / 1.25); M.griglia((i, j) => { const u = mix(a, b, i / n), v = 5.52 + j * .24; return fianco(lato, u, v, bozze(u, v) + .02); }, n, 1, { gira: lato < 0 }); }
  }
  M.ferro(.8, [.16, .13, .11]); M.tubo([3, 5, 7, 9, 11, 13, HP + 2.8].map(h => [dritto(h + .9) + .02, h + .9, 0]), .10, 6);
  // toppe saldate sopra, una per riquadro, con quattro bulloni
  for (const [u, v, col, g] of [[-11.56, 8.16, [.23, .09, .06], .04], [-10.94, 8.2, [.20, .085, .055], -.05], [-8.44, 9.72, GRIGIO, -.06], [9.06, 6.61, [.23, .09, .06], .07], [11.56, 9.7, V.per(BIANCO, .7), -.05], [-19.69, 8.16, GRIGIO, .05], [14.69, 8.2, GRIGIO, -.04]]) { const P = (x, y, s = .03) => { const X = u + x * .29 * Math.cos(g) - y * .33 * Math.sin(g), Y = v + x * .29 * Math.sin(g) + y * .33 * Math.cos(g); return fianco(1, X, Y, bozze(X, Y) - .02 + s); }, n = V.x(V.sub(P(1, 0), P(-1, 0)), V.sub(P(0, 1), P(0, -1))); M.vernice(col, .45); telo(M, P, [-1, 1], [-1, 1], null, { sp: .06, orlo: true }); acciaio(1.6); for (const [x, y] of [[-.8, -.82], [.8, -.8], [.8, .84], [-.8, .8]]) borchia(M, P(x, y), n, .04, 4); }
}

// ------------------------------------------------------------------ costole, correnti e lembi dello squarcio
function costole(M, acciaio) {
  const pr = angolare(.34, .13), co = angolare(.20, .10, .02), dentro = (lato, u, v) => fianco(lato, u, v, (lato > 0 ? -.03 : -.13) + bozze(u, v));
  for (let k = -10; k <= 10; k++) { const u = k * 1.25; acciaio(1.15); trave(M, [2.35, 5.45, 8.55, HP].map(v => dentro(-1, u, v)), [0, 0, 1], pr, { salta: [1, 4], aperto: true });
    if (Math.abs(u) > 6) trave(M, [2.35, 5.45, 8.55, HP].map(v => dentro(1, u, v)), [0, 0, -1], pr, { salta: [1, 4], aperto: true }); }
  // costole tagliate che pendono dal bordo del ponte, ognuna piegata a modo suo
  for (const [u, v, dx, dw] of [[-5, 9.6, .1, .5], [-3.75, 11.35, -.2, -.3], [-1.25, 11.25, .2, .3], [1.25, 11.3, -.2, .35], [3.75, 11.2, .3, -.3], [5, 10.9, .3, .2]]) { const a = dentro(1, u, HP), b = dentro(1, u, mix(HP, v, .5)), c = dentro(1, u + dx * .3, mix(HP, v, .85)), d = dentro(1, u + dx, v); trave(M, [a, b, V.add(c, [0, 0, dw * .3]), V.add(d, [0, 0, dw])], [0, 0, -1], pr, { salta: 4 }); }
  // correnti: a dietro interi, davanti strappati con la punta storta
  for (const v of [6.35, 8.95]) { trave(M, passi(-12.4, 12.7, 4).map(u => dentro(-1, u, v)), [0, 0, 1], co, { salta: 4, aperto: true });
    trave(M, [...passi(-12.4, -6.2, 3).map(u => dentro(1, u, v)), V.add(dentro(1, -5.6, v), [0, .1, .25]), V.add(dentro(1, -5.05, v), [0, v < 7 ? -.35 : .2, .75])], [0, 0, -1], co, { salta: 4 });
    trave(M, [...passi(12.7, 6.4, 3).map(u => dentro(1, u, v)), V.add(dentro(1, 6.0, v), [0, -.1, -.2]), V.add(dentro(1, 5.6, v), [0, v < 7 ? .3 : -.4, -.55])], [0, 0, -1], angolare(.20, -.10, .02), { salta: 4 }); }
}

// ------------------------------------------------------------------ ponte di coperta: lamiera bucata, bagli, boccaporto con i portelli in parte spariti
/** Portello del boccaporto: lamiera spessa con due traverse sotto; forato = [u, w, ru, rw, seme] */
function portello(M, acciaio, forato) { telo(M, (a, b) => [a, .03 * rum(a * 2, b * 1.3) - .02 * Math.sin(b * 5) ** 2, b], [-.98, 0, .98], passi(-3.45, 3.45, 1.72), forato && frana(foro(...forato), .12), { gira: true, sp: .10, orlo: true, dentro: () => acciaio(.9), tinta: (u, v, b) => M.vernice(GRIGIO, .55 + .3 * (1 - sm(0, .5, b))) }); acciaio(1); for (const a of [-.55, .55]) trave(M, [[a, -.1, -3.4], [a, -.1, 3.4]], [0, -1, 0], angolare(.16, .08), { salta: 4, aperto: true }); }
const quota = (u, w) => HP + cav(u) + .10 * (1 - (w / 5.5) ** 2), BOC = [-6.6, 7.6, 3.35];
function ponte(M, r, acciaio) {
  const fori = [foro(-3.9, 4.5, .75, .45, 1), foro(3.2, -4.5, .8, .4, 2), foro(9.8, 1.4, .8, .7, 3), foro(-9.2, -1.8, .7, .8, 5)].map(f => frana(f, .08)), w = (u, t) => t * largo(u, HP), bt = BOC[2] / 5.5;
  for (const [a, b, T] of [[-14, BOC[0], [-1, -.62, -.2, .2, .62, 1]], [BOC[1], 16.3, [-1, -.62, -.2, .2, .62, 1]], [BOC[0], BOC[1], [-1, -.8, -bt]], [BOC[0], BOC[1], [bt, .8, 1]]]) telo(M, (u, t) => [u, quota(u, w(u, t)) + .05 * rum(u * .7, t * 4), w(u, t)], passi(a, b, 1.7), T, (q => q && ((u, t) => q(u, w(u, t))))(vicini(fori, a, b, T[0] * 5.5, T[T.length - 1] * 5.5, .6)), { gira: true, sp: .03, dentro: () => acciaio(.8), tinta: (u, t, b) => M.vernice([.17, .085, .06], .5 + .3 * (1 - sm(0, .6, b)), .6) });
  acciaio(1.1); for (let u = -11.25; u < 13; u += 2.5) for (const [a, b] of u > BOC[0] && u < BOC[1] ? [[-5.4, -BOC[2]], [BOC[2], 5.4]] : [[-5.4, 5.4]]) trave(M, passi(a, b, 5).map(x => [u, quota(u, x) - .03, x]), [0, -1, 0], angolare(.30, .12), { salta: 4, aperto: true });
  // mastra del boccaporto: scende sotto il ponte e sale di un metro sopra
  const giro = [[BOC[0], BOC[2]], [BOC[1], BOC[2]], [BOC[1], -BOC[2]], [BOC[0], -BOC[2]]]; giro.forEach(([u, x], k) => { const [u2, x2] = giro[(k + 1) % 4], q = passi(0, 1, .34).map(t => [mix(u, u2, t), 0, mix(x, x2, t)]).map((p, i) => [p[0], quota(p[0], p[2]) + .02 * Math.sin(i * 9), p[2]]); M.vernice(V.per(OCRA, .8), .62); trave(M, q, [0, 1, 0], [[-.55, -.015], [1.02, -.015], [1.02, .015], [-.55, .015]], { aperto: true }); trave(M, q.map(p => V.add(p, [0, 1.04, 0])), [0, 1, 0], tavola(.03, .10), { aperto: true }); });
  const su = (k, rot, f, dy = 0, dw = 0) => { const u = BOC[0] + 1.015 + k * 2.03; M.con([u, quota(u, 0) + 1.16 + dy, dw], rot, 1, () => portello(M, acciaio, f)); };
  su(0, null); su(1, ruota(0, .05, 0), [.1, 1.2, .55, .7, 1], 0, .35); for (const k of [4, 5, 6]) su(k, ruota(0, .02 * (k - 5), 0), k === 4 ? [-.3, 2.3, .5, .6, 2] : null);
  // paratie ondulate della stiva
  for (const [u, s] of [[-12.5, 1], [12.8, -1]]) { M.mat([.06, .042, .030], .9, .3, .58, TIPO.FERRO); M.griglia((i, j) => { const t = i / 28, x = mix(-1, 1, t), v = [1, 4.5, 8, HP][j], q = [0, 0, .22, .22][i % 4]; return [u + s * q, v + cav(u), x * (largo(u, v) - .10)]; }, 28, 3, { gira: s > 0 }); }
}

// ------------------------------------------------------------------ prua: ponte del castello, porta, argano, bitte
function castelloPrua(M, r, acciaio) {
  const Q = HP + 1.95, w = (u, t) => t * largo(u, Q) * .985; M.vernice([.17, .085, .06], .6, .6); M.griglia((i, j) => { const u = mix(16.2, 29.4, i / 9), t = [-1, -.5, 0, .5, 1][j]; return [suS(u, Q), Q + cav(u) + .06 * (1 - t * t), w(u, t)]; }, 9, 4, { gira: true });
  const B = largo(16.2, Q); parete(M, [16.2, B], [16.2, -B], HP + cav(16) - .1, Q + cav(16) + .02, V.per(BIANCO, .9), .45, [[1.6, 2.5, HP + .1, HP + 1.75], [6.9, 7.8, HP + .1, HP + 1.75]]);
  M.vernice(V.per(BIANCO, .75), .6); M.con([15.8, HP + 1.1, B - 2.55], ruota(0, .5, 0), 1, () => trave(M, [[0, -.8, 0], [0, .8, 0]], [1, 0, 0], tavola(.03, .43)));
  // argano salpa-ancora
  M.con([21.6, Q + cav(21.6), 0], null, 1, () => { M.vernice(V.per(OCRA, .8), .62); for (const x of [-1.25, 1.25]) { cil(M, [0, .72, x], [0, 0, 1], .32, .32, -.2, .2, 8, ''); for (const s of [-1, 1]) cil(M, [0, .72, x + s * .20], [0, 0, 1], .55, .55, -.04, .04, 8, 'ab'); } acciaio(1.4); M.tubo([[0, .72, -1.9], [0, .72, 1.9]], .09, 6); for (const x of [-1.9, -.6, .6, 1.9]) trave(M, [[0, 0, x], [0, .95, x]], [1, 0, 0], tavola(.30, .05), { scala: t => 1 - .55 * t }); M.vernice(GRIGIO, .6); M.scatola([-.55, .45, 0], [.35, .42, .45], .05); });
  for (const [u, x] of [[18.4, 3.1], [25.2, 1.5], [25.2, -1.5]]) for (const d of [-.32, .32]) { acciaio(1.5); M.tornio([[.17, 0], [.17, .52], [.24, .62], [.0003, .70]], 6, [u + d, Q + cav(u), x], [0, 1, 0]); }
  M.vernice(V.per(BIANCO, .8), .5); M.tubo([[28.4, Q + 1, 0], [28.6, Q + 4.4, 0]], .055, 5);
}

// ------------------------------------------------------------------ castello di poppa: pareti con finestre vere, oblò, plancia con le ali, ringhiere
/** Parete di lamiera da a a b ([u, w]) fra le quote h0 e h1: guarda a destra di chi va da a verso b (visto dall'alto, con w in giù). ap = aperture [x0, x1, h0, h1] */
function parete(M, a, b, h0, h1, col, rug, ap = [], op = {}) {
  ap = ap.map(q => q.map(x => +x.toFixed(3)));
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), un = q => [...new Set(q.map(x => +x.toFixed(3)))].sort((x, y) => x - y), pulite = (q, f) => q.filter(x => f.every(y => Math.abs(x - y) > .22) || f.includes(x)), fx = ap.flatMap(q => [q[0], q[1]]), fy = ap.flatMap(q => [q[2], q[3]]), us = un([0, L, ...pulite(passi(0, L, op.passo || 1.7), fx), ...fx]), vs = un([h0, h1, ...pulite(passi(h0, h1, 1.0), fy), ...fy]), sf = op.inclina || 0, D = V.x([b[0] - a[0], 0, b[1] - a[1]], [0, 1, 0]).map(x => x / L);
  const buco = ap.length ? (x, y) => Math.min(...ap.map(q => Math.max(Math.abs(x - (q[0] + q[1]) / 2) - (q[1] - q[0]) / 2, Math.abs(y - (q[2] + q[3]) / 2) - (q[3] - q[2]) / 2))) : null;
  telo(M, (x, y) => [mix(a[0], b[0], x / L) + D[0] * sf * (y - h0), y, mix(a[1], b[1], x / L) + D[2] * sf * (y - h0)], us, vs, buco, { fine: 1, sp: .07, alza: (x, y) => .045 * rum(x * .6 + h0, y * .9 + a[0]), tinta: (x, y, q) => M.vernice(col, rug + .30 * sm(.7, 0, y - h0) + .16 * sm(.5, 0, h1 - y) + .5 * Math.max(0, rum(x * 1.1 + a[1], 3)) + .12 * (1 - sm(0, .3, q)), .55) });
}
const casa = (M, C, h0, h1, col, rug, ap = {}, op = {}) => C.forEach((p, k) => parete(M, p, C[(k + 1) % C.length], h0, h1, col, rug, ap[k], op[k]));
/** Ponte piano con il bordo: contorno convesso [u, w] nello stesso verso di casa() */
const soletta = (M, C, h, s = .12) => { M.poli(C.map(([u, w]) => [u, h, w]), [0, 1, 0]); M.poli(C.map(([u, w]) => [u, h - s, w]), [0, -1, 0]); C.forEach(([u, w], k) => { const [a, b] = C[(k + 1) % C.length]; M.poli([[u, h - s, w], [a, h - s, b], [a, h, b], [u, h, w]], V.x([a - u, 0, b - w], [0, 1, 0])); }); };
/** Oblò: cornice e vetro nero (o buco, se il vetro non c'è più) */
function oblo(M, p, n, q = .24, rotto) { M.vernice(V.per(OCRA, .55), .55); M.tornio([[q * 1.32, .01], [q * .92, .05]], 8, p, n); if (rotto) M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); else M.mat([.020, .026, .028], .12, 0, 0, TIPO.GOMMA); tondo(M, V.add(p, V.n(n), .014), n, q * .92); }
/** Ringhiera: montanti e correnti lungo i punti */
function ringhiera(M, pt, alta = 1, op = {}) { M.vernice(V.per(BIANCO, .8), .55); const q = []; for (let k = 0; k + 1 < pt.length; k++) q.push(...passi(0, 1, 1.6 / V.l(V.sub(pt[k + 1], pt[k]))).slice(k ? 1 : 0).map(t => V.mix(pt[k], pt[k + 1], t))); q.forEach((p, k) => { if (k % 5 !== 3 || !op.rotta) M.tubo([p, V.add(p, [.03 * Math.sin(k * 7), alta, .05 * Math.sin(k * 5)])], .045, 4, { aperto: true }); }); for (const h of [.55, 1]) M.tubo(pt.map((p, k) => V.add(p, [0, alta * h - (op.rotta ? .10 * (k % 2) : 0), 0])), .035, 4, { aperto: true }); }

function casseretto(M, r, acciaio) {
  const Q = 12, A = [[-23.5, 4.3], [-14, 4.3], [-14, -4.3], [-23.5, -4.3], [-26, -2.9], [-26, 2.9]], B = [[-22.6, 3.9], [-15, 3.9], [-15, -3.9], [-22.6, -3.9], [-24.4, -2.6], [-24.4, 2.6]], P = [[-20, 3.5], [-15.5, 3.5], [-15.5, -3.5], [-20, -3.5]], h1 = Q + 2.4, h2 = h1 + 2.35, h3 = h2 + 2.5, porta = (x, h) => [x, x + .85, h + .12, h + 2.0], fin = (x, h, l = .75, a = .85) => [x, x + l, h + .95, h + .95 + a];
  casa(M, A, Q - .3, h1, BIANCO, .34, { 0: [porta(6.4, Q)], 1: [porta(1.0, Q)], 2: [porta(5.2, Q)] });
  casa(M, B, h1, h2, V.per(BIANCO, .94), .32, { 0: [fin(1.2, h1), fin(3.1, h1), porta(5.4, h1)], 1: [fin(.7, h1), fin(2.3, h1), fin(4.7, h1), fin(6.3, h1)], 2: [porta(1.4, h1), fin(4.2, h1), fin(6, h1)] });
  casa(M, P, h2, h3, BIANCO, .28, { 0: [porta(.5, h2), fin(1.9, h2, 1.0, .95), fin(3.15, h2, 1.0, .95)], 1: [0, 1, 2, 3, 4, 5].map(k => fin(.22 + k * 1.12, h2, .94, .95)), 2: [fin(.35, h2, 1.0, .95), fin(1.6, h2, 1.0, .95), porta(3.2, h2)], 3: [fin(1.2, h2), fin(4.6, h2)] }, { 1: { inclina: .14 } });
  // solette dei ponti, con lo sbalzo; le ali di plancia arrivano fino al bordo della nave
  M.vernice([.17, .085, .06], .6, .6); const largo2 = (C, k) => C.map(([u, w]) => [u + Math.sign(u + 19.5) * k, w + Math.sign(w) * k]); soletta(M, largo2(A, .35), h1 + .02); soletta(M, largo2(B, .25), h2 + .02);
  soletta(M, [[-19.4, 5.5], [-15.6, 5.5], [-15.6, 3.6], [-19.4, 3.6]], h2 + .05); soletta(M, [[-19.4, -3.6], [-15.6, -3.6], [-15.6, -5.5], [-19.4, -5.5]], h2 + .05); M.vernice(V.per(BIANCO, .85), .5); soletta(M, [[-20.3, 3.9], [-14.7, 3.9], [-14.7, -3.9], [-20.3, -3.9]], h3 + .10, .16);
  for (const s of [1, -1]) { for (const u of [-18.8, -16.2]) { M.vernice(V.per(BIANCO, .7), .6); trave(M, [[u, h1 + 1.1, 3.9 * s], [u, h2 - .1, 5.3 * s]], [0, 1, 0], tavola(.07, .05), { aperto: true }); } M.con([0, 0, 0], null, 1, () => { const C = [[-19.4, 5.5 * s], [-15.6, 5.5 * s], [-15.6, 3.6 * s]]; if (s > 0) { parete(M, C[0], C[1], h2, h2 + 1.05, BIANCO, .5); parete(M, C[1], C[2], h2, h2 + 1.05, BIANCO, .42); } else { parete(M, C[1], C[0], h2, h2 + 1.05, BIANCO, .5); parete(M, C[2], C[1], h2, h2 + 1.05, BIANCO, .42); } }); }
  // oblò
  for (const u of [-22.6, -21.2, -19.8, -15.4]) oblo(M, [u, Q + 1.45, 4.33], [0, 0, 1], .24, u === -21.2); for (const u of [-21.8, -19.4, -17]) oblo(M, [u, Q + 1.45, -4.33], [0, 0, -1]); for (const w of [2.4, .8, -.9, -2.5]) oblo(M, [-13.97, Q + 1.45, w], [1, 0, 0], .24, w === .8); for (const w of [-1.4, 1.4]) oblo(M, [-26.03, Q + 1.45, w], [-1, 0, 0]);
  for (const u of [-24.5, -22.4, -20.3, -18.2]) { const p = fianco(1, u, 10.95, .09), q = fianco(1, u + .3, 10.95, .09); oblo(M, p, V.x(V.sub(q, p), [0, 1, 0]), .22, u === -20.3); }
  // ringhiere, scala, maniche a vento, albero
  ringhiera(M, [[-23.8, h1 + .02, 4.5], [-13.8, h1 + .02, 4.5], [-13.8, h1 + .02, -4.5]], 1, { rotta: true }); ringhiera(M, [[-20.2, h2 + .02, -3.9], [-22.7, h2 + .02, -4.0], [-24.5, h2 + .02, -2.7], [-24.5, h2 + .02, 2.7], [-22.7, h2 + .02, 4.0], [-20.2, h2 + .02, 3.9]]); ringhiera(M, [[-20, h3 + .1, -3.6], [-20, h3 + .1, 3.6]], .8); ringhiera(M, [[-27.8, Q + .1, -2.4], [-28.9, Q + .1, 0], [-27.8, Q + .1, 2.4]], 1.05);
  M.vernice(V.per(BIANCO, .75), .6); for (const w of [4.45, 5.15]) trave(M, [[-13.2, Q, w], [-15.6, h1 + .1, w]], [0, 1, 0], tavola(.09, .03), { aperto: true }); for (let k = 1; k < 9; k++) trave(M, [[mix(-13.2, -15.6, k / 9), mix(Q, h1 + .1, k / 9), 4.45], [mix(-13.2, -15.6, k / 9), mix(Q, h1 + .1, k / 9), 5.15]], [0, 1, 0], tavola(.02, .10), { aperto: true });
  for (const [u, h, w, a, col] of [[-12.4, 12, 3.3, .3, OCRA], [-12.6, 12, -3.2, -.5, OCRA], [10.2, 11.9, 4.4, .8, BIANCO]]) M.con([u, h, w], ruota(0, a, 0), 1.15, () => { M.vernice(V.per(col, .9), .5); M.tubo([[0, 0, 0], [0, 1.0, 0], [.05, 1.42, 0], [.22, 1.64, 0], [.60, 1.70, 0]], t => .20 + .22 * sm(.45, 1, t), 8, { aperto: true }); M.vernice([.10, .035, .025], .5); M.tornio([[.40, .545], [.0003, .36]], 8, [0, 1.70, 0], [1, 0, 0]); });
  M.con([-17.6, h3 + .1, 0], null, 1, () => { M.vernice(V.per(BIANCO, .85), .45); for (const [x, z] of [[1.1, 0], [-.8, .9], [-.8, -.9]]) M.tubo([[x, 0, z], [x * .12, 3.5, z * .12]], .08, 5, { aperto: true }); M.tubo([[0, 3.2, 0], [0, 5.6, 0]], .075, 5); M.tubo([[0, 4.1, -1.5], [0, 4.25, 1.5]], .055, 5); });
}

// ------------------------------------------------------------------ fumaiolo: tre fasce di colore, bocca con i tubi
function fumaiolo(M) {
  const f = (i, h) => { const a = -i / 16 * 6.28318, k = 1 - .035 * h, c = Math.cos(a), s = Math.sin(a); return [-22.1 - h * .17 + Math.sign(c) * Math.abs(c) ** .8 * 1.35 * k, 16.77 + h, Math.sign(s) * Math.abs(s) ** .8 * .92 * k]; }, fascia = (hs, col, rug) => { M.vernice(col, rug, .5); M.griglia((i, j) => f(i, hs[j]), 16, hs.length - 1, { chiusa: true }); };
  fascia([0, .9, 1.9], OCRA, .36); fascia([1.9, 2.9], [.15, .040, .025], .5); fascia([2.9, 3.4], OCRA, .4); fascia([3.4, 4.3, 4.45], [.03, .03, .03], .35); M.mat([.012, .010, .009], .95, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const p = f(i, 4.45 - .7 * Math.min(1, j)); return j < 2 ? V.add(p, V.sub([-22.85, p[1], 0], p), .04) : [-22.8, 16.77 + 3.75, 0]; }, 16, 2, { chiusa: true });
  M.ferro(.6, [.10, .09, .085]); for (const [x, z, h] of [[-.45, .2, 5.0], [.25, -.25, 5.2], [.35, .3, 4.8]]) M.tubo([[-22.8 + x, 20, z], [-22.85 + x, 16.77 + h, z]], .15, 7, { aperto: true });
  M.vernice(BIANCO, .4); for (const s of [1, -1]) M.poli([[-.45, 0], [0, -.42], [.45, 0], [0, .42]].map(([x, y]) => [-22.5 + x, 16.77 + 2.4 + y, s * .87]), [0, 0, s]);
}

// ------------------------------------------------------------------ gru di carico: albero a due gambe, bighi, cavi
const PUNTA = [2.6, 19.6, 6.9];
function gru(M, acciaio) {
  const q = 12.05, cima = q + 9.6; M.vernice(V.per(OCRA, .9), .45); for (const s of [1, -1]) M.tubo([[12.2, 1.5, 4.2 * s], [12.2, cima, .95 * s]], t => .32 - .12 * t, 8, { aperto: true });
  for (const [h, w] of [[q + 4.6, 1.75], [q + 7.4, 1.32]]) M.tubo([[12.2, h, -w], [12.2, h, w]], .13, 6, { aperto: true }); M.scatola([12.2, cima, 0], [.45, .14, 1.75], .04); M.tubo([[12.2, cima, 0], [12.2, cima + 2.3, 0]], .08, 5);
  const bigo = (a, b) => M.tubo([a, V.mix(a, b, .5), b], t => .13 + .09 * Math.sin(Math.PI * t), 7); M.vernice(OCRA, .5); bigo([11.7, q + 1.3, 1.9], PUNTA); bigo([11.8, q + 1.2, -1.9], [3.6, q + 1.5, -5.7]);
  const c0 = [12.1, cima, 0]; for (const [w, b, cala] of [[1.5, PUNTA, .12], [.8, V.add(PUNTA, [.1, -.1, 0]), .45], [-1.5, [3.7, q + 1.6, -5.7], .7], [1.6, [20.5, 14.6, 2.6], .2], [-1.6, [20.5, 14.6, -2.6], .25]]) fune(M, V.add(c0, [0, 0, w]), b, cala); fune(M, V.add(c0, [0, 2.2, 0]), [-17.5, 24.3, 0], 1.6);
  for (const s of [1, -1]) { M.vernice(GRIGIO, .6); M.scatola([13.7, q + .55, 1.5 * s], [.4, .5, .3], .05); acciaio(1.5); M.tornio([[.42, -.45], [.42, -.40], [.22, -.36], [.22, .36], [.42, .40], [.42, .45]], 9, [13.1, q + .6, 1.5 * s], [0, 0, 1]); }
}

// ------------------------------------------------------------------ sotto la poppa: elica che spunta dalla sabbia, timone
function poppaSotto(M, acciaio) {
  const c = [-25.9, 4.35, 0], bronzo = () => M.mat([.36, .22, .08], .5, .75, .30, TIPO.FERRO); bronzo(); M.tornio([[.0003, -.75], [.18, -.62], [.34, -.25], [.36, .2], [.30, .5]], 10, c, [1, 0, 0]);
  for (const a of [-.98, 1.12, 3.2]) telo(M, (t, k) => { const q = mix(.3, 1.8, t), l = .72 * Math.pow(Math.sin(Math.PI * lim(.14 + t * .80, 0, 1)), .7) * k, inc = mix(1.0, .50, t), x = l * Math.sin(inc), y = l * Math.cos(inc); return [c[0] + x + .1 * t, c[1] + Math.cos(a) * q - Math.sin(a) * y, c[2] + Math.sin(a) * q + Math.cos(a) * y]; }, passi(0, 1, .167), [-1, -.45, .15, 1], null, { sp: .05, orlo: true, dentro: bronzo });
  acciaio(1.6); M.tubo([[-24.4, 4.35, 0], [-25.5, 4.35, 0]], .22, 8); M.vernice(MINIO, .6); M.con([-27.6, 3.9, .12], ruota(0, .22, 0), 1, () => M.griglia((i, j) => { const a = i / 10 * 6.28318, c = Math.cos(a), y = [-2.4, 0, 2.6][j]; return [c * (.95 - .08 * j) + (c > 0 ? .1 : 0), y, Math.sin(a) * .16 * (1 + .5 * c)]; }, 10, 2, { chiusa: true, gira: true })); acciaio(1.3); M.tubo([[-26.75, 6.1, .1], [-26.75, 7.6, .1]], .14, 7);
}

// ------------------------------------------------------------------ il nome, a lettere di lamiera saldate; una manca, una pende
export const LETTERE = { B: [[0, 0, 0, 1], [0, 1, .5, .95], [.5, .95, .5, .56], [.5, .56, 0, .52], [.5, .5, .56, .06], [.56, .06, 0, 0]], U: [[0, 1, 0, .1], [0, .08, .56, .08], [.56, .1, .56, 1]], O: [[0, .06, 0, .94], [0, .95, .56, .95], [.56, .94, .56, .06], [.56, .05, 0, .05]], N: [[0, 0, 0, 1], [0, 1, .56, 0], [.56, 0, .56, 1]], A: [[0, 0, .28, 1], [.28, 1, .56, 0], [.12, .36, .44, .36]], S: [[.56, .92, 0, .92], [0, .92, 0, .52], [0, .52, .56, .52], [.56, .52, .56, .06], [.56, .06, 0, .06]], T: [[.28, 0, .28, 1], [-.04, .95, .6, .95]], E: [[0, 0, 0, 1], [0, .95, .52, .95], [0, .5, .42, .5], [0, .05, .52, .05]] };
function nome(M) { let u = 17.5; for (const l of 'BUONA SO TE') { const L = LETTERE[l]; if (L) for (const [a, b, c, d] of L) { const giu = u > 25 ? .22 : 0, P = (x, y) => fianco(1, u + x * 1.02 + giu * y, HP + .42 + y * 1.0 - giu * (x + .4), bozze(u, HP + 1) + .06), p = P(a, b), q = P(c, d); M.vernice(BIANCO, .20); trave(M, [p, q], [0, -.25, 1], tavola(.025, .085), { aperto: true, salta: 2 }); } u += l === ' ' ? .55 : .82; } }

// ------------------------------------------------------------------ appesi in verticale vera: gancio con la rete, scialuppa, catena e ancora
function maglia(M, p, q, an, l, w, r) { const R = versoY(V.sub(q, p)), c = V.mix(p, q, .5), pt = []; for (let j = 0; j <= 6; j++) { const b = j / 6 * 6.28318, x = Math.sign(Math.cos(b)) * Math.min(w, Math.abs(Math.cos(b)) * w * 1.6) * (j % 3 ? 1 : .85), y = [0, 1, 1, 0, -1, -1, 0][j] * l; pt.push(V.add(c, R([x * Math.cos(an), y, x * Math.sin(an)]))); } M.tubo(pt, r, 3, { aperto: true }); }
export function catena(M, pt, l, w, r) { const m = morbida(pt, 8), D = [0]; for (let i = 1; i < m.length; i++) D.push(D[i - 1] + V.l(V.sub(m[i], m[i - 1]))); const n = Math.round(D[D.length - 1] / (l * 1.5)), a = s => { let k = 1; while (k < m.length - 1 && D[k] < s) k++; return V.mix(m[k - 1], m[k], (s - D[k - 1]) / (D[k] - D[k - 1] || 1)); }; for (let k = 0; k < n; k++) maglia(M, a(k / n * D[D.length - 1]), a((k + 1) / n * D[D.length - 1]), k % 2 ? 1.5708 : 0, l, w, r); }
export const copertone = (M, c, asse, r = .46, q = .17, seg = 10) => { M.gomma(.032, .92); M.tornio([[r - q, -.06], [r - q * .7, -.13], [r - .01, -.10], [r - .01, .10], [r - q * .7, .13], [r - q, .06]], seg, c, V.n(asse)); };
function fuoriBordo(M, r, acciaio) {
  const P = mondo(PUNTA), G = [P[0], 10.1, P[2]]; fune(M, P, V.add(G, [0, 1.6, 0])); acciaio(1.5); M.scatola(V.add(G, [0, 1.45, 0]), [.16, .24, .10], .04); M.tubo(morbida([[0, 1.2, 0], [0, .95, 0], [.17, .78, 0], [.02, .62, 0], [-.17, .74, 0]], 2).map(p => V.add(G, p)), .05, 5);
  // rete di carico: fettucce incrociate raccolte nel gancio, che si gonfiano in basso dove pesano le casse
  const S = (t, a) => { const q = t < .56 ? mix(.05, 1, Math.pow(t / .56, 1.25)) : Math.sqrt(Math.max(.002, 1 - ((t - .56) / .45) ** 2)), k = 1.16 / Math.pow(Math.cos(a) ** 4 + Math.sin(a) ** 4, .25) * (1 + .06 * Math.sin(a * 3 + 1)); return V.add(G, [Math.cos(a) * q * k, .72 - 3.15 * t - .10 * t * Math.sin(a * 2 + .6), Math.sin(a) * q * k * .86]); };
  M.stoffa([.25, .185, .11]); for (const s of [1, -1]) for (let k = 0; k < 10; k++) M.griglia((i, j) => { const t = i / 7, a = k / 10 * 6.28318 + s * t * 1.45, p = S(t, a); return S(t, a + (j - .5) * .085 / Math.max(.2, Math.hypot(p[0] - G[0], p[2] - G[2]))); }, 7, 1, { gira: true });
  cassa(M, V.add(G, [.12, -1.62, .05]), [.80, .58, .62], ruota(.06, .5, .10), r); cassa(M, V.add(G, [-.15, -.78, -.10]), [.46, .30, .48], ruota(-.2, 1.1, .22), r);
  // scialuppa: un paranco ha ceduto, pende per la poppa e mostra le panche
  const g = mondo([-20.6, 15.2, 6.1]); M.con([g[0] + .1, g[1] - 3.55, g[2] + .55], ruota(1.22, .42, .10), 1, () => {
    const B = sagomaScialuppa;
    telo(M, B, [0, .06, .18, .34, .5, .66, .82, .94, 1], passi(0, 3.14159, .52), frana(foro(.66, 1.9, .09, .33, 1), .02), { sp: .05, orlo: true, dentro: () => M.vernice(V.per(BIANCO, .75), .42), tinta: (t, a) => M.vernice(Math.abs(a - 1.5708) > 1.25 ? BIANCO : [.17, .060, .030], .40) });
    for (const t of [.24, .44, .62, .8]) { M.stoffa([.26, .17, .10]); trave(M, [B(t, .22), B(t, 2.92)], [0, 1, 0], tavola(.03, .15), { aperto: true }); } M.vernice(BIANCO, .4); for (const a of [0, 3.14159]) M.tubo(passi(0, 1, .143).map(t => B(t, a)), .07, 4, { aperto: true }); });
  fune(M, g, [g[0], g[1] - .75, g[2] + .1], 0, .045); M.con(POSA, R, 1, () => { for (const [u, h, s, st] of [[-20.6, 0, 1, 0], [-16.6, -.5, 1, .5], [-20.6, 0, -1, 0], [-16.6, 0, -1, 0]]) { M.vernice(V.per(BIANCO, .8), .5); M.tubo([[u, 14.4, 4.5 * s], [u, 15.7, 4.55 * s], [u + st, 16.4 + h, 5.0 * s], [u + st * 1.4, 16.3 + h * 1.5, 5.7 * s], [u + st * 1.6, 15.3 + h * 1.8, 6.1 * s]], .12, 5, { aperto: true }); } });
  // parabordi: vecchi copertoni appesi alla murata, e una scala di corda per salire
  for (const [u, v] of [[-8.6, 7.1], [-10.4, 6.5], [11.2, 6.6]]) { const p = mondo(fianco(1, u, v, .22)), q = mondo(fianco(1, u, v + 1.5, .05)); acciaio(1.5); borchia(M, q, R([0, 0, 1]), .08, 6); copertone(M, p, ruota(SB, .1, .04)([.05, 0, 1])); M.stoffa([.30, .22, .13]); M.tubo([V.add(p, [0, .40, 0]), q], .035, 3, { aperto: true }); }
  const a = mondo(fianco(1, -7.55, HP + 1.1, .12)), giu = [a[0] + .1, .6, a[2] + .25], T = (t, x) => V.add(V.mix(a, giu, t), [x + .10 * Math.sin(t * 5) * t, 0, .06 * Math.sin(t * 9)]); M.stoffa([.30, .22, .13]); for (const x of [-.24, .24]) M.tubo(passi(0, 1, .125).map(t => T(t, x)), .03, 3, { aperto: true }); for (let k = 1; k < 17; k++) if (k !== 6 && k !== 13) { M.stoffa([.27, .18, .10]); trave(M, [T(k / 17, -.30), V.add(T(k / 17, .30), [0, k === 9 ? -.16 : 0, 0])], [0, 1, 0], tavola(.022, .05), { aperto: true }); }
  // cubia, catena e ancora mezza sepolta
  const c0 = fianco(1, 24.4, 11.2, .1), c1 = fianco(1, 24.9, 11.2, .1), nn = V.x(V.sub(c1, c0), V.sub(fianco(1, 24.4, 11.7, .1), c0)); M.con(POSA, R, 1, () => { acciaio(1.6); M.tornio([[.62, -.05], [.62, .10], [.44, .22], [.34, .12], [.32, -.02]], 12, c0, V.n(nn)); M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); M.tornio([[.34, .0], [.0003, .01]], 10, c0, V.n(nn)); });
  const o = V.add(mondo(c0), [.05, -.05, .35]); acciaio(1.5); catena(M, [o, V.add(o, [.1, -.5, .32]), [o[0] + .1, 5, o[2] + .5], [o[0], 1.0, o[2] + .6], [o[0] - .5, .12, o[2] + 1.6], [o[0] - 2.6, .02, o[2] + 3.4], [o[0] - 3.4, .06, o[2] + 6.2]], .56, .26, .080);
  M.con([o[0] - 3.4, .25, o[2] + 7.0], ruota(.30, .15, .5), 1, () => { acciaio(1.7); trave(M, [[0, .0, -.9], [0, 0, 1.7]], [0, 1, 0], tavola(.13, .17), { scala: t => .8 + .5 * t }); M.scatola([0, 0, 1.75], [.85, .20, .28], .06); for (const s of [1, -1]) trave(M, [[.62 * s, .02, 1.7], [.74 * s, .22, .9], [.78 * s, .5, .1]], [0, 1, 0], [[-.07, -.24], [.07, -.24], [.07, .24], [-.07, .24]], { scala: t => 1.15 - t * .95 }); M.tubo(morbida([[-.2, 0, -.85], [0, 0, -1.2], [.2, 0, -.85]], 3), .06, 5); });
}

// ------------------------------------------------------------------ roba d'officina: pezzi leggeri, fatti per essere visti da qualche metro
const Y_ = [0, 1, 0], ZERO = [0, 0, 0];
export const assi = (M, k = 1) => M.mat([.255 * k, .170 * k, .105 * k], .9, 0, 0, TIPO.GOMMA), nero = (M, k = .03) => M.mat([k, k * .97, k * .92], .7, 0, 0, TIPO.GOMMA), nudo = (M, k = 1) => M.ferro(.38, [.19 * k, .18 * k, .165 * k], .5), vecchio = (M, k = 1) => M.ferro(.75, [.115 * k, .095 * k, .080 * k], .7), grafite = (M, k = 1) => M.vernice([.045 * k, .042 * k, .039 * k], .55, .6), tela = (M, k = 1, c = [.22, .17, .11]) => M.stoffa(V.per(c, k)), ottone = M => M.mat([.42, .28, .10], .35, .9, .2, TIPO.FERRO), brace = (M, k = 1) => M.mat([1, .24, .03], .3, .85 * k, .37, TIPO.NEON);
/** Faccia piana con la normale sua, voltata dalla parte di "fuori" */
export const faccia = (M, q, fuori) => { let g = [0, 0, 0]; for (let k = 2; k < q.length; k++) g = V.add(g, V.x(V.sub(q[k - 1], q[0]), V.sub(q[k], q[0]))); M.poli(V.p(g, fuori) < 0 ? [...q].reverse() : q); };
/** Motore a otto cilindri tirato fuori da un'auto. Origine al centro del basamento, davanti +Z, lungo un metro. op: col dei coperchi, spoglio (senza filtro né carburatore: ci stanno lavorando) */
export function motore(M, op = {}) {
  const Z = [0, 0, 1]; vecchio(M, 1.1); fuso(M, [[-.02, .12, .31], [.14, .17, .31], [.30, .25, .30]], 'b'); grafite(M, 1.2); fuso(M, [[-.20, .10, .20, 0, -.06], [-.02, .13, .30]], 'a');
  for (const s of [1, -1]) { M.con([s * .19, .23, 0], ruota(0, 0, -s * .78), 1, () => { nudo(M, .85); fuso(M, [[0, .105, .31], [.15, .085, .30]]); M.vernice(op.col || [.17, .040, .028], .44); fuso(M, [[.15, .060, .28], [.215, .042, .265]]); }); M.ferro(.85, [.15, .080, .045], .8); M.tubo([[s * .30, .27, .24], [s * .37, .10, .02], [s * .33, -.06, -.34]], .036, 4, { aperto: true }); }
  if (!op.spoglio) { nudo(M); fuso(M, [[.30, .11, .24], [.42, .06, .15]], ''); fuso(M, [[.42, .05, .07, 0, .02], [.52, .06, .08, 0, .02]]); grafite(M); cil(M, [0, .52, .02], Y_, .17, .16, 0, .08, 8); }
  nudo(M, 1.2); cil(M, [0, .03, .31], Z, .10, .10, 0, .07, 7); cil(M, [.03, .27, .31], Z, .07, .07, 0, .07, 6); nero(M); for (const x of [-.10, .09]) M.poli([[x - .012, .03, .355], [x + .012, .03, .355], [x * .75 + .045, .27, .355], [x * .75 + .021, .27, .355]], Z); vecchio(M, 1.2); cil(M, [0, .08, -.31], [0, 0, -1], .20, .12, 0, .22, 8);
}
/** Assale rigido con il differenziale, i tamburi e le sue balestre: largo 1.6 lungo X, origine al centro del tubo */
export function assale(M) { vecchio(M, 1.15); M.tubo([[-.72, 0, 0], [.72, 0, 0]], .046, 5, { aperto: true }); cil(M, [.06, 0, -.09], [0, 0, 1], .15, .15, 0, .15, 8, 'ab'); cil(M, [.06, 0, .06], [0, 0, 1], .09, .035, 0, .16, 6); for (const s of [1, -1]) { vecchio(M, .8); cil(M, [s * .70, 0, 0], [s, 0, 0], .15, .145, 0, .08, 8); nudo(M); cil(M, [s * .78, 0, 0], [s, 0, 0], .05, .045, 0, .05, 6); grafite(M); trave(M, [[s * .48, .13, -.52], [s * .48, .055, 0], [s * .48, .13, .52]], Y_, tavola(.022, .034)); trave(M, [[s * .48, .055, -.30], [s * .48, .015, 0], [s * .48, .055, .30]], Y_, tavola(.020, .034), { aperto: true }); } }
/** Lampada a olio di bordo: serbatoio d'ottone, gabbietta, cappello, manico. La fiamma sta fra i fuochi del luogo, .11 sopra l'origine */
export function lampada(M, p) { M.con(p, null, 1, () => { ottone(M); cil(M, ZERO, Y_, .080, .085, 0, .065, 7, 'ab'); cil(M, [0, .065, 0], Y_, .034, .030, 0, .035, 5); vecchio(M, .7); for (const a of [.4, 2.5, 4.6]) M.tubo([[Math.cos(a) * .072, .05, Math.sin(a) * .072], [Math.cos(a) * .078, .27, Math.sin(a) * .078]], .008, 3, { aperto: true }); ottone(M); cil(M, [0, .27, 0], Y_, .092, .035, 0, .075, 7, 'ab'); vecchio(M, .7); M.tubo([[-.085, .28, 0], [-.07, .41, 0], [0, .46, 0], [.07, .41, 0], [.085, .28, 0]], .008, 3, { aperto: true }); }); }
/** Gabbia di legno da spedizione: due slitte, il piano, quattro montanti e il telaio di sopra. a e b mezze misure, h altezza; lati: i fianchi che hanno ancora le assi, per esempio ['-z', '+x'] */
function gabbia(M, [a, h, b], lati, r) {
  for (const x of [-.82, .82]) { assi(M, .55 + r() * .2); trave(M, [[x * a, .055, -b - .05], [x * a, .055, b + .05]], Y_, tavola(.055, .06)); } assi(M, .85); fuso(M, [[.11, a, b], [.145, a, b]]);
  for (const x of [1, -1]) for (const z of [1, -1]) { assi(M, .7 + r() * .4); trave(M, [[x * (a - .045), .14, z * (b - .045)], [x * (a - .045), h, z * (b - .045)]], [1, 0, 0], tavola(.045, .045), { aperto: true }); }
  for (const z of [1, -1]) { assi(M, .75 + r() * .4); trave(M, [[-a, h, z * (b - .045)], [a, h, z * (b - .045)]], Y_, tavola(.05, .04)); } for (const x of [1, -1]) { assi(M, .7 + r() * .4); trave(M, [[x * (a - .045), h - .01, -b], [x * (a - .045), h - .01, b]], Y_, tavola(.04, .04), { aperto: true }); }
  for (const l of lati) { const s = l[0] === '-' ? -1 : 1, x = l[1] === 'x', c = x ? b : a, fuori = x ? [s, 0, 0] : [0, 0, s], P = (u, y, k) => x ? [s * (a + k), y, u * c] : [u * c, y, s * (b + k)], n = Math.max(2, Math.round((h - .2) / .24)); for (let k = 0; k < n; k++) { if (r() < .16) continue; const y = mix(.20, h - .08, (k + .5) / n), d = (r() - .5) * .05; assi(M, .65 + r() * .75); M.poli([P(-1, y - .085 - d, .008), P(1, y - .085 + d, .008), P(1, y + .085 + d, .008), P(-1, y + .085 - d, .008)], fuori); } }
}
/** Auto ancora sotto il telo di spedizione, con le cinghie: si vedono la sagoma e le gomme sgonfie. Davanti +Z, origine a terra */
function autoCoperta(M, seme, col) {
  const S = [[-2.22, .60, .80], [-2.02, .98, .90], [-1.20, 1.05, .93], [-.72, 1.40, .93], [.36, 1.42, .93], [1.05, 1.05, .93], [2.02, .90, .89], [2.24, .56, .78]], P = (i, j) => { const [z, top, w] = S[i], y0 = .24 + .10 * rum(i * .9 + seme, j * .7), cin = Math.min(top - .03, .90), q = [[-1.03, y0], [-1.02, .60], [-.95, cin], [-.60, top], [.60, top], [.95, cin], [1.02, .60], [1.03, y0]][j], piega = j === 0 || j === 7 ? .05 * Math.sin(i * 2.3 + seme * 3) : 0; return [q[0] * w + piega, q[1] + .03 * rum(i * 1.7 + seme, j * 1.3), z + .03 * Math.sin(j * 2.1 + seme)]; };
  tela(M, 1, col); M.griglia(P, S.length - 1, 7, { colore: (i, j) => V.per(col, (j === 3 || j === 4 ? 1.25 : .85) + .12 * Math.sin(i * 2.7 + j * 1.9 + seme)) }); for (const [i, s] of [[0, -1], [S.length - 1, 1]]) M.poli([0, 1, 2, 3, 4, 5, 6, 7].map(j => P(i, j)), [0, 0, s]);
  M.stoffa([.13, .075, .035]); for (const z of [-1.5, .75]) { const i = z < 0 ? 1.6 : 4.6, a = Math.floor(i), f = i - a; M.griglia((k, j) => { const p = V.mix(P(a, j), P(a + 1, j), f + (k - .5) * .07), o = [p[0], p[1] - .7, 0]; return V.add(p, V.n(o), .018); }, 1, 7); }
  for (const z of [-1.32, 1.36]) for (const s of [1, -1]) { nero(M, .034); cil(M, [s * .70, .29, z], [s, 0, 0], .31, .30, 0, .17, 8); vecchio(M); tondo(M, [s * .874, .29, z], [s, 0, 0], .17, 7); }
}
/** Tutto quello che f disegna perde colore (k da 0 a 1) e prende ruggine: quarant'anni di sole. Serve ai pezzi del magazzino, che hanno le vernici dei donatori ancora vive */
export function brucia(M, k, f, rug = .10) { const da = M.p.length / 3; f(); for (let i = da; i < M.p.length / 3; i++) { if (M.m[i * 4 + 3] !== TIPO.VERNICE) continue; const c = [M.c[i * 3], M.c[i * 3 + 1], M.c[i * 3 + 2]], g = c[0] * .32 + c[1] * .53 + c[2] * .15, o = V.mix(c, [g * 1.12 + .006, g * .92 + .004, g * .72 + .002], k); for (let q = 0; q < 3; q++) M.c[i * 3 + q] = o[q] * (1 - .42 * k); M.m[i * 4 + 2] += rug; } }
/** Lamiera a onde: P(t, k) dà i due capi [sotto, sopra] della piega alla frazione t, spinti in fuori di k (0 o 1). vere: onde larghe con il fianco inclinato, se no solo pieghe */
const onde = (M, P, n, fuori, vere) => { const O = vere ? [[0, 0], [.34, 0], [.50, 1], [.84, 1], [1, 0]] : [[0, 0], [.5, 1], [1, 0]]; for (let k = 0; k < n; k++) for (let i = 0; i + 1 < O.length; i++) { const a = P((k + O[i][0]) / n, O[i][1]), b = P((k + O[i + 1][0]) / n, O[i + 1][1]); faccia(M, [a[0], b[0], b[1], a[1]], fuori); } };
/** Container da venti piedi: x lungo, y dal suo pavimento, z largo; le porte stanno a +X. op: porte [apertura di quella a +z, di quella a -z] in radianti (null = portata via), numero, dietro: true se si vede bene anche il fianco a -z,
 *  finestra [x0, x1, y0, y1]: vano tagliato con la fiamma nel fianco a +z, con il pezzo di lamiera alzato che fa da tettoia (x in decimi della lunghezza) */
function container(M, col, op = {}) {
  const L = 3.03, H = 2.55, W = 1.22, ver = (k = 1, q = 0) => M.vernice(V.per(col, k), (op.rug ?? .40) + q, .6), F = op.finestra;
  ver(.80, .08); for (const x of [-L + .07, L - .07]) { for (const z of [-W + .07, W - .07]) trave(M, [[x, 0, z], [x, H, z]], [1, 0, 0], tavola(.07, .07), { aperto: true }); for (const y of [.07, H - .07]) trave(M, [[x, y, -W + .14], [x, y, W - .14]], Y_, tavola(.07, .06), { aperto: true }); }
  for (const z of [-W + .05, W - .05]) for (const y of [.07, H - .05]) trave(M, [[-L + .14, y, z], [L - .14, y, z]], Y_, tavola(.06, .05), { aperto: true });
  const X = t => mix(-L + .14, L - .14, t), lato = (s, t0, t1, y0, y1, n, vere) => onde(M, (t, k) => [y0, y1].map(y => [X(mix(t0, t1, t)), y, s * (W - .055 + .040 * k)]), n, [0, 0, s], vere); ver();
  if (F) { const [a, b, y0, y1] = F; lato(1, 0, a / 10, .13, H - .10, a, true); lato(1, a / 10, b / 10, .13, y0, b - a, true); lato(1, a / 10, b / 10, y1, H - .10, b - a, true); lato(1, b / 10, 1, .13, H - .10, 10 - b, true); const x0 = X(a / 10), x1 = X(b / 10), h = y1 - y0; M.con([0, y1, W], ruota(-1.12, 0, 0), 1, () => onde(M, (t, k) => [-h, 0].map(y => [mix(x0, x1, t), y, .040 * k]), b - a, [0, 0, 1], true)); vecchio(M); for (const x of [x0 + .06, x1 - .06]) M.tubo([[x, y0 + .02, W], [x, y1 - h * Math.cos(1.12) + .02, W + h * Math.sin(1.12) - .03]], .022, 3, { aperto: true }); assi(M, .8); fuso(M, [[y0 - .03, (x1 - x0) / 2 + .08, .16, (x0 + x1) / 2, W + .06], [y0 + .01, (x1 - x0) / 2 + .08, .16, (x0 + x1) / 2, W + .06]], 'ab'); } else lato(1, 0, 1, .13, H - .10, 10, true);
  lato(-1, 0, 1, .13, H - .10, op.dietro ? 10 : 6, op.dietro); onde(M, (t, k) => [.13, H - .12].map(y => [-L + .06 - .035 * k, y, mix(-W + .14, W - .14, t)]), 3, [-1, 0, 0]);
  ver(1.05, .10); onde(M, (t, k) => [-W + .08, W - .08].map(z => [mix(-L + .1, L - .1, t), H - .03 + .03 * k, z]), 5, Y_); assi(M, .55); M.poli([[-L, .15, -W], [L, .15, -W], [L, .15, W], [-L, .15, W]], Y_);
  for (const s of [1, -1]) { const g = (op.porte || [0, 0])[s > 0 ? 0 : 1]; if (g === null) { ver(.6, .3); for (const y of [.45, 1.3, 2.1]) fuso(M, [[y, .03, .05, L - .02, s * (W - .06)], [y + .14, .03, .05, L - .02, s * (W - .06)]]); continue; }
    M.con([L, .13, s * (W - .04)], ruota(0, s * g, 0), 1, () => { ver(.92, .04); fuso(M, [[0, .028, .56, .03, -s * .58], [H - .24, .028, .56, .03, -s * .58]]); ver(.70, .1); for (const y of [.55, 1.55]) M.poli([[.062, y, -s * .06], [.062, y, -s * 1.10], [.062, y + .11, -s * 1.10], [.062, y + .11, -s * .06]], [1, 0, 0]); M.ferro(.45, [.30, .29, .27]); for (const z of [.36, .84]) M.tubo([[.085, .02, -s * z], [.085, H - .26, -s * z]], .022, 3, { aperto: true }); }); }
  if (op.numero) { M.vernice([.40, .37, .30], .42); cifre(M, op.numero, [op.dove ?? 1.35, 1.72, W + .004], [1, 0, 0], Y_, .46, [0, 0, 1]); }
}
/** Tubo della stufa che esce da un tetto: p base, h alto, con il gomito e il cappello di latta */
function stufa(M, p, h, g = 0) { M.con(p, ruota(0, g, .04), 1, () => { M.ferro(.7, [.07, .06, .055], .8); M.tubo([[0, -.05, 0], [0, h * .55, 0], [.10, h * .66, 0], [.10, h, 0]], .085, 6, { aperto: true }); M.ferro(.85, [.13, .10, .08], .8); cil(M, [.10, h + .06, 0], Y_, .19, .02, 0, .12, 7, 'a'); }); }
/** Cifre dipinte con la mascherina, a segmenti (due triangoli l'uno): alte h, centrate in o, scritte lungo U con il basso verso -W */
const SETTE = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
export function cifre(M, testo, o, U, W, h, n) { const t = h * .085, w = h * .26, S = { a: [0, h - t, w, t], g: [0, h / 2, w, t], d: [0, t, w, t], b: [w, h * .75, t, h * .25], c: [w, h * .25, t, h * .25], f: [-w, h * .75, t, h * .25], e: [-w, h * .25, t, h * .25] }, L = [...testo]; L.forEach((c, k) => { for (const s of SETTE[c] || '') { const [x, y, a, b] = S[s], u = x + (k - (L.length - 1) / 2) * h * .82; targa(M, V.add(V.add(o, U, u), W, y), V.per(U, a), V.per(W, b), n); } }); }

/** Cassa di assi chiusa: fondo scuro, doghe una per una, telaio inchiodato. c centro, m mezze misure */
export function cassa(M, c, m, rot, r) {
  M.con(c, rot, 1, () => { const L = k => M.mat([.215 * k, .140 * k, .085 * k], .9, 0, 0, TIPO.GOMMA), [a, b, d] = m; M.mat([.02, .014, .010], .95, 0, 0, TIPO.GOMMA); trave(M, [[0, -b * .97, 0], [0, b * .96, 0]], [1, 0, 0], tavola(a * .96, d * .96));
    for (const [n, u, lu, w, lw, ln] of [[[0, 0, 1], [1, 0, 0], a, [0, 1, 0], b, d], [[0, 0, -1], [1, 0, 0], a, [0, 1, 0], b, d], [[1, 0, 0], [0, 0, 1], d, [0, 1, 0], b, a], [[-1, 0, 0], [0, 0, 1], d, [0, 1, 0], b, a], [[0, 1, 0], [1, 0, 0], a, [0, 0, 1], d, b]]) {
      const k = Math.max(3, Math.round(lw / .16)), P = (x, y, z) => V.add(V.add(V.per(n, ln + z), u, x * lu), w, y * lw); for (let i = 0; i < k; i++) { if (r() < .06) continue; L(.65 + r() * .75); const y0 = -1 + 2 * i / k + .02, y1 = -1 + 2 * (i + 1) / k - .02, z = r() * .012; M.poli([P(-1, y0, z), P(1, y0, z), P(1, y1, z), P(-1, y1, z)], n); }
      if (n[1] === 0) for (const x of [-.86, .86]) { L(.8 + r() * .4); trave(M, [P(x, -1, .03), P(x, 1, .03)], n, tavola(.022, .055), { aperto: true, salta: 3 }); } } });
}

// ------------------------------------------------------------------ la stiva: a sinistra le auto mai consegnate, in fondo le portiere e il fuoco, a destra il banco, il paranco e il soppalco dove si dorme
const FUOCO = [4.0, 0, -5.1], BANCO = [6.95, 0, -5.42], PARANCO = [6.25, 0, -3.40], LAMPADE = [[7.35, 1.92, -5.16], [-5.72, 2.02, 3.92]], TAXI = [-8.20, .20, -2.45, .10], SOPPALCO = [8.95, 12.35, -2.4, 2.6, 2.82]; // soppalco: x0, x1, z0, z1, quota
function stiva(M, r) {
  autoDaConsegnare(M, r); portiere(M); gomme(M); accanto(M, r); banco(M, r); paranco(M); saldatrice(M); soppalco(M, r); for (const p of LAMPADE) lampada(M, p);
  // la lampada dell'ingresso pende da un ferro legato all'ultima costola buona
  vecchio(M, .8); const l = LAMPADE[1]; M.tubo([[l[0] - .62, l[1] + .50, l[2] + .22], [l[0], l[1] + .58, l[2]], [l[0], l[1] + .45, l[2]]], .022, 4, { aperto: true });
  // due catene lasciate giù dal boccaporto, tenute alte per non prenderle in testa
  for (const [u, w, y] of [[-2.35, -2.9, 5.7], [1.35, -2.7, 5.3]]) { const p = mondo([u, HP + .1, w]); fune(M, p, [p[0], y, p[2]], 0, .035); nudo(M); M.tubo([[0, 0, 0], [0, -.14, 0], [.10, -.24, 0], [.03, -.34, 0], [-.08, -.27, 0]].map(q => V.add([p[0], y, p[2]], q)), .03, 4); }
}
/** Le auto del carico: due ancora sotto il telo, una sopra l'altra sul ponte mobile di bordo; il taxi è quello che stanno smontando adesso */
function autoDaConsegnare(M, r) {
  const x0 = -12.35, x1 = -9.80, z0 = -5.45, z1 = -.45, y = 1.80; vecchio(M, 1.1); for (const z of [z0 + .1, z1 - .1]) { trave(M, [[x1, -.3, z], [x1, y, z]], [1, 0, 0], tavola(.07, .07), { aperto: true }); trave(M, [[x0 - .1, y + .02, z], [x1 + .07, y + .02, z]], Y_, tavola(.08, .05), { aperto: true }); } for (const x of [x0 + .1, x1]) trave(M, [[x, y + .04, z0], [x, y + .04, z1]], Y_, tavola(.09, .05)); trave(M, [[x1, .25, z0 + .12], [x1, y - .1, z0 + 1.7]], [1, 0, 0], tavola(.03, .05), { aperto: true });
  M.ferro(.85, [.13, .085, .055], .8); M.poli([[x0, y + .10, z0], [x1, y + .10, z0], [x1, y + .10, z1], [x0, y + .10, z1]], Y_); M.poli([[x0, y + .05, z0], [x1, y + .05, z0], [x1, y + .05, z1], [x0, y + .05, z1]], [0, -1, 0]);
  M.con([-11.12, 0, -2.85], ruota(0, .03, 0), 1, () => autoCoperta(M, 3, [.17, .135, .085])); M.con([-11.05, y + .10, -2.95], ruota(0, -.02, 0), 1, () => autoCoperta(M, 8, [.135, .125, .10])); M.ferro(.6, [.12, .10, .085]); for (const z of [-1.0, -4.6]) fune(M, [-10.25, y + .55, z], [x1, y + .1, z - .35], .02, .022);
  M.con([TAXI[0], TAXI[1], TAXI[2]], ruota(0, TAXI[3], .015), 1, () => brucia(M, .80, () => relitto(M, 'taxi', { det: .5, seme: 5, dritta: true, senza: ['ruote', 'portieraSx', 'portieraDx', 'cofano'] }), .06)); for (const [x, z] of [[-.62, 1.35], [.62, 1.30], [-.60, -1.35], [.63, -1.32]]) { assi(M, .7 + r() * .4); const [c, s] = [Math.cos(TAXI[3]), Math.sin(TAXI[3])]; M.con([TAXI[0] + x * c + z * s, 0, TAXI[2] + z * c - x * s], ruota(0, r(), 0), 1, () => fuso(M, [[-.02, .20, .13], [.24, .20, .13]])); }
}
/** Portiere dei donatori appese in fila a un tubo, con le cinture di sicurezza al posto dei ganci. Aspettano un'auto a cui servano */
function portiere(M) {
  const A = [-6.60, 2.70, -5.86], B = [-.62, 2.68, -5.72], T = x => V.mix(A, B, (x - A[0]) / (B[0] - A[0])); vecchio(M, 1.2); M.tubo([A, V.add(T(-3), [0, -.05, 0]), B], .040, 6); for (const x of [-6.23, -3.73, -.72]) trave(M, [V.add(T(x), [0, 0, .04]), V.add(T(x), [0, .02, -.50])], Y_, tavola(.03, .035), { aperto: true });
  for (const [d, x, y, l, s, g] of [['autocarro', -5.86, 1.02, .62, 2, .05], ['taxi', -4.68, 1.38, .60, 3, -.04], ['furgone', -3.50, 1.08, .60, 4, .03], ['coupe', -2.42, 1.50, .60, 5, .04], ['utilitaria', -1.36, 1.42, .50, 6, -.06]]) {
    const p = T(x), alta = { autocarro: 1.42, taxi: 1.04, furgone: 1.34, utilitaria: .98, coupe: .87 }[d]; M.con([x, y, p[2] - .02], ruota(0, -1.5708 + g, 0), 1, () => brucia(M, .82, () => portiera(M, d, { det: .5, nudo: true, seme: s, ammacca: .5 }), .07));
    M.stoffa([.10, .055, .035]); for (const q of [-1, 1]) { const a = x + q * l * .42, giu = y + alta - .03; M.poli([[a - .024, giu, p[2] + .06], [a + .024, giu, p[2] + .06], [a + .024, p[1] + .045, p[2] + .045], [a - .024, p[1] + .045, p[2] + .045]], [0, 0, 1]); }
  }
}
/** Le gomme buone: impilate e legate con la catena, il lucchetto davanti */
function gomme(M) {
  const [x, z] = [1.95, -6.12]; for (let k = 0; k < 4; k++) pneumatico(M, [x + .02 * Math.sin(k * 3), .135 + k * .262, z + .02 * Math.cos(k * 5)], [.02 * Math.sin(k * 4), 1, 0], .42 - .012 * (k % 2), .135, { seg: 8, coperto: k < 3 }); nudo(M, .9); const h = 1.12; M.tubo([[x, .55, z + .05], [x + .02, h + .03, z + .12], [x + .02, h, z + .36], [x, .80, z + .46], [x, .40, z + .45], [x, .10, z + .47]], .026, 4, { aperto: true }); ottone(M); fuso(M, [[.62, .06, .03, x, z + .50], [.74, .06, .03, x, z + .50]], 'ab');
  pneumatico(M, [2.80, .40, -6.16], [.10, .25, 1], .41, .12, { seg: 8 });
}
/** Accanto alle portiere una cassa sfondata, con dentro un motore mai montato; dietro al fuoco un telo che ferma la sabbia e il freddo */
function accanto(M, r) {
  M.con([-6.55, 0, -4.35], ruota(0, .14, 0), 1, () => { gabbia(M, [.60, .92, .48], ['-z', '-x', '+x'], r); M.con([.02, .42, -.02], ruota(.05, 1.5, .06), .92, () => motore(M, { col: [.05, .075, .085] })); tela(M, .8); M.griglia((i, j) => [mix(-.56, .15, i / 3), [.98, .97, .55][j] + .03 * Math.sin(i * 3 + j), [.02, .47, .53][j] + .02 * Math.sin(i * 2.4)], 3, 2, { gira: true }); }); assi(M, 1.1); for (const [x, z, g] of [[-6.0, -3.45, .5], [-5.75, -3.62, .15]]) M.con([x, .03, z], ruota(0, g, .02), 1, () => fuso(M, [[-.012, .58, .08], [.014, .58, .08]]));
  const T = (i, j) => { const u = i / 9, v = j / 4, p = Math.sin(i * 1.9) + .6 * Math.sin(i * .8 + 1); return [mix(2.35, 5.35, u) + .03 * Math.sin(j * 1.7 + i), mix(2.52 - .14 * Math.sin(u * Math.PI) - .10 * (i % 3 === 1), .04 + .16 * Math.max(0, rum(i * .6, 3)), v), mix(-5.74, -5.93, v) + .09 * p * (.3 + .7 * v)]; };
  riverbero(M, [FUOCO[0], 1.30, FUOCO[2]], .62, 1.0, () => { tela(M, 1.1); M.griglia(T, 9, 4, { gira: true, colore: (i, j) => V.per(i > 5 && j < 3 ? [.27, .13, .075] : [.25, .19, .12], .85 + .08 * ((i * 5 + j * 3) % 4)) }); }); vecchio(M); fune(M, [2.2, 2.62, -5.78], [5.5, 2.62, -5.64], .08, .024);
}
/** Il banco: due tavoloni su gambe di ferro, la morsa, una testata smontata, i barattoli; dietro gli attrezzi, ognuno al suo posto */
function banco(M, r) {
  M.con(BANCO, ruota(0, .02, 0), 1, () => {
    for (const z of [-.19, .19]) { assi(M, .75 + r() * .3); fuso(M, [[.86, 1.45, .182, 0, z], [.93, 1.45, .182, 0, z]], 'ab'); } assi(M, .55); fuso(M, [[.24, 1.35, .30], [.27, 1.35, .30]]); vecchio(M); for (const x of [-1.32, 1.32]) for (const z of [-.30, .30]) trave(M, [[x, -.1, z], [x, .86, z]], [1, 0, 0], tavola(.035, .035), { aperto: true });
    grafite(M, 1.3); fuso(M, [[.93, .10, .12, -1.12, .12], [1.04, .05, .10, -1.12, .10]]); fuso(M, [[1.04, .07, .05, -1.12, .02], [1.17, .07, .05, -1.12, .02]]); fuso(M, [[1.04, .07, .05, -1.12, .20], [1.17, .07, .05, -1.12, .20]]); nudo(M, 1.3); M.tubo([[-1.12, 1.09, .25], [-1.12, 1.09, .40]], .02, 5); M.tubo([[-1.25, 1.09, .38], [-.99, 1.09, .38]], .012, 4);
    M.con([-.28, .93, .02], ruota(0, .22, 0), 1, () => { nudo(M, .9); fuso(M, [[0, .27, .10], [.13, .27, .085]]); nero(M, .012); for (let k = 0; k < 4; k++) tondo(M, [-.195 + k * .13, .133, 0], Y_, .045, 6); }); for (const [x, z, a, h, c] of [[.42, -.20, .055, .13, [.20, .06, .035]], [.56, -.24, .045, .10, [.23, .20, .13]], [.80, .16, .075, .17, [.10, .10, .085]]]) { M.vernice(c, .5); cil(M, [x, .93, z], Y_, a, a, 0, h, 7); }
    M.con([1.10, .93, .10], ruota(0, -.5, 0), 1, () => { ottone(M); cil(M, [0, .09, 0], [0, .25, 1], .085, .085, -.03, .02, 8, ''); M.mat([.46, .43, .35], .6, 0, 0, TIPO.GOMMA); tondo(M, [0, .095, .02], [0, .25, 1], .078, 8); }); M.con([.30, .945, .22], ruota(0, .5, 0), 1, () => { assi(M, 1.2); fuso(M, [[-.012, .20, .016], [.016, .20, .016]]); nudo(M); fuso(M, [[-.02, .035, .085, .20], [.045, .035, .085, .20]]); });
    // sotto: una batteria morta, una tanica, una bobina di fil di ferro
    grafite(M); fuso(M, [[.27, .17, .11, -.75, .05], [.47, .17, .11, -.75, .05]]); M.vernice([.17, .045, .03], .5); fuso(M, [[.27, .10, .18, .55, 0], [.66, .10, .18, .55, 0], [.72, .06, .12, .55, 0]]); vecchio(M, 1.2); cil(M, [1.0, .27, 0], Y_, .16, .16, 0, .10, 8);
  });
  const P = (x, y, h = 0) => [BANCO[0] + x, y, -6.02 + .21 * (y - 1) + h], q = (h, ...p) => faccia(M, p.map(([x, y]) => P(x, y, h)), [0, 0, 1]), stecca = (x, y, g, l, w) => { const c = Math.cos(g), s = Math.sin(g), k = (a, b) => [x + a * c - b * s, y + a * s + b * c]; q(.035, k(-l, -w), k(l, -w), k(l, w), k(-l, w)); }; assi(M, .62); q(0, [-1.35, 1.22], [1.30, 1.25], [1.32, 2.22], [-1.32, 2.18]); assi(M, .5); trave(M, [P(-1.35, 1.24, .02), P(1.3, 1.27, .02)], Y_, tavola(.03, .03), { aperto: true });
  for (const [x, l] of [[-1.12, .30], [-1.0, .25], [-.89, .21], [-.80, .17]]) { nudo(M, 1.15); stecca(x, 1.92 - l * .8, 1.571, l * .8, .016); stecca(x, 1.92, 1.571, .035, .034); stecca(x, 1.92 - l * 1.6, 1.571, .030, .030); } for (const [x, g] of [[-.50, 1.50], [-.25, 1.66]]) { assi(M, 1.2); stecca(x, 1.74, g, .20, .016); nudo(M); stecca(x + .2 * Math.cos(g), 1.74 + .2 * Math.sin(g), g + 1.571, .085, .032); } nudo(M, 1.1); q(.03, [.02, 1.98], [.56, 1.86], [.56, 1.96], [.10, 2.08]); assi(M, 1.3); q(.032, [-.06, 1.96], [.06, 1.94], [.10, 2.10], [-.04, 2.10]);
  nero(M, .035); for (const [x, y, l] of [[.78, 1.98, .24], [.95, 1.95, .17], [1.10, 1.98, .28]]) M.tubo([P(x - .05, y - l, .04), P(x - .05, y, .05), P(x + .05, y, .05), P(x + .05, y - l, .04), P(x - .05, y - l, .04)], .016, 3, { aperto: true }); vecchio(M); stecca(.32, 1.55, .3, .28, .022); stecca(-.62, 1.40, .05, .34, .020); M.tubo([P(.40, 2.20, .02), [LAMPADE[0][0], LAMPADE[0][1] + .56, LAMPADE[0][2] - .02], [LAMPADE[0][0], LAMPADE[0][1] + .45, LAMPADE[0][2]]], .016, 4, { aperto: true });
}
/** Il motore del taxi appeso al paranco a catena, che pende da un baglio del ponte */
function paranco(M) {
  const [x, , z] = PARANCO; fune(M, [x, 9.0, z], [x, 3.42, z], 0, .032); M.vernice([.24, .15, .045], .6); cil(M, [x - .09, 3.26, z], [1, 0, 0], .15, .15, 0, .18, 8, 'ab'); fuso(M, [[3.12, .07, .12, x, z], [3.42, .05, .08, x, z]], 'ab'); nudo(M, .9); M.tubo([[x, 3.14, z], [x, 2.42, z]], .024, 4, { aperto: true }); M.tubo([[0, 0, 0], [0, -.10, 0], [.09, -.18, 0], [.02, -.27, 0], [-.08, -.20, 0]].map(q => V.add([x, 2.42, z], q)), .026, 4);
  M.tubo([[x + .11, 3.24, z + .06], [x + .13, 2.2, z + .10], [x + .10, 1.45, z + .16], [x + .02, 1.38, z + .20], [x - .06, 1.45, z + .16], [x - .10, 2.2, z + .12], [x - .10, 3.24, z + .06]], .016, 3, { aperto: true });
  M.con([x, 1.36, z], ruota(.10, .62, -.07), 1, () => { motore(M, { spoglio: true }); nudo(M, .8); for (const [a, b] of [[-.24, .26], [.24, -.26]]) M.tubo([[a, .40, b], [0, .82, 0]], .018, 3, { aperto: true }); });
}
/** Per tagliare e saldare: le bombole sul carrello e la saldatrice con il suo motorino a scoppio */
function saldatrice(M) {
  M.con([9.55, 0, -4.95], ruota(0, -.35, 0), 1, () => { vecchio(M, 1.1); fuso(M, [[.14, .30, .20], [.17, .30, .20]], 'ab'); for (const x of [-.26, .26]) M.tubo([[x, .16, -.18], [x, 1.25, -.24], [x * .8, 1.42, -.42]], .020, 4, { aperto: true }); M.tubo([[-.21, 1.42, -.42], [.21, 1.42, -.42]], .020, 4, { aperto: true }); for (const s of [1, -1]) { nero(M, .035); cil(M, [s * .30, .15, -.14], [s, 0, 0], .15, .15, 0, .06, 8); }
    for (const [x, c, h] of [[-.14, [.18, .175, .16], 1.18], [.14, [.17, .05, .032], .98]]) { M.vernice(c, .46); cil(M, [x, .17, 0], Y_, .118, .118, 0, h, 8, ''); cil(M, [x, .17, 0], Y_, .118, .040, h, h + .10, 8); ottone(M); fuso(M, [[h + .26, .030, .030, x], [h + .36, .022, .030, x]]); } grafite(M); M.tubo([[-.27, 1.0, .02], [-.14, .98, .135], [.14, .98, .135], [.27, 1.0, .02]], .014, 3, { aperto: true });
    nero(M, .035); M.tubo(morbida([[-.14, 1.46, .03], [-.05, 1.15, .22], [.10, .55, .26], [.34, .06, .34], [.10, .03, .70], [-.55, .03, .80], [-.95, .04, .55]], 2), .020, 3, { aperto: true }); ottone(M); M.tubo([[-.95, .04, .55], [-1.17, .05, .48], [-1.24, .10, .47]], .016, 4); });
  M.con([10.95, 0, -4.35], ruota(0, -.9, 0), 1, () => { vecchio(M); for (const z of [-.24, .24]) trave(M, [[-.62, .16, z], [.62, .16, z]], Y_, tavola(.04, .03)); for (const x of [-.40, .40]) for (const s of [1, -1]) { nero(M, .035); cil(M, [x, .14, s * .27], [0, 0, s], .14, .14, 0, .07, 7); } M.vernice([.075, .095, .085], .5); cil(M, [.05, .48, 0], [1, 0, 0], .25, .25, 0, .52, 9, 'ab'); grafite(M, 1.2); fuso(M, [[.20, .22, .20, -.28], [.52, .20, .18, -.28]]); fuso(M, [[.52, .12, .13, -.28], [.80, .10, .11, -.28]]); M.vernice([.17, .045, .03], .5); M.tubo([[-.52, .86, 0], [-.10, .86, 0]], .10, 6); M.ferro(.8, [.10, .07, .05]); M.tubo([[-.28, .66, .13], [-.28, .72, .30], [-.42, 1.02, .30]], .030, 5, { aperto: true }); nero(M, .03); for (const s of [-.1, .12]) M.tubo(morbida([[.57, .48, s], [.80, .25, s * 2], [1.0, .03, s * 4 + .2], [1.5, .03, .5 + s * 3], [1.35, .04, 1.1 + s]], 2), .022, 3, { aperto: true }); });
}
/** Il soppalco: tubi e tavole legati alla paratia; sopra la tenda dove si dorme, sotto il magazzino e un'amaca */
function soppalco(M, r) {
  const [x0, x1, z0, z1, y] = SOPPALCO, zm = (z0 + z1) / 2; vecchio(M, 1.2); for (const z of [z0 + .08, z1 - .08]) M.tubo([[x0 + .06, -.4, z], [x0 + .06, y + (z > 0 ? .10 : 1.0), z]], .055, 6, { aperto: true }); for (const x of [x0 + .06, x1 - .1]) trave(M, [[x, y - .06, z0], [x, y - .06, z1]], Y_, tavola(.06, .05)); for (const z of [z0 + .1, zm, z1 - .1]) trave(M, [[x0, y - .15, z], [x1 + .2, y - .15, z]], Y_, tavola(.05, .04));
  for (let k = 0; k < 7; k++) { if (k === 4) continue; assi(M, .6 + r() * .5); const w = (x1 - x0) / 7, l = r() * .35; fuso(M, [[y, w * .46, (z1 - z0) / 2 + .10 + l / 2, x0 + (k + .5) * w, zm - l / 2], [y + .045, w * .46, (z1 - z0) / 2 + .10 + l / 2, x0 + (k + .5) * w, zm - l / 2]], 'ab'); }
  M.tubo([[x0 + .06, y + 1.0, z0 + .08], [x0 + .06, y + .93, zm], [x0 + .06, y + 1.02, z1 - .1]], .020, 3, { aperto: true }); M.tubo([[x0 + .06, y, z1 - .08], [x0 + .06, y + 1.04, z1 - .08]], .035, 4, { aperto: true });
  // la scala a pioli
  assi(M, 1.0); for (const s of [0, .42]) trave(M, [[10.1 + s, -.1, z0 - .85], [10.1 + s, y + .75, z0 - .06]], [1, 0, 0], tavola(.022, .04), { aperto: true }); for (let k = 0; k < 8; k++) { const t = .11 + k * .108; assi(M, .8 + r() * .4); M.tubo([[10.1, -.1 + t * (y + .85), z0 - .85 + t * .79], [10.52, -.1 + t * (y + .85), z0 - .85 + t * .79]], .022, 4, { aperto: true }); }
  // la tenda: un telo buttato su una fune, tirato ai lati; dentro il pagliericcio
  const A = [x0 + .45, y + 1.62, zm + .2], B = [x1 + .1, y + 1.70, zm - .1]; vecchio(M); fune(M, V.add(A, [-.4, .75, .1]), B, .04, .022); for (const s of [1, -1]) { M.griglia((i, j) => { const t = i / 4, v = j / 3, p = V.mix(A, B, t); return [p[0] + .05 * Math.sin(j * 2 + i), mix(p[1] - .06 * Math.sin(t * 3.1), y + .10, v) - .13 * Math.sin(v * Math.PI), p[2] + s * (1.45 * v + .10 * Math.sin(i * 2.1 + s) * v)]; }, 4, 3, { gira: s < 0, colore: (i, j) => { M.mm = [.9, 0, .1, TIPO.GOMMA]; return V.per((i + j) % 4 === 1 ? [.16, .075, .045] : s > 0 ? [.25, .20, .13] : [.20, .165, .11], .9 + .06 * ((i * 3 + j) % 3)); } }); } M.stoffa([.13, .09, .055]); fuso(M, [[y + .05, .95, .42, (x0 + x1) / 2 + .3, zm], [y + .20, .92, .38, (x0 + x1) / 2 + .3, zm]]); M.stoffa([.17, .055, .035]); fuso(M, [[y + .19, .50, .44, (x0 + x1) / 2 + .7, zm], [y + .25, .48, .42, (x0 + x1) / 2 + .7, zm]]);
  // l'amaca fra i due pali davanti, con la coperta
  const a = [x0 + .02, 2.12, z0 + .10], b = [x0 + .02, 2.02, z1 - .10], P = (i, j) => { const t = i / 7, k = j / 3, p = V.mix(V.mix(a, b, .15), V.mix(a, b, .85), t), g = Math.sin(t * Math.PI); return [p[0] + (k - .5) * (.25 + .80 * g), p[1] - .35 - .50 * g + .28 * (2 * k - 1) ** 2 * g, p[2]]; }; M.stoffa([.20, .16, .10]); M.griglia(P, 7, 3, { colore: (i, j) => i > 3 && i < 7 ? [.19, .065, .04] : V.per([.22, .175, .11], .9 + .1 * (i % 2)) }); M.stoffa([.20, .16, .10]); for (const [o, i] of [[a, 0], [b, 7]]) for (const j of [0, 3]) M.tubo([o, P(i, j)], .018, 3, { aperto: true });
  // sotto: due casse, i fusti dell'olio, un assale sui cavalletti
  cassa(M, [11.45, .62, -1.55], [.70, .62, .60], ruota(0, .08, 0), r); cassa(M, [11.55, 1.56, -1.50], [.46, .32, .44], ruota(0, -.3, 0), r); fusto(M, [11.70, .44, -.20], [0, 1, .02], [.06, .085, .09]); fusto(M, [11.55, .44, .50], [.03, 1, 0], [.19, .06, .035]);
  M.con([10.55, .70, 1.30], ruota(0, 1.45, 0), 1, () => { assale(M); for (const s of [1, -1]) { assi(M, .7 + r() * .3); trave(M, [[s * .34, -.10, -.34], [s * .34, -.10, .34]], Y_, tavola(.045, .05)); for (const z of [-.27, .27]) trave(M, [[s * .34, -.12, z], [s * .34, -.70, z * 1.5]], [1, 0, 0], tavola(.03, .04), { aperto: true }); } });
}
/** Fusto dell'olio visto da qualche metro */
const fusto = (M, c, asse, col, r = .30, l = .88) => { asse = V.n(asse); M.vernice(col, .62, .6); M.tornio([[r, -l / 2], [r, -l * .16], [r * 1.05, -l * .13], [r, l * .13], [r * 1.05, l * .16], [r, l / 2]], 8, c, asse); for (const s of [1, -1]) tondo(M, V.add(c, asse, s * (l / 2 - .02)), V.per(asse, s), r * .98, 8); };

// ------------------------------------------------------------------ il ponte: le due gru idrauliche, i container diventati baracche, la vela per l'ombra, l'acqua
const GRU = [-1.1, -4.35], MOZZA = [9.75, 4.15], GIU = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => -R(e)[1]); // GIU: il filo a piombo visto dalla nave, che è coricata
const BRUNO = [.185, .108, .040];
/** Gru idraulica da carico, imbullonata al ponte: colonna, ralla, torretta, braccio in due pezzi con i martinetti. o = piede, giro attorno alla colonna. Con mozza resta il moncone del braccio, tagliato con la fiamma */
function gruBordo(M, acciaio, o, giro, mozza) {
  const Y = [0, 1, 0], X = [1, 0, 0], v = (k = 1) => M.vernice(V.per(BRUNO, k), .60, .6), inclina = ruota(0, giro, 0), gi = ruota(0, -giro, 0)(GIU); let punta;
  M.con(o, inclina, 1, () => {
    acciaio(1.4); cil(M, [0, 0, 0], Y, .78, .78, 0, .09, 10); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28318; borchia(M, [Math.cos(a) * .68, .09, Math.sin(a) * .68], Y, .05, 4); }
    v(.9); cil(M, [0, 0, 0], Y, .52, .44, .09, 1.55, 10, ''); acciaio(1.2); cil(M, [0, 0, 0], Y, .62, .62, 1.55, 1.75, 12, 'ab'); v(); fuso(M, [[1.75, .46, .52, 0, -.06], [2.5, .40, .42, 0, -.04], [3.35, .30, .26]]);
    grafite(M, 1.3); fuso(M, [[1.80, .30, .22, 0, -.76], [2.55, .30, .20, 0, -.74]]); nudo(M); M.tubo([[-.40, 3.1, 0], [.40, 3.1, 0]], .10, 7);
    const A = [0, 3.1, 0], B = [0, 6.9, 1.7], C = [0, 7.35, 5.9], q = [[-.19, -.21], [.19, -.21], [.19, .21], [-.19, .21]];
    if (mozza) {
      const d = V.n([0, .80, .60]), n = [0, d[2], -d[1]], P = (l, [x, y], k = 1) => V.add(V.add(V.add(A, d, l), X, x * k), n, -y * k), L = [1.42, 1.60, 1.98, 1.80], F = q.map((c, i) => P(L[i], c)); v();
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = V.mix(q[i], q[j], .5), G = [P(.12, q[i]), P(.12, q[j]), F[j], F[i]]; faccia(M, G, V.add(V.per(X, m[0]), n, -m[1])); }
      M.mat([.012, .010, .009], .95, 0, 0, TIPO.GOMMA); faccia(M, q.map((c, i) => P(L[i] - .10, c, .97)), d); M.ferro(.15, [.30, .27, .23], .42); M.tubo([...F, F[0]].flatMap((p, i, a) => i ? [V.mix(a[i - 1], p, .5).map((x, k) => x + .035 * d[k] * (i % 2 ? 1 : -1)), p] : [p]), .032, 4, { aperto: true });
      // il martinetto sganciato, con lo stelo lucido, e i tubi che pendono a piombo
      const m0 = [.0, 2.05, .56], md = V.n(V.add(gi, [0, 0, .42])), m1 = V.add(m0, md, 1.15); acciaio(1.7); cil(M, m0, md, .12, .12, -.05, 1.15, 8, 'ab'); M.cromo(.25); M.tubo([m1, V.add(m1, md, .50)], .055, 6); acciaio(1.5); cil(M, V.add(V.add(m1, md, .56), X, -.10), X, .11, .11, 0, .20, 7, 'ab');
      [[-.23, 1.25, 2.5, .10], [-.10, 1.52, 1.7, .30], [.10, 1.62, 2.9, -.05], [.24, 1.35, 2.1, .22]].forEach(([x, l, giu, f], k) => { const a = V.add(P(l - .7, [x, .24]), [0, 0, 0]), b = P(l + .22, [x, .30]), e = V.add(V.add(b, gi, giu), [x * 1.5, 0, f]); nero(M, .030); M.tubo(morbida([a, b, V.add(V.add(b, gi, .45), [x * .3, 0, .20]), V.mix(V.add(b, gi, .5), e, .6), e], 2), .040, 4, { aperto: true }); ottone(M); M.tubo([e, V.add(e, gi, .14)], .05, 5); });
    } else {
      const boma = (a, b, k) => { v(); trave(M, [a, V.mix(a, b, .5), b], X, tavola(.19 * k, .22 * k).map(([x, y]) => [x, y]), { scala: t => 1 - .22 * t }); }, mart = (a, b, r, f) => { const m = V.mix(a, b, f); acciaio(1.6); M.tubo([a, m], r, 7); M.cromo(.28); M.tubo([m, b], r * .5, 5, { aperto: true }); }; boma(A, B, 1); boma(V.add(B, [0, .1, -.55]), C, .80);
      acciaio(1.4); M.tubo([[-.30, B[1], B[2]], [.30, B[1], B[2]]], .16, 7); mart([0, 2.15, .50], V.add(V.mix(A, B, .52), [0, -.05, .22]), .13, .55); mart(V.add(V.mix(A, B, .45), [0, .12, -.22]), V.add(B, [0, .18, -.62]), .11, .6); nero(M, .03); for (const x of [-.15, .15]) M.tubo(morbida([[x, 2.6, -.40], V.add(V.mix(A, B, .4), [x, .1, -.42]), V.add(B, [x, .55, -.45]), V.add(V.mix(B, C, .35), [x, .32, 0])], 3), .032, 3, { aperto: true });
      // il rottame di portiera inchiodato alla torretta fa da riparo a chi muove le leve
      M.con([.62, 1.55, .15], ruota(0, 1.5708, 0), 1, () => { M.vernice([.045, .055, .06], .55); fuso(M, [[0, .50, .02], [.95, .50, .02], [1.55, .36, .02]]); }); nudo(M); for (const z of [-.05, .10, .25]) M.tubo([[.46, 2.0, z], [.60, 2.35, z + .05]], .018, 3); cil(M, C, X, .16, .16, -.09, .09, 8, 'ab'); punta = M.qui([0, C[1] - .12, C[2] + .12]);
    } });
  return punta;
}
function ponteCarico(M, r, acciaio) {
  const Y = [0, 1, 0], su = quota(4.9, 0) + 1.24, alto = su + 2.6;
  // la baracca rossa sta sui portelli del boccaporto: finestra tagliata verso la strada, la stufa, una porta sola
  M.con([4.75, su, -1.45], null, 1, () => { container(M, [.155, .045, .030], { porte: [2.5, null], numero: '3107', dove: -1.9, finestra: [5, 8, .95, 1.85], rug: .50 }); stufa(M, [-2.1, 2.52, -.4], 1.7, .6); tela(M, .9); M.griglia((i, j) => [mix(.10, 1.05, i / 4), mix(1.80, 1.02 + .06 * (i % 2), j / 2), 1.10 + .05 * Math.sin(i * 2.4)], 4, 2, { gira: true });
    // sul tetto: la legna, un copertone, un rotolo di telo
    for (const [x, z, g, k] of [[.4, -.25, .05, .8], [.45, .05, -.06, 1.1], [.35, .32, .10, .7], [.42, .02, .02, .9]]) { assi(M, k); M.con([x, 2.60 + (k === .9 ? .16 : 0), z], ruota(0, g, 0), 1, () => fuso(M, [[0, 1.15, .10], [.13, 1.12, .09]])); } pneumatico(M, [2.25, 2.70, .2], [0, 1, .04], .48, .15, { seg: 9 }); });
  // quella verde è scivolata di traverso: ha sfondato l'impavesata e si affaccia sulla strada con le porte aperte; il telo ferma il sole, dentro si vede il pagliericcio
  M.con([-9.75, quota(-9.75, 0) + .06, 3.45], ruota(0, -1.5708 - .13, 0), 1, () => { container(M, [.050, .090, .078], { porte: [1.9, 2.5], numero: '3109', dove: -1.9, finestra: [5, 7, 1.05, 1.80], rug: .52, dietro: true }); stufa(M, [-1.7, 2.52, .3], 1.4, 2);
    tela(M, 1, [.20, .15, .095]); M.griglia((i, j) => [2.98 + .06 * Math.sin(i * 2.2 + j), mix(2.36, 1.25 - .5 * (i / 5) ** 2, j / 3), mix(-1.05, 1.05, i / 5)], 5, 3, { gira: true, colore: (i, j) => V.per((i + j) % 4 === 2 ? [.15, .07, .045] : [.20, .15, .095], .9 + .1 * ((i * 3 + j) % 2)) }); tela(M, .8); fuso(M, [[.16, .95, .42, 1.6, -.5], [.34, .92, .38, 1.6, -.5]]); assi(M); fuso(M, [[.16, .35, .32, 2.2, .75], [.66, .35, .32, 2.2, .75]]); });
  acciaio(1.4); for (const [u, k] of [[-11.25, -.5], [-8.35, .45]]) trave(M, [[u, HP + cav(u), 5.45], [u + k * .2, HP + .55, 5.62], [u + k, HP + .72, 6.15]], [1, 0, 0], tavola(.03, .07));
  // la vela: tela di scialuppa rattoppata, legata al tetto della baracca e a due pali saldati alla murata
  const W = (i, j) => { const u = i / 8, v = j / 6, p = V.mix(V.mix([.9, alto + 1.55, -.35], [8.0, alto + .35, -.25], u), V.mix([.2, alto - .55, 5.25], [7.5, alto - .95, 5.35], u), v), g = Math.sin(u * Math.PI) * Math.sin(v * Math.PI); return [p[0] + .25 * Math.sin(v * Math.PI) * (u - .5) * -1.6, p[1] - .75 * g + .05 * Math.sin(i * 2.3 + j), p[2] - .30 * Math.sin(u * Math.PI) * (v - .3)]; };
  const COL = [[.150, .112, .070], [.140, .104, .064], [.090, .036, .023], [.075, .072, .060], [.165, .125, .080]], toppa = (i, j) => COL[i > 5 && j < 2 ? 3 : i < 2 && j > 3 && j < 6 || i === 4 && j === 2 ? 2 : i > 2 && i < 5 && j > 3 ? 4 : i % 3 ? 0 : 1]; M.stoffa([.2, .16, .1]); for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { if (i === 5 && j === 3) continue; const Q = [W(i, j), W(i + 1, j), W(i + 1, j + 1), W(i, j + 1)], a = V.mix(Q[0], Q[2], .5); M.stoffa(toppa(i, j)); faccia(M, Q, Y); faccia(M, Q.map(p => V.add(p, [0, -.015, 0])), [0, -1, 0]); }
  vecchio(M, 1.2); const pali = [[.2, 5.40], [7.55, 5.50]].map(([u, w], k) => { const c = V.add(W(k * 8, 6), [k ? .06 : -.06, .22, .12]); M.tubo([[u, HP + cav(u) - .3, w - .15], c], .055, 4); return c; }); M.stoffa([.17, .13, .08]); const lega = (a, b) => M.tubo([a, b], .030, 3, { aperto: true }); lega(W(0, 6), pali[0]); lega(W(8, 6), pali[1]); lega(pali[0], [-.9, HP + .9, 5.3]); lega(pali[1], [8.9, HP + 1.0, 5.4]); lega(W(8, 0), [12.1, 18.4, 1.7]); lega(W(0, 0), [-.9, 17.6, -4.0]); lega(W(0, 0), [1.75, alto, -.3]);
  // sotto l'ombra: i fusti dell'acqua legati fra loro, un sedile d'auto, una cassa
  const F = [[6.95, 2.62], [6.33, 2.75], [6.60, 2.08], [5.98, 2.18]]; F.forEach(([u, w], k) => fusto(M, [u, su + .44, w], [.02 * (k % 2), 1, .01 * k], [[.050, .075, .085], [.12, .05, .035], [.055, .058, .05], [.11, .085, .05]][k])); M.stoffa([.17, .13, .08]); M.tubo([[7.28, su + .62, 2.60], [6.95, su + .60, 2.98], [6.3, su + .60, 3.10], [5.65, su + .62, 2.25], [6.0, su + .62, 1.83], [6.65, su + .62, 1.72], [7.28, su + .62, 2.60]], .026, 3, { aperto: true });
  M.con([3.55, su, 1.95], ruota(0, .35, 0), 1, () => { M.stoffa([.10, .055, .032], .7); fuso(M, [[.16, .28, .28], [.36, .30, .30]]); M.con([0, .34, -.26], ruota(-.28, 0, 0), 1, () => { fuso(M, [[0, .28, .07], [.62, .25, .055]]); fuso(M, [[.66, .14, .05], [.84, .13, .04]]); }); vecchio(M); fuso(M, [[0, .24, .22], [.16, .24, .22]]); }); M.con([4.55, su, 2.2], ruota(0, -.2, 0), 1, () => { assi(M, .9); fuso(M, [[0, .30, .24], [.42, .30, .24]]); });
  // la gru buona lavora sopra il boccaporto; a quella verso prua hanno tagliato il braccio
  gruBordo(M, acciaio, [MOZZA[0], quota(...MOZZA), MOZZA[1]], .30, true); return mondo(gruBordo(M, acciaio, [GRU[0], quota(...GRU), GRU[1]], -.12, false));
}
/** Il gancio della gru, in verticale vera: cavo, bozzello, uncino */
function gancioGru(M, p, acciaio) { const g = [p[0], 8.0, p[2]]; fune(M, p, V.add(g, [0, .35, 0]), 0, .035); M.vernice(BRUNO, .6); cil(M, g, [0, 1, 0], .15, .12, 0, .38, 6, 'ab'); acciaio(1.5); M.tubo([[0, 0, 0], [0, -.20, 0], [.13, -.33, 0], [.05, -.46, 0], [-.11, -.38, 0]].map(q => V.add(g, q)), .045, 5); }

// ------------------------------------------------------------------ la plancia, spenta da quarant'anni: il banco del timone, la ruota, le tende di chi ci fa la guardia
const LANTERNA = [5.0, quota(4.9, 0) + 1.24 + .42, 2.2]; // la lampada sulla cassa, sotto la vela (coordinate di bordo)
function plancia(M) {
  const h2 = 16.75, h3 = 19.25; M.vernice([.055, .07, .06], .55); fuso(M, [[h2 + .05, .36, 2.5, -16.35, 0], [h2 + .95, .26, 2.5, -16.40, 0]]);
  M.con([-17.0, h2 + 1.15, 0], null, 1, () => { assi(M, .8); const n = 10, P = k => [0, Math.sin(k / n * 6.28318) * .46, Math.cos(k / n * 6.28318) * .46]; M.tubo(Array.from({ length: n + 1 }, (_, k) => P(k)), .035, 4, { aperto: true }); for (let k = 0; k < 5; k++) M.tubo([V.per(P(k), 1.32), V.per(P(k + 5), 1.32)], .024, 3); });
  tela(M, .9); M.griglia((i, j) => [-15.42 + .06 * Math.sin(i * 2.1), mix(h2 + 2.0, h2 + .95 + .25 * (i % 2), j / 2), mix(-3.0, -1.0, i / 5)], 5, 2, { gira: false }); M.stoffa([.17, .055, .04]); M.poli([[-19.30, 15.35, 3.83], [-18.95, 15.35, 3.83], [-19.10, 16.2, 3.83], [-19.30, 16.2, 3.83]], [0, 0, 1]);
  // in cima all'albero uno straccio di tela, per vedere il vento da lontano
  M.stoffa([.20, .155, .105]); for (const s of [0, 1]) M.griglia((i, j) => [-17.6 - i * .40, h3 + 5.55 - j * .55 + .14 * Math.sin(i * 1.7) - .06 * i * i * .4, .16 * Math.sin(i * 1.9 + j * .5) + (s ? .01 : 0)], 4, 1, { gira: !!s });
}

// ------------------------------------------------------------------ quello che resta del mare: il molo, la rete stesa, la boa in secca
const LEGNO = [.15, .100, .066], MAREA = 2.35, PALI = [[-9.2, 13.4, 3.7, .20, .03, .02], [-12.7, 14.1, 3.9, .21, -.02, .03], [-9.9, 18.6, 3.6, .19, .05, -.02], [-13.4, 19.0, 3.8, .22, 0, .02], [-10.7, 24.0, 2.7, .20, -.10, .06], [-14.2, 24.3, 3.6, .20, .04, 0], [-11.4, 29.4, 3.3, .21, .03, -.05], [-14.9, 29.6, 1.5, .22, .12, .10], [-12.2, 34.8, 2.3, .20, -.06, .13], [-15.7, 35.4, 2.9, .19, .05, .05], [-13.0, 40.2, 1.2, .21, .08, -.08]]; // x, z, altezza, raggio, pende in x e in z (al metro)
const cimaPalo = ([x, z, h, , a, b], y = h) => [x + a * y, y, z + b * y];
/** Il molo: due file di pali di legno che arrivavano a terra dalla parte della strada. Sotto il segno della marea sono scuri e coperti di conchiglie; il tavolato è rimasto solo in fondo, vicino alla nave */
function molo(M, r) {
  const legno = k => M.mat(V.per(LEGNO, k), .9, 0, 0, TIPO.OSSO), Y = [0, 1, 0];
  for (const P of PALI) { const h = P[2], q = [-1.4, Math.min(.5, h * .4), Math.min(MAREA, h - .15), h], k = .85 + r() * .35; legno(1); M.griglia((i, j) => { const a = -i / 6 * 6.28318, c = cimaPalo(P, q[j]), e = P[3] * [1.12, 1.18, 1.0, .92][j] * (1 + .06 * Math.sin(i * 2.7 + P[0])); return [c[0] + Math.cos(a) * e, c[1] + (j === 3 ? .07 * Math.sin(i * 2.1 + P[1]) : 0), c[2] + Math.sin(a) * e]; }, 6, 3, { chiusa: true, colore: (i, j) => j < 2 ? V.per([.21, .215, .175], .75 + .35 * ((i * 5 + j * 3) % 4) / 3) : V.per(LEGNO, j === 2 ? k * .7 : k * 1.15) }); legno(1.25); tondo(M, cimaPalo(P, h + .01), [P[4], 1, P[5]], P[3] * .93, 6); }
  const T = (k, y) => cimaPalo(PALI[k], y), trav = (a, b, w, h) => { legno(.8 + r() * .4); trave(M, [a, b], Y, tavola(h, w)); }; trav(V.add(T(0, 3.45), [.5, 0, 0]), V.add(T(1, 3.45), [-.5, 0, 0]), .09, .13); trav(V.add(T(2, 3.4), [.45, 0, 0]), V.add(T(3, 3.4), [-.55, 0, 0]), .09, .13); trav(V.add(T(6, 3.05), [.3, 0, 0]), V.add(T(7, 1.35), [.5, -.75, .3]), .09, .12);
  for (const [a, b, y] of [[0, 2, 3.63], [1, 3, 3.63]]) trav(V.add(T(a, y), [a ? .25 : -.25, 0, -.9]), V.add(T(b, y - .05), [b > 2 ? .25 : -.25, 0, .5]), .07, .10);
  for (let k = 0; k < 13; k++) { if ([3, 4, 8, 11].includes(k)) continue; const t = k / 12, z = mix(12.8, 19.2, t), x = -11.05 - .115 * (z - 13.4); M.con([x, 3.78 + .02 * (k % 3), z], ruota((r() - .5) * .06, .11 + (r() - .5) * .10, (r() - .5) * .05 + (k === 7 ? .16 : 0)), 1, () => { legno(.85 + r() * .7); fuso(M, [[-.03, 2.05 - r() * .35, .19], [.03, 2.05 - r() * .35, .19]], 'ab'); }); }
  // copertone parabordo, scaletta che scende dove c'era l'acqua, lampada in cima all'ultimo palo buono
  copertone(M, V.add(T(0, 1.7), [.12, 0, .30]), [.15, 0, 1], .46, .17); M.ferro(.7, [.17, .13, .10]); for (const s of [0, .42]) M.tubo([V.add(T(2, 3.9), [.28, 0, s - .2]), V.add(T(2, .35), [.34, 0, s - .2])], .028, 4, { aperto: true }); for (let k = 0; k < 7; k++) M.tubo([V.add(T(2, .7 + k * .45), [.33, 0, -.2]), V.add(T(2, .7 + k * .45), [.33, 0, .22])], .022, 3, { aperto: true });
  const L = T(5, 3.6); M.ferro(.6, [.16, .14, .12]); M.tubo([L, V.add(L, [0, .75, 0]), V.add(L, [.42, .98, 0])], .035, 4, { aperto: true }); lampada(M, V.add(L, [.42, .52, 0]));
  // la cima d'ormeggio: la nave è ancora legata
  M.stoffa([.27, .22, .15]); const a = mondo(fianco(1, -13.6, HP + .75, .1)); M.tubo(passi(0, 1, .2).map(t => V.add(V.mix(a, T(1, 3.2), t), [0, -1.1 * 4 * t * (1 - t), 0])), .05, 4, { aperto: true });
  // la rete da pesca messa ad asciugare fra due pali, con i suoi galleggianti
  const A = T(3, 3.5), B = T(5, 3.3), N = (u, v) => { const p = V.mix(A, B, u), c = .55 * Math.sin(u * Math.PI); return [p[0] + .9 * v ** 1.6 * (1 + .3 * Math.sin(u * 7)) + .12 * Math.sin(u * 9 + v * 3), Math.max(.05, mix(p[1] - c * .5, .0, v ** .9 * 1.04)), p[2] + .25 * Math.sin(v * 3 + u * 4) * v]; }; M.stoffa([.12, .19, .17]); for (let k = 0; k <= 12; k++) M.griglia((i, j) => N(lim(k / 12 + (j - .5) * .012, 0, 1), i / 5), 5, 1); for (let k = 0; k <= 6; k++) M.griglia((i, j) => { const p = N(i / 8, lim(k / 6.4, 0, 1)); return [p[0], p[1] + (j - .5) * .06, p[2]]; }, 8, 1);
  for (const u of [.15, .38, .60, .85]) { M.mat([.20, .075, .03], .7, 0, 0, TIPO.GOMMA); const p = N(u, 0); M.tornio([[.0003, -.11], [.10, 0], [.0003, .11]], 5, V.add(p, [0, .02, 0]), [B[0] - A[0], 0, B[2] - A[2]].map(x => x / Math.hypot(B[0] - A[0], B[2] - A[2]))); }
}
/** Boa di acque sicure (strisce diritte bianche e rosse): segnava il canale. Adesso è coricata nella sabbia, la lanterna è un barattolo di vetro rotto e la campana suona solo quando tira vento */
const BOA = [14.2, 25.5], ROTTA = p => ruota(0, .5, -.40)(ruota(.10, 0, 0)(p)); // dov'è, e com'è coricata
function boa(M, acciaio) {
  const Y = [0, 1, 0]; M.con([BOA[0], .28, BOA[1]], ROTTA, 1, () => {
    const pr = [[.60, -1.25], [1.30, -.35], [1.36, 0], [1.36, .55], [1.18, .80], [.0003, .86]], ROSSO = [.19, .040, .025], BIA = [.27, .245, .20]; for (let k = 0; k < 7; k++) { M.vernice(k % 2 ? BIA : ROSSO, .36, .5); M.griglia((i, j) => { const a = -(k + i / 2) / 7 * 6.28318; return [Math.cos(a) * pr[j][0], pr[j][1], Math.sin(a) * pr[j][0]]; }, 2, 5); }
    M.mat([.30, .30, .25], .95, 0, 0, TIPO.OSSO); M.griglia((i, j) => { const a = -i / 12 * 6.28318, q = 1.372 + .02 * Math.sin(i * 5); return [Math.cos(a) * q, [-.30, .02 + .10 * Math.sin(i * 2.3)][j], Math.sin(a) * q]; }, 12, 1, { chiusa: true });
    // castelletto con le targhe, la lanterna, la palla rossa
    M.vernice(ROSSO, .5); for (let k = 0; k < 4; k++) { const a = (k + .5) * 1.5708, b = a + 1.5708, P = (g, q, y) => [Math.cos(g) * q, y, Math.sin(g) * q]; M.vernice(ROSSO, .5); M.tubo([P(a, .98, .80), P(a, .34, 3.05)], .055, 4, { aperto: true }); M.tubo([P(a, .72, 1.70), P(b, .72, 1.70)], .035, 3, { aperto: true }); if (k !== 1) { M.vernice(k % 2 ? ROSSO : BIA, .34); const q = [P(a, .66, 1.95), P(b, .66, 1.95), P(b, .40, 2.90), P(a, .40, 2.90)]; faccia(M, q, P((a + b) / 2, 1, 0)); } }
    M.vernice([.09, .09, .085], .3); cil(M, [0, 3.05, 0], Y, .40, .40, 0, .06, 8, 'ab'); fuso(M, [[3.10, .15, .15], [3.24, .13, .13]]); M.mat([.035, .040, .038], .2, 0, 0, TIPO.GOMMA); cil(M, [0, 3.24, 0], Y, .12, .10, 0, .15, 7, ''); ottone(M); M.tornio([[.40, 1.66], [.31, 1.76], [.25, 2.05], [.17, 2.22], [.0003, 2.27]], 9, [0, 0, 0], Y); M.tornio([[.0003, 1.98], [.22, 1.94], [.36, 1.66]], 9, [0, 0, 0], Y); acciaio(1.5); M.tubo([[0, 2.24, 0], [0, 3.05, 0]], .035, 4, { aperto: true }); M.tubo([[0, 2.0, 0], [.06, 1.52, 0]], .035, 4); M.vernice([.09, .09, .085], .3); cil(M, [0, 3.46, 0], Y, .15, .06, 0, .08, 7); M.ferro(.4); M.tubo([[0, 3.5, 0], [0, 3.95, 0]], .03, 4, { aperto: true }); M.vernice(ROSSO, .30); M.tornio([[.0003, -.30], [.24, -.18], [.30, 0], [.24, .18], [.0003, .30]], 9, [0, 4.2, 0], Y);
    M.ferro(.6, [.16, .13, .11]); for (const a of [.5, 3.6]) M.tubo([[Math.cos(a) * 1.10, .74, Math.sin(a) * 1.10 - .12], [Math.cos(a) * 1.16, .98, Math.sin(a) * 1.10], [Math.cos(a) * 1.10, .74, Math.sin(a) * 1.10 + .12]], .04, 4);
  });
  // il peso di cemento che la teneva ferma, con l'ultimo pezzo di catena, e la sabbia ammucchiata dal vento
  M.mat([.30, .27, .22], .92, 0, 0, TIPO.OSSO); M.con([BOA[0] + 3.0, .10, BOA[1] + 1.7], ruota(.12, .7, -.2), 1, () => fuso(M, [[-.4, .62, .62], [.42, .46, .46]])); M.mat([.13, .085, .06], .82, .5, .95, TIPO.FERRO); catena(M, [[BOA[0] + 2.7, .55, BOA[1] + 1.5], [BOA[0] + 2.1, .10, BOA[1] + 1.3]], .27, .15, .05);
  M.mat([.56, .195, .05], .97, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const a = i / 12 * 6.28318, k = j / 3, q = 1 + .25 * rum(Math.cos(a) * 1.3 + 4, Math.sin(a) * 1.3); return [BOA[0] - .5 + Math.cos(a) * 2.6 * k * q, .62 * (1 - k * k) * (1 - .3 * k) - .05 * k, BOA[1] - .3 + Math.sin(a) * 2.0 * k * q]; }, 12, 3, { chiusa: true, gira: true });
}

// ------------------------------------------------------------------ rottami: la lamiera strappata finita sulla sabbia, casse rovesciate, un portello caduto nella stiva, il bidone col fuoco
function rottami(M, r, acciaio) {
  const pezzo = sagoma([[-2.5, -1.2], [-1.4, -1.5], [-.5, -1.1], [.6, -1.6], [1.7, -1.3], [2.6, -.6], [2.2, .3], [2.7, 1.1], [1.3, 1.2], [.4, 1.7], [-.7, 1.3], [-1.9, 1.5], [-2.3, .6], [-2.9, -.1]]);
  M.con([10.4, .95, 8.3], ruota(.62, -.35, .16), 1, () => { const f = (u, v) => [u, .34 * Math.sin(u * .8 + .6) + .16 * rum(u, v) + .05 * v * v, v]; telo(M, f, passi(-3, 3, 1), passi(-1.8, 1.8, .9), (u, v) => -pezzo(u, v), { gira: true, sp: .035, dentro: () => acciaio(.9), tinta: (u, v, b) => M.vernice(v < -.5 ? MINIO : BLU, .34 + .4 * sm(.6, 0, b)), alza: (u, v, b) => .3 * sm(.5, 0, b) * rum(u * .8, v * .8 + 4) });
    for (const u of [-1.25, 0, 1.25]) { acciaio(1.2); trave(M, [-1.5, -.4, .7, 1.6].map(v => V.add(f(u, v), [.12 * v * u, -.05, 0])), [0, -1, 0], angolare(.30, .12), { salta: 4 }); } });
  cassa(M, [-9.3, .62, 7.3], [.70, .62, .70], ruota(.12, .6, .10), r); cassa(M, [-10.9, .44, 8.5], [.60, .5, .55], ruota(1.45, .2, .2), r); fusto(M, [-7.9, .29, 9.0], [.9, .03, .5], [.12, .05, .032]);
  // bidone bucato che fa da braciere, con la legna accanto
  const [x, , z] = FUOCO; M.ferro(.85, [.14, .10, .08]); M.tornio([[.31, -.05], [.32, .30], [.30, .32], [.32, .60], [.30, .62], [.31, .92], [.27, .90], [.26, .45], [.0003, .42]], 11, [x, 0, z], [0, 1, 0]); brace(M, .9); tondo(M, [x, .74, z], [0, 1, 0], .27, 9); for (const a of [.4, 1.5, 2.6, 3.7, 5.2]) { const n = [Math.cos(a), 0, Math.sin(a)], t = [-n[2], 0, n[0]], P = (u, v) => V.add(V.add([x, .22 + v, z], n, .325), t, u); M.poli([P(-.05, -.05), P(.05, -.05), P(.05, .05), P(-.05, .05)], n); }
  for (const [a, b, c, d] of [[.8, .06, .3, .4], [1.1, .07, .25, .9], [.95, .17, .3, .2]]) { M.stoffa([.17, .115, .07]); trave(M, [[x + a, b, z + c], [x + a + .9 * Math.sin(d), b + .03, z + c - .9 * Math.cos(d)]], [0, 1, 0], tavola(.05, .07)); }
}

// ------------------------------------------------------------------ sabbia ammucchiata contro lo scafo
const piede = (lato, u, y = 0) => { let a = 1, b = 10; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (mondo(fianco(lato, u, m))[1] < y) a = m; else b = m; } return a; }; // quota di bordo a cui lo scafo passa per l'altezza y
const DUNE = [[1, -25.5, -6.3, 1.35, 4.2, 1.25], [1, 6.7, 26, 1.15, 4.0, .85], [-1, -26.5, 25, 1.9, 6.5, .9]]; // lato, da, a, altezza, larghezza, picco
/** Profilo del vento: ripida contro la lamiera, poi una lunga coda che muore sotto il terreno. t lungo lo scafo, s da 0 (nello spessore della lamiera) a 1 (punta) */
const duna = ([lato, a, b, alta, larga, picco], t) => { const u = mix(a, b, t), f = Math.pow(Math.sin(Math.PI * Math.pow(t, picco)), .85), h = alta * f * (.80 + .45 * rum(u * .17, lato * 5 + 2)), d = .5 + larga * (.30 + .70 * f) * (.92 + .35 * rum(u * .12 + 9, lato * 2)), v = piede(lato, u, h), q = mondo(fianco(lato, u, v, bozze(u, v) - .012)); return s => [q[0] + s * d * .12, h * Math.pow(1 - s, 1.75) * (1 + .10 * rum(u * .6, s * 3) * s) - .05 - .05 * s, q[2] + lato * d * s]; };
function sabbia(M) {
  for (const D of DUNE) { M.mat([.56, .195, .05], .97, 0, 0, TIPO.GOMMA); const n = Math.round((D[2] - D[1]) / 1.9), k = [0, .06, .18, .36, .62, 1]; M.griglia((i, j) => duna(D, i / n)(k[j]), n, k.length - 1, { gira: D[0] > 0 }); }
  // un po' di sabbia anche negli angoli della stiva
  for (const [x, z, rx, rz, h] of [[-10.6, -5.4, 3.6, 2.6, .55], [10.2, -6.2, 4.2, 2.2, .7]]) { M.mat([.56, .195, .05], .97, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const a = i / 10 * 6.28318, k = j / 3, q = 1 + .22 * rum(Math.cos(a) * 1.2 + x, Math.sin(a) * 1.2); return [x + Math.cos(a) * rx * k * q, h * (1 - k * k) * (1 - .3 * k) - .05 * k, z + Math.sin(a) * rz * k * q]; }, 10, 3, { chiusa: true, gira: true }); }
}

// ------------------------------------------------------------------ blocchi solidi: seguono la lamiera, lasciano aperto lo squarcio e chiuso il resto
/** Lo scafo della scialuppa: t da poppa a prua, a da un bordo all'altro passando per la chiglia */
function sagomaScialuppa(t, a) { const q = Math.pow(Math.sin(Math.PI * lim(.03 + t * .94, 0, 1)), .55); return [Math.cos(a) * 1.08 * q, -Math.sin(a) * .95 * Math.pow(q, .7) + .35 * (2 * t - 1) ** 2, mix(-2.9, 2.9, t)]; }
function gusci() {
  const G = [], f = (l, u, v, s = 0) => mondo(fianco(l, u, v, s)), sez = (u, V0, l = [1, -1]) => l.flatMap(k => V0.map(v => f(k, u, v)));
  G.push([...sez(-12.4, [1.2, 7, 12.6]), ...sez(-21, [1.2, 7, 12.6])], [...sez(-21, [1.2, 6.5, 12.6]), ...sez(-24.6, [1.2, 6.5, 12.6])], [...sez(-24.4, [6.6, 8.6, 12.4]), ...sez(-29.6, [8.4, 12.4])]);   // poppa
  G.push([...sez(12.8, [1.2, 7, 12.8]), ...sez(20, [1.2, 7, 14.6])], [...sez(20, [1.2, 7, 14.6]), ...sez(26, [1.2, 7, 14.6])], [...sez(26, [1.2, 7, 14.6]), ...sez(29.6, [3, 7, 14.6])]);               // prua
  const muro = (l, a, b, h) => G.push([a, b].flatMap((u, i) => h[i].flatMap(v => [f(l, u, v), f(l, u, v, -.40)])));
  muro(-1, -12.5, 0, [[.5, 12.8], [.5, 12.8]]); muro(-1, 0, 12.8, [[.5, 12.8], [.5, 12.8]]);                                                       // fianco dietro
  muro(1, -12.5, -6.2, [[2, 7], [2, 7]]); muro(1, -12.5, -5.2, [[7, 12.8], [7, 12.8]]); muro(1, 6.3, 12.8, [[2, 7], [2, 7]]); muro(1, 5.6, 12.8, [[7, 12.8], [7, 12.8]]); muro(1, -5.2, 2, [[11.5, 12.8], [11.7, 12.8]]); muro(1, 2.9, 5.6, [[11.6, 12.8], [10.6, 12.8]]);
  const scat = (c, m, rot) => { const R = rot || (p => p); G.push([-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => V.add(c, R([x * m[0], y * m[1], z * m[2]])))))); };
  scat([-11.08, 1.68, -2.9], [1.25, 1.68, 2.45]); scat([TAXI[0], .72, TAXI[2]], [.88, .60, 2.25], ruota(0, TAXI[3], 0)); scat([-6.55, .50, -4.45], [.66, .50, .55], ruota(0, .14, 0)); // auto del carico, taxi, cassa del motore
  scat([2.2, .56, -6.14], [.72, .56, .40]); scat([BANCO[0], .47, BANCO[2]], [1.42, .47, .37], ruota(0, .02, 0)); scat([PARANCO[0], 1.45, PARANCO[2]], [.42, .55, .48], ruota(0, .62, 0)); scat([9.55, .70, -4.98], [.34, .70, .28], ruota(0, -.35, 0)); scat([10.95, .50, -4.35], [.64, .50, .30], ruota(0, -.9, 0)); // gomme, banco, motore al paranco, bombole, saldatrice
  scat([(SOPPALCO[0] + SOPPALCO[1]) / 2, SOPPALCO[4] - .08, 0.1], [1.75, .13, 2.55]); scat([11.45, .75, -.7], [.72, .75, 1.55]); scat([10.55, .55, 1.30], [.45, .40, .85]); scat([FUOCO[0], .45, FUOCO[2]], [.30, .47, .30]); // soppalco, magazzino, assale, braciere
  scat([-9.3, .62, 7.3], [.70, .62, .70], ruota(.12, .6, .10)); scat([-10.9, .44, 8.5], [.60, .5, .55], ruota(1.45, .2, .2)); scat([-7.9, .29, 9.0], [.44, .29, .3], ruota(0, -.5, 0)); scat([10.4, .85, 8.3], [2.4, .18, 1.35], ruota(.62, -.35, .16)); // rottami fuori
  const s = mondo([-20.6, 15.2, 6.1]), RS = ruota(1.22, .42, .10); G.push([.05, .5, .95].flatMap(t => [0, 1.5708, 3.14159].map(a => V.add(RS(sagomaScialuppa(t, a)), [s[0] + .1, s[1] - 3.55, s[2] + .55])))); const e = mondo([-25.7, 4.3, 0]), t = mondo([-27.6, 3.9, .12]); scat([e[0], e[1] + .3, e[2]], [.6, 1.5, 1.5]); scat(t, [1.0, 2.6, .25], R);          // scialuppa, elica, timone
  const o = mondo(fianco(1, 24.4, 11.2, .1)); G.push([0, 1].flatMap(k => [-.2, .2].flatMap(x => [-.2, .2].map(z => [o[0] + x + .05, k ? 11 : -.5, o[2] + z + .75])))); scat([o[0] - 3.4, .3, o[2] + 7.2], [.85, .28, 1.6], ruota(.1, .15, .25));    // catena e ancora
  // dune: due cunei per tratto, solo la parte alta (la coda bassa si attraversa affondando)
  for (const [l, a, b, h, larga, pk] of DUNE) for (let k = 0; k < 4; k++) { const P = []; for (const t of [mix(.06, .94, k / 4), mix(.06, .94, (k + 1) / 4)]) { const q = duna([l, a, b, h, larga, pk], t); for (const [s0, giu] of [[.02, 0], [.28, 0], [.66, 0], [.02, 1]]) { const p = q(s0); P.push(giu ? [p[0], -.4, p[2]] : p); } } G.push(P); }
  // fuori dalla nave: i pali del molo uno per uno, la boa (corpo e castelletto insieme: il castelletto si stringe verso la lanterna) e il suo peso di cemento
  for (const P of PALI) G.push(tronco(cimaPalo(P, -.5), cimaPalo(P), P[3] * 1.15, P[3], 5));
  const giro = (q, y, n) => Array.from({ length: n }, (_, k) => [Math.cos((k + .5) / n * 6.28318) * q, y, Math.sin((k + .5) / n * 6.28318) * q]); G.push([...giro(1.15, -.70, 6), ...giro(1.42, .55, 6), ...giro(.42, 3.15, 4)].map(p => V.add(ROTTA(p), [BOA[0], .28, BOA[1]])));
  const P = ruota(.12, .7, -.2); G.push([[-.4, .62], [.42, .46]].flatMap(([y, a]) => [-a, a].flatMap(x => [-a, a].map(z => V.add(P([x, y, z]), [BOA[0] + 3.0, .10, BOA[1] + 1.7])))));
  return G;
}

export default {
  id: 'nave', raggio: 45, basso: [.7, -.25],
  corpo() {
    let gancio; const M = new Modello(), r = caso(31), acciaio = (k = 1) => M.mat([.13 * k, .085 * k, .06 * k], .82, .5, .95, TIPO.FERRO);
    M.con(POSA, R, 1, () => { fasciame(M, r, acciaio); costole(M, acciaio); ponte(M, r, acciaio); castelloPrua(M, r, acciaio); casseretto(M, r, acciaio); fumaiolo(M); gru(M, acciaio); poppaSotto(M, acciaio); nome(M); plancia(M); gancio = ponteCarico(M, r, acciaio); lampada(M, LANTERNA); });
    fuoriBordo(M, r, acciaio); gancioGru(M, gancio, acciaio); stiva(M, r); rottami(M, r, acciaio); molo(M, r); boa(M, acciaio); sabbia(M);
    sfoltisci(M, -.35); return M.fine();
  },
  gusci: gusci(),
  fuochi: [{ p: [FUOCO[0], .88, FUOCO[2]], r: .26, l: 1.0 }, ...[...LAMPADE, mondo(LANTERNA), V.add(cimaPalo(PALI[5], 3.6), [.42, .52, 0])].map(p => ({ p: V.add(p, [0, .11, 0]), r: .055, l: .17, notte: true }))],
};
