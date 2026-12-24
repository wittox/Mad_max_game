// Trampoli (id stambecco): l'auto della vedetta che sta in cima alla montagna. Una piccola utilitaria tonda degli anni 60, segata dietro i sedili e issata su ponti da trattore: fin lassù non ci arriva nient'altro.
//   Dal ripetitore viene la parabola: foderata di pezzi di specchio manda lampi di sole a chi sta lontano, e nel suo fuoco una pentola nera bolle l'acqua.
//   Dietro il tetto c'è la coffa: un sedile tagliato, una ringhiera di tubi, un telo per l'ombra, il cannocchiale, la sirena a manovella, la corda con il rampino. Ci si sale dai pioli sul fianco destro.
//   Dalla strada vengono cassone e sponde di un pick-up, la portiera sinistra di un altro pick-up, la destra di un taxi, i pannelli di un autobus e di un taxi che riparano la coffa, il camino di un autocarro, un guardrail per pedana, un cartello di curva per sponda.
import { Modello, TIPO, V, lim, mix, sm, curvaPunti, morbida, ruota } from '../attrezzi.js';
import { ruotaMezzo, motoreV, sedile } from '../pezzi.js';
import { trave as barra, asta, bidone } from '../grandi.js';
import { rum } from '../rumore.js';
import { DONATORI, numero, portiera, vetroPortiera, fanaleDi, toppaCarrozzeria, sedileDi } from '../recupero/carrozzeria.js';
import { guardrail, segnale, cinghia, sacco } from '../recupero/strada.js';
import { passi, tratti, tuboC, vissuta, pelle, suPelle, orlo, finestra, sagoma, trave, dado, tirante, tavola, piede, sposta, matassa, cassetta, quadrante, staffa, fondo, stinta, bruciata, piattoSpecchi, FUOCO, corona, fanale, cannocchiale, sirena, pentola, straccio } from './_stambecco_forma.js';

// ------------------------------------------------------------------ colori e misure comuni
const SENAPE = [.29, .215, .10], GRAFITE = [.045, .042, .039], BRUNO = [.075, .055, .040], CREMA = [.24, .205, .145], MINIO = [.115, .042, .028], NERO = [.045, .042, .039], TUBI = [.105, .094, .083], DENTRO = [.13, .108, .078], CAMPAGNA = DONATORI.campagna.vernice, P2 = Math.PI / 2;
// tutta la carrozzeria è disegnata più in basso e poi alzata di RIALZO: telaio, cabina e carico insieme
const RIALZO = .14;

// ------------------------------------------------------------------ cabina: pianta tonda a ogni altezza. s = metri lungo il giro, da 0 (mezzo davanti) a 2.60 (mezzo dietro)
const TX = [[1.20, .672], [1.30, .714], [1.50, .752], [1.72, .770], [1.90, .764], [1.98, .748], [2.12, .722], [2.30, .676], [2.44, .630], [2.50, .602]];
const TF = [[1.20, .690], [1.50, .735], [1.78, .750], [1.89, .728], [1.98, .656], [2.12, .614], [2.30, .550], [2.44, .494], [2.50, .466]];
const TB = [[1.20, -.585], [1.50, -.648], [1.80, -.668], [1.98, -.655], [2.20, -.618], [2.44, -.552], [2.50, -.526]];
const TR = [[1.20, .15], [1.70, .20], [2.0, .21], [2.5, .25]], TQ = [[1.20, .22], [1.70, .28], [2.50, .31]], A1 = .54, A2 = .87, A3 = 1.68, A4 = 2.14, A5 = 2.60, YT = 2.50;
const quota = (() => { const o = {}; return y => { const k = Math.round(y * 2000); return o[k] || (o[k] = [TX, TF, TB, TR, TQ].map(t => curvaPunti(t, y))); }; })();
function pianta(s, y) {
  if (s < 0) { const p = pianta(-s, y); return [-p[0], p[1], p[2]]; } if (s > A5) { const p = pianta(2 * A5 - s, y); return [-p[0], p[1], p[2]]; }
  const [X, F, B, f, b] = quota(y); let x, z;
  if (s < A1) { x = s / A1 * (X - f); z = F; }
  else if (s < A2) { const a = (s - A1) / (A2 - A1) * P2; x = X - f + f * Math.sin(a); z = F - f + f * Math.cos(a); }
  else if (s < A3) { x = X; z = mix(F - f, B + b, (s - A2) / (A3 - A2)); }
  else if (s < A4) { const a = (s - A3) / (A4 - A3) * P2; x = X - b + b * Math.cos(a); z = B + b - b * Math.sin(a); }
  else { x = (X - b) * (1 - (s - A4) / (A5 - A4)); z = B; }
  const q = x / X, w = (z - .02) / .66; return [x - .030 * w * w, y, z - .058 * q * q * w];
}
// modanatura alla cintura e piega bassa, poi la vita: onde e bozzi
const liscia = (s, y) => { const p = pianta(s, y), g = .010 * Math.exp(-(((y - 1.925) / .013) ** 2)) - .004 * Math.exp(-(((y - 1.900) / .008) ** 2)) + .007 * sm(1.42, 1.44, y) * sm(1.85, 1.47, y), k = 1 + g / (Math.hypot(p[0], p[2]) || 1); return [p[0] * k, y, p[2] * k]; };
const cassa = vissuta(liscia, .0045, [[.70, 1.52, .55, .13, .030], [-.74, 1.68, -.30, .14, .034], [-.60, 1.45, -.55, .14, .038], [.35, 1.60, -.66, .13, .024]]);
const tetto = vissuta((s, t) => { const p = pianta(s, YT), a = lim(t, 0, .999) * P2, k = Math.pow(Math.cos(a), .82) * (1 + .012 * (1 - t)); return [p[0] * k, YT + .150 * Math.pow(Math.max(0, Math.sin(a)), .92) + (t < 0 ? t * .1 : 0), -.03 + (p[2] + .03) * k]; }, .005, [[-.30, 2.62, -.18, .15, .036], [.25, 2.63, -.28, .10, .016]], 9);
// aperture [da, a, basso, alto]: vano della portiera, parabrezza che gira sull'angolo, vetro d'angolo, lunotto. MV = cornice attorno
const VANO = [.905, 1.625, 1.30, 2.482], V_P = [.034, .800, 1.985, 2.440], V_A = [1.745, 2.090, 2.020, 2.400], V_R = [2.215, 2.985, 2.020, 2.400], MV = .016, buco = ([a, b, c, d], m, s, y) => s > a - m && s < b + m && y > c - m && y < d + m;
const fori = (s, y) => buco(V_P, MV, s, y) || buco(V_A, MV, s, y) || buco(V_R, MV, s, y) || buco(VANO, 0, s, y);

const vern = (M, col, rug = .30, ruv = .5) => M.vernice(col, rug, ruv), tubi = M => M.ferro(.55, TUBI);
/** Toppa di lamiera imbullonata sopra la superficie f, nel riquadro [s0, s1, y0, y1] */
function toppa(M, f, [a, b, c, d], col, rug = .5, op = {}) { const al = op.alza ?? .009, L = [[a, c], [b, c], [b, d], [a, d], [a, c]]; vern(M, col, rug, .55); pelle(M, f, passi(a, b, 4), passi(c, d, 4), { ...op, alza: al }); M.griglia((i, j) => { const k = Math.min(3, i >> 2), t = i / 4 - k, { p, n } = suPelle(f, mix(L[k][0], L[k + 1][0], t), mix(L[k][1], L[k + 1][1], t), op.gira); return V.add(p, n, j ? -.004 : al); }, 16, 1, { gira: !op.gira }); M.ferro(.45, [.20, .185, .17]); const e = (b - a) * .09, g = (d - c) * .09; for (const [s, y] of [[a + e, c + g], [b - e, c + g], [b - e, d - g], [a + e, d - g]]) { const { p, n } = suPelle(f, s, y, op.gira); dado(M, V.add(p, n, al), n, .008); } }

