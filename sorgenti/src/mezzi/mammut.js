// Mammut: il pezzo più grosso del gioco, il camion della miniera a cielo aperto. La sua cabina l'ha schiacciata un masso: quello che ne resta è ancora lì sotto,
// e sopra chi viveva nella cava gli ha saldato la testa di un autobus di linea (CAB), con il rullo di tela della destinazione fermo sul capolinea.
// Davanti spinge con tre tazze della scavatrice, su due bracci scatolati con i martinetti. Nel cassone porta via i relitti passati sotto la pressa: li tira su con l'argano del pozzo.
// Chi lo segue vede la ruota di scorta appesa alla sponda con le catene e due scarichi grossi come bidoni, uno fatto di fusti e uno con un tubo da scolo dell'autostrada.
// Il giallo da cantiere è quasi tutto mangiato: comanda il ferro. Niente elettronica: aria compressa, olio, funi e catene.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota } from '../attrezzi.js';
import { ruotaMezzo } from '../pezzi.js';
import { pneumatico, bidone } from '../grandi.js';
import { caso, rum } from '../rumore.js';
import { cabinaBus, vetriCabinaBus, fiancoBus, portiera, sponda as spondaPickup, relitto, sedileDi, sedileBus, specchio, vernice } from '../recupero/carrozzeria.js';
import { guardrail, martinetto, cinghia, gancio, telo } from '../recupero/strada.js';
import { piu, botte, gobba, tieni, grafite, smorza, sabbiato, scura, lucido, bruciato, sfuma, FULIGGINE, lastra, faccette, trave, dado, dadi, cordone, catenella, fanale, pericolo, sette, rulloTela, manometro, argano, tanica, bombolone, tazza, deforma, pressa, straccio, reteCorda, cavo, paraspruzzi } from './_mammut_forma.js';

const GIALLO = [.60, .33, .024], CREMA = [.50, .42, .30], VERDE = [.12, .17, .10], ROSSO = [.28, .05, .03], BLU = [.07, .13, .18], NERO = [.018, .017, .016], FANGO = [.17, .105, .06], GRIGIO = [.20, .27, .27], GRASSO = [.020, .018, .016];
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], DIETRO = [0, 0, -1], R = 1.30, B = .42, XR = 1.90, ZA = 2.10, ZP = -2.00;
/** La testa d'autobus: origine al centro del suo pianale, sta su due putrelle perché sotto ci sono i duomi delle molle e la cabina schiacciata. Chi guida sta a sinistra, la porta è a destra e dà sulla plancia. */
const CAB = { o: [1.12, 3.58, 2.78], w: 2.20, l: 1.80, h: 1.90 }, cab = (x, y, z) => V.add(CAB.o, [x, y, z]), GUIDA = cab(.52, 1.36, -.30);
/** La ruota di scorta: centro e di quanto si appoggia alla sponda. Gli scarichi: x, z e quota della bocca */
const SCORTA = { p: [-.28, 3.74, -4.12], pende: .06 }, CAMINO = { sx: [2.10, 5.66, -3.94], dx: [-2.10, 5.34, -3.94] };
/** Sporco di anni sopra una vernice: fango verso il basso (t = 0), chiazze, sbiadita in alto. Da passare a lastra() come colore */
const sporco = (c, k = .5, seme = 0) => (s, t) => V.per(V.mix(c, FANGO, lim(k * (1.1 * (1 - t) ** 2 + .35 * rum(s * 4.1 + seme, t * 2.3 - seme)), 0, .85)), 1 + k * .35 * rum(s * 9 - seme, t * 1.7 + seme) + .10 * t);

// ------------------------------------------------------------------ telaio, ganci, sotto
function telaio(M) {
  // due longheroni a cassetta che si alzano sopra gli assali, con le ali saldate
  const zz = [3.46, 2.62, 1.45, .98, -1.02, -1.52, -2.60, -3.26], sot = [1.66, 1.97, 1.97, 1.46, 1.46, 1.97, 1.97, 2.04], sop = 2.30;
  M.due(() => {
    grafite(M, 1.25, .34); trave(M, zz.map((z, i) => [.67, (sop + sot[i]) / 2, z]), X, .25, i => sop - sot[i], .012); scura(M, 1, .3); trave(M, zz.map((z, i) => [.67, sot[i] - .012, z]), X, .36, .034, .008); trave(M, [[.67, sop + .010, 3.40], [.67, sop + .010, -3.26]], X, .36, .034, .008); dadi(M, [.80, 1.62, .55], [.80, 1.62, -.60], 3, X, .026);
    // torrette delle molle dietro: due piastre e il perno
    scura(M, 1.1, .35); for (const z of [-2.82, -2.42]) M.piastra([[.74, 2.00], [.98, 2.30], [1.24, 2.86], [1.24, 3.06], [1.12, 3.12], [.98, 3.06], [.74, 2.42]], .034, [0, 0, z], X, Y); sabbiato(M, .8); M.tubo([[1.10, 3.02, -2.90], [1.10, 3.02, -2.34]], .045, 8); dado(M, [1.10, 3.02, -2.90], DIETRO, .07, .04);
    // duomi delle molle davanti: treppiede sotto la plancia, il cappello spunta sopra
    grafite(M, 1.4, .3); for (const [x, z] of [[.60, 2.52], [.60, 1.70], [1.0, 2.46]]) M.tubo([[x, 2.30, z], [mix(x, .80, .55), 2.90, mix(z, 2.1, .55)], [.80, 3.38, 2.10]], .040, 6, { aperto: true }); sabbiato(M, .85, .3); M.tornio([[.17, -.03], [.18, .0], [.17, .03], [.09, .06], [.0003, .06]], 12, [.80, 3.42, 2.10], Y); for (let k = 0; k < 4; k++) dado(M, [.80 + Math.cos(k * 1.571) * .135, 3.45, 2.10 + Math.sin(k * 1.571) * .135], Y, .020);
    // cerniere del cassone
    scura(M, 1.1, .3); for (const x of [.50, .84]) M.piastra([[2.70, 2.28], [3.30, 2.28], [3.34, 2.60], [3.18, 3.14], [3.04, 3.24], [2.90, 3.14]], .036, [x, 0, 0], DIETRO, Y); sabbiato(M, .8); M.tubo([[.44, 3.12, -3.05], [.91, 3.12, -3.05]], .055, 10);
  });
  // traverse e trave di coda con il gancio da traino
  scura(M, .9, .3); for (const [y, z, r] of [[1.74, 1.18, .10], [1.76, -.92, .10], [2.12, 3.30, .11]]) M.tubo([[-.62, y, z], [.62, y, z]], r, 10); M.tubo([[0, 1.66, 1.2], [0, 1.52, -1.5]], .075, 8);
  M.vernice(GIALLO, .6); trave(M, [[-1.05, 2.18, -3.33], [1.05, 2.18, -3.33]], Z, .22, .46, .02); sabbiato(M, .8, .35); M.piastra([[-.24, -.20], [.24, -.20], [.24, .20], [-.24, .20]], .04, [0, 2.18, -3.455], [-1, 0, 0], Y); for (const [x, y] of [[-.18, -.14], [.18, -.14], [.18, .14], [-.18, .14]]) dado(M, [x, 2.18 + y, -3.475], DIETRO, .032);
  lucido(M, .55); M.tubo(morbida([[0, 2.20, -3.46], [0, 2.20, -3.60], [0, 2.26, -3.70], [0, 2.20, -3.79], [0, 2.09, -3.76], [0, 2.07, -3.66]], 3), t => .052 - .018 * t, 8);
  M.due(() => { M.tubo([[.72, 2.04, -3.45], [.72, 2.04, -3.62]], .035, 7); M.tubo(morbida([[.72, 2.10, -3.60], [.82, 2.04, -3.66], [.72, 1.93, -3.69], [.62, 2.04, -3.66], [.72, 2.10, -3.60]], 2), .024, 5, { aperto: true }); });
  // motore: un diesel vecchio, si vede di lato fra ruota e plancia. Nero d'olio in basso
  sfuma(M, (x, y) => sm(2.75, 2.05, y), GRASSO, { ruv: .30, met: .4 }, () => { grafite(M, 1.5, .25); M.scatola([0, 2.36, 2.22], [.40, .36, .92], .05); M.due(() => { sabbiato(M, .75, .25); M.scatola([.36, 2.80, 2.22], [.13, .10, .86], .03, ruota(0, 0, -.5)); for (let k = 0; k < 5; k++) { M.caldo([.26, .18, .13]); M.tubo([[.46, 2.70, 1.56 + k * .32], [.61, 2.65, 1.52 + k * .32], [.64, 2.52, 1.40 + k * .30]], .045, 5, { aperto: true }); } M.tubo([[.65, 2.52, 2.75], [.65, 2.50, 1.10]], .075, 8); }); });
}

