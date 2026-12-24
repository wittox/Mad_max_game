// Scorpione: buggy leggerissimo di tubi, costruito nella stiva della nave in secca.
/* Chi l'ha fatto viveva di relitti da smontare e aveva sotto mano solo quello che c'era a bordo:
   - una gruetta idraulica di coperta, imbullonata dietro il motore, con la benna a polipo da rottami: strappa i pezzi dai relitti e se li carica da sola. È lei che dà il nome al mezzo; quando si viaggia sta ripiegata e legata sul tetto;
   - un autobus in viaggio nella stiva: il fianco con il finestrino, il cofano, il tetto, il sedile;
   - un container: la porta dietro le spalle, un fianco, le traverse sotto la gru;
   - tubi e giunti di un ponteggio, la catena dell'ancora, le cime d'ormeggio, un fusto della cambusa che adesso è il serbatoio.
   Grafite, ferro, ruggine di mare: l'ocra delle gru e il verde dell'autobus sono rimasti solo a chiazze. */
import { Modello, TIPO, V, mix, morbida, ruota, versoY } from '../attrezzi.js';
import { ruotaMezzo, motoreV } from '../pezzi.js';
import { rum } from '../rumore.js';
import { sedileBus, fanaleDi } from '../recupero/carrozzeria.js';
import { tubiPonteggio, telo } from '../recupero/strada.js';
import { GRAFITE, TURCHESE, OCRA, TELA, CUOIO, grafite, ferro, sabbiato, lucido, ottone, gomma, macchie, dipingi, nudo, isole, cotta, scrostata, sagoma, piega, fitta, solido, trave, piatto, lamiera, pennellata, tornito, dado, fascia, striscia, cordone, orecchie, fazzoletto, giunto, orlo, perno, pressa, flessibile, manometro, asse, scatolato, fianco, corona, polipo, banco, catenaAncora, portaContainer, fiancata, cofanoBus, tettoBus, faretto, frusta } from './_scorpione_forma.js';

// attacchi alti delle molle, davanti e dietro: servono al telaio e alle sospensioni
const MOLLA_ANT = [.42, 1.06, .95], NODO_ANT = [.405, 1.112, .938], MOLLA_POST = [.42, 1.34, -.92], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], CONTAINER = [.040, .066, .092];
// la gru: dove sta la ralla e quanto è girata. In viaggio è ripiegata, come sui camion dei rottami: il primo tratto basso, l'avambraccio rientrato e steso in avanti sopra il tetto, un po' di lato,
// con il polipo chiuso, coricato sulla gomma di scorta e legato con due cime ai tubi della gabbia
const BASE = [-.09, .885, -1.36], GIRATA = .26, PERNO = [.64, -.03], GOMITO = [1.305, -.38], PUNTA = [1.225, .80];
// scarichi: tre canne per lato, a scala. Da dove parte il tratto dritto, verso, lunghezza
const DRITTO = V.n([.13, .87, -.42]), CANNE = [[[.480, .80, -1.17], 1.06], [[.487, .79, -1.265], .84], [[.494, .78, -1.36], .62]], BOCCHE = CANNE.map(([a, l]) => V.add(a, DRITTO, l));

// ------------------------------------------------------------------ telaio a gabbia: tubi scrostati, diagonali di ferro nudo, fazzoletti, saldature
function telaio(M) {
  const T = (r, ...p) => M.tubo(fitta(piega(p, .09, 2), .22), r, r > .019 ? 7 : 6), D = (r, ...p) => M.tubo(piega(p, .09, 2), r, 6), MONT = [[.42, .86, .52], [.345, 1.50, .20], [.33, 1.54, -.10], [.33, 1.53, -.60]];
  dipingi(M, isole(TURCHESE, { t: .24, f: 4 }), () => {
    M.due(s => {
      grafite(M, .20);
      T(.022, [.16, .43, 1.44], [.20, .40, 1.02], [.40, .39, .62], [.42, .39, -.58], [.30, .41, -1.08], [.27, .43, -1.42]);
      T(.021, [.17, .72, 1.42], [.22, .76, 1.02], [.42, .86, .52], [.455, .80, -.08], [.455, .80, -.60], [.33, .86, -1.40]);
      T(.021, [.33, 1.53, -.60], [.40, 1.33, -.95], [.33, .86, -1.40]); if (s > 0) T(.022, ...MONT);
    });
    grafite(M, .20); T(.024, [.42, .39, -.60], [.46, .82, -.60], [.44, 1.22, -.60], [.33, 1.53, -.60], [-.33, 1.53, -.60], [-.44, 1.22, -.60], [-.46, .82, -.60], [-.42, .39, -.60]); T(.021, [.345, 1.50, .20], [-.345, 1.50, .20]); T(.019, [.40, 1.33, -.95], [-.40, 1.33, -.95]);
  });
  // il montante di destra si era spezzato: al suo posto c'è un tubo da ponteggio, stretto con tre giunti
  M.destra(() => { sabbiato(M, .30, .8); D(.0225, ...MONT); const d = V.n(V.sub(MONT[1], MONT[0])), p = t => V.mix(MONT[0], MONT[1], t); giunto(M, p(.075), d, V.add(p(.075), [-.004, -.020, .046]), [.35, .17, -.85], .022); giunto(M, p(.955), d, V.add(p(.985), [.010, .018, .045]), X, .021); giunto(M, [.331, 1.533, -.545], Z, [.318, 1.533, -.598], X, .022); });
  dipingi(M, nudo, () => {
    ferro(M, .22, 1.1); M.due(() => {
      D(.017, [.42, .86, .52], [.40, .39, .56]); D(.017, [.22, .76, 1.02], [.20, .40, 1.02]); D(.017, [.17, .72, 1.42], [.16, .43, 1.44]); D(.018, [.33, .86, -1.40], [.27, .43, -1.42]); D(.016, [.455, .80, -.54], [.41, .40, .50]);
      D(.017, [.21, .76, 1.05], NODO_ANT); D(.016, NODO_ANT, [.41, .90, .54]); D(.016, NODO_ANT, [.18, .73, 1.34]); D(.015, [.44, 1.22, -.60], [.36, 1.02, -1.25]);
      orecchie(M, MOLLA_ANT, X, [-.2, 1, -.2], { w: .040, h: .022, l: .056 }); trave(M, [.360, 1.112, .938], [.460, 1.114, .938], [.026, .007], [.026, .007]); orecchie(M, MOLLA_POST, X, [0, .1, -1], { w: .040, h: .022, l: .035 });
      for (const p of [[.18, .43, 1.42], [.21, .41, .98], [.19, .70, 1.36], [.22, .72, 1.04]]) orecchie(M, p, Z, [-1, .1, 0], { w: .022, h: .018, l: .03 });
      orecchie(M, [.44, .47, -.42], [1, .3, 0], [0, -.4, 1], { w: .036, h: .026, l: .05 }); orecchie(M, [.16, .40, -1.32], Z, [1, .1, 0], { w: .020, l: .10, h: .016 }); orecchie(M, [.21, .68, -1.30], Z, [1, .3, 0], { w: .020, l: .10, h: .016 });
      ferro(M, .25, 1.4); fazzoletto(M, [.355, 1.47, .20], [.355, 1.50, .05], [.375, 1.33, .28], .005, .018); fazzoletto(M, [.455, .80, -.47], [.455, .80, -.58], [.445, .93, -.60], .005, .014); fazzoletto(M, [.40, 1.33, -.95], [.375, 1.41, -.81], [.385, 1.23, -1.05], .005, .014);
      fazzoletto(M, [.41, .88, .52], [.435, .84, .36], [.405, .99, .45], .005, .016); fazzoletto(M, [.25, .43, -1.42], [.11, .43, -1.42], [.27, .57, -1.415], .005, .016);
      for (const [p, d, r] of [[[.40, 1.325, -.955], X, .019], [[.42, .87, .515], [-.1, .9, -.4], .022], [[.33, 1.515, -.62], [.2, -.5, -.85], .021], [[.455, .80, -.575], Z, .021]]) cordone(M, p, d, r);
    });
    ferro(M, .22, 1.1); for (const [x, y, z] of [[.16, .43, 1.44], [.17, .72, 1.42], [.20, .40, 1.02], [.22, .76, 1.02], [.41, .39, .60], [.41, .39, -.56], [.30, .41, -1.10], [.27, .43, -1.42], [.33, .86, -1.40]]) D(.017, [x, y, z], [-x, y, z]);
    // fondo: lamiera del ponte, e paramotore piegato in su davanti
    ferro(M, .35, 1.2); lamiera(M, (u, v) => { const z = mix(-.58, 1.0, v), x = mix(.395, z > .6 ? mix(.39, .19, (z - .6) / .4) : .40, 1) * mix(1, -1, u); return [x, .374 + .004 * rum(x * 5, z * 5), z]; }, 6, 8, .004, { dentro: () => ferro(M, .4) });
    sabbiato(M, .15, 1.2); lamiera(M, (u, v) => { const z = mix(1.02, 1.56, v), x = mix(-.17, .17, u); return [x * (1 - .1 * v), .383 + .15 * v ** 2.2 + .006 * rum(x * 9, z * 9), z]; }, 5, 6, .005, { dentro: () => ferro(M, .4), buco: (i, j) => (j === 2 || j === 4) && (i === 1 || i === 3) });
  });
}

