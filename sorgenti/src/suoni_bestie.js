// I versi e i passi delle bestie, calcolati da zero (stesse regole di suoni_armi.js). Animali veri e grandi: gusci che battono, sabbia che si apre, fiato in gole larghe. Mai urla.
import { caso } from './rumore.js';
import { foglio, modo, corpo, soffio, grani, treno, eco, satura, chiudi, continuo, respiro, SCHEDA } from './suono.js';

const colpo = (nome, s, L, seme, disegna) => { const o = foglio(s); disegna(o, caso(seme)); return chiudi(o, L, SCHEDA[nome].meta); }, campana = (a, b) => x => x < a ? .5 - .5 * Math.cos(3.14159 * x / a) : x > b ? .5 + .5 * Math.cos(3.14159 * (x - b) / (1 - b)) : 1;
/** Chitina grossa che batte: secca, cava, senza coda di metallo. g: grandezza (1 = un guscio di mezzo metro) */
const guscio = (o, t, a, g, r) => { const f = 1 / g; corpo(o, t, [[610 * f, .7, .010 * g], [1040 * f, .8, .007 * g], [1730 * f, .55, .0045 * g], [2690 * f, .35, .003 * g], [330 * f, .5, .013 * g]], a, r, .22); };
/** Sabbia che ricade: fruscio con dentro i granelli */
const pioggia = (o, t, dur, a, r, f = 2900) => { soffio(o, t, dur, a, f * 1.25, f * .7, .55, dur * .06, dur * .28, r); soffio(o, t, dur, a * .5, f * .32, f * .2, .7, dur * .05, dur * .22, r); grani(o, t, t + dur * .9, dur * 210 | 0, f * .5, f * 2.6, a * 1.5, .0007, .003, 1.6, r); };

