// Le cose sparse lungo le strade: rampe da salto, carcasse, totem, cartelli, tralicci. Ogni forma si ripete più volte con tinte e pendenze diverse (vedi posti.js).
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { foglio, grecata, trave, asta, fune, dadi, pneumatico, bidone, sasso, ritaglio, scritta, blocco, tronco } from './distributore.js';

const LEGNO = [.17, .108, .064], CREMA = [.48, .42, .31], OSSO = [.55, .47, .36], TAU = 6.28318;
const legno = (M, k = 1) => M.mat(V.per(LEGNO, k), .92, 0, 0, TIPO.OSSO), scuro = M => M.mat([.035, .028, .022], .95, 0, 0, TIPO.OSSO), stoffa = (M, c) => M.stoffa(c, .95);
const tondo = (M, c, asse, r, h, seg = 10) => M.tornio([[r, -h], [r, h], [r * .55, h * 1.02], [.0004, h * .9]], seg, c, asse);
/** Striscia di stoffa strappata che sventola: p attacco, u verso della larghezza, d verso in cui la tira il vento */
export function straccio(M, p, u, d, larga, lunga, col, seme) {
  stoffa(M, col); for (const g of [false, true]) M.griglia((i, j) => { const t = j / 4, w = (i / 2 - .5) * larga * (1 - .45 * t * (.5 + rum(seme, i + 3))), o = .10 * lunga * Math.sin(t * 5 + seme * 2 + i * .6) * t; return [p[0] + u[0] * w + d[0] * lunga * t + u[2] * o, p[1] + u[1] * w + d[1] * lunga * t - .16 * lunga * t * t + (i === 1 ? 0 : .07 * lunga * t * rum(seme + i, 2)), p[2] + u[2] * w + d[2] * lunga * t - u[0] * o]; }, 2, 4, { gira: g });
}
/** Teschio con poche facce, il muso guarda +Z: c nuca, s lunghezza. op: colore; piccolo: ancora meno facce, per i mucchi */
export function cranio(M, c, rot, s, op = {}) {
  const T = (t, x) => { let i = 1; while (i < t.length - 1 && x > t[i][0]) i++; const a = t[i - 1], b = t[i]; return mix(a[1], b[1], sm(a[0], b[0], x)); }, lar = [[0, .01], [.06, .22], [.22, .29], [.36, .27], [.52, .17], [.72, .135], [.88, .15], [1, .01]], su = [[0, .01], [.06, .14], [.24, .22], [.40, .19], [.58, .12], [.82, .075], [1, .01]], giu = [[0, .01], [.08, .13], [.30, .16], [.55, .115], [.85, .09], [1, .01]], Z = op.piccolo ? [0, .10, .24, .36, .48, .66, .87, 1] : [0, .06, .15, .25, .33, .40, .48, .58, .70, .80, .88, .95, 1], G = op.piccolo ? 10 : 16;
  M.con(c, rot, s, () => { const em = M.mm, ec = M.col; M.osso(op.colore || OSSO, .65); M.griglia((i, j) => { const a = i / G * TAU, t = Z[j], x = Math.cos(a), y = Math.sin(a), oc = Math.exp(-(((t - .36) / .07) ** 2) - (((Math.atan2(y, Math.abs(x))) - .45) / .38) ** 2), na = y > .5 ? Math.exp(-(((t - .87) / .07) ** 2)) : 0, e = 1 - .50 * oc - .5 * na; return [Math.sign(x) * Math.abs(x) ** .85 * T(lar, t) * e, (y > 0 ? y * T(su, t) : y * T(giu, t)) * e, t]; }, G, Z.length - 1, { chiusa: true, colore: (i, j) => { const a = i / G * TAU, t = Z[j], y = Math.sin(a), b = Math.min(1, Math.exp(-(((t - .36) / .07) ** 2) - (((Math.atan2(y, Math.abs(Math.cos(a)))) - .45) / .38) ** 2) * 1.5 + (y > .5 ? Math.exp(-(((t - .87) / .07) ** 2)) * 1.3 : 0)); return V.mix(V.per(op.colore || OSSO, .9 + .14 * Math.sin(i * 2.1 + j)), [.04, .03, .022], b); } }); M.mm = em; M.col = ec; });
}

