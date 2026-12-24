// A sud-est, in fondo alla pianura: lo Scasso, la fossa dove le macchine si sfasciano per scommessa. La strada arriva da +Z.
//
// Che cos'era. Il deposito giudiziario dell'autostrada: un piazzale tondo con le auto sequestrate, gli autobus fuori servizio, i newJersey e i guardrail di scorta.
// Che cos'è. Con tutta quella roba hanno chiuso un cerchio. Si entra dal cancello a ghigliottina, che poi scende; da quello di fronte escono gli altri. Vince chi si muove ancora.
// Chi guarda paga con benzina, acqua o gomme e siede nelle mezze scocche degli autobus o sulle gradinate di tubi. Il banditore sta nella cabina di una motrice in cima a due container,
// tiene il conto sul tabellone di latta e apre e chiude gli scontri battendo su una bombola tagliata. Quello che resta in mezzo lo porta via la gru.
// La luce. Quattro grandi bracieri negli angoli e le torce sui pali: di notte la fossa è rischiarata solo dal fuoco.
//
// Come si costruisce. Il muro è un poligono di 20 lati: ogni settore ha il suo riferimento, con x lungo il muro, y in alto e z che va in fuori (z = 0 è la faccia verso la fossa).
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { trave, asta, fune, pneumatico, ritaglio, scritta, traliccio, parete, cemento, tronco, disco, rullo } from '../grandi.js';
import { DONATORI, relitto, numero } from '../recupero/carrozzeria.js';
import { gancio } from '../recupero/strada.js';
import { sponde } from './sponde.js';
import { drappo, letto, lampada, catena, segni } from './vetta.js';

const TAU = 6.28318, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], DENTRO = [0, 0, -1];
const BIANCO = [.37, .335, .265], GIALLO = [.32, .205, .055], ROSSO = [.225, .055, .032], VERDE = [.070, .100, .074], ACQUA = [.075, .135, .122], BLU = [.055, .075, .098], CERATA = [.105, .105, .078], TELA = [.215, .165, .105], MATTONE = [.165, .072, .046], STRACCIO = [.27, .030, .018];
const acciaio = (M, k = 1, rug = .78) => M.ferro(rug, V.per([.128, .107, .092], k), .62), sabbiato = (M, k = 1, rug = .38) => M.ferro(rug, V.per([.205, .193, .175], k), .48), grafite = (M, k = 1, rug = .45) => M.vernice(V.per([.056, .052, .047], k), rug, .6), zinco = (M, k = 1, rug = .55) => M.mat(V.per([.27, .265, .25], k), .48, .55, rug, TIPO.FERRO);
const taglioVivo = M => M.mat([.66, .61, .53], .26, 1, .12, TIPO.FERRO), carbone = M => M.mat([.045, .034, .027], .95, 0, 0, TIPO.OSSO), buio = M => M.mat([.013, .011, .010], .95, 0, 0, TIPO.GOMMA), assi = (M, k = 1) => M.mat(V.per([.17, .115, .072], k), .92, 0, 0, TIPO.OSSO);
/** Una vernice bruciata dal sole: k = quanto ne sopravvive */
const arso = (c, k = .42) => { const g = c[0] * .38 + c[1] * .44 + c[2] * .18; return [mix(g * 1.06, c[0], k) * .74, mix(g * .95, c[1], k) * .74, mix(g * .82, c[2], k) * .74]; };
/** Fa f e poi brucia dal sole quello che ha disegnato: serve per i pezzi del magazzino, che hanno ancora il loro colore */
const arsi = (M, f, k = .42, rug = .20, scuro = 1) => { const n = M.c.length / 3; f(); for (let i = n; i < M.c.length / 3; i++) { const t = M.m[i * 4 + 3]; if (t > 1.3) continue; const c = arso([M.c[i * 3], M.c[i * 3 + 1], M.c[i * 3 + 2]], k); for (let q = 0; q < 3; q++) M.c[i * 3 + q] = c[q] * scuro; if (t < .1) M.m[i * 4 + 2] = Math.min(.8, M.m[i * 4 + 2] + rug); } };
const bagliore = (M, p, r, forza, notte = false) => M.luci.push({ a: M.qui(p), b: M.qui(p), r, col: [1, .47, .14], forza, guizzo: 0, fase: 0, notte });
/** Lamiera ammaccata da o, lungo i vettori interi U e W, a nu x nw riquadri: guarda U x W, b = quanto è storta */
const lamiera = (M, o, U, W, nu, nw, b = .02, seme = 1) => { const N = V.n(V.x(U, W)); M.griglia((i, j) => V.add(V.add(V.add(o, U, i / nu), W, j / nw), N, i && j && i < nu && j < nw ? b * 2 * rum(i * 1.3 + seme, j * 1.7 + seme * 3) : 0), nu, nw); };
const quadro = (M, x0, y0, x1, y1, z, n) => M.poli([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], n);
/** Nastro di guardrail visto da lontano, da a a b, con la faccia verso n: 12 triangoli, 24 con la piega */
function nastro(M, a, b, n, piega = 0) { const d = V.sub(b, a), u = V.n(V.x(V.n(d), n)), W = [[-.155, -.02], [-.10, .04], [-.055, .04], [0, -.04], [.055, .04], [.10, .04], [.155, -.02]], m = piega ? 2 : 1; M.griglia((i, j) => { const [p, q] = W[i], t = j / m; return V.add(V.add(V.add(a, d, t), u, p * 1.3), n, q + piega * t * (2 - t) * .8); }, 6, m); }
/** Copertone di una pila: si vede solo il fianco tondo */
const copertone = (M, c, asse, r, b, seg = 12, sopra = false) => { M.mat([.034, .032, .030], .92, 0, 0, TIPO.OSSO); M.tornio([[.70, -1], [.95, -.86], [1, .1], [.95, .86], [.70, 1]].slice(0, 5).filter((_, k) => k !== 2).map(([q, h]) => [q * r, h * b]), seg, c, asse); if (sopra) { buio(M); M.tornio([[r * .70, b], [r * .62, -b * .4], [.0004, -b * .4]], seg, c, asse); } };
/** Telo teso fra quattro punti (a b davanti, d c dietro), con la pancia: si vede da sopra e da sotto */
function telo(M, a, b, c, d, col, cala = .25, n = 6, seme = 1) { const P = (i, j, e) => { const u = i / n, v = j / 3, p = V.mix(V.mix(a, b, u), V.mix(d, c, u), v); return [p[0], p[1] - cala * 4 * (u * (1 - u) + v * (1 - v)) * .5 + .08 * rum(u * 7 + seme, v * 5) + e, p[2]]; }, K = (i, j) => V.per(i % 3 === 1 ? V.mix(col, BIANCO, .35) : col, .8 + .4 * rum(i * .8 + seme, j * 1.3)); M.stoffa(col, .8); const su = V.x(V.sub(b, a), V.sub(d, a))[1] > 0; M.griglia((i, j) => P(i, j, 0), n, 3, { gira: !su, colore: K }); M.griglia((i, j) => P(i, j, -.015), n, 3, { gira: su, colore: (i, j) => V.per(K(i, j), .7) }); }

// ------------------------------------------------------------------ misure
/** Lati, apotema (distanza della faccia del muro dal centro), mezzo lato, altezza del muro, spessore */
const LATI = 20, R0 = 36.3, ML = R0 * Math.tan(Math.PI / LATI), HM = 3.2, SP = 2.15;
const ang = k => k * TAU / LATI, inSettore = (k, p) => V.add(ruota(0, ang(k), 0)(p), [Math.sin(ang(k)) * R0, 0, Math.cos(ang(k)) * R0]);
const settore = (M, k, f) => M.con(inSettore(k, [0, 0, 0]), ruota(0, ang(k), 0), 1, f);
/** Che cosa c'è in ogni settore. 0 è l'ingresso, 10 il cancello di fronte */
const MURO = { 1: 'gomme', 2: 'auto', 3: 'fondo', 4: 'jersey', 5: 'auto', 6: 'tetto', 7: 'auto', 8: 'gomme', 9: 'jersey', 11: 'auto', 12: 'fondo', 13: 'jersey', 14: 'auto', 15: 'gomme', 16: 'tetto', 17: 'jersey', 18: 'auto', 19: 'fondo' };
const SOPRA = { 1: 'telo', 2: 'bus', 3: 'gradi', 4: 'telo', 6: 'telo', 7: 'bus', 8: 'gradi', 11: 'bus', 12: 'gradi', 14: 'telo', 15: 'gradi', 16: 'bus', 17: 'gradi', 18: 'bus', 19: 'telo' };
/** Angoli fra un settore e il successivo: dove stanno i bracieri, le torce e la campana */
const BRACIERI = [2, 7, 12, 17], TORCE = [1, 3, 5, 6, 8, 11, 13, 14, 16, 18], CAMPANA = 4, SCALE = [3, 17], RV = R0 / Math.cos(Math.PI / LATI);
const angolo = (c, r, y = 0) => [Math.sin(ang(c + .5)) * r, y, Math.cos(ang(c + .5)) * r];

