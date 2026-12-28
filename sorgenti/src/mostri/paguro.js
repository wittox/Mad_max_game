// Il paguro gigante: un granchio eremita che al posto della conchiglia porta la scocca di un'auto. Accucciato è un relitto come gli altri; quando si alza esce dal pavimento sfondato, sotto il muso dell'auto.
// Assi della bestia: +Z avanti, +X a sinistra. La chela grossa è a destra. L'addome molle sale nell'abitacolo e si vede dalla portiera che manca.
import { Modello, V, TIPO, sm, mix } from '../attrezzi.js'; import { fbm, rum, caso } from '../rumore.js'; import { relitto } from '../recupero/carrozzeria.js';
import { guscio, molle, occhio, crosta, TINTE } from './pelle.js';
import { quadro, punto, verso, per, da, osso, snodo, piede, ss, misto, stringi, anelli, cono, cirripede, giuntura, gau, finito } from './gambe.js';

const TAU = Math.PI * 2, C = TINTE, tra = (a, b, t) => V.mix(a, b, stringi(t)), CORAZZA = [.150, .050, .024], CHIARO = [.34, .225, .14], GIUNTO = [.105, .020, .015], PUNTA = [.030, .022, .018];

// ================================================================ la scocca
const LUM = [.33, .52, .15], fianco = (x, z0, z1, y1) => p => Math.abs(p[0]) > x && p[2] > z0 && p[2] < z1 && p[1] < y1;
/** Per ogni donatore: che cosa manca (sempre la portiera sinistra, da lì si vede l'addome), dove la vernice è rimasta (come in luoghi/oggetti.js) e mezza larghezza, muso e cima della scocca */
const DON = {
  taxi: { op: { seme: 12 }, zona: fianco(.70, -1.0, .84, .85), w: .86, zf: 2.2, su: 1.33 },
  utilitaria: { op: { seme: 6, malconcia: .5 }, zona: fianco(.52, -.32, .62, .84), w: .70, zf: 1.5, su: 1.3 },
  furgone: { op: { seme: 9 }, zona: fianco(.70, -2.0, .62, 1.62), w: .88, zf: 2.1, su: 1.76 },
  pattuglia: { op: { seme: 14, malconcia: .8, det: .5 }, q: .30, zona: fianco(.70, -1.04, .88, .85), w: .90, zf: 2.45, su: 1.33 },
  campagna: { op: { seme: 3, det: .5 }, zona: fianco(.70, -.30, .82, 1.0), w: .90, zf: 2.2, su: 1.48 },
  coupe: { op: { seme: 5, malconcia: .8 }, q: .30, zona: fianco(.70, -1.0, .60, .72), w: .87, zf: 2.1, su: 1.02 },
};
/** Quarant'anni di sole e di sabbia: la stessa ricetta dei relitti sulla strada (invecchia e sole in luoghi/oggetti.js), così da fermo non si distingue */
function invecchia(M, s, q0, zona) {
  const n0 = M.p.length / 3, P = i => [M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]], K = M.c.slice(), T = Array.from({ length: n0 }, (_, i) => M.m[i * 4 + 3]), stinto = (c, q) => { const l = V.p(c, LUM); return V.mix(c, [l * 1.06 + .012, l + .010, l * .86 + .008], q); };
  const nudo = p => V.per(V.mix([.040, .035, .031], [.092, .049, .031], sm(-.28, .28, fbm(p[0] * 1.7 + s, p[2] * 1.5 + p[1] * 2.3 + 7, 2))), 1 + .5 * rum(p[0] * .8 + 9, p[2] * .8 + p[1] * .6 + s)), dai = (i, c, m) => { for (let j = 0; j < 3; j++) M.c[i * 3 + j] = c[j]; if (m) for (let j = 0; j < 4; j++) M.m[i * 4 + j] = m[j]; };
  const nuovo = (i, viva) => { const p = P(i), c = K.slice(i * 3, i * 3 + 3), l = V.p(c, LUM); if (!viva) return [V.per(nudo(p), l < .09 ? .8 : 1), [.66, .5, .48, TIPO.FERRO]]; const k = sm(-.32, .08, fbm(p[0] * 1.3 + s * 3.1 + p[1] * .7, p[2] * 1.3 + p[1] * 1.6 + s, 2)); return [V.mix(nudo(p), stinto(c, q0), k), [mix(.80, .62, k), 0, mix(.20, .44, k) - .10 * sm(.7, .2, p[1]), .11]]; };
  for (let i = 0; i < n0; i++) { const t = T[i], c = K.slice(i * 3, i * 3 + 3), l = V.p(c, LUM); if (t > .6 && t < 1.1) dai(i, [l * .5 + .018, l * .48 + .018, l * .42 + .016], [.32, 0, 0, TIPO.GOMMA]); else if (t > .3) dai(i, V.per(V.mix(c, [l * 1.05, l * .98, l * .86], .6), .72)); else if (t > .2) { dai(i, V.per(V.mix(c, [l * 1.12, l * .95, l * .80], .5), .62)); M.m[i * 4 + 2] = Math.min(M.m[i * 4 + 2], .48); } }
  const fatti = new Map(); for (let q = 0; q < M.i.length; q += 3) { const t = [M.i[q], M.i[q + 1], M.i[q + 2]]; if (T[t[0]] > .2) continue; const viva = zona(V.per(V.add(V.add(P(t[0]), P(t[1])), P(t[2])), 1 / 3)) ? 1 : 0; t.forEach((i, j) => { const k = i * 2 + viva; let d = fatti.get(k); if (d === undefined) { d = i; if (fatti.has(i * 2 + 1 - viva)) { d = M.p.length / 3; M.p.push(...P(i)); M.n.push(...M.n.slice(i * 3, i * 3 + 3)); M.c.push(0, 0, 0); M.m.push(0, 0, 0, 0); } fatti.set(k, d); dai(d, ...nuovo(i, viva)); } M.i[q + j] = d; }); }
  for (let i = 0; i < M.p.length / 3; i++) { const j = i * 3, t = M.m[i * 4 + 3]; if (t < .2) { const l = M.c[j] * .3 + M.c[j + 1] * .55 + M.c[j + 2] * .15; M.m[i * 4 + 2] = M.m[i * 4 + 2] * .40 - .08; for (let q = 0; q < 3; q++) M.c[j + q] = mix(M.c[j + q], l * [1.08, .97, .80][q], .25) * .80; } else if (t < .4 && M.m[i * 4 + 2] > .4) M.m[i * 4 + 2] *= .66; }
}
/** La scocca, più il pavimento sfondato: linguette di lamiera piegate in giù attorno al corpo. Stanno sotto y = 0, quindi da ferma sono sotto la sabbia e nessuno le vede */
function scocca(d) {
  const M = new Modello(), D = DON[d]; relitto(M, d, { senza: ['ruote', 'portieraSx', 'fari'], ...D.op }); invecchia(M, D.op.seme, D.q ?? .45, D.zona);
  const r = caso(D.op.seme * 7), zc = D.zf - 1.18, n = 13; M.ferro(.6, [.060, .042, .032], .7);
  for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU, w = TAU / n * .40, P = (b, q, y) => [Math.sin(b) * (D.w - .20) * q, y, zc + Math.cos(b) * .92 * q], l = .10 + .13 * r(), g = .74 + .12 * r(), s = (r() - .5) * .3; const A = P(a - w, 1, .05), B = P(a + w, 1, .05), E = P(a + w * .7 + s, g + .08, -l * .6), F = P(a - w * .7 + s, g + .06, -l * .5), T = P(a + s * 1.4, g, -l), o = V.n([-Math.sin(a), -.6, -Math.cos(a)]); M.poli([A, B, E, F], V.per(o, -1)); M.poli([F, E, T], V.per(o, -1)); }
  return M.fine();
}