// ------------------------------------------------------------------ telaio, staffe dei bracci lunghi, cambio e rinvio, torri delle molle, pedane
function telaio(M) {
  tubi(M); M.due(() => trave(M, .34, [[1.285, -2.02], [1.29, -1.72], [1.28, -1.22], [1.12, -.88], [1.11, -.60], [1.11, .66], [1.12, .90], [1.28, 1.20], [1.285, 1.72], [1.25, 2.04]], .030, .056, 2));
  for (const [z, y, r] of [[-1.98, 1.285, .034], [-1.12, 1.25, .030], [-.55, 1.11, .034], [.28, 1.10, .030], [.70, 1.11, .034], [1.94, 1.26, .034]]) tirante(M, [-.33, y, z], [.33, y, z], r, 7, .05);
  M.due(() => { for (const z of [-.50, .02, .56]) { M.gomma(.03); M.tornio([[.047, 0], [.042, .028], [.047, .052]], 7, [.36, 1.166, z], [0, 1, 0]); } });
  // cambio, scatola di rinvio con le due uscite per gli alberi
  M.ferro(.5, [.19, .175, .16]); M.tubo([[0, 1.36, .74], [0, 1.33, .60], [0, 1.26, .30], [0, 1.22, .16]], t => .165 - .075 * t, 10); vern(M, [.09, .13, .10], .5, .6); M.scatola([0, 1.16, 0], [.125, .115, .16], .035); M.ferro(.4); for (const k of [-1, 1]) for (const e of [-1, 1]) { M.tornio([[.052, 0], [.052, .02], [.034, .03], [.034, .075], [.0004, .077]], 7, [.078 * e, 1.13, .16 * k], [0, 0, k]); for (const x of [-.041, .041]) dado(M, [.078 * e + x, 1.13 + x * 1.3 * e, .16 * k], [0, 0, k], .008); }
  // staffe dei bracci, pendono sotto i longheroni
  M.due(() => { for (const [k, x] of [[1, .28], [-1, .37]]) { M.ferro(.6, [.16, .14, .125]); for (const e of [-.052, .052]) M.piastra([[-.065, -.165], [.065, -.165], [.055, .06], [-.055, .06]], .011, [x + e, 1.075, .20 * k], [0, 0, 1], [0, 1, 0]); M.cromo(.5); M.tubo([[x - .068, .96, .20 * k], [x + .068, .96, .20 * k]], .014, 6); } M.ferro(.6, [.16, .14, .125]); M.tubo([[.36, 1.14, -.50], [.43, 1.14, -.50]], .030, 7); });
  // torri delle molle: due gambe, traversa, piastra in cima con le orecchie per il perno
  M.due(() => { for (const [x, x1, y, z] of [[.355, .50, 1.95, 1.40], [.375, .585, 2.00, -1.43]]) {
    const m = [mix(x, x1, .58), 1.62]; tubi(M); for (const e of [-1, 1]) tuboC(M, [[x, 1.31, z + .27 * e], [m[0], m[1], z + .155 * e], [x1, y, z + .055 * e]], .024, 7, 2, { aperto: true }); tirante(M, [m[0], m[1], z - .15], [m[0], m[1], z + .15], .016);
    M.ferro(.5, [.17, .15, .135]); M.scatola([x1, y + .015, z], [.058, .012, .088], .006); for (const e of [-.052, .052]) M.piastra([[-.07, -.06], [.07, -.06], [.03, .07], [-.03, .07]], .010, [x1 + e, y - .02, z], [0, 0, 1], [0, 1, 0]); M.cromo(.45); M.tubo([[x1 - .066, y - .005, z], [x1 + .066, y - .005, z]], .013, 6); dado(M, [x1 + .060, y - .005, z], [1, 0, 0], .016); } });
  // barra fra i duomi davanti, attacchi dei secondi ammortizzatori
  tubi(M); tuboC(M, [[.50, 1.955, 1.44], [.36, 1.945, 1.53], [0, 1.935, 1.56], [-.36, 1.945, 1.53], [-.50, 1.955, 1.44]], .019, 7, 2, { aperto: true }); M.due(() => { M.tubo([[.545, 1.80, -1.50], [.55, 1.79, -1.56], [.562, 1.765, -1.75]], .017, 6); M.tubo([[.58, 1.925, 1.12], [.55, 1.865, 1.10]], .017, 6); });
  // pedana di sinistra: tubo lungo la porta, piastra forata e staffa appesa per salire
  tubi(M); tuboC(M, [[.40, 1.115, .62], [.66, 1.10, .60], [.735, 1.10, .48], [.735, 1.10, -.42], [.66, 1.10, -.54], [.40, 1.115, -.56]], .023, 7, 2, { aperto: true }); tirante(M, [.37, 1.11, .05], [.73, 1.10, .05], .018);
  M.ferro(.6, [.20, .18, .16]); M.piastra([[-.30, -.055], [.30, -.055], [.30, .055], [-.30, .055]], .006, [.665, 1.127, .06], [0, 0, 1], [1, 0, 0], { buchi: [-.21, -.07, .07, .21].map(z => Array.from({ length: 6 }, (_, i) => [z + .032 * Math.cos(i * 1.0472), .032 * Math.sin(i * 1.0472)])) });
  M.ferro(.6); for (const z of [-.07, .17]) tirante(M, [.735, 1.09, z], [.755, .845, z * .9 + .005], .008, 5); M.tubo([[.755, .845, -.075], [.755, .845, .175]], .017, 7);
  // a destra la pedana è un pezzo di guardrail: ripara la pancia dalle pietre del sentiero
  M.destra(() => { tubi(M); for (const z of [-.36, .42]) tirante(M, [.37, 1.11, z], [.735, 1.10, z], .021, 6, .05); M.con([.765, 1.095, .03], ruota(0, 0, -.06), 1, () => guardrail(M, 1.12, { seme: 4, taglio: true, storto: .55 })); });
}
// gabbia di tubi: dai duomi davanti lungo i montanti e il bordo del tetto, fino all'arco dietro la cabina e ai duomi dietro
function gabbia(M) {
  tubi(M); M.due(() => {
    tuboC(M, [[.50, 1.955, 1.42], [.605, 1.92, 1.05], [.735, 1.90, .70], [.812, 1.955, .47], [.758, 2.20, .36], [.682, 2.44, .25], [.630, 2.575, .06], [.600, 2.607, -.16], [.582, 2.595, -.38], [.545, 2.545, -.60], [.50, 2.44, -.785]], .022, 7, 2);
    tuboC(M, [[.50, 1.14, -.74], [.50, 1.60, -.785], [.50, 2.34, -.79], [.482, 2.48, -.785], [.41, 2.575, -.775], [.27, 2.600, -.77], [0, 2.605, -.77]], .022, 7, 2, { aperto: true }); 
    tirante(M, [.34, 1.13, -.60], [.50, 1.16, -.74], .020, 6, .05); tuboC(M, [[.630, 2.573, .065], [.47, 2.655, .10], [.24, 2.700, .115], [0, 2.708, .12]], .019, 7, 2, { aperto: true });
  });
  M.destra(() => tuboC(M, [[.585, 2.00, -1.385], [.550, 2.25, -1.10], [.503, 2.42, -.80]], .019, 6, 2, { aperto: true }));
  // due traverse sull'arco dietro la cabina: ci si appoggia la coffa
  for (const y of [1.90, 2.08]) tirante(M, [-.50, y, -.79], [.50, y, -.79], .017, 6, .05);
}

// ------------------------------------------------------------------ cabina: pelle, vani delle portiere, tetto, specchi, tergicristalli
const BS = [0, V_P[0] - MV, V_P[1] + MV, VANO[0], VANO[1], V_A[0] - MV, V_A[1] + MV, V_R[0] - MV, A5], BY = [1.22, VANO[2], 1.42, 1.45, 1.86, 1.898, 1.912, 1.925, 1.940, V_P[2] - MV, V_A[2] - MV, V_A[3] + MV, V_P[3] + MV, VANO[3], YT];
function cabina(M) {
  vern(M, GRAFITE, .20, .60); M.due(l => { pelle(M, cassa, tratti(BS, .115), tratti(BY, .16), { salta: fori, colore: (s, y, p) => fondo([p[0] * l, p[1], p[2]], 2, .25 * sm(.45, .70, p[2])) }); finestra(M, cassa, V_P, .06, MV, { gomma: true, interno: DENTRO, lu: 9 }); finestra(M, cassa, V_A, .06, MV, { gomma: true, interno: DENTRO }); orlo(M, t => suPelle(liscia, t * A5, 1.22), 24, .035); });
  finestra(M, cassa, V_R, .06, MV, { gomma: true, interno: DENTRO, lu: 7 });
  // battuta delle portiere e, attorno, un battistrada tagliato a strisce: le portiere non sono le sue e la fessura non è mai uguale
  M.due(() => {
    const [a, b, c, d] = VANO, L = [[a, c], [b, c], [b, d], [a, d], [a, c]], giro = (t, w) => { const i = Math.min(3, Math.floor(t * 4)), k = t * 4 - i, y = mix(L[i][1], L[i + 1][1], k), s = mix(L[i][0], L[i + 1][0], k), g = w * mix(.085, .030, sm(1.85, 2.0, y)); return [lim(s, a + g, b - g), lim(y, c + w * .06, d - w * .03)]; }, su = (t, w, h) => { const r = suPelle(liscia, ...giro(t, w)); return V.add(r.p, r.n, h); };
    vern(M, DENTRO, .45, .6); M.griglia((i, j) => su(i / 28, 0, j ? -.045 : 0), 28, 1, {}); M.gomma(.014, .95); M.griglia((i, j) => su(i / 28, j, -.016 - .004 * (i % 2)), 28, 1, {});
  });
  // tetto, gocciolatoio tutto attorno
  const US = tratti([0, A1, A2, A3, A4, A5], .11), WT = [0, .08, .17, .27, .38, .50, .62, .74, .85, .955]; M.due(l => { vern(M, GRAFITE, .20, .60); pelle(M, tetto, US, WT, { colore: (s, t, p) => stinta([p[0] * l, p[1], p[2]], 4, SENAPE, .50) }); });
  vern(M, BRUNO, .35); M.tubo(passi(0, 2 * A5, 36).map(s => { const { p, n } = suPelle(liscia, s, YT - .006); return V.add(p, n, .008); }), .0115, 4, { aperto: true });
  vern(M, fondo([0, 2.65, 0], 4), .2, .6); M.poli(passi(0, 6.28318, 12).slice(0, 12).map(a => [Math.cos(a) * .07, YT + .148, -.03 + Math.sin(a) * .07]), [0, 1, 0]);
  toppa(M, tetto, [1.10, 1.52, .16, .50], MINIO, .45); M.mx = -1; toppa(M, tetto, [2.05, 2.40, .10, .40], [.11, .10, .088], .55); toppa(M, cassa, [1.70, 1.98, 1.32, 1.60], CREMA, .5); M.mx = 1;
  // specchi fissati alla gabbia: tondo a sinistra; da camion a destra, senza vetro
  M.gomma(.03, .5); tuboC(M, [[.790, 2.04, .43], [.87, 2.07, .48], [.94, 2.10, .49]], .009, 6, 2); vern(M, CREMA, .5); M.tornio([[.080, -.004], [.088, 0], [.082, .010], [.05, .030], [.0004, .035]], 14, [.95, 2.115, .475], [0, 0, 1]); M.mat([.42, .44, .47], .07, 1, 0, TIPO.GOMMA); M.tornio([[.080, 0], [.0004, .002]], 14, [.95, 2.115, .470], [0, 0, -1]);
  M.ferro(.6); tuboC(M, [[-.80, 1.99, .45], [-.90, 1.99, .47], [-.935, 2.06, .475]], .010, 5, 2); tuboC(M, [[-.735, 2.26, .335], [-.88, 2.32, .43], [-.935, 2.26, .475]], .010, 5, 2); M.scatola([-.935, 2.16, .475], [.062, .115, .022], .012);
  // tergicristalli
  M.gomma(.02, .5); for (const x of [.10, -.52]) { const a = suPelle(cassa, Math.abs(x) + .02, 1.965), q = V.add([x, a.p[1], a.p[2]], a.n, .018), e = suPelle(cassa, Math.abs(x + .34), 2.08), w = V.add([x + .34, e.p[1], e.p[2]], e.n, .014); M.tubo([q, V.mix(q, w, .5), w], .005, 4); M.tornio([[.014, -.01], [.014, .01], [.0004, .012]], 6, q, a.n); }
  // parete parafiamma: pompa dei freni, scatola dei fili, tubi
  M.ferro(.45, [.17, .16, .15]); M.tornio([[.095, 0], [.10, .03], [.06, .06], [.032, .065], [.030, .16], [.0004, .162]], 12, [.36, 1.73, .735], [0, 0, 1]); vern(M, NERO, .3); M.scatola([-.30, 1.74, .765], [.09, .07, .035], .012); M.gomma(.03); tuboC(M, [[-.22, 1.72, .78], [-.10, 1.80, .80], [.10, 1.78, .80], [.30, 1.80, .79]], .010, 5, 2); tuboC(M, [[-.38, 1.72, .77], [-.52, 1.62, .78], [-.56, 1.40, .74], [-.45, 1.20, .72]], .009, 5, 2);
}
// le portiere degli altri: accorciate di un palmo e con il telaio del finestrino raddrizzato a martellate, perché entrino nel vano della cabina
const PT = { l: .80, h: .68, cornice: .47, curva: .050, piega: .122 }, PC = { ...PT, seme: 3, ammacca: .35 }, PX = { ...PT, seme: 5, ammacca: .5 }, sulVano = (M, f) => M.con([.733, 1.30, .09], null, 1, f);
/** Sposta i montanti del finestrino: [davanti, dietro] alla cintura (prima) e in cima (dopo), com'erano nel donatore e come servono qui */
const raddrizza = (f0, r0, f1, r1, f2, r2) => p => { const k = lim((p[1] - PT.h) / PT.cornice, 0, 1); if (k <= 0) return p; const f = mix(f0, f1, k), r = mix(r0, r1, k); return [p[0], p[1], mix(mix(r0, r2, k), mix(f0, f2, k), (p[2] - r) / (f - r))]; };
const telaioC = raddrizza(.39, -.39, .288, -.380, .130, -.300), telaioT = raddrizza(.39, -.39, .043, -.368, .130, -.300);
function porte(M) {
  bruciata(M, () => sulVano(M, () => sposta(M, telaioC, () => portiera(M, 'campagna', PC))), { quanta: .38, seme: 4 });
  // le salite alla vetta, graffiate a gruppi di cinque nella vernice
  sulVano(M, () => {
    M.mat([.30, .285, .25], .7, 0, 0, TIPO.GOMMA); const xe = y => .050 * Math.sin(Math.min(1, y / PT.h / .6) * P2) ** .9 + .010, segno = (z, y, z1, y1) => { const d = V.n([z1 - z, y1 - y, 0]), k = .0045; M.poli([[z - d[1] * k, y + d[0] * k], [z1 - d[1] * k, y1 + d[0] * k], [z1 + d[1] * k, y1 - d[0] * k], [z + d[1] * k, y - d[0] * k]].map(([a, b]) => [xe(b), b, a]), [1, 0, 0]); };
    for (const [z0, n] of [[.245, 5], [.115, 5], [-.015, 5], [-.145, 3]]) { for (let k = 0; k < Math.min(4, n); k++) segno(z0 - k * .024, .285 + .004 * (k % 2), z0 - k * .024 - .004, .365 - .005 * (k % 3)); if (n === 5) segno(z0 + .015, .295, z0 - .090, .355); }
  });
  bruciata(M, () => M.destra(() => sulVano(M, () => sposta(M, telaioT, () => portiera(M, 'taxi', PX)))), { quanta: .34, seme: 6 });
}

