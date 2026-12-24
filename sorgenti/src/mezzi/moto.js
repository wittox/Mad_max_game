// CALABRONE. La vecchia moto della pattuglia dell'autostrada, un grosso bicilindrico, trovata sotto il viadotto spezzato e rimessa in vita da chi corre fra le rovine. Leggera, alta, cattiva.
// Da dove viene: telaio, serbatoio, sirena a manovella e quel che resta del blu sono della pattuglia. La forcella lunga, con molle e soffietti, è di una moto da cantiere; la lamiera davanti al faro
// è un cartello di stop tagliato attorno alla lampada; la sella è cuoio cucito sull'imbottitura di un autobus; la targa è un altro pezzo di cartello. Due canne lunghe a destra, due taniche ai fianchi:
// acqua (chiara) a sinistra e benzina (rossa) a destra, sotto le canne ma dietro lo scudo. Coperta, corda, attrezzi: chi va in moto dorme dove capita.
import { P } from './_moto_fisica.js';
import { Modello, TIPO, V, mix, sm, morbida, ruota, versoY, rum, foglio, telo, quadrante, sirena, GRAFITE, BRUNO, CUOIO, TELA, grafite, ferro, sabbiato, lucido, ottone, gomma, macchie, dipingi, nudo, isole, sagoma, piega, fitta, piatto, lamiera, tornito, dado, rivetto, fascia, striscia, cordone, orecchie, fazzoletto, flessibile, faretto, fianco, X, Y, Z, GIRO, s_, BLU, PANNA, ROSSO, solido, RA, ZA, ZP, INC, PERNO, STERZO, ruotaRaggi, bicilindrico, scarichi, BOCCHE, DC, serbatoio, sella, catena } from './_moto_forma.js';
import { numero } from '../recupero/carrozzeria.js';

const ASSE = STERZO(Y), AV = STERZO(Z), S = (x, l, w) => V.add(V.add([x, PERNO[1], PERNO[2]], ASSE, l), AV, w); // punto della forcella: l lungo l'asse di sterzo, w in avanti
const BRACCIO = [.145, .385, -.30], MOLLA = [.145, .770, -.395];
const tubi = (M, L, r, seg = 7) => { for (const p of L) M.tubo(fitta(p, .13), r, seg); };