/** Tubi da ponteggio anneriti da quarant'anni di stiva */
const ponteggio = (M, P, o) => dipingi(M, (p, c, r) => [V.per(c, .42 + .25 * macchie(p, 5, 2)), Math.min(r, .35)], () => tubiPonteggio(M, P, o));
/** Una cima d'ormeggio arrotolata e appesa: c il gancio in alto, w e h larghezza e altezza, giri */
function matassa(M, c, w, h, giri, rot) {
  M.con(c, rot, 1, () => { M.stoffa([.105, .082, .054], .95); for (let k = 0; k < giri; k++) { const g = (k - giri / 2) * .024, e = 1 + .09 * Math.sin(k * 2.7), b = .05 * Math.sin(k * 1.9); M.tubo(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 6.28318; return [Math.sin(a) * w * e * (1 - .35 * Math.cos(a)), -h * e * (1 - Math.cos(a)) / 2 * 1 - .01 * k, g + b * (1 - Math.cos(a)) * .3]; }), .0130, 4, { aperto: true }); }
    M.stoffa([.085, .066, .044], .95); fascia(M, [0, -h * .16, -.05], [0, -h * .16, .05], .030, 4, 6); });
}

// ------------------------------------------------------------------ muso: cofano d'autobus, mascherina di tondini, paraurti di tubi da ponteggio con la catena dell'ancora, due fari diversi
function muso(M) {
  cofanoBus(M);
  // zavorra: due pani di ghisa della nave, dietro la mascherina: tengono giù il muso quando la gru tira
  dipingi(M, nudo, () => { ferro(M, .25); for (const x of [-.075, .075]) M.scatola([x, .555, 1.30], [.064, .115, .105], .016); ferro(M, .2, .8); for (const s of [1, -1]) trave(M, [s * .152, .455, 1.470], [s * .154, .700, 1.448], [.014, .010], [.014, .010], Z); sabbiato(M, .2, .9); for (let k = 0; k < 7; k++) { const x = -.126 + k * .042; M.tubo([[x, .440, 1.474], [x + (k === 4 ? .012 : 0), .57, 1.468 + (k === 4 ? -.02 : 0)], [x, .705, 1.452]], .0085, 6); } });
  ponteggio(M, [[[.47, .500, 1.765], [-.52, .500, 1.765]], [[.41, .735, 1.700], [-.33, .735, 1.700]], [[.155, .43, 1.715], [.155, .80, 1.648]], [[-.155, .43, 1.715], [-.155, .80, 1.648]], [[.200, .452, 1.34], [.200, .456, 1.82]], [[-.200, .452, 1.34], [-.200, .456, 1.82]]], { seme: 4 });
  dipingi(M, nudo, () => { ferro(M, .25, 1.2); catenaAncora(M, [[.43, .545, 1.80], [.315, .465, 1.825], [.185, .405, 1.835], [.045, .380, 1.84], [-.10, .385, 1.84], [-.235, .420, 1.835], [-.355, .480, 1.82], [-.465, .555, 1.795]], .0165, .165); });
  // a sinistra il faro grande della nave, a destra uno piccolo più in alto
  faretto(M, [.325, .665, 1.835], [.02, -.03, 1], .108, [.325, .515, 1.765], 16); faretto(M, [-.265, .845, 1.725], [-.02, -.05, 1], .066, [-.265, .74, 1.695], 12);
}