// ------------------------------------------------------------------ muso: motore, radiatore, mascherina, parafanghi, fari, verricello
const MOT = [0, 1.30, 1.075], MS = .92;
function motore(M) {
  motoreV(M, MOT, null, MS, { cil: 8, presa: false, collettori: null, coperchi: [.17, .030, .018] });
  // otto trombette d'ottone, una rifatta con un imbuto
  M.con(MOT, null, MS, () => { for (let k = 0; k < 4; k++) for (const l of [1, -1]) { const p = [.052 * l, .43, -.24 + k * .16 + .012 * l], d = V.n([l * .16, 1, 0]), h = .245 + .018 * Math.sin(k * 3 + l), i = k === 2 && l < 0, b = i ? 1.35 : 1; i ? vern(M, MINIO, .4) : M.mat([.185, .130, .066], .36, .95, .30, TIPO.FERRO); M.tornio([[.031, 0], [.028, .024], [.030, h * .74], [.059 * b, h * .99], [.034, h * .84]], 8, p, d); M.gomma(.008, 1); M.tornio([[.034, h * .84], [.0004, h * .80]], 6, p, d); }
    M.cromo(.4); M.due(() => M.tubo([[.10, .475, -.27], [.10, .475, .27]], .008, 5)); });
  // ventola, radiatore, manicotti
  M.ferro(.5, [.10, .095, .09]); M.tornio([[.05, -.02], [.05, .02], [.0004, .03]], 10, [0, 1.60, 1.585], [0, 0, 1]); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, c = Math.cos(a), s = Math.sin(a), q = [[.045, -.03, -.02], [.215, -.05, -.02], [.215, .05, .025], [.045, .03, .025]].map(([r, w, t]) => [c * r - s * w, 1.60 + s * r + c * w, 1.60 + t]); M.poli(q); }
  M.ferro(.6, [.09, .085, .075]); for (const [z, k, n] of [[1.80, -1, 10], [1.86, 1, 20]]) M.griglia((i, j) => [mix(-.25, .25, i / n), [1.34, 1.40, 1.74, 1.80][j], z + k * (i % 2) * .010], n, 3, { gira: k < 0 }); M.mat([.26, .17, .075], .5, .85, .5, TIPO.FERRO); M.scatola([0, 1.830, 1.83], [.245, .038, .045], .02); M.scatola([0, 1.320, 1.83], [.245, .032, .045], .018); M.due(() => M.scatola([.262, 1.57, 1.83], [.016, .235, .045], .006));
  M.gomma(.028, .6); tuboC(M, [[.05, 1.70, 1.42], [.12, 1.79, 1.55], [.19, 1.80, 1.70], [.19, 1.82, 1.80]], .024, 7, 2, { aperto: true }); tuboC(M, [[-.09, 1.44, 1.47], [-.16, 1.36, 1.60], [-.20, 1.34, 1.80]], .024, 7, 2, { aperto: true });
}
// mascherina: il muso dell'utilitaria segato via, uno scudo tondo con la prua e la bocca con le barre
const SCUDO = [[0, 1.215], [.13, 1.220], [.235, 1.258], [.300, 1.345], [.335, 1.480], [.345, 1.620], [.322, 1.760], [.258, 1.872], [.146, 1.940], [0, 1.962]], prua = (x, y) => 2.035 + .070 * (1 - Math.min(1, Math.abs(x) / .36) ** 1.3) - .12 * ((y - 1.60) / .36) ** 2 * (y > 1.6 ? 1 : .35);
function mascherina(M) {
  const C = morbida(SCUDO.map(([x, y]) => [x, y, 0]), 2), n = C.length - 1, cy = 1.585, pr = [[1.055, -.40], [1.05, -.27], [1.04, -.15], [1.015, -.060], [.97, -.014], [.92, .002], [.875, -.004], [.850, -.022], [.842, -.070]];
  const f = (i, j) => { const [x, y] = C[i], [k, d] = pr[j], X = x * k, Y = cy + (y - cy) * (k > .95 ? k : mix(k, 1, .10)), t = j < 1 ? .028 * Math.sin(i * 2.9) + .015 * Math.sin(i * 6.3) : 0; return [X, Y, prua(X, Y) + d + t + .006 * rum(X * 7, Y * 7 + d * 9)]; };
  const suScudo = (i, j) => ({ p: f(i, j), n: V.n(V.x(V.sub(f(i + 1, j), f(i - 1, j)), V.sub(f(i, j + 1), f(i, j - 1)))) });
  vern(M, GRAFITE, .20, .58); M.due(l => M.griglia(f, n, pr.length - 1, { colore: (i, j) => { const p = f(i, j); return fondo([p[0] * l, p[1], p[2]], 9, .30); }, normale: (p, q) => p[0] < 1e-4 ? V.n([0, q[1], q[2]]) : q }));
  M.ferro(.5, [.24, .22, .20]); M.due(() => { for (const x of [.040, .098, .156, .214]) { const h = Math.sqrt(Math.max(0, 1 - (x / .31) ** 2)); M.tubo(passi(0, 1, 3).map((t, k) => { const y = mix(cy - .30 * h, cy + .30 * h, t); return [x + (x === .165 ? .014 * Math.sin(k * 1.6) : 0), y, prua(x, y) - .034]; }), .0125, 6, { aperto: true }); } });
  tubi(M); M.due(() => { M.tubo([[.34, 1.28, 1.96], [.29, 1.34, 1.97]], .018, 6); M.tubo([[.34, 1.30, 1.76], [.30, 1.38, 1.78]], .016, 6); const { p, n: w } = suScudo(15, 2); tirante(M, p, [.28, 1.943, 1.55], .012); piede(M, p, w, V.n([.2, 0, 1])); });
  const { p, n: w } = suScudo(16, 2); M.gomma(.03); M.tornio([[.050, -.004], [.046, .007], [.028, .009]], 10, p, w); M.mat([.40, .25, .09], .38, .9, .5, TIPO.FERRO); M.tornio([[.028, .004], [.028, .024], [.041, .027], [.039, .045], [.0004, .052]], 10, p, w);
}
// parafanghi a pancia, sospesi alti sopra le gomme: fianco interno, nervatura, bordo arrotolato, estremità segate con la fiamma. Davanti a destra invece c'è quello rosso di una sportiva
const VIA = [[.79, 1.200], [.775, 1.42], [.655, 1.640], [.430, 1.785], [.150, 1.835], [-.150, 1.825], [-.430, 1.735], [-.640, 1.560], [-.765, 1.340], [-.815, 1.165]], SEZ = [[.700, -.150], [.702, -.060], [.708, -.006], [.745, .020], [.84, .050], [.96, .062], [1.045, .054], [1.066, .063], [1.090, .046], [1.180, .004], [1.232, -.052], [1.246, -.112]];
const PF = [false, true].map(d => { const k = d ? -1 : 1, g = sagoma(VIA.map(([z, y]) => [z * k + (d ? -1.45 : 1.45), y]), SEZ, k), f = (u, v) => g(u, mix(.085 + .012 * Math.sin(u * 13 + d) + .007 * Math.sin(u * 37), .905 + .014 * Math.sin(u * 11 + 2) + .007 * Math.sin(u * 41), v)); f.u = tratti(g.u, .11); return f; });
// (dietro la lamiera è percorsa al contrario: per questo lì i bozzi hanno la profondità negativa)
function parafango(M, l, dietro) {
  const g = PF[+dietro], seme = (dietro ? 5 : 2) + l, f = vissuta(g, .006, dietro ? [[1.1, 1.86, -1.75, .17, -.050], [1.22, 1.58, -2.12, .15, -.045], [.9, 1.86, -1.2, .14, -.03]] : [[1.15, 1.80, 1.85, .19, .070], [.88, 1.88, 1.3, .15, .030], [1.2, 1.70, .95, .13, .035]], (dietro ? 4 : 1) + l);
  const WV = passi(0, 1, 18); vern(M, GRAFITE, .20, .60); pelle(M, f, g.u, WV, { gira: dietro, colore: (u, v, p) => stinta(p, seme, SENAPE, l * (dietro ? -1 : 1) > 0 ? .46 : .30, dietro ? 0 : .40 * sm(1.85, 2.2, p[2])) }); vern(M, BRUNO, .35); M.tubo(passi(0, 1, 18).map(v => f(1, v)), .0095, 4);
  // staffe di tubo verso le torri e il telaio
  tubi(M); const a = f(.10, .28), b = f(.10, .72), e = f(.06, .96), h = f(.06, .04), T = dietro ? [.585, 1.93, -1.47] : [.50, 1.88, 1.42]; for (const [p, q] of [[a, T], [b, T], [e, dietro ? [.36, 1.20, -.80] : [.36, 1.17, .80]], [h, dietro ? [.37, 1.30, -1.95] : [.36, 1.27, 1.92]]]) { tirante(M, p, q, .013); piede(M, p, [-1, 0, 0], V.n(V.x([1, 0, 0], V.sub(q, p)))); }
  // fanali spaiati: a sinistra il suo, ovale; a destra quello di un autocarro con la griglia
  if (dietro && l > 0) { const { p, n } = suPelle(f, .62, .085, true), g = Math.asin(lim(n[1], 0, .9)); M.con(V.add(p, n, .030), ruota(-g * .75, 0, 0), 1, () => fanaleDi(M, 'utilitaria', { seme: 2 })); }
  if (dietro && l < 0) { const { p, n } = suPelle(f, .50, .11, true), g = Math.asin(lim(n[1], 0, .9)); M.con(V.add(p, n, .060), ruota(-g * .75, 0, 0), .92, () => fanaleDi(M, 'autocarro', { seme: 3 })); }
  // il numero della vedetta, dato a pennello
  if (dietro && l > 0) numero(M, (a, b) => f(.58 - a * 1.22, .235 - b * .50), '14', 0, 0, .20, [.10, .62, -.78], [.32, .29, .23]);
  if (l > 0 && !dietro) toppa(M, f, [.36, .60, .58, .76], MINIO, .45); if (l < 0 && dietro) toppa(M, f, [.40, .60, .34, .54], [.035, .058, .072], .45, { gira: true }); if (l < 0 && !dietro) toppa(M, f, [.34, .66, .30, .56], [.13, .12, .105], .40);
}
function muso(M) {
  motore(M); mascherina(M); M.due(l => parafango(M, l, false));
  // fari spaiati: a sinistra il suo, grande; a destra quello piccolo di un trattore
  fanale(M, [.90, 2.005, 1.80], [0, -.04, 1], .125, { sbarre: 3, lati: 13, staffa: [.90, 1.85, 1.66] }); fanale(M, [-.86, 1.985, 1.82], [.02, -.05, 1], .092, { sbarre: 2, lati: 10, staffa: [-.88, 1.86, 1.66], col: MINIO });
  // paraurti di tubo con i ganci; dove prima stava il paraurti cromato, il verricello con cui si tira su sulle rocce
  tubi(M); tuboC(M, [[-.66, 1.245, 1.98], [-.60, 1.235, 2.22], [-.40, 1.23, 2.31], [0, 1.23, 2.335], [.40, 1.23, 2.31], [.60, 1.235, 2.22], [.66, 1.245, 1.98]], .036, 7, 2); M.due(() => tirante(M, [.34, 1.25, 2.02], [.35, 1.235, 2.30], .030, 7, .06));
  M.ferro(.5, [.17, .15, .13]); M.due(() => M.tubo(morbida([[.47, 1.20, 2.27], [.47, 1.17, 2.36], [.47, 1.11, 2.36], [.47, 1.11, 2.29]], 2), t => .015 - .005 * t, 6));
  M.ferro(.5, [.12, .11, .10]); M.scatola([0, 1.262, 2.20], [.24, .010, .10], .004); argano(M, 0, 1.360, 2.205, 1);
  // telaio di tubo davanti alla mascherina: ci stanno tre fari a lampadina, uno diverso dall'altro
  tubi(M); tuboC(M, [[.40, 1.24, 2.30], [.41, 1.50, 2.282], [.385, 1.665, 2.268], [.27, 1.735, 2.262], [0, 1.745, 2.262], [-.27, 1.735, 2.262], [-.385, 1.665, 2.268], [-.41, 1.50, 2.282], [-.40, 1.24, 2.30]], .017, 6, 2, { aperto: true }); M.due(() => tirante(M, [.24, 1.735, 2.262], [.22, 1.905, 2.03], .011, 5)); tirante(M, [-.405, 1.60, 2.262], [.405, 1.60, 2.262], .013);
  // il cavo del verricello, agganciato al paraurti
  M.ferro(.45, [.34, .33, .31]); tuboC(M, [[.05, 1.300, 2.255], [.12, 1.300, 2.370], [.26, 1.290, 2.420], [.40, 1.225, 2.405], [.462, 1.165, 2.365]], .0085, 5, 3, { aperto: true });
  for (const [x, y, q, k] of [[-.235, 1.70, .088, 2], [.030, 1.715, .070, 0], [.250, 1.695, .080, 1]]) fanale(M, [x, y, 2.335], [x * .15, -.03, 1], q, { sbarre: k, lati: 10, staffa: [x, y - .06, 2.262], col: k ? undefined : MINIO });
}

