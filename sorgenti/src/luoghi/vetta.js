// La cima della montagna: un'antenna storta con in cima una testa di capra di lamiera dagli occhi in fiamme, ometti di pietra, teschi, stracci al vento
// e la tettoia di chi sta in ascolto alla radio. In mezzo, dentro il cerchio di sassi, aspetta lo Stambecco. La strada arriva da +Z.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { foglio, grecata, trave, asta, fune, dadi, bidone, sasso, cornoLamiera, blocco, tronco } from './distributore.js';
import { corta, parete, pietra } from './cava.js';
import { cranio, straccio } from './oggetti.js';

const TAU = 6.28318, PIETRA = [.30, .172, .108], LEGNO = [.19, .125, .078], ROSSO = [.205, .034, .022], CREMA = [.42, .345, .235], BLU = [.06, .125, .165];
const legno = (M, k = 1) => M.mat(V.per(LEGNO, k), .92, 0, 0, TIPO.OSSO), pietre = (M, k = 1) => M.mat(V.per(PIETRA, k), .95, 0, 0, TIPO.OSSO), scuro = M => M.mat([.03, .025, .02], .95, 0, 0, TIPO.OSSO), stoffa = k => [ROSSO, CREMA, BLU, ROSSO, CREMA][k % 5];
const attorno = (gradi, r, y = 0) => [Math.sin(gradi * .0174533) * r, y, Math.cos(gradi * .0174533) * r]; // 0 = da dove arriva la strada, positivo verso +X