// ------------------------------------------------------------------ cassone: fondo inclinato, fiancate con la pancia spinta in fuori dal carico
const COSTE = [.66, .02, -.62, -1.26, -1.90, -2.54, -3.18];
const yF = z => 2.50 + (.80 - z) * .225 + Math.max(0, -3 - z) * .30, yT = (z, s) => 4.30 - (.80 - z) * .045 - (s < 0 ? .13 * gobba(z, -1.55, .55) : .04 * gobba(z, -.3, .4));
const fianco = (s, z, t, h = 0) => { const y = mix(yF(z) + .10, yT(z, s), t); let k = 0; while (k < 5 && z < COSTE[k + 1]) k++; const q = lim((COSTE[k] - z) / (COSTE[k] - COSTE[k + 1]), 0, 1); return [2.15 + .10 * t + h + .055 * Math.sin(q * 3.1416) * Math.max(0, Math.sin(lim(t * 1.1, 0, 1) * 3.1416)) ** .7 + .03 * botte(z, y, s * 2 + 3), y, z]; };
const sponda = (x, v, h = 0) => [x, 3.24 + .90 * v, -3.56 + .10 * v - h - .022 * botte(x, v, 5) - .03 * gobba(x + .9, 0, .5) * v];
function cassone(M) {
  M.due(s => {
    const pz = (a, t) => mix(.84, mix(-3.50, -3.36, t), a), S = (z, t, h) => fianco(s, z, t, h);
    M.vernice(GIALLO, .55, .5); lastra(M, (a, t) => S(pz(a, t), t), 28, 6, { via: X, colore: sporco(GIALLO, .6, s) }); scura(M, .9, .3); lastra(M, (a, t) => S(pz(a, t), .5 + t * .5, -.05), 13, 2, { via: [-1, 0, 0] });
    // costole. A sinistra una è stata tagliata per far posto alla portiera che chiude lo squarcio, a destra una l'hanno rifatta con un trave qualunque
    COSTE.forEach((z, k) => { const rif = s < 0 && k === 1, porta = s > 0 && k === 3; if (rif) scura(M, 1.2, .4); else if (k % 3 === 1) M.vernice(GIALLO, .5); else sabbiato(M, .62, .42); for (const T of porta ? [[-.06, .08, .17], [.86, 1]] : [[-.06, .10, .42, .74, 1]]) trave(M, T.map((t, i) => [2.15 + .10 * t + (t < 0 ? 0 : .045), S(z, t)[1], z + (rif ? .05 - .025 * i : 0)]), Z, rif ? .10 : .15, i => [.05, .11, .13, .12, .10][porta && T.length === 2 ? i + 3 : i], .018, { tappi: porta, dietro: [-1, 0, 0] }); if (k % 2 && !porta) { grafite(M, 1.6); dadi(M, [2.262, S(z, .16)[1], z], [2.30, S(z, .86)[1], z], 3, X, .021); } });
    // bordo in alto ammaccato e lucidato dal carico, corrente in basso, montante d'angolo, travi sotto il fondo
    sabbiato(M, .95, .30); trave(M, [...Array(12)].map((_, i) => { const z = mix(.92, -3.40, i / 11); return [2.27 - (s < 0 ? .06 * gobba(z, -1.55, .5) : 0), yT(z, s) + .03, z]; }), X, .18, .13, .025); scura(M, 1, .3); trave(M, [.84, -1.2, -3.0, -3.50].map(z => [2.26, yF(z) + .10, z]), X, .15, .09, .015);
    grafite(M, 1.3, .35); trave(M, [[2.18, yF(-3.4) - .02, -3.48], [2.25, 4.20, -3.38]], Z, .14, .14, .02); trave(M, [[2.19, 2.52, .87], [2.27, 4.28, .87]], X, .11, .13, .016, { tappi: false }); trave(M, [[.67, yF(.7) - .06, .7], [.67, yF(-3.0) - .06, -3.0]], X, .20, .16, .015);
  });
  // a sinistra: portiera d'auto di pattuglia, tagliata e saldata sullo squarcio
  const zp = -1.24, yp = 3.30; M.con([2.225, yp, zp], ruota(0, 0, -.085), 1, () => portiera(M, 'pattuglia', { cornice: 0, nudo: true, det: .6, seme: 5, ammacca: .6 }));
  const orlo = [[-.52, .02], [-.10, -.02], [.34, .0], [.52, .03], [.545, .34], [.53, .66]]; cordone(M, orlo.map(([z, y]) => [2.262 + y * .085, yp + y - .015, zp + z]), X, .014); cordone(M, [[-.52, .02], [-.555, .35], [-.54, .66]].map(([z, y]) => [2.262 + y * .085, yp + y, zp + z]), X, .014);
  // a destra: la sponda di un pick-up imbullonata a tre costole, e più avanti uno strappo ricucito con il tondino
  M.destra(() => {
    M.con([2.345, 3.34, -1.90], ruota(0, -Math.PI / 2, -.03), 1, () => spondaPickup(M, { l: 1.46, h: .52, catene: false, det: .5, seme: 3, ammacca: .7 })); sabbiato(M, 1.2); for (const z of [-1.28, -1.90, -2.52]) for (const y of [3.42, 3.80]) dado(M, [2.385, y, z], X, .024);
    const c = k => { const t = .24 + .56 * k; return fianco(-1, -.24 - .16 * k + .02 * Math.sin(k * 11), t, .006); }; M.mat(NERO, .95, 0, 0, TIPO.GOMMA); for (let k = 0; k < 6; k++) { const a = c(k / 6), b = c((k + 1) / 6), w0 = .020 * Math.sin(k / 6 * 3) + .002, w1 = .020 * Math.sin((k + 1) / 6 * 3) + .002; M.poli([piu(a, Z, -w0), piu(b, Z, -w1), piu(b, Z, w1), piu(a, Z, w0)], X); } sabbiato(M, 1.1, .2); for (let k = 0; k < 8; k++) { const p = c((k + .5) / 8); M.tubo([[p[0] - .012, p[1] - .03, p[2] - .075], [p[0] + .014, p[1], p[2]], [p[0] - .012, p[1] + .03, p[2] + .075]], .008, 4, { aperto: true }); }
  });
  scura(M, .9, .3); for (const z of COSTE) trave(M, [[-2.16, yF(z) + .06, z], [2.16, yF(z) + .06, z]], Z, .14, .11, .012, { tappi: false }); lastra(M, (a, t) => { const z = mix(.84, -3.52, t); return [mix(-2.18, 2.18, a), yF(z) + .12, z]; }, 2, 8, { via: [0, -1, 0] });
  // testata: la parete verso la cabina
  const testa = (x, t, h = 0) => [x, mix(2.55, 4.30, t), .86 + h + .035 * botte(x, t * 1.7, 9)]; M.vernice(GIALLO, .55, .5); lastra(M, (a, t) => testa(mix(-2.22, 2.22, a), t), 16, 5, { via: Z, colore: sporco(GIALLO, .5, 7) }); scura(M, .9, .3); lastra(M, (a, t) => testa(mix(-2.2, 2.2, a), .55 + .45 * t, -.05), 10, 2, { via: DIETRO });
  sabbiato(M, .62, .42); for (const x of [-1.86, -1.24, -.62, 0, .62, 1.24, 1.86]) trave(M, [.05, .5, 1].map(t => testa(x, t, .05)), X, .13, .11, .016, { tappi: false, dietro: DIETRO }); sabbiato(M, .95, .30); trave(M, [-2.32, -1.2, -.3, .8, 2.32].map((x, i) => [x, 4.33 - [0, .03, -.02, .01, 0][i], .90]), Z, .17, .13, .025);
}