// ------------------------------------------------------------------ fianchi: a sinistra il pezzo d'autobus, a destra una lamiera di container con la cassetta degli attrezzi
function fianchi(M) {
  fiancata(M);
  const C = [[-.640, .405], [.470, .405], [.505, .70], [.470, .905], [.20, .880], [-.02, .800], [-.30, .820], [-.52, .985], [-.640, 1.03]], S = sagoma(C), p = .186, onda = z => { const t = ((z + .66) % p) / p; return .030 * (t < .32 ? 0 : t < .46 ? (t - .32) / .14 : t < .86 ? 1 : 1 - (t - .86) / .14); };
  const Zc = [-.640]; for (let k = 0; k < 7; k++) for (const t of [0, .16, .32, .46, .59, .73, .86]) { const z = -.66 + (k + t) * p; if (z > -.625 && z < .50) Zc.push(z); } Zc.push(.506); const F = (z, y, h = 0) => [mix(.478, .448, Math.max(0, (z - .05) / .5)) - .06 * Math.max(0, y - .82) + onda(z) + .004 * rum(z * 5, y * 6) - .022 * Math.exp(-(((z + .12) / .12) ** 2) - ((y - .60) / .10) ** 2) + h, y, z];
  M.destra(() => {
    scrostata(M, (i, j) => F(Zc[i], .405 + .625 * j / 14), Zc.length - 1, 14, { gira: true, dietro: [14, 5, [-.034, 0, 0]], buco: q => S(q[2], q[1]) + .0004, viva: q => macchie(q, 3.8, 31) + .14 * Math.exp(-(((q[1] - .72) / .12) ** 2)) - .16, col: CONTAINER });
    orlo(M, [[.505, .70], [.470, .905], [.34, .893], [.20, .880], [.09, .838], [-.02, .800], [-.16, .812], [-.30, .820], [-.41, .905], [-.52, .985], [-.640, 1.03]].map(([z, y]) => F(z, y)), X, q => V.sub([q[0], .5, q[2] * .8], q), .015, 8); ferro(M, .2, 1.1); for (const [z, y, r] of [[.43, .45, .012], [.06, .44, .012], [-.31, .44, .012], [-.60, .45, .012], [.42, .83, .011], [-.60, .95, .012]]) dado(M, F(z, y, .001), X, r);
    M.vernice([.30, .28, .23], .36, .7); const P = (a, b) => F(a, b, .001); for (const c of [[[-.50, .74], [-.585, .74], [-.585, .60], [-.50, .60]], [[-.385, .74], [-.45, .74], [-.45, .60], [-.385, .60], [-.385, .74]]]) pennellata(M, c, .018, P, X);
    // cassetta degli attrezzi: era una cassetta di munizioni della nave; due chiusure, manico, cinghia
    dipingi(M, isole([.060, .058, .034], { t: .02, f: 5, s: 4 }), () => { grafite(M, .22, 1.1); M.scatola([.660, .565, .03], [.085, .098, .215], .010); M.scatola([.660, .672, .03], [.090, .020, .220], .008); }); sabbiato(M, .1, 1.2); for (const z of [-.09, .15]) piatto(M, [.754, .690, z], [.752, .625, z], .016, .004, Z); M.tubo(piega([[.660, .692, -.05], [.660, .730, -.05], [.660, .730, .11], [.660, .692, .11]], .02, 2), .007, 6); M.stoffa(CUOIO, .8); striscia(M, [[.560, .47, .23], [.565, .690, .23], [.660, .696, .23], [.755, .690, .23], [.752, .46, .23]], .032, [[-1, .1, 0], [-.6, 1, 0], Y, [.6, 1, 0], X], .004);
  });
  ponteggio(M, [[[.795, .443, .66], [.795, .443, -.56]], [[.40, .394, .47], [.86, .396, .47]], [[.41, .394, -.36], [.86, .396, -.36]]], { seme: 2, r: .022 }); ponteggio(M, [[[-.795, .443, .60], [-.795, .443, -.60]], [[-.40, .394, .42], [-.87, .396, .42]], [[-.41, .394, -.41], [-.85, .396, -.41]]], { seme: 5, r: .022 });
}

// ------------------------------------------------------------------ tetto, telo arrotolato, gomma di scorta legata, porta di container dietro la schiena
function tetto(M) {
  tettoBus(M); M.con([.01, 1.640, -.560], ruota(0, Math.PI / 2, 0), 1, () => telo(M, .60, .060, { col: TELA, seme: 3, corde: 2 })); portaContainer(M);
  // cinghie da camion in croce sulla gomma di scorta
  M.stoffa(CUOIO, .85); for (const [x, z] of [[1, .55], [1, -.6]]) { const d = V.n([x, 0, z]), c = [-.02, 0, -.115], q = (k, y) => { const p = V.add(c, d, k); return [p[0], y, p[2]]; }; striscia(M, [q(-.385, 1.565), q(-.360, 1.79), q(-.23, 1.822), q(-.12, 1.800), q(.12, 1.800), q(.23, 1.822), q(.360, 1.79), q(.385, 1.565)], .036, [V.per(d, -1), V.add(V.per(d, -1), Y), Y, Y, Y, Y, V.add(d, Y), d], .004); }
}