// ------------------------------------------------------------------ il muro
/** Un'auto schiacciata dalla pressa, vista di fianco: c centro, L lunghezza, h altezza, p profondità; v = 1 il muso va verso +X. La fiancata è gonfia, il tetto è sceso sulla cintura: restano le fessure dei vetri, i passaruota, i paraurti */
function schiacciata(M, c, L, h, p, v, col, seme) {
  const r = caso(seme * 61 + 3), a = L / 2, b = h / 2, B = col.map(x => x * 1.25), S = [[-1, .16], [-.55, -.02], [.06, .0], [.20, .09], [.30, .30], [.98, .36]], w = v > 0 ? [-.52, .60] : [-.60, .52], onda = (x, y) => .13 * rum(x * .9 + seme * 5, y * 2.1 + seme), P = (x, k) => { const [y, z] = S[k], fine = lim((Math.abs(x) / a - .80) / .2, 0, 1); return [x + (k > 4 ? -x * .12 : 0) + .05 * rum(x * 2 + k, seme), y * b + (k ? .07 * rum(x * 1.3 + seme * 3, k * .8) : 0) - (k > 1 ? fine * .10 * h : 0), -p / 2 + z + onda(x, S[k][0]) + fine * .22]; };
  M.con(c, null, 1, () => {
    M.vernice(col, .42, .55); M.griglia((i, k) => P(mix(-a, a, i / 6), k), 6, 5, { gira: true, colore: (i, k) => V.per(k > 4 ? col : B, .75 + .5 * rum(i * 1.1 + seme, k * .7)) }); M.vernice(V.per(col, .7), .55, .6); for (const s of [-1, 1]) M.poli([...S.map((_, k) => P(s * a, k)), [s * a * .88, b * .98, p / 2], [s * a, -b, p / 2]], [s, 0, 0]); M.poli([P(-a, 5), P(a, 5), [a * .88, b * .95, p / 2], [-a * .88, b * .95, p / 2]], Y); M.poli([[-a, -b, p / 2], [a, -b, p / 2], [a * .88, b * .96, p / 2], [-a * .88, b * .96, p / 2]], Z);
    // vetri schiacciati, giunte delle portiere
    buio(M); const q = (x, k, d = .03) => V.add(P(x, k), [0, .02, -d]); for (const [x0, x1] of [[-.52, -.12], [-.06, .30]]) M.poli([...[[x0, .06], [x1, .06], [x1 - .02, .62], [x0 + .05, .62]].map(([x, t]) => V.add(V.mix(P(x * a * v, 4), P(x * a * v, 5), t), [0, 0, -.03]))], DENTRO); for (const x of [-.09, .36]) { const o = x * a * v; M.poli([q(o - .022, 0), q(o + .022, 0), q(o + .022, 1), q(o - .022, 1)], DENTRO); M.poli([q(o - .022, 1), q(o + .022, 1), q(o + .022, 3), q(o - .022, 3)], DENTRO); }
    // passaruota: arco nero, dentro il cerchio di ferro o la gomma a terra
    w.forEach((x, i) => { const o = [x * a, -b * .52, P(x * a, 1)[2] - .035], g = (e, z, n) => Array.from({ length: n }, (_, k) => [o[0] + Math.cos(k / n * TAU) * e * 1.12, Math.max(-b * .99, o[1] + Math.sin(k / n * TAU) * e * .92), o[2] - z]); buio(M); M.poli(g(.42 * h, 0, 9), DENTRO); if (r() < .7) { i ? sabbiato(M, .9, .6) : acciaio(M, 1.3, .8); M.poli(g(.25 * h, .02, 8), DENTRO); buio(M); M.poli(g(.08 * h, .03, 5), DENTRO); } });
    // paraurti piegati, un faro morto
    sabbiato(M, 1.25, .35); for (const s of [-1, 1]) if (r() < .8) trave(M, [s * a * .60, -b * .40 + .12 * (r() - .5), -p / 2 + .0], [s * (a + .05), -b * .30, -p / 2 + .22], .07, .15); M.mat([.20, .19, .16], .2, .4, 0, TIPO.GOMMA); const e = P(v * a * .93, 2); M.poli(Array.from({ length: 7 }, (_, k) => [e[0] + Math.cos(k * .8976) * .13, e[1] + Math.sin(k * .8976) * .11 - .06, e[2] - .05]), DENTRO);
  });
}
/** Balla di rottami: un'auto intera diventata un cubo a facce piatte */
function balla(M, c, h, g, d, seme) {
  const r = caso(seme * 91 + 7), nx = 3, nz = 1, giro = [], D = DONATORI[d]; for (let k = 0; k < nx; k++) giro.push([mix(-1, 1, k / nx), 1]); for (let k = 0; k < nz; k++) giro.push([1, mix(1, -1, k / nz)]); for (let k = 0; k < nx; k++) giro.push([mix(1, -1, k / nx), -1]); for (let k = 0; k < nz; k++) giro.push([-1, mix(-1, 1, k / nz)]);
  const K = giro.length, nj = 2, P = giro.map(([x, z]) => Array.from({ length: nj + 1 }, (_, j) => { const f = 1 + (r() - .62) * .17 - (j === 0 || j === nj ? .035 : 0); return [x * h[0] * f + (r() - .5) * .16, mix(-h[1], h[1], j / nj) + (j && j < nj ? (r() - .5) * .22 : (r() - .5) * .05), z * h[2] * f + (r() - .5) * .16]; }));
  M.con(c, ruota(0, g, 0), 1, () => { const tri = (a, b, e, j) => { if (a[2] + b[2] + e[2] > h[2] * 2.5) return; const m = V.per(V.add(V.add(a, b), e), 1 / 3), n = V.n(V.x(V.sub(b, a), V.sub(e, a))); M.vernice(V.per(r() < (j === 1 ? .55 : .12) ? D.vernice2 : D.vernice, .68 + .62 * r()), .26 + .42 * r(), .5); M.poli([a, b, e], V.p(n, [m[0], 0, m[2]]) < 0 ? V.per(n, -1) : n); };
    for (let k = 0; k < K; k++) for (let j = 0; j < nj; j++) { const a = P[k][j], b = P[(k + 1) % K][j], e = P[(k + 1) % K][j + 1], f = P[k][j + 1]; if (r() < .5) { tri(a, b, e, j); tri(a, e, f, j); } else { tri(a, b, f, j); tri(b, e, f, j); } }
    M.vernice(V.per(D.vernice, .7), .7, .6); M.poli(P.map(q => q[nj]), Y); M.cromo(.7); trave(M, [-h[0] * .8, h[1] * (r() - .5), -h[2] - .04], [h[0] * .75, h[1] * (r() - .5), -h[2] - .02], .06, .12); });
}
/** Il bordo alto del muro dove sotto resta più basso: due nastri di guardrail su mozziconi di palo */
function bordo(M, y, seme) { const r = caso(seme * 17 + 3); acciaio(M, 1.1); for (const x of [-4.9, -1.7, 1.7, 4.9]) trave(M, [x, y - .25, .42], [x + .08 * (r() - .5), HM + .12, .42], .12, .14, Z); zinco(M, .72, .62); for (const h of [y + .19, HM - .06]) { const m = .6 * (r() - .5); nastro(M, [-ML + .1, h, .30], [m, h + .05 * (r() - .5), .30], DENTRO, .10 * r()); nastro(M, [m - .1, h + .04 * (r() - .5), .26], [ML - .1, h, .30], DENTRO); } }
/** Le auto passate sotto la pressa, tre strati sfalsati, ognuna del suo colore */
const TINTE = [[GIALLO, .75], [ACQUA, .9], [ROSSO, .8], [BIANCO, .75], [BLU, 1], [VERDE, 1], [MATTONE, .8]].map(([c, k]) => V.per(arso(c, k), .95));
function muroAuto(M, k) {
  const s = k % 2 ? 1 : -1, t = i => TINTE[(k * 3 + i * 2) % 7]; schiacciata(M, [-2.80 * s, .56, 1.16], 5.7, 1.14, 1.95, s, t(0), k); schiacciata(M, [2.95 * s, .53, 1.22], 5.5, 1.08, 1.9, s, t(1), k + 3);
  balla(M, [-4.70 * s, 1.60, 1.24], [1.02, .53, .93], .05, ['taxi', 'campagna', 'furgone'][k % 3], k + 60); schiacciata(M, [-.75 * s, 1.63, 1.12], 5.7, 1.06, 1.95, -s, t(2), k + 9); schiacciata(M, [4.02 * s, 1.60, 1.30], 3.4, 1.06, 1.8, s, t(3), k + 12);
  schiacciata(M, [-2.95 * s, 2.67, 1.24], 5.4, 1.08, 1.85, s, t(4), k + 14); schiacciata(M, [2.75 * s, 2.67, 1.16], 5.8, 1.06, 1.95, -s, t(5), k + 21);
}
/** Un autobus coricato su un fianco: verso la fossa mostra il fondo (telaio, ponti, ruote) oppure il tetto */
function muroBus(M, k, fondo) {
  const L = ML - .12, H = 2.45, r = caso(k * 37 + 5), col = arso(k % 2 ? ACQUA : [.12, .10, .07], .8), due = arso(BIANCO, .7);
  M.vernice(col, .55, .6); M.poli([[-L, H, .5], [L, H, .5], [L, H, 2.35], [-L, H, 2.35]], Y); M.vernice(due, .55, .6); M.poli([[-L, H, 2.35], [L, H, 2.35], [L, H - .25, 2.62], [-L, H - .25, 2.62]], [0, 1, 1]); M.poli([[-L, H - .25, 2.62], [L, H - .25, 2.62], [L, 0, 2.62], [-L, 0, 2.62]], Z);
  buio(M); if (!fondo) for (let i = 0; i < 7; i++) M.poli([[-L + .5 + i * 1.5, 1.35], [-L + 1.7 + i * 1.5, 1.35], [-L + 1.7 + i * 1.5, 2.2], [-L + .5 + i * 1.5, 2.2]].map(([x, z]) => [x, H + .012, z]), Y);
  if (fondo) {
    M.ferro(.85, [.085, .062, .050], .75); lamiera(M, [L, 0, .55], [-2 * L, 0, 0], [0, H, 0], 7, 2, .07, k); acciaio(M, .95, .7); for (const y of [.72, 1.72]) trave(M, [-L, y, .38], [L, y, .38], .30, .13, Y); for (let i = 0; i < 5; i++) trave(M, [-L + 1.0 + i * 2.2 + .2 * r(), .06, .46], [-L + 1.0 + i * 2.2 + .2 * r(), H - .05, .46], .12, .16, Z, false);
    for (const x of [-3.3, 2.9]) { sabbiato(M, .7, .6); asta(M, [x, .1, .52], [x, H - .1, .52], .10, 6); M.con([x, 1.2, .50], null, 1, () => disco(M, [0, 0, 0], DENTRO, .34, .20, 7)); for (const y of [.22, H - .30]) copertone(M, [x, y, .60], Y, .56, .17, 9); }
    M.vernice([.07, .055, .045], .6, .6); trave(M, [.2, 1.22, .32], [1.9, 1.22, .32], .55, .52); M.caldo([.17, .10, .07]); M.tubo(morbida([[2.6, 2.05, .36], [1.0, 2.05, .24], [-.4, 1.95, .24], [-1.4, 2.15, .30], [-5.0, 2.12, .30]], 1), .085, 4, { aperto: true }); grafite(M, 1.4, .6); trave(M, [-2.0, 1.22, .34], [-.7, 1.22, .34], .62, .44);
  } else {
    M.vernice(due, .52, .6); const n = 9, S = [[H, .50], [H - .10, .22], [H - .45, .08], [H * .5, .05], [.45, .08], [.0, .22]]; M.griglia((i, j) => { const [y, z] = S[j], x = mix(-L, L, i / n); return [x, y, z + (j > 0 && j < 5 ? .07 * rum(i * .9 + k, j * 1.3) : 0)]; }, n, 5, { colore: (i, j) => j < 1 || j > 4 ? col : V.per(due, .82 + .5 * rum(i * .7 + k, j * .9)) });
    acciaio(M, 1, .6); for (let i = 0; i < 6; i++) trave(M, [-L + .9 + i * 1.95, .30, .05], [-L + .9 + i * 1.95, H - .30, .05], .06, .07, Z, false); M.vernice(col, .5, .6); for (const x of [-2.9, 2.0]) { trave(M, [x, 1.3, .06], [x + .95, 1.3, .06], .20, .80); buio(M); quadro(M, x + .10, .98, x + .85, 1.62, -.05, DENTRO); M.vernice(col, .5, .6); }
    numero(M, (u, w) => [-.45 - u, 1.28 - w, -.09], String(k), 0, 0, 1.25, DENTRO, [.10, .035, .022]);
  }
  bordo(M, H, k);
}
/** Il dietro della lamiera, che si vede da fuori */
const dorso = (M, z, y0, y1, k) => { M.vernice(arso(MATTONE, .7), .5, .7); lamiera(M, [-ML + .1, y0, z], [2 * ML - .2, 0, 0], [0, y1 - y0, 0], 5, 1, .04, k); };
/** NewJersey di cemento su due file, sopra i guardrail e la lamiera, davanti qualche copertone legato */
function muroJersey(M, k) {
  const r = caso(k * 53 + 1), J = (x, y, z, l) => { const S = [[0, 0], [0, .10], [.19, .32], [.23, .81], [.45, .81], [.49, .32], [.66, .10], [.66, 0]].map(([a, b]) => [z + a, y + b]); cemento(M, V.per([.225, .185, .145], .78 + .4 * r())); for (let i = 0; i < 6; i++) { const [a, b] = [S[i], S[i + 1]]; M.poli([[x, a[1], a[0]], [x + l, a[1], a[0]], [x + l, b[1], b[0]], [x, b[1], b[0]]], [0, b[0] - a[0], a[1] - b[1]]); } for (const [q, n] of [[x, -1], [x + l, 1]]) M.poli(S.map(([a, b]) => [q, b, a]), [n, 0, 0]); };
  for (let i = 0; i < 4; i++) { J(-ML + .06 + i * 2.85, 0, .05 + .08 * r(), 2.78); M.vernice(arso(ROSSO, .8), .6, .7); if (i % 2) quadro(M, -ML + .9 + i * 2.85, .40, -ML + 2.0 + i * 2.85, .74, .215, [0, .1, -1]); } for (let i = 0; i < 3; i++) J(-ML + 1.2 + i * 3.1, .81, .26 + .08 * r(), 2.75);
  acciaio(M, 1.2, .85); parete(M, [ML - .1, 0, 1.0], [-ML + .1, 0, 1.0], .8, u => HM - .05 + .10 * Math.sin(u * 1.7 + k), [], { passo: 1.10, nv: 1 }); dorso(M, 1.12, .75, HM - .15, k); acciaio(M, 1, .7); for (const x of [-4.4, -1.5, 1.5, 4.4]) trave(M, [x, .5, .78], [x, HM + .15, .78], .14, .16, Z);
  zinco(M, .72, .6); for (const [i, h] of [[0, 1.86], [1, 2.42], [2, 3.0]]) { const m = 1.6 * (r() - .5); nastro(M, [-ML + .1, h, .60], [m, h + .10 * (r() - .5), .62], DENTRO, i === 1 ? .22 : 0); if (i !== 1 || k % 4 === 1) nastro(M, [m - .15, h + .12 * (r() - .5), .56], [ML - .1, h, .60], DENTRO, i === 2 ? .12 : 0); }
  for (const [x, y, q] of [k % 4 === 1 ? [-3.1, 2.1, .56] : [2.6, 2.3, .60]]) { pneumatico(M, [x, y, .30], [0, .1, -1], q, .16, { seg: 9 }); acciaio(M); asta(M, [x, y + q * .7, .30], [x + .1, HM + .1, .7], .03, 3); }
}
/** Le gomme dei camion della miniera, in piedi: tre bastano per tutto il lato */
function muroGomme(M, k) {
  const r = caso(k * 71 + 9); acciaio(M, 1.1, .85); parete(M, [ML - .1, 0, 1.35], [-ML + .1, 0, 1.35], -.6, u => HM - .1 + .08 * Math.sin(u * 2 + k), [], { passo: 1.10, nv: 1 });
  dorso(M, 1.47, -.6, HM - .15, k);
  [-3.82, 0, 3.80].forEach((x, i) => { const R = 1.66 + .05 * r(), z = .72 + .06 * r(); M.con([x, R - .10, z], ruota(0, 0, r() * 2), 1, () => { pneumatico(M, [0, 0, 0], DENTRO, R, .58, { seg: 14, nero: .046 }); if (i === (k % 3)) { M.vernice(arso([GIALLO, ROSSO, BIANCO][k % 3], .7), .6, .6); M.tornio([[R * .60, .30], [R * .52, .02], [R * .30, .10], [.0004, .22]], 9, [0, 0, 0], DENTRO); } else { M.ferro(.9, [.10, .070, .052], .7); M.tornio([[R * .60, .20], [R * .50, -.14], [R * .26, .02], [R * .22, .26], [.0004, .28]], 9, [0, 0, 0], DENTRO); } }); });
  acciaio(M, .9, .6); trave(M, [-ML + .1, HM - .02, .75], [ML - .1, HM - .02, .75], .5, .16); for (const x of [-1.9, 1.9]) { trave(M, [x, -.5, .40], [x, HM + .1, .40], .20, .22, Z); }
}
function muro(M) {
  for (const [k, t] of Object.entries(MURO)) settore(M, +k, () => t === 'auto' ? muroAuto(M, +k) : t === 'jersey' ? muroJersey(M, +k) : t === 'gomme' ? muroGomme(M, +k) : muroBus(M, +k, t === 'fondo'));
  // le costole: un palo in ogni angolo, piantato nella sabbia, che chiude la giunta
  for (let c = 1; c < 19; c++) if (c !== 9) { const p = (d, y) => angolo(c, RV + d, y), alto = BRACIERI.includes(c) ? HM + .05 : TORCE.includes(c) ? 4.75 : 3.75; if (c === 10) continue; acciaio(M, .95, .62); M.con(p(.10, 0), ruota(0, ang(c + .5), 0), 1, () => { trave(M, [0, -1.4, 0], [0, alto, 0], .40, .07, Z); trave(M, [0, -1.4, .16], [0, alto, .16], .07, .28, Z); grafite(M, 1.2, .6); trave(M, [0, 1.1, -.05], [0, 1.5, -.05], .54, .05, Z); }); }
}