/** Sponda di dietro: a sinistra una lamiera di furgone con il 7 della flotta, a destra le strisce di pericolo. In mezzo la ruota di scorta, posata sulle forche di un muletto e legata con le catene */
function dietro(M) {
  const gonfia = (s, t) => .025 * Math.sin(s * 3.14) * Math.sin(t * 3.14), L = (x0, x1) => (s, t) => sponda(mix(x0, x1, s), t, gonfia(s, t)), alza = (p, h) => [p[0], p[1], p[2] - h];
  // lamiera di furgone: bianca, con la sua fascia rossa in basso; il 7 l'hanno dato dopo, con la mascherina
  bruciato(M, { resta: .74, seme: 4, ruggine: .5 }, () => { const f7 = L(2.10, .70), p7 = faccette(f7, 8, 6); vernice(M, 'furgone', { ruggine: .3 }); lastra(M, f7, 8, 6, { via: DIETRO, sp: .03, colore: sporco([.52, .48, .40], .34, 4) }); vernice(M, 'furgone', { due: true, ruggine: .30 }); lastra(M, (s, t) => alza(p7(mix(.045, .955, s), mix(.085, .165, t)), .003), 8, 1, { via: DIETRO }); M.mat(NERO, .75, 0, 0, TIPO.GOMMA); sette(M, (x, y) => alza(p7((.44 + x) / 1.40, .22 + y / .90), .006), .50, .62, DIETRO); });
  bruciato(M, { resta: .36, seme: 6 }, () => {
    for (const [x0, x1, n] of [[.70, -.70, 4], [-.70, -2.10, 6]]) { const f = L(x0, x1), p = faccette(f, n, 5); M.vernice(GIALLO, .4, .5); lastra(M, f, n, 5, { via: DIETRO, sp: .03, colore: sporco(GIALLO, .3, x0 * 3) }); if (x0 > 0) continue; M.mat(NERO, .8, 0, 0, TIPO.GOMMA); pericolo(M, (x, y) => alza(p(x / 1.40, y / .90), .014), 1.40, .90, .40, DIETRO, { pende: .74, righe: 5, salta: k => k === 1 }); }
    M.vernice(GIALLO, .5, .5); trave(M, [-2.16, -1.2, -.4, .6, 2.16].map(x => sponda(x, 1.03, .02)), Z, .16, .12, .02);
  });
  for (const a of [2.10, .70, -1.40, -2.10]) { sabbiato(M, .66, .4); trave(M, [0, .5, 1].map(v => sponda(a, v, .035)), X, .11, .08, .014, { tappi: false, dietro: Z }); grafite(M, 1.6); for (const v of [.12, .88]) dado(M, sponda(a, v, .075), DIETRO, .022); } scura(M, 1.1, .3); trave(M, [-2.16, 0, 2.16].map(x => sponda(x, -.03, .02)), Z, .13, .12, .02);
  // forche di un carrello elevatore, saldate alla traversa: reggono la ruota da sotto
  const [cx, cy, cz] = SCORTA.p; for (const x of [cx + .55, cx - .55]) { grafite(M, 1.7, .22); trave(M, [[x, 3.07, -3.535], [x, 2.62, -3.54], [x, 2.525, -3.60], [x, 2.512, -4.0], [x, 2.530, -4.60]], X, .145, i => [.055, .075, .080, .062, .028][i], .010); for (const g of [1, -1]) cordone(M, [[x + g * .080, 2.62, -3.50], [x + g * .080, 2.71, -3.50], [x + g * .080, 2.80, -3.50]], DIETRO, .016); lucido(M, .7); for (const y of [2.66, 2.95]) dado(M, [x, y, -3.575], DIETRO, .034); }
  // due catene in croce, dai ganci della sponda attorno alla gomma e davanti al mozzo, strette con un tenditore
  const P = (g, h) => { const a = Math.sqrt(1.345 ** 2 - h * h), k = h * SCORTA.pende; return [[cx + g * 1.36, cy + h * 1.08, -3.61], [cx + g * a, cy + h, cz + .20 + k], [cx + g * a, cy + h * .98, cz - .36 + k], [cx + g * (a - .10), cy + h * .92, cz - .485 + k], [cx + g * .62, cy + h * .50, cz - .495 + k]]; }, giro = (g, h0, h1) => [...P(g, h0), [cx, cy + .02, cz - .475], ...P(-g, h1).reverse()];
  sabbiato(M, 1.1, .16); for (const [g, a, b] of [[1, .44, -.42], [-1, .46, -.40]]) catenella(M, giro(g, a, b), .028, .30, { n: 4 }); lucido(M, .62); M.tubo([...Array(11)].map((_, k) => [cx + Math.cos(k * .6283) * .125, cy + .02 + Math.sin(k * .6283) * .125, cz - .515]), .022, 5, { aperto: true });
  const t0 = [cx + .40, cy + .19, cz - .53], t1 = [cx + .92, cy + .385, cz - .54]; M.vernice(ROSSO, .3); trave(M, [t0, V.mix(t0, t1, .5), piu(t1, [.02, .0, -.09], 1)], Z, .035, .055, .006); sabbiato(M); M.tubo([piu(t0, [-.10, -.04, .01], 1), t0], .020, 6); for (const g of [1, -1]) for (const [y, z] of [[4.20, -3.60], [3.28, -3.66]]) { grafite(M, 1.6, .25); trave(M, [[cx + g * 1.36, y + .05, z + .05], [cx + g * 1.36, y - .04, z - .01], [cx + g * 1.36, y - .01, z - .075], [cx + g * 1.36, y + .05, z - .080]], X, .050, .026, .005); }
}

/** Gli scarichi: due tubi escono dal motore, passano sopra gli assali e salgono agli spigoli. A sinistra tre fusti da 200 litri saldati uno sull'altro, a destra un tubo da scolo ondulato preso sotto l'autostrada. Fanno da silenziatore, e la bocca sta in alto lontano dalla polvere */
function scarichi(M) {
  const nero = (y0, y1, f) => sfuma(M, (x, y, z) => .20 + .80 * sm(y0, y1, y + .35 * rum(x * 3 + z * 2, y * 1.3)), [.026, .023, .021], { ruv: .85, met: .3 }, f), [xs, ys, zs] = CAMINO.sx, [xd, yd, zd] = CAMINO.dx;
  M.due(() => { M.caldo([.12, .10, .09], .6); const em = M.mm; M.mm = [.62, .55, .3, TIPO.FERRO]; M.tubo(morbida([[.66, 2.52, 1.15], [1.05, 2.52, .82], [1.33, 2.54, .45], [1.36, 2.72, -.90], [1.36, 2.98, -2.10], [1.36, 3.04, -2.75], [1.44, 3.00, -3.32], [1.66, 2.985, -3.66], [1.95, 2.97, -3.90]], 2), .098, 9, { aperto: true }); M.mm = em; });
  // sinistra: tre fusti. Ammaccati, ognuno con quello che resta del suo colore
  nero(4.55, 5.35, () => {
    const r = .288, l = .85, seg = 14, pr = [[.97, 0], [1.01, .02], [1, .05], [1, .27], [1.045, .30], [1, .33], [1, .52], [1.045, .55], [1, .58], [1, .80], [1.01, .83], [.97, .85]]; [ROSSO, BLU, CREMA].forEach((c, k) => { const y0 = 2.66 + k * l; bruciato(M, { resta: [.62, .50, .46][k], seme: 11 + k, ferro: [.125, .108, .092] }, () => { M.vernice(c, .5, .6); M.griglia((i, j) => { const a = -i / seg * 6.28318, [q, y] = pr[j], e = r * q * (1 - .13 * Math.max(0, rum(Math.cos(a) * 1.2 + k * 5, Math.sin(a) * 1.2 + y * 2 + k) - .05)); return [xs + Math.cos(a) * e, y0 + y, zs + Math.sin(a) * e]; }, seg, pr.length - 1, { chiusa: true }); }); if (k) cordone(M, [...Array(9)].map((_, i) => [xs + Math.cos(i * .7854) * r * .985, y0, zs + Math.sin(i * .7854) * r * .985]), p => [p[0] - xs, 0, p[2] - zs], .022); });
    grafite(M, 1, .2); M.tornio([[r * .97, 2.66], [.0003, 2.63]].reverse(), seg, [xs, 0, zs], Y); M.tornio([[r * .97, 5.21], [.17, 5.24]], seg, [xs, 0, zs], Y);
  });
  // destra: tubo da scolo ondulato, chiuso in cima da un cono di lamiera imbullonato
  nero(4.0, 4.95, () => { const r = .255, n = 10, seg = 12, y1 = 4.74; M.mat([.27, .25, .225], .52, .6, .42, TIPO.FERRO); M.griglia((i, j) => { const a = -i / seg * 6.28318, t = j / (n * 2), q = r + (j % 2 ? .026 : 0) - .03 * Math.max(0, rum(Math.cos(a) + 4, Math.sin(a) + t * 5)); return [xd + Math.cos(a) * q, mix(2.66, y1, t), zd + Math.sin(a) * q]; }, seg, n * 2, { chiusa: true }); scura(M, 1, .3); M.tornio([[.0003, 2.63], [r, 2.66]], seg, [xd, 0, zd], Y); M.tornio([[.325, y1 - .03], [.325, y1 + .03], [.27, y1 + .035], [.17, y1 + .20]], seg, [xd, 0, zd], Y); M.tornio([[.27, y1 - .03], [.325, y1 - .03]], seg, [xd, 0, zd], Y); grafite(M, 1.4); for (let k = 0; k < 8; k++) dado(M, [xd + Math.cos(k * .7854) * .298, y1 + .03, zd + Math.sin(k * .7854) * .298], Y, .020); });
  // bocche: metallo brunito che diventa rosso quando si dà gas, tagliate di sbieco; quella di destra ha il coperchio da trattore
  for (const [x, y1, z, y0, r] of [[xs, ys, zs, 5.20, .175], [xd, yd, zd, 4.90, .165]]) { const s = x > 0 ? 1 : -1, bocca = (a, q, t) => [x + Math.cos(a) * q, mix(y0, y1 + .10 * Math.sin(a) * (t > .9 ? 1 : 0), t), z + Math.sin(a) * q]; M.caldo([.15, .10, .085], .55); M.griglia((i, j) => bocca(-i / 13 * 6.28318, r + (j === 2 ? .008 : 0), [0, .35, 1][j]), 13, 2, { chiusa: true }); M.mat(FULIGGINE, 1, 0, 0, TIPO.GOMMA); M.griglia((i, j) => bocca(-i / 13 * 6.28318, r - .012, [.3, 1][j]), 13, 1, { chiusa: true, gira: true }); void s; }
  tieni(M, () => { grafite(M, 1.1, .3); const c = [xd, yd + .085, zd + .165], g = 1.32, P = (a, q) => piu(piu(piu(c, X, Math.cos(a) * q), [0, Math.sin(g), Math.cos(g)], -.165 * 0), [0, Math.sin(g), -Math.cos(g)], .165 + Math.sin(a) * q); M.poli([...Array(12)].map((_, k) => P(k * .5236, .180)), [0, Math.cos(g), Math.sin(g)]); M.poli([...Array(12)].map((_, k) => piu(P(k * .5236, .180), [0, Math.cos(g), Math.sin(g)], -.012)), [0, -Math.cos(g), -Math.sin(g)]); sabbiato(M, .8); M.tubo([[xd - .06, c[1], c[2] + .01], [xd + .06, c[1], c[2] + .01]], .016, 6); trave(M, [[xd, c[1] - .02, c[2] + .02], [xd, c[1] - .16, c[2] + .075]], X, .04, .02, .004); });
  // fasce imbullonate e mensole che li tengono al montante d'angolo
  for (const [x, z, r, q] of [[xs, zs, .298, [3.05, 3.98]], [xd, zd, .286, [2.98, 4.10]]]) { const s = Math.sign(x); for (const y of q) { sabbiato(M, 1.15, .25); M.tornio([[r, y - .032], [r + .014, y - .032], [r + .014, y + .032], [r, y + .032]], 14, [x, 0, z], Y); trave(M, [[x + s * .10, y, z + r - .02], [x + s * .17, y, -3.58]], Y, .062, .036, .006); dado(M, [x - s * (r + .018), y, z - .04], [-s, 0, -.2], .022); } }
}