// ------------------------------------------------------------------ scarichi: a destra una canna corta dietro il guardrail, a sinistra il camino di un autocarro, dritto e più alto della testa della vedetta. Dalla parte degli specchi il fumo non ci deve arrivare
const CAMINO = [[.745, 1.10, -.43], [.800, 1.20, -.50], [.815, 1.36, -.525], [.815, 1.50, -.530]], CIMA = [.830, 3.56, -.600], CR = .060;
function scarichi(M) {
  M.due(() => { for (let k = 0; k < 4; k++) { M.caldo([.30, .235, .18]); const z = MOT[2] + (-.24 + k * .16) * MS; tuboC(M, [[.262, 1.625, z], [.335, 1.620, z - .01], [.385, 1.545 - k * .012, z - .06], [.400 - k * .006, 1.42 - k * .022, mix(z, .80, .55)], [.430, 1.30 - k * .02, .76]], .021, 5, 2, { aperto: true }); } M.caldo([.27, .21, .165]); tuboC(M, [[.415, 1.33, .80], [.455, 1.22, .70], [.52, 1.135, .56], [.565, 1.11, .36]], t => .056 - .012 * t, 8, 2, { aperto: true }); });
  M.destra(() => { M.caldo([.27, .21, .165]); tuboC(M, [[.565, 1.11, .37], [.58, 1.105, 0], [.60, 1.10, -.30], [.68, 1.085, -.56]], .044, 8, 2, { aperto: true }); M.gomma(.01, 1); M.tubo([[.60, 1.10, -.30], [.677, 1.0855, -.552]], .038, 7); });
  M.caldo([.27, .21, .165]); tuboC(M, [[.565, 1.11, .37], [.585, 1.10, 0], [.625, 1.09, -.28], CAMINO[0]], .044, 8, 2, { aperto: true }); tuboC(M, CAMINO, t => .044 + .016 * sm(.4, 1, t), 9, 2, { aperto: true });
  // la canna: acciaio tenuto lucido, brunito dove scalda di più, nero in cima; il becco è tagliato di sbieco verso fuori
  const A = CAMINO[3], canna = t => V.mix(A, CIMA, t), giro = (L, op = {}) => M.griglia((i, j) => { const [t, r] = L[j], a = i / 12 * 6.28318, c = canna(t), k = t > .985 && !op.gira ? 1 : 0; return [c[0] + Math.cos(a) * r, c[1] + (op.sbieco && j === L.length - 1 ? -.075 * Math.cos(a) : 0), c[2] + Math.sin(a) * r]; }, 12, L.length - 1, { chiusa: true, ...op });
  const tinta = t => t < .45 ? V.mix([.29, .275, .25], [.25, .195, .145], sm(.1, .45, t)) : t < .62 ? V.mix([.25, .195, .145], [.17, .105, .115], sm(.45, .62, t)) : V.mix([.17, .105, .115], [.055, .050, .052], sm(.62, .74, t)), L1 = [0, .30, .45, .56, .62, .68, .74].map(t => [t, CR]); M.mat([.34, .31, .27], .24, 1, .10, TIPO.FERRO); giro(L1, { gira: true, colore: (i, j) => V.per(tinta(L1[j][0]), .92 + .10 * Math.sin(i * 1.9 + j)) });
  M.ferro(.3, [.16, .15, .14], .45); for (const t of [.745, .30]) giro([[t - .008, CR], [t - .008, CR + .010], [t + .008, CR + .010], [t + .008, CR]], { gira: true }); M.caldo([.035, .031, .030], .65); giro([[.74, CR], [.85, CR], [.94, CR], [1, CR + .002]], { gira: true, sbieco: true }); M.gomma(.010, .95); giro([[.93, .004], [.93, CR - .008], [1, CR - .004]], { sbieco: true });
  // paracalore con le feritoie, dalla parte della portiera e della mano; due staffe all'arco della gabbia
  const [x, , z] = CAMINO[2]; M.ferro(.45, [.14, .13, .118], .5); const P = (a, y, r) => [x + Math.cos(a) * r, y, z - .008 + Math.sin(a) * r]; M.griglia((i, j) => P(-.9 + i / 8 * 3.3, mix(1.44, 2.18, j / 4), .078), 8, 4, { gira: true }); M.gomma(.008, 1); for (let k = 0; k < 9; k++) for (const a of [-.35, .40, 1.15, 1.90]) { const y = 1.50 + k * .076; M.poli([[-.20, 0], [.20, 0], [.20, .030], [-.20, .030]].map(([b, h]) => P(a + b, y + h, .0795)), [Math.cos(a), 0, Math.sin(a)]); }
  for (const y of [1.48, 2.12]) { M.ferro(.5, TUBI); M.tornio([[.080, -.012], [.084, -.012], [.084, .012], [.080, .012]], 12, [x, y, z - .008], [0, 1, 0]); M.tubo([[x - .06, y, z - .05], [.50, y, -.785]], .012, 5); }
}