// ------------------------------------------------------------------ rampa da salto: tavole e lamiere su tubi, gomme e fusti sotto la testa
const RL = 4.5, RH = 1.7, RW = 2.8, LT = RW - .18, LP = RW + .12, profilo = z => RH * Math.pow(lim((z + RL) / (2 * RL), 0, 1), 1.45);
function rampa() {
  const M = new Modello(), r = caso(71), n = 24;
  for (let k = 0; k < n; k++) { // tavole di traverso, qualcuna sporge e qualcuna è spezzata
    const z0 = -RL + 2 * RL * k / n + .012, z1 = -RL + 2 * RL * (k + 1) / n - .012, a = RW + .02 + .16 * r(), b = k === 7 ? .95 : k === 15 ? 1.3 : RW + .02 + .16 * r(), c = mix(z0, z1, .5), i = Math.atan2(profilo(z1) - profilo(z0), z1 - z0), y = profilo(c) - .030; legno(M, .72 + .55 * r());
    M.con([0, y, c], ruota(-i, (r() - .5) * .012, 0), 1, () => trave(M, [a, 0, 0], [-b, 0, 0], (z1 - z0) / Math.cos(i), .05, [0, 1, 0]));
  }
  M.due(s => { // due corsie di lamiera, imbullonate, con le frecce dipinte
    for (let k = 0; k < 3; k++) { const z0 = -RL + 3 * k + .05, z1 = z0 + 3.02; M.vernice(k === 2 ? [.40, .075, .04] : k === 1 ? [.50, .33, .07] : [.21, .20, .18], .74 + .1 * r(), .55); foglio(M, (i, j) => { const z = mix(z0, Math.min(z1, RL + .06), j / 5), x = .62 + i * .68 + (s > 0 ? .04 : 0) * k; return [x, profilo(z) + .012 + .004 * k + .010 * Math.max(0, rum(x * 2 + k * 5, z * 1.7)), z]; }, 2, 5, { gira: true, sp: .012, nudo: true }); M.ferro(.6); for (const z of [z0 + .12, z1 - .2]) for (const x of [.74, 1.86]) dadi(M, [x, profilo(z) + .015, z], [x, profilo(z) + .015, z], 1, [0, 1, 0], .032); }
    M.vernice([.66, .60, .48], .12, .6); for (const zc of [.4, 2.1, 3.7]) for (const u of [1, -1]) { const p = (x, z) => [1.30 + x, profilo(z) + .030, z]; M.poli([p(u * .40, zc - .42), p(u * .40, zc - .18), p(0, zc + .30), p(0, zc + .06)], [0, 1, 0]); }
  });
  M.due(() => { // fianchi: traliccio di tubi sotto le tavole
    M.ferro(.85, [.17, .13, .10]); const Z = [-2.4, -.7, 1.0, 2.7, 4.35]; asta(M, [LT, .06, -2.6], [LT, .06, 4.45], .045, 5); for (let k = 1; k < 5; k++) trave(M, [LT, profilo(Z[k - 1]) - .11, Z[k - 1]], [LT, profilo(Z[k]) - .11, Z[k]], .10, .10, [0, 1, 0], false); Z.forEach((z, k) => { asta(M, [LT, -1.2, z], [LT, profilo(z) - .06, z], .05, 5); if (k) asta(M, [LT, .08, Z[k - 1]], [LT, profilo(z) - .12, z], .032); });
    trave(M, [LP, -1.2, 4.42], [LP, 3.3, 4.42], .13, .13); M.vernice([.50, .33, .07], .6, .5); trave(M, [LP, 2.1, 4.42], [LP, 2.5, 4.42], .15, .15, [0, 0, 1], false);
    M.osso([.50, .42, .31], .6); M.tubo(morbida([[LP, 3.22, 4.42], [LP + .32, 3.34, 4.44], [LP + .68, 3.62, 4.42], [LP + .74, 4.05, 4.34], [LP + .60, 4.40, 4.24]], 3), t => .085 * Math.pow(1 - t, .7) + .006, 7);
  });
  M.ferro(.85, [.17, .13, .10]); for (const z of [1.0, 2.7, 4.35]) trave(M, [LT, profilo(z) - .11, z], [-LT, profilo(z) - .11, z], .11, .11); asta(M, [LT, .08, 4.35], [-LT, profilo(4.35) - .16, 4.35], .035); asta(M, [-LT, .08, 4.35], [LT, profilo(4.35) - .16, 4.35], .035);
  for (const [x, z, k] of [[1.75, 3.55, 5], [-1.8, 3.5, 5], [-.1, 3.7, 2]]) for (let i = 0; i < k; i++) pneumatico(M, [x + .05 * Math.sin(i * 3 + x), .15 + i * .275, z + .05 * Math.cos(i * 2)], [0, 1, 0], .43, .137, { seg: 9, coperto: i < k - 1 });
  M.vernice([.13, .24, .22], .7, .5); bidone(M, [-.1, .98, 3.7], [0, 1, 0], .28, .84, { seg: 9 }); straccio(M, [LP + .06, 2.95, 4.42], [0, 1, 0], [.35, -.1, -.95], .34, .95, [.20, .034, .022], 1); straccio(M, [-LP - .06, 3.0, 4.42], [0, 1, 0], [-.2, -.2, -.95], .30, 1.1, [.20, .034, .022], 4);
  return M.fine();
}
const pezziRampa = Array.from({ length: 6 }, (_, k) => { const a = -RL + 1.5 * k, b = a + 1.5; return [RW, -RW].flatMap(x => [[x, -.8, a], [x, -.8, b], [x, profilo(a) + .012, a], [x, profilo(b) + .012, b]]); });

// ------------------------------------------------------------------ carcasse
/** Scocca di lamiera a sezioni lungo Z. K: z sezioni, W mezza larghezza, giu, cinta, alto (quote in funzione di z), tetto rapporto fra tetto e cintura, su altezza dei finestrini (0..1),
 *  fori finestrini e porte [z0, z1, j0, j1] a filo delle sezioni (j: 0 fondo, 3 cintura, 4 sopra il finestrino, 7 mezzeria, poi scende dall'altro lato), manca(z, j, x, y) < 0 dove c'è uno strappo */
