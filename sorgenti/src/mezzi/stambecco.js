// Stambecco: un vecchio pick-up piccolo e tondo issato su ruote da trattore, con molle lunghe più di un metro e due sciabole di corno sulla fronte.
import { Modello, TIPO, V, lim, mix, sm, curvaPunti, morbida, ruota } from '../attrezzi.js';
import { ruotaMezzo, motoreV, sedile } from '../pezzi.js';
import { rum } from '../rumore.js';
import { passi, tratti, tuboC, vissuta, pelle, suPelle, orlo, finestra, sagoma, trave, dado, tirante, tavola, piede, cornoNodoso, fascia, teschioCapra } from './_stambecco_forma.js';

// ------------------------------------------------------------------ colori e misure comuni
const OCRA = [.48, .285, .052], OCRA2 = [.39, .215, .038], CELESTE = [.115, .215, .265], CREMA = [.56, .48, .33], MINIO = [.235, .075, .045], ROSSO = [.60, .045, .018], NERO = [.055, .050, .045], TUBI = [.13, .115, .10], DENTRO = [.40, .325, .19], P2 = Math.PI / 2;
// tutta la carrozzeria è disegnata più in basso e poi alzata di RIALZO: telaio, cabina e corna insieme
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
const cassa = vissuta(liscia, .0045, [[.70, 1.52, .55, .13, .030], [-.74, 1.68, -.30, .14, .034], [-.60, 1.45, -.55, .14, .038], [.35, 1.60, -.66, .13, .024]]), portaS = vissuta(liscia, .003, [[.77, 1.46, -.20, .15, .032], [.77, 1.72, .22, .09, .014]], 40);
const tetto = vissuta((s, t) => { const p = pianta(s, YT), a = lim(t, 0, .999) * P2, k = Math.pow(Math.cos(a), .82) * (1 + .012 * (1 - t)); return [p[0] * k, YT + .150 * Math.pow(Math.max(0, Math.sin(a)), .92) + (t < 0 ? t * .1 : 0), -.03 + (p[2] + .03) * k]; }, .005, [[-.30, 2.62, -.18, .15, .036], [.25, 2.63, -.28, .10, .016]], 9);
// aperture [da, a, basso, alto]: porta, parabrezza che gira sull'angolo, finestrino, vetro d'angolo, lunotto. m = cornice attorno
const PORTA = [.905, 1.625, 1.30, 2.482], V_P = [.034, .800, 1.985, 2.440], V_D = [.972, 1.560, 1.989, 2.436], V_A = [1.745, 2.090, 2.020, 2.400], V_R = [2.215, 2.985, 2.020, 2.400], MV = .016, buco = ([a, b, c, d], m, s, y) => s > a - m && s < b + m && y > c - m && y < d + m;
const fori = (s, y) => buco(V_P, MV, s, y) || buco(V_A, MV, s, y) || buco(V_R, MV, s, y);

const vern = (M, col, rug = .30, ruv = .5) => M.vernice(col, rug, ruv), tubi = M => M.ferro(.55, TUBI);
/** Toppa di lamiera imbullonata sopra la superficie f, nel riquadro [s0, s1, y0, y1] */
function toppa(M, f, [a, b, c, d], col, rug = .5, op = {}) { const al = op.alza ?? .009, L = [[a, c], [b, c], [b, d], [a, d], [a, c]]; vern(M, col, rug, .55); pelle(M, f, passi(a, b, 4), passi(c, d, 4), { ...op, alza: al }); M.griglia((i, j) => { const k = Math.min(3, i >> 2), t = i / 4 - k, { p, n } = suPelle(f, mix(L[k][0], L[k + 1][0], t), mix(L[k][1], L[k + 1][1], t), op.gira); return V.add(p, n, j ? -.004 : al); }, 16, 1, { gira: !op.gira }); M.ferro(.45, [.20, .185, .17]); const e = (b - a) * .09, g = (d - c) * .09; for (const [s, y] of [[a + e, c + g], [b - e, c + g], [b - e, d - g], [a + e, d - g], [(a + b) / 2, c + g], [(a + b) / 2, d - g]]) { const { p, n } = suPelle(f, s, y, op.gira); dado(M, V.add(p, n, al), n, .008); } }
/** Impronta di zoccolo dipinta con lo stampino: due unghie a goccia. Centro (a, b), mezza altezza r; ka e kb = quante unità di f vale un metro, kb negativo la capovolge */
function impronta(M, f, a, b, r, col, op = {}) { const ka = op.ka ?? 1, kb = op.kb ?? 1; vern(M, col, -.22, .7); for (const l of [-1, 1]) pelle(M, (x, t) => { const w = .56 * Math.min(1, Math.sqrt(Math.max(0, t) * 5)) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, t), 2.3)), .72); return f(a + l * (.05 + .13 * t * t + x * w) * r * ka, b + (t * 2 - 1) * r * kb); }, [0, .5, 1], [.004, .08, .24, .46, .68, .85, .95, .998], { alza: op.alza ?? .005, gira: (l < 0) !== (kb < 0) !== !!op.gira }); }

// ------------------------------------------------------------------ telaio, staffe dei bracci lunghi, cambio e rinvio, torri delle molle, predelle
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
  // predelle: tubo lungo la porta, piastra forata a sinistra e staffa appesa per salire
  M.due(() => { tubi(M); tuboC(M, [[.40, 1.115, .62], [.66, 1.10, .60], [.735, 1.10, .48], [.735, 1.10, -.42], [.66, 1.10, -.54], [.40, 1.115, -.56]], .023, 7, 2, { aperto: true }); tirante(M, [.37, 1.11, .05], [.73, 1.10, .05], .018); });
  M.ferro(.6, [.20, .18, .16]); M.piastra([[-.30, -.055], [.30, -.055], [.30, .055], [-.30, .055]], .006, [.665, 1.127, .06], [0, 0, 1], [1, 0, 0], { buchi: [-.21, -.07, .07, .21].map(z => Array.from({ length: 6 }, (_, i) => [z + .032 * Math.cos(i * 1.0472), .032 * Math.sin(i * 1.0472)])) });
  M.ferro(.6); for (const z of [-.07, .17]) tirante(M, [.735, 1.09, z], [.755, .845, z * .9 + .005], .008, 5); M.tubo([[.755, .845, -.075], [.755, .845, .175]], .017, 7);
}
// gabbia di tubi: dai duomi davanti lungo i montanti e il bordo del tetto, fino all'arco dietro la cabina e ai duomi dietro
function gabbia(M) {
  tubi(M); M.due(() => {
    tuboC(M, [[.50, 1.955, 1.42], [.605, 1.92, 1.05], [.735, 1.90, .70], [.788, 1.955, .47], [.742, 2.20, .36], [.676, 2.44, .25], [.630, 2.575, .06], [.600, 2.607, -.16], [.582, 2.595, -.38], [.545, 2.545, -.60], [.50, 2.44, -.785]], .022, 7, 2);
    tuboC(M, [[.50, 1.14, -.74], [.50, 1.60, -.785], [.50, 2.34, -.79], [.482, 2.48, -.785], [.41, 2.575, -.775], [.27, 2.600, -.77], [0, 2.605, -.77]], .022, 7, 2, { aperto: true }); tuboC(M, [[.585, 2.00, -1.385], [.550, 2.25, -1.10], [.503, 2.42, -.80]], .019, 6, 2, { aperto: true });
    tirante(M, [.34, 1.13, -.60], [.50, 1.16, -.74], .020, 6, .05); tuboC(M, [[.630, 2.573, .065], [.47, 2.655, .10], [.24, 2.700, .115], [0, 2.708, .12]], .019, 7, 2, { aperto: true });
  });
}