// ------------------------------------------------------------------ coda: cassone del pick-up, sponda, scaletta
const CX = .475, CY0 = 1.365, CY1 = 1.745, CZ0 = -.80, CZ1 = -2.02;
function cassone(M) { bruciata(M, () => cassoneNudo(M), { quanta: .34, seme: 7 }); }
function cassoneNudo(M) {
  // fianchi nervati con il bordo arrotolato, testata ondulata
  const onda = (z, y) => CX + .013 * Math.max(0, Math.cos((z - CZ0) / .152 * 6.28318)) * sm(CY0 + .02, CY0 + .06, y) * sm(CY1 - .02, CY1 - .06, y) + .006 * rum(z * 5, y * 5), scuro = V.per(CAMPAGNA, .8);
  M.due(() => { vern(M, CAMPAGNA, .40); pelle(M, (z, y) => [onda(z, y), y, z], passi(CZ1, CZ0, 32), [CY0 - .02, CY0 + .02, CY0 + .06, CY1 - .06, CY1 - .02, CY1], { gira: true, colore: (z, y) => V.per(CAMPAGNA, 1 + .15 * rum(z * 3, y * 3)) }); vern(M, scuro, .45); pelle(M, (z, y) => [CX - .014, y, z], passi(CZ1, CZ0, 5), [CY0 + .02, 1.55, CY1 - .02], {}); tirante(M, [CX, CY1, CZ1], [CX, CY1, CZ0], .017, 7, .06); });
  vern(M, scuro, .45); for (const [z, g] of [[CZ0, false], [CZ0 + .012, true]]) pelle(M, (x, y) => [x, y, z + .005 * Math.cos(x * 27)], passi(-CX, CX, 8), [CY0 - .02, CY0 + .05, 1.60, CY1], { gira: !g }); tirante(M, [-CX, CY1, CZ0], [CX, CY1, CZ0], .017, 7, .07);
  // tavole del pianale, una sostituita con lamiera; traversini
  for (let k = 0; k < 6; k++) { k === 3 ? M.ferro(.7, [.17, .155, .14]) : M.stoffa([.24 - .02 * (k % 3), .165 - .012 * (k % 2), .10], .92); const x = -.395 + k * .158, y = CY0 + .004 * (k % 2), e = .003 * (k % 3 - 1); tavola(M, [x - e, y, CZ1 + .012], [x + e, y, CZ0 - .005], .074, .014, .06); } tubi(M); for (const z of [-.95, -1.90]) tavola(M, [-.46, CY0 - .032, z], [.46, CY0 - .032, z], .025, .018);
  // la sponda è un cartello di curva pericolosa imbullonato a due angolari: chiude il cassone e da dietro si vede da lontano
  for (const x of [-.36, .36]) barra(M, [x, 1.17, CZ1 - .012], [x, 1.525, CZ1 - .012], .036, .020, [0, 0, 1]); tirante(M, [-CX, 1.530, CZ1 - .004], [CX, 1.530, CZ1 - .004], .015, 7, .05);
  M.con([0, 1.352, CZ1 - .036], ruota(0, Math.PI, 0), 1, () => segnale(M, 'curva', .485, { storto: .22, staffe: false, seme: 6, rug: .10 })); M.cromo(.45); for (const x of [-.36, .36]) for (const y of [1.25, 1.455]) dado(M, [x, y, CZ1 - .040], [0, 0, -1], .014);
}

// ------------------------------------------------------------------ parabola: viene dal ripetitore, foderata di specchi. Gira sul mozzo di una ruota e si inclina con una corona da moto. Nel fuoco sta appesa la pentola
const PR = .90, PJ = [-.47, 2.70, -1.36], PA = .50, PG = -.16, orienta = p => ruota(0, Math.PI + PG, 0)(ruota(-PA, 0, 0)(p)), PIATTO = (t, q, d = 0) => V.add(orienta([Math.cos(t) * q * PR, Math.sin(t) * q * PR, PR * (.20 + .36 * q * q) + d]), PJ);
function parabola(M) {
  const [x, y, z] = PJ, zp = z + .13, yb = y - .36;
  // colonna dal pianale, con tre puntoni; in cima il disco del freno su cui gira
  M.ferro(.5, [.12, .108, .096]); M.tubo([[x + .06, 1.38, zp], [x + .03, 1.9, zp], [x, yb, zp]], .044, 9, { aperto: true }); M.scatola([x + .06, 1.39, zp], [.10, .010, .10], .004); tubi(M); for (const [a, b] of [[[-.46, 1.745, -1.75], [x, 2.14, zp]], [[-.50, 2.08, -.79], [x, 2.24, zp]], [[-.06, 1.39, -1.05], [x + .01, 2.05, zp]]]) tirante(M, a, b, .020, 6, .05);
  M.ferro(.4, [.16, .15, .138]); M.tornio([[.0004, 0], [.135, 0], [.135, .010], [.120, .010], [.120, .016], [.135, .016], [.135, .026], [.070, .026], [.066, .050], [.0004, .050]], 12, [x, yb, zp], [0, 1, 0]); M.cromo(.4); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3; dado(M, [x + Math.cos(a) * .102, yb + .026, zp + Math.sin(a) * .102], [0, 1, 0], .012); }
  // forcella, perno, corona per inclinarla con la sua manovella
  M.con([x, y, z], ruota(0, PG, 0), 1, () => { M.ferro(.5, [.12, .108, .096]); for (const e of [-1, 1]) tavola(M, [e * .125, -.32, .11], [e * .150, .03, .0], .009, .038, .03); tavola(M, [-.14, -.312, .11], [.14, -.312, .11], .045, .012); M.cromo(.4); M.tubo([[-.19, 0, 0], [.19, 0, 0]], .020, 8); M.ferro(.35, [.20, .188, .17], .4); corona(M, [.176, 0, 0], [1, 0, 0], .115, 14, .010); M.ferro(.4, [.15, .14, .13]); corona(M, [.176, -.150, .045], [1, 0, 0], .036, 8, .014); M.tubo([[.12, -.150, .045], [.225, -.150, .045], [.232, -.235, .075], [.285, -.235, .075]], .009, 5); });
  M.con(PJ, orienta, 1, () => piattoSpecchi(M, PR, { a: .030, seme: 5, interi: [[2.25, .66, 'tondo', .2], [.55, .72, 'camion', .5], [4.15, .62, 'abitacolo', .3], [5.35, .74, 'tondo', 0]] }));
  // la pentola nera sta nel fuoco: la reggono tre tondini piantati sul bordo
  const r = .135, F = V.add(orienta([0, 0, FUOCO * PR]), PJ), G = V.add(F, [0, r * 1.95, 0]); M.ferro(.5, [.115, .102, .09], .55); for (const t of [1.57, -.62, 3.76]) { const b = PIATTO(t, 1.0, .012), m = V.add(V.mix(b, G, .55), V.n(V.sub(F, PJ)), .06); M.tubo(morbida([b, m, G], 3), .0125, 6, { aperto: true }); piede(M, b, V.n(V.sub(G, b)), [0, 1, 0], .026); } M.tornio([[.016, -.02], [.034, -.016], [.034, .016], [.016, .02]], 8, G, [0, 1, 0]); M.tubo([V.add(G, [0, -.01, 0]), V.add(G, [.012, -.045, 0]), V.add(G, [-.010, -.062, 0])], .006, 5);
  M.con(V.add(G, [0, -.040, 0]), ruota(0, .5, .03), 1, () => pentola(M, r));
}