// ------------------------------------------------------------------ carico: rottami schiacciati sotto, tre relitti passati alla pressa, due bidoni e l'argano, tutto legato
const letto = (x, z) => 3.84 + .10 * rum(x * 2.3, z * 2.3) + .05 * rum(x * 6, z * 6 + 9) - .16 * sm(1.4, 2.1, Math.abs(x)) + .10 * sm(-2.2, -3.3, z);
/** Il giro di una cinghia tesa sul carico: il filo di sopra di tutto quello che è stato disegnato dal numero "da" in poi, alla quota z, fra i due punti d'attacco */
function teso(M, da, z, a, b, largo = .16) {
  const Q = [a, b]; for (let i = da; i < M.p.length; i += 3) if (Math.abs(M.p[i + 2] - z) < largo && M.p[i] < a[0] - .05 && M.p[i] > b[0] + .05) Q.push([M.p[i], M.p[i + 1] + .022]); Q.sort((p, q) => q[0] - p[0] || q[1] - p[1]);
  const S = []; for (const p of Q) { while (S.length > 1) { const u = S[S.length - 2], v = S[S.length - 1]; if ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]) > 0) break; S.pop(); } S.push(p); }
  return S.filter((p, i) => !i || i === S.length - 1 || Math.hypot(p[0] - S[i - 1][0], p[1] - S[i - 1][1]) > .10).map(p => [p[0], p[1], z]);
}
function carico(M) {
  const r = caso(71), TINTE = [[.085, .040, .024], [.075, .072, .068], [.11, .050, .028], [.045, .040, .037], [.055, .075, .075], [.13, .035, .024], [.19, .165, .125], [.17, .105, .030], [.11, .050, .028]], T = () => TINTE[r() * TINTE.length | 0], q = [], met = c => M.mat(c, .72, .35, .5, TIPO.FERRO);
  // fondo: lamiere schiacciate, ogni faccia di un colore
  for (let i = 0; i <= 9; i++) { q.push([]); for (let j = 0; j <= 14; j++) { const b = i % 9 && j % 14 ? .8 : 0, x = mix(-2.10, 2.10, (i + (r() - .5) * b) / 9), z = mix(.78, -3.46, (j + (r() - .5) * b) / 14); q[i].push([x, letto(x, z) + (r() - .5) * .22, z]); } }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const a = q[i][j], b = q[i + 1][j], d = q[i + 1][j + 1], e = q[i][j + 1]; met(T()); if (r() < .5) { M.poli([a, b, d], Y); if (r() < .5) met(T()); M.poli([a, d, e], Y); } else { M.poli([a, b, e], Y); if (r() < .5) met(T()); M.poli([b, d, e], Y); } }
  // i relitti: taxi a sinistra, pick-up a destra, l'utilitaria in cima che guarda indietro. I loro fari sono morti: diventano vetro qualunque, se no si accenderebbero con quelli del camion
  const inizio = M.p.length, auto = (d, o, rot, op, seme, resta) => { const da = M.m.length; smorza(M, () => bruciato(M, { resta, seme: seme * 3, ruggine: .5 }, () => M.con(o, rot, 1, () => deforma(M, pressa(seme, op), () => relitto(M, d, { det: .5, seme, dritta: true, malconcia: .9, senza: op.senza }))))); for (let i = da + 3; i < M.m.length; i += 4) if (M.m[i] === TIPO.FARO || M.m[i] === TIPO.STOP) { M.m[i] = TIPO.GOMMA; for (let k = 0; k < 3; k++) M.c[(i - 3) / 4 * 3 + k] *= .4; } };
  auto('taxi', [1.08, 3.74, -1.38], ruota(.07, .02, .02), { cintura: .80, scocca: .86, tetto: .40, corta: .88, senza: ['ruote', 'portieraDx', 'cofano'] }, 3, .42);
  auto('campagna', [-1.10, 3.76, -.86], ruota(.06, -.04, -.03), { cintura: .90, scocca: .74, tetto: .28, corta: .68, senza: ['ruote', 'portieraSx', 'cofano', 'fari'] }, 4, .40);
  auto('utilitaria', [.34, 4.50, -1.62], ruota(-.06, 2.98, .08), { cintura: .80, scocca: .86, tetto: .46, corta: .98, pieghe: .7, senza: ['ruote', 'cofano'] }, 2, .46);
  // due bidoni coricati sul pick-up, contro l'utilitaria
  for (const [x, y, z, c, s, a] of [[-1.62, 5.02, -.98, ROSSO, 3, .05], [-1.00, 5.06, -1.06, BLU, 7, -.04]]) bruciato(M, { resta: .40, seme: s }, () => { M.vernice(c, .5, .6); bidone(M, [x, y, z], [a, .02, -1], .29, .88, { ammacca: .7, seme: s, base: true }); });
  // legato: due cinghie da autotreno tese da sponda a sponda, una rete di corda sul baule del taxi agganciata dietro
  for (const [z, col, dove, seme] of [[-1.90, [.16, .075, .035], .30, 1], [-.92, [.075, .070, .058], .70, 2]]) { const e = s => [s * 2.385, yT(z, s) + .10]; cinghia(M, [[2.385, yT(z, 1) - .14, z], ...teso(M, inizio, z, e(1), e(-1)), [-2.385, yT(z, -1) - .14, z]], { w: .085, det: .5, n: undefined, col, dove, seme }); }
  reteCorda(M, (u, v) => { const x = mix(2.24, .62, u), z = mix(-2.40, -3.53, v); return [x, Math.min(4.60 + .02 * rum(x * 3, z * 3), mix(4.60, 4.27, sm(-3.30, -3.50, z)), mix(4.60, 4.28, sm(1.86, 2.20, x))), z]; }, 5, 4, .032, [.095, .078, .055], 2);
  // l'argano del pozzo, su due traversine: il cavo scende al gancio della ruota di scorta, è lui che la cala a terra
  const o = [-1.32, 4.06, -2.78]; M.vernice([.085, .060, .040], .1, .95); for (const z of [-3.22, -2.34]) trave(M, [[-2.06, 4.00, z], [-.42, 4.00, z]], Z, .20, .15, .02); M.con(o, null, 1.06, () => argano(M, .78)); const c0 = [o[0], o[1] + .947 * 1.06, o[2] - .03], c1 = [-1.62, 4.56, -3.60]; sabbiato(M, .8, .2); M.tubo([c0, c1], .020, 5, { aperto: true }); M.con(c1, ruota(0, .5, 0), 1.15, () => gancio(M, { fune: 0, det: .5 }));
}

// ------------------------------------------------------------------ muso: radiatori dietro una fila di tondini, fari nella grata, scaletta
function muso(M) {
  // traversa bassa: tiene i bracci delle tazze e i paraspruzzi
  bruciato(M, { resta: .34, seme: 21 }, () => { M.vernice(GIALLO, .5, .5); trave(M, [[-2.30, 1.62, 3.50], [2.30, 1.62, 3.50]], Z, .20, .30, .025); const S = (x, y) => [2.20 - x, 1.49 + y, 3.604]; M.mat(NERO, .8, 0, 0, TIPO.GOMMA); pericolo(M, (x, y) => S(3.94 + x, y), .46, .26, .26, Z); });
  // cornice dei radiatori e, dentro, tre masse radianti prese da macchine diverse
  grafite(M, 1.5, .3); M.due(() => trave(M, [[1.44, 1.70, 3.54], [1.44, 3.10, 3.54]], X, .16, .30, .02, { tappi: false })); trave(M, [[-1.52, 3.04, 3.56], [1.52, 3.04, 3.56]], Z, .30, .16, .02);
  for (const [x0, l, m] of [[-1.36, .86, [.085, .055, .038]], [-.44, .92, [.052, .049, .045]], [.52, .84, [.105, .080, .045]]]) lastra(M, (s, t) => { const k = Math.round(s * 22); return [x0 + s * l, 1.78 + t * 1.18, 3.56 + (k % 2 ? .03 : 0) - .03 * gobba(s - .5, .1, .3) * gobba(t, .4, .4)]; }, 22, 1, { via: Z, colore: s => V.per(m, Math.round(s * 22) % 2 ? 1.7 : .25) });
  // calandra: tondini da cemento armato grossi come un pollice, piegati in dentro in alto, legati a tre piatti. Uno è saltato via, uno l'hanno raddrizzato male
  const r = caso(17); for (let k = 0; k < 19; k++) { if (k === 12) continue; const x = -1.30 + k * .1445, b = (r() - .5) * .03, g = k === 5 ? .07 : 0; k % 5 === 2 ? sabbiato(M, 1.1, .2) : sabbiato(M, .62, .35); M.tubo([[x, 1.66, 3.72], [x + b, 2.10, 3.80], [x + b + g, 2.62, 3.80 - g * .6], [x, 2.98, 3.76], [x, 3.12, 3.66]], .026, 5, { aperto: true }); }
  grafite(M, 1.7, .25); for (const [y, z] of [[1.90, 3.735], [2.52, 3.765], [2.94, 3.735]]) trave(M, [[-1.42, y, z], [1.42, y, z]], Y, .085, .018, .004); M.due(() => { for (const y of [1.90, 2.52, 2.94]) { trave(M, [[1.40, y, 3.735], [1.46, y, 3.66]], Y, .085, .02, .004); } });
  // fari tondi: due grossi da miniera dentro la gabbia, uno piccolo di un'altra macchina
  const G = [.075, .068, .060]; fanale(M, [1.80, 2.66, 3.84], [.05, -.05, 1], .235, { sbarre: true, staffa: [1.50, 2.44, 3.60], guscio: G, seg: 16 }); fanale(M, [-1.74, 2.72, 3.82], [-.03, -.05, 1], .20, { sbarre: true, staffa: [-1.48, 2.46, 3.60], guscio: [.11, .095, .075], seg: 16 }); fanale(M, [2.20, 2.42, 3.72], [.12, -.05, 1], .13, { staffa: [1.60, 2.30, 3.58], guscio: [.12, .035, .025] });
  // scaletta di destra: porta alla plancia e alla porta dell'autobus. Gli ultimi due gradini sono appesi a strisce di copertone
  sabbiato(M, .72, .3); for (const x of [-1.94, -2.30]) M.tubo(morbida([[x, 1.60, 3.72], [x, 3.10, 3.86], [x, 3.94, 3.86], [x, 4.02, 3.74], [x, 4.00, 3.54], [x, 3.24, 3.48]], 2), .026, 6, { aperto: true }); sabbiato(M, 1.35, .1); for (let k = 0; k < 5; k++) trave(M, [[-1.92, 1.86 + k * .30, 3.78 + k * .015], [-2.32, 1.86 + k * .30, 3.78 + k * .015]], Z, .10, .028, .006); for (const y of [.62, .92]) trave(M, [[-1.94, y, 3.66], [-2.30, y + .02, 3.66]], Z, .10, .03, .006); M.gomma(.05, .9); for (const x of [-1.96, -2.28]) lastra(M, (s, t) => [x + (s - .5) * .07, 1.50 - t * .94, 3.68 - .02 * t], 1, 2, { via: Z, sp: .012 });
}