// ------------------------------------------------------------------ cabina: pelle, porte, tetto, specchi, tergicristalli
const BS = [0, V_P[0] - MV, V_P[1] + MV, PORTA[0], PORTA[1], V_A[0] - MV, V_A[1] + MV, V_R[0] - MV, A5], BY = [1.22, PORTA[2], 1.42, 1.45, 1.86, 1.898, 1.912, 1.925, 1.940, V_P[2] - MV, V_A[2] - MV, V_A[3] + MV, V_P[3] + MV, PORTA[3], YT];
function cabina(M) {
  vern(M, OCRA); M.due(() => { pelle(M, cassa, tratti(BS, .082), tratti(BY, .105), { salta: (s, y) => fori(s, y) || buco(PORTA, 0, s, y), colore: (s, y, p) => V.per(OCRA, 1 - .10 * rum(p[2] * 2 + 3, p[1] * 2) - .14 * sm(1.40, 1.22, y)) }); finestra(M, cassa, V_P, .06, MV, { gomma: true, interno: DENTRO, lu: 9 }); finestra(M, cassa, V_A, .06, MV, { gomma: true, interno: DENTRO }); orlo(M, t => suPelle(liscia, t * A5, 1.22), 24, .035); });
  finestra(M, cassa, V_R, .06, MV, { gomma: true, interno: DENTRO, lu: 7 });
  // tetto, gocciolatoio tutto attorno, sfiato in cima
  M.due(() => pelle(M, tetto, tratti([0, A1, A2, A3, A4, A5], .14), [0, .09, .20, .33, .47, .62, .78, .955], { colore: (s, t, p) => V.per(OCRA, 1.04 + .10 * rum(p[0] * 3, p[2] * 3)) }));
  vern(M, OCRA2, .35); M.tubo(passi(0, 2 * A5, 48).map(s => { const { p, n } = suPelle(liscia, s, YT - .006); return V.add(p, n, .008); }), .0115, 4, { aperto: true });
  M.ferro(.5, [.22, .20, .18]); M.tornio([[.078, -.01], [.074, .010], [.052, .016], [.052, .040], [.094, .046], [.092, .058], [.0004, .076]], 12, [0, YT + .146, -.10], [0, 1, 0]);
  toppa(M, tetto, [1.10, 1.52, .16, .50], MINIO, .55); M.mx = -1; toppa(M, tetto, [2.05, 2.40, .10, .40], [.20, .185, .165], .75); toppa(M, cassa, [1.70, 1.98, 1.32, 1.60], CREMA, .5); M.mx = 1;
  M.due(l => porta(M, l));
  // le impronte dello stambecco che è salito sul tetto
  impronta(M, tetto, 2.16, .22, .090, CREMA, { ka: 1.08, kb: 2.0, alza: .010 }); impronta(M, tetto, 2.42, .50, .090, CREMA, { ka: 1.45, kb: 1.65, alza: .010 });
  // specchi fissati alla gabbia: tondo a sinistra; da camion a destra, senza vetro
  M.gomma(.03, .5); tuboC(M, [[.778, 2.04, .43], [.87, 2.07, .48], [.94, 2.10, .49]], .009, 6, 2); vern(M, CREMA, .5); M.tornio([[.080, -.004], [.088, 0], [.082, .010], [.05, .030], [.0004, .035]], 14, [.95, 2.115, .475], [0, 0, 1]); M.mat([.42, .44, .47], .07, 1, 0, TIPO.GOMMA); M.tornio([[.080, 0], [.0004, .002]], 14, [.95, 2.115, .470], [0, 0, -1]);
  M.ferro(.6); tuboC(M, [[-.782, 1.99, .45], [-.90, 1.99, .47], [-.935, 2.06, .475]], .010, 5, 2); tuboC(M, [[-.728, 2.26, .335], [-.88, 2.32, .43], [-.935, 2.26, .475]], .010, 5, 2); M.scatola([-.935, 2.16, .475], [.062, .115, .022], .012);
  // tergicristalli
  M.gomma(.02, .5); for (const x of [.10, -.52]) { const a = suPelle(cassa, Math.abs(x) + .02, 1.965), q = V.add([x, a.p[1], a.p[2]], a.n, .018), e = suPelle(cassa, Math.abs(x + .34), 2.08), w = V.add([x + .34, e.p[1], e.p[2]], e.n, .014); M.tubo([q, V.mix(q, w, .5), w], .005, 4); M.tornio([[.014, -.01], [.014, .01], [.0004, .012]], 6, q, a.n); }
  // parete parafiamma: pompa dei freni, scatola dei fili, tubi
  M.ferro(.45, [.17, .16, .15]); M.tornio([[.095, 0], [.10, .03], [.06, .06], [.032, .065], [.030, .16], [.0004, .162]], 12, [.36, 1.73, .735], [0, 0, 1]); vern(M, NERO, .3); M.scatola([-.30, 1.74, .765], [.09, .07, .035], .012); M.gomma(.03); tuboC(M, [[-.22, 1.72, .78], [-.10, 1.80, .80], [.10, 1.78, .80], [.30, 1.80, .79]], .010, 5, 2); tuboC(M, [[-.38, 1.72, .77], [-.52, 1.62, .78], [-.56, 1.40, .74], [-.45, 1.20, .72]], .009, 5, 2);
}
function porta(M, l) {
  const col = l > 0 ? CELESTE : OCRA2, f = l > 0 ? portaS : cassa, [a, b, c, d] = PORTA, g = .0055, W = [a + g, b - g, c + g, d - g], al = .003, m2 = .02;
  vern(M, col, l > 0 ? .34 : .40); pelle(M, f, tratti([W[0], V_D[0] - m2, V_D[1] + m2, W[1]], .085), tratti([W[2], 1.42, 1.45, 1.86, 1.898, 1.912, 1.925, 1.940, V_D[2] - m2, V_D[3] + m2, W[3]], .105), { alza: al, salta: (s, y) => buco(V_D, m2, s, y), colore: (s, y, p) => V.per(col, 1 + .16 * rum(p[2] * 2.4 + l, p[1] * 2.1)) }); finestra(M, f, V_D, .06, m2, { alza: al, lu: 5, gomma: true, interno: DENTRO });
  // spessore della porta e fessura scura tutt'attorno
  const giro = (q, k) => { const L = [[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]], [q[0], q[2]]], i = Math.min(3, Math.floor(k * 4)), t = k * 4 - i; return [mix(L[i][0], L[i + 1][0], t), mix(L[i][1], L[i + 1][1], t)]; }, su = (q, h) => t => { const [s, y] = giro(q, t), r = suPelle(f, s, y); return { p: V.add(r.p, r.n, h), n: r.n }; };
  orlo(M, su(W, al), 28, .026); M.gomma(.010, .95); M.griglia((i, j) => su([a - .012, b + .012, c - .012, d + .012].map((x, k) => x + (j ? (k % 2 ? -1 : 1) * .028 : 0)), -.022)(i / 28).p, 28, 1, {});
  // cerniere fuori, maniglia, toppa o impronta
  for (const y of [1.44, 1.80]) { M.ferro(.5, [.20, .185, .17]); const h = suPelle(f, a, y), o = V.add(h.p, h.n, .012); M.tubo([V.add(o, [0, -.045, 0]), V.add(o, [0, .045, 0])], .011, 6); const e = suPelle(f, a + .045, y); M.scatola(V.add(e.p, e.n, .007), [.006, .030, .040], .003); for (const k of [-1, 1]) dado(M, V.add(V.add(e.p, e.n, .013), [0, .017 * k, -.01]), e.n, .006); }
  const m = suPelle(f, b - .085, 1.835), o = V.add(m.p, m.n, .030); M.cromo(.4); M.tornio([[.022, -.030], [.013, -.014], [.012, .004], [.0004, .006]], 7, o, m.n); M.tubo(morbida([o, V.add(o, [.004, .004, .05]), V.add(o, [-.002, -.006, .105])], 2), t => .0095 - .003 * t, 6);
  if (l > 0) impronta(M, f, 1.27, 1.65, .125, CREMA, { alza: .010 }); else toppa(M, f, [1.02, 1.36, 1.34, 1.62], CELESTE, .5);
}