function scocca(M, K, col, rug) {
  const sez = z => { const W = K.W(z), a = K.giu(z), b = K.cinta(z), t = Math.max(b + .004, K.alto(z)), w = W * K.tetto(z), e = mix(b, t, .90); return [[W * .92, a], [W * .985, a + .13 * (b - a)], [W, mix(a, b, .56)], [W * .965, b], [mix(W * .965, w, K.su) + .010, mix(b, e, K.su)], [w, e], [w * .80, t], [0, t + .018]]; };
  const F = K.fori.map(([a, b, c, d]) => { const i0 = K.z.indexOf(a), i1 = K.z.indexOf(b); if (i0 < 0 || i1 < 0) throw new Error(`foro fuori dalle sezioni: ${a} ${b}`); return [i0, i1, c, d]; }), fori = (i, j) => Math.min(9, ...F.map(([a, b, c, d]) => Math.max(a - i, i - b, c - j, j - d) * .3 - .012)), S = K.z.map(sez), nj = 14, P = (i, j) => { const q = S[i][j <= 7 ? j : 14 - j]; return [j <= 7 ? q[0] : -q[0], q[1], K.z[i]]; }, bozzo = p => { const q = .05 * rum(p[0] * 1.6 + K.seme, p[1] * 1.8 + p[2] * 1.3); return [p[0] + q * Math.sign(p[0]) * .8, p[1] + (p[1] > 1 ? -Math.abs(q) * .9 : 0), p[2]]; };
  M.vernice(col, rug, .7); foglio(M, (i, j) => bozzo(P(i, j)), K.z.length - 1, nj, { gira: true, sp: .03, buco: (i, j, p) => Math.min(fori(i, j), K.manca(K.z[i], j, p[0], p[1])), retro: M => M.ferro(1, [.09, .055, .038]) });
  return { cima: z => sez(z), chiudi: (i, n) => { const s = S[i], L = [...s.map(q => bozzo([q[0], q[1], K.z[i]])), ...s.slice(0, 7).reverse().map(q => bozzo([-q[0], q[1], K.z[i]]))]; M.poli(L, n); } };
}
const vano = (z, a, b, y, c, d, k = 1) => k * Math.max(a - z, z - b, c - y, y - d), arco = (z, y, zc, yc, r) => Math.hypot(z - zc, y - yc) - r;
function sediliNudi(M, x, y, z, k = 1) { M.ferro(.95, [.13, .10, .08]); M.con([x, y, z], ruota(0, 0, 0), k, () => { for (const u of [-.2, .2]) M.tubo([[u, 0, .24], [u, .02, -.20], [u, .62, -.36]], .022, 4, { aperto: true }); for (const t of [0, .5, 1]) asta(M, [-.2, .1 + .5 * t, -.22 - .13 * t], [.2, .1 + .5 * t, -.22 - .13 * t], .016); for (const t of [0, .5, 1]) asta(M, [-.2, .01, .22 - .4 * t], [.2, .01, .22 - .4 * t], .016); }); }
function relitto() { // berlina bruciata, senza ruote, seduta sulla sabbia
  const M = new Modello(), K = { seme: 3, su: .84, z: [-2.25, -2.16, -1.82, -1.72, -1.55, -1.38, -1.20, -1.04, -.92, -.62, -.36, -.10, 0, .16, .36, .60, .86, 1.0, 1.18, 1.36, 1.56, 1.74, 2.02, 2.16, 2.26], fori: [[-.62, -.10, 3, 4], [0, .60, 3, 4], [-.62, -.10, 10, 11], [0, .60, 10, 11], [.16, .86, 6, 8], [-1.38, -.92, 6, 8], [1.18, 2.02, 6, 8], [0, .86, 1, 3]], W: z => .87 * (1 - .13 * Math.abs(z / 2.26) ** 5), giu: z => .16 + .16 * sm(1.7, 2.26, Math.abs(z)), cinta: z => .80 - .05 * sm(1.2, 2.26, z) - .03 * sm(1.5, 2.26, -z), alto: z => z > .92 ? .86 - .10 * sm(1.2, 2.26, z) : z > .05 ? mix(1.36, .87, sm(.02, .95, z)) : z > -.72 ? 1.38 : z > -1.48 ? mix(.90, 1.36, sm(-1.50, -.70, z)) : .90 - .06 * sm(1.7, 2.26, -z), tetto: z => mix(.93, .76, sm(1.0, .1, z) * sm(-1.5, -.7, z)) };
  K.manca = (z, j, x, y) => Math.min(arco(z, y, 1.36, .24, .385), arco(z, y, -1.38, .24, .385));
  M.con([0, -.13, 0], ruota(.02, 0, .045), 1, () => {
    const s = scocca(M, K, [.10, .19, .20], .92); M.ferro(.95, [.12, .085, .06]); s.chiudi(K.z.length - 1, [0, 0, 1]); s.chiudi(0, [0, 0, -1]);
    scuro(M); M.poli([[.70, .52, 2.275], [-.70, .52, 2.275], [-.70, .70, 2.275], [.70, .70, 2.275]], [0, 0, 1]); M.ambo(() => M.poli([[.70, .54, -2.268], [.70, .70, -2.268], [.22, .70, -2.268], [.22, .54, -2.268]], [0, 0, -1])); M.poli([[.78, .22, 1.02], [-.78, .22, 1.02], [-.78, .22, -2.1], [.78, .22, -2.1]], [0, 1, 0]); M.ferro(1, [.10, .062, .044]); M.poli([[.80, .22, 1.06], [-.80, .22, 1.06], [-.78, .84, 1.02], [.78, .84, 1.02]], [0, 0, 1]); M.poli([[.80, .22, 1.02], [-.80, .22, 1.02], [-.78, .84, .98], [.78, .84, .98]], [0, 0, -1]);
    M.ferro(.9, [.16, .13, .11]); M.scatola([0, .47, 1.60], [.20, .16, .30], .03); M.ambo(() => M.scatola([.17, .62, 1.60], [.08, .07, .28], .025, ruota(0, 0, -.7))); tondo(M, [0, .74, 1.62], [0, 1, 0], .17, .03, 9); M.cromo(.8); trave(M, [.88, .36, 2.32], [-.80, .31, 2.36], .05, .13, [0, 1, 0]); trave(M, [.84, .40, -2.31], [-.70, .27, -2.34], .05, .12, [0, 1, 0]); M.ambo(() => { scuro(M); tondo(M, [.60, .60, 2.27], [0, 0, 1], .10, .012, 9); });
    M.ambo(() => sediliNudi(M, .36, .30, -.18)); M.ferro(.9); M.tubo(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * TAU, p = ruota(-.5, 0, 0)([Math.cos(a) * .19, Math.sin(a) * .19, 0]); return [.36 + p[0], .86 + p[1], .52 + p[2]]; }), .014, 4, { aperto: true }); asta(M, [.36, .86, .52], [.36, .62, .92], .02);
    M.vernice([.10, .19, .20], .9, .7); M.con([.90, .10, .60], ruota(0, .30, -1.38), 1, () => ritaglio(M, [[-.40, 0], [.42, 0], [.42, .56], [.36, .98], [-.10, 1.0], [-.40, .58]], .03, [0, 0, 0], [0, 0, 1], [0, 1, 0], { buchi: [[[-.30, .60], [.34, .60], [.30, .92], [-.06, .93]]] }));
  });
  return M.fine();
}
function furgone() { // furgone bombato, sventrato dietro
  const M = new Modello(), K = { seme: 9, su: .78, z: [-2.32, -2.26, -1.95, -1.80, -1.62, -1.40, -1.18, -1.0, -.86, -.40, .10, .22, .34, .72, .88, 1.02, 1.22, 1.40, 1.52, 1.66, 1.80, 2.02, 2.16, 2.24], fori: [[.34, .88, 3, 4], [.34, .88, 10, 11], [.88, 1.52, 6, 8], [-.86, .10, 10, 13]], W: z => .90 * (1 - .20 * sm(1.4, 2.24, z) - .05 * sm(2, 2.32, -z)), giu: z => .22 + .14 * sm(1.8, 2.24, z), cinta: z => 1.08 - .12 * sm(1.0, 2.24, z), alto: z => z > 1.60 ? mix(1.12, .92, sm(1.6, 2.24, z)) : z > .72 ? mix(1.98, 1.13, sm(.70, 1.62, z)) : 2.02 - .06 * sm(1.6, 2.32, -z), tetto: z => mix(.93, .84, sm(1.5, .7, z)) };
  K.manca = (z, j, x, y) => Math.min(arco(z, y, 1.40, .28, .40), arco(z, y, -1.40, .28, .40), x < 0 ? 9 : Math.hypot((z + .4) / 1.3, (y - 1.45) / .8) * .4 - .17);
  M.con([0, -.20, 0], ruota(-.03, 0, -.10), 1, () => {
    const s = scocca(M, K, [.33, .36, .33], .80); M.vernice([.33, .36, .33], .85, .7); s.chiudi(K.z.length - 1, [0, 0, 1]);
    M.vernice([.38, .10, .05], .7, .6); foglio(M, (i, j) => { const z = mix(-2.2, .28, i / 6), y = .62 + .20 * j; return [.915 + .008 * rum(z, y), y, z]; }, 6, 1, { sp: .008, nudo: true, buco: (i, j, p) => arco(p[2], p[1], -1.40, .28, .42), gira: true });
    scuro(M); M.poli([[.80, .28, .9], [-.80, .28, .9], [-.80, .28, -2.25], [.80, .28, -2.25]], [0, 1, 0]); M.ferro(1, [.11, .07, .05]); M.poli([[.82, .28, 1.2], [-.82, .28, 1.2], [-.80, 1.08, 1.5], [.80, 1.08, 1.5]], [0, .2, -1]); for (const z of [-2.0, -1.2, -.4]) { M.ambo(() => trave(M, [.74, .3, z], [.64, 1.84, z], .05, .05, [0, 0, 1], false)); trave(M, [.72, 1.92, z], [-.72, 1.92, z], .05, .05); }
    M.ambo(() => { M.cromo(.7); M.tornio([[.135, 0], [.15, .03], [.11, .045]], 10, [.52, .74, 2.235], [0, 0, 1]); scuro(M); tondo(M, [.52, .74, 2.235], [0, 0, 1], .115, .01, 9); sediliNudi(M, .38, .55, .55); }); M.cromo(.8); trave(M, [.80, .34, 2.36], [-.80, .37, 2.33], .05, .12);
    M.vernice([.33, .36, .33], .8, .7); M.con([-.86, .30, -2.32], ruota(0, -2.25, .06), 1, () => { ritaglio(M, [[0, 0], [.82, 0], [.82, 1.50], [.70, 1.62], [0, 1.62]], .035, [0, 0, 0], [1, 0, 0], [0, 1, 0], { buchi: [[[.16, .92], [.68, .92], [.68, 1.42], [.16, 1.42]]] }); }); M.con([.35, -.02, -3.25], ruota(-1.42, .5, 0), 1, () => ritaglio(M, [[0, 0], [.82, 0], [.82, 1.50], [.70, 1.62], [0, 1.62]], .035, [0, 0, 0], [1, 0, 0], [0, 1, 0], { buchi: [[[.16, .92], [.68, .92], [.68, 1.42], [.16, 1.42]]] }));
    legno(M, .9); M.scatola([.30, .48, -1.65], [.30, .19, .26], .02, ruota(0, .3, 0)); legno(M, 1.2); M.scatola([-.30, .42, -1.2], [.24, .13, .30], .02, ruota(0, -.5, 0));
  });
  pneumatico(M, [1.62, .12, 1.7], V.n([.1, 1, .12]), .40, .12, { seg: 12 });
  return M.fine();
}
function autobus() { // pullman tondo, coricato di lato contro la sabbia
  const L = 4.75, M = new Modello(), VAN = [-3.85, -2.75, -1.65, -.55, .55, 1.65, 2.75], K = { seme: 15, su: .70, z: [-L, -4.62, -4.30, -3.06, -2.30, 2.24, 3.22, ...VAN.flatMap((v, k) => k < 6 ? [v, v + .92, v + 1.01] : [v, v + .92]), 3.78, 4.30, 4.62, L].sort((a, b) => a - b), fori: [...VAN.flatMap(v => [[v, v + .92, 3, 4], [v, v + .92, 10, 11]]), [3.78, 4.30, 10, 13]], W: z => 1.22 * (1 - .16 * sm(4.0, L + .05, Math.abs(z))), giu: z => .42 + .10 * sm(4.1, L, Math.abs(z)), cinta: z => 1.48, alto: z => 2.78 - .34 * sm(3.9, L + .05, Math.abs(z)) ** 1.5, tetto: () => .86 };
  K.manca = (z, j, x, y) => Math.min(arco(z, y, 2.75, .46, .54), arco(z, y, -2.55, .46, .54), Math.hypot((z + 1.1) / 1.5, (x - .2) / .9) - .55 + (y < 2.6 ? 9 : 0));
  M.con([.25, -.42, 0], ruota(.035, 0, .33), 1, () => {
    const s = scocca(M, K, [.50, .40, .24], .62); void s;
    M.ambo(s => { M.vernice([.09, .20, .235], .6, .5); foglio(M, (i, j) => { const z = mix(-4.35, 4.35, i / 14), y = .86 + .30 * j; return [1.222 * (1 - .16 * sm(4.0, L + .05, Math.abs(z))) + .012, y, z]; }, 14, 1, { sp: .008, nudo: true, gira: true, buco: (i, j, p) => Math.min(arco(p[2], p[1], 2.75, .46, .57), arco(p[2], p[1], -2.55, .46, .57), s < 0 ? vano(p[2], 3.76, 4.32, p[1], .4, 2.4) : 9) }); M.cromo(.75); for (const y of [.84, 1.19]) M.tubo([-4.3, -2, 0, 2, 3.55].map(z => [1.245 * (1 - .16 * sm(4.0, L + .05, Math.abs(z))), y, z]), .018, 4, { aperto: true }); });
    // muso e coda bombati, con i vetri rotti
    for (const f of [1, -1]) { const X = 1.03, yc = 1.50, H = 1.02; M.vernice(f > 0 ? [.50, .40, .24] : [.09, .20, .235], .65, .55); foglio(M, (i, j) => { const u = i / 8 * 2 - 1, v = j / 8 * 2 - 1, k = 1 / Math.pow(Math.abs(u) ** 5 + Math.abs(v) ** 5 + 1e-9, .2), e = Math.max(Math.abs(u), Math.abs(v)), x = u * k * e * X, y = v * k * e * H; return [x * f, yc + y, f * (L - .01 + .24 * (1 - e ** 2.6))]; }, 8, 8, { sp: .03, buco: (i, j, p) => f > 0 ? Math.min(vano(p[0], .07, .84, p[1], 1.56, 2.20), vano(p[0], -.84, -.07, p[1], 1.56, 2.20), vano(p[0], -.52, .52, p[1], .62, 1.02)) : vano(p[0], -.72, .72, p[1], 1.62, 2.16), retro: M => M.ferro(1, [.09, .055, .038]) }); }
    M.ambo(() => { M.cromo(.6); M.tornio([[.15, 0], [.17, .05], [.125, .07]], 11, [.76, .86, L + .10], [0, 0, 1]); M.mat([.30, .28, .22], .3, .2, 0, TIPO.VERNICE); tondo(M, [.76, .86, L + .10], [0, 0, 1], .13, .03, 10); }); M.cromo(.8); M.tubo(morbida([[1.05, .52, 4.62], [.6, .50, L + .30], [-.6, .47, L + .32], [-1.05, .44, 4.60]], 3), .06, 5); M.ferro(.8); for (let k = 0; k < 4; k++) asta(M, [-.50, .67 + k * .10, L + .20], [.50, .67 + k * .10, L + .20], .018);
    scuro(M); M.poli([[1.14, .62, 4.4], [-1.14, .62, 4.4], [-1.14, .62, -4.5], [1.14, .62, -4.5]], [0, 1, 0]); M.poli([[1.12, .55, 4.4], [-1.12, .55, 4.4], [-1.12, .55, -4.5], [1.12, .55, -4.5]], [0, -1, 0]);
    for (let k = 0; k < 6; k++) for (const x of [.68, -.68]) { if ((k * 7 + (x > 0 ? 3 : 0)) % 5 === 0) continue; const z = -3.4 + k * 1.1; M.stoffa([.13, .055, .035], .9); trave(M, [x - .40, 1.02, z], [x + .40, 1.02, z], .44, .12); trave(M, [x - .40, 1.36, z - .26], [x + .40, 1.36, z - .26], .10, .62); }
    M.ferro(.85); for (const x of [.8, -.8]) asta(M, [x, 2.96, -3.4], [x, 2.96, .6], .03); for (let k = 0; k < 5; k++) { asta(M, [.8, 2.96, -3.4 + k], [-.8, 2.96, -3.4 + k], .024); M.ambo(() => asta(M, [.8, 2.68, -3.4 + k], [.8, 2.96, -3.4 + k], .024)); } legno(M, .8); M.scatola([.35, 3.13, -2.9], [.36, .16, .30], .03, ruota(0, .2, 0)); M.stoffa([.24, .20, .12]); M.tubo([[-.7, 3.10, -1.9], [.7, 3.12, -1.75]], .15, 7);
    M.ambo(() => { pneumatico(M, [1.02, .46, -2.55], [1, 0, 0], .48, .14, { seg: 13 }); }); pneumatico(M, [1.02, .46, 2.75], [1, 0, 0], .48, .14, { seg: 13 });
  });
  return M.fine();
}