// ------------------------------------------------------------------ retro: motore, scarichi, radiatore, serbatoio, paraurti con i fanali e la catena
function canna(M, a, l) { // canna di scarico: gola brunita, tratto tenuto lucido, cima annerita tagliata a becco
  const P = h => V.add(a, DRITTO, h), R = versoY(DRITTO), giro = (r, h, k = 0) => (i, n) => { const g = i / n * 6.28318, o = R([Math.cos(g) * r, 0, Math.sin(g) * r]); return V.add(V.add(P(h), o), DRITTO, k * o[2] / r); };
  lucido(M, .62); tornito(M, [[.027, l * .28], [.034, l * .30], [.034, l * .72], [.030, l * .735]], 11, a, DRITTO); M.mat([.10, .062, .045], .45, .9, .15, TIPO.FERRO); tornito(M, [[.0345, l * .60], [.0345, l * .725]], 11, a, DRITTO);
  M.caldo([.045, .032, .028], .6); const A = [giro(.0295, l * .73), giro(.0295, l * .90, .020), giro(.0295, l, .050), giro(.0245, l, .050), giro(.0245, l * .80, .03)]; M.griglia((i, j) => A[j](i, 11), 11, 4, { chiusa: true, gira: true });
}
function retro(M) {
  // le pulegge finirebbero nell'abitacolo dietro la porta di container, dove non si vedono: via
  const prima = M.i.length; motoreV(M, [0, .47, -.90], null, .90, { cil: 6, colore: [.050, .046, .042], coperchi: [.090, .030, .020], collettori: null, presa: false }); const T = M.i.splice(prima); for (let k = 0; k < T.length; k += 3) if (Math.max(M.p[T[k] * 3 + 2], M.p[T[k + 1] * 3 + 2]) < -.675) M.i.push(T[k], T[k + 1], T[k + 2]);
  const F = Array.from({ length: 32 }, (_, k) => [Math.cos(k * .19635) * (k % 2 ? .125 : .108), Math.sin(k * .19635) * (k % 2 ? .125 : .108)]); M.stoffa([.16, .115, .065], .95); solido(M, [.875, .955].map(y => F.map(([x, z]) => [x, y, z - .90])), { tappi: false });
  lucido(M, .8); M.tornio([[.118, -.012], [.132, -.010], [.134, .004], [.122, .014], [.060, .024], [.016, .026], [.014, .040], [.0003, .042]], 18, [0, .962, -.90], Y); ferro(M); M.tornio([[.06, 0], [.13, .012], [.134, .022], [.12, .026]], 18, [0, .855, -.90], Y);
  M.due(s => {
    // tre collettori per lato passano sotto la molla e salgono in tre canne a scala
    CANNE.forEach(([a, l], k) => { const z = -.756 - k * .144, g = 2 - k, e = CANNE[g][0]; M.caldo([.12, .078, .058], .55); M.tubo(morbida([[.245, .79, z], [.30, .745, z], [.375, .690 - .012 * g, mix(z, e[2], .45)], [.445, .690, mix(z, e[2], .88)], V.add(e, DRITTO, -.02), V.add(e, DRITTO, CANNE[g][1] * .30)], 3), .026, 8, { aperto: true }); canna(M, ...CANNE[g]); });
    // a sinistra le bende, a destra una lamiera forata; due staffe tengono insieme il fascio
    if (s > 0) for (const [a, l] of CANNE) { M.stoffa([.13, .105, .072], .95); fascia(M, V.add(a, DRITTO, .02), V.add(a, DRITTO, l * .27), .027, 5, 8); }
    ferro(M, .2, 1.1); for (const [h, w] of [[.255, .045], [.415, .040]]) { const a = V.add(CANNE[0][0], DRITTO, h * 1.1), b = V.add(CANNE[2][0], DRITTO, h * .93); for (const g of [1, -1]) piatto(M, V.add(V.add(a, X, g * .037), [0, 0, .04]), V.add(V.add(b, X, g * .037), [0, 0, -.04]), .004, .014, DRITTO); } M.tubo([V.add(CANNE[1][0], DRITTO, .25), [.375, 1.13, -1.10]], .011, 6);
    ferro(M, .22, 1.1); M.tornio([[.075, 0], [.075, .045], [.045, .055], [.045, .085], [.0003, .085]], 10, [.055, .47, -1.15], X); for (let k = 0; k < 6; k++) dado(M, [.10, .47 + Math.cos(k * 1.047) * .062, -1.15 + Math.sin(k * 1.047) * .062], X, .008);
  });
  // cambio fuso, con le nervature
  dipingi(M, nudo, () => { ferro(M, .22, 1.2); solido(M, [[-1.05, .15, .13], [-1.10, .13, .13], [-1.20, .115, .12], [-1.215, .125, .13], [-1.23, .11, .115], [-1.36, .085, .09], [-1.375, .095, .10], [-1.40, .09, .095]].map(([z, w, h]) => [[1, .4], [.6, 1], [-.6, 1], [-1, .4], [-1, -.5], [-.6, -1], [.6, -1], [1, -.5]].map(([x, y]) => [x * w, .475 + y * h * .8, z])));
    // serbatoio: un fusto da birra della cambusa, con le cinghie e il tappo
    sabbiato(M, .18, 1.1); M.tornio([[.0003, -.222], [.086, -.222], [.092, -.236], [.100, -.226], [.100, -.195], [.100, .195], [.100, .226], [.092, .236], [.086, .222], [.0003, .222]], 16, [0, .672, -1.325], X); ferro(M, .2); for (const x of [-.15, .15]) M.tornio([[.104, -.013], [.109, -.011], [.109, .011], [.104, .013]], 14, [x, .672, -1.325], X); });
  ottone(M); M.tornio([[.024, 0], [.030, .006], [.030, .024], [.026, .030], [.0003, .031]], 12, [-.075, .768, -1.345], [0, 1, -.15]);
  // paraurti di tubo, fanali spaiati, catena dell'ancora che pende: serve a trainare
  dipingi(M, isole(OCRA, { t: .26, s: 3 }), () => { grafite(M, .22); M.tubo(fitta(piega([[.27, .43, -1.42], [.36, .47, -1.62], [-.36, .47, -1.62], [-.27, .43, -1.42]], .09, 3), .08), .024, 9); }); ferro(M, .2, 1.2); M.due(() => { M.tubo([[.27, .47, -1.62], [.30, .62, -1.415]], .013, 6); piatto(M, [.335, .47, -1.62], [.335, .70, -1.625], .030, .005, Z); });
  dipingi(M, cotta(), () => { M.con([.335, .640, -1.650], null, .74, () => fanaleDi(M, 'autobus', { seme: 3 })); M.con([-.335, .640, -1.650], null, .95, () => fanaleDi(M, 'utilitaria', { seme: 2 })); });
  dipingi(M, nudo, () => { ferro(M, .22, 1.3); catenaAncora(M, [[.265, .50, -1.670], [.215, .350, -1.690], [.090, .258, -1.70], [-.066, .262, -1.70], [-.185, .362, -1.690], [-.235, .510, -1.670]], .0205, .205); sabbiato(M, .15); M.tubo(morbida([[0, .47, -1.63], [0, .455, -1.70], [0, .42, -1.725], [0, .385, -1.70], [0, .39, -1.66]], 3), t => .016 * (1 - .4 * t), 7); });
  radiatore(M);
}
function radiatore(M) { // coricato sulle saette dietro il tetto, con la ventola sopra; +Y è all'indietro, +Z è l'aria che esce
  M.con([0, 1.485, -.775], ruota(-2.0908, 0, 0), 1, () => {
    const w = .245, h = .150; M.ferro(.18, [.11, .088, .066], .5); for (let k = 0; k < 26; k++) { const x0 = mix(-w, w, k / 26), x1 = mix(-w, w, (k + .5) / 26), x2 = mix(-w, w, (k + 1) / 26); M.poli([[x0, -h, 0], [x1, -h, .010], [x1, h, .010], [x0, h, 0]], [-.7, 0, .7]); M.poli([[x1, -h, .010], [x2, -h, 0], [x2, h, 0], [x1, h, .010]], [.7, 0, .7]); }
    ferro(M, .22, 1.1); M.poli([[-w, -h, -.03], [w, -h, -.03], [w, h, -.03], [-w, h, -.03]], [0, 0, -1]); for (let k = 1; k < 7; k++) M.tubo([[-w, mix(-h, h, k / 7), .012], [w, mix(-h, h, k / 7), .012]], .0035, 4, { aperto: true });
    ferro(M, .22, 1.1); for (const g of [1, -1]) { trave(M, [-w - .02, g * (h + .018), -.008], [w + .02, g * (h + .018), -.008], [.026, .028], [.026, .028], [0, 1, 0]); trave(M, [g * (w + .010), -h, -.008], [g * (w + .010), h, -.008], [.010, .026], [.010, .026], [0, 0, 1]); for (const e of [1, -1]) { M.tubo([[g * (w + .01), e * .10, -.02], [g * .355, e * .13, -.045]], .009, 6); } }
    ottone(M); M.tornio([[.022, 0], [.030, .004], [.030, .018], [.022, .024], [.0003, .025]], 12, [.13, -h - .018, .018], [0, 0, 1]);
    // ventola in un cerchione di lamiera
    const c = [-.02, .005, .022]; ferro(M, .22, 1.1); M.tornio([[.137, -.012], [.143, -.010], [.143, .026], [.137, .030], [.134, .026], [.134, -.010]], 22, c, [0, 0, 1]); M.tornio([[.036, 0], [.036, .026], [.028, .034], [.0003, .036]], 12, c, [0, 0, 1]);
    for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .4; M.tubo([V.add(c, [Math.cos(a) * .03, Math.sin(a) * .03, .032]), V.add(c, [Math.cos(a) * .138, Math.sin(a) * .138, .030])], .0045, 5); }
    ferro(M, .22, 1.3); for (let k = 0; k < 6; k++) { const a = k * 1.0472, P = (q, b, z) => V.add(c, [Math.cos(a + b) * q, Math.sin(a + b) * q, z]), n = [-Math.sin(a) * .5, Math.cos(a) * .5, .85]; M.poli([P(.03, -.20, .022), P(.125, -.22, .024), P(.128, .24, .002), P(.03, .30, .004)], n); }
  });
  // manicotti di gomma verso il motore, con le fascette
  M.gomma(.028, .6); M.tubo(morbida([[.19, 1.34, -.93], [.225, 1.22, -.99], [.17, 1.08, -.98], [.08, .98, -.72], [.05, .90, -.69]], 4), .019, 7); M.tubo(morbida([[-.19, 1.50, -.68], [-.27, 1.40, -.73], [-.30, 1.15, -.75], [-.24, .85, -.70], [-.12, .74, -.69]], 4), .019, 7);
}