// ================================================================ il corpo
/** Colore del guscio: chiazze e bordi chiari, punte scure */
const macchia = (a, b, s, f = 3) => (an, t) => V.per(tra(a, b, .5 + .9 * fbm(Math.cos(an) * f * .5 + s, Math.sin(an) * f * .5 + t * f * 1.4 + s * 3, 2)), .86 + .22 * Math.abs(rum(an * 2 + s, t * 9)));

/** Scudo della testa e del torace, attacchi delle zampe, bocca, e dietro l'addome molle che sale nell'auto. Origine al centro fra le anche */
function corpo() {
  const M = new Modello(), r = caso(41);
  // scudo: da dietro (molle, dentro l'auto) alla fronte con il rostro. Il solco a V divide la testa dal torace
  guscio(M, CORAZZA, 1.5); const S = [[-.62, .20, .16, 0, .14], [-.56, .34, .27, 0, .11], [-.36, .44, .36, 0, .06], [-.05, .485, .39, 0, .03], [.09, .43, .355, 0, .025], [.16, .455, .375, 0, .035], [.34, .455, .36, 0, .04], [.52, .40, .30, 0, .05], [.66, .33, .225, 0, .065], [.735, .26, .155, 0, .085], [.81, .003, .003, 0, .05]];
  const su = anelli(M, S, 16, { quad: 2.5, gonfia: (a, t) => { const y = Math.sin(a), x = Math.cos(a); return y > 0 ? .022 * Math.cos(x * 11) * (1 - Math.abs(x)) * ss(.45, .6, t) + .016 * gau(Math.abs(x) - .62, .14) - .05 * gau(Math.abs(x) - 1, .1) * ss(.5, .7, t) : -.05 * -y; }, colore: (a, t) => { const y = Math.sin(a); return t > .96 ? tra(CORAZZA, CHIARO, .6) : y < -.35 ? tra(CHIARO, C.pallido, .5) : V.per(tra(tra(C.pallido, CORAZZA, (t - .05) * 5), CHIARO, fbm(Math.cos(a) * 2.2, t * 5, 2) * 1.6 - .05), .8 + .3 * ss(.5, 1, t)); } });
  // rostro e denti della fronte
  guscio(M, CHIARO, 3); for (const [x, l] of [[0, .13], [.115, .085], [-.115, .085], [.225, .06], [-.225, .06]]) cono(M, [x, .235 - Math.abs(x) * .22, .705], [x * .6, .25, 1], .038, l);
  // tubercoli sullo scudo, peli sul bordo
  guscio(M, CHIARO, 4); for (let k = 0; k < 18; k++) { const a = .35 + 2.45 * r(), { p, n } = su(a, 6.2 + 3.3 * r()); cono(M, p, V.add(n, [0, 0, .5]), .016 + .014 * r(), .03 + .03 * r()); }
  for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const { p, n } = su(s > 0 ? .1 : Math.PI - .1, 6.2 + k * .8); cono(M, p, V.add(n, [0, .1, .7]), .022, .07 - k * .006); }
  cirripede(M, ...Object.values(su(1.15, 7.2)), .040, 1); cirripede(M, ...Object.values(su(1.4, 6.7)), .027, 2); cirripede(M, ...Object.values(su(.9, 6.8)), .022, 3);
  // anche: tre nodi per lato, con la pelle dello snodo
  for (const s of [1, -1]) for (const [x, y, z, R] of [[.27, -.10, .50, .165], [.40, -.13, .20, .16], [.41, -.12, -.14, .15]]) { guscio(M, V.per(CORAZZA, 1.05), 2.5); M.tornio([[R * .95, -.12], [R * 1.05, .02], [R * .62, .11]], 8, [s * x, y, z], V.n([s, -.12, z > .4 ? 1.1 : .15])); }
  // muso: cavità scura e carne, placche della bocca (quelle che si muovono sono i palpi)
  molle(M, [.055, .010, .010], 4, .9); M.tornio([[.13, -.05], [.145, .02], [.0004, .05]], 8, [0, -.075, .70], V.n([0, -.10, 1])); guscio(M, tra(CORAZZA, CHIARO, .45), 3); for (const s of [1, -1]) { M.con([s * .078, -.035, .755], null, 1, () => anelli(M, [[-.05, .04, .08], [.02, .070, .125, 0, -.02], [.062, .004, .01, -s * .015, -.05]], 6)); }
  // squame alla base degli occhi e delle antenne: peduncolo grosso in tre pezzi
  for (const s of [1, -1]) { guscio(M, CORAZZA, 3); M.con([s * .215, .085, .69], null, 1, () => { anelli(M, [[-.05, .05, .05], [.05, .062, .058], [.10, .05, .048, s * .01, 0], [.105, .044, .042, s * .01, 0], [.17, .048, .045, s * .03, .01], [.20, .003, .003, s * .04, .015]], 6); guscio(M, CHIARO, 4); cono(M, [s * .045, .03, .07], [s * .7, .25, 1], .024, .11); }); }
  // addome: molle, a segmenti, si arriccia nell'abitacolo verso la portiera che manca
  molle(M, C.pallido, 1.4, .75); const A = [[-.50, .24, .24, 0, .10], [-.72, .33, .33, .02, .20], [-.98, .395, .375, .07, .33], [-1.24, .40, .37, .13, .40], [-1.50, .37, .34, .17, .42], [-1.74, .30, .27, .15, .37], [-1.92, .19, .17, .10, .30], [-2.0, .003, .003, .06, .26]];
  anelli(M, A.reverse(), 10, { quad: 2, gonfia: a => .012 * Math.sin(a * 5), colore: (a, t) => { const i = Math.round(t * (A.length - 1)); return V.per(tra(C.pallido, [.20, .085, .085], .30 + .5 * Math.abs(rum(a * 1.3, t * 8)) + (i % 2 ? .25 : 0) - .25 * Math.sin(a)), i % 2 ? .62 : 1); } });
  guscio(M, CHIARO, 3); for (let k = 0; k < 3; k++) { const z = -.98 - k * .30, y = [.70, .76, .74][k]; M.con([.07 + k * .04, y - .345 + .345, z], null, 1, () => M.griglia((i, j) => { const a = (i / 6 - .5) * 1.7; return [Math.sin(a) * .36, Math.cos(a) * .36 - .335 + .012 * Math.sin(j * 1.57), (.5 - j / 2) * -.17]; }, 6, 2, {})); }
  return finito(M);
}