// ------------------------------------------------------------------ corna: piastra sulla fronte, bicchieri imbullonati, tiranti alla gabbia
const CORNO = [[.185, 2.530, .470], [.205, 2.700, .545], [.262, 2.905, .545], [.350, 3.090, .430], [.462, 3.215, .215], [.577, 3.250, -.040], [.675, 3.195, -.295], [.742, 3.070, -.515], [.766, 2.950, -.640]];
function corna(M) {
  M.due(l => {
    const d = cornoNodoso(M, CORNO.map(([x, y, z], i) => [x + (l < 0 ? -.012 * i / 8 : 0), y - (l < 0 ? .020 * i / 8 : 0), z]), [.10, .05, 1], .126, { seme: l > 0 ? 11 : 23, liscio: .09 });
    M.ferro(.55, [.17, .15, .13]); fascia(M, d, 0, .088, .13, 16, true); vern(M, ROSSO, .4); fascia(M, d, .255, .278, .10, 14);
    M.cromo(.5); for (const t of [.030, .066]) { const { c, s, r } = d(t); for (const k of [1, -1]) dado(M, V.add(c, s, k * r * .97), V.per(s, k), .016); }
    const { c: h, f: hf, r: hr } = d(.267), e = [.34, 2.690, .108]; M.ferro(.5, [.17, .155, .14]); tirante(M, V.add(h, hf, -hr * 1.1), e, .011, 6, .06); M.tornio([[.024, -.028], [.030, -.022], [.030, .022], [.024, .028]], 8, e, V.n([1, -.18, -.03]));
    // campanaccio appeso alla punta sinistra
    if (l > 0) { const { c, r } = d(.965), o = V.add(c, [0, -.115, 0]); M.stoffa([.085, .045, .025]); M.griglia((i, j) => { const a = i / 12 * 6.28318; return V.add(c, [(j - .5) * .026, -.045 + Math.cos(a) * (.045 + r * 1.1), Math.sin(a) * (r + .012)]); }, 12, 1, { chiusa: true }); M.mat([.46, .30, .10], .38, .9, .5, TIPO.FERRO); M.griglia((i, j) => { const a = i / 14 * 6.28318, [y, w] = [[0, .006], [-.004, .038], [-.030, .052], [-.140, .078], [-.165, .083], [-.165, .074], [-.040, .040]][j], c2 = Math.cos(a), s2 = Math.sin(a), k = Math.pow(c2 ** 4 + s2 ** 4, -.25); return V.add(o, [c2 * k * w * .72, y, s2 * k * w]); }, 14, 6, { chiusa: true }); M.ferro(.5); M.tubo([V.add(o, [0, -.05, 0]), V.add(o, [.012, -.185, .01])], t => .006 + .012 * t * t, 6); }
  });
  tubi(M); M.tubo([-.90, -.78, -.66, -.52, -.34, -.12, .12, .34, .52, .66, .78, .90].map(s => { const { p, n } = suPelle(liscia, Math.abs(s), 2.488); return [Math.sign(s) * (p[0] + n[0] * .046), 2.492 + .006 * Math.cos(s * 3), p[2] + n[2] * .046]; }), .023, 7);
  const fr = (s, t) => { const q = t < 1 ? suPelle(liscia, s, mix(2.464, YT, t)) : suPelle(tetto, s, (t - 1) * .42); return V.add(q.p, q.n, .022); };
  M.ferro(.6, [.175, .155, .135]); pelle(M, (u, v) => { const p = fr(Math.abs(u), v); return u < 0 ? [-p[0], p[1], p[2]] : p; }, passi(-.42, .42, 12), [0, .5, .98, 1.35, 1.75, 2.15]); M.due(() => { for (const [s, t] of [[.385, .3], [.385, 1.95], [.05, 1.95], [.05, .3]]) dado(M, fr(s, t), t < 1 ? suPelle(liscia, s, 2.47).n : suPelle(tetto, s, .3).n, .014); });
}