/** Le tre tazze della scavatrice della cava, su un tubo portato da due bracci scatolati; due martinetti le tengono alzate */
function tazze(M) {
  const T = [[1.35, -.06, { seme: 1, manca: [3] }], [0, -.16, { seme: 4, nuovo: 1, col: GIALLO }], [-1.35, -.09, { seme: 7 }]]; bruciato(M, { resta: .40, seme: 5 }, () => { for (const [x, a, op] of T) M.con([x, 2.16, 3.89], ruota(a, 0, x ? 0 : .015), 1, () => tazza(M, 1.27, op)); });
  grafite(M, 1.5, .28); M.tubo([[-1.96, 1.76, 3.80], [1.96, 1.76, 3.80]], .095, 12); M.due(() => { grafite(M, 1.5, .28); trave(M, [[.67, 2.10, 3.30], [.67, 2.08, 3.52], [.67, 1.78, 3.84]], X, .17, i => [.34, .32, .24][i], .02); sabbiato(M, 1.1); M.tubo([[.55, 1.76, 3.80], [.79, 1.76, 3.80]], .125, 12); scura(M, 1.2, .3); for (const x of [1.30, .02]) trave(M, [[x + (x > 1 ? .19 : .17), 1.80, 3.80], [x + (x > 1 ? .19 : .17), 2.12, 3.84]], X, .07, .16, .012); });
  M.due(s => { martinetto(M, [1.44, 2.90, 3.90], [1.30, 2.12, 4.02], { r: .066, corsa: .62, det: s > 0 ? 1 : .6, asse: X, tubi: false, col: s > 0 ? [.10, .085, .065] : [.13, .032, .022] }); grafite(M, 1.5, .25); trave(M, [[1.44, 2.90, 3.60], [1.44, 2.90, 3.95]], X, .20, .17, .012); cavo(M, [[1.50, 2.80, 3.93], [1.62, 2.62, 3.90], [1.62, 2.30, 3.74], [1.48, 2.10, 3.62]], .020); });
}

// ------------------------------------------------------------------ plancia: la passerella del camion, con la ringhiera
function plancia(M) {
  scura(M, 1.25, .3); lastra(M, (a, b) => { const x = mix(-2.36, 2.36, a), z = mix(1.02, 3.74, b); return [x, 3.22 - .02 * gobba(x, -1.2, 1) * gobba(z, 2.4, 1) + .012 * botte(x, z, 6), z]; }, 14, 7, { via: Y, colore: (s, t) => V.per([.115, .080, .055], 1.0 + .45 * rum(s * 7, t * 5)) });
  // mandorlato: dove si cammina è consumato fino al ferro
  sabbiato(M, .95, .12); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = -2.16 + i * .235, z = 2.92 + j * .235, g = (i + j) % 2 ? .035 : -.035; M.poli([[x - .055, 3.243, z - g - .012], [x - .055, 3.243, z - g + .012], [x + .055, 3.243, z + g + .012], [x + .055, 3.243, z + g - .012]], Y); }
  M.due(() => { sabbiato(M, .7); M.tornio([[.29, 0], [.29, .03], [.225, .035], [.215, .010]], 14, [.80, 3.22, 2.10], Y); grafite(M, 1.5, .3); trave(M, [[2.37, 3.15, 3.78], [2.37, 3.15, 1.0]], X, .05, .16, .012); }); trave(M, [[-2.36, 3.15, 1.0], [2.36, 3.15, 1.0]], Z, .05, .16, .012);
  scura(M, .9, .3); for (const z of [1.04, 3.50]) { trave(M, [[-2.3, 3.08, z], [2.3, 3.08, z]], Z, .12, .13, .012, { tappi: false, dietro: Y }); M.due(() => trave(M, [[.72, 2.32, z], [.72, 3.06, z]], X, .16, .12, .012)); }
  lastra(M, (a, b) => [mix(-2.34, 2.34, a), 3.185, mix(1.04, 3.74, b)], 8, 4, { via: [0, -1, 0] }); M.due(() => trave(M, [[1.55, 3.12, 1.06], [1.55, 3.12, 3.72]], X, .09, .11, .01, { tappi: false, dietro: Y }));
  // fascia davanti: le strisce della miniera, quasi mangiate
  const fr = (a, t) => { const x = mix(2.36, -2.36, a); return [x, 3.04 + t * .34 - .02 * gobba(x, .9, .7), 3.80 - .06 * (x / 2.3) ** 4 + .02 * botte(x, t, 8) - .05 * gobba(x, -1.3, .6) * t]; }, p = faccette(fr, 18, 2); bruciato(M, { resta: .40, seme: 9 }, () => { M.vernice(GIALLO, .4, .5); lastra(M, fr, 18, 2, { via: Z, sp: .02 }); M.mat(NERO, .8, 0, 0, TIPO.GOMMA); pericolo(M, (x, y) => V.add(p(x / 4.72, y / .34), [0, 0, .005]), 4.72, .34, .44, Z, { salta: k => k === 6 || k === 2 || k === 9 }); });
  // putrelle che portano la cabina, sopra i duomi; in mezzo quello che resta della cabina di prima, piatta come una lattina
  grafite(M, 1.5, .3); for (const x of [.30, 1.94]) { const a = [x, 0, 1.82], b = [x, 0, 3.72]; for (const y of [3.245, 3.555]) trave(M, [piu(a, Y, y), piu(b, Y, y)], X, .20, .035, .006); trave(M, [piu(a, Y, 3.40), piu(b, Y, 3.40)], X, .03, .29, .004); } trave(M, [[.30, 3.40, 3.62], [1.94, 3.40, 3.62]], Z, .06, .22, .008);
  bruciato(M, { resta: .3, seme: 14 }, () => { M.vernice(GIALLO, .5, .5); M.con([2.16, 3.34, 2.60], ruota(0, 0, -.35), 1, () => straccio(M, .34, 1.20, 6, 5)); });
  // staffe che tengono l'autobus alle putrelle: mensole con il fazzoletto, piatti imbullonati sulla lamiera, i bulloni uno diverso dall'altro
  for (const z of [2.04, 2.74, 3.36]) { grafite(M, 1.6, .25); trave(M, [[1.95, 3.505, z], [2.25, 3.505, z]], Z, .10, .05, .008); M.piastra([[1.96, 3.26], [2.18, 3.48], [1.96, 3.48]], .016, [0, 0, z], X, Y); const largo = z < 2.5 ? .16 : .12; sabbiato(M, .95); trave(M, [[2.240, 3.485, z], [2.236, 3.63, z], [2.226, 3.79 + .04 * Math.sin(z * 9), z]], Z, largo, .012, .003, { dietro: [-1, 0, 0] }); for (const [dy, dz, r] of [[3.53, 0, .024], [3.66, -.03, .018], [3.75, .025, z > 3 ? .026 : .018]]) dado(M, [2.244 - (dy - 3.5) * .05, dy, z + dz], X, r); }
  for (const [x, w] of [[.42, .14], [1.80, .11]]) { sabbiato(M, .95); trave(M, [[x, 3.36, 3.664], [x, 3.60, 3.696], [x, 3.80, 3.678]], X, w, .012, .003, { dietro: DIETRO }); for (const y of [3.42, 3.66, 3.76]) dado(M, [x + .02 * Math.sin(y * 40), y, 3.700 - (y > 3.7 ? .012 : y < 3.5 ? .020 : 0)], Z, .020); }
}

