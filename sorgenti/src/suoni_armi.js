// I suoni delle armi, calcolati da zero (nome -> Float32Array a 32 kHz; quelli con `meta` in SCHEDA escono a 16). Un numero in fondo al nome = varianti dello stesso suono, suono.da ne sceglie una.
import { caso } from './rumore.js';
import { foglio, modo, corpo, soffio, grani, treno, eco, satura, schiocco, chiudi, continuo, respiro, SCHEDA } from './suono.js';

const colpo = (nome, s, L, seme, disegna) => { const o = foglio(s); disegna(o, caso(seme)); return chiudi(o, L, SCHEDA[nome].meta); };

/** Noce che scatta, corda che schiocca contro il legno, la molla che trema, il dardo che va. */
function balestra(o, r) {
  corpo(o, 0, [[2350, .5, .003], [3900, .35, .002], [1240, .4, .004]], .55);
  const t = .007; soffio(o, t, .06, 1.25, 2300, 1100, .6, .0005, .009, r); soffio(o, t, .09, .7, 560, 260, .7, .001, .018, r);
  for (let n = 1; n < 13; n++) modo(o, t, 88 * n * (1 + n * n * .0009), (n < 3 ? .055 : .105) / n ** .4, .50 / n ** .55 * (n % 4 ? 1 : .35) * (n < 2 ? .7 : 1), .06, .04);
  corpo(o, t, [[172, .8, .030], [308, .75, .026], [497, .6, .021], [835, .34, .014]], .8, r, .05);
  corpo(o, t + .002, [[668, .16, .13], [1117, .11, .10], [1903, .07, .07], [2874, .04, .05]], .9, r, .02);
  soffio(o, .015, .24, .055, 3600, 1000, 1.6, .012, .07, r);
}
/** Valvola, sbuffo secco, pistone che batte in fondo, il resto dell'aria. */
function chiodo(o, r) {
  corpo(o, 0, [[3100, .4, .0015], [1850, .5, .002]], .8); soffio(o, .001, .08, 1.25, 2700, 1400, .5, .0006, .014, r); soffio(o, .001, .07, .75, 700, 320, .6, .001, .015, r);
  modo(o, .001, 126, .011, 1.0, 1.1, .010); corpo(o, .010, [[910, .34, .010], [1730, .24, .008], [2790, .16, .005], [438, .4, .012]], .9, r, .12);
  soffio(o, .018, .17, .085, 5200, 3600, .8, .006, .038, r);
}
/** Botta sorda di un tubo grosso, poi il tamburo che si srotola e il cavo che fischia, sempre più piano. */
function arpione(o, r) {
  modo(o, 0, 58, .06, 1.1, 1.3, .022); corpo(o, 0, [[134, 1, .06], [212, .95, .07], [341, .85, .06], [522, .6, .05], [866, .3, .04]], .95, r, .04); soffio(o, 0, .16, 1.3, 1500, 220, .6, .0009, .030, r, 'l'); soffio(o, .002, .05, .4, 3000, 1500, .6, .0005, .007, r); satura(o, 1.1);
  const giu = x => (1 - x) ** 1.5 * Math.min(1, x * 14); treno(o, .05, 1.38, .34, x => 112 - 74 * x, .25, [[1480, 7, .8], [2310, 9, .55], [3480, 9, .28], [690, 4, .45]], giu, r, .0007, .10);
  soffio(o, .05, 1.35, .070, 3300, 1750, 9, .05, .55, r); soffio(o, .05, 1.35, .050, 2150, 1240, 14, .05, .6, r); corpo(o, 1.30, [[520, .10, .03], [1240, .08, .02]], .8);
}
/** Lo scoppio della polvere, il petto che lo sente, il deserto che lo rimanda. */
function doppietta(o, r) {
  const k = 1 + r() * .12; soffio(o, 0, .07, 2.2, 5200, 2000, .5, .0004, .011, r); soffio(o, .0005, .28, 1.35, 3000 * k, 240, .55, .0006, .034, r, 'l'); modo(o, 0, 66 * k, .055, 1.15, 2.1, .014); modo(o, .001, 171 * k, .050, .9, .8, .02); modo(o, .001, 306 * k, .034, .6, .5, .02);
  soffio(o, .02, .5, .16, 700, 190, .6, .012, .11, r, 'l'); satura(o, 1.35); schiocco(o, 1.3, .012);
  eco(o, [[.137 + r() * .02, .20, 1500], [.243 + r() * .03, .17, 1050], [.392 + r() * .03, .15, 760], [.61 + r() * .04, .10, 540], [.89, .055, 420]]);
  soffio(o, .10, 1.55, .030, 950, 330, .6, .09, .42, r, 'l'); corpo(o, .012, [[1630, .05, .05], [2480, .04, .04]], 1, r, .1);
}
/** Il vapore che spinge, la mazza di ferro pieno, due rimbalzi, il vapore che esce. */
function maglio(o, r) {
  const F = [[61, 1.3, .20], [118, 1, .24], [187, .85, .30], [276, .72, .27], [409, .55, .30], [587, .44, .24], [862, .30, .20], [1283, .20, .15], [1911, .16, .10], [2750, .11, .06]].flatMap(([f, a, d], i) => i < 2 ? [[f, a, d * .6]] : [[f, a * .6, d], [f * 1.0085, a * .5, d * .85]]);
  soffio(o, 0, .03, .3, 1800, 3200, .8, .008, 0, r); const t = .022; corpo(o, t, F, 1, r, .015); modo(o, t, 46, .10, 1.0, 1.4, .02); soffio(o, t, .06, 1.7, 3400, 1300, .5, .0004, .006, r); soffio(o, t, .16, .8, 900, 180, .6, .001, .035, r, 'l'); satura(o, 1.0); schiocco(o, .9, .03);
  corpo(o, t + .083, F.slice(2), .22, r, .02); corpo(o, t + .149, F.slice(3), .11, r, .02); grani(o, t + .02, t + .5, 38, 700, 3200, .16, .002, .012, 1.8, r); soffio(o, t + .13, .85, .115, 1500, 3400, .7, .05, .22, r); eco(o, [[.31, .09, 800], [.52, .05, 520]]);
}
/** Il braccio che gira e la bottiglia che parte: stoffa, poi aria. */
function lancio(o, r) { soffio(o, 0, .14, .22, 260, 420, .8, .02, .04, r); soffio(o, 0, .42, .32, 420, 1500, 1.1, .05, .075, r); soffio(o, .05, .36, .16, 1500, 520, 1.3, .06, .09, r); corpo(o, .05, [[1870, .10, .012], [3140, .07, .008]], 1); }
/** Il tubo da scolo che sputa un bidone: colpo cavo, il ferro che striscia e lascia la bocca, il fumo dietro. */
function tubo(o, r) { modo(o, 0, 71, .055, 1.2, 1.3, .02); corpo(o, 0, [[131, 1, .07], [262, .8, .075], [394, .55, .06], [527, .4, .05], [811, .2, .03]], 1, r, .03); soffio(o, 0, .22, 1.1, 1500, 260, .6, .001, .035, r, 'l'); soffio(o, 0, .05, .6, 3000, 1500, .6, .0005, .008, r); treno(o, .02, .15, .5, () => 74, .6, [[610, 6, 1], [1090, 7, .7], [1730, 7, .4]], x => 1 - x, r, .0008, .2); soffio(o, .05, .6, .16, 800, 300, .7, .04, .14, r); eco(o, [[.23, .10, 800], [.40, .06, 520]]); }
/** Bidone pieno che scoppia: schiocco, vampata, rombo che rotola, lamiere e sassi che ricadono. */
function botto(o, r) {
  soffio(o, 0, .06, 2.2, 5200, 2600, .5, .0004, .010, r); soffio(o, 0, .75, 2.1, 3600, 160, .55, .001, .12, r, 'l'); soffio(o, .004, .6, 1.0, 170, 75, .9, .004, .13, r); modo(o, 0, 44, .11, 1.3, 2.6, .035); modo(o, .004, 92, .09, .8, 1.2, .05); satura(o, 1.35); schiocco(o, .8, .03);
  const rot = respiro(26, r); soffio(o, .05, 2.4, .42, 420, 120, .6, .06, .52, r, 'l', x => .45 + .9 * rot(x)); soffio(o, .03, 1.0, .16, 1500, 420, .6, .03, .22, r);
  corpo(o, .012, [[233, .30, .22], [371, .26, .26], [612, .18, .22], [948, .11, .18], [1490, .07, .12]], .9, r, .05); eco(o, [[.21, .15, 900], [.37, .12, 640], [.62, .09, 460]]);
  grani(o, .35, 2.2, 150, 500, 4200, .19, .002, .010, 1.3, r); for (let k = 0; k < 6; k++) { const t = .55 + r() * 1.25, f = 420 + r() * 700; corpo(o, t, [[f, .10, .05], [f * 1.71, .08, .045], [f * 2.63, .05, .03]], .5 + r() * .6); }
}
/** Il primo schianto e poi le schegge, che cadono e tintinnano. */
function vetro(o, r) {
  soffio(o, 0, .06, .8, 5200, 7600, .6, .0004, .009, r); modo(o, 0, 830, .010, .5); modo(o, 0, 1460, .008, .4); for (let k = 0; k < 46; k++) { const t = k < 14 ? r() * .012 : .012 + r() ** 1.6 * .46, f = 2100 * Math.exp(r() * 1.35), d = (.010 + .05 * r() * r()) * (k < 14 ? .8 : 1), a = (k < 14 ? .34 : .20 * (1 - t)) * (.3 + r()); corpo(o, t, [[f, 1, d], [f * 1.52, .5, d * .6]], a); }
  grani(o, .01, .6, 90, 3500, 9500, .11, .001, .004, 1.7, r); soffio(o, .01, .4, .05, 6500, 5200, .7, .01, .09, r);
}
/** Grilletto a vuoto: due clic, e il vapore che avanza. */
function scarico(o, r) { corpo(o, 0, [[1420, .7, .004], [2630, .5, .003], [620, .5, .006]], .9); corpo(o, .031, [[980, .6, .006], [2080, .45, .004], [3420, .25, .003]], .75); soffio(o, .036, .36, .12, 3000, 5600, .9, .012, .085, r); soffio(o, .036, .25, .05, 900, 600, .9, .012, .05, r); }