// ------------------------------------------------------------------ muso: motore, radiatore, mascherina, teschio, parafanghi, fari
const MOT = [0, 1.30, 1.075], MS = .92;
function motore(M) {
  motoreV(M, MOT, null, MS, { cil: 8, presa: false, collettori: null, coperchi: [.44, .040, .018] });
  // otto trombette d'ottone, una rifatta con un imbuto
  M.con(MOT, null, MS, () => { for (let k = 0; k < 4; k++) for (const l of [1, -1]) { const p = [.052 * l, .43, -.24 + k * .16 + .012 * l], d = V.n([l * .16, 1, 0]), h = .245 + .018 * Math.sin(k * 3 + l), i = k === 2 && l < 0, b = i ? 1.35 : 1; i ? vern(M, MINIO, .4) : M.mat([.62, .47, .22], .26, 1, .24, TIPO.FERRO); M.tornio([[.031, 0], [.031, .02], [.026, .025], [.030, h * .74], [.059 * b, h * .99], [.055 * b, h + .003], [.034, h * .84]], 10, p, d); M.gomma(.008, 1); M.tornio([[.034, h * .84], [.0004, h * .80]], 8, p, d); }
    M.cromo(.4); M.due(() => M.tubo([[.10, .475, -.27], [.10, .475, .27]], .008, 5)); });
  // ventola, radiatore, manicotti
  M.ferro(.5, [.10, .095, .09]); M.tornio([[.05, -.02], [.05, .02], [.0004, .03]], 10, [0, 1.60, 1.585], [0, 0, 1]); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, c = Math.cos(a), s = Math.sin(a), q = [[.045, -.03, -.02], [.215, -.05, -.02], [.215, .05, .025], [.045, .03, .025]].map(([r, w, t]) => [c * r - s * w, 1.60 + s * r + c * w, 1.60 + t]); M.poli(q); }
  M.ferro(.6, [.09, .085, .075]); for (const [z, k, n] of [[1.80, -1, 16], [1.86, 1, 28]]) M.griglia((i, j) => [mix(-.25, .25, i / n), [1.34, 1.40, 1.74, 1.80][j], z + k * (i % 2) * .010], n, 3, { gira: k < 0 }); M.mat([.40, .25, .09], .45, .85, .5, TIPO.FERRO); M.scatola([0, 1.830, 1.83], [.245, .038, .045], .02); M.scatola([0, 1.320, 1.83], [.245, .032, .045], .018); M.due(() => M.scatola([.262, 1.57, 1.83], [.016, .235, .045], .006));
  M.gomma(.028, .6); tuboC(M, [[.05, 1.70, 1.42], [.12, 1.79, 1.55], [.19, 1.80, 1.70], [.19, 1.82, 1.80]], .024, 7, 2, { aperto: true }); tuboC(M, [[-.09, 1.44, 1.47], [-.16, 1.36, 1.60], [-.20, 1.34, 1.80]], .024, 7, 2, { aperto: true });
}
// mascherina: il muso del vecchio cofano segato via, uno scudo tondo con la prua e la bocca con le barre
const SCUDO = [[0, 1.215], [.13, 1.220], [.235, 1.258], [.300, 1.345], [.335, 1.480], [.345, 1.620], [.322, 1.760], [.258, 1.872], [.146, 1.940], [0, 1.962]], prua = (x, y) => 2.035 + .070 * (1 - Math.min(1, Math.abs(x) / .36) ** 1.3) - .12 * ((y - 1.60) / .36) ** 2 * (y > 1.6 ? 1 : .35);
function mascherina(M) {
  const C = morbida(SCUDO.map(([x, y]) => [x, y, 0]), 2), n = C.length - 1, cy = 1.585, pr = [[1.055, -.40], [1.05, -.27], [1.04, -.15], [1.015, -.060], [.97, -.014], [.92, .002], [.875, -.004], [.850, -.022], [.842, -.070]];
  const f = (i, j) => { const [x, y] = C[i], [k, d] = pr[j], X = x * k, Y = cy + (y - cy) * (k > .95 ? k : mix(k, 1, .10)), t = j < 1 ? .028 * Math.sin(i * 2.9) + .015 * Math.sin(i * 6.3) : 0; return [X, Y, prua(X, Y) + d + t + .006 * rum(X * 7, Y * 7 + d * 9)]; };
  const suScudo = (i, j) => ({ p: f(i, j), n: V.n(V.x(V.sub(f(i + 1, j), f(i - 1, j)), V.sub(f(i, j + 1), f(i, j - 1)))) });
  vern(M, OCRA, .32); M.due(() => M.griglia(f, n, pr.length - 1, { normale: (p, q) => p[0] < 1e-4 ? V.n([0, q[1], q[2]]) : q }));
  M.ferro(.5, [.24, .22, .20]); M.due(() => { for (const x of [.045, .105, .165, .222]) { const h = Math.sqrt(Math.max(0, 1 - (x / .31) ** 2)); M.tubo(passi(0, 1, 4).map((t, k) => { const y = mix(cy - .30 * h, cy + .30 * h, t); return [x + (x === .165 ? .014 * Math.sin(k * 1.6) : 0), y, prua(x, y) - .040]; }), .0085, 5, { aperto: true }); } });
  // teschio legato alla mascherina con il fil di ferro
  teschioCapra(M, [0, 1.935, 2.072], ruota(1.36, 0, .05), .62); M.ferro(.55, [.18, .16, .14]); for (const [y, w, z, i] of [[1.845, .140, 2.222, 14], [1.530, .066, 2.226, 9]]) { const { p, n } = suScudo(i, 3), a = V.add(p, n, .010); tuboC(M, [[-a[0], a[1], a[2]], [-w, y + .01, z - .05], [-w * .5, y, z], [0, y - .003, z + .024], [w * .5, y - .005, z], [w, y + .01, z - .05], a], .005, 4, 2); M.due(() => dado(M, p, n, .012)); }
  tubi(M); M.due(() => { M.tubo([[.34, 1.28, 1.96], [.29, 1.34, 1.97]], .018, 6); M.tubo([[.34, 1.30, 1.76], [.30, 1.38, 1.78]], .016, 6); const { p, n: w } = suScudo(15, 2); tirante(M, p, [.28, 1.943, 1.55], .012); piede(M, p, w, V.n([.2, 0, 1])); });
  const { p, n: w } = suScudo(16, 2); M.gomma(.03); M.tornio([[.050, -.004], [.046, .007], [.028, .009]], 10, p, w); M.mat([.40, .25, .09], .38, .9, .5, TIPO.FERRO); M.tornio([[.028, .004], [.028, .024], [.041, .027], [.039, .045], [.0004, .052]], 10, p, w);
}
// parafanghi a pancia, uno per ruota, sospesi alto sopra le gomme: fianco interno, nervatura, bordo arrotolato, estremità segate con la fiamma
const VIA = [[.79, 1.200], [.775, 1.42], [.655, 1.640], [.430, 1.785], [.150, 1.835], [-.150, 1.825], [-.430, 1.735], [-.640, 1.560], [-.765, 1.340], [-.815, 1.165]], SEZ = [[.700, -.150], [.702, -.060], [.708, -.006], [.745, .020], [.84, .050], [.96, .062], [1.045, .054], [1.066, .063], [1.090, .046], [1.180, .004], [1.232, -.052], [1.246, -.112]];
const PF = [false, true].map(d => { const k = d ? -1 : 1, g = sagoma(VIA.map(([z, y]) => [z * k + (d ? -1.45 : 1.45), y]), SEZ, k), f = (u, v) => g(u, mix(.085 + .012 * Math.sin(u * 13 + d) + .007 * Math.sin(u * 37), .905 + .014 * Math.sin(u * 11 + 2) + .007 * Math.sin(u * 41), v)); f.u = tratti(g.u, .12); return f; });
// (dietro la lamiera è percorsa al contrario: per questo lì i bozzi hanno la profondità negativa)
function parafango(M, l, dietro) {
  const g = PF[+dietro], col = l < 0 && !dietro ? MINIO : OCRA, f = vissuta(g, .006, dietro ? [[1.1, 1.86, -1.75, .17, -.050], [1.22, 1.58, -2.12, .15, -.045], [.9, 1.86, -1.2, .14, -.03]] : [[1.15, 1.80, 1.85, .19, .070], [.88, 1.88, 1.3, .15, .030], [1.2, 1.70, .95, .13, .035]], (dietro ? 4 : 1) + l);
  vern(M, col, col === MINIO ? .38 : .30); pelle(M, f, g.u, passi(0, 1, 17), { gira: dietro, colore: (u, v, p) => V.per(col, 1 + .15 * rum(p[2] * 2.3 + l * 3, p[0] * 3)) }); M.tubo(passi(0, 1, 17).map(v => f(1, v)), .0095, 4);
  // staffe di tubo verso le torri e il telaio
  tubi(M); const a = f(.10, .28), b = f(.10, .72), e = f(.06, .96), h = f(.06, .04), T = dietro ? [.585, 1.93, -1.47] : [.50, 1.88, 1.42]; for (const [p, q] of [[a, T], [b, T], [e, dietro ? [.36, 1.20, -.80] : [.36, 1.17, .80]], [h, dietro ? [.37, 1.30, -1.95] : [.36, 1.27, 1.92]]]) { tirante(M, p, q, .013); piede(M, p, [-1, 0, 0], V.n(V.x([1, 0, 0], V.sub(q, p)))); }
  // luci rosse: tonda a sinistra, da rimorchio a destra
  if (dietro && l > 0) { const { p } = suPelle(f, .62, .17, true), d = V.n([0, .10, -1]), o = V.add(p, d, .045); vern(M, NERO, .45); M.tornio([[.040, -.06], [.066, -.03], [.070, .010], [.060, .016]], 14, o, d); M.mat([.22, .008, .006], .20, .1, 0, TIPO.STOP); M.tornio([[.060, .012], [.045, .024], [.0004, .030]], 14, o, d); }
  if (dietro && l < 0) { const { p } = suPelle(f, .60, .13, true), R = ruota(0, 0, .12), o = V.add(p, [0, .03, -.035]); vern(M, NERO, .5); M.scatola(o, [.082, .048, .030], .010, R); M.mat([.22, .008, .006], .20, .1, 0, TIPO.STOP); M.scatola(V.add(o, R([-.018, 0, -.024])), [.054, .034, .014], .010, R); M.mat([.42, .17, .02], .2, .1, 0, TIPO.GOMMA); M.scatola(V.add(o, R([.058, 0, -.024])), [.015, .034, .012], .006, R); M.ferro(.6); M.tubo([V.add(o, [0, -.03, .02]), V.add(p, [0, -.05, .03])], .012, 5); }
  if (l > 0 && !dietro) toppa(M, f, [.36, .60, .58, .76], CREMA, .5); if (l < 0 && dietro) toppa(M, f, [.40, .60, .34, .54], CELESTE, .5, { gira: true }); if (l > 0 && dietro) impronta(M, f, .46, .54, .095, CREMA, { ka: 1.3, kb: -.62, gira: true, alza: .012 });
}
function muso(M) {
  motore(M); mascherina(M); M.due(l => parafango(M, l, false));
  // fari: due occhi sporgenti e diversi, un terzo fra le corna
  M.faro([.90, 2.005, 1.80], [0, -.04, 1], .118, { guscio: OCRA2, griglia: true, staffa: [.90, 1.85, 1.68] }); M.faro([-.88, 1.985, 1.80], [0, -.04, 1], .095, { guscio: NERO, staffa: [-.88, 1.85, 1.69] }); M.faro([0, 2.70, .50], [0, -.06, 1], .085, { guscio: ROSSO, staffa: [0, 2.57, .40] });
  // paraurti di tubo, verricello con la corda, ganci
  tubi(M); tuboC(M, [[-.66, 1.245, 1.98], [-.60, 1.235, 2.22], [-.40, 1.23, 2.31], [0, 1.23, 2.335], [.40, 1.23, 2.31], [.60, 1.235, 2.22], [.66, 1.245, 1.98]], .036, 8, 2); M.due(() => { tirante(M, [.34, 1.25, 2.02], [.35, 1.235, 2.30], .030, 7, .06); M.scatola([.20, 1.155, 2.17], [.035, .070, .080], .012); }); M.stoffa([.33, .24, .13]); M.tornio([[.050, -.165], [.056, -.12], [.050, -.07], [.057, -.02], [.051, .04], [.058, .09], [.050, .165]], 10, [0, 1.155, 2.17], [1, 0, 0]);
  M.ferro(.5, [.40, .05, .03]); M.due(() => M.tubo(morbida([[.47, 1.20, 2.27], [.47, 1.17, 2.36], [.47, 1.11, 2.36], [.47, 1.11, 2.29]], 2), t => .015 - .005 * t, 6));
}