/** Dietro la cabina: due filtri dell'aria, i serbatoi dell'aria compressa impilati con i loro manometri, un bidone d'acqua, taniche, ringhiere */
function dietroCabina(M) {
  for (const [x, z, k, h] of [[1.86, 1.40, 1.9, .82], [1.18, 1.38, 1.3, .72]]) { grafite(M, k, .3); M.tornio([[.27, 0], [.27, .16], [.255, .18], [.255, h - .18], [.27, h - .16], [.27, h - .08], [.12, h], [.12, h + .11], [.30, h + .13], [.31, h + .20], [.18, h + .27], [.0003, h + .29]], 14, [x, 3.23, z], Y); }
  // l'aria: tre bomboloni in piramide su due selle, fanno andare freni, argano e martinetti
  for (const [y, z, k, col] of [[3.55, 1.38, 1.7], [3.55, 1.92, 1.2], [4.02, 1.65, 0, ROSSO]]) bruciato(M, { resta: .42, seme: 8 }, () => { col ? M.vernice(col, .5, .55) : grafite(M, k, .3); bombolone(M, [-1.02 - y * .02, y, z], X, .265, 1.62, 11); });
  scura(M, 1.1, .3); for (const x of [-1.55, -.62]) { trave(M, [[x, 3.26, 1.12], [x, 3.26, 2.20]], X, .10, .08, .01); for (const z of [1.10, 2.20]) trave(M, [[x, 3.24, z], [x, 3.62, z + (z > 2 ? .02 : 0)]], Z, .05, .08, .008); } sabbiato(M, 1.0, .2); for (const x of [-1.50, -.66]) M.tubo(morbida([[x, 3.60, 1.09], [x, 3.92, 1.33], [x, 4.27, 1.56], [x, 4.30, 1.72], [x, 3.96, 1.99], [x, 3.60, 2.21]], 2), .018, 4, { aperto: true });
  M.mat([.24, .16, .06], .4, .9, .1, TIPO.FERRO); M.tubo(morbida([[-.24, 4.02, 1.65], [-.12, 4.05, 1.70], [-.10, 3.80, 1.86], [-.14, 3.55, 1.92], [-.24, 3.55, 1.92]], 3), .018, 5, { aperto: true }); manometro(M, [-.10, 4.16, 1.78], [.2, .15, 1], .070, .9); manometro(M, [-.13, 3.72, 1.98], [.1, .1, 1], .055, 2.1);
  // acqua e gasolio, legati alla ringhiera
  bruciato(M, { resta: .5, seme: 3 }, () => { M.vernice(BLU, .5, .6); bidone(M, [-1.98, 3.67, 1.36], Y, .29, .88, { ammacca: .6, seme: 5 }); }); for (const [x, z, g, c] of [[-2.08, 1.92, 1.5, [.13, .032, .022]], [-2.08, 2.14, 1.62, [.075, .085, .060]]]) M.con([x, 3.24, z], ruota(0, g, 0), 1, () => tanica(M, c, .35));
  // ringhiera: davanti il tubo di sempre, storto, sul fianco un guardrail su tre paletti e il corrimano
  sabbiato(M, .85, .3); const P = [[-1.86, 3.70], [-1.30, 3.70], [-.66, 3.71], [-.10, 3.70]], pie = [.02, -.03, .05, 0]; P.forEach(([x, z], i) => M.tubo([[x, 3.20, z], [x + pie[i] * .5, 3.7, z], [x + pie[i], 4.18 - Math.abs(pie[i]) * .6, z + pie[i] * .5]], .032, 6, { aperto: true })); for (const [t, h] of [[1, 4.18], [.6, 3.72]]) M.tubo(morbida(P.map(([x, z], i) => [x + pie[i] * t, h - Math.abs(pie[i]) * .6 * t, z + pie[i] * .5 * t]), 2), .030, 6);
  M.con([-2.31, 3.72, 2.42], ruota(0, Math.PI, 0), 1, () => guardrail(M, 1.92, { det: .6, seme: 5, storto: .32, taglio: true })); grafite(M, 1.7, .25); for (const z of [1.72, 2.42, 3.12]) trave(M, [[-2.25, 3.22, z], [-2.25, 4.22, z]], X, .055, .08, .008); sabbiato(M, 1.1, .15); M.tubo(morbida([[-2.25, 4.24, 1.60], [-2.25, 4.25, 2.40], [-2.26, 4.22, 3.18], [-2.27, 4.05, 3.36], [-2.28, 3.40, 3.40]], 3), .030, 6);
  M.stoffa([.22, .022, .014], .9); lastra(M, (s, t) => [-2.30 - .06 * Math.sin(t * 5 + s), 4.20 - s * .22 - .12 * t * t, 1.62 - t * .52 + .03 * Math.sin(s * 6)], 3, 5, { via: [-1, 0, 0], sp: .006, bordi: '' });
}

// ------------------------------------------------------------------ cabina: la testa d'autobus, chiusa dietro con un pezzo della sua fiancata
const BUS = { w: CAB.w, l: CAB.l, h: CAB.h, porta: 'soffietto', apri: .42, seme: 4, ammacca: .45 };
function cabina(M) {
  M.con(CAB.o, null, 1, () => {
    bruciato(M, { resta: .40, seme: 7, ruggine: .24 }, () => { smorza(M, () => cabinaBus(M, { ...BUS, display: false, fari: 'uno' })); M.con([0, 0, -.885], ruota(0, Math.PI / 2, 0), 1, () => fiancoBus(M, { n: 2, h: 1.88, passo: 1.02, interno: false, seme: 6, vetri: [1], ammacca: .5 })); });
    // il rullo della destinazione, fermo sull'ultima corsa
    M.con([0, CAB.h - .055, .90], ruota(.13, 0, 0), 1, () => rulloTela(M, 'CAPOLINEA', 1.66, .30, { cella: .042, via: .10, buio: .78 }));
    // sbarre: dietro contro il carico, davanti solo dalla parte della porta, per chi guida la strada resta libera
    grafite(M, 1.5, .25); for (const x of [-.76, -.51, -.26, .26, .51, .76]) M.tubo([[x, .78, -.935], [x, 1.60, -.935]], .016, 5, { aperto: true }); for (const y of [.80, 1.58]) trave(M, [[-.96, y, -.930], [.96, y, -.930]], Y, .05, .014, .003); for (let k = 0; k < 6; k++) { const x = -.12 - k * .145, z = y => 1.00 - .07 * y; M.tubo([[x, .76, z(.76)], [x + .01 * Math.sin(k * 5), 1.18, z(1.18) + .03], [x, 1.62, z(1.62)]], .015, 5, { aperto: true }); } for (const y of [.80, 1.20, 1.58]) trave(M, [[-.05, y, 1.03 - .07 * y], [-.90, y, 1.03 - .07 * y]], Y, .045, .014, .003);
    // portapacchi: tondino saldato, una gomma d'auto, il telo per la notte, una cassa, due taniche
    const h = CAB.h + .03; sabbiato(M, .75, .3); for (const z of [-.76, -.20, .36]) trave(M, [[-.90, h + .05, z], [.90, h + .05, z]], Z, .06, .035, .006); for (const y of [.12, .30]) M.tubo(morbida([[.92, h + y, .42], [.94, h + y, -.20], [.92, h + y, -.84], [0, h + y + .01, -.86], [-.92, h + y, -.84], [-.94, h + y, -.20], [-.92, h + y, .42]], 2), .022, 5); for (const [x, z] of [[.92, .40], [.93, -.20], [.91, -.83], [0, -.86], [-.91, -.83], [-.93, -.20], [-.92, .40]]) M.tubo([[x, h - .02, z], [x, h + .31, z]], .020, 5, { aperto: true });
    pneumatico(M, [.46, h + .20, -.26], [.05, 1, .04], .36, .12, { seg: 13 }); M.con([-.02, h + .22, -.66], ruota(0, Math.PI / 2, 0), 1, () => telo(M, 1.62, .15, { col: [.115, .092, .062], det: .5 })); M.vernice([.090, .064, .042], .1, .95); M.scatola([-.50, h + .22, -.10], [.30, .15, .24], .012, ruota(0, .1, 0)); grafite(M, 1.7); for (const x of [-.72, -.30]) trave(M, [[x, h + .22, .148], [x, h + .378, .13], [x, h + .378, -.33]], X, .05, .012, .003);
  });
  // pedana per salire alla porta dell'autobus: una lamiera striata su quattro zampe
  sabbiato(M, 1.15); trave(M, [[-.20, 3.455, 2.30], [-.20, 3.455, 3.16]], X, .34, .022, .005); grafite(M, 1.5); for (const z of [2.36, 3.10]) for (const x of [-.34, -.06]) M.tubo([[x, 3.22, z], [x, 3.45, z]], .018, 5, { aperto: true });
  bruciato(M, { resta: .3, seme: 2 }, () => M.con(cab(1.06, 1.50, .52), null, 1, () => specchio(M, 'autobus', { corto: true, seme: 2 })));
}
export const vetri = () => { const M = new Modello(); M.con(CAB.o, null, 1, () => vetriCabinaBus(M, { ...BUS, rotti: [] })); return M.fine(); };