// ------------------------------------------------------------------ la gru di bordo: ralla, colonna, braccio, avambraccio che sfila, benna a polipo, banco di leve, tubi dell'olio
function gru(M) {
  // due traverse di container, puntoni, piastra ritagliata a mano
  dipingi(M, isole(CONTAINER, { t: .10, s: 8 }), () => { for (const [z, w] of [[-1.13, .365], [-1.56, .345]]) { grafite(M, .22, 1.1); trave(M, [w, .848, z], [-w, .848, z], [.032, .026], [.032, .026], Y, { stazioni: [[0, 1], [.25, 1], [.5, 1], [.75, 1], [1, 1]] }); } });
  dipingi(M, nudo, () => { ferro(M, .22, 1.1); M.due(() => { M.tubo([[.27, .43, -1.42], [.30, .835, -1.56]], .018, 7); M.tubo([[.36, .84, -1.13], [.42, .42, -.62]], .015, 6); fazzoletto(M, [.33, .84, -1.44], [.33, .84, -1.56], [.285, .72, -1.50], .006); });
    ferro(M, .20, 1.4); const [bx, by, bz] = BASE; M.piastra([[-.28, -.22], [-.20, -.28], [.22, -.28], [.29, -.21], [.29, .20], [.19, .28], [-.21, .28], [-.28, .21]], .020, [bx, by - .010, bz], Z, X); sabbiato(M, .15); for (const [x, z] of [[.23, .20], [.23, -.21], [-.23, .20], [-.23, -.21], [0, .25], [0, -.25]]) dado(M, [bx + x, by, bz + z], Y, .019); });
  const g = ruota(0, GIRATA, 0), qui = p => V.add(BASE, g(p)), loc = p => ruota(0, -GIRATA, 0)(V.sub(p, BASE)), // la vernice resta lungo le saldature e vicino ai perni, dove i relitti non strisciano
  viva = (s, k, a, b, alta) => { const o = [0, ...a], d = V.n(V.sub([0, ...b], o)), n = V.x(d, X), L = V.l(V.sub([0, ...b], o)); return p => { const q = V.sub(loc(p), o), h = Math.abs(V.p(q, n)) / alta * 2, l = V.p(q, d) / L; return .55 * macchie(p, 11, s) + .85 * macchie(p, 24, s + 4) + .34 * Math.min(1, h) ** 2 + .16 * Math.min(1, Math.abs(l - .5) * 2) ** 2 - k; }; };
  const A = asse([[...PERNO, .072, .150], [...V.mix([0, ...PERNO], [0, ...GOMITO], .42).slice(1), .074, .225], [...V.mix([0, ...PERNO], [0, ...GOMITO], .90).slice(1), .070, .170]]), dirB = V.n([0, PUNTA[0] - GOMITO[0], PUNTA[1] - GOMITO[1]]), G3 = [0, ...GOMITO], pb = (l, ...r) => [...V.add(G3, dirB, l).slice(1), ...r], B = asse([pb(-.115, .062, .130), pb(.10, .062, .195), pb(.42, .062, .185), pb(.845, .058, .140)]), sB = l => l + .115;
  M.con(BASE, g, 1, () => {
    // ralla: corona dentata nel suo grasso, pignone e motorino che la gira
    ferro(M, .2, .9); tornito(M, [[.205, 0], [.205, .018], [.150, .020]], 18, [0, 0, 0], Y); corona(M, [0, 0, 0], .163, .186, .022, .064, 22); dipingi(M, nudo, () => { ferro(M, .2, 1.1); tornito(M, [[.176, .064], [.176, .084], [.120, .100]], 18, [0, 0, 0], Y); tornito(M, [[.040, .070], [.052, .074], [.052, .225], [.034, .238], [0, .238]], 10, [-.225, 0, .02], Y); piatto(M, [-.10, .076, .01], [-.27, .076, .02], .050, .007); }); lucido(M, .6); tornito(M, [[.036, .020], [.036, .066]], 9, [-.225, 0, .02], Y);
    // colonna, con le guance che stringono il perno del braccio
    const K = asse([[.090, 0, .100, .240], [.36, -.010, .090, .210], [.565, -.020, .080, .185]]); scatolato(M, K, { viva: viva(3, .40, [.09, 0], [.565, -.02], .21), col: OCRA });
    dipingi(M, nudo, () => { ferro(M, .18, 1.3); for (const s of [1, -1]) { fianco(M, [[.40, .085], [.40, -.105], [.60, -.135], [.70, -.105], [.735, -.040], [.715, .035], [.60, .090]], s * .096, .014); for (const z of [.055, -.075]) dado(M, [s * .104, .44, z], [s, 0, 0], .013); for (const z of [.15, -.15]) fazzoletto(M, [s * .02, .09, z], [s * .02, .09, z * .72], [s * .02, .26, z * .74], .012); } });
    perno(M, [0, ...PERNO], X, .040, .290);
    // primo tratto e, in cima, le guance del gomito
    scatolato(M, A, { viva: viva(7, .37, PERNO, GOMITO, .20), col: OCRA }); const L = A.tot, gu = [[L - .19, -.078], [L - .19, .078], [L + .02, .100], [L + .16, .085], [L + .20, .005], [L + .15, -.080], [L + .02, -.095]].map(([s, h]) => { const t = A.t(L), d = A.d(L), c = V.add(V.add([0, ...PERNO], t, s), d, h); return [c[1], c[2]]; });
    dipingi(M, nudo, () => { ferro(M, .18, 1.3); for (const s of [1, -1]) { fianco(M, gu, s * .087, .014); for (const h of [.045, -.045]) dado(M, A.p(L - .15, s * .095, h), [s, 0, 0], .013); } }); perno(M, G3, X, .038, .265);
    // avambraccio: scatola ocra scrostata, dentro il pezzo che si sfila, lucido dove striscia
    scatolato(M, B, { viva: viva(12, .33, GOMITO, PUNTA, .18), col: OCRA }); const C0 = V.add(G3, dirB, .80), C1 = V.add(G3, dirB, V.l(V.sub([0, ...PUNTA], G3)) - .03), D = B.d(1); dipingi(M, nudo, () => { sabbiato(M, .12, 1.2); trave(M, C0, C1, [.044, .050], [.044, .050], D, { smusso: .12 }); ferro(M, .18, 1.2); trave(M, V.add(G3, dirB, .820), V.add(G3, dirB, .860), [.078, .088], [.078, .088], D, { smusso: .15 }); for (const s of [1, -1]) piatto(M, V.add(V.add(C1, dirB, -.07), X, s * .052), V.add([0, ...PUNTA], X, s * .052), .009, .044, D); }); for (const s of [1, -1]) tornito(M, [[.044, -.008], [.044, .008], [0, .008]], 10, [s * .054, ...PUNTA], [s, 0, 0]);
    // martinetti: uno alza il braccio dalla colonna, l'altro apre il gomito
    const st = [0, .150, .255], a1 = A.p(.23, 0, -.165), b0 = A.p(.42, 0, -.150), b1 = B.p(sB(.68), 0, -.150);
    dipingi(M, nudo, () => { ferro(M, .18, 1.3); for (const s of [1, -1]) { fianco(M, [[.100, .080], [.100, .280], [.150, .300], [.200, .275], [.300, .085]], s * .052, .012); for (const [Q, q, w] of [[A, .23, -.165], [A, .42, -.150], [B, sB(.68), -.150]]) { const h = -Q.alta(q) / 2, c = [Q.p(q - .085, 0, h + .01), Q.p(q + .085, 0, h + .01), Q.p(q + .036, 0, w - .034), Q.p(q - .036, 0, w - .034)].map(p => [p[1], p[2]]); fianco(M, c, s * .046, .011); } } });
    const m1 = pressa(M, st, a1, { r: .050, canna: .56, q: X }), m2 = pressa(M, b0, b1, { r: .044, canna: .56, q: X });
    // tubi dell'olio: dal banco salgono sulla colonna, fanno la gola larga dietro il gomito e corrono sull'avambraccio fino al polipo
    const q = p => loc(p); for (let k = 0; k < 3; k++) { const x = -.030 + k * .030, u = q([.215 + k * .045, 1.02, -1.60]); flessibile(M, [u, [.16 + k * .012, .24, -.26 - k * .02], [.09 - k * .03, .45, -.235 - k * .012], A.p(.12, x, .155), A.p(.36, x, .125), A.p(L, x * 1.2, .130 + k * .022), V.add(G3, [x * 1.4, .125 + k * .028, -.140 - k * .028]), B.p(.07, x * 1.2, .148 + k * .022), B.p(.24, x, .112), B.p(.48, x, .103), B.p(.78, x, .090)], .0135, 2, 5); }
    ferro(M, .15, 1.4); for (const [Q, s, h] of [[A, .36, .125], [B, .28, .112], [B, .50, .103], [B, .78, .090]]) piatto(M, Q.p(s, -.066, h + .014), Q.p(s, .066, h + .014), .016, .003, Q.d(s));
    const o = B.p(.78, 0, .090); for (const x of [-.028, .028]) flessibile(M, [V.add(o, X, x), B.p(.98, x * 1.5, .115), B.p(1.18, x * 2.6, .110), V.add([0, ...PUNTA], [x * 3.6, .090, .05]), V.add([0, ...PUNTA], [x * 2.4, .070, .190])], .0125, 3, 5);
    flessibile(M, [A.p(.12, .080, .06), V.add(m1.fondo, [.10, .16, -.02]), V.add(m1.fondo, [.05, .02, .02]), m1.fondo], .0105, 4, 5); flessibile(M, [A.p(.30, -.080, .04), A.p(.36, -.125, -.06), V.add(m2.fondo, [-.07, -.03, .05]), m2.fondo], .0105, 4, 5); flessibile(M, [B.p(.56, -.072, .05), B.p(.62, -.120, -.08), V.add(m2.testa, [-.07, .02, .05]), m2.testa], .0105, 4, 5);
    M.con([0, ...PUNTA], ruota(-1.5708 - .02, 0, 0), 1.32, () => polipo(M, -.06));
    // tacche date a pennello sulla piattabanda di fianco: una ogni mezzo metro di sbraccio
    M.vernice([.30, .28, .23], .34, .7); for (const s of [1, -1]) for (let k = 0; k < 2; k++) pennellata(M, [[sB(.30 + k * .30), -.060], [sB(.30 + k * .30) + .01, .058 - .01 * k]], .028, (a, b) => B.p(a, s * (B.larga(a) + .001), b), [s, 0, 0]);
  });
  // due cime legano il polipo ai tubi del tetto: in viaggio non deve ballare
  M.stoffa([.17, .135, .088], .95); for (const [z, r, q] of [[.385, .285, .02], [.52, .275, -.03]]) { const c = qui([0, PUNTA[0], PUNTA[1] + z]), P = [[-.335, 1.535, c[2] + q], [-.375, 1.70, c[2] + q], [-.352, 1.835, c[2]]]; for (let k = 0; k <= 7; k++) { const a = mix(2.45, -.35, k / 7); P.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]]); } P.push([.385, 1.80, c[2]], [.345, 1.535, c[2] - q]); M.tubo(P, .0115, 5, { aperto: true }); }
  // banco di leve sul lato sinistro: guarda chi lavora dietro
  const Q = [.300, 1.000, -1.575]; M.con(Q, ruota(-.12, Math.PI - .10, 0), 1, () => banco(M)); dipingi(M, nudo, () => { ferro(M, .2, 1.2); M.tubo([[.300, .86, -1.56], [.300, 1.00, -1.575]], .020, 7); for (const x of [.22, .38]) piatto(M, [x, .87, -1.56], [x * .98 + .006, 1.0, -1.575], .012, .006, Z); });
  // lampada da lavoro a lampadina, bassa sulla colonna: illumina quello che la benna tira su da dietro
  faretto(M, [-.335, 1.05, -1.60], [-.12, -.10, -1], .060, [-.300, .87, -1.56], 10);
  // corrimano attorno alla ralla: ci si appende per salire, e porta le cime
  sabbiato(M, .22); M.tubo(piega([[.335, .87, -1.54], [.345, .945, -1.66], [.345, .945, -1.80], [-.42, .945, -1.80], [-.42, .945, -1.66], [-.340, .87, -1.54]], .08, 3), .0185, 8); lucido(M, .55); M.tubo([[.16, .945, -1.80], [-.10, .945, -1.80]], .0190, 8, { aperto: true });
  matassa(M, [-.130, .975, -1.800], .100, .36, 5, ruota(.05, .06, 0));
}