// ------------------------------------------------------------------ scarichi: collettori, canna corta a sinistra, camino a destra dietro la cabina
const CAMINO = [[.61, 1.105, -.45], [.62, 1.15, -.66], [.63, 1.32, -.755], [.63, 1.80, -.765], [.63, 2.36, -.775], [.637, 2.58, -.81], [.655, 2.72, -.91]];
function scarichi(M) {
  M.due(() => { for (let k = 0; k < 4; k++) { M.caldo([.30, .235, .18]); const z = MOT[2] + (-.24 + k * .16) * MS; tuboC(M, [[.262, 1.625, z], [.335, 1.620, z - .01], [.385, 1.545 - k * .012, z - .06], [.400 - k * .006, 1.42 - k * .022, mix(z, .80, .55)], [.430, 1.30 - k * .02, .76]], .021, 6, 2, { aperto: true }); } M.caldo([.27, .21, .165]); tuboC(M, [[.415, 1.33, .80], [.455, 1.22, .70], [.52, 1.135, .56], [.565, 1.11, .36]], t => .056 - .012 * t, 8, 2, { aperto: true }); });
  M.caldo([.27, .21, .165]); tuboC(M, [[.565, 1.11, .37], [.58, 1.105, 0], [.60, 1.10, -.30], [.68, 1.085, -.52]], .044, 8, 2, { aperto: true }); M.gomma(.01, 1); M.tubo([[.60, 1.10, -.30], [.677, 1.0855, -.512]], .038, 7);
  M.mx = -1; M.caldo([.27, .21, .165]); M.tubo([[.565, 1.11, .37], [.58, 1.105, 0], CAMINO[0]], .044, 8, { aperto: true }); tuboC(M, CAMINO, t => .044 + .010 * sm(.18, .30, t), 9, 2, { aperto: true }); M.gomma(.01, 1); tuboC(M, CAMINO.slice(4), .046, 8, 2);
  // paracalore forato e fascette all'arco della gabbia
  M.ferro(.6, [.22, .20, .18]); M.griglia((i, j) => { const a = -2.5 + i / 8 * 3.3, y = mix(1.42, 2.20, j / 4); return [.63 + Math.cos(a) * .072, y, -.767 + Math.sin(a) * .072]; }, 8, 4, { gira: true }); for (const y of [1.46, 2.16]) { M.ferro(.5); M.tornio([[.074, -.012], [.078, -.012], [.078, .012], [.074, .012]], 12, [.63, y, -.767], [0, 1, 0]); M.tubo([[.60, y, -.78], [.50, y, -.785]], .012, 5); } M.mx = 1;
}