// ------------------------------------------------------------------ le tribune
const SEDILI = [[.10, .055, .032], [.15, .045, .030], [.085, .080, .055], [.055, .060, .062], [.19, .13, .075]].map(c => arso(c, .85));
/** Un sedile strappato da un'auto: cuscino, schienale, poggiatesta. Guarda la fossa */
function posto(M, p, g, c, doppio = false) { M.con(p, ruota(0, g, 0), 1, () => { const w = doppio ? .98 : .50; const h = c % 3 ? 1.02 : .86, a = w / 2; M.stoffa(SEDILI[c % 5], .8); M.poli([[-a, .38, -.28], [a, .38, -.28], [a, .35, .24], [-a, .35, .24]], Y); M.poli([[-a, .38, -.28], [a, .38, -.28], [a, .10, -.26], [-a, .10, -.26]], DENTRO); for (const s of [-a, a]) { M.poli([[s, .38, -.28], [s, .35, .24], [s, .10, .24], [s, .10, -.26]], [s, 0, 0]); M.poli([[s, .30, .20], [s, h, .30], [s, h - .02, .44], [s, .26, .34]], [s, 0, 0]); } M.poli([[-a, .34, .20], [a, .34, .20], [a, h, .30], [-a, h, .30]], DENTRO); M.poli([[-a, .10, .32], [a, .10, .32], [a, h - .02, .44], [-a, h - .02, .44]], Z); M.poli([[-a, h, .30], [a, h, .30], [a, h - .02, .44], [-a, h - .02, .44]], Y); }); }
/** Quanto è alto dietro il telo di un settore: ali grandi, che si vedono da lontano */
const HT = k => 10.6 + 1.5 * Math.sin(k * 2.1);
const GR = { n: 4, z: .95, p: 1.18, y: 3.42, a: .58, x: 4.75 }, pianoGr = i => [GR.y + i * GR.a, GR.z + i * GR.p];
/** Gradinata: telai di tubi, assi, sedili di recupero; se t c'è anche il telo d'ombra */
function gradinata(M, k, t) {
  const r = caso(k * 29 + 11), zf = GR.z + GR.n * GR.p, yf = GR.y + (GR.n - 1) * GR.a; acciaio(M, 1.15, .66);
  for (const x of [-GR.x, .1, GR.x]) { trave(M, [x, GR.y - .20, GR.z - .15], [x, yf - .05, zf], .08, .14, Y, false); asta(M, [x, HM - .4, GR.z], [x, GR.y, GR.z], .05); asta(M, [x, -1.5, 3.4], [x, pianoGr(2)[0] - .1, 3.4], .055); asta(M, [x, -1.5, zf], [x, t ? HT(k) : yf + 1.15, zf], .06, 5); asta(M, [x, .1, 3.4], [x, 4.4, zf], .045, 3); }
  for (const [y, z] of [[2.0, zf], [yf + 1.1, zf], [yf + .5, zf]]) asta(M, [-GR.x, y, z], [GR.x, y, z], .045); asta(M, [-GR.x, .1, zf], [-1.6, 4.9, zf], .045); asta(M, [GR.x, .1, zf], [1.6, 4.9, zf], .045);
  for (let i = 0; i < GR.n; i++) { const [y, z] = pianoGr(i); assi(M, .75 + .45 * r()); trave(M, [-GR.x - .1 - .2 * r(), y, z + .42], [GR.x + .1 + .2 * r(), y, z + .42], 1.02, .07); }
  for (let i = 0; i < 9; i++) { const f = i % GR.n, [y, z] = pianoGr(f); if (r() < .12) continue; posto(M, [-4.0 + ((i * 2.45 + f * .9) % 8.2), y + .03, z + .62], .25 * (r() - .5), i + k, r() < .3); }
  // il parapetto: quello che c'era
  if (k % 2) { zinco(M, .7, .65); nastro(M, [-GR.x, GR.y + .55, .72], [GR.x, GR.y + .62, .72], DENTRO, .05); acciaio(M); for (const x of [-GR.x, 0, GR.x]) asta(M, [x, HM - .2, .80], [x, GR.y + .85, .80], .05); } else { acciaio(M); for (const x of [-GR.x, -1.6, 1.6, GR.x]) asta(M, [x, HM - .2, .74], [x, GR.y + 1.0, .74], .05); for (const [y, b] of [[.95, .1], [.5, .16]]) fune(M, [-GR.x, GR.y + y, .74], [GR.x, GR.y + y, .74], b, .034, 3); }
  // dietro: lamiere appese ai tubi, contro il vento
  acciaio(M, 1.5, .8); const a = -GR.x + 1.1 * r(); parete(M, [a, 0, zf + .10], [a + 5.6, 0, zf + .10], .35 + .5 * r(), () => 3.0 + r() * .12, [], { passo: 1.10, nv: 1 }); M.vernice(arso([MATTONE, VERDE, BLU, GIALLO][k % 4], .7), .62, .6); lamiera(M, [1.4, 3.1, zf + .10], [3.2, .05, 0], [0, 1.9, 0], 3, 2, .06, k);
  if (t) { const h = 7.1 + .5 * r(), b = HT(k), c = [CERATA, TELA, MATTONE, TELA][(k >> 2) % 4]; acciaio(M, 1.1); for (const x of [-GR.x, GR.x]) asta(M, [x, HM - .2, .82], [x, h + .1, .82], .055); telo(M, [-GR.x, h, .82], [GR.x, h + .3 * (r() - .5), .82], [GR.x + .5, b - .1, zf + .2], [-GR.x - .5, b, zf + .1], c, .55, 7, k); M.stoffa([.14, .115, .08], .9); for (const s of [-1, 1]) asta(M, [s * GR.x, b, zf], [s * (GR.x - .3), 0, zf + 3.2], .035, 3); }
}
const BU = { y: 3.72, z0: .95, z1: 3.35, x: 4.70, h: 2.25 };
/** Mezzo autobus: la scocca tagliata per il lungo e saldata in cima al muro, aperta verso la fossa. Sul tetto si sta in piedi */
function mezzoBus(M, k) {
  const { y, z0, z1, x: L, h } = BU, r = caso(k * 43 + 7), col = arso(k % 3 ? ACQUA : [.20, .10, .05], .85), due = arso(BIANCO, .75), giro = [[z1, y + 1.72], [z1 - .08, y + 2.02], [z1 - .45, y + h], [2.1, y + h + .06], [z0 - .05, y + h + .02]];
  M.ferro(.8, [.10, .085, .075], .7); trave(M, [-L, y, (z0 + z1) / 2], [L, y, (z0 + z1) / 2], z1 - z0, .14); M.vernice(col, .5, .6); lamiera(M, [-L, y - .35, z1], [2 * L, 0, 0], [0, 1.25, 0], 6, 1, .05, k); M.vernice(V.per(due, .6), .6, .7); M.poli([[-L, y + .05, z1 - .06], [L, y + .05, z1 - .06], [L, y + .9, z1 - .06], [-L, y + .9, z1 - .06]], DENTRO); M.vernice(due, .55, .6); trave(M, [-L, y + 1.72, z1 - .02], [L, y + 1.72, z1 - .02], .07, .22); for (let i = 0; i <= 7; i++) trave(M, [-L + .04 + i * (2 * L - .08) / 7, y + .85, z1 - .02], [-L + .04 + i * (2 * L - .08) / 7, y + 1.65, z1 - .02], .12, .07, Z, false);
  M.vernice(col, .55, .6); for (const i of [1, 4]) lamiera(M, [-L + .1 + i * 1.33, y + .9, z1 + .01], [1.25, 0, 0], [0, .75, 0], 1, 1, 0, k);
  const T = (i, j) => { const [z, q] = giro[j]; return [mix(-L, L, i / 6), q + (j > 1 ? .10 * rum(i * 1.1 + k, j) : 0), z]; }; M.vernice(due, .6, .65); M.griglia(T, 6, 4); M.vernice(V.per(due, .55), .42, .7); M.griglia((i, j) => V.add(T(i, j), [0, -.05, -.02]), 6, 4, { gira: true });
  sabbiato(M, 1, .45); trave(M, [-L, y + h, z0 - .05], [L, y + h, z0 - .05], .05, .07, Y, false); trave(M, [-L, y + .02, z0 - .02], [L, y + .02, z0 - .02], .04, .10, Y, false); acciaio(M, 1, .5); for (const x of [-L + .05, -1.55, 1.55, L - .05]) trave(M, [x, y, z0 + .04], [x, y + h, z0 + .04], .08, .08, Z, false);
  // le due testate: da una parte resta mezzo muso, dall'altra una lamiera
  for (const s of [-1, 1]) { M.vernice(s > 0 ? col : due, .55, .6); for (const n of [s, -s]) { M.poli([[s * L, y - .3, z0 + .3], [s * L, y - .3, z1], [s * L, y + .95, z1], [s * L, y + .95, z0 + .3]], [n, 0, 0]); M.poli([[s * L, y + 1.75, z0 + .1], [s * L, y + 1.75, z1], [s * L, y + h, z1 - .4], [s * L, y + h, z0 + .1]], [n, 0, 0]); } }
  for (let i = 0; i < 5; i++) if (r() > .1) posto(M, [-3.8 + i * 1.9 + .3 * (r() - .5), y + .08, 2.35], .2 * (r() - .5), i + k, i % 2 === 0);
  // sul tetto: panca, ringhiera di corda, un sedile per chi paga di più
  assi(M, 1); trave(M, [-3.2, y + h + .42, 2.2], [2.0, y + h + .45, 2.2], .42, .08); for (const x of [-2.8, 1.6]) trave(M, [x, y + h, 2.2], [x, y + h + .38, 2.2], .34, .10, Z, false); posto(M, [3.4, y + h + .06, 2.2], -.2, k + 1); acciaio(M); for (const x of [-L + .1, 0, L - .1]) asta(M, [x, y + h, z0 + .15], [x, y + h + 1.0, z0 + .15], .045); for (const [a, b] of [[-L + .1, 0], [0, L - .1]]) fune(M, [a, y + h + .95, z0 + .15], [b, y + h + .95, z0 + .15], .14, .034, 2);
  // le gambe
  acciaio(M, 1.1, .66); for (const x of [-L + .2, -1.5, 1.5, L - .2]) { asta(M, [x, HM - .3, z0 + .15], [x, y, z0 + .15], .06); asta(M, [x, -1.5, z1 - .1], [x, y, z1 - .1], .065, 5); } asta(M, [-L + .2, .1, z1 - .05], [-1.5, 3.5, z1 - .05], .045); asta(M, [L - .2, .1, z1 - .05], [1.5, 3.5, z1 - .05], .045); asta(M, [-L, 1.9, z1 - .05], [L, 1.9, z1 - .05], .045); parete(M, [-3.6, 0, z1 + .05], [2.2, 0, z1 + .05], .3, () => 2.9 + .2 * r(), [], { passo: 1.10, nv: 1 });
}
/** Scala di fuori: dal terreno al piano delle gradinate, lungo il dorso */
const SC = { x0: -4.6, x1: 2.6, y: 5.16, z: 6.35 };
function scala(M) { const { x0, x1, y, z } = SC; acciaio(M, 1.1, .6); for (const s of [-.46, .46]) { trave(M, [x0, -.2, z + s], [x1, y - .1, z + s], .06, .22); asta(M, [x0 + .3, 1.1, z + s], [x1, y + 1.0, z + s], .04, 4); for (const t of [.05, .5, 1]) asta(M, [mix(x0 + .3, x1, t), mix(0, y, t), z + s], [mix(x0 + .3, x1, t), mix(1.1, y + 1, t), z + s], .04, 3); } assi(M, .95); for (let i = 1; i < 12; i++) { const t = i / 12; trave(M, [mix(x0, x1, t), y * t, z - .44], [mix(x0, x1, t), y * t, z + .44], .30, .05, Y, false); } trave(M, [x1 - .1, y, z], [x1 + 1.5, y, z], 1.0, .07); acciaio(M); for (const x of [x1, x1 + 1.4]) asta(M, [x, -1.4, z + .4], [x, y, z + .4], .055); }
function tribune(M) { for (const [k, t] of Object.entries(SOPRA)) settore(M, +k, () => { t === 'bus' ? mezzoBus(M, +k) : gradinata(M, +k, t === 'telo'); if (SCALE.includes(+k)) scala(M); }); }