// ------------------------------------------------------------------ abitacolo
function abitacolo(M) {
  // sedile dell'autobus, coricato e saldato su due traverse
  dipingi(M, cotta({ luce: .5 }), () => M.con([0, .468, -.075], ruota(-.13, 0, 0), 1, () => sedileBus(M, { gambe: false, seme: 2, col: [.055, .050, .042], stoffa: [.075, .052, .034] }))); ferro(M, .22, 1.1); for (const z of [.02, -.20]) M.tubo([[-.40, .400, z], [.40, .400, z]], .015, 6); M.due(() => { M.tubo([[.16, .40, .02], [.16, .445, .02]], .012, 5); M.tubo([[.16, .40, -.20], [.16, .462, -.20]], .012, 5); M.tubo([[.17, .40, -.20], [.175, .80, -.395]], .012, 6); });
  // cinture a quattro punti con la fibbia
  M.stoffa([.115, .092, .062], .85); const cinta = (c, w) => { const q = morbida(c, 3); M.griglia((i, j) => { const d = V.n(V.x(V.sub(q[Math.min(q.length - 1, i + 1)], q[Math.max(0, i - 1)]), [0, .5, 1])); return V.add(q[i], d, (j - .5) * w); }, q.length - 1, 1, { gira: true }); };
  M.due(() => { cinta([[.085, 1.075, -.455], [.085, 1.02, -.385], [.095, .85, -.345], [.098, .68, -.300], [.075, .56, -.235], [.018, .512, -.105]], .044); cinta([[.215, .50, -.255], [.150, .520, -.200], [.085, .515, -.140], [.018, .510, -.100]], .040); });
  lucido(M, .7); M.tornio([[.030, 0], [.030, .008], [.024, .013], [.0003, .014]], 12, [0, .508, -.098], V.n([0, 1, .3]));
  // quadro degli strumenti in una scatola di lamiera, con la sua visiera
  const P = [0, .955, .43], c = Math.cos(.30), s = Math.sin(.30); M.con(P, q => [-q[0], q[1] * c + q[2] * s, q[1] * s - q[2] * c], 1, () => dipingi(M, isole(TURCHESE, { t: .12, f: 7 }), () => {
    grafite(M, .2, 1.2); trave(M, [0, 0, -.075], [0, 0, -.006], [.110, .055], [.152, .082], Y, { smusso: .16 }); ferro(M, .2, .9); for (const g of [1, -1]) { trave(M, [-.150, g * .076, 0], [.150, g * .076, 0], [.010, .006], [.010, .006]); trave(M, [g * .143, -.075, 0], [g * .143, .075, 0], [.006, .010], [.006, .010], Z); }
    grafite(M, .2, 1.2); lamiera(M, (u, v) => { const x = mix(-.160, .160, u); return [x, .088 + .012 * (1 - (x / .16) ** 2), mix(-.07, .065, v)]; }, 8, 2, .003, { gira: true, filo: .004, lati: ['v1'] });
  }));
  // traversa del cruscotto fasciata; a sinistra i manometri dell'olio della gru, a destra una bussola di bordo sul suo braccetto
  ferro(M, .2); M.tubo([[.415, .875, .50], [-.415, .875, .50]], .019, 9); M.stoffa(CUOIO, .8); fascia(M, [.17, .875, .50], [.40, .875, .50], .019, 9); M.stoffa(TELA, .95); fascia(M, [-.24, .875, .50], [-.17, .875, .50], .019, 3);
  dipingi(M, nudo, () => { ferro(M, .2, 1.2); piatto(M, [.275, .88, .505], [.275, 1.045, .478], .095, .003, Z); }); for (const [x, y, r, a] of [[.225, .975, .040, 2.0], [.322, .985, .046, .7]]) manometro(M, [x, y, .452], [-.25, .15, -1], r, a);
  ferro(M, .2, 1.1); M.tubo([[-.30, .875, .50], [-.292, .965, .478]], .010, 6); ottone(M); M.tornio([[.0003, -.030], [.030, -.022], [.048, .0], [.050, .018], [.043, .022]], 14, [-.292, .985, .470], [0, 1, -.35]); M.stoffa([.05, .046, .038], .4); M.tornio([[.043, .019], [.0003, .024]], 14, [-.292, .985, .470], [0, 1, -.35]);
  // piantone dello sterzo con la sua scatola, pedali, leva del cambio, freno a mano, estintore
  ferro(M, .2); M.tubo([[0, .850, .49], [.02, .60, 1.05]], .012, 7); for (const [x, z] of [[-.13, .80], [-.02, .82], [.12, .82]]) { ferro(M, .2); M.tubo([[x, .73, z + .10], [x, .56, z]], .009, 6); lucido(M, .5); trave(M, [x, .60, z + .004], [x, .50, z - .018], [.032, .005], [.036, .005], Z); }
  ferro(M, .2, 1.2); M.tubo(morbida([[-.29, .385, .16], [-.285, .60, .19], [-.27, .78, .16]], 4), .010, 7); ottone(M); dado(M, [-.268, .785, .157], Y, .022); ferro(M, .2); M.tubo([[.27, .40, .02], [.275, .62, .15]], .011, 7); gomma(M); M.tubo([[.273, .57, .12], [.277, .67, .18]], .016, 8);
  M.vernice([.095, .024, .016], .30, .5); M.tornio([[.0003, 0], [.045, .004], [.050, .02], [.050, .24], [.038, .275], [.016, .29], [.016, .31], [.0003, .31]], 12, [.335, .40, -.25], [0, 1, .05]); ferro(M, .2); trave(M, [.335, .705, -.27], [.335, .72, -.18], [.010, .006], [.012, .004]);
  // cuoio dove può battere la testa, e la maniglia a cinghia dell'autobus: serve per tirarsi fuori
  const mon = t => V.mix([.42, .86, .52], [.345, 1.50, .20], t); M.stoffa(CUOIO, .85); fascia(M, mon(.42), mon(.80), .024, 7);
  M.stoffa([.05, .045, .04], .7); trave(M, [-.235, 1.525, .130], [-.235, 1.395, .130], [.012, .003], [.012, .003], Z); M.mat([.15, .13, .095], .45, 0, 0, TIPO.GOMMA); M.tubo([[-.235, 1.400, .130], [-.235, 1.383, .100], [-.235, 1.315, .072], [-.235, 1.302, .092], [-.235, 1.302, .168], [-.235, 1.315, .188], [-.235, 1.383, .160], [-.235, 1.400, .130]], .0085, 6, { aperto: true });
  frusta(M, [-.345, 1.560, -.585], 1.15);
}