/** Cherosene acceso: ruggito che oscilla, lingue che sbattono, l'ugello che soffia. */
function fiamma(o, r) {
  const s = o.length / 32000, a = respiro(20, r), b = respiro(34, r), c = respiro(9, r); soffio(o, 0, s, .42, 120, 120, .7, .0004, 99, r, 'l', x => .6 + .8 * c(x)); soffio(o, 0, s, .85, 290, 290, .8, .0004, 99, r, 'b', x => .35 + 1.1 * a(x) ** 1.4); soffio(o, 0, s, .62, 760, 760, .7, .0004, 99, r, 'b', x => .25 + 1.3 * b(x) ** 1.8); soffio(o, 0, s, .13, 3300, 3300, .6, .0004, 99, r, 'b', x => .7 + .5 * a(x)); grani(o, 0, s, 60, 500, 2600, .55, .002, .008, 1, r);
}
/** Il sole in un punto: sibilo stretto che trema, sabbia che crepita e si fonde. */
function raggio(o, r) {
  const s = o.length / 32000, a = respiro(14, r), b = respiro(22, r); soffio(o, 0, s, .42, 2850, 2850, 13, .0004, 99, r, 'b', x => .6 + .7 * a(x)); soffio(o, 0, s, .26, 4310, 4310, 18, .0004, 99, r, 'b', x => .5 + .8 * b(x)); soffio(o, 0, s, .17, 6800, 6800, 1.2, .0004, 99, r); soffio(o, 0, s, .17, 260, 260, 1.6, .0004, 99, r, 'b', x => .6 + .6 * b(x));
  const dens = respiro(12, r); for (let k = 0; k < 520; k++) { const t = r() * s; if (r() > .25 + dens(t / s)) continue; modo(o, t, 1700 * Math.exp(r() * 1.5), .0008 + r() * .0022, 2.6 * r() ** 3 + .15); }
}
/** Il verricello che riavvolge: arpionismo (28 denti al secondo), ingranaggi, cavo che raschia. */
function cavo(o, r) {
  const s = o.length / 32000, v = Array.from({ length: 28 }, () => .6 + r() * .5); for (let k = 0; k / 28 < s; k++) corpo(o, k / 28, [[1130, .8, .007], [2240, .6, .005], [3370, .3, .003], [410, .7, .010]], v[k % 28] * .9); treno(o, 0, s, .17, () => 196, .03, [[392, 5, .6], [784, 6, .4], [1180, 7, .25]], () => 1, r, .0012);
  const a = respiro(10, r); soffio(o, 0, s, .13, 1750, 1750, 3, .0004, 99, r, 'b', x => .5 + a(x)); soffio(o, 0, s, .06, 4200, 4200, 1, .0004, 99, r);
}

export function suoniArmi() {
  const S = { balestra: colpo('balestra', .62, .24, 11, balestra) }; for (let k = 0; k < 3; k++) S['chiodo' + k] = colpo('chiodo', .20, .17, 21 + k, chiodo);
  S.arpione = colpo('arpione', 1.5, .30, 31, arpione); for (let k = 0; k < 2; k++) S['doppietta' + k] = colpo('doppietta', 1.7, .34, 41 + k, doppietta);
  S.maglio = colpo('maglio', 1.3, .34, 51, maglio); S.lancio = colpo('lancio', .45, .16, 52, lancio); S.tubo = colpo('tubo', .75, .31, 59, tubo); S.botto = colpo('botto', 2.5, .38, 53, botto); S.vetro = colpo('vetro', .65, .20, 54, vetro); S.scarico = colpo('scarico', .4, .10, 55, scarico);
  S.fiamma = continuo(2.4, .22, 56, fiamma); S.raggio = continuo(1.9, .15, 57, raggio); S.cavo = continuo(1, .14, 58, cavo); return S;
}