// ------------------------------------------------------------------ i due cancelli
/** Lama della ghigliottina: quota del bordo di sotto adesso che è alzata, altezza, mezza larghezza, piano in cui scorre; cima del telaio */
const GH = { y: 7.75, h: 4.3, x: 5.0, z: 1.75, cima: 13.6 }, TORRE = [6.45, 4.7];
/** Un motore di camion staccato, a pezzi grossi: origine nel mezzo */
function motore(M, c, R, s, k = 0) {
  M.con(c, R, s, () => { k % 2 ? M.vernice(arso(MATTONE, .7), .5, .6) : grafite(M, 1.5, .5); trave(M, [0, 0, -.5], [0, 0, .5], .42, .46); acciaio(M, .8); trave(M, [0, -.31, -.40], [0, -.31, .34], .28, .18);
    for (const q of [1, -1]) M.con([q * .17, .22, 0], ruota(0, 0, -q * .72), 1, () => { sabbiato(M, .68, .4); trave(M, [0, .10, -.47], [0, .10, .47], .27, .26); sabbiato(M, .85, .35); trave(M, [0, .28, -.43], [0, .28, .43], .18, .11); }); sabbiato(M, 1.1, .3); disco(M, [0, -.04, -.54], DENTRO, .30, .05, 8); });
}
function ingresso(M) {
  settore(M, 0, () => {
    const { y, h, x: L, z, cima } = GH, r = caso(8);
    for (const s of [-1, 1]) { acciaio(M, 1, .6); const a = s * 5.25; for (const q of [.45, 3.05]) { trave(M, [a, -1.5, q], [a, cima, q], .42, .10, Z); trave(M, [a, -1.5, q], [a, cima, q], .10, .36, Z, false); } for (let i = 0; i < 6; i++) { const y0 = .3 + i * 2.2; asta(M, [a, y0, i % 2 ? .45 : 3.05], [a, y0 + 2.2, i % 2 ? 3.05 : .45], .06); asta(M, [a, y0 + 2.2, .45], [a, y0 + 2.2, 3.05], .05); }
      // guide della lama e lamiere che chiudono il fianco fino al muro
      sabbiato(M, .9, .4); trave(M, [s * 5.03, 3.4, z + .16], [s * 5.03, cima - .3, z + .16], .06, .12, Z, false); M.vernice(arso(s > 0 ? GIALLO : ROSSO, .8), .62, .6); const q = s > 0 ? [s * 5.75, s * 4.98] : [s * 4.98, s * 5.75]; lamiera(M, [q[0], 0, .25], [q[1] - q[0], 0, 0], [0, 3.5, 0], 1, 3, .02, 3 + s); lamiera(M, s > 0 ? [4.98, 0, .25] : [-4.98, 0, 3.2], [0, 0, s > 0 ? 2.95 : -2.95], [0, 3.4, 0], 3, 3, .05, 5 + s); acciaio(M, 1.3, .8); trave(M, [s * 5.6, -.5, .30], [s * 5.6, 3.5, .30], .30, .12, Z);
      // la torre di copertoni della miniera
      for (let i = 0; i < 7; i++) copertone(M, [s * (TORRE[0] + .07 * Math.sin(i * 2.3 + s)), .42 + i * .84, TORRE[1] + .08 * Math.cos(i * 1.7)], [.03 * Math.sin(i * 3), 1, .03 * Math.cos(i * 5)], 1.22 - (i > 4 ? .22 : 0), .43, 11, i === 4 || i === 6); acciaio(M, 1, .5); asta(M, [s * TORRE[0], 5, TORRE[1]], [s * TORRE[0], 9.6, TORRE[1]], .06, 5);
      // la fune della lama: dalla carrucola in cima al motore che fa da contrappeso
      sabbiato(M, .9, .4); rullo(M, [s * 5.0, cima + .45, 1.75], X, .42, .10, 9); acciaio(M, 1, .4); asta(M, [s * 4.62, y + h, z], [s * 4.62, cima + .45, z], .035, 3); fune(M, [s * 5.2, cima + .8, 1.8], [s * 5.75, 5.6, 3.3], 0, .035, 1); motore(M, [s * 5.95, 5.0, 3.35], ruota(0, .4 * s, .1), 1.05, s > 0 ? 1 : 0); }
    acciaio(M, 1, .6); for (const q of [.45, 3.05]) { trave(M, [-5.6, cima, q], [5.6, cima, q], .16, .42); asta(M, [-5.2, cima - 1.3, q], [-3.4, cima - .2, q], .06); asta(M, [5.2, cima - 1.3, q], [3.4, cima - .2, q], .06); } for (const x of [-3.2, 0, 3.2]) trave(M, [x, cima + .1, .45], [x, cima + .1, 3.05], .14, .16);
    // la lama: longheroni e lamiere di tutti i colori; sotto, il filo tagliato di sbieco
    const lama = (g, q) => { const n = [0, 0, g], U = g > 0 ? 1 : -1; [[0, .27, MATTONE], [.27, .52, BLU], [.52, .74, ACQUA], [.74, 1, ROSSO]].forEach(([a, b, c], i) => { M.vernice(arso(c, .75), .40, .6); lamiera(M, [U * mix(-L, L, a), y + .55, z + g * .10], [U * 2 * L * (b - a), 0, 0], [0, h - .55, 0], 2, 3, .05, i + q); }); M.vernice([.045, .040, .034], .5, .6); quadro(M, -L, y + .10, L, y + .60, z + g * .115, n); M.vernice(arso(GIALLO, .8), .5, .6); for (let i = 0; i < 9; i++) { const x = -4.7 + i * 1.08; M.poli([[x, y + .12], [x + .5, y + .12], [x + .8, y + .58], [x + .3, y + .58]].map(([a, b]) => [a, b, z + g * .125]), n); } }; lama(1, 0); lama(-1, 9);
    taglioVivo(M); trave(M, [-L, y + .05, z], [L, y + .05, z], .16, .12); acciaio(M, .9, .5); for (const [q, w] of [[y + .62, .16], [y + h * .55, .12], [y + h, .22]]) trave(M, [-L, q, z], [L, q, z], .36, w); for (const x of [-L, -2.3, 1.9, L]) trave(M, [x, y + .1, z], [x, y + h, z], .16, .34, Z, false);
    // SCASSO: lettere di lamiera, una si è mezza staccata
    sabbiato(M, 1.35, .35); scritta(M, 'SCASSO', [0, y + 2.05, z + .30], X, Y, 1.75, { sp: .06, retro: false, ogni: i => i === 3 ? { storta: -.16, giu: .5 } : { storta: .03 * Math.sin(i * 4) } });
  });
}
function uscita(M) {
  settore(M, 10, () => {
    const H = 4.7; for (const s of [-1, 1]) { acciaio(M, 1, .6); trave(M, [s * 5.2, -1.5, .5], [s * 5.2, 8.4, .5], .40, .40, Z); trave(M, [s * 5.2, -1.5, 3.4], [s * 5.2, .4, 3.4], .5, .5, Z); trave(M, [s * 5.2, .1, 3.4], [s * 5.2, 7.2, .7], .16, .20, Z, false); M.vernice(arso(GIALLO, .7), .65, .6); trave(M, [s * 5.62, -1, .34], [s * 5.62, 3.4, .34], .36, .16, Z);
      fune(M, [s * 4.4, H, .8], [s * 4.4, 8.3, .7], 0, .035, 1); fune(M, [s * 5.5, 8.5, .9], [s * 6.0, 6.2, 1.4], 0, .035, 1); motore(M, [s * 6.0, 5.6, 1.4], ruota(0, .5 * s, .12), 1.05, s > 0 ? 0 : 1); }
    acciaio(M, 1, .55); trave(M, [-6.3, 8.5, .6], [6.3, 8.5, .6], .34, .46);
    // il portone calato: porte di container, un cofano di camion, grate; dietro si vede il fuoco di chi aspetta
    M.vernice(arso(MATTONE, .8), .4, .6); lamiera(M, [5.0, 0, 7.0], [0, 0, -6.3], [0, 4.85, 0], 3, 2, .08, 4); lamiera(M, [-5.0, 0, .7], [0, 0, 6.3], [0, 4.85, 0], 3, 2, .08, 6); M.vernice(arso(BLU, .8), .4, .6); lamiera(M, [-5.0, 0, 7.0], [10, 0, 0], [0, 4.85, 0], 4, 2, .10, 2); lamiera(M, [-5.0, 4.85, 7.0], [10, 0, 0], [0, .35, -6.3], 4, 2, .10, 8); M.mat([.030, .022, .017], .95, 0, 0, TIPO.GOMMA); quadro(M, -4.95, 0, 4.95, 4.85, 6.9, DENTRO); for (const s of [-1, 1]) M.poli([[s * 4.95, 0, .7], [s * 4.95, 0, 6.9], [s * 4.95, 4.85, 6.9], [s * 4.95, 5.1, .7]], [-s, 0, 0]); M.poli([[-4.95, 4.85, 6.9], [4.95, 4.85, 6.9], [4.95, 5.15, .7], [-4.95, 5.15, .7]], [0, -1, 0]); for (const [x, y] of [[-2.4, 3.2], [2.0, 3.4]]) bagliore(M, [x, y, 2.2], 2.6, .55);
    const P = [[-4.95, -3.0, 0, 3.4, MATTONE], [-3.0, -.9, 0, 2.7, BLU], [-.9, 1.4, 0, 3.0, [.12, .11, .09]], [1.4, 3.1, 0, 2.5, ROSSO], [3.1, 4.95, 0, 3.6, ACQUA]]; P.forEach(([a, b, c, d, col], i) => { M.vernice(arso(col, .75), .58, .6); lamiera(M, [b, c, .52], [a - b, 0, 0], [0, d, 0], 3, 3, .07, i * 3); lamiera(M, [a, c, .66], [b - a, 0, 0], [0, d, 0], 1, 1, 0, i); }); acciaio(M, .95, .55); for (const [y, w] of [[.35, .30], [2.3, .24], [H, .30]]) trave(M, [-4.98, y, .50], [4.98, y, .50], .22, w); for (let i = 0; i < 17; i++) asta(M, [-4.8 + i * .6, 2.3, .58], [-4.8 + i * .6, H, .58], .045);
    acciaio(M, 1.1, .4); trave(M, [-4.6, .4, .40], [-.2, 2.2, .40], .08, .20, Y); trave(M, [4.6, .4, .40], [.2, 2.2, .40], .08, .20, Y); M.vernice(arso(BIANCO, .8), .5, .6); M.tornio([[.62, .0], [.62, .06], [.0004, .09]], 12, [0, 1.5, .36], DENTRO); numero(M, (u, w) => [-u, 1.5 - w, .255], '0', 0, 0, .68, DENTRO, [.10, .02, .012]);
    M.ferro(.55, [.12, .105, .092]); catena(M, [[-5.0, 7.9, .3], [-2.6, 6.4, .3], [0, 6.0, .3], [2.6, 6.4, .3], [5.0, 7.9, .3]], .075, 1.15);
    for (const [x, w, l, s] of [[-3.5, 1.5, 2.5, 1], [-1.3, 1.0, 1.7, 4], [.9, 1.4, 2.1, 7], [3.3, 1.2, 2.8, 2]]) drappo(M, [x, 8.28, .36], [-1, 0, 0], [0, -1, 0], w, l, STRACCIO, s);
  });
}
const fuocoIn = (M, p, r) => { M.mat([1, .28, .05], 0, .9, 0, TIPO.NEON); M.poli(Array.from({ length: 7 }, (_, k) => [p[0] + Math.cos(k / 7 * TAU) * r, p[1], p[2] - Math.sin(k / 7 * TAU) * r]), Y); };