// ------------------------------------------------------------------ telaio
function telaio(M) {
  dipingi(M, isole(BLU, { t: .16, f: 6, s: 14, rug: .08 }), () => {
    grafite(M, .10, 1.15); M.tubo([S(0, -.045, 0), S(0, .100, 0)], .031, 12); tornito(M, [[.031, -.05], [.036, -.049], [.036, -.036], [.031, -.035]], 12, PERNO, ASSE); tornito(M, [[.031, .090], [.036, .091], [.036, .104], [.031, .105]], 12, PERNO, ASSE);
    tubi(M, [piega([S(0, .06, -.02), [0, .905, .33], [0, .775, .05], [0, .765, -.06]], .10, 4)], .022);
    M.due(() => { tubi(M, [piega([S(.018, -.02, .0), [.062, .62, .435], [.108, .235, .375], [.112, .195, .28], [.112, .200, -.24], [.112, .27, -.33], [.108, .50, -.325], [.098, .775, -.18], [.030, .80, -.04]], .09, 3)], .0155);
      tubi(M, [piega([[.030, .80, -.03], [.092, .782, -.12], [.097, .795, -.45], [.100, .850, -.71], [.100, .872, -.90], [.082, .876, -.975], [0, .876, -.985]], .07, 3), [[.110, .47, -.335], [.099, .845, -.69]]], .0130, 7); });
    M.tubo([[-.108, .44, -.33], [.108, .44, -.33]], .013, 6); M.tubo([[-.097, .795, -.45], [.097, .795, -.45]], .010, 6); M.tubo([[-.112, .195, .22], [.112, .195, .22]], .012, 6);
  });
  // rinforzi saldati: fazzoletti al cannotto, piatti al perno del forcellone, manicotti dove il tubo si era spezzato
  sabbiato(M, .22, .9); fazzoletto(M, [0, .862, .492], [0, .895, .36], [0, .775, .463], .006, .013); M.due(() => { fazzoletto(M, [.044, .715, .456], [.022, .862, .488], [.012, .882, .335], .005, .012); cordone(M, [.099, .835, -.665], V.n([-.01, .375, -.355]), .0135, .007); cordone(M, [.110, .485, -.33], V.n([-.01, .375, -.355]), .0135, .007); cordone(M, [.092, .782, -.12], V.n([0, 1, -.4]), .014, .007); });
  cordone(M, S(0, .055, -.03), V.n([0, -.25, -1]), .023, .008); cordone(M, S(.018, -.02, .0), V.n([.2, -1, -.1]), .017); cordone(M, S(-.018, -.02, .0), V.n([-.2, -1, -.1]), .017);
  sabbiato(M, .3, .85); { const a = [-.090, .42, .409], d = V.n([-.046, -.385, -.06]); tornito(M, [[.016, -.05], [.021, -.048], [.021, .048], [.016, .05]], 9, a, d); cordone(M, V.add(a, d, -.05), d, .017, .007); cordone(M, V.add(a, d, .05), d, .017, .007); }
  dipingi(M, nudo, () => { sabbiato(M, .25, .75); const C = [[.545, -.255], [.500, -.232], [.300, -.235], [.215, -.262], [.225, -.315], [.340, -.350], [.520, -.350]]; for (const x of [.125, -.121]) fianco(M, C, x, .007, [Array.from({ length: 6 }, (_, k) => [.475 + Math.cos(k * 1.047) * .017, -.300 + Math.sin(k * 1.047) * .017]), Array.from({ length: 6 }, (_, k) => [.275 + Math.cos(k * 1.047) * .014, -.290 + Math.sin(k * 1.047) * .014])]); });
  sabbiato(M, .1, 1.2); M.due(() => { dado(M, [.162, .385, -.30], X, .015); dado(M, [.129, .525, -.27], X, .008); dado(M, [.129, .235, -.275], X, .008); orecchie(M, MOLLA, X, V.n([-.05, .3, .1]), { w: .030, h: .012, l: .030 }); });
  ferro(M, .2, .9); M.tubo([[-.150, .385, -.30], [.150, .385, -.30]], .014, 8); M.tubo([[-.150, .782, -.392], [.150, .782, -.392]], .010, 6);
  // paramotore di tubi, e la lamiera sotto la coppa, tagliata da un cartello
  dipingi(M, isole(PANNA, { t: .26, f: 8, s: 2, rug: .2 }), () => { sabbiato(M, .18, .75); M.due(() => M.tubo(fitta(piega([[.070, .600, .430], [.180, .600, .385], [.262, .520, .325], [.266, .370, .265], [.205, .262, .220], [.110, .215, .200]], .07, 3), .14), .0145, 7)); });
  ferro(M, .15, 1.8); M.destra(() => M.tubo([[.255, .505, .330], [.268, .43, .292], [.267, .37, .266]], .0151, 8, { aperto: true })); M.due(() => { cordone(M, [.112, .216, .200], V.n([1, .3, .1]), .015, .007); });
  dipingi(M, (p, c, r) => { const k = Math.abs(p[0] + p[2] * .9 + 2) % .15 < .075; return [V.mix(V.mix(c, BRUNO, .5), k ? [.175, .095, .022] : [.02, .019, .018], .7 * sm(-.1, .15, macchie(p, 8, 5))), r]; }, () => { sabbiato(M, .25, .9); lamiera(M, (u, v) => { const z = mix(.405, -.16, v), k = sm(.26, .42, z); return [mix(-1, 1, u) * (.118 - .030 * k), .170 + .004 * rum(u * 5, z * 9) + .125 * k ** 1.5 + .016 * (2 * u - 1) ** 2, z]; }, 6, 9, .004, { gira: false, dentro: () => ferro(M, .35) }); });
  // pedane con la gomma a tacche, e quella del passeggero
  ferro(M, .2, 1.2); M.due(() => { M.tubo(piega([[.112, .285, -.08], [.150, .285, -.085], [.178, .345, -.10], [.205, .346, -.10]], .02, 2), .011, 7); gomma(M); M.tubo(s_(.190, .300, 11).map(x => [x, .347, -.10]), t => Math.round(t * 11) % 2 ? .0175 : .0140, 7); ferro(M, .15, 1.8); tornito(M, [[.0004, 0], [.017, 0], [.017, .005], [.0004, .006]], 9, [.300, .347, -.10], X); ferro(M, .2, 1.2); });
  M.tubo(piega([[-.112, .30, -.05], [-.182, .300, -.05], [-.186, .335, .045], [-.215, .338, .050]], .02, 2), .0065, 5); piatto(M, [-.182, .340, .052], [-.225, .340, .052], .020, .004, Y);
  // cavalletto laterale, chiuso lungo il telaio
  ferro(M, .22, 1.1); M.tubo(piega([[.135, .225, .06], [.150, .205, .02], [.156, .212, -.25], [.172, .205, -.285]], .03, 3), .0105, 7); piatto(M, [.150, .200, -.282], [.205, .200, -.300], .024, .004, Y); fianco(M, [[.195, .035], [.255, .035], [.245, .085], [.200, .080]], .130, .008); dado(M, [.142, .225, .06], X, .011); sabbiato(M, .2); M.tubo(s_(0, 1, 28).map(t => { const a = t * GIRO * 7; return V.add([.140 + Math.cos(a) * .006, .222 + Math.sin(a) * .006, 0], Z, mix(.045, -.09, t)); }), .0016, 3, { aperto: true });
}
/** Quello che sta sotto la sella: serbatoio dell'olio, cassetta della batteria a secco con i suoi morsetti, tubi */
function fianchi(M) {
  dipingi(M, isole(PANNA, { t: .12, f: 8, s: 6, rug: .2 }), () => { ferro(M, .2, 1.1); tornito(M, [[.0004, -.105], [.030, -.102], [.052, -.086], [.056, -.07], [.056, .05], [.050, .066], [.030, .078], [.022, .080]], 14, [.080, .635, -.212], Y); }); ottone(M); tornito(M, [[.024, .078], [.024, .096], [.018, .100], [.0004, .100]], 10, [.080, .635, -.212], Y); M.stoffa(CUOIO, .65); striscia(M, s_(-1.7, 1.75, 9).map(a => [.080 + Math.cos(a) * .0575, .640, -.212 - Math.sin(a) * .0575]), .022, s_(-1.7, 1.75, 9).map(a => [Math.cos(a), 0, -Math.sin(a)]), .003);
  flessibile(M, [[.080, .535, -.212], [.090, .50, -.200], [.105, .475, -.12], [.100, .455, -.06]], .0065, 3, 5); flessibile(M, [[.050, .545, -.225], [.060, .50, -.232], [.075, .47, -.19]], .0065, 3, 5);
  ferro(M, .3, 1.1); M.scatola([-.068, .665, -.225], [.040, .070, .055], .008); M.stoffa(CUOIO, .7); striscia(M, [[-.112, .60, -.225], [-.112, .735, -.225], [-.105, .741, -.225], [-.028, .741, -.225]], .024, [[-1, 0, 0], [-1, .3, 0], [-.3, 1, 0], [0, 1, 0]], .003); M.gomma(.02, .6); M.tubo(morbida([[-.05, .735, -.20], [-.06, .765, -.12], [-.05, .77, .02], [-.045, .82, .30]], 3), .006, 5, { aperto: true });
  // sirena a manovella della pattuglia, sul paramotore a sinistra; bobina con i cavi delle candele
  M.con([.158, .607, .352], ruota(-.10, .12, 0), .50, () => sirena(M, 1, V.per(BLU, .8))); ferro(M, .2, 1.2); piatto(M, [.105, .608, .372], [.215, .608, .335], .020, .004, Y); gomma(M); M.tubo([[-.028, .772, .085], [-.028, .772, .165]], .020, 9);
}
/** Coda: parafango corto, portapacchi, coperta, fanale, targa */
function coda(M) {
  const arco = (g, x, r = .374) => { const a = g; return [x, .465 + Math.sin(a) * r, ZP - Math.cos(a) * r]; };
  dipingi(M, (p, c, r) => { const n = macchie(p, 5, 8) + .12 * sm(.05, 0, Math.abs(p[0])), v = sm(.02, .13, n); return [V.mix(V.mix(c, BRUNO, sm(-.2, .4, macchie(p, 4, 2))), Math.abs(p[0]) < .022 ? PANNA : BLU, v * .9), .18 + .35 * Math.exp(-(((n - .07) / .06) ** 2))]; }, () => { grafite(M, .2, 1.1); lamiera(M, (u, v) => { const x = mix(-1, 1, u), g = mix(.60, 2.42, v), k = Math.abs(x); return arco(g, x * .086, .392 - .018 * k ** 3 + .003 * rum(x * 4, g * 4)); }, 8, 15, .003, { gira: true, dentro: () => ferro(M, .45, .8), filo: .0045, lati: ['v0', 'u0', 'u1'] }); });
  // portapacchi di tondino sopra il parafango
  sabbiato(M, .2, .7); M.due(() => { M.tubo(piega([[.100, .862, -.66], [.118, .880, -.70], [.122, .884, -.97], [.0, .884, -1.0]], .04, 3), .0075, 6); M.tubo([[.050, .885, -.69], [.050, .885, -.995]], .006, 5); }); for (const z of [-.70, -.83]) M.tubo([[-.120, .884, z], [.120, .884, z]], .006, 5);
  // coperta arrotolata e legata di traverso con due cinghie di cuoio
  const B = [.030, .962, -.830]; M.con(B, ruota(0, Math.PI / 2, 0), 1, () => { const i0 = M.c.length; telo(M, .43, .078, { col: [.120, .085, .055], seme: 4, corde: 2, lembo: false, det: 1 }); for (let i = i0; i < M.c.length; i += 3) if (M.c[i] > .25) for (let q = 0; q < 3; q++) M.c[i + q] *= .36; }); M.stoffa([.115, .030, .020], .95); for (const x of [-.055, .115]) M.tornio([[.080, x - .010], [.0815, x - .008], [.0815, x + .008], [.080, x + .010]], 16, [0, B[1], B[2]], X);
  for (const x of [-.030, .085]) { M.stoffa(CUOIO, .6); const P = s_(-1.45, 4.55, 16).map(a => [x, B[1] - .002 + Math.sin(a) * .0835, B[2] + Math.cos(a) * .0865]); striscia(M, P, .024, P.map(p => V.n(V.sub(p, [x, B[1], B[2]]))), .004); ottone(M); M.tubo([[x - .017, B[1] + .025, B[2] - .0905], [x + .017, B[1] + .025, B[2] - .0905], [x + .017, B[1] + .060, B[2] - .076], [x - .017, B[1] + .060, B[2] - .076], [x - .017, B[1] + .025, B[2] - .0905]], .003, 4, { aperto: true }); }
  // attrezzi arrotolati nel cuoio, infilati fra coperta e sella: spuntano le chiavi
  M.con([.02, .925, -.712], ruota(0, 0, .04), 1, () => { M.stoffa([.075, .045, .028], .7); M.tornio([[.0004, -.13], [.022, -.13], [.031, -.122], [.033, -.05], [.030, -.04], [.034, .03], [.030, .05], [.032, .122], [.022, .13], [.0004, .13]], 11, [0, 0, 0], X); M.stoffa(TELA, .9); for (const x of [-.045, .045]) M.tornio([[.0325, x - .006], [.0345, x], [.0325, x + .006]], 9, [0, 0, 0], X); ferro(M, .1, 2.6); piatto(M, [.12, .006, .006], [.190, .012, .006], .008, .003, Z); M.con([.200, .013, .006], ruota(Math.PI / 2, 0, 0), 1, () => M.piastra(Array.from({ length: 13 }, (_, k) => { const a = .55 + k / 12 * 5.18; return [Math.cos(a) * .019, Math.sin(a) * .019]; }).concat([[.004, -.007], [-.003, 0], [.004, .007]]), .006, [0, 0, 0], X, Y)); M.tubo([[.12, -.010, -.008], [.175, -.014, -.008]], .0035, 5); M.stoffa([.11, .055, .02], .5); M.tubo([[-.12, .004, .004], [-.180, .010, .004]], .0095, 6); });
  // fanale rosso unico, dal retro di un camion, con la sua visiera
  const F = [0, .842, -1.062], N = V.n([0, .06, -1]); ferro(M, .2, 1.2); for (const x of [-.03, .03]) piatto(M, [x, .872, -.985], [x, .845, -1.035], .008, .004, X); dipingi(M, nudo, () => { grafite(M, .2, 1.2); tornito(M, [[.0004, -.050], [.026, -.047], [.044, -.022], [.047, 0]], 16, F, N); }); lucido(M, .6); tornito(M, [[.047, -.006], [.051, -.004], [.051, .008], [.043, .010], [.041, .004]], 16, F, N); M.mat([.20, .008, .006], .2, .1, 0, TIPO.STOP); M.tornio([[.042, .002], [.036, .010], [.018, .017], [.0004, .018]], 16, F, N); ferro(M, .25); M.tubo([V.add(F, [-.046, 0, -.004]), V.add(F, [0, 0, -.026]), V.add(F, [.046, 0, -.004])], .0025, 4, { aperto: true });
  // targa: un rettangolo di cartello, con il numero a mano
  const q = (u, w) => [-u, .742 - w * .985, -1.098 - w * -.17 + .004 * rum(u * 14, w * 14)], NT = V.n([0, .17, -1]); dipingi(M, (p, c, r) => { const o = Math.max(Math.abs(p[0]) / .105, Math.abs(p[1] - .742) / .068), n = macchie(p, 11, 7); return [V.mix(V.mix(c, BRUNO, .6), o > .84 ? ROSSO : V.per(PANNA, 1.15), sm(-.24, -.08, n)), .16 + .2 * sm(-.06, -.16, n)]; }, () => { sabbiato(M, .2, .8); lamiera(M, (u, v) => q(mix(-.105, .105, u), mix(-.068, .068, v)), 12, 8, .003, { gira: false, dentro: () => ferro(M, .3), buco: (i, j) => i === 11 && j === 7 }); });
  numero(M, (u, w) => q(u, w), '14', 0, .002, .084, NT, [.030, .026, .023]); sabbiato(M, .1, 1.3); for (const x of [-.080, .080]) dado(M, V.add(q(x, -.052), NT, .002), NT, .007); ferro(M, .25, 1.2); M.due(() => M.tubo(piega([[.060, .878, -.975], [.062, .842, -1.030], [.060, .70, -1.080]], .03, 2), .0065, 5));
}
/** Tanica da dieci litri: fianchi con la croce stampata, spalle inclinate, tre maniglie, tappo a leva */
function tanica(M, c, col) {
  const giro = (w, d, y, z = 0) => [[1, .72], [.72, 1], [-.72, 1], [-1, .72], [-1, -.72], [-.72, -1], [.72, -1], [1, -.72]].map(([a, b], k) => V.add(c, [a * w + (k % 2 ? 0 : 0), y, Math.sign(b) * (d - (Math.abs(b) < 1 ? .022 : 0)) + z]));
  M.vernice(col, .16, .5); solido(M, [giro(.040, .104, -.150), giro(.058, .122, -.138), giro(.060, .124, 0), giro(.058, .122, .112), giro(.042, .098, .146)]);
  for (const g of [1, -1]) { for (const e of [1, -1]) M.tubo([V.add(c, [g * .0565, -.110, -.088 * e]), V.add(c, [g * .0615, -.002, 0]), V.add(c, [g * .0570, .098, .088 * e])], .0065, 4, { aperto: true }); M.tubo([[-.0, -.118, -.098], [0, -.118, .098], [0, .102, .098], [0, .102, -.098], [0, -.118, -.098]].map(p => V.add(c, [g * .0575, p[1], p[2]])), .0045, 4, { aperto: true }); }
  for (const x of [-.026, 0, .026]) M.tubo([[x, .140, -.058], [x, .174, -.046], [x, .174, .022], [x, .140, .034]].map(p => V.add(c, p)), .0062, 5); sabbiato(M, .2, .8); tornito(M, [[.020, 0], [.020, .012], [.025, .014], [.025, .026], [.020, .030], [.0004, .030]], 10, V.add(c, [0, .138, .072]), V.n([0, 1, .25])); piatto(M, V.add(c, [0, .170, .050]), V.add(c, [0, .162, .108]), .006, .003, Y);
}
/** Le due taniche come borse, ognuna nella sua culla di piattina; corda sulla sinistra */
function borse(M) {
  const s = .74, L = [.216, .662, -.812], R = [-.214, .578, -.800];
  for (const [c, col, seme] of [[L, [.125, .115, .085], 3], [R, [.150, .026, .016], 11]]) {
    dipingi(M, (p, k, r) => { const n = macchie(p, 7, seme); return [V.mix(V.mix(k, V.mix(GRAFITE, BRUNO, .8), sm(.02, .28, n)), [.30, .22, .14], .10 * sm(c[1] - .02, c[1] - .16, p[1])), r * .7]; }, () => tanica(M, c, col));
    const g = Math.sign(c[0]), w = .066, h = .148, d = .126; ferro(M, .22, 1.1); for (const z of [-.075, .075]) { const P = [[-g * w, h * .9], [-g * w, -h - .004], [g * w, -h - .004], [g * w, -h * .35]].map(([x, y]) => V.add(c, [x, y, z])); for (let k = 0; k < 3; k++) piatto(M, P[k], P[k + 1], k === 1 ? .013 : .003, k === 1 ? .003 : .013, k === 1 ? Y : Z); }
    for (const y of [-h * .38]) { const P = [[-g * w, -d - .004], [g * w, -d - .004], [g * w, d + .004], [-g * w, d + .004]].map(([x, z]) => V.add(c, [x, y, z])); for (let k = 0; k < 3; k++) piatto(M, P[k], P[k + 1], .003, .010, Y); }
    M.tubo([V.add(c, [-g * w, h * .7, .075]), [g * .100, .80, -.56]], .008, 6); M.tubo([V.add(c, [-g * w, h * .7, -.075]), [g * .100, .868, -.88]], .008, 6);
    M.stoffa(CUOIO, .6); const z0 = c[2] + .02, C = [[-g * (w + .003), h * .5], [-g * w, h + .003], [g * w, h + .003], [g * (w + .003), h * .6], [g * (w + .004), -h * .30]].map(([x, y]) => [c[0] + x, c[1] + y, z0]); if (g > 0) { striscia(M, C, .026, [[-g, .1, 0], V.n([-g, 1, 0]), V.n([g, 1, 0]), [g, .1, 0], [g, 0, 0]], .004); ottone(M); M.tubo([[-.017, .045], [.017, .045], [.017, .080], [-.017, .080], [-.017, .045]].map(([z, y]) => [c[0] + g * (w + .008), c[1] + y, z0 + z]), .003, 4, { aperto: true }); }
  }
  // corda arrotolata e appesa alla tanica dell'acqua
  dipingi(M, (p, c) => [V.per(c, .75 + .8 * (macchie(p, 26, 3) + .3)), 0], () => { M.stoffa([.135, .100, .062], .95); for (let k = 0; k < 4; k++) { const e = 1 + .08 * Math.sin(k * 2.7), o = [L[0] + .082 + .007 * (k % 3), L[1] - .030 + .006 * Math.sin(k * 4), L[2] - .02 + .008 * Math.cos(k * 3)]; M.tubo(s_(0, 1, 15).map(t => { const a = t * GIRO + k; return V.add(o, [.004 * Math.sin(a * 2 + k), Math.cos(a) * .112 * e, Math.sin(a) * .062 * (2 - e) * (1 - .15 * Math.cos(a))]); }), .0078, 5, { aperto: true }); } }); M.stoffa([.115, .030, .020], .9); fascia(M, [L[0] + .087, L[1] + .055, L[2] - .02], [L[0] + .087, L[1] + .095, L[2] - .02], .020, 3, 7);
}