// ------------------------------------------------------------------ totem: palo con teschio, corna, ferraglia e stracci
function totem() {
  const M = new Modello(), r = caso(5); legno(M, 1.05); M.tubo([[0, -1.3, 0], [.02, .8, .01], [-.02, 2.2, 0], [.03, 3.35, .02], [.03, 3.95, .02]], t => .125 - .035 * t, 7); M.ferro(.75); M.tornio([[.17, -.06], [.17, .06]], 9, [0, 1.35, 0], [0, 1, 0]); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + .2; M.punta([Math.cos(a) * .15, 1.35, Math.sin(a) * .15], [Math.cos(a), .25, Math.sin(a)], .026, .34, { lati: 5 }); }
  M.ferro(.85, [.18, .14, .11]); trave(M, [-.82, 2.55, .10], [.86, 2.68, .09], .07, .07); M.ferro(.6, [.10, .09, .08]); for (const y of [2.50, 2.64, 2.78]) M.tornio([[.128, -.02], [.128, .02]], 7, [.01, y, 0], V.n([.1, 1, .3]));
  cranio(M, [.03, 3.55, -.02], ruota(.62, 0, 0), .74); M.due(s => { M.osso([.50, .42, .31]); M.corno([[.16, 3.62, .12], [.42, 3.70, .10], [.72, 3.92 + .04 * s, .06], [.86, 4.28, -.04], [.74, 4.62 - .06 * s, -.16]], .078, { seg: 7, anelli: 7, passi: 4, rilievo: .10 }); });
  M.cromo(.65); M.tornio([[.21, 0], [.20, .03], [.10, .045], [.08, .02], [.0004, .025]], 13, [0, 1.95, .115], [0, 0, 1]); M.vernice([.46, .40, .27], .6, .5); ritaglio(M, [[-.24, -.07], [.24, -.07], [.24, .07], [-.24, .07]], .012, [.02, 1.62, .15], V.n([1, .08, 0]), V.n([-.08, 1, 0])); M.cromo(.7); for (const [x, y] of [[-.70, 2.50], [-.46, 2.52], [.52, 2.60]]) { asta(M, [x, y + .06, .10], [x, y - .34, .10], .009); M.tornio([[.045, -.14], [.05, -.13], [.05, 0], [.045, .01]], 7, [x, y - .36, .10], [0, 1, 0]); }
  straccio(M, [.80, 2.62, .09], [1, .05, 0], [-.18, -.62, -.72], .30, 1.05, [.20, .034, .022], 2); straccio(M, [-.30, 2.58, .10], [1, 0, 0], [-.15, -.72, -.6], .26, .85, [.36, .29, .19], 6); straccio(M, [.30, 2.62, .10], [1, 0, 0], [-.22, -.80, -.5], .20, .70, [.20, .034, .022], 9); straccio(M, [.02, 3.98, 0], [0, 1, 0], [-.55, .05, -.8], .30, 1.15, [.20, .034, .022], 12);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + r(); M.mat([.26, .145, .085], .95, 0, 0, TIPO.OSSO); sasso(M, [Math.cos(a) * .36, .07, Math.sin(a) * .34], .22 + .1 * r(), k + 3); }
  return M.fine();
}