// ------------------------------------------------------------------ coffa della vedetta, subito dietro il tetto: si guarda lontano, si suona la sirena, si manovra la parabola
const FX0 = .05, FX1 = .69, FZ0 = -.83, FZ1 = -1.40, FY = 2.10, RY = 3.02;
function coffa(M) {
  // quattro montanti: due sull'arco della gabbia, uno sul duomo, uno sul pianale. La ringhiera è aperta a destra, da dove si sale
  tubi(M); tuboC(M, [[.50, 1.60, -.79], [.52, 1.88, -.80], [FX1, 2.10, FZ0], [FX1, RY - .06, FZ0], [FX1 - .05, RY, FZ0]], .021, 6, 2, { aperto: true }); tuboC(M, [[.47, 1.745, FZ1 + .02], [.585, 2.00, FZ1 + .01], [FX1, 2.12, FZ1], [FX1, RY - .02, FZ1]], .021, 6, 2, { aperto: true }); tirante(M, [FX0, 1.90, -.80], [FX0, RY, FZ0], .021, 7, .05); tirante(M, [FX0, 1.385, FZ1], [FX0, RY - .04, FZ1], .021, 7, .05);
  tuboC(M, [[FX0, RY, FZ0], [FX1 - .06, RY, FZ0], [FX1, RY, FZ0 - .06], [FX1, RY, FZ1 + .06], [FX1 - .06, RY, FZ1], [FX0 + .05, RY, FZ1], [FX0, RY - .05, FZ1]], .023, 6, 2); for (const h of [2.74, 2.46]) { tirante(M, [FX0, h, FZ0], [FX1, h, FZ0], .014, 6); tirante(M, [FX1, h, FZ0], [FX1, h, FZ1], .014, 6); } tirante(M, [FX0, 2.74, FZ1], [FX1, 2.74, FZ1], .014, 6);
  // pavimento: una grata su due angolari
  for (const z of [FZ0, FZ1]) barra(M, [FX0, FY, z], [FX1, FY, z], .036, .036, [0, 1, 0]); M.ferro(.55, [.10, .09, .08]); for (const x of [FX0, FX1]) barra(M, [x, FY, FZ0], [x, FY, FZ1], .032, .032, [0, 1, 0]); for (let k = 1; k < 7; k++) barra(M, [mix(FX0, FX1, k / 7), FY, FZ0], [mix(FX0, FX1, k / 7), FY, FZ1], .010, .026, [0, 1, 0], false); for (const k of [.33, .66]) barra(M, [FX0, FY, mix(FZ0, FZ1, k)], [FX1, FY, mix(FZ0, FZ1, k)], .012, .016, [0, 1, 0], false);
  // ripari: dietro una fiancata d'autobus, a sinistra un pezzo di taxi con gli scacchi
  bruciata(M, () => { M.con([.385, 2.41, FZ1 - .030], ruota(0, P2, 0), 1, () => toppaCarrozzeria(M, 'autobus', .60, .54, { curva: .02, stacca: .03, seme: 6, ammacca: .6 })); M.con([FX1 + .030, 2.38, -1.13], null, 1, () => toppaCarrozzeria(M, 'taxi', .48, .46, { stacca: .03, seme: 9, ammacca: .6 })); }, { quanta: .26, seme: 12, spento: .52 });
  // sedile segato, su un tubo da officina
  tubi(M); M.tubo([[.36, FY, -1.12], [.36, 2.40, -1.12]], .036, 8, { aperto: true }); M.con([.36, 2.50, -1.10], null, .92, () => sedileDi(M, 'utilitaria', { col: [.085, .040, .024], col2: [.105, .075, .046], rotto: .4, basi: false, det: .5 }));
  // telo d'ombra: quattro ferri e una tela legata, che pende al centro e davanti
  tubi(M); const T = [[.02, 3.60, -.66], [.70, 3.66, -.66], [.70, 3.54, -1.20], [.02, 3.50, -1.20]]; for (const [a, b] of [[[FX0, RY, FZ0], T[0]], [[FX1, RY, FZ0 - .06], T[1]], [[FX1, RY, -1.20], T[2]], [[FX0, 2.74, FZ1 + .02], T[3]]]) M.tubo([a, V.add(V.mix(a, b, .5), [0, .02, .015]), b], .0125, 6); tirante(M, T[0], T[3], .010, 5); tirante(M, T[1], T[2], .010, 5);
  const tela = (i, j) => { const u = i / 8, v = j / 8, d = Math.max(0, v - .86) / .14, w = Math.min(1, v / .86), p = V.mix(V.mix(T[3], T[2], u), V.mix(T[0], T[1], u), w); return [p[0] + (u - .5) * .08, p[1] + .016 - .085 * Math.sin(u * 3.1416) * Math.sin(w * 3.1416) - .012 * Math.sin(u * 19) * (1 - Math.sin(w * 3.1416)) - d * (.085 + .035 * Math.sin(i * 2.7)), p[2] + .035 * d + (v === 0 ? .018 * Math.sin(i * 2.1) : 0)]; };
  M.stoffa([.155, .115, .070], .95); for (const g of [true, false]) M.griglia(tela, 8, 8, { gira: !g, alza: .003, colore: (i, j) => V.per(i > 4 && i < 8 && j > 1 && j < 5 ? [.105, .060, .042] : [.155, .115, .070], .85 + .30 * rum(i * .9 + 3, j * .8)) }); M.stoffa([.20, .16, .10]); for (const p of T) M.tornio([[.017, -.03], [.022, 0], [.017, .03]], 6, V.add(p, [0, -.03, 0]), [0, 1, 0]);
  // cannocchiale sul perno, sirena all'angolo
  M.ferro(.4, [.15, .14, .13]); M.tubo([[.47, RY, FZ0], [.47, RY + .065, FZ0]], .015, 7); M.tornio([[.028, .0], [.028, .022], [.016, .030]], 8, [.47, RY + .02, FZ0], [0, 1, 0]); M.con([.47, RY + .105, FZ0], ruota(.07, -.10, 0), 1, () => { M.ferro(.4, [.15, .14, .13]); for (const e of [-1, 1]) tavola(M, [e * .055, -.045, -.05], [e * .055, .01, -.05], .004, .013, .01); tavola(M, [-.055, -.045, -.05], [.055, -.045, -.05], .013, .004); cannocchiale(M, .86); });
  M.ferro(.5, [.12, .11, .10]); M.scatola([.150, RY + .020, FZ0 + .035], [.105, .007, .10], .003); M.con([.150, RY + .020, FZ0 + .06], ruota(0, .12, 0), 1.12, () => sirena(M));
  // corda con il rampino, appesa dietro
  M.con([.585, RY + .01, FZ1 - .085], ruota(0, Math.PI, 0), 1, () => { matassa(M, 4, .100, .185, .0155, [.20, .145, .080]); M.ferro(.35, [.17, .16, .148], .45); M.tubo([[.03, -.34, .05], [.03, -.62, .05]], .013, 6); for (let k = 0; k < 4; k++) { const a = k * P2 + .5, c = Math.cos(a), g = Math.sin(a); M.tubo(morbida([[0, -.60, 0], [.045, -.655, 0], [.105, -.63, 0], [.125, -.555, 0]], 2).map(([q, y]) => [.03 + c * q, y, .05 + g * q]), t => .0115 - .006 * t, 5); } M.stoffa([.20, .145, .080]); M.tubo([[.03, -.36, .05], [.01, -.27, .03], [.02, -.18, .01]], .0125, 5); });
  // un'asta sola, con gli stracci: dice da che parte tira il vento
  const S0 = [FX1 + .012, 2.60, FZ1 + .03], S1 = [FX1 + .035, 4.12, FZ1 - .16]; M.ferro(.5, [.10, .09, .08]); M.tubo([S0, V.mix(S0, S1, .5), S1], t => .0125 - .005 * t, 5); for (const [t, l, k] of [[.985, .40, 1], [.90, .26, 5], [.82, .17, 9]]) { const p = V.mix(S0, S1, t); straccio(M, p, V.add(p, [.005, -.085, .008]), [.10, -.12, -1], l, [.115, .026, .019], k); }
  // pioli sul fianco destro, dalla pedana al tetto
  M.destra(() => { tubi(M); for (const z of [-.345, -.600]) tuboC(M, [[.72, 1.10, z], [.835, 1.25, z], [.835, 2.10, z], [.755, 2.56, z], [.60, 2.66, z], [.50, 2.60, z]], .014, 6, 2); M.ferro(.35, [.20, .19, .175], .45); for (const [x, y] of [[.835, 1.33], [.835, 1.62], [.835, 1.91], [.818, 2.20], [.768, 2.47]]) tirante(M, [x, y, -.345], [x, y, -.600], .013, 6); });
}

// ------------------------------------------------------------------ carico: il fusto dell'acqua sotto la parabola, gomma di scorta e tanica in coda, cassetta dei ferri, argano a mano
/** Argano a mano: tamburo con la fune d'acciaio fra due piastre, corona e manovella. Centro del tamburo in (ax, ay, az), g da che parte sporge la manovella */
function argano(M, ax, ay, az, g = -1) {
  M.ferro(.5, [.115, .104, .092], .55); for (const e of [-1, 1]) M.piastra([[-.075, -.095], [.075, -.095], [.085, .02], [.05, .150], [-.05, .150], [-.085, .02]], .010, [ax + e * .165, ay, az], [0, 0, 1], [0, 1, 0]); M.ferro(.3, [.24, .23, .21], .4); M.tubo([[ax - .20, ay, az], [ax + .235, ay, az], [ax + .245, ay - .13, az + g * .03], [ax + .315, ay - .13, az + g * .03]], .012, 6); M.ferro(.35, [.21, .20, .185], .42); M.tornio(passi(-1, 1, 14).map((t, k) => [.070 + (k % 2 ? .006 : 0), t * .150]), 9, [ax, ay, az], [1, 0, 0]); corona(M, [ax - .185, ay, az], [1, 0, 0], .069, 12, .012); M.mat([.15, .085, .042], .7, 0, 0, TIPO.OSSO); M.tornio([[.0004, 0], [.017, .004], [.020, .05], [.0004, .10]], 7, [ax + .285, ay - .13, az + g * .03], [1, 0, 0]);
}
const SC = [.215, 1.670, -2.215];
function carico(M) {
  vern(M, [.060, .068, .062], .45, .6); bidone(M, [-.02, 1.640, -1.735], [1, 0, 0], .245, .80, { seg: 12, base: true, ammacca: .5, seme: 3 }); for (const x of [-.24, .20]) cinghia(M, [[x, 1.40, -1.47], [x, 1.62, -1.478], [x, 1.83, -1.57], [x, 1.90, -1.735], [x, 1.83, -1.90], [x, 1.62, -1.992], [x, 1.40, -2.00]], { w: .040, col: [.13, .085, .045], dove: x < 0 ? .3 : null });
  M.con([.27, 1.385, -1.10], ruota(0, .6, 0), .80, () => sacco(M, { col: [.17, .13, .080], det: .5 }));
  // portaruota: due bracci dal pianale, piastra e tre dadi
  tubi(M); for (const [x, y] of [[-.02, 1.45], [.45, 1.45]]) tirante(M, [x, 1.24, -2.02], [SC[0] + (x - SC[0]) * .3, SC[1] - .02, SC[2] + .13], .020, 6, .05); tirante(M, [SC[0], 1.530, -2.03], [SC[0], SC[1], SC[2] + .15], .022, 6, .04); M.ferro(.45, [.15, .14, .13]); M.tornio([[.0004, .0], [.115, 0], [.115, .012], [.05, .016], [.045, .03]], 12, [SC[0], SC[1], SC[2] + .135], [0, 0, -1]);
  cinghia(M, [[-.02, 1.36, -2.07], [-.045, 1.50, -2.37], [.10, 1.665, -2.385], [.32, 1.74, -2.385], [.475, 1.86, -2.37], [.49, 2.02, -2.20], [.48, 1.76, -2.06]], { w: .042, n: [0, 0, -1], col: [.12, .075, .040], dove: .5 });
  // tanica dell'acqua in piedi nella sua gabbia di ferro piatto
  const tx = -.385, tz = -2.165; bruciata(M, () => M.tanica([tx, 1.640, tz], ruota(0, P2, 0), [.075, .115, .105]), { quanta: .75, seme: 2, spento: .9 }); M.ferro(.5, [.105, .095, .085]); for (const x of [tx - .10, tx + .10]) { tavola(M, [x, 1.432, -2.04], [x, 1.432, tz - .095], .016, .005, .02); tavola(M, [x, 1.432, tz - .092], [x, 1.62, tz - .092], .016, .004, .02); } for (const y of [1.60]) { tavola(M, [tx - .19, y, tz - .096], [tx + .19, y, tz - .096], .005, .017, .02); for (const e of [-1, 1]) tavola(M, [tx + e * .19, y, tz - .092], [tx + e * .19, y, -2.05], .005, .017, .02); }
  // paraurti di tubo, mensola con la cassetta
  tubi(M); tuboC(M, [[-.60, 1.24, -1.96], [-.55, 1.235, -2.07], [-.30, 1.23, -2.10], [.30, 1.23, -2.10], [.55, 1.235, -2.07], [.60, 1.24, -1.96]], .030, 8, 2); M.due(() => tirante(M, [.34, 1.27, -1.99], [.34, 1.235, -2.09], .024, 6, .03));
  M.ferro(.55, [.12, .11, .10]); for (const x of [-.53, -.19]) { tavola(M, [x, 1.225, -2.12], [x, 1.02, -2.135], .012, .004, .02); tavola(M, [x, 1.02, -2.06], [x, 1.02, -2.27], .012, .004, .02); } M.scatola([-.36, 1.023, -2.165], [.200, .004, .100], .002); M.con([-.36, 1.028, -2.170], ruota(0, .05, 0), 1, () => cassetta(M, .37, .155, .170, [.085, .034, .024]));
  // argano a mano; il gancio sta agganciato al paraurti
  const ax = .215, ay = 1.090, az = -2.130; argano(M, ax, ay, az);
  M.ferro(.35, [.20, .19, .175]); tuboC(M, [[ax - .04, ay - .074, az], [ax - .10, ay - .110, az - .05], [ax - .20, ay - .02, az - .09], [-.075, 1.150, -2.170]], .0085, 5, 4, { aperto: true }); M.ferro(.4, [.16, .15, .14]); M.tubo(morbida([[-.075, 1.150, -2.170], [-.075, 1.215, -2.160], [-.075, 1.285, -2.120], [-.075, 1.270, -2.060], [-.075, 1.215, -2.060]], 2), .013, 6);
}