// ================================================================ zampe
/** Coscia (mero): schiacciata di lato, cresta di spine sul dorso. Lunga 1 */
function coscia() {
  const M = new Modello(), r = caso(7); giuntura(M, .085, [0, 0, .0], GIUNTO, 6); guscio(M, CORAZZA, 1.8);
  const su = anelli(M, [[.01, .045, .05], [.05, .062, .085], [.30, .064, .108, 0, .008], [.74, .086, .140, 0, .012], [.93, .106, .150], [1.0, .060, .085, 0, -.01]], 8, { quad: 1.75, gonfia: (a, t) => .034 * gau(Math.sin(a) - 1, .10) + .014 * gau(Math.sin(a) + 1, .10) + .006 * Math.sin(t * 9 + a * 2), colore: (a, t) => V.per(tra(CORAZZA, CHIARO, ss(.74, .86, t) * .95 - .1 + .5 * fbm(Math.cos(a) * 1.4, t * 4, 2) + (Math.sin(a) < -.4 ? .3 : 0)), t < .08 ? .7 : 1) });
  guscio(M, CHIARO, 4); for (let k = 0; k < 9; k++) { const { p, n } = su(1.5708 + (k % 2 ? .28 : -.22), 1.2 + k * .32); cono(M, p, V.add(n, [0, 0, .7]), .026, .055 + .04 * r()); } for (const s of [0, 1]) for (let k = 0; k < 2; k++) { const { p, n } = su(s ? -.5 : 3.64, 1.6 + k * .8); cono(M, p, V.add(n, [0, 0, .6]), .017, .04); } return finito(M);
}
/** Gamba: polso corto (carpo) e tibia (propodo) con lo snodo in mezzo. Lunga 1 */
function gamba() {
  const M = new Modello(), r = caso(17); giuntura(M, .088, [0, -.02, .0], GIUNTO, 6); guscio(M, CORAZZA, 1.8);
  const su = anelli(M, [[-.03, .045, .055, 0, .03], [.03, .076, .100, 0, .025], [.25, .094, .124, 0, .02], [.315, .044, .052], [.36, .070, .092], [.62, .056, .082], [.90, .060, .078], [1.0, .034, .040]], 8, { quad: 1.8, gonfia: (a, t) => .028 * gau(Math.sin(a) - 1, .12) + .005 * Math.sin(t * 13 + a * 2), colore: (a, t) => t > .40 && t < .46 ? [.13, .028, .020] : V.per(tra(CORAZZA, CHIARO, -.05 + .6 * fbm(Math.cos(a) * 1.4 + 3, t * 5, 2) + ss(.84, .95, t) * .8 + (Math.sin(a) < -.4 ? .3 : 0) + .5 * gau(t - .66, .07)), 1) });
  guscio(M, CHIARO, 4); for (let k = 0; k < 10; k++) { const { p, n } = su(1.5708 + (k % 2 ? .30 : -.26), k < 3 ? 1 + k * .45 : 4.15 + (k - 3) * .24); cono(M, p, V.add(n, [0, 0, .75]), .024, .05 + .045 * r()); } return finito(M);
}
/** Dito: artiglio lungo e curvo che si pianta nella sabbia, punta scura, due file di setole. Dall'origine a [0, 0, 1] */
function dito() {
  const M = new Modello(); giuntura(M, .058, [0, 0, 0], GIUNTO, 6); guscio(M, CORAZZA, 2.4); const cur = t => .13 * Math.sin(Math.PI * t ** .9) * (1 - .15 * t);
  const su = anelli(M, [0, .07, .3, .56, .80, 1].map((t, i) => [t, [.034, .048, .043, .034, .020, .0006][i], [.042, .064, .060, .047, .028, .0006][i], 0, cur(t)]), 6, { gira: 1.5708, quad: 2.6, gonfia: a => .006 * Math.cos(a * 4), colore: (a, t) => tra(tra(CORAZZA, CHIARO, .7 - t * 1.6 + .5 * fbm(a, t * 4, 2)), PUNTA, (t - .74) * 6) });
  guscio(M, [.10, .062, .038], 4); for (let k = 0; k < 6; k++) { const { p, n } = su(k % 2 ? -.95 : 4.09, 1.3 + k * .34); cono(M, p, V.add(n, [0, 0, .5]), .011, .05, 3); } return finito(M);
}
/** Zampetta sottile a tre pezzi con la pinzetta: tiene la scocca (dietro) e fa da palpo della bocca. Lunga 1, piegata in su */
function zampetta() {
  const M = new Modello(); guscio(M, CHIARO, 3); anelli(M, [[0, .06, .065], [.12, .085, .09, 0, .03], [.40, .055, .06, 0, .11], [.48, .070, .08, 0, .115], [.72, .044, .05, 0, .055], [.82, .058, .070, 0, .03], [1, .003, .003]], 5, { quad: 2.1, colore: (a, t) => V.per(tra(CORAZZA, CHIARO, .45 + .6 * rum(a, t * 6)), t > .3 && t < .4 || t > .6 && t < .7 ? .45 : 1) }); guscio(M, [.12, .075, .045], 4); for (let k = 0; k < 2; k++) cono(M, [k % 2 ? .03 : -.03, .06 - k * .012, .80 + k * .045], [k % 2 ? .6 : -.6, .9, 1], .014, .10, 3); return finito(M);
}
// ================================================================ chele
/** Polso delle chele: corto, gonfio, pieno di spine davanti. Lungo 1 */
function polso() {
  const M = new Modello(), r = caso(23); giuntura(M, .23, [0, 0, 0], GIUNTO, 6); guscio(M, CORAZZA, 1.6);
  const su = anelli(M, [[-.05, .15, .16], [.12, .30, .31], [.62, .39, .41, 0, .02], [.86, .31, .33], [.93, .20, .22]], 9, { quad: 2.3, colore: macchia(CORAZZA, CHIARO, 5) }); guscio(M, CHIARO, 4); for (let k = 0; k < 9; k++) { const { p, n } = su(.3 + 2.5 * r(), 1.1 + 1.6 * r()); cono(M, p, V.add(n, [0, 0, .6]), .055, .13 + .08 * r()); } return finito(M);
}
/** La mano: palmo e dito fisso. L: lunga, W, H: mezze misure del palmo, grossa: piena di tubercoli, molari e cirripedi. Il dito mobile sta sopra, cerniera in [0, H * .34, L * .56] */
function mano(L, W, H, grossa) {
  const M = new Modello(), r = caso(grossa ? 31 : 37), k = L; giuntura(M, W * .42, [0, 0, 0], GIUNTO, 6); guscio(M, CORAZZA, grossa ? 1.3 : 2);
  const S = [[-.02, .42, .40, 0, 0], [.05, .74, .76, 0, 0], [.17, .97, .98, 0, .01], [.34, 1.03, 1.05, 0, .0], [.47, .98, .96, 0, -.05], [.56, .80, .62, 0, -.36], [.68, .64, .44, 0, -.50], [.84, .45, .31, 0, -.49], [.95, .20, .15, 0, -.33], [1, .004, .004, 0, -.20]].map(([z, w, h, x, y]) => [z * k, w * W, h * H, x, y * H]);
  const su = anelli(M, S, grossa ? 13 : 9, { quad: 2.45, gonfia: (a, t) => (grossa ? .016 : .006) * (Math.max(0, rum(Math.cos(a) * 3.1 + 4, t * 9 + Math.sin(a) * 3)) * 1.6) + W * .05 * gau(Math.sin(a) - .8, .2) * ss(.5, .3, t), colore: (a, t) => tra(tra(tra(CORAZZA, CHIARO, .15 + 1.0 * fbm(Math.cos(a) * 1.8 + 8, t * 4 + Math.sin(a), 2) + (Math.sin(a) < -.5 ? .3 : 0)), C.sale, (t - .60) * 1.5), PUNTA, (t - .87) * 7) });
  guscio(M, CHIARO, 4); for (let q = 0; q < (grossa ? 26 : 9); q++) { const a = q % 3 ? -.25 + 3.6 * r() : (q % 2 ? .05 : 3.09), j = .9 + (grossa ? 3.8 : 3.2) * r(), { p, n } = su(a, j), g = grossa ? .7 + .8 * r() : .5; cono(M, p, V.add(n, [0, 0, .35]), .026 * g, .030 * g + (q % 3 ? 0 : .025), grossa ? 4 : 3); }
  // denti: molari tondi nella grossa, punte fini nella sottile
  guscio(M, C.sale, 4, .4); for (let q = 0; q < (grossa ? 5 : 5); q++) { const t = grossa ? .60 + q * .072 : .60 + q * .055, { p } = su(1.5708, 5.2 + q * .62); grossa ? cono(M, p, [0, 1, 0], .040 - q * .003, .040 + (q === 1 ? .02 : 0), 5) : cono(M, p, [0, 1, .2], .012, .03); }
  if (grossa) for (const [a, j, R, s] of [[2.35, 2.2, .052, 1], [2.65, 2.7, .040, 2], [2.1, 2.75, .034, 3], [.6, 3.3, .036, 5], [2.95, 3.1, .030, 7]]) { const { p, n } = su(a, j); cirripede(M, p, n, R, s); }
  return finito(M);
}
/** Dito mobile della chela grossa: origine nella cerniera, chiuso è disteso lungo +Z con i denti sotto */
function pinza() {
  const M = new Modello(), r = caso(43); giuntura(M, .085, [0, 0, 0], GIUNTO, 6); guscio(M, CORAZZA, 1.6); const su = anelli(M, [[-.04, .06, .06], [.0, .105, .10, 0, .0], [.09, .118, .105, 0, .035], [.20, .102, .092, 0, .055], [.34, .074, .066, 0, .04], [.44, .036, .032, 0, -.02], [.485, .002, .002, 0, -.06]], 9, { quad: 2.3, gonfia: (a, t) => .010 * Math.max(0, rum(Math.cos(a) * 3 + 9, t * 8)), colore: (a, t) => tra(tra(tra(CORAZZA, CHIARO, .3 + fbm(Math.cos(a) * 2, t * 4 + 6, 2)), C.sale, (t - .35) * 1.4), PUNTA, (t - .78) * 6) });
  guscio(M, CHIARO, 4); for (let q = 0; q < 10; q++) { const { p, n } = su(.5 + 2.1 * r(), 1.2 + 2.6 * r()); cono(M, p, V.add(n, [0, 0, .3]), .020, .026, 4); } guscio(M, C.sale, 4, .4); for (let q = 0; q < 4; q++) { const { p } = su(-1.5708, 2.3 + q * .7); cono(M, p, [0, -1, 0], .034 - q * .003, .034, 5); } return finito(M);
}
// ================================================================ testa
/** Occhio: peduncolo con la strozzatura, cornea nera che abbraccia la punta. Lungo 1 (la cornea arriva in cima) */
function occhi() {
  const M = new Modello(); guscio(M, [.27, .155, .085], 3); anelli(M, [[0, .10, .10], [.08, .145, .145], [.46, .108, .108], [.80, .160, .160]], 8, { quad: 2, colore: (a, t) => tra([.30, .17, .09], Math.sin(a * 1) > .3 ? [.13, .034, .022] : [.36, .25, .16], t * 1.4) }); occhio(M); anelli(M, [[.72, .15, .15], [.80, .183, .183], [.90, .178, .178], [.97, .115, .115], [1, .004, .004]], 10, { quad: 2 }); guscio(M, CHIARO, 4); for (let k = 0; k < 4; k++) { const a = .4 + k * .78; cono(M, [Math.cos(a) * .15, Math.sin(a) * .15, .74], [Math.cos(a) * .8, Math.sin(a) * .8, 1], .02, .11, 3); } return finito(M);
}
/** Un pezzo di antenna, lungo 1 e largo 1 (lo assottiglia la posa) */
function filo() { const M = new Modello(); guscio(M, [.21, .095, .05], 6); anelli(M, [[0, 1, 1], [1.0, .78, .78]], 4, { quad: 2, colore: (a, t) => t < .5 ? [.36, .24, .15] : [.15, .06, .035] }); return finito(M); }