/** La carcassa che era ferma da anni si stacca da terra: lamiera che geme e fa «poc», sabbia che cola, le zampe che si contano. */
function sveglio(o, r) {
  const lam = [[168, 9, .9], [263, 12, 1], [391, 14, .9], [547, 15, .7], [823, 16, .45], [1276, 16, .25], [1910, 14, .12]];
  treno(o, 0, .95, .85, x => 15 + 34 * x * x + 9 * Math.sin(x * 9), .55, lam, x => campana(.35, .7)(x) * (.5 + .5 * x), r, .0011); treno(o, 1.02, .8, .60, x => 46 - 26 * x, .6, lam.map(([f, q, a]) => [f * 1.09, q, a]), campana(.2, .5), r, .0011);
  for (const [t, a] of [[.38, .5], [.93, 1], [1.62, .45]]) { modo(o, t, 96, .05, a * 1.1, .6, .03); corpo(o, t, [[187, .8, .08], [274, .7, .10], [433, .5, .09], [706, .3, .07], [1130, .15, .04]], a * .8, r, .05); soffio(o, t, .08, a * .35, 1400, 500, .7, .001, .015, r); }
  pioggia(o, .15, 2.3, .24, r); let t = 1.15; for (let k = 0; k < 11; k++) { guscio(o, t, .30 * (.5 + r() * .7), 1.1 + r() * .5, r); t += .045 + r() * .17; }
}
/** Punta dura che entra nella sabbia compatta: tic, scricchiolio, tonfo, e la sabbia che richiude. */
function passo(o, r) { guscio(o, 0, .34, 1.35 + r() * .3, r); modo(o, .003, 66 + r() * 12, .034, .95, .9, .018); modo(o, .003, 158 + r() * 30, .022, .55, .5, .02); soffio(o, .002, .16, .50, 1100, 420, .6, .003, .026, r); soffio(o, .02, .24, .11, 3000, 1900, .7, .02, .05, r); grani(o, .002, .14, 34, 900, 4200, .26, .0008, .003, 1.8, r); }
/** I denti della chela corrono uno sull'altro e poi lo schiocco: come il gambero che spara, grande come un'auto. */
function chela(o, r) {
  for (let k = 0; k < 7; k++) guscio(o, .078 * (1 - (1 - k / 7) ** .55), .06 + .022 * k, 1.5, r); const t = .085; soffio(o, t, .05, 2.4, 4600, 2300, .5, .0003, .005, r); soffio(o, t, .11, .9, 1300, 380, .6, .0006, .017, r); modo(o, t, 74, .045, 1.2, 1.5, .016);
  corpo(o, t, [[203, 1.1, .055], [337, 1, .046], [594, .85, .034], [961, .6, .024], [1620, .4, .014], [2640, .25, .008]], 1.05, r, .03); satura(o, 1.15); for (let i = t * 32000 | 0, j = i, e = j + 2600; i < e; i++) o[i] *= 1 + 1.1 * Math.exp(-(i - j) / 420); guscio(o, t + .055, .20, 1.8, r); eco(o, [[.118, .13, 1300], [.227, .10, 850], [.395, .06, 560]]);
}
/** Molla di chitina che scatta e il fruscio delle zampe. */
function salto(o, r) { guscio(o, 0, .5, .42, r); guscio(o, .011, .36, .36, r); modo(o, 0, 205, .014, .5, .8, .01); soffio(o, .004, .12, .30, 900, 3400, .9, .012, .034, r); soffio(o, .01, .24, .09, 3600, 2500, .7, .01, .05, r); grani(o, .01, .16, 22, 1800, 6000, .16, .0007, .002, 1.6, r); }
/** Lima contro guscio, come i grilli e le aragoste: tre o quattro strappi secchi. */
function verso(o, r) { let t = 0; for (let k = 0, n = 3 + (r() * 2 | 0); k < n; k++) { const d = .050 + r() * .045, f0 = 128 + r() * 60; treno(o, t, d, 1, x => f0 * (1 + .5 * x), .22, [[2350, 9, .7], [3420, 12, 1], [4870, 12, .6], [1180, 6, .35]], x => Math.sin(3.14159 * x ** .7) * (.7 + .3 * k / n), r, .00022, .05); t += d + .018 + r() * .03; } }
/** La sabbia si gonfia, scoppia, ricade a lungo; dentro, il corpo che esce. */
function esce(o, r) {
  modo(o, .02, 45, .12, 1.0, 1.1, .07, .010); soffio(o, .01, .7, 1.1, 130, 62, 1, .014, .14, r); modo(o, .03, 97, .09, .8, .8, .07, .008); modo(o, .03, 191, .10, .8, .7, .06, .008); soffio(o, 0, .14, .8, 260, 1500, .6, .03, .09, r, 'l'); soffio(o, .05, .75, 1.9, 2900, 330, .5, .016, .13, r, 'l'); satura(o, 1.35);
  soffio(o, .05, .55, .55, 1500, 3600, .55, .03, .12, r); treno(o, .10, .8, .35, x => 52 - 20 * x, .35, [[235, 4, 1], [470, 5, .8], [940, 5, .4]], campana(.15, .4), r, .003, .5); pioggia(o, .24, 1.7, .25, r, 2700); eco(o, [[.23, .10, 700], [.41, .06, 480]]);
}
/** Il muso entra, il corpo segue scivolando, la sabbia si richiude sopra. */
function tuffo(o, r) { modo(o, 0, 52, .08, 1.1, 1.4, .04, .003); soffio(o, 0, .5, .9, 150, 70, 1, .004, .09, r); modo(o, .002, 126, .06, .9, .9, .05, .003); modo(o, .002, 243, .06, .7, .8, .04, .002); soffio(o, 0, .5, 1.6, 2100, 230, .55, .006, .08, r, 'l'); satura(o, 1.3); soffio(o, .08, .95, .30, 900, 340, .8, .10, .24, r, 'b', x => .7 + .3 * Math.sin(x * 60)); modo(o, .55, 92, .07, .45, -.35, .06, .02); modo(o, .55, 210, .05, .30, -.3, .06, .02); pioggia(o, .10, 1.2, .17, r, 2200); }
/** Fiato spinto in una gola larga mezzo metro: soffia, gorgoglia, raschia. Vicino al coccodrillo, non al leone. */
function gola(o, r) { const b = 36 + r() * 6, F = [[232 + r() * 20, 5, 1], [471, 6, .9], [858, 7, .55], [1490, 6, .32], [2450, 5, .16]], fo = campana(.16, .45), su = respiro(9, r); treno(o, 0, 1.4, .95, x => b * (1 + .45 * Math.sin(3.14 * x)) , .28, F, x => fo(x) * (.65 + .35 * su(x)), r, .0032, .40); soffio(o, .05, 1.35, .34, 1150, 700, .8, .22, .55, r, 'b', x => .5 + .8 * su(x)); soffio(o, .02, 1.3, .12, 3200, 2300, .8, .2, .4, r); satura(o, .9); }
/** La madre. Colpi di gola lentissimi (30 al secondo: si sentono uno per uno nello stomaco) in una cassa di quaranta metri: le note che contano stanno fra 150 e 600 Hz, così la sente anche un telefono. */
function madre(o, r) {
  const F = [[62, 4, .7], [158, 8, .9], [243, 10, 1.1], [366, 11, 1.25], [545, 10, 1.0], [905, 7, .34]], su = respiro(11, r), fo = campana(.20, .52); treno(o, 0, 3.7, 1.25, x => 33 - 9 * x + 5 * Math.sin(3.14 * Math.min(1, x * 2.2)), .10, F, x => fo(x) * (.72 + .28 * su(x)), r, .0042, .16);
  const canto = (t0, d, f0, f1, a) => { const i0 = t0 * 32000 | 0, n = d * 32000 | 0, f = campana(.3, .55), v = respiro(7, r); let p = 0; for (let i = 0; i < n && i0 + i < o.length; i++) { const x = i / n; p += 6.283185 * f0 * Math.exp(Math.log(f1 / f0) * x) * (1 + .012 * v(x)) / 32000; const s = Math.sin(p); o[i0 + i] += a * f(x) * (s + .8 * Math.sin(2 * p + .7 * s) + .62 * Math.sin(3 * p + 1) + .34 * Math.sin(4 * p + .5 * s) + .2 * Math.sin(5 * p)); } };
  canto(.35, 2.7, 96, 71, .17); canto(.55, 2.5, 143, 108, .19); soffio(o, .1, 3.6, .085, 520, 260, .8, .7, 1.4, r); soffio(o, .3, 3, .022, 1900, 1200, .8, .7, 1, r); satura(o, .85); eco(o, [[.19, .22, 700], [.34, .18, 520], [.57, .15, 400], [.83, .11, 320]]);
}
/** Tonnellate di sabbia che scorrono su un dorso che passa sotto. */
function onda(o, r) { const s = o.length / 32000, a = respiro(7, r), b = respiro(13, r), c = respiro(24, r); soffio(o, 0, s, .50, 78, 78, 1.3, .0004, 99, r, 'b', x => .15 + 1.5 * a(x) ** 1.6); soffio(o, 0, s, .62, 205, 205, 1, .0004, 99, r, 'b', x => .15 + 1.6 * b(x) ** 1.6); soffio(o, 0, s, .36, 540, 540, .8, .0004, 99, r, 'b', x => .12 + 1.6 * c(x) ** 1.7); soffio(o, 0, s, .17, 2500, 2500, .6, .0004, 99, r, 'b', x => .5 + .8 * b(x)); grani(o, 0, s, 700, 1100, 6500, .22, .0007, .0026, 1, r); }
/** Due mandibole che si chiudono sulla tela. */
function morso(o, r) { guscio(o, 0, .55, .75, r); guscio(o, .034, .85, .8, r); modo(o, .034, 142, .024, .9, .7, .015); soffio(o, .034, .10, .5, 1500, 700, .6, .001, .018, r); treno(o, .05, .13, .5, () => 170, .7, [[1300, 3, .8], [2700, 3, .6]], x => 1 - x, r, .0005, .5); }
/** Il colpo prende il guscio: crepa secca e schegge. */
function guscioFerito(o, r) { guscio(o, 0, 1, 1.25 + r() * .3, r); soffio(o, 0, .05, .8, 3200, 1700, .5, .0004, .006, r); modo(o, 0, 118, .030, .9, .8, .014); corpo(o, .001, [[252, .6, .024], [418, .5, .020]], .9, r, .1); for (let k = 0; k < 5; k++) guscio(o, .012 + r() * .09, .30 * r() + .08, .5 + r() * .4, r); grani(o, .01, .26, 26, 1400, 5200, .18, .0007, .003, 1.8, r); }
/** Il colpo entra nel molle: tonfo umido, uno schiocco di liquido, un filo di fiato. */
function molleFerito(o, r) { modo(o, 0, 92, .042, 1.3, 1, .02); modo(o, 0, 187, .028, .8, .8, .02); soffio(o, 0, .10, .75, 900, 260, .7, .001, .020, r, 'l'); modo(o, .028, 520, .016, .42, -.45, .012, .002); modo(o, .047, 690, .013, .30, -.5, .010, .002); treno(o, .02, .24, .35, x => 62 - 20 * x, .6, [[430, 5, 1], [980, 5, .6], [1900, 4, .25]], x => (1 - x) ** 1.4, r, .0016, .7); }
/** Una pulce sotto la ruota: tanti gusci piccoli che cedono insieme, poi sabbia. */
function schiaccia(o, r) { for (let k = 0; k < 20; k++) { const x = r() ** 1.5; guscio(o, x * .15, (1 - x * .6) * (.25 + .6 * r()), .38 + r() * .55, r); } modo(o, .008, 98, .034, 1.1, .8, .02); soffio(o, .004, .15, .55, 1900, 600, .6, .004, .032, r); modo(o, .05, 610, .015, .45, -.5, .012, .002); modo(o, .083, 440, .017, .35, -.45, .012, .002); soffio(o, .05, .30, .08, 2800, 1900, .7, .02, .07, r); }
/** L'ultimo fiato, le zampe che perdono il tempo, il peso che va giù. */
function muore(o, r) {
  treno(o, 0, 1.15, .85, x => 44 * (1 - .72 * x), .35, [[218, 5, 1], [437, 6, .8], [810, 6, .42], [1420, 5, .2]], x => campana(.10, .3)(x) * (1 - .4 * x), r, .0032, .45); soffio(o, .05, 1.3, .13, 1300, 480, .8, .10, .42, r);
  let t = .25; for (let k = 0; k < 8; k++) { guscio(o, t, .28 * (1 - k * .09), 1 + r() * .5, r); t += .05 + k * .028 + r() * .05; } const g = .98; modo(o, g, 58, .06, 1.0, 1, .03); modo(o, g, 129, .05, .8, .7, .03); modo(o, g, 246, .04, .55, .5, .03); soffio(o, g, .25, .7, 1100, 260, .6, .002, .045, r, 'l'); guscio(o, g + .05, .3, 1.6, r); pioggia(o, g + .03, .95, .14, r, 2400);
}
/** Il cuore di chi gioca, vita bassa: un battito al secondo (rate lo accelera), con sopra quel che un telefono sa dire. */
function cuore(o, r) { const n = 32000, un = (t, a, k) => { const u = foglio(.4); modo(u, 0, 49 * k, .060, a * 1.4, .7, .03, .004); modo(u, 0, 104 * k, .045, a, .5, .03, .003); modo(u, 0, 196 * k, .034, a * .95, .4, .03, .003); modo(u, 0, 322 * k, .026, a * .62, .3, .02, .002); soffio(u, 0, .12, a * .24, 420, 240, .8, .004, .022, r); for (let i = 0; i < u.length; i++) for (let j = (t * n | 0) + i; j < o.length; j += n) o[j] += u[i]; }; un(.02, 1, 1); un(.31, .68, 1.18); }