// ------------------------------------------------------------------ quello che gira con lo sterzo
function forcella(M) {
  const g1 = .115, g0 = -.050, w = .0495;
  M.due(() => { const x = .095, A = S(x, 0, w); 
    lucido(M, .62); M.tubo([S(x, -.38, w), S(x, g1 + .012, w)], .0175, 10); ottone(M); tornito(M, [[.0195, 0], [.0195, .010], [.012, .015], [.0004, .015]], 8, S(x, g1 + .012, w), ASSE);
    // fodero, con l'attacco del mozzo
    dipingi(M, nudo, () => { sabbiato(M, .16, .75); tornito(M, [[.0004, -.712], [.018, -.712], [.024, -.700], [.024, -.655], [.0235, -.44], [.0265, -.435], [.0265, -.395], [.021, -.388]], 12, A, ASSE); M.tubo([V.add(S(x, -.670, w), X, -.022), V.add(S(x, -.670, w), X, .024)], .027, 11); }); ferro(M, .12, 1.8); dado(M, V.add(S(x, -.670, w), X, .024), X, .018); sabbiato(M, .1, 1.2); for (const l of [-.50, -.60]) dado(M, S(x + .023, l, w), X, .006);
    // soffietto di gomma
    M.gomma(.026, .72); const B = [[.022, -.400]]; for (let k = 0; k < 8; k++) { const l = -.392 + k * .0264; B.push([.034 - .0006 * k, l + .006], [.0225, l + .0195]); } B.push([.0215, -.172]); M.tornio(B, 10, A, ASSE); ferro(M, .15, 1.6); for (const l of [-.398, -.178]) tornito(M, [[.0225, l - .005], [.0245, l - .004], [.0245, l + .004], [.0225, l + .005]], 10, A, ASSE);
    // molla scoperta fra il soffietto e la piastra bassa
    M.vernice([.095, .034, .022], .30, .5); { const n = 4.5, R = versoY(ASSE); M.tubo(s_(0, 1, 38).map(t => { const a = t * n * GIRO; return V.add(S(x, mix(-.160, -.068, t), w), R([Math.cos(a) * .0262, 0, Math.sin(a) * .0262])); }), .0044, 4); }
  });
  // piastre di sterzo ricavate dal pieno, viti, perno
  const pia = (l, sp, b) => { const C = [[-.128, .030], [-.120, .068], [-.090, .080], [-.045, .058], [0, .050], [.045, .058], [.090, .080], [.120, .068], [.128, .030], [.105, .014], [.040, -.030], [0, -.040], [-.040, -.030], [-.105, .014]]; dipingi(M, nudo, () => { b ? grafite(M, .15, 1.2) : sabbiato(M, .12, 1.0); M.piastra(C.map(([a, c]) => [c, a]), sp, S(0, l, 0), AV, X); }); sabbiato(M, .08, 1.3); M.due(() => { dado(M, S(.070, l, .070), AV, .007); }); }; pia(g1, .026, false); pia(g0 - .012, .030, true); lucido(M, .5); dado(M, S(0, g1 + .013, 0), ASSE, .021); 
  // manubrio largo con la traversa, fasciato di cuoio; leve, cavi, manopole
  const C0 = S(0, g1 + .050, .012); sabbiato(M, .1, 1.1); M.due(() => { M.tubo([S(.036, g1 + .010, .012), V.add(S(.036, g1 + .050, .012), Y, -.004)], .013, 8); M.scatola(S(.036, g1 + .052, .012), [.014, .018, .020], .005, STERZO); });
  M.due(() => { grafite(M, .10, 1.1); M.tubo(piega([[0, C0[1], C0[2]], [.095, C0[1], C0[2]], [.185, 1.128, .408], [.300, 1.112, .388], [.455, 1.092, .350]], .06, 4), .0112, 8); 
    const a = [.330, 1.1085, .3805], b = [.452, 1.0925, .3508]; gomma(M); tornito(M, [[.013, -.006], [.024, -.005], [.024, 0], [.013, .001]], 11, a, V.sub(b, a)); M.stoffa([.085, .048, .028], .62); fascia(M, a, b, .0155, 8, 9); M.gomma(.02, .6); tornito(M, [[.017, 0], [.021, .001], [.021, .008], [.0004, .010]], 10, b, V.sub(b, a));
    ferro(M, .12, 1.7); const h = [.292, 1.110, .400]; tornito(M, [[.0125, -.014], [.019, -.013], [.019, .013], [.0125, .014]], 9, [.300, 1.112, .388], V.n([.155, -.02, -.038])); M.tubo([h, [.300, 1.108, .432]], .011, 7); lucido(M, .55); { const L = morbida([[.296, 1.108, .436], [.335, 1.104, .440], [.400, 1.095, .425], [.468, 1.084, .408]], 3); M.tubo(L, t => .0052 + .0022 * Math.max(0, t - .85) / .15, 6); } });
  M.stoffa(CUOIO, .6); fascia(M, [-.075, 1.133, .412], [.075, 1.133, .412], .013, 6, 8); grafite(M, .1); M.tubo([[-.165, 1.127, .411], [.165, 1.127, .411]], .0075, 6);
  M.gomma(.018, .55); const G = (a, ...p) => M.tubo(morbida([a, ...p], 5), .0048, 5, { aperto: true }); G([.300, 1.108, .445], [.260, 1.135, .545], [.150, 1.090, .600], [.075, .960, .560], [.060, .84, .56]); G([-.300, 1.108, .445], [-.250, 1.125, .550], [-.140, 1.060, .600], [-.110, .90, .575], [-.118, .70, .660], [-.080, .42, .800]); G([-.310, 1.095, .395], [-.230, 1.055, .470], [-.120, .995, .500], [-.055, .96, .47]);
  // strumenti: tachimetro a lancetta della pattuglia e manometro dell'olio, su una staffa di piattina
  const su = p => ruota(-2.36, 0, 0)(ruota(0, 0, Math.PI)(p)); ferro(M, .2, 1.1); piatto(M, [-.095, 1.076, .528], [.095, 1.076, .528], .016, .003, V.n([0, .7, -.7])); M.due(() => piatto(M, S(.040, g1 + .006, .045), [.040, 1.074, .530], .010, .003, X));
  for (const [x, r, a, op] of [[.044, .044, 2.2, { tacche: 11 }], [-.052, .032, 1.1, { tacche: 7, rosso: [-.8, .1] }]]) { const c = [x, 1.104, .520], n = su([0, 0, 1]); dipingi(M, nudo, () => { grafite(M, .15, 1.2); tornito(M, [[.0004, -.052], [r * .6, -.050], [r * 1.05, -.034], [r * 1.12, .004]], 14, c, n); }); M.con(c, su, 1, () => quadrante(M, [0, 0, 0], r, a, op)); }
  // faro tondo con la grata e, tutt'attorno, il cartello di stop tagliato: para il vento e i sassi
  const F = [0, .985, .668], FN = V.n([0, -.07, 1]); faretto(M, F, FN, .094, null, 18); ferro(M, .2, 1.2); M.due(() => { piatto(M, S(.095, .050, .066), [.100, .985, .640], .004, .014, V.n([0, 1, .1])); dado(M, [.103, .985, .640], X, .010); });
  const c0 = 1.052, RO = .190, ott = Array.from({ length: 8 }, (_, k) => [Math.cos((k + .5) * GIRO / 8) * RO, Math.sin((k + .5) * GIRO / 8) * RO]), dst = sagoma([...ott.slice(0, 5), [-.150, -.095], [-.060, -.190], [.060, -.190], [.150, -.095], ...ott.slice(7)].filter((p, i) => i !== 4)), K = (x, y) => [x, c0 + y, .668 - .30 * (y + .067) - .9 * x * x + .003 * rum(x * 12, y * 12)], orn = sagoma(ott);
  dipingi(M, () => null, () => { sabbiato(M, .16, .8); foglio(M, (i, j) => K(mix(-.19, .19, i / 18), mix(-.195, .185, j / 18)), 18, 18, { sp: .004, retro: () => ferro(M, .3, .8), buco: (i, j, p) => Math.min(dst(p[0], p[1] - c0), Math.hypot(p[0], p[1] - F[1]) - .109), colore: (i, j, p) => { const o = orn(p[0], p[1] - c0), n = macchie(p, 9, 12) + .05, g = Math.hypot(p[0], p[1] - F[1]) - .109; const col = o < .016 ? V.per(PANNA, 1.1) : ROSSO; return V.mix(V.mix([.11, .10, .09], BRUNO, sm(-.2, .4, macchie(p, 5, 3))), col, sm(-.10, .02, n) * sm(-.002, .018, g)); } }); });
  sabbiato(M, .1, 1.3); for (const x of [-.115, .115]) { const p = K(x, .045); dado(M, V.add(p, [0, .001, .004]), V.n([0, .3, 1]), .008); ferro(M, .2, 1.1); M.tubo([V.add(p, [0, 0, -.004]), [x * .83, 1.030, .515]], .006, 5); sabbiato(M, .1, 1.3); }
  // specchietto tondo, uno solo, crepato
  ferro(M, .15, 1.4); M.tubo(piega([[.275, 1.115, .392], [.290, 1.165, .405], [.352, 1.192, .410]], .03, 3), .0052, 6); { const c = [.385, 1.198, .408], n = V.n([-.10, .02, -1]); grafite(M, .15, 1.2); tornito(M, [[.0004, -.020], [.030, -.016], [.044, -.002], [.046, .004], [.042, .006]], 14, c, n); M.mat([.30, .31, .31], .10, 1, 0, TIPO.GOMMA); tornito(M, [[.0425, .003], [.0004, .0032]], 14, c, n); M.gomma(.012); for (const [a, b] of [[[.9, .3], [-.2, -.1]], [[-.2, -.1], [-.7, .6]], [[-.2, -.1], [-.3, -.9]]]) { const R = versoY(n), q = ([u, w]) => V.add(c, R([u * .040, .0045, w * .040])); piatto(M, q(a), q(b), .0008, .0006, n); } }
  // parafango alto, ammaccato, con la punta strappata e raddrizzata
  const PF = (u, v) => { const x = mix(-1, 1, u), g = mix(2.40, .56, v), R = .392 + .035 * sm(1.1, .42, g) ** 2 - .020 * Math.abs(x) ** 2.4 + .004 * rum(x * 3, g * 5); return [x * mix(.083, .070, v) * (1 - .22 * sm(.85, 1, v)), .465 + Math.sin(g) * R, ZA + Math.cos(g) * R]; };
  dipingi(M, (p, c, r) => { const n = macchie(p, 5.5, 17) + .02, v = sm(.0, .12, n); return [V.mix(V.mix(c, BRUNO, sm(-.2, .4, macchie(p, 4, 9))), Math.abs(p[0] - .012) < .020 ? PANNA : BLU, v * .9), .18 + .35 * Math.exp(-(((n - .06) / .06) ** 2))]; }, () => { grafite(M, .2, 1.1); lamiera(M, PF, 8, 20, .003, { gira: false, dentro: () => ferro(M, .45, .8), buco: (i, j) => j === 19 && (i < 1 || i > 5) || j === 18 && i > 6, filo: .0042, lati: ['u0', 'u1'] }); });
  ferro(M, .2, 1.2); M.due(() => { M.tubo([S(.060, g0 - .020, .070), V.add(PF(.85, .36), [0, .004, 0])], .0075, 6); M.tubo([S(.060, g0 - .020, .070), V.add(PF(.85, .56), [0, .004, 0])], .0065, 6); rivetto(M, V.add(PF(.85, .36), [0, .004, 0]), Y, .009); rivetto(M, V.add(PF(.85, .56), [0, .004, 0]), Y, .009); });
}