// ------------------------------------------------------------------ coda: cassone, sponda, rastrelliera, carico, scaletta
const CX = .475, CY0 = 1.365, CY1 = 1.745, CZ0 = -.80, CZ1 = -2.02;
function cassone(M) {
  // fianchi nervati con il bordo arrotolato, testata ondulata
  const onda = (z, y) => CX + .013 * Math.max(0, Math.cos((z - CZ0) / .152 * 6.28318)) * sm(CY0 + .02, CY0 + .06, y) * sm(CY1 - .02, CY1 - .06, y) + .006 * rum(z * 5, y * 5);
  M.due(() => { vern(M, OCRA, .36); pelle(M, (z, y) => [onda(z, y), y, z], passi(CZ1, CZ0, 32), [CY0 - .02, CY0 + .02, CY0 + .06, CY1 - .06, CY1 - .02, CY1], { gira: true, colore: (z, y) => V.per(OCRA, 1 + .15 * rum(z * 3, y * 3)) }); vern(M, OCRA2, .4); pelle(M, (z, y) => [CX - .014, y, z], passi(CZ1, CZ0, 5), [CY0 + .02, 1.55, CY1 - .02], {}); tirante(M, [CX, CY1, CZ1], [CX, CY1, CZ0], .017, 7, .06); });
  vern(M, OCRA2, .45); for (const [z, g] of [[CZ0, false], [CZ0 + .012, true]]) pelle(M, (x, y) => [x, y, z + .005 * Math.cos(x * 27)], passi(-CX, CX, 8), [CY0 - .02, CY0 + .05, 1.60, CY1], { gira: !g }); tirante(M, [-CX, CY1, CZ0], [CX, CY1, CZ0], .017, 7, .07);
  // tavole del pianale, una sostituita con lamiera; traversini
  for (let k = 0; k < 6; k++) { k === 3 ? M.ferro(.7, [.17, .155, .14]) : M.stoffa([.24 - .02 * (k % 3), .165 - .012 * (k % 2), .10], .92); const x = -.395 + k * .158, y = CY0 + .004 * (k % 2), e = .003 * (k % 3 - 1); tavola(M, [x - e, y, CZ1 + .012], [x + e, y, CZ0 - .005], .074, .014, .06); } tubi(M); for (const z of [-.95, -1.90]) tavola(M, [-.46, CY0 - .032, z], [.46, CY0 - .032, z], .025, .018);
  // sponda celeste con la nervatura e le impronte che salgono
  const Y1 = 1.590, sponda = (x, y) => [x, y, CZ1 - .012 * sm(.44, .41, Math.abs(x)) * sm(1.375, 1.395, y) * sm(1.570, 1.550, y) + .006 * rum(x * 5 + 2, y * 6)], sX = [-CX, -.44, -.41, -.27, -.13, 0, .13, .27, .41, .44, CX]; vern(M, CELESTE, .36); pelle(M, sponda, sX, [1.34, 1.375, 1.395, 1.47, 1.550, 1.570, Y1], { gira: true }); vern(M, OCRA2, .5); pelle(M, (x, y) => V.add(sponda(x, y), [0, 0, .018]), [-CX, 0, CX], [1.34, Y1], {}); tirante(M, [-CX, Y1, CZ1 + .009], [CX, Y1, CZ1 + .009], .015, 7, .05);
  for (const [x, y] of [[-.30, 1.462], [-.10, 1.482], [.12, 1.462], [.31, 1.484]]) impronta(M, sponda, x, y, .070, CREMA, { gira: true, alza: .004 });
}
function carico(M) {
  // rastrelliera sull'arco della gabbia
  tubi(M); for (const y of [1.90, 2.08]) tirante(M, [-.50, y, -.79], [.50, y, -.79], .017, 6, .05); for (const x of [-.24, 0, .24]) tirante(M, [x, 1.74, -.79], [x, 2.08, -.79], .010, 5);
  // taniche contro la sponda, legate con una cinghia
  M.tanica([-.29, 1.585, -1.845], ruota(0, P2, .02), [.40, .045, .022]); M.tanica([.075, 1.580, -1.850], ruota(.02, P2 + .10, -.03), [.095, .115, .055]); M.stoffa([.16, .12, .07]); M.griglia((i, j) => { const x = mix(-.47, .30, i / 10); return [x, 1.665 + .024 * j, -1.935 - (x > -.46 && x < .25 ? .006 : -.05)]; }, 10, 1, { gira: true });
  // pala e piccone infilati nella rastrelliera, lama in alto
  const asta = (a, b, r) => { M.stoffa([.28, .185, .10], .75); M.tubo(passi(0, 1, 3).map(t => V.add(V.mix(a, b, t), [0, 0, -.012 * Math.sin(t * 3.1)])), r, 6); };
  asta([.33, 1.39, -1.02], [.50, 2.24, -.865], .0155); M.con([.50, 2.24, -.865], p => { const d = V.n([.17, .85, .155]), x = V.n(V.x(d, [0, 0, 1])), z = V.x(x, d); return V.add(V.add(V.per(x, p[0]), d, p[1]), z, p[2]); }, 1, () => { M.ferro(.5, [.24, .225, .21]); const w = v => .105 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, v), 3.2)), .55), lama = (u, v) => [u * w(v), .04 + v * .30, .030 * u * u - .03 * Math.sin(v * 2.6)]; for (const gira of [true, false]) pelle(M, lama, [-1, -.5, 0, .5, 1], [0, .2, .5, .72, .88, 1], { gira, alza: .002 }); M.tubo([[0, -.10, 0], [0, .10, -.012]], t => .021 - .006 * t, 7); });
  asta([.45, 1.39, -.98], [.41, 2.20, -.86], .017); M.ferro(.45, [.20, .185, .17]); M.tubo(morbida([[.68, 2.12, -.875], [.56, 2.19, -.86], [.41, 2.215, -.86], [.27, 2.19, -.86], [.16, 2.10, -.875]], 2), t => .004 + .026 * Math.pow(Math.sin(Math.max(.02, Math.min(.98, t)) * Math.PI), .7), 6);
  // corda arrotolata sulla ruota di scorta, con due legature
  const A = V.n([0, .766, -.643]), B = V.n(V.x(A, [1, 0, 0])), O = [0, 1.757 + .100, -1.22 - .086], giro = (a, r, h) => V.add(V.add(V.add(O, [1, 0, 0], Math.cos(a) * r), B, Math.sin(a) * r), A, h); M.osso([.50, .37, .21], .92); const c = passi(0, 3, 44).map(t => giro(t * 6.28318, .185 + .012 * Math.sin(t * 9.7) + .010 * Math.sin(t * 15.1 + 1), .024 * (t % 1 > .9 ? Math.floor(t) + (t % 1 - .9) * 10 : Math.floor(t)) + .005 * Math.sin(t * 21))); M.tubo(c, .0145, 5); tuboC(M, [c[0], [.30, 1.80, -1.42], [.46, 1.77, -1.55], [.49, 1.70, -1.60], [.50, 1.40, -1.62]], .0135, 5, 2);
  M.stoffa([.12, .08, .05]); for (const a of [.6, 3.5]) M.tubo(passi(0, 6.28318, 7).map(q => giro(a, .186 + .032 * Math.cos(q), .030 + .046 * Math.sin(q))), .009, 4, { aperto: true });
  // scaletta appesa alla traversa per salire
  tubi(M); for (const x of [.10, .40]) tuboC(M, [[x, 1.285, -1.97], [x, 1.275, -2.09], [x, 1.18, -2.15], [x, .79, -2.165]], .016, 6, 2); M.ferro(.6, [.22, .20, .175]); for (const [y, z] of [[.82, -2.165], [1.00, -2.158], [1.18, -2.15]]) tirante(M, [.10, y, z], [.40, y, z], .014);
  // paraurti dietro con il gancio, antenna con lo straccio
  tubi(M); tuboC(M, [[-.60, 1.24, -1.96], [-.55, 1.235, -2.07], [-.30, 1.23, -2.10], [.02, 1.23, -2.10], [.05, 1.25, -1.99]], .030, 8, 2); tirante(M, [-.34, 1.27, -1.99], [-.34, 1.235, -2.09], .024, 6, .03); M.ferro(.5, [.40, .05, .03]); M.tubo(morbida([[-.14, 1.23, -2.13], [-.14, 1.20, -2.20], [-.14, 1.13, -2.19], [-.14, 1.13, -2.12]], 2), .014, 6);
  M.gomma(.02, .5); M.tubo([[-.47, 1.70, -1.97], [-.50, 2.30, -2.03], [-.56, 2.85, -2.14], [-.66, 3.28, -2.30]], t => .0065 * (1 - t * .6), 5); M.stoffa([.42, .035, .02]); for (const gira of [false, true]) M.griglia((i, j) => { const t = i / 6, y = 3.10 - j * .055 * (1 - .4 * t) - .10 * t * t; return [-.62 - .02 * Math.sin(t * 9 + j), y + .012 * Math.sin(i * 5 + j * 3), -2.235 - t * .26]; }, 6, 2, { gira });
}
function coda(M) { cassone(M); carico(M); M.due(l => parafango(M, l, true)); }