// ------------------------------------------------------------------ banditore, campana, tabellone, argano
/** Un container lungo l (Z), largo 2.44, alto 2.6; origine a terra al centro; la testata con le porte guarda -Z */
function container(M, l, col, seme) {
  const w = 1.22, h = 2.6, b = l / 2; M.vernice(col, .52, .6); for (const s of [1, -1]) parete(M, s > 0 ? [w - .05, 0, b] : [-w + .05, 0, -b], s > 0 ? [w - .05, 0, -b] : [-w + .05, 0, b], .1, () => h - .1, [], { passo: .62, nv: 1 }); M.poli([[-w, h - .03, -b], [w, h - .03, -b], [w, h - .03, b], [-w, h - .03, b]], Y); lamiera(M, [-w, .1, b - .05], [2 * w, 0, 0], [0, h - .2, 0], 2, 2, .04, seme); lamiera(M, [w, .1, -b + .05], [-2 * w, 0, 0], [0, h - .2, 0], 4, 2, .03, seme + 2);
  M.vernice(V.per(col, .7), .6, .6); for (const x of [-w, w]) { for (const z of [-b, b]) trave(M, [x, 0, z], [x, h, z], .16, .16, Z, false); for (const y of [.08, h - .06]) trave(M, [x, y, -b], [x, y, b], .13, .16, Y, false); } for (const z of [-b, b]) for (const y of [.08, h - .06]) trave(M, [-w, y, z], [w, y, z], .14, .16); sabbiato(M, .9, .5); for (const x of [-.85, -.30, .30, .85]) asta(M, [x, .15, -b - .03], [x, h - .15, -b - .03], .03, 3);
}
/** La parte davanti di un camion, tagliata via alla quota z: restano solo i triangoli che servono */
function tagliata(M, d, c, g, s, z, op = {}) {
  const T = new Modello(); arsi(T, () => relitto(T, d, { det: .5, dritta: true, malconcia: .25, senza: ['ruote', ...(op.senza || [])], seme: op.seme ?? 1 }), .40, .14, op.scuro ?? .66); const p = k => [T.p[k * 3], T.p[k * 3 + 1], T.p[k * 3 + 2]], nati = new Map(), e = M.mm, ec = M.col;
  M.con(c, ruota(0, g, 0), s, () => { for (let i = 0; i < T.i.length; i += 3) { const t = [T.i[i], T.i[i + 1], T.i[i + 2]], q = t.map(p); if ((q[0][2] + q[1][2] + q[2][2]) / 3 < z || V.l(V.x(V.sub(q[1], q[0]), V.sub(q[2], q[0]))) < (op.minimo ?? .0012)) continue; M.tri(...t.map(k => { if (!nati.has(k)) { M.col = [T.c[k * 3], T.c[k * 3 + 1], T.c[k * 3 + 2]]; M.mm = [0, 1, 2, 3].map(a => T.m[k * 4 + a]); const v = p(k); nati.set(k, M.vert([v[0], v[1], Math.max(v[2], z)], [T.n[k * 3], T.n[k * 3 + 1], T.n[k * 3 + 2]])); } return nati.get(k); })); } }); M.mm = e; M.col = ec;
}
const PB = 6.35, LUME = [1.6, 9.25, 4.6]; // piano del palco, fiamma della lampada appesa sotto il telo
function banditore(M) {
  settore(M, 5, () => {
    // due container messi in piedi, uno storto; in cima le travi, un tavolato e la cabina che si affaccia sulla fossa
    M.con([1.42, -.05, 3.95], p => ruota(0, .06, .015)(ruota(Math.PI / 2, 0, 0)(p)), 1, () => M.con([0, -1.3, -3.05], null, 1, () => container(M, 6.1, arso(BLU, .85), 3))); M.con([-1.42, -.25, 3.88], p => ruota(0, -.05, -.02)(ruota(Math.PI / 2, 0, 0)(p)), 1, () => M.con([0, -1.3, -3.05], null, 1, () => container(M, 6.1, arso(MATTONE, .9), 8)));
    acciaio(M, 1, .5); for (const x of [-1.0, 1.0]) trave(M, [x, PB - .22, .0], [x, PB - .22, 6.4], .20, .30); for (const x of [-1.0, 1.0]) asta(M, [x, PB - .3, .5], [x * 1.3, 4.0, 2.55], .08, 5); assi(M, .9); trave(M, [0, PB - .03, 1.2], [0, PB - .03, 6.5], 5.0, .08); tagliata(M, 'autocarro', [0, PB, 3.05], Math.PI, 1.18, -.50, { seme: 6, senza: ['portieraDx'], minimo: .014 });
    // le trombe della motrice, che adesso servono a farsi sentire
    const TR = [[-.72, PB + 2.55, 1.5], [-.22, PB + 2.75, 1.1], [.70, PB + 2.55, 1.7]]; for (const [x, y, l] of TR) { M.mat([.42, .28, .10], .35, .9, .2, TIPO.FERRO); M.tornio([[.06, 0], [.09, l * .55], [.18, l * .85], [.36, l]], 9, [x, y, 2.9], [x * .15, .10, -1]); buio(M); M.tornio([[.35, l * .99], [.0004, l * .75]], 9, [x, y, 2.9], [x * .15, .10, -1]); } acciaio(M); for (const x of [-.70, .68]) asta(M, [x, PB + 2.1, 3.0], [x, PB + 2.6, 2.7], .06);
    // il tettuccio, la ringhiera, il sedile, lo stendardo fra i due container, la scala a pioli
    acciaio(M, 1.1); for (const [x, z, y] of [[-2.3, 3.6, 10.6], [2.3, 3.6, 10.2], [-2.3, 6.4, 9.2], [2.3, 6.4, 9.4]]) asta(M, [x, PB, z], [x, y, z], .06, 5); telo(M, [-2.6, 10.6, 3.4], [2.6, 10.2, 3.4], [2.5, 9.4, 6.6], [-2.5, 9.2, 6.6], TELA, .35, 6, 4); acciaio(M); for (const s of [-1, 1]) for (const y of [.55, 1.05]) asta(M, [s * 2.4, PB + y, 1.3], [s * 2.4, PB + y, 6.4], .04, 3); for (const y of [.55, 1.05]) asta(M, [-2.4, PB + y, 6.4], [2.4, PB + y, 6.4], .04, 3); for (const s of [-1, 1]) for (const z of [1.3, 6.4]) asta(M, [s * 2.4, PB, z], [s * 2.4, PB + 1.05, z], .05); posto(M, [1.7, PB, 2.2], .1, 1); posto(M, [-1.7, PB, 2.4], -.2, 3);
    drappo(M, [0, PB - .4, 2.42], [-1, 0, 0], [0, -1, 0], 2.6, 2.7, STRACCIO, 3); M.con([0, 0, 5.45], ruota(0, Math.PI, 0), 1, () => { sabbiato(M, .8); for (const x of [-.24, .24]) asta(M, [x, -.3, 0], [x, PB + 1.0, 0], .035, 3); for (let i = 0; i < 15; i++) asta(M, [-.24, .3 + i * .4, 0], [.24, .3 + i * .4, 0], .026, 3); });
    lampada(M, V.add(LUME, Y, .20), true, 1.1);
  });
}
function campana(M) {
  M.con(angolo(CAMPANA, 37.75), ruota(0, ang(CAMPANA + .5), 0), 1, () => {
    acciaio(M, 1, .55); for (const x of [-.95, .95]) { trave(M, [x, 2.6, 0], [x * .92, 6.3, 0], .16, .16, Z); asta(M, [x, 3.2, .9], [x * .95, 5.4, .05], .05); } trave(M, [-1.25, 6.4, 0], [1.25, 6.4, 0], .20, .22); M.ferro(.5, [.12, .105, .092]); catena(M, [[0, 6.3, 0], [0, 6.05, 0], [0, 5.75, 0]], .028, .22);
    // una bombola grande del gas, tagliata a metà: il bordo è lucido dove picchia il martello
    M.vernice(arso([.30, .24, .10], .9), .42, .5); M.tornio([[.47, 4.15], [.46, 5.05], [.40, 5.40], [.22, 5.62], [.09, 5.68], [.08, 5.80], [.0004, 5.82]], 13, [0, 0, 0], Y); M.vernice(arso(ROSSO, .9), .4, .5); M.tornio([[.468, 4.62], [.466, 4.80]], 13, [0, 0, 0], Y); taglioVivo(M); M.tornio([[.425, 4.12], [.485, 4.12], [.485, 4.20]], 13, [0, 0, 0], Y); buio(M); M.tornio([[.43, 4.9], [.44, 4.13]], 13, [0, 0, 0], Y, {}); M.griglia((i, j) => [Math.cos(i / 9 * TAU) * .43, 4.13 + j * .8, Math.sin(i / 9 * TAU) * .43], 9, 1, { chiusa: true });
    // il martello: una biella con una testa di pistone, appesa alla sua corda
    sabbiato(M, 1.1, .3); asta(M, [.86, 5.0, -.16], [.68, 4.35, -.20], .035, 4); trave(M, [.70, 4.24, -.20], [.62, 4.38, -.20], .20, .20, Z); M.stoffa([.14, .115, .08], .9); asta(M, [.86, 5.0, -.16], [.85, 6.2, -.05], .02, 3); });
}
const TB = { x: 5.4, y: 7.0, h: 5.5, z: 6.15 };
/** Il tabellone: fogli di latta, quattro righe (una per colore), le tacche date con il pennello. Una riga è finita: è sbarrata */
function tabellone(M) {
  settore(M, 15, () => {
    const { x: L, y, h, z } = TB, r = caso(5), U = [-1, 0, 0]; acciaio(M, 1, .6); for (const x of [-3.4, 3.4]) { trave(M, [x, -1.5, z + .20], [x, y + h + .5, z + .20], .26, .26, Z); asta(M, [x, -.5, z + 3.4], [x, y + 1.6, z + .3], .075, 5); } for (const q of [y + .3, y + h * .5, y + h - .2]) trave(M, [-L, q, z + .10], [L, q, z + .10], .12, .14); asta(M, [-3.4, 5.4, z + .2], [3.4, y + 1.4, z + .2], .06); asta(M, [3.4, 5.4, z + .2], [-3.4, y + 1.4, z + .2], .06);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = L - i * L / 2, w = L / 2, c = [[.115, .105, .085], [.085, .085, .078], [.135, .11, .08]][(i * 2 + j) % 3], b = y + j * h / 2 + .06 * (r() - .5); M.vernice(c, .34, .6); lamiera(M, [a + .03, b, z - .02 * ((i + j) % 2)], [-w - .05, .05 * (r() - .5), 0], [0, h / 2 + .04, 0], 2, 2, .05, i * 5 + j); M.poli([[a, b, z + .03], [a - w, b, z + .03], [a - w, b + h / 2, z + .03], [a, b + h / 2, z + .03]], Z); }
    M.vernice(arso(BIANCO, .8), .4, .7); scritta(M, 'PUNTI', [0, y + h + .72, z - .02], U, Y, 1.15, { sp: .05, ogni: i => i === 1 ? { storta: .14, giu: .35 } : {} });
    [[ROSSO, 13], [GIALLO, 22], [BIANCO, 9], [BLU, 17]].forEach(([c, n], i) => { const v = y + h - 1.12 - i * 1.22; M.vernice(arso(V.per(c, i === 3 ? 2.4 : 1.6), .9), .30, .7); ritaglio(M, [[0, 0], [1.8, 0], [1.8, .36], [1.4, .42], [1.13, .76], [.5, .76], [.27, .42], [0, .36]], .02, [L - .35, v + .02, z - .10], U, Y, { retro: false }); M.vernice([.33, .30, .24], .25, .8); const T = [L - 2.75, v, z - .085]; for (let q = 0; q < n; q++) { const g = q / 5 | 0, e = q % 5, o = g * 1.48; segni(M, T, U, Y, e < 4 ? [[o + e * .26, .02 + .08 * r()], [o + e * .26 + .06, .78 + .08 * r()]] : [[o - .15, .18], [o + 1.0, .65]], .10); } if (i === 2) { M.vernice(STRACCIO, .25, .7); segni(M, T, U, Y, [[-2.3, .05], [2.9, .68]], .15, .012); } });
  });
}
/** Argano: torre e braccio di traliccio; la fune scende dalla punta. PUNTA è nel riferimento del settore 13 */
const ALB = [0, 0, 4.9], PUNTA = [0, 15.6, -15.5], CESTO = [0, 9.75, -8.4];
function argano(M) {
  settore(M, 13, () => {
    const [, , az] = ALB; M.vernice(arso(GIALLO, .75), .60, .6); traliccio(M, [0, -1.2, az], [0, 14.2, az], t => mix(1.5, .95, t), t => mix(1.5, .95, t), 5, { su: Z, c: .16, r: .055, manca: (k, i, g) => !g && k % 2 === 1 && i % 2 === 1 });
    traliccio(M, [0, 12.2, az - .4], PUNTA, t => mix(.95, .34, t), t => mix(.95, .34, t), 7, { c: .11, r: .042, manca: (k, i, g) => !g && k % 2 === 1 || k === 5 && i === 1 }); acciaio(M, 1, .6); traliccio(M, [0, 12.2, az + .4], [0, 12.6, az + 4.4], t => mix(.9, .5, t), t => mix(.8, .5, t), 2, { c: .11, r: .045 });
    // il puntone in cima e gli stralli
    acciaio(M, .95, .5); for (const x of [-.45, .45]) trave(M, [x, 14.2, az], [0, 17.0, az], .12, .12, Z); for (const p of [PUNTA, V.mix([0, 12.2, az], PUNTA, .55), [0, 12.6, az + 4.2]]) for (const x of [-.12, .12]) asta(M, [x, 16.9, az], [p[0] + x, p[1] + .2, p[2]], .035, 3); motore(M, [.0, 11.2, az + 4.2], ruota(0, .4, .1), 1.5, 1);  acciaio(M); asta(M, [0, 12.4, az + 4.2], [0, 10.2, az + 4.2], .05);
    // carrucola, fune, bozzello e gancio
    sabbiato(M, .9, .4); rullo(M, V.add(PUNTA, [0, -.1, .1]), X, .42, .10, 10); const q = PUNTA[2] - .3, hg = 11.0; acciaio(M, 1, .3); for (const s of [-.10, .10]) asta(M, [s, PUNTA[1] - .1, q], [s, hg + .5, q], .035, 3); fune(M, V.add(PUNTA, [0, .3, .2]), [0, 12.9, az], .2, .035, 3); asta(M, [.35, 12.6, az - .5], [.35, 1.5, az + 1.9], .035, 3); M.vernice(arso(GIALLO, .9), .55, .6); for (const s of [-1, 1]) trave(M, [s * .15, hg - .25, q], [s * .15, hg + .55, q], .09, .62, Z); sabbiato(M, .9, .3); rullo(M, [0, hg + .15, q], X, .34, .09, 9); M.con([0, hg - .85, q], ruota(0, Math.PI / 2, 0), 2.3, () => gancio(M, { det: .5 }));
    // a metà braccio, il cesto di fuoco che rischiara il mezzo della fossa: il cestello di una betoniera
    const [, cy, cz] = CESTO; M.ferro(.8, [.10, .075, .060], .6); M.tornio([[.0004, -.95], [.42, -.90], [.72, -.45], [.80, 0], [.84, 0], [.84, .08], [.74, .08], [.68, -.12]], 10, CESTO, Y); letto(M, [0, cy - .12, cz], .70, 0, 3); acciaio(M); for (let k = 0; k < 3; k++) { const a = k * TAU / 3; asta(M, [Math.cos(a) * .8, cy, cz + Math.sin(a) * .8], [0, cy + 2.6, cz], .03, 3); } asta(M, [0, cy + 2.6, cz], [0, 14.2, cz], .04, 3); bagliore(M, [0, cy + .9, cz], 4.2, .9);
    // il tamburo in basso, con il motore che lo gira
    acciaio(M, 1, .6); for (const s of [-1, 1]) trave(M, [s * .9, -.8, az + 2.1], [s * .75, 1.9, az + 2.1], .14, .5, Z); M.ferro(.45, [.10, .09, .08]); M.tornio([[.62, -.72], [.62, -.66], [.36, -.64], [.36, .64], [.62, .66], [.62, .72]], 11, [0, 1.35, az + 2.1], X); motore(M, [1.7, .62, az + 2.1], ruota(0, Math.PI / 2, 0), 1.15, 0); });
}