const def = {
  id: 'moto', nome: 'Calabrone', moto: true, P,
  corpo() { const M = new Modello(); telaio(M); bicilindrico(M); scarichi(M); serbatoio(M); sella(M); fianchi(M); catena(M); coda(M); borse(M); return M.fine(); },
  vetri: null,
  manubrio: { perno: PERNO, inc: INC, corpo() { const M = new Modello(); forcella(M); return M.fine(); } },
  ruote: [() => ruotaRaggi({ r: RA, b: .055, rc: .225, n: 26, h: .017, seme: 5 }), () => ruotaRaggi({ r: RA, b: .075, rc: .205, n: 21, h: .021, seme: 9, post: true })],
  sosp: [
    { t: 'braccio', asse: 1, su: BRACCIO, giu: [.145, 0, 0], r: .021, col: [.115, .105, .092], rug: .18 },
    { t: 'braccio', asse: 1, su: [.145, .485, -.325], giu: [.145, .020, .120], r: .0105, col: [.115, .105, .092], rug: .18 },
    { t: 'coil', asse: 1, su: MOLLA, giu: [.145, .035, .165], r: .017, molla: .030, giri: 9, filo: .0052, col: [.060, .055, .049], colMolla: [.095, .034, .022] },
  ],
  basso: [.42, .20], ombra: [.10, .80, .30, .62],
  vista: { dist: 3.7, alt: 1.62, mira: .98, dentro: [0, 1.66, -.16], inc: .28, siede: { moto: true, sella: [0, .86, -.24], manopole: [.39, 1.10, .36], pedane: [.24, .36, -.10], busto: .28 } },
  fiamme: BOCCHE.map((p, k) => ({ p, d: DC, r: .036, l: .50 - .08 * k, quando: 'cambio' })),
  fumo: BOCCHE.map(p => ({ p, col: [.05, .045, .04], quanto: .35 })),
  prove: { t100: [3.7, 4.7], vmax: [176, 194], frena: [42, 48], pendenza: 34, gradino: .2 },
};
export default def;