/** Dentro: sedile molleggiato di un autocarro, quadro di un'altra macchina avvitato sul cruscotto, manometri, leve lucidate dalle mani, una lampada a olio */
function interni(M) {
  M.con(CAB.o, null, 1, () => {
    M.con([.52, .505, -.29], null, 1, () => sedileDi(M, 'autocarro', { det: .5, seme: 2 }));
    // quadro strumenti con la sua palpebra, su due staffe
    const gx = .52, py = .94, pz = .34; M.stoffa([.050, .034, .022], .75); M.griglia((i, j) => { const a = i / 12 * 3.1416, k = [.93, 1, .84, .62][j]; return [gx + Math.cos(a) * .275 * (.6 + .4 * k), py - .10 + Math.max(0, Math.sin(a)) ** .55 * .215 * k, pz + [-.04, -.06, .10, .22][j]]; }, 12, 3, { gira: true }); M.poli([[gx - .24, py - .10, pz - .03], [gx + .24, py - .10, pz - .03], [gx + .18, py - .10, pz + .22], [gx - .18, py - .10, pz + .22]], [0, -1, 0]); sabbiato(M, .7); for (const x of [-.16, .16]) trave(M, [[gx + x, py - .10, pz + .10], [gx + x, .70, .56]], X, .035, .012, .003);
    M.con([gx, py, pz], q => ruota(.45, 0, 0)(ruota(0, Math.PI, 0)(q)), 1, () => { M.gomma(.028, .6); M.scatola([0, 0, -.030], [.196, .102, .026], .006); }); grafite(M, 1.6); M.tubo([[gx, .86, .13], [gx, .12, .50]], .035, 8, { aperto: true });
    // tre manometri su un piatto di ferro: aria dei freni, olio dei martinetti, argano
    grafite(M, 1.4, .3); trave(M, [[-.30, .90, .50], [.16, .90, .50]], Y, .20, .018, .004); for (const x of [-.24, .10]) trave(M, [[x, .82, .51], [x, .66, .56]], X, .035, .012, .003); for (const [x, r, a] of [[-.21, .062, .7], [-.055, .074, 2.0], [.10, .055, 1.2]]) { manometro(M, [x, .905, .470], [0, .12, -1], r, a); M.mat([.24, .16, .06], .4, .9, .1, TIPO.FERRO); M.tubo([[x, .87, .52], [x + .02, .74, .58]], .009, 4, { aperto: true }); }
    // leve con i pomelli di due macchine diverse, pedali
    for (const [x, z, h, c, l] of [[.16, -.02, .60, [.22, .035, .02], .10], [.06, -.06, .50, [.03, .03, .03], -.05]]) { lucido(M, .7); M.tubo([[x, .05, z + .16], [x, h * .6, z + .10], [x, h, z + l * .3]], .012, 5, { aperto: true }); M.mat(c, .35, 0, 0, TIPO.GOMMA); M.tornio([[.0003, -.03], [.028, -.012], [.030, .010], [.016, .030], [.0003, .034]], 9, [x, h + .02, z + l * .3], Y); } M.gomma(.05, .9); M.scatola([.11, .10, .14], [.13, .06, .09], .03);
    for (const [x, w] of [[.40, .045], [.64, .035]]) { sabbiato(M, 1.2, .1); M.scatola([x, .20, .33], [w, .055, .008], .004, ruota(-.62, 0, 0)); grafite(M, 1.5); M.tubo([[x, .20, .34], [x, .36, .52]], .010, 5, { aperto: true }); }
    // lampada a olio appesa al cielo, spenta
    M.con([-.42, 1.44, .10], null, 1, () => { M.mat([.24, .16, .06], .4, .9, .15, TIPO.FERRO); M.tornio([[.0003, -.12], [.070, -.12], [.075, -.07], [.040, -.05]], 9, [0, 0, 0], Y); M.tornio([[.050, .07], [.060, .085], [.025, .13], [.0003, .135]], 9, [0, 0, 0], Y); M.mat([.10, .085, .06], .12, 0, 0, TIPO.GOMMA); M.tornio([[.036, -.05], [.056, .0], [.040, .07]], 9, [0, 0, 0], Y); grafite(M); M.tubo([[0, .13, 0], [.02, .24, 0], [0, .33, 0]], .006, 4, { aperto: true }); });
    M.con([-.46, .47, -.52], ruota(0, .25, 0), 1, () => sfuma(M, () => .62, [.060, .046, .034], {}, () => sedileBus(M, { det: .5, seme: 3 })));
  });
}

// ------------------------------------------------------------------ fianchi fra le ruote: serbatoio, cassetta degli attrezzi con la portiera di taxi, cilindri del ribaltabile
function fianchi(M) {
  bruciato(M, { resta: .34, seme: 12 }, () => { vernice(M, 'autocarro', { ruggine: .45 }); M.tornio([[.0003, -.62], [.36, -.62], [.45, -.58], [.48, -.50], [.48, 0], [.48, .50], [.45, .58], [.36, .62], [.0003, .62]], 20, [1.72, 1.48, .03], Z); M.vernice(VERDE, .5, .5); M.scatola([-1.80, 1.40, .03], [.40, .36, .60], .03); M.destra(() => M.con([2.205, 1.08, .03], null, 1, () => portiera(M, 'taxi', { cornice: 0, nudo: true, det: .6, seme: 2, l: 1.12, h: .62 }))); });
  sabbiato(M, .9, .3); for (const z of [-.34, .40]) { M.tornio([[.485, -.045], [.497, -.04], [.497, .04], [.485, .045]], 20, [1.72, 1.48, z], Z); trave(M, [[1.62, 1.98, z], [1.22, 2.20, z], [.80, 2.20, z]], Z, .09, .03, .006); } lucido(M, .7); M.tornio([[.075, 0], [.075, .06], [.05, .08], [.0003, .08]], 10, [1.86, 1.93, .03], V.n([.3, 1, 0]));
  // sopra la cassetta: catena da traino in un secchio, telo, taniche
  M.con([-1.92, 1.92, .03], null, 1, () => telo(M, 1.10, .15, { col: [.10, .080, .055], det: .5 })); for (const z of [.30, -.14]) M.con([-1.52, 1.77, z], ruota(0, 1.5708, 0), 1, () => tanica(M, z > 0 ? [.13, .032, .022] : [.075, .068, .055], .35));
  // come stanno su: le reggie del serbatoio e la cassetta sono imbullonate alla costola del longherone, i martinetti stanno su un perno saldato lì
  scura(M, 1.1, .3); for (const z of [-.34, .40]) { dado(M, [.90, 2.213, z], Y, .024); trave(M, [[-.80, 1.55, z], [-.80, .985, z], [-2.12, .985, z]], Z, .09, .05, .008, { tappi: false }); }
  M.due(() => { grafite(M, 1.5, .3); M.tubo([[1.06, 1.50, .42], [1.06, 2.25, -.05]], .13, 12); lucido(M, .8); M.tubo([[1.06, 2.20, -.02], [1.06, 2.70, -.33]], .085, 10);  sabbiato(M, .9); M.tubo([[.80, 1.53, .40], [1.10, 1.53, .40]], .052, 7, { aperto: true }); });
}

// ------------------------------------------------------------------ coda: traversa con due stop tondi in gabbia, montanti agli spigoli
function coda(M) {
  bruciato(M, { resta: .34, seme: 31 }, () => { M.vernice(GIALLO, .5, .5); trave(M, [[-2.30, 2.70, -3.44], [2.30, 2.70, -3.44]], Z, .10, .20, .015); M.mat(NERO, .8, 0, 0, TIPO.GOMMA); const S = (x, y) => [2.24 - x, 2.605 + y, -3.494]; pericolo(M, (x, y) => S(3.60 + x, y), .88, .19, .24, DIETRO, { salta: k => k === 1 }); });
  M.due(() => { scura(M, 1.1, .3); trave(M, [0, .28, .72, 1].map(t => [.95 + .05 * t, 2.36 + .30 * t, -3.37 - .05 * t]), X, .12, .10, .01, { tappi: false }); grafite(M, 1.5, .28); trave(M, [[2.27, 2.62, -3.54], [2.27, 4.26, -3.54]], X, .15, .10, .014); });
  M.due(s => { grafite(M, 1.6, .25); trave(M, [[1.28, 2.36, -3.42], [1.28, 2.36, -3.60]], X, .34, .05, .008); trave(M, [[1.28, 2.60, -3.47], [1.28, 2.34, -3.47]], X, .34, .04, .008); fanale(M, [1.36, 2.49, -3.60], DIETRO, .098, { stop: true, sbarre: true, guscio: [.075, .068, .06], seg: 12 }); if (s > 0) fanale(M, [1.16, 2.47, -3.58], DIETRO, .066, { stop: true, guscio: [.12, .10, .08], seg: 10 }); });
}

/** Paraspruzzi: strisce di copertone e catene, solo dove le ruote tirano i sassi */
function schizzi(M) {
  M.due(s => paraspruzzi(M, [1.52, 2.60, -3.455], [2.30, 2.60, -3.455], DIETRO, 1.12, { seme: s > 0 ? 2 : 5, passo: .195, catene: 2, manca: s > 0 ? [] : [2] }));
  paraspruzzi(M, [-1.30, 1.50, 3.44], [1.30, 1.50, 3.44], Z, .78, { seme: 9, passo: .27, catene: 3 });
}