// ------------------------------------------------------------------ fuochi, bandiere, sabbia
const BC = c => angolo(c, 37.95), FB = c => angolo(c, 37.95, 7.25), FT = c => V.add(angolo(c, RV + .10), [0, 5.12, 0]);
const BIDONI = [[6.0, 44.2], [-6.0, 44.2], [6.4, -41.2], [-7.2, -43.5]];
function fuochi(M) {
  for (const c of BRACIERI) M.con(BC(c), ruota(0, ang(c + .5), 0), 1, () => { // mezzo serbatoio di autocisterna su quattro spezzoni di putrella
    acciaio(M, .9, .55); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .785, q = [Math.cos(a), Math.sin(a)]; trave(M, [q[0] * 1.05, 2.4, q[1] * 1.05], [q[0] * 1.0, 6.2, q[1] * 1.0], .20, .20, Z, false); const b = a + TAU / 4; asta(M, [q[0] * 1.03, 3.4, q[1] * 1.03], [Math.cos(b), 5.6, Math.sin(b)], .055); } M.ferro(.75, [.10, .075, .060], .6); M.tornio([[.35, 5.35], [1.10, 5.60], [1.58, 6.20], [1.70, 6.85], [1.78, 6.87], [1.78, 7.0], [1.58, 7.0], [1.52, 6.8]], 13, [0, 0, 0], Y); letto(M, [0, 6.8, 0], 1.52, 0, c); carbone(M); for (let k = 0; k < 5; k++) { const a = k * 1.35 + c; asta(M, [-Math.cos(a) * 1.1, 6.8, -Math.sin(a) * 1.1], [Math.cos(a) * 1.35, 7.4 + .14 * k, Math.sin(a) * 1.35], .13, 4); } bagliore(M, [0, 8.0, 0], 7.5, .9); });
  for (const c of TORCE) { const p = FT(c); M.ferro(.85, [.11, .085, .07]); M.tornio([[.14, -.42], [.28, -.30], [.30, 0], [.0004, -.08]], 8, p, Y); bagliore(M, V.add(p, Y, .3), 2.2, .8, true); }
  BIDONI.forEach(([x, z], i) => { M.ferro(.85, [.075, .05, .038], .8); M.tornio([[.36, 0], [.39, .32], [.355, .38], [.385, .66], [.36, .88], [.33, .88], [.32, .60]], 9, [x, 0, z], Y); fuocoIn(M, [x, .72, z], .32); carbone(M); for (let k = 0; k < 3; k++) { const a = k * 2.1 + i; asta(M, [x - Math.cos(a) * .2, .66, z - Math.sin(a) * .2], [x + Math.cos(a) * .36, 1.10 + .07 * k, z + Math.sin(a) * .36], .045, 4); } bagliore(M, [x, 1.2, z], 2.6, .9, true); });
}
/** Aste con gli stracci rossi: [settore, x, z, da y, a y, larghezza, lunghezza] */
const BANDIERE = [[0, -6.45, 4.7, 6, 9.6, 1.5, 1.0], [0, 6.45, 4.7, 6, 9.6, 1.3, 1.1], [0, -5.25, .45, 13.6, 16.6, 2.2, 1.2], [2, 4.4, 3.2, 5.9, 9.9, 1.8, 1.0], [7, -4.3, 3.2, 5.9, 9.4, 1.6, .9], [9, 3.0, 1.6, 2.6, 7.6, 1.5, 1.0], [11, 4.4, 3.2, 5.9, 10.2, 1.9, 1.0], [18, 4.3, 3.2, 5.9, 9.8, 1.8, 1.0], [13, 0, 4.9, 17, 18.6, 1.4, .8], [5, -2.3, 6.4, 9.2, 13.2, 2.0, 1.2]];
function bandiere(M) {
  for (const [k, x, z, a, b, w, l] of BANDIERE) { const p = inSettore(k, [x, b - .1, z]), g = V.n([.86, -.06, .50]); acciaio(M, 1, .5); asta(M, inSettore(k, [x, a, z]), V.add(p, Y, .1), .05, 4); drappo(M, V.add(p, g, w / 2), g, [0, -1, 0], w, l, V.per(STRACCIO, .8 + .4 * Math.abs(rum(k * 3.1, x))), k + x); }
  // stracci lungo le funi del settore senza tribuna, e i motori appesi come trofei
  settore(M, 9, () => { acciaio(M); asta(M, [-3.4, 2.6, 1.6], [-3.4, 6.8, 1.6], .05); fune(M, [-3.4, 6.6, 1.6], [3.0, 7.2, 1.6], .9, .035, 6); for (let i = 0; i < 5; i++) { const t = (i + .7) / 5.4; drappo(M, [mix(-3.4, 3.0, t), mix(6.6, 7.2, t) - 3.6 * t * (1 - t), 1.6], X, [0, -1, 0], .45, .7 + .3 * (i % 2), i % 3 ? STRACCIO : arso(TELA, .8), i); } });
  settore(M, 4, () => { acciaio(M, 1, .5); for (const s of [-.06, .06]) asta(M, [-3.2 + s, 7.0, .72], [-3.2 + s, 5.5, .65], .03, 3); motore(M, [-3.2, 5.05, .65], ruota(0, .7, .12), .95, 0); });
}
/** Sulla sabbia: olio bruciato, gomma lasciata a terra. Il colore sfuma verso la sabbia */
function terra(M) {
  const r = caso(12), S = [.150, .082, .044], N = [.030, .024, .020]; M.mat(S, .97, 0, 0, TIPO.OSSO);
  for (const [x, z, q] of [[4, -5, .95], [5.3, -3.9, .5], [2.9, -6.4, .4], [-13, 9, .9], [-14.5, 8.3, .45], [-12.1, 10.4, .35], [17, 14, .8], [18.1, 13.2, .35], [-19, -13, .95], [-17.6, -12.0, .5], [11, -21, .8], [12.2, -20.2, .4], [26, -6, .7], [-3, 23, .6]]) { const s = r() * 9; M.mat(N, .97, 0, 0, TIPO.OSSO); M.poli(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, g = q * (1 + .55 * rum(Math.cos(a) * 1.5 + s, Math.sin(a) * 1.5 + s * 2)); return [x + Math.cos(a) * g * 1.3, .034, z + Math.sin(a) * g]; }), Y); }
  M.mat(S, .97, 0, 0, TIPO.OSSO);
  // solchi di gomma: centro, raggio, da che angolo a che angolo, quanto scivola in fuori. Si stringono e spariscono ai capi
  for (const [x, z, q, a, b, d] of [[0, 0, 27, .3, 2.0, 4], [0, 0, 30, 2.5, 4.1, -5], [2, 3, 21, 4.0, 5.9, 5], [-9, 5, 8, .2, 4.6, 1.5], [12, -9, 7, 2.2, 6.1, 2], [-6, -17, 9, 1.0, 3.9, -2], [14, 13, 6, 0, 3.3, 3], [-20, 2, 11, 5.4, 7.6, 4]]) for (const s of [-.85, .85]) { const n = Math.max(6, Math.round((b - a) * (q > 15 ? 6 : 4.4))), w = i => .02 + .13 * Math.min(1, Math.sin(i / n * Math.PI) * 2); M.griglia((i, j) => { const t = i / n, e = mix(a, b, t), g = q + d * t * t + s + (.5 - j) * 2 * w(i) + .10 * Math.sin(t * 9 + q); return [x + Math.cos(e) * g, .040, z + Math.sin(e) * g]; }, n, 1, { gira: true, colore: i => V.mix(S, N, .55 * Math.min(1, Math.sin(i / n * Math.PI) * 2)) }); }
}
export const zone = { muro, tribune, ingresso, uscita, banditore, campana, tabellone, argano, fuochi, bandiere, terra };