export function suoniBestie() {
  const S = { paguro_sveglio: colpo('paguro_sveglio', 2.5, .24, 101, sveglio), paguro_chela: colpo('paguro_chela', .85, .32, 105, chela), pulce_salto: colpo('pulce_salto', .28, .13, 106, salto), murena_esce: colpo('murena_esce', 2, .34, 109, esce), murena_tuffo: colpo('murena_tuffo', 1.4, .32, 110, tuffo), madre_verso: colpo('madre_verso', 4.3, .36, 113, madre), morso: colpo('morso', .26, .20, 114, morso), muore: colpo('muore', 2.0, .28, 121, muore) };
  for (let k = 0; k < 3; k++) S['paguro_passo' + k] = colpo('paguro_passo', .30, .20, 102 + k, passo);
  for (let k = 0; k < 2; k++) { S['pulce_verso' + k] = colpo('pulce_verso', .42, .13, 107 + k, verso); S['murena_verso' + k] = colpo('murena_verso', 1.5, .27, 111 + k, gola); S['ferito_guscio' + k] = colpo('ferito_guscio', .34, .23, 115 + k, guscioFerito); S['ferito_molle' + k] = colpo('ferito_molle', .32, .22, 117 + k, molleFerito); S['schiacciata' + k] = colpo('schiacciata', .42, .25, 119 + k, schiaccia); }
  S.onda = continuo(2.8, .22, 122, onda, SCHEDA.onda.meta); S.cuore = continuo(1, .17, 123, cuore, SCHEDA.cuore.meta); return S;
}