// ------------------------------------------------------------------ cartello: freccia di lamiera (indica +X) e sotto il segno delle corna, ritagliato
const buco = (x, y, r, n = 6) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * TAU + x * 9) * r, y + Math.sin(k / n * TAU + x * 9) * r]);
function cartello() {
  const M = new Modello(); M.ferro(.85, [.20, .16, .13]); for (const [x, a] of [[-.42, .02], [.40, -.03]]) trave(M, [x, -1.2, 0], [x + a, 2.62, -.02], .075, .075);
  M.vernice([.56, .47, .28], .58, .5); M.con([0, 2.18, .055], ruota(-.03, 0, .035), 1, () => { ritaglio(M, [[-.98, -.27], [.60, -.27], [.60, -.47], [1.14, 0], [.60, .47], [.60, .27], [-.98, .27], [-.84, 0]], .022, [0, 0, 0], [1, 0, 0], [0, 1, 0], { buchi: [buco(-.55, .12, .028), buco(.10, -.15, .034), buco(.66, .16, .03), buco(.22, .06, .022, 5)] }); M.vernice([.33, .05, .03], .5, .5); for (const g of [1, -1]) for (const s of [1, -1]) ritaglio(M, [[-.86, .20], [.66, .20], [.66, .31], [1.02, 0], [.96, 0], [.62, .27], [.62, .16], [-.86, .16]].map(([u, v]) => [u, v * s]), .004, [0, 0, g * .014], [1, 0, 0], [0, 1, 0], { retro: true }); });
  const mezza = [[0, -.40], [.055, -.375], [.075, -.29], [.105, -.15], [.19, -.085], [.115, -.035], [.225, -.015], [.325, .055], [.375, .165], [.355, .305], [.315, .195], [.25, .115], [.16, .075], [.075, .072], [0, .062]], testa = [...mezza, ...mezza.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  M.vernice([.33, .06, .035], .62, .5); M.con([-.01, 1.28, .05], ruota(.02, 0, -.05), 1, () => ritaglio(M, [[-.44, -.52], [.44, -.52], [.44, .34], [.36, .42], [-.44, .42]], .020, [0, 0, 0], [1, 0, 0], [0, 1, 0], { buchi: [testa] }));
  M.ferro(.6); for (const [x, y] of [[-.41, 2.10], [.41, 2.26], [-.40, 1.58], [.38, 1.56], [-.40, .84], [.38, .86]]) dadi(M, [x, y, .068], [x, y, .068], 1, [0, 0, 1], .022); for (const [x, z, k] of [[-.46, .16, 1], [.42, -.14, 2], [.5, .15, 3], [-.4, -.18, 4]]) { M.mat([.26, .145, .085], .95, 0, 0, TIPO.OSSO); sasso(M, [x, .05, z], .17, k + 20); }
  return M.fine();
}

// ------------------------------------------------------------------ serbatoio dell'acqua, vuoto
function serbatoio() {
  const M = new Modello(), S = [[1, 1], [-1, 1], [-1, -1], [1, -1]], g = (y, k) => { const q = mix(2.0, 1.28, lim((y + 1.5) / 7.0, 0, 1)); return [S[k & 3][0] * q, y, S[k & 3][1] * q]; }, R = 1.95, Y0 = 5.75, Y1 = 8.45;
  M.ferro(.88, [.19, .15, .12]); for (let k = 0; k < 4; k++) { trave(M, g(-1.5, k), g(5.55, k), .20, .20, [0, 0, 1], false); for (const y of [.35, 2.95, 5.45]) trave(M, g(y, k), g(y, k + 1), .11, .11, [0, 1, 0], false); for (const [a, b] of [[.4, 2.9], [3.0, 5.4]]) { if (!(k === 1 && a > 1)) asta(M, g(a, k), g(b, k + 1), .034); if (!(k === 2 && a < 1)) asta(M, g(a, k + 1), g(b, k), .034); } }
  legno(M, .8); for (let k = -5; k <= 5; k++) { const w = Math.sqrt(Math.max(.1, 2.35 ** 2 - (k * .42) ** 2)); trave(M, [-w, 5.62, k * .42], [w, 5.62, k * .42], .38, .07); }
  M.vernice([.42, .37, .28], .72, .55); foglio(M, (i, j) => { const a = i / 20 * TAU, q = R + .035 * (j % 2) - .10 * Math.max(0, rum(Math.cos(a) * 2 + 3, j * .8 + Math.sin(a) * 2)); return [Math.cos(a) * q, mix(Y0 - .08, Y1, j / 5), Math.sin(a) * q]; }, 20, 5, { chiusa: true, gira: true, sp: .03, buco: (i, j, p) => Math.hypot((p[0] + 1.1) / .75, (p[1] - 7.3) / .62, p[2] < 0 ? 0 : 5) - 1 + .25 * Math.sin(p[1] * 9), retro: M => M.ferro(1, [.08, .05, .035]) });
  M.ferro(.95, [.20, .13, .09]); foglio(M, (i, j) => { const a = i / 20 * TAU, q = [R + .16, R * .55, .10][j]; return [Math.cos(a) * q, [Y1 - .02, Y1 + .42, Y1 + .74][j] + .05 * Math.sin(i * 2.5) * (j === 0 ? 1 : 0), Math.sin(a) * q]; }, 20, 2, { chiusa: true, gira: true, sp: .025, buco: (i, j) => i > 3 && i < 6 && j < 1.5 ? -.4 : 1, retro: M => M.ferro(1, [.08, .05, .035]) }); M.ferro(.8); tondo(M, [0, Y1 + .78, 0], [0, 1, 0], .16, .06, 8);
  for (const y of [Y0 + .25, Y0 + 1.35, Y1 - .20]) M.tornio([[R + .045, -.035], [R + .06, 0], [R + .045, .035]], 20, [0, y, 0], [0, 1, 0]);
  const tr = M.tr; M.tr = { p: p => { const a = p[0] / R; return [Math.sin(a) * (R + p[2]), p[1], Math.cos(a) * (R + p[2])]; }, n: n => n }; M.vernice([.30, .045, .028], .45, .5); scritta(M, 'VUOTO', [0, 7.08, .075], [1, 0, 0], [0, 1, 0], .82, { sp: .03, retro: false, ogni: k => k === 3 ? { storta: -.22, giu: 1 } : {} }); M.tr = tr;
  M.ferro(.8, [.20, .16, .13]); M.due(() => asta(M, [.24, -.8, 2.02], [.24, 5.9, 1.98], .026)); for (let k = 0; k < 13; k++) if (k !== 4 && k !== 9) asta(M, [-.24, .35 + k * .42, 2.01], [.24, .35 + k * .42, 2.01], .018);
  M.tubo(morbida([[-.4, 5.6, -.4], [-.4, 3, -.4], [-.42, .9, -.42], [-.2, .55, -.5], [.6, .5, -.6]], 3), .085, 7); M.vernice([.33, .05, .03], .5, .5); M.tornio([[.22, -.02], [.24, 0], [.22, .02], [.18, 0]], 10, [.05, .78, -.52], [0, 1, 0]);
  M.mat([.30, .265, .225], .92, 0, 0, TIPO.OSSO); for (let k = 0; k < 4; k++) { const p = g(0, k); M.scatola([p[0], -.35, p[2]], [.34, .52, .34], .04); }
  return M.fine();
}

// ------------------------------------------------------------------ container ammaccato con un'anta aperta
function container() {
  const M = new Modello(), X = 1.22, H = 2.59, Z = 3.03, col = [.30, .105, .055], p = .40, n = Math.floor(2 * Z / p) * 4, onda = [[0, 0], [.32 * p, 0], [.5 * p, 1], [.82 * p, 1], [p, 0]], botta = (z, y) => .34 * Math.exp(-(((z - .9) / .8) ** 2) - (((y - 1.5) / .7) ** 2)), dentro = M => M.ferro(1, [.10, .062, .044]);
  M.con([0, -.10, 0], ruota(.012, 0, -.03), 1, () => {
    M.due(s => { M.vernice(col, .62, .55); grecata(M, n, () => [[.14, H - .10]], (u, v, h) => [X - .045 + h * .036 - (s > 0 ? botta(u - Z, v) : 0), v, u - Z + .06], { onda, nv: 3, sotto: dentro, gira: true }); });
    M.vernice(col, .75, .6); grecata(M, n, k => k > 19 && k < 29 ? [[-X, -.35], [.55, X]] : [[-X, X]], (u, v, h) => [v, H - .03 + h * .02 - .12 * Math.exp(-(((u - 2.1) / 1.0) ** 2) - v * v), u - Z + .06], { onda, nv: 2, sotto: dentro, gira: false });
    M.vernice(V.per(col, .85), .6, .55); for (const x of [X, -X]) { for (const z of [Z, -Z]) trave(M, [x * .985, 0, z * .99], [x * .985, H, z * .99], .11, .11, [0, 0, 1]); for (const y of [.07, H - .05]) trave(M, [x * .985, y, -Z], [x * .985, y, Z], .10, y < 1 ? .15 : .10, [0, 1, 0], false); } for (const z of [Z * .99, -Z * .99]) for (const y of [.07, H - .05]) trave(M, [X, y, z], [-X, y, z], .10, .14, [0, 1, 0], false);
    M.vernice(col, .65, .55); grecata(M, 22, () => [[.14, H - .10]], (u, v, h) => [X - .08 - u, v, -Z + .05 + (1 - h) * .036 + .03 * rum(u, v)], { onda, nv: 1, sotto: dentro, gira: true }); legno(M, .7); M.poli([[X, .15, Z], [-X, .15, Z], [-X, .15, -Z], [X, .15, -Z]], [0, 1, 0]);
    const anta = (o, g, s) => M.con(o, ruota(0, g, 0), 1, () => { M.vernice(V.per(col, 1.1), .6, .5); trave(M, [s * .58, .12, 0], [s * .58, H - .12, 0], 1.14, .05, [0, 0, 1]); M.ferro(.7, [.24, .22, .20]); for (const x of [.32, .86]) { asta(M, [s * x, .05, .06], [s * x, H - .08, .06], .022, 5); trave(M, [s * x, 1.05, .08], [s * (x + .24), 1.05, .10], .05, .03); } }); anta([X - .04, 0, Z], -.03, -1); anta([-X + .04, 0, Z], -1.95, 1);
    legno(M, .9); M.scatola([.55, .47, -2.2], [.42, .32, .45], .02, ruota(0, .15, 0)); legno(M, 1.15); M.scatola([-.45, .39, -1.9], [.33, .24, .36], .02, ruota(0, -.35, 0)); M.vernice([.13, .24, .22], .7, .5); bidone(M, [.62, .57, -.9], [0, 1, 0], .28, .84, { seg: 9 }); bidone(M, [-.35, .30, .5], [.94, 0, .34], .28, .84, { seg: 9, base: true });
    M.vernice([.60, .54, .41], .15, .5); for (const g of [1, -1]) M.con([g * (X + .004), 1.5, g > 0 ? -1.2 : .2], ruota(0, g * 1.5708, 0), 1, () => scritta(M, 'SALE', [0, 0, 0], [1, 0, 0], [0, 1, 0], .72, { sp: .012, retro: false }));
  });
  return M.fine();
}

// ------------------------------------------------------------------ traliccio della corrente, senza cavi: le pendenze diverse le dà posti.js
function traliccio() {
  const M = new Modello(), L = [[1, 1], [-1, 1], [-1, -1], [1, -1]], Y = [-1.6, 1.2, 3.6, 5.7, 7.5, 9.0, 10.3, 11.5, 12.7, 13.9, 15.0], w = y => y < 9 ? mix(1.62, .52, lim((y + 1.6) / 10.6, 0, 1)) : mix(.52, .36, (y - 9) / 6), P = (k, i) => { const q = w(Y[k]); return [L[i & 3][0] * q, Y[k], L[i & 3][1] * q]; }, via = new Set(['3/1', '6/2', '7/0', '2/3']);
  M.ferro(.72, [.27, .255, .235], .55); for (let i = 0; i < 4; i++) for (const [a, b] of [[0, 5], [5, 10]]) trave(M, P(a, i), P(b, i), a ? .085 : .12, a ? .085 : .12, [0, 0, 1], false); for (let k = 1; k <= 10; k++) for (let i = 0; i < 4; i++) { if (!via.has(`${k}/${i}`)) asta(M, P(k - 1, i), P(k, i + 1), .034); if (k < 7) asta(M, P(k - 1, i + 1), P(k, i), .034); if (k % 2 === 0 || k > 6) asta(M, P(k, i), P(k, i + 1), .032); }
  for (const [k, l, giu] of [[8, 2.7, [0, -.55]], [6, 3.2, [-.9, 0]]]) M.due(s => { const y = Y[k], q = w(y), g = giu[s > 0 ? 0 : 1], T = [l, y + .12 + g, 0]; for (const z of [q, -q]) { trave(M, [q, y, z], V.add(T, [0, 0, z * .2]), .07, .07, [0, 1, 0], false); asta(M, [w(Y[k + 1]), Y[k + 1], z], V.add(T, [0, .04, z * .2]), .03); } for (const t of [.35, .68]) { const a = V.mix([q, y, q], V.add(T, [0, 0, q * .2]), t), b = V.mix([q, y, -q], V.add(T, [0, 0, -q * .2]), t); asta(M, a, b, .026); asta(M, a, V.mix([w(Y[k + 1]), Y[k + 1], q], V.add(T, [0, .04, q * .2]), t), .024); }
    if (g > -.8) { M.mat([.16, .075, .045], .25, 0, .2, TIPO.VERNICE); M.tornio([[.03, -.95], [.10, -.90], [.04, -.80], [.10, -.74], [.04, -.64], [.10, -.58], [.04, -.48], [.10, -.42], [.03, -.32], [.02, 0]], 7, T, [0, 1, 0]); M.ferro(.72, [.27, .255, .235], .55); if (g < 0) fune(M, V.add(T, [0, -.95, 0]), [l - .9, y - 5.2, .8], -.35, .028, 5); } });
  trave(M, [0, 14.9, .36], [0, 14.9, -.36], .06, .06); asta(M, [.36, 15, .36], [0, 16.1, 0], .034); asta(M, [-.36, 15, .36], [0, 16.1, 0], .034); asta(M, [.36, 15, -.36], [0, 16.1, 0], .034); asta(M, [-.36, 15, -.36], [0, 16.1, 0], .034);
  M.vernice([.52, .36, .06], .6, .5); ritaglio(M, [[-.36, -.30], [.36, -.30], [0, .34]], .012, [0, 2.7, w(2.7) + .06], [1, 0, 0], [0, 1, 0]); scuro(M); ritaglio(M, [[-.05, -.20], [.08, .02], [.015, .02], [.06, .19], [-.08, -.03], [-.015, -.03]], .012, [0, 2.7, w(2.7) + .072], [1, 0, 0], [0, 1, 0], { retro: false }); M.mat([.30, .265, .225], .92, 0, 0, TIPO.OSSO); for (let i = 0; i < 4; i++) { const p = P(0, i); M.scatola([p[0] * .93, -.42, p[2] * .93], [.30, .60, .30], .04); }
  return M.fine();
}

// ------------------------------------------------------------------ mucchio di gomme
function copertoni() {
  const M = new Modello(), r = caso(12), G = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3; G.push([[Math.cos(a) * .98, .10, Math.sin(a) * .92], [.12 * Math.cos(a), 1, .12 * Math.sin(a)], .46, .15]); } for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .8; G.push([[Math.cos(a) * .55, .40 + .03 * k, Math.sin(a) * .52], [.22 * Math.cos(a), 1, .20 * Math.sin(a)], .45, .15]); }
  G.push([[.05, .72, .02], [.12, 1, -.10], .47, .16], [[1.58, .30, .55], [.86, .50, .12], .46, .14], [[-1.42, .33, -.75], [-.72, .60, -.30], .44, .15], [[-.35, .16, 1.62], [.05, 1, .06], .55, .19], [[.20, .92, -.05], [.45, .85, .20], .40, .12]);
  for (const [c, a, q, b] of G) pneumatico(M, c, V.n([a[0] + .06 * (r() - .5), a[1], a[2] + .06 * (r() - .5)]), q, b, { seg: 11, nero: .030 + .016 * r() }); M.ferro(.8, [.24, .20, .17]); trave(M, [.1, -.8, .05], [.22, 2.35, -.05], .07, .07); straccio(M, [.22, 2.20, -.05], [0, 1, 0], [-.45, .02, -.85], .34, 1.0, [.20, .034, .022], 3);
  return M.fine();
}