// ------------------------------------------------------------------ interni: lamiera, cruscotto con il suo strumento, altimetro e bussola, leve, sedile, cassetta
function interni(M) {
  const zP = x => { const p = Math.abs(x) < .538 ? 0 : Math.asin(lim((Math.abs(x) - .538) / .212, 0, 1)); return .656 - .212 * (1 - Math.cos(p)) - .058 * (x / .748) ** 2; };
  vern(M, DENTRO, .20, .6); M.due(() => pelle(M, liscia, [0, ...tratti([V_P[0] - MV, A1], .27), .63, .72, ...tratti([V_P[1] + MV, VANO[0], VANO[1], V_A[0] - MV, V_A[1] + MV, V_R[0] - MV, A5], .20)], [1.275, VANO[2], 1.60, V_P[2] - MV, V_A[2] - MV, V_A[3] + MV, V_P[3] + MV, YT], { gira: true, alza: .036, salta: fori })); M.stoffa([.23, .18, .12]); M.due(() => pelle(M, tetto, tratti([0, A1, A2, A3, A4, A5], .34), [-.02, .16, .40, .70, .97], { gira: true, alza: .032 }));
  // pavimento sopra e sotto, con le nervature
  const giro = passi(0, 2 * A5, 28).map(s => pianta(s, 1.23)); M.gomma(.022, .95); M.griglia((i, j) => { const p = giro[i], k = [.965, .80, .02][j]; return [p[0] * k, 1.262, p[2] * k]; }, 28, 2, { chiusa: true, normale: () => [0, 1, 0] }); vern(M, BRUNO, .6); M.griglia((i, j) => { const p = giro[i], k = [.965, .82, .02][j]; return [p[0] * k, 1.226, p[2] * k]; }, 28, 2, { chiusa: true, gira: true, normale: () => [0, -1, 0] }); tubi(M); for (const z of [-.36, .28]) M.scatola([0, 1.212, z], [.60, .014, .028], .004); M.gomma(.03, .9); trave(M, 0, [[1.32, -.48], [1.32, -.40], [1.33, .42], [1.34, .50]], .105, .075, 1);
  // cruscotto: lamiera curva color carrozzeria
  vern(M, [.085, .070, .050], .25, .6); M.griglia((i, j) => { const x = mix(-.69, .69, i / 14), [t, y] = [[0, 1.945], [.5, 1.945], [1, 1.925], [1.10, 1.895], [1.06, 1.79], [.95, 1.74], [.60, 1.72]][j]; return [x, y, mix(zP(x) - .045, .455, t)]; }, 14, 6, {});
  // palpebra dello strumento, spie, interruttori
  vern(M, NERO, .25, .5); M.griglia((i, j) => { const a = i / 20 * 6.28318, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, -.2), [z, w] = [[.592, .86], [.575, .98], [.508, 1.0], [.499, .985], [.505, .93], [.545, .915]][j], y = s * k * .088 * w; return [.33 + c * k * .166 * w, 2.005 + y, z + y * .22]; }, 20, 5, { chiusa: true }); M.ferro(.4, [.30, .28, .26]); for (let k = 0; k < 4; k++) { const x = .08 - k * .055; M.tubo([[x, 1.862, .449], [x, 1.862 + (k % 2 ? .012 : -.012), .420]], .005, 5); } 
  // sul cruscotto quello che serve in montagna: altimetro, bussola e la pressione dell'olio, in una lamiera piegata; accanto l'orologio di un autobus
  M.con([-.02, 1.946, .515], ruota(0, Math.PI - .40, 0), 1, () => { M.ferro(.45, [.10, .092, .084], .55); M.piastra([[-.165, 0], [.165, 0], [.165, .105], [.135, .135], [-.135, .135], [-.165, .105]], .010, [0, 0, -.012], [1, 0, 0], [0, 1, 0]); M.scatola([0, .008, -.06], [.150, .008, .050], .003); quadrante(M, [-.095, .066, -.006], .046, 1.05, { seconda: 2.6, tutto: true, tacche: 12 }); quadrante(M, [.012, .072, -.006], .050, 2.2, { tacche: 9, rosso: [-.78, .30] }); quadrante(M, [.112, .062, -.006], .036, .7, { ghiera: 'nera', tacche: 7 }); });
  M.con([-.36, 1.946, .500], ruota(0, Math.PI - .62, 0), 1, () => { M.ferro(.5, [.12, .11, .10]); M.scatola([0, .070, -.045], [.075, .070, .036], .012); quadrante(M, [0, .072, -.008], .056, 2.0, { seconda: .4, tutto: true, tacche: 12 }); });
  // leve lunghe con il pomello di legno; pedali
  for (const [x, z, y, q] of [[.035, .12, 1.86, .03], [-.055, .08, 1.68, -.02]]) { M.ferro(.35, [.30, .28, .26]); tuboC(M, [[x, 1.38, z], [x + q * .4, 1.62, z - .01], [x + q, y, z - .09]], .0085, 6, 2); M.con([x + q, y - .012, z - .088], ruota(-.33, 0, -.1), 1, () => { M.mat(q > 0 ? [.15, .085, .042] : [.06, .045, .035], .6, 0, 0, TIPO.OSSO); M.tornio([[.0004, 0], [.013, .002], [.027, .026], [.024, .046], [.0004, .056]], 9, [0, 0, 0], [0, 1, 0]); }); } M.ferro(.5); for (const x of [.22, .33, .46]) { M.scatola([x, 1.40, .50], [.030, .042, .008], .004, ruota(-.5, 0, 0)); M.tubo([[x, 1.41, .51], [x, 1.62, .62]], .007, 5); }
  // sedile del guidatore, cassetta con il cuscino per il passeggero, specchietto
  sedile(M, [.33, 1.665, -.25], [.105, .058, .034], .84); vern(M, NERO, .4); M.scatola([.33, 1.43, -.25], [.19, .165, .19], .012); M.stoffa([.25, .165, .09], .9); M.scatola([-.34, 1.44, -.24], [.21, .175, .20], .010); M.stoffa([.095, .12, .11]); M.scatola([-.34, 1.66, -.24], [.20, .045, .20], .035); M.scatola([-.34, 1.93, -.49], [.21, .20, .045], .035, ruota(-.12, 0, 0));
  M.gomma(.03); M.tubo([[0, 2.45, .455], [0, 2.415, .40]], .006, 5); M.scatola([0, 2.40, .39], [.085, .026, .010], .008); M.mat([.42, .44, .47], .07, 1, 0, TIPO.GOMMA); M.poli([[-.078, 2.380, .3785], [-.082, 2.400, .3785], [-.078, 2.421, .3785], [.078, 2.421, .3785], [.082, 2.400, .3785], [.078, 2.380, .3785]], [0, 0, -1]);
}

// ------------------------------------------------------------------ vetri: due mezzi parabrezza, lunotto, angolo sinistro, e quello del taxi mezzo abbassato. A sinistra non ce n'è più
function vetri() {
  const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0); const lastra = ([a, b, c, d], n, m) => pelle(M, liscia, passi(a - .008, b + .008, n), passi(c - .008, d + .008, m), { alza: -.012 });
  M.con([0, RIALZO, 0], null, 1, () => { M.due(() => lastra(V_P, 11, 5)); lastra(V_R, 10, 4); lastra(V_A, 6, 3); M.destra(() => sulVano(M, () => sposta(M, telaioT, () => vetroPortiera(M, 'taxi', { ...PX, vetro: 'meta', quanto: .45 })))); }); return M.fine();
}