// ------------------------------------------------------------------ portamozzo, disco del freno e parafango: seguono la ruota (e devono essere uguali davanti e dietro)
function mozzo(r, b, R, ap) {
  const M = new Modello(), xi = -b - .040; ferro(M, .22, 1.1); M.tornio([[.0003, xi - .015], [.040, xi - .015], [.050, xi], [.050, -b * .3], [.0003, -b * .3]], 12, [0, 0, 0], [1, 0, 0]); trave(M, [xi, -.115, 0], [xi, .15, 0], [.014, .032], [.014, .026], [0, 0, 1], { stazioni: [[0, .8], [.12, 1], [.45, 1.5], [.9, 1], [1, .8]] });
  lucido(M, .55); M.tornio([[.07, -b - .004], [r * .34, -b - .004], [r * .345, -b], [r * .34, -b + .006], [.07, -b + .006]], 24, [0, 0, 0], [1, 0, 0]); ferro(M, .25, 1.4); trave(M, [-b, r * .30, -.055], [-b, r * .30, .055], [.026, .030], [.026, .030], [1, 0, 0]);
  // parafango: una striscia di fianco d'autobus calandrata; la nervatura in mezzo la tiene rigida, la toppa è di un'altra lamiera
  const vv = [0, .10, .41, .455, .545, .59, .90, 1], F = (u, v, alza = 0) => { const a = mix(-ap, ap, u), t = v * 2 - 1, q = R + alza - .032 * Math.abs(t) ** 3 + .012 * Math.exp(-((t / .13) ** 2)) + .05 * Math.max(0, Math.abs(u * 2 - 1) - .8) + .010 * rum(u * 5 + 2, v * 3); return [b * mix(-1.02, .88, v), Math.cos(a) * q, Math.sin(a) * q]; };
  dipingi(M, isole(TURCHESE, { t: .20, f: 3.6 }), () => { grafite(M, .22); lamiera(M, (u, v) => F(u, vv[Math.round(v * 7)]), 14, 7, .004, { buco: (i, j) => i === 13 && j === 6, dentro: () => ferro(M, .3), filo: .0055, lati: ['v0', 'v1'] }); });
  sabbiato(M, .24, .9); lamiera(M, (u, v) => F(mix(.10, .31, u), mix(.60, .95, v), .007), 4, 2, .003); ferro(M, .22, 1.1); for (const u of [.13, .28]) for (const v of [.66, .89]) dado(M, F(u, v, .007), [0, Math.cos(mix(-ap, ap, u)), Math.sin(mix(-ap, ap, u))], .008);
  ferro(M, .22, 1.1); for (const g of [1, -1]) { const a = g * ap * .62, q = R - .034; M.tubo(piega([[xi, .10, g * .012], [xi - .004, Math.cos(a) * q * .82, Math.sin(a) * q * .82], [-b * .98, Math.cos(a) * q, Math.sin(a) * q], [-b * .35, Math.cos(a) * (q + .026), Math.sin(a) * (q + .026)]], .05, 3), .0095, 7); for (const x of [-.72, -.30]) dado(M, [b * x, Math.cos(a) * (R + (x < -.5 ? -.010 : .001)), Math.sin(a) * (R + (x < -.5 ? -.010 : .001))], [0, Math.cos(a), Math.sin(a)], .010); }
  return M.fine();
}