// ------------------------------------------------------------------ interni: lamiera verniciata, cruscotto con il suo strumento, leve, sedile, cassetta
function interni(M) {
  const zP = x => { const p = Math.abs(x) < .538 ? 0 : Math.asin(lim((Math.abs(x) - .538) / .212, 0, 1)); return .656 - .212 * (1 - Math.cos(p)) - .058 * (x / .748) ** 2; };
  vern(M, DENTRO, .20, .6); M.due(() => pelle(M, liscia, [0, ...tratti([V_P[0] - MV, A1], .27), .63, .72, ...tratti([V_P[1] + MV, V_D[0] - .02, V_D[1] + .02, V_A[0] - MV, V_A[1] + MV, V_R[0] - MV, A5], .20)], [1.275, 1.60, V_P[2] - MV, V_A[2] - MV, V_A[3] + MV, V_P[3] + MV, YT], { gira: true, alza: .036, salta: (s, y) => fori(s, y) || buco(V_D, .02, s, y) })); M.stoffa([.23, .18, .12]); M.due(() => pelle(M, tetto, tratti([0, A1, A2, A3, A4, A5], .24), [-.02, .12, .30, .50, .75, .97], { gira: true, alza: .032 }));
  // pavimento sopra e sotto, con le nervature
  const giro = passi(0, 2 * A5, 28).map(s => pianta(s, 1.23)); M.gomma(.022, .95); M.griglia((i, j) => { const p = giro[i], k = [.965, .80, .02][j]; return [p[0] * k, 1.262, p[2] * k]; }, 28, 2, { chiusa: true, normale: () => [0, 1, 0] }); vern(M, V.per(OCRA2, .5), .7); M.griglia((i, j) => { const p = giro[i], k = [.965, .82, .02][j]; return [p[0] * k, 1.226, p[2] * k]; }, 28, 2, { chiusa: true, gira: true, normale: () => [0, -1, 0] }); tubi(M); for (const z of [-.36, .28]) M.scatola([0, 1.212, z], [.60, .014, .028], .004); M.gomma(.03, .9); trave(M, 0, [[1.32, -.48], [1.32, -.40], [1.33, .42], [1.34, .50]], .105, .075, 1);
  // cruscotto: lamiera curva color carrozzeria, a destra coperta da un vello di capra
  vern(M, OCRA2, .30, .55); M.griglia((i, j) => { const x = mix(-.69, .69, i / 14), [t, y] = [[0, 1.945], [.5, 1.945], [1, 1.925], [1.10, 1.895], [1.06, 1.79], [.95, 1.74], [.60, 1.72]][j]; return [x, y, mix(zP(x) - .045, .455, t)]; }, 14, 6, {}); const vello = (u, v) => { const x = -.05 - (u + (u - .5) * (.10 * Math.sin(v * 9 + 1) + .05 * Math.sin(v * 23))) * .52, w = v * (1.13 + .10 * Math.sin(u * 8 + 1) + .05 * Math.sin(u * 21)); return [x, 1.950 + .008 * Math.sin(u * 19 + v * 9) + .005 * Math.sin(u * 47) * v - .20 * Math.max(0, w - .90) - .020 * Math.max(0, w - .5), mix(zP(x) - .06, .448, Math.min(1.05, w))]; };
  M.mat([.5, .4, .3], .95, 0, .3, TIPO.OSSO); pelle(M, vello, passi(0, 1, 18), [0, .2, .4, .6, .74, .82, .9, 1], { gira: true, colore: (u, v) => V.per(V.mix([.52, .43, .31], [.15, .090, .055], sm(-.05, .20, rum(u * 5 + 3, v * 2.6))), 1 + .2 * Math.sin(u * 61 + v * 37)) });
  // palpebra dello strumento, spie, interruttori
  vern(M, NERO, .25, .5); M.griglia((i, j) => { const a = i / 20 * 6.28318, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, -.2), [z, w] = [[.592, .86], [.575, .98], [.508, 1.0], [.499, .985], [.505, .93], [.545, .915]][j], y = s * k * .088 * w; return [.33 + c * k * .166 * w, 2.005 + y, z + y * .22]; }, 20, 5, { chiusa: true }); M.ferro(.4, [.30, .28, .26]); for (let k = 0; k < 4; k++) { const x = .08 - k * .055; M.tubo([[x, 1.862, .449], [x, 1.862 + (k % 2 ? .012 : -.012), .420]], .005, 5); } for (const [x, c] of [[.10, [.5, .03, .01]], [.04, [.5, .28, .02]]]) { M.mat(c, .2, .1, 0, TIPO.GOMMA); M.tornio([[.011, 0], [.008, .008], [.0004, .010]], 8, [x, 1.893, .444], [0, 0, -1]); }
  // leve lunghe con il pomello di corno, pedali
  for (const [x, z, y, q] of [[.035, .12, 1.86, .03], [-.055, .08, 1.68, -.02]]) { M.ferro(.35, [.30, .28, .26]); tuboC(M, [[x, 1.38, z], [x + q * .4, 1.62, z - .01], [x + q, y, z - .09]], .0085, 6, 2); M.osso([.50, .40, .28], .4); M.tornio([[.010, -.02], [.026, .0], [.030, .024], [.020, .048], [.0004, .054]], 9, [x + q, y, z - .09], V.n([.1, 1, -.35])); } M.ferro(.5); for (const x of [.22, .33, .46]) { M.scatola([x, 1.40, .50], [.030, .042, .008], .004, ruota(-.5, 0, 0)); M.tubo([[x, 1.41, .51], [x, 1.62, .62]], .007, 5); }
  // sedile del guidatore, cassetta con il cuscino per il passeggero, specchietto con la campanella
  sedile(M, [.33, 1.665, -.25], [.105, .058, .034], .84); vern(M, NERO, .5); M.scatola([.33, 1.43, -.25], [.19, .165, .19], .012); M.stoffa([.25, .165, .09], .9); M.scatola([-.34, 1.44, -.24], [.21, .175, .20], .010); M.stoffa([.095, .12, .11]); M.scatola([-.34, 1.66, -.24], [.20, .045, .20], .035); M.scatola([-.34, 1.93, -.49], [.21, .20, .045], .035, ruota(-.12, 0, 0));
  M.gomma(.03); M.tubo([[0, 2.45, .455], [0, 2.415, .40]], .006, 5); M.scatola([0, 2.40, .39], [.085, .026, .010], .008); M.mat([.42, .44, .47], .07, 1, 0, TIPO.GOMMA); M.poli([[-.078, 2.380, .3785], [-.082, 2.400, .3785], [-.078, 2.421, .3785], [.078, 2.421, .3785], [.082, 2.400, .3785], [.078, 2.380, .3785]], [0, 0, -1]); M.stoffa([.10, .05, .03]); M.tubo([[.05, 2.38, .39], [.052, 2.33, .39]], .003, 4); M.mat([.46, .30, .10], .35, .9, .3, TIPO.FERRO); M.tornio([[.017, -.032], [.012, -.010], [.006, 0], [.0004, .002]], 9, [.052, 2.33, .39], [0, 1, 0]);
}