export default {
  rampa: { corpo: rampa, gusci: pezziRampa, raggio: 6 },
  autobus: { corpo: autobus, gusci: [[-4.7, 4.7].flatMap(z => [[1.05, .30], [1.22, 1.35], [1.02, 2.70], [-1.02, 2.70], [-1.22, 1.35], [-1.05, .30]].map(([x, y]) => V.add(ruota(.035, 0, .33)([x, y, z]), [.25, -.42, 0])))], raggio: 6 },
  relitto: { corpo: relitto, gusci: [[-2.2, 2.25].flatMap(z => [[.82, -.2], [.86, .55], [.80, .74], [-.80, .74], [-.86, .55], [-.82, -.2]].map(([x, y]) => [x, y, z])), [[-1.35, .72, .80], [-.70, 1.22, .62], [.10, 1.22, .62], [.85, .72, .80]].flatMap(([z, y, x]) => [[x, y, z], [-x, y, z]])], raggio: 3 },
  furgone: { corpo: furgone, gusci: [[-2.25, 1.45].flatMap(z => [[.86, -.2], [.90, .95], [-.90, .95], [-.86, -.2]].map(([x, y]) => [x, y, z])), [[-2.25, 1.80], [.70, 1.80], [1.50, .95], [-2.25, .95]].flatMap(([z, y]) => [[y > 1 ? .74 : .88, y, z], [y > 1 ? -.74 : -.88, y, z]]), [1.45, 2.2].flatMap(z => [[.76, -.1], [.76, .82], [-.76, .82], [-.76, -.1]].map(([x, y]) => [x, y, z]))], raggio: 3.2 },
  totem: { corpo: totem, gusci: [tronco([0, -1, 0], [0, 3.9, 0], .14, .11, 6)], raggio: 1.2 },
  cartello: { corpo: cartello, gusci: [blocco([-.42, .75, 0], [.05, 1.9, .05]), blocco([.40, .75, 0], [.05, 1.9, .05]), blocco([0, 1.75, .05], [.9, .80, .05])], raggio: 1.2 },
  serbatoio: { corpo: serbatoio, gusci: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => tronco([x * 2.0, -1.5, z * 2.0], [x * 1.28, 5.5, z * 1.28], .16, .16, 4)).concat([tronco([0, 5.6, 0], [0, 8.6, 0], 2.05, 2.05, 8)]), raggio: 3 },
  container: { corpo: container, gusci: [blocco([1.18, 1.18, 0], [.07, 1.38, 3.03]), blocco([-1.18, 1.18, 0], [.07, 1.38, 3.03]), blocco([0, 2.48, 0], [1.22, .07, 3.03]), blocco([0, 1.18, -3.0], [1.22, 1.38, .06]), blocco([.60, 1.18, 3.03], [.60, 1.30, .05]), blocco([0, -.12, 0], [1.22, .16, 3.03])], raggio: 4 },
  traliccio: { corpo: traliccio, gusci: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => tronco([x * 1.62, -1.6, z * 1.62], [x * .52, 9, z * .52], .10, .08, 4)).concat([blocco([0, 12, 0], [.46, 3, .46])]), raggio: 4 },
  copertoni: { corpo: copertoni, gusci: [[...tronco([0, -.2, 0], [0, .30, 0], 1.42, 1.36, 8)], [...tronco([0, .28, 0], [0, .92, 0], 1.02, .48, 7)], blocco([-.35, .12, 1.62], [.42, .24, .42]), tronco([.1, 0, .05], [.22, 2.3, -.05], .05, .05, 4)], raggio: 2.2 },
};