/** Tutto ciò che è fisso alla cassa */
const corpo = () => { const M = new Modello(); telaio(M); muso(M); fianchi(M); tetto(M); retro(M); gru(M); abitacolo(M); return M.fine(); };
export const PARTI = { telaio, muso, fianchi, tetto, retro, gru, abitacolo };

export default {
  id: 'scorpione', nome: 'Scorpione', corpo, vetri: null,
  P: {
    massa: 780, inerzia: [1180, 900, 290], baricentro: [0, .50, -.10], aereo: { cxA: 1.42 },
    assi: [
      { z: 1.25, x: .82, r: .36, largo: .11, inerzia: 1.3, sterza: 1, trazione: 0, freno: 780, molla: 11400, compr: 1090, estens: 1500, barra: 2600, finecorsa: 170000, aderenza: 1.02, attacco: .80, su: .26, giu: .30 },
      { z: -1.15, x: .86, r: .44, largo: .17, inerzia: 3.0, sterza: 0, trazione: 1, freno: 520, molla: 14800, compr: 1430, estens: 1950, barra: 1500, finecorsa: 210000, aderenza: 1.25, attacco: .90, su: .26, giu: .30 },
    ],
    ruota: { rilassamento: .30, sensibilitaCarico: .08 },
    motore: { coppia: [[800, 170], [1500, 235], [2500, 295], [3500, 330], [4200, 340], [5000, 328], [5800, 300], [6500, 262], [7000, 215], [7400, 120]], minimo: 900, limite: 7000, inerzia: .13, attrito: [11, .0095] },
    cambio: { rapporti: [2.9, 2.0, 1.52, 1.23], retro: -2.6, finale: 4.6, rendimento: .88, tempoCambiata: .24, attesaMinima: .7, salita: [2900, 6650], scalata: [1500, 4300], convertitore: { capacita: .0030, moltiplica: 1.7, blocco: 14 }, differenziale: { precarico: 45, rigidezza: 32, massimo: 420 } },
    freni: { stazionamento: 330, accompagna: 120 }, sterzo: { angoloMax: 35, margine: 1.15, andata: 4.2, andataVeloce: 2.6, ritorno: 6, autoallineamento: .66 },
    aiuto: { imbardata: 2500, tagliaGas: .6, slipMax: 2.6, massimo: 3000 },
    gusci: [ // telaio con muso, torrette delle molle e paraurti; gabbia; colonna della gru con il gomito. L'avambraccio sul tetto resta fuori: è snodato e cede
      [[.40, .37, .95], [.40, .37, -1.2], [.30, .36, 1.87], [.30, .60, 1.87], [.40, .45, -1.88], [.40, .95, -1.86], [.81, .42, .58], [.81, .42, -.50], [.90, .66, 1.40], [1.0, .74, -1.40], [.17, .86, 1.57], [.45, 1.12, .93], [.38, .72, 1.62]],
      [[.46, .80, .50], [.47, .80, -.62], [.41, 1.60, .22], [.35, 1.68, -.50], [.34, .88, -1.42], [.43, 1.38, -.96], [.36, 1.50, -.85]],
      [[.24, .90, -1.18], [.24, .90, -1.62], [.24, 2.0, -1.40], [.20, 2.40, -1.60], [.20, 2.40, -1.88], [.22, 1.9, -1.84]],
    ],
  },
  ruote: [() => ruotaMezzo({ r: .36, b: .11, cerchio: .20, disegno: 'blocchi', n: 18, vernice: GRAFITE, ruggine: .30, fori: 6, dentro: .45, leggera: true }), () => ruotaMezzo({ r: .44, b: .17, cerchio: .235, disegno: 'pale', n: 18, alt: .034, vernice: GRAFITE, ruggine: .30, fori: 8, dentro: .55, anello: true, bulloni: 12 })],
  mozzi: [() => mozzo(.36, .11, .425, .86), () => mozzo(.44, .17, .505, .80)],
  sosp: [
    { t: 'coil', col: [.052, .048, .043], asse: 0, su: MOLLA_ANT, giu: [-.25, -.07, -.02], r: .030, molla: .056, giri: 9, filo: .0095, colMolla: [.085, .032, .022] },
    { t: 'braccio', asse: 0, su: [.18, .43, 1.42], giu: [-.17, -.10, .02], r: .017 }, { t: 'braccio', asse: 0, su: [.21, .41, .98], giu: [-.17, -.10, -.02], r: .017 },
    { t: 'braccio', asse: 0, su: [.19, .70, 1.36], giu: [-.18, .13, .01], r: .014 }, { t: 'braccio', asse: 0, su: [.22, .72, 1.04], giu: [-.18, .13, -.01], r: .014 },
    { t: 'coil', col: [.052, .048, .043], asse: 1, su: MOLLA_POST, giu: [-.27, .06, .06], r: .034, molla: .064, giri: 10, filo: .011, colMolla: [.085, .032, .022] },
    { t: 'braccio', asse: 1, su: [.44, .47, -.42], giu: [-.24, -.02, .02], r: .030, scatolato: 1.5 }, { t: 'braccio', asse: 1, su: [.16, .40, -1.32], giu: [-.22, -.10, -.06], r: .015 },
    { t: 'braccio', asse: 1, su: [.21, .68, -1.30], giu: [-.22, .12, -.05], r: .014 }, { t: 'braccio', asse: 1, su: [.12, .47, -1.15], giu: [-.20, 0, 0], r: .021 },
  ],
  volante: { p: [0, .935, .29], inc: .42, s: .9 }, strumenti: { p: [0, .955, .43], inc: .30, s: .85, max: 200, giri: 8 },
  basso: [.60, .32], vista: { dist: 5.2, alt: 2.1, mira: 1.05, dentro: [0, 1.19, -.28], inc: .06, siede: { piedi: [.48, .44], schiena: .36 } }, ombra: [.45, 1.6, .6, .7],
  scorte: [{ p: [-.02, 1.690, -.115], rot: [0, 0, Math.PI / 2], asse: 0, s: 1 }],
  fiamme: BOCCHE.map((p, k) => ({ p, d: DRITTO, r: .045, l: .62 - .08 * k, quando: 'cambio', due: true })), fumo: [{ p: BOCCHE[0], due: true, col: [.05, .045, .04], quanto: .6 }],
  prove: { t100: [3.8, 5.4], vmax: [160, 200], frena: [36, 52], pendenza: 26, gradino: .5 },
};