/** Tubi dell'olio e dell'aria: dai bomboloni alla cabina e lungo il bordo del cassone fino all'argano */
function tubi(M) {
  const bordo = z => [-2.385, yT(z, -1) + .085, z];
  cavo(M, [[-1.95, 4.02, 1.65], [-2.16, 4.00, 1.40], [-2.34, 4.10, 1.06], [-2.37, 4.36, .90], bordo(.40), [-2.40, 4.26, -.40], bordo(-1.30), [-2.38, 4.12, -2.00], [-2.16, 4.24, -2.40], [-1.96, 4.26, -2.60]], .026, [.030, .028, .026], 3); sabbiato(M, 1.1); for (const z of [.40, -1.30]) { const c = bordo(z); trave(M, [[c[0] - .020, c[1] - .06, z], [c[0] - .036, c[1], z], [c[0] + .01, c[1] + .036, z]], Z, .05, .010, .002); }
  cavo(M, [[-.16, 3.55, 1.92], [.02, 3.34, 1.96], [.10, 3.30, 2.10], [.12, 3.60, 2.06]], .018);
}

const cotto = (f, resta, seme) => M => bruciato(M, { resta, seme }, () => f(M));
export const ZONE = { telaio: cotto(telaio, .30, 1), cassone: cotto(cassone, .35, 2), dietro, scarichi, carico, muso, tazze, plancia, dietroCabina, cabina, interni, fianchi, coda, schizzi, tubi };

// ------------------------------------------------------------------ parti che seguono la ruota: tamburo del freno e riduttore, visti da dentro
function mozzo(sterza) { const M = new Modello(); scura(M, 1.1, .3); M.tornio([[.0003, -.50], [.20, -.50], [.24, -.46], [.26, -.40], [.44, -.38], [.47, -.34], [.47, -.10], [.0003, -.08]], 20, [0, 0, 0], X); sabbiato(M, .9); for (let k = 0; k < 10; k++) { const a = k * .6283; dado(M, [-.392, Math.cos(a) * .35, Math.sin(a) * .35], [-1, 0, 0], .028); } if (sterza) { grafite(M, 1.5); trave(M, [[-.44, -.12, -.10], [-.50, -.12, -.46]], Y, .12, .08, .012); } return M.fine(); }
const FERRO = [.105, .094, .080], MOLLA = [.150, .034, .022], CERCHIO = { r: R, b: B, cerchio: .68, seg: 56, disegno: 'frecce', n: 18, alt: .105, fori: 7, dentro: .42, dadi: 8 };

export default {
  id: 'mammut', nome: 'Mammut',
  P: {
    massa: 24000, inerzia: [160000, 165000, 72000], baricentro: [0, 1.66, 0], aereo: { cxA: 9 },
    // barre molli e molle da 1 Hz: la cassa si corica in curva, le ruote seguono le buche ognuna per conto suo
    assi: [
      { z: ZA, x: XR, r: R, largo: B, inerzia: 1000, sterza: 1, trazione: .4, freno: 60000, molla: 230000, compr: 30000, estens: 46000, barra: 32000, finecorsa: 3600000, aderenza: 1, attacco: 1.90, su: .45, giu: .40 },
      { z: ZP, x: XR, r: R, largo: B, inerzia: 1000, sterza: 0, trazione: .6, freno: 45000, molla: 230000, compr: 30000, estens: 46000, barra: 26000, finecorsa: 3600000, aderenza: 1.05, attacco: 1.90, su: .45, giu: .40 },
    ],
    ruota: { rilassamento: .6, sensibilitaCarico: .09 },
    motore: { coppia: [[500, 9000], [900, 12800], [1200, 14000], [1500, 13200], [1800, 11000], [2100, 8000]], minimo: 560, limite: 2100, inerzia: 30, attrito: [450, .5] },
    // il rendimento basso è il grosso dei suoi difetti: riduttori ai mozzi e convertitore che slitta, metà della forza se ne va in calore
    cambio: { rapporti: [2.9, 1.95, 1.45, 1.18, 1], retro: -3.0, finale: 10.8, rendimento: .57, tempoCambiata: .75, attesaMinima: 1.0, salita: [1300, 1950], scalata: [800, 1250], convertitore: { capacita: .75, moltiplica: 1.6, blocco: 14 }, differenziale: { precarico: 4500, rigidezza: 3200, massimo: 45000 } },
    freni: { stazionamento: 40000, accompagna: 14000 }, sterzo: { angoloMax: 30, margine: 1.12, andata: 2.4, andataVeloce: 1.7, ritorno: 3.6, autoallineamento: .5 },
    aiuto: { imbardata: 270000, tagliaGas: .62, slipMax: 2.6, massimo: 340000 },
    // i paraspruzzi dietro le ruote: solidi solo per chi cammina, in guida sono gomma che si piega
    pieni: [1, -1].map(s => [1.50, 2.32].flatMap(x => [1.40, 2.55].flatMap(y => [-3.57, -3.45].map(z => [s * x, y, z])))),
    // sotto la pancia, i fianchi fra le ruote, le tazze davanti, tutto quello che sta sopra le ruote con la cabina, la ruota di scorta
    gusci: [
      [[.70, 1.45, .95], [.70, 1.45, -1.0], [.70, 1.98, 3.45], [.70, 2.0, -3.45], [.88, 2.5, 3.45], [.88, 2.8, -3.45], [.88, 2.3, .95]],
      [[2.22, 1.05, .62], [2.22, 1.05, -.58], [.8, 1.02, .62], [.8, 1.02, -.58], [2.22, 2.5, .62], [2.22, 2.5, -.58]],
      [[2.30, 1.46, 3.48], [2.30, 3.2, 3.48], [1.98, 1.42, 4.02], [1.98, 1.28, 4.70], [1.98, 1.34, 5.14], [1.98, 2.22, 3.95], [1.98, 2.20, 4.46], [2.30, 3.2, 3.82], [2.30, 1.46, 3.70]],
      [[2.36, 2.52, .85], [2.36, 3.12, 3.78], [2.36, 3.35, -3.5], [2.36, 4.3, .9], [2.36, 4.9, -4.20], [2.30, 2.9, -4.20], [2.22, 5.46, 1.9], [2.22, 5.40, 3.55], [2.26, 3.6, 3.74]],
      [[1.0, 2.6, -3.7], [1.0, 2.6, -4.5], [1.36, 3.7, -4.55], [1.36, 3.7, -3.7], [.9, 4.9, -4.45], [.9, 4.9, -3.7]],
    ],
  },
  corpo() { const M = new Modello(); for (const f of Object.values(ZONE)) f(M); return M.fine(); },
  vetri,
  ruote: [() => ruotaMezzo({ ...CERCHIO, metallo: [.115, .100, .084], ruggine: .30, seme: 5 }), () => ruotaMezzo({ ...CERCHIO, metallo: [.150, .134, .114], ruggine: .26, seme: 9 })],
  mozzi: [() => mozzo(true), () => mozzo(false)],
  sosp: [
    { t: 'ponte', asse: 0, r: .14, diff: .30, dentro: .30 }, { t: 'ponte', asse: 1, r: .17, diff: .44, dentro: .30 },
    { t: 'coil', asse: 0, su: [.80, 3.40, 2.10], giu: [-.82, .10, 0], r: .085, molla: .165, giri: 8, filo: .027, col: FERRO, colMolla: MOLLA, da: .05, a: .95 },
    { t: 'coil', asse: 1, su: [1.10, 3.02, -2.62], giu: [-.72, .12, -.42], r: .10, molla: .19, giri: 6, filo: .032, col: FERRO, colMolla: MOLLA, da: .08, a: .95 },
    { t: 'ammo', asse: 1, su: [.48, 2.42, -3.10], giu: [-.95, .06, -.16], r: .075, col: FERRO },
    { t: 'braccio', asse: 0, su: [.72, 1.62, .55], giu: [-.92, -.10, -.18], r: .075, col: FERRO, scatolato: 1.7 },
    { t: 'braccio', asse: 1, su: [.74, 1.62, -.55], giu: [-.64, -.12, .20], r: .085, col: FERRO, scatolato: 1.7 },
  ],
  volante: { p: V.add(GUIDA, [0, -.44, .35]), inc: 1.05, s: 1.2 }, strumenti: { p: V.add(GUIDA, [0, -.42, .64]), inc: .45, s: 1.24, max: 120, giri: 2.5 }, tergi: { x: [CAB.o[0] + .44, CAB.o[0] - .44], y: CAB.o[1] + .79, r: .72, z: 3.3 },
  cintura: CAB.o[1] + .82, basso: [1.9, .7],
  vista: { dist: 14, alt: 6.6, mira: 2.5, dentro: GUIDA, inc: .07, siede: { piedi: [GUIDA[1] - 1.08, GUIDA[2] + .68], schiena: .10 } },
  ombra: [1.35, 3.0, 1.2, .82],
  scorte: [{ p: SCORTA.p, rot: [SCORTA.pende, Math.PI / 2, 0], asse: 1, s: 1 }],
  fumo: [{ p: piu(CAMINO.sx, Y, .10), col: [.035, .032, .03], quanto: 1.6, r: .26 }, { p: piu(CAMINO.dx, Y, .10), col: [.035, .032, .03], quanto: 1.6, r: .26 }],
  fiamme: [{ p: piu(CAMINO.sx, Y, -.06), d: [.02, 1, -.12], r: .20, l: 1.9, quando: 'cambio' }, { p: piu(CAMINO.dx, Y, -.06), d: [-.02, 1, -.12], r: .19, l: 1.7, quando: 'cambio' }, { p: piu(CAMINO.sx, Y, -.06), d: [0, 1, -.10], r: .15, l: .85, quando: 'gas' }, { p: piu(CAMINO.dx, Y, -.06), d: [0, 1, -.10], r: .14, l: .75, quando: 'gas' }],
  prove: { t60: [5.5, 9], vmax: [80, 100], pendenza: 20, gradino: 1.0 },
};