// ------------------------------------------------------------------ antenna: traliccio alto 22 metri, piegato a due terzi
const BASE = [-6.8, 0, -7.2], PIEGA = 14.4, PASSO = 1.2, N = 18;
const asse = y => { const e = Math.max(0, y - PIEGA); return [BASE[0] + .050 * y + .40 * e, y - .10 * e, BASE[2] + .018 * y + .22 * e]; }, lato = y => y < PIEGA ? mix(1.05, .44, lim(y / PIEGA, 0, 1)) : mix(.44, .20, (y - PIEGA) / (22 - PIEGA));
const spigolo = (y, i) => { const w = lato(y), c = asse(y), [x, z] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i & 3]; return [c[0] + x * w, c[1], c[2] + z * w]; };
function antenna(M) {
  const tinta = k => k % 6 < 3 ? M.vernice([.30, .055, .032], .52) : M.vernice([.52, .47, .38], .50), via = new Set(['4/1', '9/2', '12/0', '13/3', '15/1']);
  for (let i = 0; i < 4; i++) { tinta(0); trave(M, spigolo(-1.5, i), spigolo(0, i), .15, .15, [0, 0, 1], false); }
  for (let k = 0; k < N; k++) { const a = k * PASSO, b = a + PASSO, w = k < 12 ? .13 : .095; tinta(k); for (let i = 0; i < 4; i++) { trave(M, spigolo(a, i), spigolo(b, i), w, w, [0, 0, 1], k === N - 1); if (!via.has(`${k}/${i}`)) asta(M, ...((k + i) % 2 ? corta(spigolo(a, i), spigolo(b, i + 1), .08) : corta(spigolo(a, i + 1), spigolo(b, i), .08)), .036); if (k) asta(M, ...corta(spigolo(a, i), spigolo(a, i + 1), .07), .034); } }
  pietre(M, 1.3); for (let i = 0; i < 4; i++) { const p = spigolo(0, i); M.scatola([p[0], -.18, p[2]], [.42, .46, .42], .05); }
  // scaletta fino alla piega, con qualche piolo in meno
  M.ferro(.7, [.22, .17, .14]); const s = (y, x) => { const c = asse(y); return [c[0] + x, c[1], c[2] + lato(y) + .12]; }; for (const x of [-.22, .22]) for (let k = 0; k < 3; k++) asta(M, s(k * 4.5, x), s(k * 4.5 + 4.5, x), .030, 3); for (let k = 1; k < 34; k++) if (k % 11 !== 5 && k % 13 !== 8) asta(M, s(k * .4, -.22), s(k * .4, .22), .022, 3);
  // antenne a pettine in cima, una pende, e la luce rossa spenta
  const cima = asse(22), pettine = (o, d, l, n, su) => { const t = V.n(d), u = V.n(V.x(su, t)); M.ferro(.45, [.40, .40, .39]); asta(M, V.add(o, t, -.4), V.add(o, t, l), .036); for (let k = 0; k <= n; k++) { const p = V.add(o, t, l * k / n), w = mix(.85, .48, k / n); asta(M, V.add(p, u, -w), V.add(p, u, w), .026, 3); } };
  pettine(asse(20.6), [.55, .12, .8], 3.0, 6, [0, 1, 0]); pettine(asse(18.4), [-.75, -.55, .4], 2.6, 5, [.2, 1, .3]); M.ferro(.5, [.36, .35, .33]); asta(M, cima, V.add(cima, [.9, 3.2, .4]), .040); asta(M, V.add(cima, [.3, 0, -.1]), V.add(cima, [.35, 2.0, -.4]), .030); M.vernice([.30, .03, .02], .1, .2); M.tornio([[.14, 0], [.17, .10], [.15, .26], [.0004, .34]], 9, V.add(cima, [-.12, .02, .1]), [0, 1, 0]);
  // tiranti: tre livelli, uno è spezzato e sbatte contro la montagna
  M.ferro(.75, [.12, .105, .095]); const A = [[-15.2, -.1, 2.2], [-9.6, -.1, -16.0], [3.6, -.1, -14.6]]; for (const [y, L] of [[13.8, [0, 1, 2]], [7.2, [0, 2]]]) for (const k of L) fune(M, spigolo(y, [1, 2, 3][k]), V.add(A[k], [0, .35, 0]), .35, .032, 5);
  M.tubo(morbida([spigolo(7.2, 2), [-9.4, 3.2, -9.6], [-10.0, .08, -11.4], [-11.6, .05, -12.0], [-12.0, .06, -10.6], [-13.4, .05, -10.2]], 3), .032, 4, { aperto: true }); for (const a of A) { pietre(M, 1.25); M.scatola(V.add(a, [0, -.05, 0]), [.38, .34, .38], .05, ruota(0, a[0], 0)); M.ferro(.6); M.tornio([[.14, -.03], [.17, 0], [.14, .03], [.10, 0]], 8, V.add(a, [0, .38, 0]), V.n([a[2], 0, -a[0]])); }
  // stracci annodati ai tiranti, casse che gracchiavano
  for (let k = 0; k < 9; k++) { const t = .22 + .075 * k, p = V.mix(spigolo(13.8, 1), V.add(A[0], [0, .35, 0]), t); straccio(M, [p[0], p[1] - 4 * .35 * t * (1 - t), p[2]], V.n(V.sub(A[0], spigolo(13.8, 1))), [-.45, -.55, -.7], .34, .75 + .3 * Math.sin(k * 2.3), stoffa(k), k + 3); }
  for (const [y, d] of [[5.6, [.75, .05, .66]], [5.2, [-.6, -.1, .8]]]) { const o = V.add(asse(y), d, lato(y) + .1); M.vernice([.33, .33, .27], .5, .5); M.tornio([[.06, 0], [.08, .22], [.16, .46], [.34, .66], [.36, .66], [.33, .62], [.10, .30], [.0004, .28]], 11, o, V.n(d)); }
}
/** Specchio parabolico: c fondo, d dove guarda, r raggio; strappo(a, q) < 0 dove manca la rete */
function parabola(M, c, d, r, strappo, seme) {
  const n = V.n(d), u = V.n(V.x([0, 1, 0], n)), v = V.x(n, u), P = (a, q, h = 0) => V.add(V.add(V.add(c, u, Math.cos(a) * q * r), v, Math.sin(a) * q * r), n, .34 * r * q * q + h + .07 * r * rum(Math.cos(a) * 2 + seme, Math.sin(a) * 2) * q * q);
  M.vernice([.50, .46, .38], .42, .5); foglio(M, (i, j) => P(i / 20 * TAU, [.10, .40, .72, 1][j]), 20, 3, { chiusa: true, gira: true, sp: .03, buco: (i, j) => strappo(i / 20 * TAU, [.10, .40, .72, 1][j]), retro: M => M.ferro(.8, [.20, .17, .15]) });
  M.ferro(.8, [.20, .16, .13]); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .2; asta(M, P(a, .05, -.12), P(a, .97, -.05), .036, 3); } M.tornio([[.30 * r, -.10], [.30 * r, .02], [.20 * r, .06]], 9, V.add(c, n, -.16), n); for (const k of [0, 1, 2]) { const a = k * 2.094 + .5; if (k !== 1) asta(M, P(a, .78), V.add(c, n, r * .82), .032, 3); else asta(M, P(a, .78), V.add(P(a, 1.0), [.1, -.8, .3]), .032, 3); } M.vernice([.33, .32, .27], .4, .5); M.tornio([[.10 * r, 0], [.12 * r, .20 * r], [.05 * r, .26 * r], [.0004, .26 * r]], 8, V.add(c, n, r * .74), n);
}
function parabole(M) {
  const c = V.add(asse(9.7), [.45, 0, 1.55]); parabola(M, c, [.42, -.30, .86], 1.95, (a, q) => q < .25 ? .3 : Math.min(1, Math.abs(a - 5.1) * 1.4 - (.62 * q + .12 * Math.sin(q * 9)), Math.hypot((a - 1.9) * q * 1.6, q - .62) - .19), 2); M.ferro(.7, [.22, .17, .14]); for (const x of [-.4, .4]) asta(M, V.add(asse(9.7), [x, .6, .55]), V.add(c, [x * .3, .1, -.15]), .06, 5); asta(M, V.add(asse(8.6), [0, 0, .7]), V.add(c, [0, -.3, -.2]), .055, 5);
  parabola(M, [-13.2, .62, 5.9], [.62, .60, .30], 1.35, (a, q) => q < .25 ? .3 : Math.abs(a - 3.6) * 1.6 - .45 * q, 7); // quella caduta
}
// ------------------------------------------------------------------ testa di capra: lamiere saldate a spigoli vivi, corna a sciabola come quelle dello stambecco
const TESTA = V.add(asse(14.9), [.10, .1, .70]), GIRO = ruota(.20, .34, 0), GRANDE = 1.80, OCCHI = [1, -1].map(s => V.add(GIRO(V.per([s * .52, .24, .98], GRANDE)), TESTA));
function capra(M) {
  M.con(TESTA, GIRO, GRANDE, () => {
    const K = [[-.10, .34, .40, -.18], [.32, .52, .56, -.40], [.78, .60, .55, -.50], [1.18, .42, .36, -.52], [1.72, .30, .16, -.48], [2.10, .25, .02, -.46], [2.22, .13, -.10, -.38]], anello = ([z, w, a, b]) => [[w * .42, a], [w, a * .55 + b * .1], [w * .86, b * .55], [w * .36, b], [-w * .36, b], [-w * .86, b * .55], [-w, a * .55 + b * .1], [-w * .42, a]].map(([x, y]) => [x, y, z]), A = K.map(anello), r = caso(9);
    for (let k = 0; k + 1 < A.length; k++) for (let j = 0; j < 8; j++) { if (k === 2 && (j === 0 || j === 6)) continue; const q = [A[k][j], A[k][(j + 1) % 8], A[k + 1][(j + 1) % 8], A[k + 1][j]], m = V.per(q.reduce((a, b) => V.add(a, b)), .25), n = V.n(V.x(V.sub(q[1], q[0]), V.sub(q[3], q[0]))), f = V.p(n, [m[0], m[1] - .02, 0]) < 0 ? V.per(n, -1) : n; M.vernice(V.per(j > 1 && j < 5 ? [.24, .19, .14] : [.50, .44, .33], .78 + .4 * r()), .34 + .3 * r(), .5); const o = q.map(p => V.add(V.mix(m, p, .965), f, .018 * r())); M.poli(o, f); }
    scuro(M); for (let k = 0; k + 1 < A.length; k++) for (let j = 0; j < 8; j++) { const q = [A[k][j], A[k][(j + 1) % 8], A[k + 1][(j + 1) % 8], A[k + 1][j]].map(p => [p[0] * .955, p[1] * .955 - .004, p[2]]), m = V.per(q.reduce((a, b) => V.add(a, b)), .25), n = V.x(V.sub(q[1], q[0]), V.sub(q[3], q[0])); if (!(k === 2 && (j === 0 || j === 6))) M.poli(q, V.p(n, [m[0], m[1], 0]) < 0 ? V.per(n, -1) : n); }
    M.vernice([.46, .40, .30], .4); M.poli(A[0], [0, 0, -1]); M.poli(A[A.length - 1], [0, 0, 1]);
    M.ambo(() => { // orbite a imbuto, sopracciglia, orecchie, narici
      M.ferro(.8, [.13, .10, .08]); M.tornio([[.30, .05], [.27, .06], [.20, -.14], [.0004, -.16]], 8, [.49, .20, .98], V.n([.85, .38, .22])); M.vernice([.24, .19, .14], .5); trave(M, [.60, .30, .70], [.40, .48, 1.30], .17, .07, [.6, .8, 0]); M.vernice([.50, .44, .33], .5); M.poli([[.52, .34, .30], [1.24, .16, .06], [1.30, .02, .20], [.56, .06, .52]], [.2, .5, .8]); M.poli([[.52, .33, .29], [1.24, .15, .05], [1.30, .01, .19], [.56, .05, .51]], [-.2, -.5, -.8]);
      scuro(M); M.poli([[.10, -.06, 2.235], [.045, -.19, 2.238], [.035, -.12, 2.238]], [0, 0, 1]); M.ferro(.6); dadi(M, [.60, .10, .40], [.47, .06, 1.12], 4, [1, .2, .1], .030);
      M.vernice([.46, .39, .27], .38, .55); cornoLamiera(M, [[.27, .50, .42], [.42, 1.05, .30], [.62, 1.75, -.10], [.84, 2.30, -.85], [1.00, 2.42, -1.75], [1.10, 2.10, -2.55], [1.14, 1.55, -3.05]], .235, 11, 8, 1.15);
    });
    M.vernice([.40, .34, .25], .6); M.poli([[.10, -.50, 1.7], [-.10, -.50, 1.7], [-.05, -1.15, 1.55], [.05, -1.15, 1.55]], [0, .1, 1]); M.poli([[.10, -.50, 1.69], [-.10, -.50, 1.69], [-.05, -1.15, 1.54], [.05, -1.15, 1.54]], [0, -.1, -1]); // barba
    M.ferro(.7, [.2, .15, .12]); for (const [a, b] of [[[.3, .1, 0], [.35, .3, -.8]], [[-.3, .1, 0], [-.35, .3, -.8]], [[0, -.3, .3], [0, -.7, -.7]]]) asta(M, a, b, .05, 5);
  });
}
// ------------------------------------------------------------------ cerchio di ometti di pietra e pali
const OMETTI = [[56, 11.6, 1.0], [103, 12.6, .85], [177, 12.4, 1.45], [-56, 11.6, 1.05], [-104, 12.8, .9]], PALI = [[30, 13.4, 5.2], [-30, 13.4, 5.2], [80, 11.9, 4.0], [-80, 11.9, 4.0], [152, 12.6, 4.3]];
function ometto(M, [g, r, h], seme) {
  const rd = caso(seme * 71 + 3), [x, , z] = attorno(g, r), n = Math.round(6 + h * 2.5); let y = -.10; for (let k = 0; k < n; k++) { const t = k / (n - 1), a = mix(.92, .24, t ** .8) * (.75 + .25 * h), s = mix(.52, .28, t) * (.8 + .4 * rd()); pietre(M, .80 + .5 * rd()); pietra(M, [x + (rd() - .5) * .16, y + a * s * .5, z + (rd() - .5) * .16], a, seme * 40 + k, [1.05, s, 1], { sotto: true, n: 5 }); y += a * s * 1.12; }
  if (h > .95) { cranio(M, [x, y + .16, z - .10], ruota(.35, Math.atan2(-x, -z), 0), .62); M.con([x, y + .16, z - .10], ruota(.35, Math.atan2(-x, -z), 0), 1, () => M.ambo(() => corna(M, .11, .10, .62, .75))); }
}
/** Corna di stambecco: dritte in su e poi indietro. Attaccate a [x, y] dietro un muso che guarda +Z. */
function corna(M, x, y, k, lungo = 1) { const l = lungo; M.osso([.46, .38, .27]); M.corno([[x, y, .10], [x * 1.5, y + .30 * l, .06], [x * 2.3, y + .72 * l, -.12 * l], [x * 3.2, y + 1.02 * l, -.52 * l], [x * 3.8, y + 1.05 * l, -.95 * l]].map(p => p), .085 * (k + .5), { seg: 6, anelli: 6, passi: 3, rilievo: .22 }); }
function palo(M, [g, r, h], seme) {
  const [x, , z] = attorno(g, r), rd = caso(seme * 13 + 5), a = Math.atan2(-x, -z), storto = [(rd() - .5) * .5, (rd() - .5) * .5]; M.con([x, 0, z], ruota(0, a, 0), 1, () => {
    const c = y => [storto[0] * (y / h) ** 1.5, y, storto[1] * (y / h) ** 1.5]; legno(M, .8 + .4 * rd()); M.tubo([c(0).map((q, i) => i === 1 ? -1.4 : q), c(h * .3), c(h * .65), c(h)], t => .125 - .045 * t, 6); M.ferro(.6, [.10, .09, .08]); for (const y of [h * .60, h * .64, h - .62]) M.tornio([[.125, -.02], [.125, .02]], 7, c(y), V.n([.1, 1, .2]));
    const t = c(h - .42); cranio(M, [t[0], t[1], t[2] + .02], ruota(.55, 0, 0), .72); M.con(t, ruota(.12, 0, 0), 1, () => M.ambo(() => corna(M, .13, .12, 1, h > 5 ? 1.5 : 1.05))); legno(M, .7); const b = c(h * .62); trave(M, V.add(b, [-.75, .06, .10]), V.add(b, [.75, -.04, .10]), .085, .085); M.cromo(.65); M.tornio([[.19, 0], [.18, .03], [.09, .045], [.0004, .025]], 11, V.add(c(h * .45), [0, 0, .11]), [0, 0, 1]);
    M.ambo(s => { M.ferro(.8, [.14, .11, .09]); const p = V.add(b, [.62, 0, .10]); asta(M, p, V.add(p, [0, -.55, 0]), .014, 3); cranioPiccolo(M, V.add(p, [0, -.70, 0]), s); }); straccio(M, V.add(b, [-.42, 0, .10]), [1, 0, 0], [-.25, -.80, .35], .34, 1.25, stoffa(seme), seme); straccio(M, V.add(b, [.36, 0, .10]), [1, 0, 0], [-.15, -.85, .3], .26, .95, stoffa(seme + 1), seme + 5); straccio(M, c(h - .04), [0, 1, 0], V.n([.5, .05, -.6]), .34, 1.5, ROSSO, seme + 9);
  });
}
const cranioPiccolo = (M, p, s) => { M.osso([.52, .44, .32]); M.tornio([[.0004, -.14], [.05, -.12], [.07, -.02], [.085, .07], [.05, .13], [.0004, .14]], 7, p, V.n([.1 * s, 1, .15])); };
const inCima = ([g, r, h], y = h * .80) => attorno(g, r, y);
/** Corda con gli stracci: n strisce appese fra a e b */
function festone(M, a, b, cala, n, seme) { M.ferro(.6, [.16, .13, .10]); fune(M, a, b, cala, .030, 7); const u = V.n(V.sub(b, a)); for (let k = 0; k < n; k++) { const t = (k + .7) / (n + .4), p = V.add(V.mix(a, b, t), [0, -4 * cala * t * (1 - t), 0]); straccio(M, p, u, V.n([-.40, -.80, -.42]), .30, .55 + .35 * Math.abs(Math.sin(k * 1.9 + seme)), stoffa(k * 2 + seme), k + seme); } }
function cerchio(M) {
  OMETTI.forEach((o, k) => ometto(M, o, k + 1)); PALI.forEach((p, k) => palo(M, p, k + 2)); festone(M, inCima(PALI[0]), inCima(PALI[2]), .55, 8, 1); festone(M, inCima(PALI[1]), inCima(PALI[3]), .5, 8, 4); festone(M, inCima(PALI[3]), V.add(asse(4.2), [-.6, 0, .7]), .45, 6, 2); festone(M, V.add(asse(12.2), [.4, 0, .5]), inCima(PALI[1], 4.9), 1.1, 13, 3); festone(M, V.add(asse(12.2), [.5, 0, .4]), inCima(PALI[0], 4.9), 1.3, 15, 6);
  const r = caso(44); for (let k = 0; k < 19; k++) { const g = 44 + k * 15.1; pietre(M, .85 + .4 * r()); sasso(M, attorno(g + 4 * r(), 5.75 + .3 * r(), .05), .24 + .15 * r(), k + 60, [1.15, .7, 1]); }
}
// ------------------------------------------------------------------ tettoia: qui qualcuno ascolta la radio
const TET = [8.7, 0, -8.4], TG = -.80;
function tettoia(M) {
  M.con(TET, ruota(0, TG, 0), 1, () => {
    const W = 2.7, D = 1.75, yT = (x, z) => mix(2.42, 3.25, (z + D) / (2 * D)) + .05 * Math.sin(x * 1.7), r = caso(6);
    legno(M, .9); for (const [x, z] of [[W, D], [-W, D], [W, -D], [-W, -D], [0, -D]]) trave(M, [x, -1.4, z], [x + .04 * z, yT(x, z) - .06, z], .16, .16, [0, 0, 1], false); for (const z of [D, -D]) trave(M, [-W - .3, yT(-W, z) - .10, z], [W + .3, yT(W, z) - .10, z], .13, .15); for (const x of [-W, 0, W]) trave(M, [x, yT(x, -D) - .03, -D - .25], [x, yT(x, D) - .03, D + .45], .10, .12);
    // lamiere del tetto: una si è alzata col vento
    for (const [x0, x1, col, su] of [[-3.05, -1.15, [.30, .27, .22], 0], [-1.25, .70, [.33, .11, .06], .03], [.62, 2.2, [.13, .20, .20], 0], [2.05, 3.10, [.30, .27, .22], .55]]) { M.vernice(col, .72, .6); const p = .30, nq = Math.floor((x1 - x0) / p) * 4; grecata(M, nq, () => [[-D - .35, D + .75]], (u, v, h) => { const x = x0 + u, z = v, e = Math.max(0, (x - x0) / (x1 - x0)) * su * sm(-.6, 2.2, z); return [x, yT(x, z) + .06 + .045 * h + e, z]; }, { onda: [[0, 0], [.32 * p, 0], [.5 * p, 1], [.82 * p, 1], [p, 0]], nv: 3, sotto: M => M.ferro(.95, [.12, .08, .055]), gira: true }); }
    for (const [x, z, s] of [[-2.3, .4, .24], [-.4, -1.1, .28], [1.3, .9, .22], [.2, 1.6, .2], [-1.6, -1.3, .21]]) { pietre(M, 1.1 * r() + .6); sasso(M, [x, yT(x, z) + .22, z], s, 80 + (x * 10 | 0), [1, .7, 1]); }
    // muretto a secco dietro e di fianco, lamiere sopra
    for (const [a, b, nn] of [[[-W, 0, -D - .1], [W, 0, -D - .1], 9], [[W + .1, 0, -D], [W + .1, 0, D * .55], 5]]) for (let f = 0; f < 3; f++) for (let k = 0; k < nn; k++) { const p = V.mix(a, b, (k + .5 + (f % 2) * .4) / (nn + .4)); pietre(M, .75 + .5 * r()); pietra(M, [p[0], .12 + f * .31, p[2]], .40, 300 + f * 40 + k + nn * 7, [1.05, .55, .72], { n: 3 }); }
    M.vernice([.24, .22, .19], .82, .6); parete(M, [W, 0, -D - .10], [-W, 0, -D - .10], .85, u => 2.38, [[1.2, 2.3, 1.45, 2.05]], { passo: .36, nv: 1 }); M.vernice([.36, .13, .07], .8, .6); parete(M, [W + .10, 0, 1.0], [W + .10, 0, -D], .85, u => mix(2.9, 2.45, u / 2.8), [], { passo: .36, nv: 1 }); M.ferro(1, [.10, .065, .045]); parete(M, [-W, 0, -D - .06], [W, 0, -D - .06], .85, u => 2.38, [[3.1, 4.2, 1.45, 2.05]], { passo: .36, nv: 1 }); parete(M, [W + .06, 0, -D], [W + .06, 0, 1.0], .85, u => mix(2.45, 2.9, u / 2.8), [], { passo: .36, nv: 1 });
    // banco con tre radio vecchie, cuffie, lampada, batterie, cassa per sedersi, branda
    legno(M, 1.15); trave(M, [-2.1, .84, -1.15], [1.5, .84, -1.15], .78, .06); for (const x of [-1.95, 1.35]) for (const z of [-1.45, -.86]) trave(M, [x, -.2, z], [x, .81, z], .08, .08, [0, 0, 1], false);
    for (const [x, w, h, col, g] of [[-1.50, .36, .24, [.085, .13, .10], .10], [-.45, .46, .30, [.22, .20, .165], -.04], [.72, .33, .20, [.23, .075, .035], -.16]]) M.con([x, .87, -1.22], ruota(0, g, 0), 1, () => { M.vernice(col, .22, .5); M.scatola([0, h, 0], [w, h, .22], .025); M.mat([.055, .05, .045], .6, .2, 0, TIPO.VERNICE); trave(M, [-w * .88, h, .225], [w * .88, h, .225], .012, h * 1.68, [0, 1, 0]); M.mat([.52, .44, .27], .35, 0, 0, TIPO.VERNICE); trave(M, [-w * .72, h * 1.38, .234], [w * .30, h * 1.38, .234], .012, h * .56, [0, 1, 0]); M.vernice([.46, .06, .03], .05, .4); trave(M, [-w * .20, h * 1.12, .243], [-w * .18, h * 1.64, .243], .008, .018, [0, 0, 1], false); M.cromo(.4); for (const [a, b, q] of [[-.62, .52, .050], [-.22, .52, .038], [.12, .52, .038], [.62, 1.34, .062], [.62, .60, .050]]) M.tornio([[q, 0], [q * .9, .045], [q * .5, .05], [.0004, .048]], 8, [w * a, h * b, .232], [0, 0, 1]); });
    M.gomma(.04); M.tubo(morbida([[-1.7, 1.0, -1.42], [-2.3, .5, -1.5], [-2.8, .10, -.8], [-4.4, .06, .6], [-7.2, .05, 2.2], [-9.4, .3, 4.0]], 3), .032, 4, { aperto: true }); M.mat([.05, .05, .05], .7, 0, 0, TIPO.GOMMA); for (let k = 0; k < 4; k++) M.scatola([-1.75 + k * .36, .17, -1.15], [.14, .17, .12], .02); M.cromo(.5); for (let k = 0; k < 4; k++) for (const s of [-.06, .06]) M.tornio([[.022, 0], [.022, .05], [.0004, .052]], 6, [-1.75 + k * .36 + s, .34, -1.15], [0, 1, 0]);
    legno(M, .8); M.scatola([-.5, .22, -.25], [.26, .22, .24], .02, ruota(0, .3, 0)); M.scatola([1.95, .26, .15], [.34, .26, .28], .02, ruota(0, -.2, 0)); M.stoffa([.20, .055, .035]); M.scatola([-.5, .47, -.25], [.25, .035, .23], .03, ruota(0, .3, 0)); M.ferro(.5); asta(M, [.4, yT(.4, .4) - .1, .4], [.4, 2.2, .4], .016, 3); M.vernice([.38, .09, .03], .4); M.tornio([[.05, .30], [.12, .24], [.12, .20], [.07, .16], [.07, .02], [.11, -.04], [.0004, -.05]], 9, [.4, 1.92, .4], [0, 1, 0]);
    M.vernice([.13, .22, .20], .55); bidone(M, [-2.25, .44, 1.0], [0, 1, 0], .29, .88, { seg: 10 }); M.tanica([-1.75, .22, 1.35], ruota(0, .7, 0)); M.stoffa([.30, .25, .17]); for (const s of [1, -1]) M.griglia((i, j) => { const u = i / 4, v = j / 5; return [-W - .02 + .10 * Math.sin(v * 5 + u) * v, mix(yT(-W, mix(-D, D, u)) - .12, 1.05 + .35 * Math.sin(u * 7), v), mix(-D, D * .7, u) + .06 * Math.sin(v * 4)]; }, 4, 5, { gira: s < 0 });
    M.osso(); M.ambo(() => M.corno([[.10, yT(0, D) + .02, D + .30], [.55, yT(0, D) + .12, D + .42], [.98, yT(0, D) + .50, D + .40], [1.10, yT(0, D) + 1.0, D + .20]], .085, { seg: 7, anelli: 7, passi: 3, rilievo: .16 })); cranio(M, [0, yT(0, D) - .02, D + .12], ruota(.45, 0, 0), .60);
  });
}
// ------------------------------------------------------------------ bracieri, segnale di fumo, massi
const BR = [[5.9, 9.0], [-5.9, 9.0]], SEG = [3.0, .95, -11.6], MASSI = [[-15.6, -8.2, 1.7], [-14.6, 8.6, 1.35], [14.8, 6.2, 1.5], [15.2, -3.6, 1.25], [7.2, -14.8, 1.6], [-3.4, -15.4, 1.8], [-16.8, -2.2, 1.0], [13.2, 9.6, .8], [-12.0, 10.8, .75], [12.9, -13.4, 1.1]];
function fuochi(M) {
  const brace = (x, y, z, r) => { M.mat([.55, .12, .02], .8, 0, 0, TIPO.GOMMA); M.poli(Array.from({ length: 8 }, (_, k) => [x + Math.cos(k / 8 * TAU) * r * .86, y, z - Math.sin(k / 8 * TAU) * r * .86]), [0, 1, 0]); legno(M, .35); for (let k = 0; k < 4; k++) { const a = k * 1.7 + x; asta(M, [x - Math.cos(a) * r * .7, y - .05, z - Math.sin(a) * r * .7], [x + Math.cos(a) * r * .75, y + .12 + .05 * k, z + Math.sin(a) * r * .75], .045, 4); } };
  for (const [x, z] of BR) { M.ferro(.9, [.15, .11, .085]); M.tornio([[.10, .52], [.36, .62], [.50, .86], [.53, .98], [.50, .98], [.40, .80], [.0004, .74]], 11, [x, 0, z], [0, 1, 0]); for (let k = 0; k < 3; k++) { const a = k * 2.094 + .4; M.tubo([[x + Math.cos(a) * .34, .86, z + Math.sin(a) * .34], [x + Math.cos(a) * .30, .45, z + Math.sin(a) * .30], [x + Math.cos(a) * .52, -.30, z + Math.sin(a) * .52]], .036, 5, { aperto: true }); M.osso([.46, .38, .27]); M.corno([[x + Math.cos(a + 1) * .48, .92, z + Math.sin(a + 1) * .48], [x + Math.cos(a + 1) * .74, 1.02, z + Math.sin(a + 1) * .74], [x + Math.cos(a + 1) * .80, 1.38, z + Math.sin(a + 1) * .80]], .06, { seg: 6, anelli: 4, passi: 2, rilievo: .1 }); M.ferro(.9, [.15, .11, .085]); } brace(x, .93, z, .47); }
  M.vernice(ROSSO, .8); bidone(M, [SEG[0], .44, SEG[2]], [0, 1, 0], .32, .88, { aperto: true, seg: 11 }); brace(SEG[0], .80, SEG[2], .30); legno(M, .7); for (let k = 0; k < 7; k++) trave(M, [SEG[0] + .95 + .13 * (k % 4), .08 + .15 * (k / 4 | 0), SEG[2] - .8], [SEG[0] + 1.0 + .13 * (k % 4), .08 + .15 * (k / 4 | 0), SEG[2] + .6], .12, .13);
  MASSI.forEach(([x, z, g], k) => { pietre(M, .72 + .1 * (k % 4)); pietra(M, [x, g * .20, z], g, 500 + k * 3, [1.15, .82, 1], { n: 9 }); if (g > 1.2) { pietre(M, .9); pietra(M, [x + g * .9, g * .1, z + g * .5], g * .45, 540 + k, [1.1, .8, 1]); } });
}
export const zone = { antenna, parabole, capra, cerchio, tettoia, fuochi };
const quiT = (x, y, z) => V.add(ruota(0, TG, 0)([x, y, z]), TET);
export default {
  id: 'vetta', raggio: 16,
  corpo() { const M = new Modello(); for (const z of Object.values(zone)) z(M); return M.fine(); },
  basso: [.9, 0],
  gusci: [
    [0, 13].flatMap(y => [0, 1, 2, 3].map(i => spigolo(y, i))), ...PALI.map(([g, r, h]) => tronco(attorno(g, r, -1), attorno(g, r, h), .15, .12, 5)), ...OMETTI.map(([g, r, h]) => tronco(attorno(g, r, -.3), attorno(g, r, 1.9 * h + .4), .85 * (.75 + .25 * h), .25, 6)), ...BR.map(([x, z]) => tronco([x, -.2, z], [x, 1.0, z], .45, .55, 6)), tronco([SEG[0], -.2, SEG[2]], [SEG[0], .9, SEG[2]], .33, .33, 6),
    ...MASSI.map(([x, z, g]) => tronco([x, -.3, z], [x, g * .74, z], g * .82, g * .52, 6)), ...[[2.7, 1.75], [-2.7, 1.75]].map(([x, z]) => tronco(quiT(x, -1, z), quiT(x, 3.2, z), .10, .10, 4)), [-2.8, 2.9].flatMap(x => [-2.05, -1.65].flatMap(z => [-.4, 2.4].map(y => quiT(x, y, z)))), [2.55, 2.95].flatMap(x => [-1.9, 1.0].flatMap(z => [-.4, 2.6].map(y => quiT(x, y, z)))), [-2.1, 1.5].flatMap(x => [-1.55, -.76].flatMap(z => [0, .87].map(y => quiT(x, y, z)))), tronco(quiT(-2.25, 0, 1.0), quiT(-2.25, .88, 1.0), .29, .29, 6), tronco([-13.2, -.2, 5.9], [-13.2, 1.3, 5.9], .9, 1.0, 6),
  ],
  fuochi: [...BR.map(([x, z]) => ({ p: [x, .96, z], r: .35, l: 1.4 })), ...OCCHI.map(p => ({ p, r: .24, l: 1.15 }))],
  segnale: SEG,
};
