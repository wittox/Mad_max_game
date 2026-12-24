// Nave: un mercantile arenato fra le dune, mezzo sepolto e sbandato di 12 gradi. Dallo squarcio nel fianco si entra in auto nella stiva.
// Misure di bordo: u lungo lo scafo (+ verso prua), h dalla chiglia in su, w di lato (+ verso la strada). mondo() la inclina e la posa nella sabbia.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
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
/** Profilato (o tavola) a spigoli vivi: profilo chiuso prof = [[a, b], ...] in senso antiorario fatto scorrere lungo pt; su = direzione di "a" (o funzione dell'indice). op.salta: lato da non fare, op.aperto: senza tappi, op.scala(t) */
export function trave(M, pt, su, prof, op = {}) {
  const n = pt.length, m = prof.length, A = pt.map((p, i) => { const t = V.n(V.sub(pt[Math.min(n - 1, i + 1)], pt[Math.max(0, i - 1)])), b = V.n(V.x(t, typeof su === 'function' ? su(i) : su)); return { p, t, b, a: V.x(b, t), k: op.scala ? op.scala(i / (n - 1)) : 1 }; }), Q = (q, c) => V.add(V.add(q.p, q.a, c[0] * q.k), q.b, c[1] * q.k);
  for (let e = 0; e < m; e++) { if (op.salta === e) continue; const c = prof[e], d = prof[(e + 1) % m], l = Math.hypot(d[0] - c[0], d[1] - c[1]); let x, y; A.forEach((q, i) => { const nn = V.add(V.per(q.a, (d[1] - c[1]) / l), q.b, (c[0] - d[0]) / l), v = M.vert(Q(q, c), nn), w = M.vert(Q(q, d), nn); if (i) { M.tri(x, y, w); M.tri(x, w, v); } x = v; y = w; }); }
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

const BLU = [.055, .112, .150], MINIO = [.240, .060, .035], BIANCO = [.50, .47, .40], OCRA = [.46, .27, .055], GRIGIO = [.20, .20, .19];
const CORSI = [2.35, 3.9, 5.45, 7, 8.55, 10.1, HP];
// lo squarcio: contorno [u, v]; il terreno passa a v = 4.3
const SQ = [[-5.8, 2], [-5.75, 4.9], [-6.35, 5.8], [-5.5, 6.6], [-5.9, 7.7], [-5.15, 8.3], [-5.45, 9.3], [-4.3, 9.7], [-4.0, 10.6], [-2.7, 10.2], [-1.9, 11.1], [-.7, 10.7], [.5, 11.35], [1.3, 10.8], [2.0, 11.25], [2.35, 12.3], [2.5, 13.4], [2.75, 12.2], [2.9, 11.2], [3.9, 10.4], [4.7, 10.6], [5.0, 9.5], [5.8, 8.9], [5.45, 7.8], [6.4, 6.9], [5.85, 5.8], [6.35, 4.7], [6.1, 2]];


// ------------------------------------------------------------------ fasciame: corsi di lamiere sfalsate, ognuna con la sua tinta, con il risvolto che copre il corso di sotto
const squarcio = frana(sagoma(SQ));
const FORI = [[-9.5, 6.3, .55, .8, 1], [-15.2, 9.4, .7, .4, 2], [9.2, 8.1, .8, .55, 3], [14.5, 6.4, .5, .9, 4]].map(q => frana(foro(...q), .10));
// dietro: un pannello strappato fra due costole, una cucitura aperta e buchi di ruggine; il sole ci passa e taglia la stiva con lame di luce
const DIETRO = [[[-2.44, 5.3], [-2.47, 6.96], [-.9, 6.97], [-.62, 6.6], [-.06, 6.5], [-.04, 5.75], [-.7, 5.6], [-1.3, 5.2]], [[3, 4.72], [4.4, 4.62], [6.2, 4.72], [6.9, 4.86], [5.5, 5.04], [4.1, 5.0]]].map(c => frana(sagoma(c), .07)).concat([[-6.6, 7.6, 1.3, .8, 2], [-7.4, 5.0, .5, .7, 1], [5.4, 8.6, .9, .5, 4], [9.1, 6.4, .6, 1.0, 3], [-16, 8, .8, .5, 5]].map(q => frana(foro(...q), .10)));
function fasciame(M, r, acciaio) {
  const lamiera = (lato, u0, u1, v0, v1, base, rug, us, vs, B, dentro, op = {}) => {
    const buco = vicini(B, u0, u1, v0, v1), cavo = lato > 0 && !op.liscia ? .035 : 0, giu = op.giu || 0, tinta = (u, v, b) => { const e = 1 - sm(0, .8, b); M.vernice(V.mix(base, [.13, .06, .035], e * .8), rug + e * .5 + .22 * sm(.4, 0, v - v0) + .14 * sm(.5, 0, Math.min(u - u0, u1 - u)), .5); };
    telo(M, (u, v) => fianco(lato, u, v, bozze(u, v) - cavo * Math.sin(Math.PI * u / 1.25) ** 2 * Math.sin(Math.PI * lim((v - v0) / (v1 - v0), 0, 1))), us, vs, buco, { gira: lato < 0, sp: .03, fine: op.fine, tinta, dentro, alza: buco && lato > 0 ? (u, v, b) => b < 1 ? (.14 + .6 * rum(u * .55 + 3, v * .6)) * (b > 0 ? sm(.9, 0, b) : 1 - Math.max(b, -.6)) : 0 : null });
    if (giu) telo(M, (u, v) => fianco(lato, u, v, bozze(u, v) + .004 + .032 * (v < v0 - .1)), us, [v0 - giu, v0 - .045], buco && ((u, v) => buco(u, v) - (lato > 0 ? .75 : .1)), { gira: lato < 0, tinta, fine: 1 }); };
  const capi = (us, a, b) => { if (a < -29.9) us = [-30, -29.85, -29.5, -28.9, -28.2, ...us.filter(u => u > -27.6)]; if (b > 29.6) us = [...us.filter(u => u < 27), 27.6, 28.5, 29.1, 29.5, 29.7]; return us; };
  for (const lato of [1, -1]) for (let c = 0; c < CORSI.length - 1; c++) {
    const v0 = CORSI[c], v1 = CORSI[c + 1], giunti = [-30]; for (let u = -27.5 + (c % 2) * 2.5 - (lato < 0 ? .625 : 0); u < 28; u += 6.25) giunti.push(u); giunti.push(29.7);
    for (let k = 0; k + 1 < giunti.length; k++) {
      const a = giunti[k], b = giunti[k + 1], q = r(), base = q < .06 ? [.20, .085, .055] : q < .13 ? GRIGIO : V.per(v0 < 5.4 ? MINIO : BLU, .82 + r() * .4), stiva = a < 12.8 && b > -12.5;
      lamiera(lato, a, b, v0, v1, base, (.22 + r() * .30) * (lato > 0 && a > 12 ? .72 : 1), capi(passi(a, b, lato > 0 ? .625 : 1.25), a, b), lato > 0 || c < 2 ? [v0, (v0 + v1) / 2, v1] : [v0, v1], lato > 0 ? [squarcio, ...FORI] : DIETRO, stiva ? () => q > .6 ? M.vernice([.045, .062, .052], .30 + .2 * q, .8) : M.mat([.045, .032, .024], .9, .3, .40 + .2 * q, TIPO.FERRO) : null, { giu: c ? .17 : 0 });
    }
  }
  // castello di prua e impavesata: il fianco continua sopra il ponte
  for (const lato of [1, -1]) {
    lamiera(lato, 16, 29.7, HP, HP + 1.95, V.per(BLU, 1.05), .32, capi(passi(16.2, 29.7, 1.2), 16, 29.7), [HP, HP + .9, HP + 1.95], null, null, { liscia: 1 });
    lamiera(lato, 17, 29.7, HP + 1.95, HP + 2.8, V.per(BIANCO, .9), .40, capi(passi(17.4, 29.7, 1.2), 17, 29.7), [HP + 1.95, HP + 2.8], null, () => M.vernice(V.per(BIANCO, .7), .6), { liscia: 1, giu: .15 });
    for (const [a, b, h, rug] of lato > 0 ? [[-13.4, -7.5, 1.05, .42], [-7.5, 5.0, 1.05, .45], [8.2, 11.4, .98, .55], [11.4, 16.1, 1.05, .40]] : [[-13.4, -4.4, 1.05, .5], [-1.2, 4.9, 1.05, .5], [5.2, 16.1, 1.05, .45]]) {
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
  for (let k = -10; k <= 10; k++) { const u = k * 1.25; acciaio(1.15); trave(M, [1, 5, 8.3, HP].map(v => dentro(-1, u, v)), [0, 0, 1], pr, { salta: 4, aperto: true });
    if (Math.abs(u) > 6) trave(M, [1, 5, 8.3, HP].map(v => dentro(1, u, v)), [0, 0, -1], pr, { salta: 4, aperto: true }); }
  // costole tagliate che pendono dal bordo del ponte, ognuna piegata a modo suo
  for (const [u, v, dx, dw] of [[-5, 9.6, .1, .5], [-3.75, 10.5, -.3, -.5], [-1.25, 10.35, .35, .5], [0, 11, -.1, -.2], [1.25, 10.2, -.45, .75], [3.75, 10.1, .5, -.6], [5, 9.2, .1, .4]]) { const a = dentro(1, u, HP), b = dentro(1, u, mix(HP, v, .5)), c = dentro(1, u + dx * .3, mix(HP, v, .85)), d = dentro(1, u + dx, v); trave(M, [a, b, V.add(c, [0, 0, dw * .3]), V.add(d, [0, 0, dw])], [0, 0, -1], pr, { salta: 4 }); }
  // correnti: a dietro interi, davanti strappati con la punta storta
  for (const v of [6.35, 8.95]) { trave(M, passi(-12.4, 12.7, 4).map(u => dentro(-1, u, v)), [0, 0, 1], co, { salta: 4, aperto: true });
    trave(M, [...passi(-12.4, -6.2, 3).map(u => dentro(1, u, v)), V.add(dentro(1, -5.6, v), [0, .1, .25]), V.add(dentro(1, -5.05, v), [0, v < 7 ? -.35 : .2, .75])], [0, 0, -1], co, { salta: 4 });
    trave(M, [...passi(12.7, 6.4, 3).map(u => dentro(1, u, v)), V.add(dentro(1, 5.8, v), [0, -.1, -.2]), V.add(dentro(1, 5.2, v), [0, v < 7 ? .3 : -.4, -.55])], [0, 0, -1], angolare(.20, -.10, .02), { salta: 4 }); }
}

// ------------------------------------------------------------------ ponte di coperta: lamiera bucata, bagli, boccaporto con i portelli in parte spariti
/** Portello del boccaporto: lamiera spessa con due traverse sotto; forato = [u, w, ru, rw, seme] */
function portello(M, acciaio, forato) { telo(M, (a, b) => [a, .03 * rum(a * 2, b * 1.3) - .02 * Math.sin(b * 5) ** 2, b], [-.98, 0, .98], passi(-3.45, 3.45, 1.72), forato && frana(foro(...forato), .12), { gira: true, sp: .10, orlo: true, dentro: () => acciaio(.9), tinta: (u, v, b) => M.vernice(GRIGIO, .55 + .3 * (1 - sm(0, .5, b))) }); acciaio(1); for (const a of [-.55, .55]) trave(M, [[a, -.1, -3.4], [a, -.1, 3.4]], [0, -1, 0], angolare(.16, .08), { salta: 4, aperto: true }); }
const quota = (u, w) => HP + cav(u) + .10 * (1 - (w / 5.5) ** 2), BOC = [-6.6, 7.6, 3.35];
function ponte(M, r, acciaio) {
  const fori = [foro(-3.9, 4.5, .75, .45, 1), foro(3.2, -4.5, .8, .4, 2), foro(9.8, 1.4, .8, .7, 3), foro(-9.2, -1.8, .7, .8, 5)].map(f => frana(f, .08)), w = (u, t) => t * largo(u, HP), bt = BOC[2] / 5.5;
  for (const [a, b, T] of [[-14, BOC[0], [-1, -.62, -.2, .2, .62, 1]], [BOC[1], 16.3, [-1, -.62, -.2, .2, .62, 1]], [BOC[0], BOC[1], [-1, -.8, -bt]], [BOC[0], BOC[1], [bt, .8, 1]]]) telo(M, (u, t) => [u, quota(u, w(u, t)) + .05 * rum(u * .7, t * 4), w(u, t)], passi(a, b, 1.25), T, (q => q && ((u, t) => q(u, w(u, t))))(vicini(fori, a, b, T[0] * 5.5, T[T.length - 1] * 5.5, .6)), { gira: true, sp: .03, dentro: () => acciaio(.8), tinta: (u, t, b) => M.vernice([.17, .085, .06], .5 + .3 * (1 - sm(0, .6, b)), .6) });
  acciaio(1.1); for (let u = -11.25; u < 13; u += 2.5) for (const [a, b] of u > BOC[0] && u < BOC[1] ? [[-5.4, -BOC[2]], [BOC[2], 5.4]] : [[-5.4, 5.4]]) trave(M, passi(a, b, 5).map(x => [u, quota(u, x) - .03, x]), [0, -1, 0], angolare(.30, .12), { salta: 4, aperto: true });
  // mastra del boccaporto: scende sotto il ponte e sale di un metro sopra
  const giro = [[BOC[0], BOC[2]], [BOC[1], BOC[2]], [BOC[1], -BOC[2]], [BOC[0], -BOC[2]]]; giro.forEach(([u, x], k) => { const [u2, x2] = giro[(k + 1) % 4], q = passi(0, 1, .34).map(t => [mix(u, u2, t), 0, mix(x, x2, t)]).map((p, i) => [p[0], quota(p[0], p[2]) + .02 * Math.sin(i * 9), p[2]]); M.vernice(V.per(OCRA, .8), .62); trave(M, q, [0, 1, 0], [[-.55, -.015], [1.02, -.015], [1.02, .015], [-.55, .015]], { aperto: true }); trave(M, q.map(p => V.add(p, [0, 1.04, 0])), [0, 1, 0], tavola(.03, .10), { aperto: true }); });
  const su = (k, rot, f, dy = 0, dw = 0) => { const u = BOC[0] + 1.015 + k * 2.03; M.con([u, quota(u, 0) + 1.16 + dy, dw], rot, 1, () => portello(M, acciaio, f)); };
  su(0, null); su(1, ruota(0, .05, 0), [.1, 1.2, .55, .7, 1], 0, .35); su(4, ruota(.02, -.03, 0), [-.2, -1.1, .6, .9, 2]); su(6, null, [.2, 1.8, .4, .5, 3]); su(5, ruota(.16, .10, .08), null, .16, -.9);
  // paratie ondulate della stiva
  for (const [u, s] of [[-12.5, 1], [12.8, -1]]) { M.mat([.06, .042, .030], .9, .3, .58, TIPO.FERRO); M.griglia((i, j) => { const t = i / 28, x = mix(-1, 1, t), v = [1, 4.5, 8, HP][j], q = [0, 0, .22, .22][i % 4]; return [u + s * q, v + cav(u), x * (largo(u, v) - .10)]; }, 28, 3, { gira: s > 0 }); }
}

// ------------------------------------------------------------------ prua: ponte del castello, porta, argano, bitte
function castelloPrua(M, r, acciaio) {
  const Q = HP + 1.95, w = (u, t) => t * largo(u, Q) * .985; M.vernice([.17, .085, .06], .6, .6); M.griglia((i, j) => { const u = mix(16.2, 29.4, i / 9), t = [-1, -.5, 0, .5, 1][j]; return [suS(u, Q), Q + cav(u) + .06 * (1 - t * t), w(u, t)]; }, 9, 4, { gira: true });
  const B = largo(16.2, Q); parete(M, [16.2, B], [16.2, -B], HP + cav(16) - .1, Q + cav(16) + .02, V.per(BIANCO, .9), .45, [[1.6, 2.5, HP + .1, HP + 1.75], [6.9, 7.8, HP + .1, HP + 1.75]]);
  M.vernice(V.per(BIANCO, .75), .6); M.con([15.8, HP + 1.1, B - 2.55], ruota(0, .5, 0), 1, () => trave(M, [[0, -.8, 0], [0, .8, 0]], [1, 0, 0], tavola(.03, .43)));
  // argano salpa-ancora
  M.con([21.6, Q + cav(21.6), 0], null, 1, () => { M.vernice(V.per(OCRA, .8), .62); for (const x of [-1.25, 1.25]) M.tornio([[.0003, -.24], [.55, -.24], [.55, -.17], [.32, -.12], [.32, .12], [.55, .17], [.55, .24], [.0003, .24]], 10, [0, .72, x], [0, 0, 1]); acciaio(1.4); M.tubo([[0, .72, -1.9], [0, .72, 1.9]], .09, 6); for (const x of [-1.9, -.6, .6, 1.9]) trave(M, [[0, 0, x], [0, .95, x]], [1, 0, 0], tavola(.30, .05), { scala: t => 1 - .55 * t }); M.vernice(GRIGIO, .6); M.scatola([-.55, .45, 0], [.35, .42, .45], .05); });
  for (const [u, x] of [[18.4, 3.1], [25.2, 1.5], [25.2, -1.5]]) for (const d of [-.32, .32]) { acciaio(1.5); M.tornio([[.17, 0], [.17, .52], [.24, .62], [.0003, .70]], 7, [u + d, Q + cav(u), x], [0, 1, 0]); }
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
function oblo(M, p, n, q = .24, rotto) { M.vernice(V.per(OCRA, .55), .55); M.tornio([[q * 1.32, 0], [q * 1.18, .06], [q * .92, .04]], 8, p, n); if (rotto) M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); else M.mat([.020, .026, .028], .12, 0, 0, TIPO.GOMMA); M.tornio([[q * .92, .012], [.0003, .014]], 8, p, n); }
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
  // ringhiere, scala, maniche a vento, albero con il radar
  ringhiera(M, [[-23.8, h1 + .02, 4.5], [-13.8, h1 + .02, 4.5], [-13.8, h1 + .02, -4.5]], 1, { rotta: true }); ringhiera(M, [[-20.2, h2 + .02, -3.9], [-22.7, h2 + .02, -4.0], [-24.5, h2 + .02, -2.7], [-24.5, h2 + .02, 2.7], [-22.7, h2 + .02, 4.0], [-20.2, h2 + .02, 3.9]]); ringhiera(M, [[-20, h3 + .1, -3.6], [-20, h3 + .1, 3.6]], .8); ringhiera(M, [[-27.8, Q + .1, -2.4], [-28.9, Q + .1, 0], [-27.8, Q + .1, 2.4]], 1.05);
  M.vernice(V.per(BIANCO, .75), .6); for (const w of [4.45, 5.15]) trave(M, [[-13.2, Q, w], [-15.6, h1 + .1, w]], [0, 1, 0], tavola(.09, .03), { aperto: true }); for (let k = 1; k < 9; k++) trave(M, [[mix(-13.2, -15.6, k / 9), mix(Q, h1 + .1, k / 9), 4.45], [mix(-13.2, -15.6, k / 9), mix(Q, h1 + .1, k / 9), 5.15]], [0, 1, 0], tavola(.02, .10), { aperto: true });
  for (const [u, h, w, a, col] of [[-12.4, 12, 3.3, .3, OCRA], [-12.6, 12, -3.2, -.5, OCRA], [10.2, 11.9, 4.4, .8, BIANCO]]) M.con([u, h, w], ruota(0, a, 0), 1.15, () => { M.vernice(V.per(col, .9), .5); M.tubo([[0, 0, 0], [0, 1.0, 0], [.03, 1.38, 0], [.20, 1.62, 0], [.48, 1.70, 0], [.60, 1.70, 0]], t => .20 + .22 * sm(.45, 1, t), 9, { aperto: true }); M.vernice([.26, .05, .03], .4); M.tornio([[.40, .545], [.24, .40], [.0003, .34]], 9, [0, 1.70, 0], [1, 0, 0]); });
  M.con([-17.6, h3 + .1, 0], null, 1, () => { M.vernice(V.per(BIANCO, .85), .45); for (const [x, z] of [[1.1, 0], [-.8, .9], [-.8, -.9]]) M.tubo([[x, 0, z], [x * .12, 3.5, z * .12]], .08, 5, { aperto: true }); M.tubo([[0, 3.2, 0], [0, 5.6, 0]], .075, 5); M.tubo([[0, 4.1, -1.5], [0, 4.25, 1.5]], .055, 5); M.scatola([.1, 3.62, 0], [.35, .07, .4], .03); M.vernice(GRIGIO, .5); M.con([.1, 3.9, 0], ruota(0, .7, .06), 1, () => M.scatola([0, 0, 0], [.10, .09, 1.05], .03)); });
}

// ------------------------------------------------------------------ fumaiolo: tre fasce di colore, bocca con i tubi
function fumaiolo(M) {
  const f = (i, h) => { const a = -i / 16 * 6.28318, k = 1 - .035 * h, c = Math.cos(a), s = Math.sin(a); return [-22.1 - h * .17 + Math.sign(c) * Math.abs(c) ** .8 * 1.35 * k, 16.77 + h, Math.sign(s) * Math.abs(s) ** .8 * .92 * k]; }, fascia = (hs, col, rug) => { M.vernice(col, rug, .5); M.griglia((i, j) => f(i, hs[j]), 16, hs.length - 1, { chiusa: true }); };
  fascia([0, .9, 1.9], OCRA, .36); fascia([1.9, 2.9], [.27, .055, .03], .42); fascia([2.9, 3.4], OCRA, .4); fascia([3.4, 4.3, 4.45], [.03, .03, .03], .35); M.mat([.012, .010, .009], .95, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const p = f(i, 4.45 - .7 * Math.min(1, j)); return j < 2 ? V.add(p, V.sub([-22.85, p[1], 0], p), .04) : [-22.8, 16.77 + 3.75, 0]; }, 16, 2, { chiusa: true });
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
function nome(M) { let u = 17.5; for (const l of 'BUONA SO TE') { const L = LETTERE[l]; if (L) for (const [a, b, c, d] of L) { const giu = u > 25 ? .22 : 0, P = (x, y) => fianco(1, u + x * 1.02 + giu * y, HP + .42 + y * 1.0 - giu * (x + .4), bozze(u, HP + 1) + .06), p = P(a, b), q = P(c, d); M.vernice(BIANCO, .20); trave(M, [p, q], [0, -.25, 1], tavola(.025, .085)); } u += l === ' ' ? .55 : .82; } }

// ------------------------------------------------------------------ appesi in verticale vera: gancio con la rete, scialuppa, catena e ancora
function maglia(M, p, q, an, l, w, r) { const R = versoY(V.sub(q, p)), c = V.mix(p, q, .5), pt = []; for (let j = 0; j <= 7; j++) { const b = (j + .5) / 7 * 6.28318, x = Math.sign(Math.cos(b)) * Math.min(w, Math.abs(Math.cos(b)) * w * 1.3), y = Math.sin(b) * l; pt.push(V.add(c, R([x * Math.cos(an), y, x * Math.sin(an)]))); } M.tubo(pt, r, 3, { aperto: true }); }
export function catena(M, pt, l, w, r) { const m = morbida(pt, 8), D = [0]; for (let i = 1; i < m.length; i++) D.push(D[i - 1] + V.l(V.sub(m[i], m[i - 1]))); const n = Math.round(D[D.length - 1] / (l * 1.5)), a = s => { let k = 1; while (k < m.length - 1 && D[k] < s) k++; return V.mix(m[k - 1], m[k], (s - D[k - 1]) / (D[k] - D[k - 1] || 1)); }; for (let k = 0; k < n; k++) maglia(M, a(k / n * D[D.length - 1]), a((k + 1) / n * D[D.length - 1]), k % 2 ? 1.5708 : 0, l, w, r); }
export const copertone = (M, c, asse, r = .46, q = .17) => { M.gomma(.032, .92); M.tornio([[r - q, -.05], [r - q * .8, -.13], [r - .02, -.12], [r, 0], [r - .02, .12], [r - q * .8, .13], [r - q, .05]], 11, c, V.n(asse)); };
function fuoriBordo(M, r, acciaio) {
  const P = mondo(PUNTA), G = [P[0], 8.5, P[2]]; fune(M, P, V.add(G, [0, 1.6, 0])); acciaio(1.5); M.scatola(V.add(G, [0, 1.45, 0]), [.16, .24, .10], .04); M.tubo(morbida([[0, 1.2, 0], [0, .95, 0], [.17, .78, 0], [.02, .62, 0], [-.17, .74, 0]], 2).map(p => V.add(G, p)), .05, 5);
  // rete di carico: fettucce incrociate raccolte nel gancio, che si gonfiano in basso dove pesano le casse
  const S = (t, a) => { const q = t < .56 ? mix(.05, 1, Math.pow(t / .56, 1.25)) : Math.sqrt(Math.max(.002, 1 - ((t - .56) / .45) ** 2)), k = 1.16 / Math.pow(Math.cos(a) ** 4 + Math.sin(a) ** 4, .25) * (1 + .06 * Math.sin(a * 3 + 1)); return V.add(G, [Math.cos(a) * q * k, .72 - 3.15 * t - .10 * t * Math.sin(a * 2 + .6), Math.sin(a) * q * k * .86]); };
  M.stoffa([.25, .185, .11]); for (const s of [1, -1]) for (let k = 0; k < 10; k++) M.griglia((i, j) => { const t = i / 9, a = k / 10 * 6.28318 + s * t * 1.45, p = S(t, a); return S(t, a + (j - .5) * .085 / Math.max(.2, Math.hypot(p[0] - G[0], p[2] - G[2]))); }, 9, 1, { gira: true });
  cassa(M, V.add(G, [.12, -1.62, .05]), [.80, .58, .62], ruota(.06, .5, .10), r); cassa(M, V.add(G, [-.15, -.78, -.10]), [.46, .30, .48], ruota(-.2, 1.1, .22), r);
  // scialuppa: un paranco ha ceduto, pende per la poppa e mostra le panche
  const g = mondo([-20.6, 15.2, 6.1]); M.con([g[0] + .1, g[1] - 3.55, g[2] + .55], ruota(1.22, .42, .10), 1, () => {
    const B = (t, a) => { const q = Math.pow(Math.sin(Math.PI * lim(.03 + t * .94, 0, 1)), .55); return [Math.cos(a) * 1.08 * q, -Math.sin(a) * .95 * Math.pow(q, .7) + .35 * (2 * t - 1) ** 2, mix(-2.9, 2.9, t)]; };
    telo(M, B, [0, .06, .18, .34, .5, .66, .82, .94, 1], passi(0, 3.14159, .52), frana(foro(.66, 1.9, .09, .33, 1), .02), { sp: .05, orlo: true, dentro: () => M.vernice(V.per(BIANCO, .75), .42), tinta: (t, a) => M.vernice(Math.abs(a - 1.5708) > 1.25 ? BIANCO : [.40, .105, .030], .40) });
    for (const t of [.24, .44, .62, .8]) { M.stoffa([.26, .17, .10]); trave(M, [B(t, .22), B(t, 2.92)], [0, 1, 0], tavola(.03, .15), { aperto: true }); } M.vernice(BIANCO, .4); for (const a of [0, 3.14159]) M.tubo(passi(0, 1, .143).map(t => B(t, a)), .07, 4, { aperto: true }); });
  fune(M, g, [g[0], g[1] - .75, g[2] + .1], 0, .045); M.con(POSA, R, 1, () => { for (const [u, h, s, st] of [[-20.6, 0, 1, 0], [-16.6, -.5, 1, .5], [-20.6, 0, -1, 0], [-16.6, 0, -1, 0]]) { M.vernice(V.per(BIANCO, .8), .5); M.tubo([[u, 14.4, 4.5 * s], [u, 15.7, 4.55 * s], [u + st, 16.4 + h, 5.0 * s], [u + st * 1.4, 16.3 + h * 1.5, 5.7 * s], [u + st * 1.6, 15.3 + h * 1.8, 6.1 * s]], .12, 5, { aperto: true }); } });
  // parabordi: vecchi copertoni appesi alla murata, e una scala di corda per salire
  for (const [u, v] of [[-8.6, 7.1], [-10.4, 6.5], [11.2, 6.6]]) { const p = mondo(fianco(1, u, v, .22)), q = mondo(fianco(1, u, v + 1.5, .05)); acciaio(1.5); borchia(M, q, R([0, 0, 1]), .08, 6); copertone(M, p, ruota(SB, .1, .04)([.05, 0, 1])); M.stoffa([.30, .22, .13]); M.tubo([V.add(p, [0, .40, 0]), q], .035, 3, { aperto: true }); }
  const a = mondo(fianco(1, -7.55, HP + 1.1, .12)), giu = [a[0] + .1, .6, a[2] + .25], T = (t, x) => V.add(V.mix(a, giu, t), [x + .10 * Math.sin(t * 5) * t, 0, .06 * Math.sin(t * 9)]); M.stoffa([.30, .22, .13]); for (const x of [-.24, .24]) M.tubo(passi(0, 1, .125).map(t => T(t, x)), .03, 3, { aperto: true }); for (let k = 1; k < 17; k++) if (k !== 6 && k !== 13) { M.stoffa([.27, .18, .10]); trave(M, [T(k / 17, -.30), V.add(T(k / 17, .30), [0, k === 9 ? -.16 : 0, 0])], [0, 1, 0], tavola(.022, .05), { aperto: true }); }
  // cubia, catena e ancora mezza sepolta
  const c0 = fianco(1, 24.4, 11.2, .1), c1 = fianco(1, 24.9, 11.2, .1), nn = V.x(V.sub(c1, c0), V.sub(fianco(1, 24.4, 11.7, .1), c0)); M.con(POSA, R, 1, () => { acciaio(1.6); M.tornio([[.62, -.05], [.62, .10], [.44, .22], [.34, .12], [.32, -.02]], 12, c0, V.n(nn)); M.mat([.008, .007, .006], .95, 0, 0, TIPO.GOMMA); M.tornio([[.34, .0], [.0003, .01]], 10, c0, V.n(nn)); });
  const o = V.add(mondo(c0), [.05, -.05, .35]); acciaio(1.5); catena(M, [o, V.add(o, [.1, -.5, .32]), [o[0] + .1, 5, o[2] + .5], [o[0], 1.0, o[2] + .6], [o[0] - .5, .12, o[2] + 1.6], [o[0] - 2.6, .02, o[2] + 3.4], [o[0] - 3.4, .06, o[2] + 6.2]], .36, .19, .062);
  M.con([o[0] - 3.4, .25, o[2] + 7.0], ruota(.30, .15, .5), 1, () => { acciaio(1.7); trave(M, [[0, .0, -.9], [0, 0, 1.7]], [0, 1, 0], tavola(.13, .17), { scala: t => .8 + .5 * t }); M.scatola([0, 0, 1.75], [.85, .20, .28], .06); for (const s of [1, -1]) trave(M, [[.62 * s, .02, 1.7], [.74 * s, .22, .9], [.78 * s, .5, .1]], [0, 1, 0], [[-.07, -.24], [.07, -.24], [.07, .24], [-.07, .24]], { scala: t => 1.15 - t * .95 }); M.tubo(morbida([[-.2, 0, -.85], [0, 0, -1.2], [.2, 0, -.85]], 3), .06, 5); });
}

// ------------------------------------------------------------------ carico: casse, bidoni, reti
export function cassa(M, c, m, rot, r) { // cassa di assi: fondo scuro, doghe una per una, telaio inchiodato
  M.con(c, rot, 1, () => { const L = k => M.mat([.33 * k, .205 * k, .115 * k], .88, 0, 0, TIPO.GOMMA), [a, b, d] = m; M.mat([.02, .014, .010], .95, 0, 0, TIPO.GOMMA); trave(M, [[0, -b * .97, 0], [0, b * .96, 0]], [1, 0, 0], tavola(a * .96, d * .96));
    for (const [n, u, lu, w, lw, ln] of [[[0, 0, 1], [1, 0, 0], a, [0, 1, 0], b, d], [[0, 0, -1], [1, 0, 0], a, [0, 1, 0], b, d], [[1, 0, 0], [0, 0, 1], d, [0, 1, 0], b, a], [[-1, 0, 0], [0, 0, 1], d, [0, 1, 0], b, a], [[0, 1, 0], [1, 0, 0], a, [0, 0, 1], d, b]]) {
      const k = Math.max(3, Math.round(lw / .16)), P = (x, y, z) => V.add(V.add(V.per(n, ln + z), u, x * lu), w, y * lw); for (let i = 0; i < k; i++) { if (r() < .06) continue; L(.65 + r() * .75); const y0 = -1 + 2 * i / k + .02, y1 = -1 + 2 * (i + 1) / k - .02, z = r() * .012; M.poli([P(-1, y0, z), P(1, y0, z), P(1, y1, z), P(-1, y1, z)], n); }
      if (n[1] === 0) for (const x of [-.86, .86]) { L(.8 + r() * .4); trave(M, [P(x, -1, .03), P(x, 1, .03)], n, tavola(.022, .055), { aperto: true, salta: 3 }); } } });
}
export function bidone(M, c, asse, col, r = .30, l = .88) { M.vernice(col, .55, .5); M.tornio([[.0003, -l / 2 + .02], [r * .95, -l / 2 + .02], [r, -l / 2], [r, -l * .17], [r * 1.05, -l * .16], [r, -l * .13], [r, l * .13], [r * 1.05, l * .16], [r, l * .17], [r, l / 2], [r * .95, l / 2 - .02], [.0003, l / 2 - .02]], 11, c, V.n(asse)); }
function carico(M, r, acciaio) {
  for (const [c, m, a] of [[[-9.6, .95, -4.6], [.95, .95, .95], .1], [[-9.3, 2.45, -4.4], [.7, .55, .8], .5], [[-11, .75, -2.6], [.75, .75, .75], -.3], [[10.4, .85, -4.2], [1.1, .85, .85], -.15], [[10.2, 2.2, -4.0], [.8, .5, .7], .35], [[9.8, .55, -1.6], [.55, .55, .55], .7]]) cassa(M, c, m, ruota(0, a, .04 * Math.sin(a * 9)), r);
  bidone(M, [-10.6, .44, .2], [0, 1, .03], [.05, .16, .20]); bidone(M, [-10.0, .44, -.6], [.04, 1, 0], [.42, .10, .03]); bidone(M, [-9.5, .28, .8], [.8, .05, .6], [.42, .28, .06]); bidone(M, [10.9, .30, .9], [.3, .02, 1], [.05, .16, .20]);
  // rete stesa sulle casse di sinistra: fettucce larghe che seguono la forma sotto
  const alto = (x, z) => Math.max(sm(-8.4, -8.75, x) * sm(-3.4, -3.75, z) * (x < -10.55 || z < -5.55 ? 1 : 1.95), sm(-8.35, -8.65, x) * sm(-3.45, -3.7, z) * sm(-10.35, -10.0, x) * 3.05), N = (x, z) => [x, Math.max(.05, alto(x, z)) + .05, z]; M.stoffa([.24, .18, .10]); for (let k = 0; k < 7; k++) { const z = mix(-5.3, -3.2, k / 6); M.griglia((i, j) => { const p = N(mix(-10.7, -7.6, i / 14), z); return V.add(p, [0, 0, (j - .5) * .07]); }, 14, 1, { gira: true }); const x = mix(-10.4, -7.8, k / 6); M.griglia((i, j) => { const p = N(x, mix(-5.4, -2.9, i / 12)); return V.add(p, [(j - .5) * .07, .01, 0]); }, 12, 1); }
}

// ------------------------------------------------------------------ rottami: la lamiera strappata finita sulla sabbia, casse rovesciate, un portello caduto nella stiva, il bidone col fuoco
const FUOCO = [8.3, 0, -1.5];
function rottami(M, r, acciaio) {
  const pezzo = sagoma([[-2.5, -1.2], [-1.4, -1.5], [-.5, -1.1], [.6, -1.6], [1.7, -1.3], [2.6, -.6], [2.2, .3], [2.7, 1.1], [1.3, 1.2], [.4, 1.7], [-.7, 1.3], [-1.9, 1.5], [-2.3, .6], [-2.9, -.1]]);
  M.con([10.4, .95, 8.3], ruota(.62, -.35, .16), 1, () => { const f = (u, v) => [u, .34 * Math.sin(u * .8 + .6) + .16 * rum(u, v) + .05 * v * v, v]; telo(M, f, passi(-3, 3, 1), passi(-1.8, 1.8, .9), (u, v) => -pezzo(u, v), { gira: true, sp: .035, dentro: () => acciaio(.9), tinta: (u, v, b) => M.vernice(v < -.5 ? MINIO : BLU, .34 + .4 * sm(.6, 0, b)), alza: (u, v, b) => .3 * sm(.5, 0, b) * rum(u * .8, v * .8 + 4) });
    for (const u of [-1.25, 0, 1.25]) { acciaio(1.2); trave(M, [-1.5, -.4, .7, 1.6].map(v => V.add(f(u, v), [.12 * v * u, -.05, 0])), [0, -1, 0], angolare(.30, .12), { salta: 4 }); } });
  cassa(M, [-9.3, .62, 7.3], [.70, .62, .70], ruota(.12, .6, .10), r); cassa(M, [-10.9, .44, 8.5], [.60, .5, .55], ruota(1.45, .2, .2), r); bidone(M, [-7.9, .29, 9.0], [.9, .03, .5], [.42, .10, .03]);
  // bidone bucato che fa da braciere, con la legna accanto
  const [x, , z] = FUOCO; M.ferro(.85, [.14, .10, .08]); M.tornio([[.31, -.05], [.32, .30], [.30, .32], [.32, .60], [.30, .62], [.31, .92], [.27, .90], [.26, .45], [.0003, .42]], 11, [x, 0, z], [0, 1, 0]); M.mat([.9, .22, .03], .9, 0, 0, TIPO.GOMMA); for (const a of [.4, 1.5, 2.6, 3.7, 5.2]) { const n = [Math.cos(a), 0, Math.sin(a)], t = [-n[2], 0, n[0]], P = (u, v) => V.add(V.add([x, .22 + v, z], n, .325), t, u); M.poli([P(-.05, -.05), P(.05, -.05), P(.05, .05), P(-.05, .05)], n); }
  for (const [a, b, c, d] of [[.8, .06, .3, .4], [1.1, .07, .25, .9], [.95, .17, .3, .2]]) { M.stoffa([.17, .115, .07]); trave(M, [[x + a, b, z + c], [x + a + .9 * Math.sin(d), b + .03, z + c - .9 * Math.cos(d)]], [0, 1, 0], tavola(.05, .07)); }
}

// ------------------------------------------------------------------ sabbia ammucchiata contro lo scafo
const piede = (lato, u, y = 0) => { let a = 1, b = 10; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (mondo(fianco(lato, u, m))[1] < y) a = m; else b = m; } return a; }; // quota di bordo a cui lo scafo passa per l'altezza y
const DUNE = [[1, -25.5, -6.3, 1.35, 4.2, 1.25], [1, 6.7, 26, 1.15, 4.0, .85], [-1, -26.5, 25, 1.9, 6.5, .9]]; // lato, da, a, altezza, larghezza, picco
/** Profilo del vento: ripida contro la lamiera, poi una lunga coda che muore sotto il terreno. t lungo lo scafo, s da 0 (nello spessore della lamiera) a 1 (punta) */
const duna = ([lato, a, b, alta, larga, picco], t) => { const u = mix(a, b, t), f = Math.pow(Math.sin(Math.PI * Math.pow(t, picco)), .85), h = alta * f * (.80 + .45 * rum(u * .17, lato * 5 + 2)), d = .5 + larga * (.30 + .70 * f) * (.92 + .35 * rum(u * .12 + 9, lato * 2)), v = piede(lato, u, h), q = mondo(fianco(lato, u, v, bozze(u, v) - .012)); return s => [q[0] + s * d * .12, h * Math.pow(1 - s, 1.75) * (1 + .10 * rum(u * .6, s * 3) * s) - .05 - .05 * s, q[2] + lato * d * s]; };
function sabbia(M) {
  for (const D of DUNE) { M.mat([.56, .195, .05], .97, 0, 0, TIPO.GOMMA); const n = Math.round((D[2] - D[1]) / 1.6), k = [0, .05, .14, .28, .46, .68, 1]; M.griglia((i, j) => duna(D, i / n)(k[j]), n, k.length - 1, { gira: D[0] > 0 }); }
  // un po' di sabbia anche negli angoli della stiva
  for (const [x, z, rx, rz, h] of [[-10.6, -5.4, 3.6, 2.6, .55], [10.2, -6.2, 4.2, 2.2, .7]]) { M.mat([.56, .195, .05], .97, 0, 0, TIPO.GOMMA); M.griglia((i, j) => { const a = i / 12 * 6.28318, k = j / 3, q = 1 + .22 * rum(Math.cos(a) * 1.2 + x, Math.sin(a) * 1.2); return [x + Math.cos(a) * rx * k * q, h * (1 - k * k) * (1 - .3 * k) - .05 * k, z + Math.sin(a) * rz * k * q]; }, 12, 3, { chiusa: true, gira: true }); }
}

// ------------------------------------------------------------------ blocchi solidi: seguono la lamiera, lasciano aperto lo squarcio e chiuso il resto
function gusci() {
  const G = [], f = (l, u, v, s = 0) => mondo(fianco(l, u, v, s)), sez = (u, V0, l = [1, -1]) => l.flatMap(k => V0.map(v => f(k, u, v)));
  G.push([...sez(-12.4, [1.2, 7, 12.6]), ...sez(-21, [1.2, 7, 12.6])], [...sez(-21, [1.2, 6.5, 12.6]), ...sez(-24.6, [1.2, 6.5, 12.6])], [...sez(-24.4, [6.6, 8.6, 12.4]), ...sez(-29.6, [8.4, 12.4])]);   // poppa
  G.push([...sez(12.8, [1.2, 7, 12.8]), ...sez(20, [1.2, 7, 14.6])], [...sez(20, [1.2, 7, 14.6]), ...sez(26, [1.2, 7, 14.6])], [...sez(26, [1.2, 7, 14.6]), ...sez(29.6, [3, 7, 14.6])]);               // prua
  const muro = (l, a, b, h) => G.push([a, b].flatMap((u, i) => h[i].flatMap(v => [f(l, u, v), f(l, u, v, -.40)])));
  muro(-1, -12.5, 0, [[.5, 12.8], [.5, 12.8]]); muro(-1, 0, 12.8, [[.5, 12.8], [.5, 12.8]]);                                                       // fianco dietro
  muro(1, -12.5, -6.2, [[2, 7], [2, 7]]); muro(1, -12.5, -5.2, [[7, 12.8], [7, 12.8]]); muro(1, 6.3, 12.8, [[2, 7], [2, 7]]); muro(1, 5.6, 12.8, [[7, 12.8], [7, 12.8]]); muro(1, -5.2, 2, [[10.6, 12.8], [11.2, 12.8]]); muro(1, 2.9, 5.6, [[11, 12.8], [10.2, 12.8]]);
  const scat = (c, m, rot) => { const R = rot || (p => p); G.push([-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => V.add(c, R([x * m[0], y * m[1], z * m[2]])))))); };
  scat([-10.0, 1.0, -4.4], [1.5, 1.0, 1.25]); scat([-9.35, 2.45, -4.45], [.75, .55, .85], ruota(0, .5, 0)); scat([-11, .75, -2.6], [.75, .75, .75], ruota(0, -.3, 0)); scat([10.4, 1.1, -4.2], [1.15, 1.6, .9], ruota(0, -.1, 0)); scat([9.8, .55, -1.6], [.55, .55, .55], ruota(0, .7, 0)); // casse
  scat([-10.3, .44, -.2], [.65, .44, .75]); scat([10.9, .3, .9], [.32, .3, .48]); scat([FUOCO[0], .45, FUOCO[2]], [.30, .47, .30]); // bidoni e braciere
  scat([-9.3, .62, 7.3], [.70, .62, .70], ruota(.12, .6, .10)); scat([-10.9, .44, 8.5], [.60, .5, .55], ruota(1.45, .2, .2)); scat([-7.9, .29, 9.0], [.44, .29, .3], ruota(0, -.5, 0)); scat([10.4, .85, 8.3], [2.4, .18, 1.35], ruota(.62, -.35, .16)); // rottami fuori
  const s = mondo([-20.6, 11, 6.7]); scat([s[0], s[1] - .6, s[2] + .1], [1.0, 2.9, .75]); const e = mondo([-25.7, 4.3, 0]), t = mondo([-27.6, 3.9, .12]); scat([e[0], e[1] + .3, e[2]], [.6, 1.5, 1.5]); scat(t, [1.0, 2.6, .25], R);          // scialuppa, elica, timone
  const o = mondo(fianco(1, 24.4, 11.2, .1)); G.push([0, 1].flatMap(k => [-.2, .2].flatMap(x => [-.2, .2].map(z => [o[0] + x + .05, k ? 11 : -.5, o[2] + z + .75])))); scat([o[0] - 3.4, .3, o[2] + 7.2], [.85, .28, 1.6], ruota(.1, .15, .25));    // catena e ancora
  // dune: due cunei per tratto, solo la parte alta (la coda bassa si attraversa affondando)
  for (const [l, a, b, h, larga, pk] of DUNE) for (let k = 0; k < 4; k++) { const P = []; for (const t of [mix(.06, .94, k / 4), mix(.06, .94, (k + 1) / 4)]) { const q = duna([l, a, b, h, larga, pk], t); for (const [s0, giu] of [[.02, 0], [.28, 0], [.66, 0], [.02, 1]]) { const p = q(s0); P.push(giu ? [p[0], -.4, p[2]] : p); } } G.push(P); }
  return G;
}

export default {
  id: 'nave', raggio: 45, basso: [.7, -.25],
  corpo() {
    const M = new Modello(), r = caso(31), acciaio = (k = 1) => M.mat([.13 * k, .085 * k, .06 * k], .82, .5, .95, TIPO.FERRO);
    M.con(POSA, R, 1, () => { fasciame(M, r, acciaio); costole(M, acciaio); ponte(M, r, acciaio); castelloPrua(M, r, acciaio); casseretto(M, r, acciaio); fumaiolo(M); gru(M, acciaio); poppaSotto(M, acciaio); nome(M); });
    fuoriBordo(M, r, acciaio); carico(M, r, acciaio); rottami(M, r, acciaio); sabbia(M);
    return M.fine();
  },
  gusci: gusci(),
  fuochi: [{ p: [FUOCO[0], .92, FUOCO[2]], r: .26, l: 1.0 }],
};