// ------------------------------------------------------------------ ruote da trattore e mozzi
const ruotaT = (dentro, metallo) => () => ruotaMezzo({ r: .68, b: .24, cerchio: .365, disegno: 'frecce', n: 18, alt: .060, dentro, metallo, ruggine: .55, fori: 8, anello: true, bulloni: 12, dadi: 6, seme: 41 });
/** Mozzo: tamburo, giunto a sfera (davanti) o riduttore (dietro), leva dello sterzo e tubo del freno. Non gira, sterza soltanto */
const mozzo = ant => () => {
  const M = new Modello(), X = [-1, 0, 0]; M.ferro(.6, [.17, .155, .14]); M.tornio([[.215, -.02], [.225, .02], [.225, .07], [.20, .085], [.10, .095]], 20, [-.02, 0, 0], X);
  if (ant) { M.ferro(.35, [.34, .32, .29], .35); M.tornio([[.105, .07], [.122, .11], [.118, .16], [.095, .20], [.070, .215]], 16, [-.02, 0, 0], X); M.ferro(.6, [.15, .14, .13]); M.scatola([-.15, .115, 0], [.045, .030, .050], .012); M.scatola([-.15, -.115, 0], [.045, .030, .050], .012); tuboC(M, [[-.14, -.03, .11], [-.17, .01, .17], [-.235, .02, .20]], .020, 7, 3); }
  else { M.ferro(.55, [.19, .17, .15]); M.scatola([-.15, 0, 0], [.055, .125, .125], .05); M.tornio([[.075, .10], [.095, .14], [.085, .20]], 14, [-.02, 0, 0], X); M.ferro(.6, [.16, .14, .125]); for (const x of [-.245, -.345]) M.piastra([[-.17, .01], [0, -.14], [.12, -.14], [.21, .04], [.21, .14], [.12, .14], [.03, .085], [-.17, .085]], .010, [x, 0, 0], [0, 0, 1], [0, 1, 0]); M.scatola([-.27, -.035, .02], [.08, .045, .07], .012); M.cromo(.5); for (const [y, z] of [[-.10, .06], [-.01, .15], [.10, .17], [.045, -.135]]) M.tubo([[-.225, y, z], [-.365, y, z]], .012, 6); }
  M.gomma(.03); tuboC(M, [[-.16, .13, -.05], [-.24, .22, -.03], [-.30, .20, -.02]], .009, 5, 3); return M.fine();
};

// ------------------------------------------------------------------ sospensioni che si muovono: su = attacco sul telaio (già alzato), giu = dalla parte della ruota
// Tutto ciò che sta in basso è attaccato al mozzo o alla sua mensola: così, anche con il ponte storto, niente si stacca
const H = RIALZO, sosp = [
  // ponti rigidi e barra dello sterzo; mensole che portano le molle
  { t: 'ponte', asse: 0, r: .060, diff: .165, dentro: .24 }, { t: 'ponte', asse: 0, r: .019, diff: .028, dentro: .25, y: .02, z: .20 }, { t: 'ponte', asse: 1, r: .064, diff: .175, dentro: .22 },
  { t: 'braccio', asse: 0, su: [-.14, 0, 0], giu: [-.57, .02, 0], suRuota: true, r: .046 }, { t: 'braccio', asse: 1, su: [-.14, 0, 0], giu: [-.47, .02, 0], suRuota: true, r: .048 },
  // molle da trattore, sciolte attorno al loro ammortizzatore, più un secondo ammortizzatore inclinato per ruota
  { t: 'ammo', asse: 0, su: [.50, 1.945 + H, 1.40], giu: [-.47, .05, 0], r: .036, col: [.12, .11, .10] }, { t: 'molla', asse: 0, su: [.50, 1.92 + H, 1.40], giu: [-.47, .10, 0], r: .086, giri: 12, filo: .019, col: [.105, .045, .032], rug: .40 },
  { t: 'ammo', asse: 1, su: [.585, 1.995 + H, -1.43], giu: [-.40, .05, 0], r: .036, col: [.12, .11, .10] }, { t: 'molla', asse: 1, su: [.585, 1.97 + H, -1.43], giu: [-.40, .11, 0], r: .086, giri: 12, filo: .019, col: [.105, .045, .032], rug: .40 },
  { t: 'ammo', asse: 0, su: [.55, 1.86 + H, 1.10], giu: [-.55, .03, -.078], r: .032, col: [.10, .095, .088] }, { t: 'ammo', asse: 1, su: [.562, 1.76 + H, -1.74], giu: [-.295, .045, -.135], r: .032, col: [.10, .095, .088] },
  // bracci lunghi, puntoni alti, un albero di trasmissione per ruota
  { t: 'braccio', asse: 0, su: [.28, .96 + H, .20], giu: [-.57, -.05, -.02], r: .040, col: [.085, .072, .060], rug: .5 }, { t: 'braccio', asse: 1, su: [.37, .96 + H, -.20], giu: [-.295, -.10, .06], r: .040, col: [.085, .072, .060], rug: .5 },
  { t: 'braccio', asse: 1, su: [.43, 1.14 + H, -.50], giu: [-.295, .10, .17], r: .022 }, { t: 'braccio', asse: 0, su: [.078, 1.13 + H, .25], giu: [-.57, .05, -.07], r: .028 }, { t: 'braccio', asse: 1, su: [.078, 1.13 + H, -.25], giu: [-.295, -.01, .15], r: .028 },
];

export const PARTI = { telaio, gabbia, cabina, porte, interni, muso, scarichi, cassone, dietro: M => M.due(l => parafango(M, l, true)), parabola, coffa, carico };

export default {
  id: 'stambecco', nome: 'Trampoli',
  P: {
    massa: 2700, inerzia: [5300, 5100, 1450], baricentro: [0, .90, .04], aereo: { cxA: 1.7 },
    assi: [
      { z: 1.45, x: .98, r: .68, largo: .24, inerzia: 30, sterza: 1, trazione: .5, freno: 4700, molla: 26500, compr: 2100, estens: 3300, barra: 3000, finecorsa: 300000, aderenza: 1.02, attacco: 1.25, su: .38, giu: .34 },
      { z: -1.45, x: .98, r: .68, largo: .24, inerzia: 30, sterza: 0, trazione: .5, freno: 3300, molla: 25500, compr: 2050, estens: 3200, barra: 1500, finecorsa: 300000, aderenza: 1.05, attacco: 1.25, su: .38, giu: .34 },
    ],
    ruota: { rilassamento: .42, sensibilitaCarico: .08 },
    motore: { coppia: [[600, 430], [1000, 530], [1600, 620], [2400, 680], [3000, 690], [3800, 650], [4400, 580], [4800, 500], [5200, 370]], minimo: 680, limite: 4950, inerzia: .34, attrito: [22, .019] },
    cambio: { rapporti: [2.55, 1.52, 1], retro: -2.4, finale: 7.9, rendimento: .84, tempoCambiata: .40, attesaMinima: .9, salita: [2300, 4650], scalata: [1200, 2900], convertitore: { capacita: .0118, moltiplica: 1.8, blocco: 14 }, differenziale: { precarico: 500, rigidezza: 700, massimo: 5000, centrale: 700 } },
    freni: { stazionamento: 2200, accompagna: 820 },
    sterzo: { angoloMax: 33, margine: 1.12, andata: 3.0, andataVeloce: 1.9, ritorno: 4.6, autoallineamento: .60 },
    aiuto: { imbardata: 14000, tagliaGas: .5, slipMax: 2.8, massimo: 17000 },
    // blocchi per gli urti: telaio con motore e cassone, tetto, parafanghi davanti, parafanghi dietro, coffa, parabola (sta solo a destra). Camino e telo restano fuori
    gusci: [
      [[.37, 1.05, .30], [.37, 1.05, -.30], [.60, 1.33, 2.20], [.30, 1.24, 2.33], [.33, 2.08, 2.08], [.52, 2.11, 1.45], [.77, 1.36, .55], [.77, 1.24, -.42], [.78, 2.09, .52], [.70, 2.09, -.60], [.48, 1.42, -2.36], [.47, 1.88, -2.38]],
      [[.79, 2.06, .48], [.70, 2.06, -.62], [.62, 2.66, .24], [.62, 2.74, -.10], [.56, 2.70, -.58], [.26, 2.80, .22], [.26, 2.80, -.34], [.34, 2.10, .66], [.50, 2.10, -.79], [.42, 2.72, -.78]],
      [[1.24, 1.66, .72], [1.24, 1.62, 2.18], [1.22, 1.86, 1.02], [1.22, 1.86, 1.86], [.92, 2.02, 1.18], [.92, 2.02, 1.72], [.70, 1.62, .72], [.70, 1.58, 2.18], [.34, 1.92, 1.30], [.34, 1.92, 1.80]],
      [[1.24, 1.66, -.72], [1.24, 1.62, -2.18], [1.22, 1.86, -1.02], [1.22, 1.86, -1.86], [.92, 2.02, -1.18], [.92, 2.02, -1.72], [.70, 1.62, -.72], [.70, 1.58, -2.18], [.59, 2.14, -1.43]],
      [[.52, 1.86, -.82], [.52, 1.86, -1.40], [.72, 2.26, -.82], [.72, 2.26, -1.42], [.72, 3.18, -.82], [.72, 3.18, -1.42]],
      [...[0, 1, 2, 3, 4, 5, 6, 7].map(k => PIATTO(k * .7854, 1.01)), PIATTO(.8, .25, -.03), PIATTO(3.9, .25, -.03)].map(([x, y, z]) => [x, y + RIALZO, z]),
    ],
  },
  corpo() { const M = new Modello(); M.con([0, RIALZO, 0], null, 1, () => { for (const f of Object.values(PARTI)) f(M); }); return M.fine(); },
  vetri, ruote: [ruotaT(.32, [.135, .124, .112]), ruotaT(.78, [.115, .100, .088])], mozzi: [mozzo(true), mozzo(false)], sosp,
  scorte: [{ p: [SC[0], SC[1] + H, SC[2]], rot: [0, P2, 0], asse: 0, s: .58 }],
  volante: { p: [.33, 1.985 + H, .385], inc: .5, s: .92 }, strumenti: { p: [.33, 2.005 + H, .534], inc: .22, s: .95, max: 180, giri: 6 },
  tergi: { x: [.10, -.52], y: 1.965 + H, r: .34, z: .40 }, cintura: 1.99 + H, basso: [1.60, 1.20],
  vista: { dist: 8.4, alt: 4.75, mira: 1.95, dentro: [.33, 2.245 + H, .06], inc: .075, siede: { piedi: [1.50, .52], schiena: .14 } }, ombra: [.72, 1.9],
  fiamme: [{ p: [CIMA[0], CIMA[1] + H, CIMA[2]], d: [.22, .97, -.06], r: .058, l: .75, quando: 'cambio' }, { p: [-.68, 1.085 + H, -.56], d: [-.35, -.08, -1], r: .05, l: .45, quando: 'cambio' }],
  fumo: [{ p: [CIMA[0], CIMA[1] + H, CIMA[2]], col: [.05, .045, .04], quanto: 1 }],
  prove: { t100: [6.5, 9.5], vmax: [135, 168], pendenza: 34, gradino: .9 },
};