// ------------------------------------------------------------------ blocchi solidi
const prisma = (k, x0, x1, S) => [x0, x1].flatMap(x => S.map(([z, y]) => inSettore(k, [x, y, z]))), cassa = (k, x, y, z) => prisma(k, x[0], x[1], [[z[0], y[0]], [z[1], y[0]], [z[1], y[1]], [z[0], y[1]]]);
function solidi() {
  const G = [], fine = GR.z + GR.n * GR.p;
  for (const k of Object.keys(MURO)) { const e = (SP + .02) * Math.tan(Math.PI / LATI); G.push([[ML, 0], [-ML, 0], [ML + e, SP], [-ML - e, SP]].flatMap(([x, z]) => [-1, HM].map(y => inSettore(+k, [x, y, z])))); }
  for (const [k, t] of Object.entries(SOPRA)) { t === 'bus' ? G.push(prisma(+k, -BU.x, BU.x, [[BU.z0, HM - .1], [BU.z0, BU.y + BU.h], [BU.z1, BU.y + BU.h - .2], [BU.z1, -1], [SP, -1]])) : G.push(prisma(+k, -GR.x - .1, GR.x + .1, [[GR.z - .1, HM - .1], [GR.z - .1, GR.y + .03], [GR.z + 3 * GR.p, GR.y + 3 * GR.a + .03], [fine, GR.y + 3 * GR.a + .03], [fine, -1], [SP, -1]])); if (SCALE.includes(+k)) G.push([SC.z - .5, SC.z + .5].flatMap(z => [[SC.x0, -.1], [SC.x1, SC.y], [SC.x1 + 1.5, SC.y], [SC.x1 + 1.5, SC.y - .35], [SC.x0 + .5, -.4]].map(([x, y]) => inSettore(+k, [x, y, z])))); }
  for (const s of [-1, 1]) { G.push(cassa(0, [s * 4.98, s * 5.80], [-1, 3.45], [0, 3.25]), cassa(0, [s * 5.03, s * 5.47], [3.4, GH.cima], [.35, 3.15]), tronco([s * TORRE[0], -.5, R0 + TORRE[1]], [s * TORRE[0], 5.8, R0 + TORRE[1]], 1.24, 1.12, 8)); }
  G.push(cassa(0, [-5, 5], [GH.y, GH.y + GH.h], [GH.z - .15, GH.z + .15]), cassa(10, [-5.75, 5.75], [-1, 4.8], [.12, .75]), cassa(10, [-5.05, 5.05], [-1, 4.95], [.75, 7.0]));
  G.push(cassa(5, [-2.7, 2.7], [-1, 6.1], [2.55, 5.3]), cassa(5, [-2.5, 2.5], [PB - .35, PB + .01], [1.2, 6.5]), cassa(5, [-1.15, 1.15], [PB, PB + 2.3], [1.8, 3.6]), cassa(5, [-.95, .95], [PB, PB + 1.5], [.15, 1.8]));
  G.push(cassa(13, [-.75, .75], [-1, 13], [ALB[2] - .75, ALB[2] + .75]), cassa(13, [-1.0, 2.3], [-.5, 1.95], [ALB[2] + 1.45, ALB[2] + 2.75])); for (const x of [-3.4, 3.4]) G.push(tronco(inSettore(15, [x, -.5, TB.z + 3.4]), inSettore(15, [x, TB.y + 1.6, TB.z + .3]), .12, .12, 4));
  for (const [x, z] of BIDONI) G.push(tronco([x, -.3, z], [x, .88, z], .38, .38, 6)); return G;
}
export default {
  id: 'arena', raggio: 52,
  corpo() { const M = new Modello(); for (const z of Object.values(zone)) z(M); for (let i = 0; i < M.m.length; i += 4) if (M.m[i + 3] < .1) M.m[i + 2] *= .74; return M.fine(); },
  basso: [1.2, 0],
  gusci: solidi(),
  // il bordo sulla fossa (nastro o funi), la corda sul tetto dei mezzi autobus, i corrimano delle due scale. Dietro, dove arriva la scala, resta aperto
  sponde: Object.entries(SOPRA).flatMap(([k, t]) => [...(t === 'bus' ? sponde([[-ML + .22, BU.y + BU.h, BU.z0 + .15], [ML - .22, BU.y + BU.h, BU.z0 + .15]], { h: .95 }) : sponde([[-GR.x, GR.y, .74], [GR.x, GR.y, .74]], { h: .95, giu: .2 })), ...(SCALE.includes(+k) ? [-.46, .46].flatMap(s => sponde([[SC.x0 + .3, 0, SC.z + s], [SC.x1, SC.y, SC.z + s]])) : [])].map(g => g.map(p => inSettore(+k, p)))),
  fuochi: [...BRACIERI.map(c => ({ p: FB(c), r: 1.25, l: 4.2 })), ...TORCE.map(c => ({ p: FT(c), r: .22, l: .95, notte: true })), ...BIDONI.map(([x, z]) => ({ p: [x, .86, z], r: .31, l: 1.4, notte: true })), { p: inSettore(13, V.add(CESTO, [0, .15, 0])), r: .70, l: 2.0 }, { p: inSettore(5, V.add(LUME, [0, -.05, 0])), r: .05, l: .22, notte: true }],
  segnale: inSettore(13, [0, 17.2, ALB[2]]),
};