// ------------------------------------------------------------------ vetri: due mezzi parabrezza, lunotto, angolo sinistro, finestrino destro mezzo abbassato
function vetri() {
  const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0); const lastra = ([a, b, c, d], n, m, h = d) => pelle(M, liscia, passi(a - .008, b + .008, n), passi(c - .008, h + (h === d ? .008 : 0), m), { alza: -.012 });
  M.con([0, RIALZO, 0], null, 1, () => { M.due(() => lastra(V_P, 11, 5)); lastra(V_R, 10, 4); lastra(V_A, 6, 3); M.mx = -1; lastra(V_D, 5, 3, 2.17); M.mx = 1; }); return M.fine();
}

// ------------------------------------------------------------------ ruote da trattore e mozzi
const ruotaT = (dentro, vernice) => () => ruotaMezzo({ r: .68, b: .24, cerchio: .365, disegno: 'frecce', n: 18, alt: .060, dentro, vernice, ruggine: .44, fori: 8, anello: true, bulloni: 12, dadi: 6, seme: 41 });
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
  // molle rosse sciolte attorno al loro ammortizzatore, più un secondo ammortizzatore inclinato per ruota
  { t: 'ammo', asse: 0, su: [.50, 1.945 + H, 1.40], giu: [-.47, .05, 0], r: .036, col: CREMA }, { t: 'molla', asse: 0, su: [.50, 1.92 + H, 1.40], giu: [-.47, .10, 0], r: .086, giri: 12, filo: .019, col: ROSSO, rug: .10 },
  { t: 'ammo', asse: 1, su: [.585, 1.995 + H, -1.43], giu: [-.40, .05, 0], r: .036, col: CREMA }, { t: 'molla', asse: 1, su: [.585, 1.97 + H, -1.43], giu: [-.40, .11, 0], r: .086, giri: 12, filo: .019, col: ROSSO, rug: .10 },
  { t: 'ammo', asse: 0, su: [.55, 1.86 + H, 1.10], giu: [-.55, .03, -.078], r: .032, col: CELESTE }, { t: 'ammo', asse: 1, su: [.562, 1.76 + H, -1.74], giu: [-.295, .045, -.135], r: .032, col: CELESTE },
  // bracci lunghi, puntoni alti, un albero di trasmissione per ruota
  { t: 'braccio', asse: 0, su: [.28, .96 + H, .20], giu: [-.57, -.05, -.02], r: .040, col: OCRA2, rug: .5 }, { t: 'braccio', asse: 1, su: [.37, .96 + H, -.20], giu: [-.295, -.10, .06], r: .040, col: OCRA2, rug: .5 },
  { t: 'braccio', asse: 1, su: [.43, 1.14 + H, -.50], giu: [-.295, .10, .17], r: .022 }, { t: 'braccio', asse: 0, su: [.078, 1.13 + H, .25], giu: [-.57, .05, -.07], r: .028 }, { t: 'braccio', asse: 1, su: [.078, 1.13 + H, -.25], giu: [-.295, -.01, .15], r: .028 },
];

export default {
  id: 'stambecco', nome: 'Stambecco',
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
    // blocchi per gli urti: telaio con motore e cassone, tetto, parafanghi davanti, parafanghi dietro. Corna, camino e antenna restano fuori
    gusci: [
      [[.37, 1.05, .30], [.37, 1.05, -.30], [.60, 1.33, 2.20], [.30, 1.24, 2.33], [.33, 2.08, 2.08], [.52, 2.11, 1.45], [.77, 1.36, .55], [.77, 1.24, -.42], [.78, 2.09, .52], [.70, 2.09, -.60], [.50, 1.38, -2.04], [.49, 1.90, -2.04]],
      [[.79, 2.06, .48], [.70, 2.06, -.62], [.62, 2.66, .24], [.62, 2.74, -.10], [.56, 2.70, -.58], [.26, 2.80, .22], [.26, 2.80, -.34], [.34, 2.10, .66], [.50, 2.10, -.79], [.42, 2.72, -.78]],
      [[1.24, 1.66, .72], [1.24, 1.62, 2.18], [1.22, 1.86, 1.02], [1.22, 1.86, 1.86], [.92, 2.02, 1.18], [.92, 2.02, 1.72], [.70, 1.62, .72], [.70, 1.58, 2.18], [.34, 1.92, 1.30], [.34, 1.92, 1.80]],
      [[1.24, 1.66, -.72], [1.24, 1.62, -2.18], [1.22, 1.86, -1.02], [1.22, 1.86, -1.86], [.92, 2.02, -1.18], [.92, 2.02, -1.72], [.70, 1.62, -.72], [.70, 1.58, -2.18], [.59, 2.14, -1.43]],
    ],
  },
  corpo() { const M = new Modello(); M.con([0, RIALZO, 0], null, 1, () => { telaio(M); gabbia(M); cabina(M); interni(M); corna(M); muso(M); scarichi(M); coda(M); }); return M.fine(); },
  vetri, ruote: [ruotaT(.32, CREMA), ruotaT(.78, [.42, .37, .27])], mozzi: [mozzo(true), mozzo(false)], sosp,
  scorte: [{ p: [0, 1.757 + H, -1.22], rot: [.873, P2, 0], asse: 0, s: .60 }],
  volante: { p: [.33, 1.985 + H, .385], inc: .5, s: .92 }, strumenti: { p: [.33, 2.005 + H, .534], inc: .22, s: .95, max: 180, giri: 6 },
  tergi: { x: [.10, -.52], y: 1.965 + H, r: .34, z: .40 }, cintura: 1.99 + H, basso: [1.60, 1.20],
  vista: { dist: 7.8, alt: 3.3, mira: 1.80, dentro: [.33, 2.245 + H, .06], inc: .075, siede: { piedi: [1.50, .52], schiena: .14 } }, ombra: [.72, 1.9],
  fiamme: [{ p: [-CAMINO[6][0], CAMINO[6][1] + H, CAMINO[6][2]], d: [0, .75, -.66], r: .055, l: .6, quando: 'cambio' }, { p: [.68, 1.085 + H, -.52], d: [.35, -.08, -1], r: .05, l: .45, quando: 'cambio' }],
  fumo: [{ p: [-CAMINO[6][0], CAMINO[6][1] + H, CAMINO[6][2]], col: [.05, .045, .04], quanto: 1 }],
  prove: { t100: [6.5, 9.5], vmax: [135, 168], pendenza: 34, gradino: .9 },
};