// ================================================================ la posa
/** Zampe che camminano: anca nel corpo, posto comodo del piede (dal centro della bestia, a terra), sfasamento, quando esce dalla sabbia mentre si alza */
const ZAMPE = [
  { s: 1, a: [.50, -.14, .23], c: [1.62, 1.66], f: 0, e: .20 }, { s: -1, a: [-.50, -.14, .23], c: [-1.66, 1.60], f: .5, e: .29 },
  { s: 1, a: [.51, -.13, -.12], c: [1.80, -.12], f: .54, e: .36 }, { s: -1, a: [-.51, -.13, -.12], c: [-1.76, -.18], f: .04, e: .44 },
];
const L1 = .92, L2 = .90, L3 = .72, FALCATA = 1.75, DUTY = .60, NFILO = 9;
/** Uscire a scatti: metà, un respiro, il resto */
const scatti = e => .52 * ss(0, .34, e) + .08 * ss(.34, .6, e) + .40 * ss(.6, .92, e), molla = (a, b, x) => { const t = stringi((x - a) / (b - a)); return t >= 1 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(t * 7.5) * (1 - t); };

function posa(b, t, terra, metti) {
  const D = DON[b.scocca] || DON.taxi, an = b.anima || (b.anima = {}), se = b.seme || 0, vivo = b.stato !== 'muore', T = t + se * 20, al = stringi(b.alza ?? 1), cp = b.colpo || 0, sr = Math.sin(b.rotta), cr = Math.cos(b.rotta);
  const M = b.stato === 'muore' ? t : 0, morto = ss(0, .75, M), sto = b.stato === 'stordito' ? ss(0, .3, t) * (1 - 0) : 0, v = Math.hypot(b.vx || 0, b.vz || 0), fuga = b.stato === 'fugge' || b.stato === 'paura' ? 1 : 0;
  const qui = (x, z) => [b.x + cr * x + sr * z, b.z - sr * x + cr * z], suolo = (x, z) => { const p = qui(x, z); return terra(p[0], p[1]); };
  // il terreno sotto: quota e pendenza su quattro punti
  const g0 = suolo(.85, 1.2), g1 = suolo(-.85, 1.2), g2 = suolo(.85, -1.4), g3 = suolo(-.85, -1.4), gc = terra(b.x, b.z), media = (g0 + g1 + g2 + g3) * .125 + gc * .5, pG = Math.atan2((g0 + g1 - g2 - g3) / 2, 2.6), rG = Math.atan2((g0 + g2 - g1 - g3) / 2, 1.7), aria = stringi((b.y - gc - .12) / .5), base = aria > 0 ? Math.max(b.y, media) : media;
  // l'alzata: prima un tremito, poi il muso della scocca, poi due spinte
  const trema = al > 0 && al < 1 ? Math.sin(al * 190) * ss(0, .04, al) * ss(.34, .10, al) : 0, s1 = .30 * molla(.05, .24, al) + .70 * molla(.27, .66, al), sm1 = .45 * molla(.03, .20, al) + .55 * molla(.25, .60, al), fuori = al > .012;
  // passo: chi gira sul posto muove le zampe lo stesso
  if (an.r !== undefined) { let d = b.rotta - an.r; d -= Math.round(d / TAU) * TAU; if (Math.abs(d) < .6) an.g = (an.g || 0) + Math.abs(d) * (2.6 - 1.7 * ss(.1, 1.2, v)); an.vg = (an.vg || 0) * .85 + Math.min(1, Math.abs(d) * 30) * .15; } an.r = b.rotta;
  const metri = (b.passi || 0) + (an.g || 0), F = metri / FALCATA * TAU, mu = stringi(v / .7 + (an.vg || 0) * 1.4) * (1 - aria) * (vivo ? 1 : 0), corsa = ss(3.4, 5.5, v), dir = v > .15 ? [(b.vx) / v, (b.vz) / v] : [sr, cr], spinta = ss(.1, 1.3, v);
  // attacco: carica 0-.45, colpo .45-.6, recupero fino a 1.1. Il colpo della chela grossa
  const att = b.stato === 'attacca', ca = att ? ss(0, .40, t) * (1 - ss(.44, .60, t)) : 0, co = att ? ss(.44, .60, t) * (1 - ss(.68, 1.10, t)) : 0, resp = Math.sin(T * 1.7);
  // corpo
  const H = misto(-.42, 1.05 - .13 * corsa - .44 * sto - .16 * cp + .10 * ca - .14 * co - .74 * morto * (1 - .1 * Math.sin(M * 9) * Math.exp(-M * 3)), s1) + (.035 * Math.sin(F * 2 + .6) * mu + .012 * resp) * s1;
  const avanti = misto(.45, .78 - .22 * ca + .30 * co, s1), muso = (pG * .75 + .06 * Math.sin(F * 2) * mu + .10 * ca - .16 * co - .12 * cp + .05 * corsa * -1 - .14 * sto) * s1 + .15 * morto, giro = .055 * Math.sin(F + .5) * mu + .16 * ca - .20 * co + .03 * Math.sin(T * .7) * (vivo ? 1 : 0), rol = (rG * .75 + .035 * Math.sin(F) * mu + .05 * Math.sin(T * 1.3) * sto) * s1, pc = qui(.02 * Math.sin(F) * mu, avanti), CO = quadro(pc[0], base + H, pc[1], b.rotta + giro, muso, rol);
  // scocca: da ferma segue il terreno, mezza affondata; in piedi sta inclinata sul dorso con il muso in su, e arriva sempre un attimo dopo il corpo
  if (M < .05 || an.v0 === undefined) an.v0 = v; const via = stringi((an.v0 || 0) / 6), ca1 = ss(.10, .55, M), rimb = M > .55 ? Math.abs(Math.sin((M - .55) * 9)) * .12 * Math.exp(-(M - .55) * 5) : 0, verso1 = b._cade ? -b._cade : se > .5 ? 1 : -1, vola = via * Math.sin(Math.PI * ss(.05, .75, M)) * .9;
  const alto = .93 - .13 * corsa - .40 * sto - .12 * cp + (.035 * Math.sin(F * 2 - .1) * mu + .015 * Math.sin(T * 1.7 - .6)), affonda = -.09 - .02 * se, respiro = al < .012 ? .010 * Math.max(0, Math.sin(T * .9)) ** 3 : 0;
  let yS = misto(affonda, misto(alto, .02 + rimb, ca1), s1) + trema * .014 + vola * 1.0, pS = misto(0, misto(.255 + .05 * Math.sin(F * 2 - .8) * mu + .10 * ca - .13 * co - .10 * cp - .06 * sto - .05 * corsa, .10, ca1), sm1) + pG * (1 - .3 * s1) + trema * .008 + respiro * .35, rS = misto((se - .5) * .05 + .03 * Math.sin(al * 21) * ss(0, .2, al) * ss(.8, .4, al), .05 * Math.sin(F - .5) * mu + .025 * Math.sin(T * .8) + .12 * sto * Math.sin(T * 1.6), s1) + rG * (1 - .3 * s1) + verso1 * ca1 * misto(.30, 2.75, via), zS = misto(0, misto(-.86 - .10 * ca + .18 * co, .55 - D.zf, ca1), s1);
  // coricata su un fianco o sul tetto: la scocca appoggia su quello che ha sotto
  if (ca1 > 0) { const c = Math.cos(rS - rG), s = Math.abs(Math.sin(rS - rG)); yS = misto(yS, Math.max(c > 0 ? s * D.w * .82 : 0, s * D.w * .82 - c * D.su * .93) + rimb + vola - .07, ca1); }
  const sotto = M > 1.75 ? ss(1.75, 2.5, M) * 1.6 : 0, ps = qui(verso1 * -.35 * ca1 * (1 + via), zS), SC = quadro(ps[0], base + yS + respiro - sotto, ps[1], b.rotta + giro * .55, pS, rS); metti('scocca', 0, da(SC));
  // da ferma: solo un'antenna, che esce dal bordo del parafango come quella della radio. Si muove anche quando non c'è vento
  const finta = ss(.10, .02, al); if (!fuori || finta > 0) { let p = punto(SC, -D.w * .80, .52, D.zf - .80); const N = NFILO, l = .125 * finta; for (let k = 0; k < N; k++) { const u = k / N, w = .05 + .10 * u + (.10 * Math.sin(T * .9 - u * 2.2) * Math.sin(T * .23) + .03 * Math.sin(T * 7 - u * 5) * Math.max(0, Math.sin(T * .37)) ** 6) * u, d = V.n([sr * -w - cr * w * .6, 1, cr * -w + sr * w * .6]), q = V.add(p, d, l); metti('filo', k, osso(p, q, [sr, 0, cr], .0095 * (1 - .75 * u), .0095 * (1 - .75 * u), l * 1.03)); p = q; } }
  if (!fuori) return;
  if (sotto) CO[13] -= sotto; metti('corpo', 0, da(CO));
  // ---------------- zampe
  const mem = an.piedi || (an.piedi = [{}, {}, {}, {}]); ZAMPE.forEach((z, k) => {
    const e = stringi((al - z.e) / .30), A = punto(CO, z.a[0], z.a[1], z.a[2]); if (e <= 0) return; const largo = 1 + .10 * sto + .05 * ca, casa = qui(z.c[0] * largo, z.c[1] * (1 - .04 * corsa) - .10 * corsa), q = piede(mem[k], metri, FALCATA, z.f, DUTY, casa, dir, spinta), lato = verso(CO, z.s, 0, 0), alz = q[2] * mu;
    let y = terra(q[0], q[1]), P = [q[0], y - .045 + alz * (.30 + .12 * corsa), q[1]];
    if (e < 1) { const u = scatti(e), bx = qui(z.s * .75, z.c[1] * .5 + .35), sotto1 = [bx[0], base - .75, bx[1]]; P = [misto(sotto1[0], P[0], u), misto(sotto1[1], P[1], u) + Math.sin(Math.PI * stringi(u * 1.02)) ** .8 * 1.05, misto(sotto1[2], P[2], u)]; }
    if (aria > 0) P = V.mix(P, [A[0] + lato[0] * .9 + sr * .25 * Math.sin(T * 9 + k * 2), A[1] - .75 + .2 * Math.sin(T * 11 + k * 1.7), A[2] + lato[2] * .9 + cr * .25 * Math.sin(T * 9 + k * 2)], aria);
    if (morto > 0) { const c = ss(.05 + k * .06, .75 + k * .07, M), scalcia = Math.sin(M * 26 + k * 2) * .10 * ss(1.3, .3, M); P = V.mix(P, punto(CO, z.s * (.40 + scalcia), -.30 - scalcia, z.a[2] + .34 - (k > 1 ? .30 : 0)), c); P[1] = Math.max(P[1], terra(P[0], P[2]) + .07 * c - sotto); }
    // caviglia: il dito scende quasi dritto, con la punta un po' in fuori; quando la zampa si alza si piega indietro
    const d3 = V.n([-lato[0] * (.36 - .5 * alz) + (-dir[0]) * .28 * alz, 1, -lato[2] * (.36 - .5 * alz) + (-dir[1]) * .28 * alz]); let K = V.add(P, morto > .5 ? V.mix(d3, V.n(V.add(lato, [0, .3, 0])), ss(.5, 1, morto)) : d3, L3); const polo = V.add(V.add(V.per(lato, .55), [0, .85, 0]), [sr, 0, cr], k < 2 ? .10 : -.22), [G, K1] = snodo(A, K, L1, L2, polo); if (V.l(V.sub(K1, K)) > .02) P = V.add(P, V.sub(K1, K)), K = K1;
    const su1 = V.add([0, 1, 0], lato, .2); metti('coscia', k, osso(A, G, su1, 1, 1)); metti('gamba', k, osso(G, K, V.add([0, .7, 0], lato, .9), 1, 1)); metti('dito', k, osso(K, P, V.add([0, .25, 0], lato), 1, 1));
  });
  // ---------------- chele: fuori dopo le zampe, la grossa per ultima
  const apre = b.apre || 0, occ = qui(0, 3), av = verso(CO, 0, 0, 1), su = verso(CO, 0, 1, 0), lx = verso(CO, 1, 0, 0), loc = p => punto(CO, p[0], p[1], p[2]);
  for (const s of [-1, 1]) {
    const grossa = s < 0, e0 = grossa ? .60 : .52, e = scatti(stringi((al - e0) / .30)); if (e <= 0) continue; const A = loc([s * .33, -.12, .60]), on = Math.sin(F + (s > 0 ? 0 : Math.PI)) * mu, off = Math.sin(T * .8 + s) * .02;
    // polso e verso della mano nel corpo: a riposo raccolta davanti come uno scudo, in corsa più alta, carica in alto e indietro, colpo in avanti e giù
    let W = grossa ? [-.50, -.27 + .03 * on + off, 1.00] : [.42, -.36 + .04 * on - off, .98], Q = grossa ? [.26, -.10, 1] : [-.24, -.16, 1], ap = apre * (grossa ? .8 : .55) + .06 + (vivo ? .05 * Math.max(0, Math.sin(T * (grossa ? 1.1 : 1.9) + s)) : 0);
    if (corsa > 0) W = V.add(W, [0, .10 * corsa, -.06 * corsa]);
    if (ca > 0) { W = V.mix(W, grossa ? [-.72, .42, .80] : [.52, -.20, .92], ca); Q = V.mix(Q, grossa ? [.10, .62, .8] : [-.15, .05, 1], ca); ap = misto(ap, grossa ? .95 : .5, ca); }
    if (co > 0) { W = V.mix(W, grossa ? [-.16, -.18, 1.42] : [.46, -.30, .85], co); Q = V.mix(Q, grossa ? [.10, -.34, 1] : [-.3, -.1, 1], co); ap = misto(ap, grossa ? .5 * ss(.68, .50, t) : .2, co); }
    if (cp > 0 && vivo) W = V.mix(W, [s * .30, .06, .92], cp * .5), Q = V.mix(Q, [-s * .7, .1, 1], cp * .5);
    if (sto > 0) W = V.add(W, [s * .16, -.12, .05], sto), Q = V.add(Q, [s * .3, -.25, 0], sto), ap = misto(ap, .5, sto);
    if (morto > 0) W = V.mix(W, [s * .34, -.38, .92], morto), Q = V.mix(Q, [-s * .9, -.10, .7], morto), ap = misto(ap, .35 * (1 - ss(1, 1.6, M)), morto);
    if (e < 1) { W = V.mix([s * .20, -.75, .30], W, e); W[1] += .22 * Math.sin(Math.PI * e); Q = V.mix([-s * .3, -.3, 1], Q, e); }
    let w = loc(W); const [G, w1] = snodo(A, w, grossa ? .50 : .46, grossa ? .44 : .38, V.add(V.add(V.per(lx, s * 1.0), su, -.25), av, -.15)), qv = V.n(verso(CO, ...Q)), L = grossa ? 1.12 : .74; w = w1; const suolo1 = terra(w[0] + qv[0] * L * .6, w[2] + qv[2] * L * .6) + (grossa ? .30 : .13); if (w[1] + qv[1] * L * .6 < suolo1 && e >= 1) w[1] = Math.min(w[1] + .4, suolo1 - qv[1] * L * .6);
    const gira = V.n(V.add(V.per(su, 1), lx, s * (grossa ? .55 : .75))), Y = V.n(V.add(gira, qv, -V.p(gira, qv))); metti('coscia', 4 + (grossa ? 0 : 1), osso(A, G, V.add(su, lx, s * .3), grossa ? 1.6 : 1.05, grossa ? 1.35 : .9)); metti('polso', grossa ? 0 : 1, osso(G, w, Y, grossa ? .54 : .29, grossa ? .54 : .29)); metti(grossa ? 'chela' : 'pinzetta', 0, osso(w, V.add(w, qv), Y, 1, 1, 1));
    const Hm = grossa ? .300 : .115, cz = L * .53, cy = Hm * .40, ce = V.add(V.add(w, qv, cz), Y, cy), an1 = -.06 + ap * (grossa ? .82 : .62), dq = V.add(V.per(qv, Math.cos(an1)), Y, Math.sin(an1)), dY = V.add(V.per(Y, Math.cos(an1)), qv, -Math.sin(an1)); if (grossa) metti('pinza', 0, osso(ce, V.add(ce, dq), dY, 1.32, 1.28, 1.20)); else metti('dito', 4, osso(ce, V.add(ce, dq, .36), dY, .92, .72));
  }
  // ---------------- zampette che tengono la scocca: dal corpo al bordo del pavimento, danno uno strattone ogni tanto
  const ez = ss(.30, .55, al) * (1 - ca1); if (ez > .01) for (let k = 0; k < 4; k++) { const s = k % 2 ? -1 : 1, dietro = k > 1, A = loc([s * .36, .02, dietro ? -.50 : -.30]), B = punto(SC, s * (D.w - .10), .05 + .02 * Math.sin(T * 2.3 + k * 2), D.zf - (dietro ? 1.95 : 1.55) + .04 * Math.sin(T * 1.7 + k)); metti('zampetta', k, osso(A, B, V.add(V.per(su, -.7), lx, s * .8), .62 * ez, .62 * ez)); }
  // ---------------- palpi della bocca: vibrano sempre, di più quando attacca
  const eb = ss(.62, .82, al); if (eb > .01) for (let k = 0; k < 4; k++) { const s = k % 2 ? -1 : 1, est = k > 1, f = vivo ? Math.sin(T * (13 + 9 * ca) + k * 1.9) * (.5 + .5 * Math.sin(T * 1.1 + k)) : 0, A = loc([s * (est ? .15 : .06), -.10, .73]), B = loc([s * (est ? .115 : .035) + s * .02 * f, -.34 + .02 * f + .03 * morto, .80 + .035 * f + (est ? .05 : 0)]); metti('zampetta', 4 + k, osso(A, B, av, (est ? .40 : .30) * eb, (est ? .40 : .30) * eb)); }
  // ---------------- occhi: gli ultimi a uscire, prima uno e poi l'altro; rientrano quando lo si ferisce
  for (const s of [1, -1]) { const e = scatti(stringi((al - (s > 0 ? .74 : .80)) / .20)) * (1 - .45 * stringi(cp * 1.4)); if (e <= .02) continue; const gu = vivo ? Math.sin(T * .53 + s * 1.2) * .22 + Math.sin(T * 1.9 + s) * .05 : 0, A = loc([s * .095, .20, .70]), d = verso(CO, s * (.42 - .15 * corsa + .25 * sto) + gu * .5, 1.0 - .75 * sto - .9 * morto + .1 * Math.sin(T * .7 + s * 2), .46 + .35 * corsa + gu * s * .3 + .4 * morto + .25 * Math.sin(T * 3 + s) * sto), l = .40 * misto(.35, 1, e); metti('occhio', s > 0 ? 0 : 1, osso(A, V.add(A, V.n(d), l), V.add(av, su, -.2), .40, .40)); }
  // ---------------- antenne: due lunghe che frustano piano, due corte che battono in fretta
  const ea = ss(.66, .96, al); if (ea > .02) { let c = 0; const vento = [-dir[0] * v * .05, 0, -dir[1] * v * .05];
    for (const s of [1, -1]) { let p = loc([s * .262, .10, .88]), N = NFILO, l = .235 * ea; const f = T * 1.25 + s * 1.9, sc = vivo ? 1 + 1.2 * cp : .15; for (let k = 0; k < N; k++) { const u = k / (N - 1), d = V.n(V.add(V.add(verso(CO, s * (.30 + .62 * u + .30 * sc * Math.sin(f - u * 2.6)), .92 - 1.10 * u * u + .26 * sc * Math.sin(f * .8 - u * 2.2) - 1.2 * morto - .5 * sto, .85 - .62 * u + .20 * sc * Math.sin(f * 1.3 - u * 3)), vento, u * 1.4), [0, -.25 * u, 0])), q = V.add(p, d, l), g = Math.max(.0042, .019 * (1 - u * .86)); if (morto && q[1] < media) q[1] = media + .02; metti('filo', c++, osso(p, q, su, g, g)); p = q; } }
    for (const s of [1, -1]) { let p = loc([s * .05, .165, .76]); const f = vivo ? T * 6 + s : 0; for (const [k, l, x, y, z] of [[0, .13, .15, .55, 1], [1, .12, .12, 1.0, .55], [2, .10, .35, .45, 1]]) { const w = k === 2 ? .35 * Math.max(0, Math.sin(f)) ** 3 : .07 * Math.sin(f * .3), q = V.add(p, V.n(verso(CO, s * (x + w * .5), y - w * 1.6 - morto, z + w)), l * ea), g = [.017, .013, .0085][k]; metti('filo', c++, osso(p, q, su, g, g)); p = q; } }
  }
}

export default {
  id: 'paguro', donatori: Object.keys(DON),
  parti: {
    corpo: { forma: corpo, n: 1 }, coscia: { forma: coscia, n: 6 }, gamba: { forma: gamba, n: 4 }, dito: { forma: dito, n: 5 }, polso: { forma: polso, n: 2 },
    chela: { forma: () => mano(1.12, .285, .300, true), n: 1 }, pinza: { forma: pinza, n: 1 }, pinzetta: { forma: () => mano(.74, .105, .115, false), n: 1 },
    zampetta: { forma: zampetta, n: 8 }, occhio: { forma: occhi, n: 2 }, filo: { forma: filo, n: 24 },
    scocca: { lamiera: true, n: 1, forme: Object.fromEntries(Object.keys(DON).map(d => [d, () => scocca(d)])) },
  },
  posa,
};
