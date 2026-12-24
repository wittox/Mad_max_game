// Scorpione: buggy da deserto di soli tubi. La coda corazzata sale dal retro e si piega sopra il pilota; davanti, due chele di lamiera dentata.
import { Modello, TIPO, V, mix, sm, morbida, ruota, curvaPunti } from '../attrezzi.js';
import { ruotaMezzo, motoreV } from '../pezzi.js';
import { rum } from '../rumore.js';
import { TURCHESE, ACQUA, CREMA, OCRA, ROSSO, TELA, CUOIO, piega, solido, trave, lamiera, pennellata, fanalino, occhio, dado, fascia, cordone, orecchie, fazzoletto, chela, coda, corna } from './_scorpione_forma.js';

// attacchi alti delle molle, davanti e dietro: servono al telaio e alle sospensioni
const MOLLA_ANT = [.42, 1.06, .95], NODO_ANT = [.405, 1.112, .938], MOLLA_POST = [.42, 1.34, -.92];

// ------------------------------------------------------------------ telaio a gabbia: tubi dipinti, diagonali di ferro nudo, fazzoletti, saldature
function telaio(M) {
  const T = (r, ...p) => M.tubo(piega(p, .09, 2), r, r > .019 ? 9 : 7);
  M.vernice(TURCHESE, .44);
  M.due(() => {
    T(.022, [.16, .43, 1.44], [.20, .40, 1.02], [.40, .39, .62], [.42, .39, -.58], [.30, .41, -1.08], [.27, .43, -1.42]);
    T(.021, [.17, .72, 1.42], [.22, .76, 1.02], [.42, .86, .52], [.455, .80, -.08], [.455, .80, -.60], [.33, .86, -1.40]);
    T(.022, [.42, .86, .52], [.345, 1.50, .20], [.33, 1.54, -.10], [.33, 1.53, -.60]);
    T(.021, [.33, 1.53, -.60], [.40, 1.33, -.95], [.33, .86, -1.40]);
  });
  T(.024, [.42, .39, -.60], [.46, .82, -.60], [.44, 1.22, -.60], [.33, 1.53, -.60], [-.33, 1.53, -.60], [-.44, 1.22, -.60], [-.46, .82, -.60], [-.42, .39, -.60]);
  T(.021, [.345, 1.50, .20], [-.345, 1.50, .20]); T(.019, [.40, 1.33, -.95], [-.40, 1.33, -.95]);
  M.ferro(.55, [.21, .195, .18]);
  M.due(() => {
    T(.017, [.42, .86, .52], [.40, .39, .56]); T(.017, [.22, .76, 1.02], [.20, .40, 1.02]); T(.017, [.17, .72, 1.42], [.16, .43, 1.44]); T(.018, [.33, .86, -1.40], [.27, .43, -1.42]); T(.016, [.455, .80, -.54], [.41, .40, .50]);
    T(.017, [.21, .76, 1.05], NODO_ANT); T(.016, NODO_ANT, [.41, .90, .54]); T(.016, NODO_ANT, [.18, .73, 1.34]); T(.015, [.44, 1.22, -.60], [.36, 1.02, -1.25]);
    // forcelle in cima alle molle, attacchi dei bracci
    orecchie(M, MOLLA_ANT, [1, 0, 0], [-.2, 1, -.2], { w: .040, h: .022, l: .056 }); trave(M, [.360, 1.112, .938], [.460, 1.114, .938], [.026, .007], [.026, .007]); orecchie(M, MOLLA_POST, [1, 0, 0], [0, .1, -1], { w: .040, h: .022, l: .035 });
    for (const p of [[.18, .43, 1.42], [.21, .41, .98], [.19, .70, 1.36], [.22, .72, 1.04]]) orecchie(M, p, [0, 0, 1], [-1, .1, 0], { w: .022, h: .018, l: .03 });
    orecchie(M, [.44, .47, -.42], [1, .3, 0], [0, -.4, 1], { w: .036, h: .026, l: .05 }); orecchie(M, [.16, .40, -1.32], [0, 0, 1], [1, .1, 0], { w: .020, l: .10, h: .016 }); orecchie(M, [.21, .68, -1.30], [0, 0, 1], [1, .3, 0], { w: .020, l: .10, h: .016 });
    // fazzoletti con il foro
    M.ferro(.6, [.23, .21, .19]); fazzoletto(M, [.355, 1.47, .20], [.355, 1.50, .05], [.375, 1.33, .28], .005, .018); fazzoletto(M, [.455, .80, -.47], [.455, .80, -.58], [.445, .93, -.60], .005, .014); fazzoletto(M, [.40, 1.33, -.95], [.375, 1.41, -.81], [.385, 1.23, -1.05], .005, .014);
    fazzoletto(M, [.41, .88, .52], [.435, .84, .36], [.405, .99, .45], .005, .016); fazzoletto(M, [.25, .43, -1.42], [.11, .43, -1.42], [.27, .57, -1.415], .005, .016);
    for (const [p, d, r] of [[[.40, 1.325, -.955], [1, 0, 0], .019], [[.42, .87, .515], [-.1, .9, -.4], .022], [[.33, 1.515, -.62], [.2, -.5, -.85], .021], [[.455, .80, -.575], [0, 0, 1], .021]]) cordone(M, p, d, r);
  });
  for (const [x, y, z] of [[.16, .43, 1.44], [.17, .72, 1.42], [.20, .40, 1.02], [.22, .76, 1.02], [.41, .39, .60], [.41, .39, -.56], [.30, .41, -1.10], [.27, .43, -1.42], [.33, .86, -1.40]]) T(.017, [x, y, z], [-x, y, z]);
  // fondo: lamiera striata e paramotore piegato in su davanti
  M.ferro(.65, [.17, .16, .15]); lamiera(M, (u, v) => { const z = mix(-.58, 1.0, v), x = mix(.395, z > .6 ? mix(.39, .19, (z - .6) / .4) : .40, 1) * mix(1, -1, u); return [x, .374 + .004 * rum(x * 5, z * 5), z]; }, 6, 8, .004, { gira: false, dentro: () => M.ferro(.75, [.15, .14, .13]) });
  M.ferro(.4, [.34, .32, .29], .4); lamiera(M, (u, v) => { const z = mix(1.02, 1.56, v), x = mix(-.17, .17, u); return [x * (1 - .1 * v), .383 + .15 * v ** 2.2 + .006 * rum(x * 9, z * 9), z]; }, 5, 6, .005, { dentro: () => M.ferro(.6), buco: (i, j) => (j === 2 || j === 4) && (i === 1 || i === 3) });
}

// ------------------------------------------------------------------ muso: scudi accavallati come il dorso di uno scorpione, con gli occhi sopra
const tY = [[.48, .95], [.65, .935], [.85, .91], [1.05, .875], [1.25, .815], [1.45, .735], [1.60, .655]], tX = [[.48, .42], [.65, .36], [.85, .295], [1.05, .26], [1.25, .24], [1.45, .215], [1.60, .17]], tB = [[.48, .80], [.65, .78], [.85, .77], [1.05, .77], [1.25, .75], [1.40, .68], [1.60, .575]];
const dorso = (a, z, alza = 0) => { const s = Math.sin(a), c = Math.cos(a), e = .62, x = Math.sign(s) * Math.abs(s) ** e, y = Math.abs(c) ** e, yb = curvaPunti(tB, z); return [x * (curvaPunti(tX, z) + alza), yb + (curvaPunti(tY, z) - yb + alza) * y, z]; };
const UM = [0, .06, .14, .24, .34, .41, .414, .458, .462, .5, .538, .542, .586, .59, .66, .76, .86, .94, 1]; // colonne degli scudi: fitte dove passano le due strisce
function muso(M) {
  [[.50, .84, TURCHESE], [.79, 1.08, ACQUA], [1.03, 1.29, TURCHESE], [1.24, 1.60, TURCHESE]].forEach(([z0, z1, col], k) => {
    M.vernice(col, .42); lamiera(M, (u, v) => { const w = UM[Math.round(u * 18)], z = mix(z0, z1, v) - (k === 3 ? .055 * v ** 4 * Math.exp(-(((w - .5) / .12) ** 2)) : 0); return dorso(mix(1.5708, -1.5708, w), z, .021 * (1 - v) ** 1.5 + .007 * rum(w * 4 + k * 7, z * 7)); }, 18, 4, .005, { filo: .0055, lati: ['v0'], colore: i => i >= 6 && i <= 7 || i >= 11 && i <= 12 ? CREMA : col });
    M.ferro(.4, [.165, .155, .145]); for (const a of [-1.35, -.9, .9, 1.35]) { const p = dorso(a, z0 + .035, .019), q = dorso(a, z0 + .036, .06); dado(M, p, V.sub(q, p), .0085); }
  });
  M.due(() => {
    // occhi: due fari grandi sotto la visiera, tre piccoli per lato
    occhio(M, [.090, .778, 1.480], [.13, -.02, 1], .054, ROSSO);
    M.ferro(.5, [.13, .12, .11]); for (const [z, r] of [[1.39, .025], [1.325, .021], [1.27, .018]]) fanalino(M, dorso(1.0, z, .026), [.42, .30, .85], r, TIPO.FARO, [.40, .24, .08], 10);
    // ganci di traino, sembrano le zanne; tubi che proteggono il muso
    M.ferro(.45, [.165, .155, .145]); trave(M, [.085, .46, 1.44], [.085, .485, 1.57], [.007, .026], [.007, .030]); M.tubo(morbida([[.085, .50, 1.555], [.085, .515, 1.60], [.080, .485, 1.635], [.075, .455, 1.61]], 4), t => .011 * (1 - .45 * t), 7);
    M.ferro(.55, [.20, .185, .17]); M.tubo(piega([[.155, .45, 1.45], [.150, .56, 1.655], [.145, .665, 1.645], [.165, .72, 1.44]], .06, 3), .013, 7);
  });
  // visiera piegata a V sopra i due fari: dà lo sguardo cattivo
  M.vernice(TURCHESE, .45); lamiera(M, (u, v) => { const e = mix(1, -1, u), a = Math.abs(e), d = dorso(e * .95, 1.33 - .05 * a, .010), f = [e * .172, .800 + .070 * Math.min(1, a * 1.1) ** .9, 1.585 - .085 * a * a]; return V.add(V.mix(d, f, v), [0, .016 * Math.sin(v * 3.14), 0]); }, 12, 3, .005, { filo: .005, lati: ['v1'] }); M.ferro(.4, [.165, .155, .145]); for (const e of [.62, -.62]) { const q = dorso(e * .95, 1.33 - .02, .014); dado(M, q, [e * .5, 1, .1], .010); }
  M.ferro(.55, [.20, .185, .17]); M.tubo([[.15, .575, 1.655], [-.15, .575, 1.655]], .012, 7); M.tubo(piega([[.145, .665, 1.645], [.08, .672, 1.665], [-.08, .672, 1.665], [-.145, .665, 1.645]], .05, 2), .012, 7);
  // griglia di tondino davanti al telaio
  M.ferro(.6, [.16, .15, .14]); for (let k = -3; k <= 3; k++) M.tubo([[k * .040, .45, 1.462], [k * .037, .62, 1.515 - .004 * Math.abs(k)]], .0055, 5);
}

// ------------------------------------------------------------------ fianchi: portiera dipinta, cartello stradale, zampe paracolpi
function fianchi(M) {
  const xf = z => mix(.480, .447, sm(.05, .55, z)), F = (z, y) => [xf(z) + .004 + .012 * Math.sin((y - .43) / .36 * 3.14) + .006 * rum(z * 5 + 3, y * 5) - .007 * Math.exp(-(((y - .565) / .016) ** 2)), y, z];
  M.vernice(TURCHESE, .40); lamiera(M, (u, v) => F(mix(.52, -.55, u) - .05 * v * (u > .9 ? 1 : 0), mix(.415, .795 + .035 * sm(.6, 0, u) - .05 * Math.exp(-(((u - .52) / .17) ** 2)), v)), 16, 9, .004, { filo: .0045, lati: ['v1'] });
  M.ferro(.4, [.165, .155, .145]); for (const z of [.44, .20, -.05, -.30, -.50]) dado(M, V.add(F(z, .44), [.001, 0, 0]), [1, 0, 0], .009); for (const z of [.44, -.46]) dado(M, V.add(F(z, .735), [.001, 0, 0]), [1, 0, 0], .009);
  // segno dello scorpione dato a pennello, e le tacche di chi l'ha guidata prima
  M.vernice(CREMA, .44); const seg = (pt, w) => pennellata(M, pt, w, (a, b) => F(a, b), [1, 0, 0]), o = (q, z0 = .02, y0 = .60, k = .115) => q.map(([a, b]) => [z0 - a * k, y0 + b * k]);
  for (const g of [0, .72]) seg(o([[g - 1.2, -.62], [g - 1.2, .55], [g - 1.02, .92], [g - .72, .92], [g - .55, .62], [g - .55, -.62]]), .021); seg(o([[.17, .55], [.32, .92], [.62, .90], [.78, .55], [.78, -.45], [.98, -.78], [1.35, -.70], [1.55, -.25]]), .021); seg(o([[1.28, -.30], [1.56, -.18], [1.70, -.52]]), .017);
  for (let k = 0; k < 4; k++) seg([[-.30 - k * .026, .655 + .004 * (k % 2)], [-.304 - k * .026, .735]], .0085); seg([[-.285, .675], [-.40, .715]], .0085);
  M.mx = -1; // a destra: un vecchio cartello di curva pericolosa, tagliato e legato
  M.vernice(OCRA, .5); const G = (z, y) => [xf(z) + .006 + .008 * rum(z * 4, y * 6), y, z]; lamiera(M, (u, v) => { const z = mix(.36, -.42, u), y = mix(.46, .77, v) + .035 * (z + .1); return G(z, y); }, 10, 5, .003, { filo: .004, lati: ['v1', 'v0'] });
  M.vernice([.035, .032, .030], .5); for (let k = 0; k < 3; k++) { const z = .24 - k * .22; seg([[z, .50 + .035 * z], [z - .085, .615 + .035 * z], [z, .73 + .035 * z]], .055); }
  M.ferro(.4, [.165, .155, .145]); for (const z of [.33, -.39]) for (const y of [.485, .735]) dado(M, V.add(G(z, y + .035 * z), [.002, 0, 0]), [1, 0, 0], .009); M.mx = 1;
  // zampe: tre per lato, con il ginocchio in alto e il piede saldato al tubo paracolpi
  M.due(() => {
    [[.42, .57], [.03, .06], [-.36, -.47]].forEach(([z0, z1]) => {
      const a = [.462, .80, z0], g = [.665, .885, mix(z0, z1, .5)], c = [.805, .415, z1]; M.vernice(TURCHESE, .55); M.tubo([a, V.mix(a, g, .5), g], t => .021 - .003 * t, 8); M.ferro(.55, [.21, .195, .18]); M.tubo(piega([g, V.add(V.mix(g, c, .35), [.022, .02, 0]), c], .2, 3), t => .018 - .008 * t, 8);
      const d = V.n([.05, 0, 1]); M.ferro(.4, [.165, .155, .145]); M.tornio([[.0003, -.028], [.026, -.028], [.031, -.021], [.031, .021], [.026, .028], [.0003, .028]], 9, g, d); dado(M, V.add(g, d, .028), d, .012); dado(M, V.add(g, d, -.028), V.per(d, -1), .012); trave(M, [.44, .80, z0], [.505, .818, mix(z0, z1, .12)], [.030, .028], [.024, .025]);
    });
    M.ferro(.5, [.20, .185, .17]); M.tubo(piega([[.40, .40, .66], [.80, .41, .60], [.805, .41, -.50], [.42, .40, -.57]], .10, 4), .018, 9);
  });
}

// ------------------------------------------------------------------ tetto di lamiera, telo arrotolato, scudo dietro la schiena
function tetto(M) {
  M.vernice(TURCHESE, .46); lamiera(M, (u, v) => { const x = mix(.335, -.335, u), z = mix(-.625, .205, v); return [x, 1.556 + .020 * (1 - (x / .34) ** 2) - .048 * sm(-.08, .2, z) + .007 * rum(x * 5, z * 5) + .006 * Math.exp(-(((Math.abs(x) - .17) / .014) ** 2)), z]; }, 12, 8, .004, { filo: .005 });
  M.ferro(.4, [.165, .155, .145]); M.due(() => { for (const z of [.13, -.15, -.42]) dado(M, [.312, 1.565 - .045 * sm(-.08, .2, z), z], [.1, 1, 0], .009); });
  // telo legato con due cinghie
  const a = [.31, 1.625, -.50], b = [-.27, 1.63, -.47]; M.stoffa(TELA, .95); M.griglia((i, j) => { const w = i / 12 * 6.28318, t = j / 14, st = Math.exp(-(((t - .22) / .035) ** 2)) + Math.exp(-(((t - .76) / .035) ** 2)), q = (.066 + .006 * Math.sin(w * 3 + t * 9) + .004 * Math.sin(w * 7)) * (1 - .22 * st) * (j === 0 || j === 14 ? .86 : 1), p = V.mix(a, b, t); return [p[0], p[1] + Math.cos(w) * q * .92, p[2] + Math.sin(w) * q * 1.08]; }, 12, 14, { chiusa: true, gira: true });
  for (const [p, s] of [[a, 1], [b, -1]]) { const g = []; for (let k = 0; k <= 18; k++) { const w = k / 18 * 6.28318 * 2.4, q = .055 * (1 - k / 20); g.push([p[0] - s * .004 + s * .003 * (k % 2), p[1] + Math.cos(w) * q * .9, p[2] + Math.sin(w) * q]); } M.stoffa([.10, .075, .045]); M.poli(Array.from({ length: 12 }, (_, k) => [p[0] - s * .006, p[1] + Math.cos(k * .5236) * .056, p[2] + Math.sin(k * .5236) * .061]), [s, 0, 0]); M.stoffa(TELA, .95); M.tubo(g, .005, 3); }
  M.stoffa(CUOIO, .7); for (const t of [.22, .76]) { const p = V.mix(a, b, t), g = []; for (let k = 0; k <= 12; k++) { const w = k / 12 * 6.28318; g.push([p[0], p[1] + Math.cos(w) * .056, p[2] + Math.sin(w) * .062]); } M.tubo(g, .0065, 5, { aperto: true }); M.tubo([V.add(p, [0, -.05, .03]), [p[0] + .02, 1.535, p[2] - .03]], .0055, 5); }
  // scudo: divide il pilota dal motore, con le feritoie
  M.vernice(ACQUA, .46); const xs = y => mix(.452, .425, sm(.85, 1.32, y)); lamiera(M, (u, v) => { const y = mix(.82, 1.34, v); return [xs(y) * mix(1, -1, u), y, -.632 - .010 * Math.sin(u * 3.14) - .006 * rum(u * 5, y * 6)]; }, 12, 8, .004, { filo: .005, lati: ['v1'], buco: (i, j) => j === 4 && (i > 1 && i < 5 || i > 6 && i < 10), dentro: () => M.vernice(TURCHESE, .55) });
}

// ------------------------------------------------------------------ retro: motore, scarichi, radiatore, serbatoio, paraurti
function retro(M) {
  // le pulegge finirebbero nell'abitacolo dietro lo scudo, dove non si vedono: via
  const prima = M.i.length; motoreV(M, [0, .47, -.90], null, .90, { cil: 6, colore: [.060, .055, .050], coperchi: ROSSO, collettori: null, presa: false }); const T = M.i.splice(prima); for (let k = 0; k < T.length; k += 3) if (Math.max(M.p[T[k] * 3 + 2], M.p[T[k + 1] * 3 + 2]) < -.637) M.i.push(T[k], T[k + 1], T[k + 2]);
  // filtro dell'aria a pieghe, con il coperchio lucido
  const F = Array.from({ length: 32 }, (_, k) => [Math.cos(k * .19635) * (k % 2 ? .125 : .108), Math.sin(k * .19635) * (k % 2 ? .125 : .108)]); M.stoffa([.42, .33, .20], .95); solido(M, [.875, .955].map(y => F.map(([x, z]) => [x, y, z - .90])), { tappi: false });
  M.cromo(.35); M.tornio([[.118, -.012], [.132, -.010], [.134, .004], [.122, .014], [.060, .024], [.016, .026], [.014, .040], [.0003, .042]], 18, [0, .962, -.90], [0, 1, 0]); M.ferro(.4); M.tornio([[.06, 0], [.13, .012], [.134, .022], [.12, .026]], 18, [0, .855, -.90], [0, 1, 0]);
  M.due(s => {
    // tre collettori per lato, fasciati, e marmitta corta tagliata a becco
    M.caldo([.26, .20, .16]); for (const z of [-1.044, -.90, -.756]) M.tubo(morbida([[.245, .79, z], [.30, .735, z], [.365, .705, z - .06], [.41, .725, mix(z, -1.17, .72)], [.43, .765, -1.22]], 2), .021, 7, { aperto: true });
    M.stoffa([.33, .27, .18], .95); fascia(M, [.424, .748, -1.17], [.438, .782, -1.245], .036, 4, 9);
    const a = [.435, .775, -1.23], d = V.n([.16, .42, -.89]); M.ferro(.5, s > 0 ? [.30, .28, .26] : [.20, .185, .17]); M.tornio([[.034, -.02], [.040, 0], [.060, .035], [.062, .05], [.062, .12], [.066, .125], [.066, .145], [.062, .15], [.062, .26], [.058, .28], [.036, .30]], 14, a, d);
    M.caldo([.26, .20, .16]); M.tornio([[.034, .29], [.036, .30], [.036, .41], [.031, .41], [.031, .30]], 12, a, d); trave(M, V.add(a, d, .13), [.35, .90, -1.37], [.010, .004], [.010, .004]);
    // semiassi: flange del cambio
    M.ferro(.5, [.22, .205, .19]); M.tornio([[.075, 0], [.075, .045], [.045, .055], [.045, .085], [.0003, .085]], 10, [.055, .47, -1.15], [1, 0, 0]); for (let k = 0; k < 6; k++) dado(M, [.10, .47 + Math.cos(k * 1.047) * .062, -1.15 + Math.sin(k * 1.047) * .062], [1, 0, 0], .008);
  });
  // cambio fuso, con le nervature
  M.ferro(.5, [.19, .18, .168], .55); solido(M, [[-1.05, .15, .13], [-1.10, .13, .13], [-1.20, .115, .12], [-1.215, .125, .13], [-1.23, .11, .115], [-1.36, .085, .09], [-1.375, .095, .10], [-1.40, .09, .095]].map(([z, w, h]) => [[1, .4], [.6, 1], [-.6, 1], [-1, .4], [-1, -.5], [-.6, -1], [.6, -1], [1, -.5]].map(([x, y]) => [x * w, .475 + y * h * .8, z])));
  // serbatoio: un fusto di birra dipinto, con le cinghie e il tappo
  M.vernice(CREMA, .46); M.tornio([[.0003, -.222], [.086, -.222], [.092, -.236], [.100, -.226], [.100, -.195], [.100, .195], [.100, .226], [.092, .236], [.086, .222], [.0003, .222]], 18, [0, .672, -1.325], [1, 0, 0]); M.ferro(.5, [.20, .185, .17]); for (const x of [-.15, .15]) M.tornio([[.104, -.013], [.109, -.011], [.109, .011], [.104, .013]], 15, [x, .672, -1.325], [1, 0, 0]);
  M.cromo(.4); M.tornio([[.024, 0], [.030, .006], [.030, .024], [.026, .030], [.0003, .031]], 12, [-.075, .768, -1.345], [0, 1, -.15]);
  // paraurti di tubo con le luci: una tonda da camion, una rettangolare
  M.vernice(TURCHESE, .55); M.tubo(piega([[.27, .43, -1.42], [.36, .47, -1.60], [-.36, .47, -1.60], [-.27, .43, -1.42]], .09, 4), .019, 9); M.ferro(.5, [.19, .175, .16]); M.due(() => M.tubo([[.27, .47, -1.60], [.30, .62, -1.415]], .013, 7));
  M.ferro(.5, [.20, .185, .17]); trave(M, [.34, .49, -1.60], [.345, .585, -1.60], [.020, .005], [.016, .005], [0, 0, 1]); fanalino(M, [.345, .60, -1.625], [.1, .1, -1], .046, TIPO.STOP, [.22, .008, .006], 14);
  trave(M, [-.33, .49, -1.60], [-.33, .56, -1.60], [.020, .005], [.016, .005], [0, 0, 1]); M.scatola([-.33, .595, -1.612], [.072, .036, .022], .008); M.mat([.22, .008, .006], .2, .1, 0, TIPO.STOP); M.scatola([-.355, .595, -1.632], [.040, .028, .010], .005); M.mat([.40, .13, .015], .2, .1, 0, TIPO.STOP); M.scatola([-.290, .595, -1.632], [.021, .028, .010], .005);
  M.ferro(.45, [.165, .155, .145]); M.tubo(morbida([[0, .47, -1.61], [0, .46, -1.66], [0, .43, -1.695], [0, .40, -1.67], [0, .405, -1.635]], 4), t => .013 * (1 - .4 * t), 7);
  // targa di lamiera con il numero dato a mano
  const L = (a, b) => [-a, .562 + b, -1.632 + .10 * b + .006 * Math.sin(a * 22)]; M.vernice(CREMA, .24); lamiera(M, (u, v) => L(mix(-.165, .165, u), mix(-.068, .068, v)), 6, 2, .003, { dentro: () => M.ferro(.7), filo: .004 }); M.ferro(.45, [.165, .155, .145]); for (const a of [-.13, .13]) { trave(M, [a, .46, -1.612], [a, .60, -1.624], [.014, .003], [.014, .003], [0, 0, 1]); for (const b of [-.05, .05]) dado(M, L(a * 1.12, b), [0, .1, -1], .007); }
  M.vernice([.030, .028, .026], .08); for (const c of [[[-.075, .026], [-.045, .046], [-.045, -.046]], [[-.005, .038], [.038, .046], [.062, .022], [.028, .003], [.066, -.018], [.040, -.046], [-.008, -.036]]]) pennellata(M, c, .019, L, [0, .1, -1]);
  // frusta da duna con lo straccio, legata allo spigolo sinistro
  M.ferro(.5, [.17, .16, .15]); M.tornio([[.016, 0], [.018, .05], [.011, .06], [.011, .09], [.0003, .095]], 9, [.335, .875, -1.405], [.12, 1, 0]); const q = morbida([[.345, .95, -1.405], [.395, 1.26, -1.44], [.46, 1.56, -1.53], [.54, 1.84, -1.68]], 3); M.gomma(.05, .5); M.tubo(q, t => .0052 - .0028 * t, 5);
  M.stoffa([.185, .050, .030], .95); const lun = [.86, 1, .74, .93, .60, .78], st = (i, j) => { const u = i / 7 * lun[j], v = j / 5, p = V.mix([.538, 1.835, -1.677], [.484, 1.64, -1.573], v); return V.add(p, [.045 * Math.sin(u * 7) * u + .02 * u, -.13 * u * u - .02 * Math.sin(v * 5) * u, -.36 * u - .02 * Math.sin(v * 9) * u]); }; for (const g of [true, false]) M.griglia((i, j) => V.add(st(i, j), [g ? .0012 : -.0012, 0, 0]), 7, 5, { gira: g });
  radiatore(M);
}
function radiatore(M) { // coricato sulle saette dietro il tetto, con la ventola sopra; +Y è verso la coda, +Z è l'aria che esce
  M.con([0, 1.485, -.775], ruota(-2.0908, 0, 0), 1, () => {
    const w = .245, h = .150; M.ferro(.3, [.20, .175, .14], .5); for (let k = 0; k < 26; k++) { const x0 = mix(-w, w, k / 26), x1 = mix(-w, w, (k + .5) / 26), x2 = mix(-w, w, (k + 1) / 26); M.poli([[x0, -h, 0], [x1, -h, .010], [x1, h, .010], [x0, h, 0]], [-.7, 0, .7]); M.poli([[x1, -h, .010], [x2, -h, 0], [x2, h, 0], [x1, h, .010]], [.7, 0, .7]); }
    M.ferro(.5, [.15, .14, .13]); M.poli([[-w, -h, -.03], [w, -h, -.03], [w, h, -.03], [-w, h, -.03]], [0, 0, -1]); for (let k = 1; k < 7; k++) M.tubo([[-w, mix(-h, h, k / 7), .012], [w, mix(-h, h, k / 7), .012]], .0035, 4, { aperto: true });
    M.ferro(.45, [.165, .155, .145]); for (const g of [1, -1]) { trave(M, [-w - .02, g * (h + .018), -.008], [w + .02, g * (h + .018), -.008], [.026, .028], [.026, .028], [0, 1, 0]); trave(M, [g * (w + .010), -h, -.008], [g * (w + .010), h, -.008], [.010, .026], [.010, .026], [0, 0, 1]); for (const e of [1, -1]) { M.tubo([[g * (w + .01), e * .10, -.02], [g * .355, e * .13, -.045]], .009, 6); } }
    M.cromo(.35); M.tornio([[.022, 0], [.030, .004], [.030, .018], [.022, .024], [.0003, .025]], 12, [.13, -h - .018, .018], [0, 0, 1]);
    // ventola in un cerchione di lamiera
    const c = [-.02, .005, .022]; M.ferro(.5, [.13, .12, .11]); M.tornio([[.137, -.012], [.143, -.010], [.143, .026], [.137, .030], [.134, .026], [.134, -.010]], 22, c, [0, 0, 1]); M.tornio([[.036, 0], [.036, .026], [.028, .034], [.0003, .036]], 12, c, [0, 0, 1]);
    for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .4; M.tubo([V.add(c, [Math.cos(a) * .03, Math.sin(a) * .03, .032]), V.add(c, [Math.cos(a) * .138, Math.sin(a) * .138, .030])], .0045, 5); }
    M.vernice(OCRA, .5); for (let k = 0; k < 6; k++) { const a = k * 1.0472, P = (q, b, z) => V.add(c, [Math.cos(a + b) * q, Math.sin(a + b) * q, z]), n = [-Math.sin(a) * .5, Math.cos(a) * .5, .85]; M.poli([P(.03, -.20, .022), P(.125, -.22, .024), P(.128, .24, .002), P(.03, .30, .004)], n); }
  });
  // manicotti di gomma verso il motore, con le fascette
  M.gomma(.028, .6); M.tubo(morbida([[.19, 1.34, -.93], [.225, 1.22, -.99], [.17, 1.08, -.98], [.08, .98, -.72], [.05, .90, -.66]], 4), .019, 7); M.tubo(morbida([[-.19, 1.50, -.63], [-.27, 1.40, -.70], [-.30, 1.15, -.72], [-.24, .85, -.66], [-.12, .74, -.62]], 4), .019, 7);
}

// ------------------------------------------------------------------ abitacolo
function abitacolo(M) {
  // sedile: un guscio in un pezzo solo, imbottito a costole, che avvolge i fianchi; dietro è lamiera
  const sY = [[0, .455], [.1, .478], [.22, .468], [.32, .470], [.42, .53], [.54, .68], [.68, .85], [.82, 1.02], [.92, 1.16], [1, 1.27]], sZ = [[0, .150], [.1, .07], [.22, -.05], [.32, -.165], [.42, -.262], [.54, -.322], [.68, -.362], [.82, -.405], [.92, -.445], [1, -.485]], sW = [[0, .195], [.1, .212], [.32, .222], [.54, .205], [.72, .218], [.82, .195], [.88, .125], [1, .105]];
  const guscio = (x, v, h) => { const c = q => [curvaPunti(sY, q), curvaPunti(sZ, q)], [y, z] = c(v), a = c(Math.max(0, v - .02)), b = c(Math.min(1, v + .02)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], e = Math.abs(x), k = h + mix(.085, .035, sm(.80, .92, v)) * e ** 3.2 - .012 * (1 - e * e); return [x * curvaPunti(sW, v) * (1 - .06 * e ** 6), y + n[0] * k, z + n[1] * k]; };
  const uX = [-1, -.76, -.70, -.50, -.40, -.35, -.30, -.10, 0], uH = [0, .004, 0, .017, .017, 0, .017, .017, 0]; // canali cuciti per il lungo
  M.stoffa(CUOIO, .72); lamiera(M, (u, v) => { const i = Math.round(u * 16), k = i > 8 ? 16 - i : i, x = uX[k] * (i > 8 ? -1 : 1); return guscio(x, v, uH[k] * (1 - .5 * sm(.8, .95, v)) + .004 * rum(x * 3, v * 9)); }, 16, 13, .020, { colore: (i, j) => j > 6 && j < 10 && i > 9 && i < 14 ? [.20, .19, .17] : CUOIO.map(c => c * (.8 + .6 * Math.abs(rum(i * .6, j * .6)))) });
  M.ferro(.5, [.20, .185, .17]); M.griglia((i, j) => guscio(1 - i / 2, j / 9, -.030), 4, 9); M.due(() => { M.tubo(piega([[.20, .385, .10], [.205, .44, .05], [.215, .45, -.20], [.235, .70, -.355], [.20, 1.02, -.44], [.0, 1.045, -.455]], .05, 1), .012, 5, { aperto: true }); M.tubo([[.21, .39, -.24], [.215, .46, -.20]], .011, 6); });
  // cinture a quattro punti con la fibbia
  M.stoffa([.25, .045, .025], .85); const cinta = (c, w) => { const q = morbida(c, 3); M.griglia((i, j) => { const d = V.n(V.x(V.sub(q[Math.min(q.length - 1, i + 1)], q[Math.max(0, i - 1)]), [0, .5, 1])); return V.add(q[i], d, (j - .5) * w); }, q.length - 1, 1, { gira: true }); };
  M.due(() => { cinta([[.070, 1.125, -.445], [.078, 1.03, -.378], [.092, .85, -.325], [.098, .68, -.285], [.075, .56, -.225], [.018, .507, -.105]], .044); cinta([[.198, .515, -.255], [.150, .525, -.200], [.085, .515, -.140], [.018, .505, -.100]], .040); });
  M.cromo(.4); M.tornio([[.030, 0], [.030, .008], [.024, .013], [.0003, .014]], 12, [0, .502, -.098], V.n([0, 1, .3]));
  // quadro: scatola di lamiera con la visiera
  const P = [0, .955, .43], c = Math.cos(.30), s = Math.sin(.30); M.con(P, q => [-q[0], q[1] * c + q[2] * s, q[1] * s - q[2] * c], 1, () => {
    M.vernice(ACQUA, .5); trave(M, [0, 0, -.075], [0, 0, -.006], [.110, .055], [.152, .082], [0, 1, 0], { smusso: .16 }); M.ferro(.5, [.12, .11, .10]); for (const g of [1, -1]) { trave(M, [-.150, g * .076, 0], [.150, g * .076, 0], [.010, .006], [.010, .006]); trave(M, [g * .143, -.075, 0], [g * .143, .075, 0], [.006, .010], [.006, .010], [0, 0, 1]); }
    M.vernice(TURCHESE, .5); lamiera(M, (u, v) => { const x = mix(-.160, .160, u); return [x, .088 + .012 * (1 - (x / .16) ** 2), mix(-.07, .065, v)]; }, 8, 2, .003, { gira: true, filo: .004, lati: ['v1'] });
  });
  // traversa del cruscotto fasciata, due strumenti di recupero, interruttori
  M.ferro(.5, [.18, .17, .16]); M.tubo([[.415, .875, .50], [-.415, .875, .50]], .019, 9); M.stoffa(CUOIO, .8); fascia(M, [.20, .875, .50], [.34, .875, .50], .019, 5); M.stoffa(TELA, .95); fascia(M, [-.36, .875, .50], [-.26, .875, .50], .019, 4);
  for (const [x, y, r, a] of [[-.205, .945, .036, 2.2], [-.292, .930, .030, .7]]) { const p = [x, y, .455], n = V.n([.18, .30, -.94]); M.cromo(.4); M.tornio([[r * .5, -.035], [r * .95, -.03], [r * 1.12, 0], [r * 1.12, .008], [r, .010], [r * .95, .002]], 14, p, n); M.stoffa([.50, .44, .32], .5); const q = V.n(V.x([0, 1, 0], n)), w = V.x(n, q), D = (b, k, h) => V.add(V.add(V.add(p, q, Math.cos(b) * k), w, Math.sin(b) * k), n, h); M.poli(Array.from({ length: 14 }, (_, k) => D(k * .4488, r * .97, .003)), n); M.stoffa([.30, .03, .01], .5); M.poli([D(a + 1.57, r * .10, .005), D(a, r * .85, .005), D(a - 1.57, r * .10, .005)], n); M.stoffa([.02, .02, .02], .6); for (let k = 0; k < 7; k++) { const b = -.6 + k * .72; M.poli([D(b - .05, r * .72, .0045), D(b - .05, r * .92, .0045), D(b + .05, r * .92, .0045), D(b + .05, r * .72, .0045)], n); } M.ferro(.5); M.tubo([V.add(p, n, -.03), [x, .875, .50]], .008, 6); }
  M.vernice([.10, .09, .08], .4); trave(M, [.19, .925, .462], [.32, .915, .462], [.030, .004], [.030, .004], [0, .3, -.94]); for (let k = 0; k < 4; k++) { const x = .205 + k * .033, p = [x, .926 - k * .0025, .456]; M.cromo(.3); M.tornio([[.009, 0], [.009, .006], [.005, .008], [.0045, .010]], 8, p, [0, .3, -.95]); M.tubo([V.add(p, [0, .003, -.009]), V.add(p, [0, k % 2 ? .016 : -.006, -.026])], t => .003 + .0025 * t, 6); }
  M.vernice([.42, .03, .015], .1, .3); M.tornio([[.013, 0], [.013, .010], [.010, .014], [.0003, .015]], 12, [.255, .952, .470], [0, .3, -.95]);
  // piantone dello sterzo con la sua scatola, pedali, leva del cambio, freno a mano, estintore
  M.ferro(.5, [.17, .16, .15]); M.tubo([[0, .850, .49], [.02, .60, 1.05]], .012, 7); M.tornio([[.0003, -.05], [.036, -.045], [.040, -.02], [.040, .03], [.024, .05], [.0003, .055]], 10, [.02, .59, 1.06], V.n([-.03, .45, -1]));
  M.ferro(.4, [.165, .155, .145]); for (const [x, z] of [[-.13, .80], [-.02, .82], [.12, .82]]) { M.tubo([[x, .73, z + .10], [x, .56, z]], .009, 6); trave(M, [x, .60, z + .004], [x, .50, z - .018], [.032, .005], [.036, .005], [0, 0, 1]); }
  M.tubo(morbida([[-.29, .385, .16], [-.285, .60, .19], [-.27, .78, .16]], 4), .010, 7); M.vernice(ROSSO, .3, .3); M.tornio([[.0003, -.024], [.018, -.017], [.025, 0], [.018, .017], [.0003, .024]], 12, [-.268, .795, .157], [0, 1, 0]); M.ferro(.5); M.tubo([[.27, .40, .02], [.275, .62, .15]], .011, 7); M.gomma(.03); M.tubo([[.273, .57, .12], [.277, .67, .18]], .016, 8);
  M.vernice([.36, .030, .018], .35, .35); M.tornio([[.0003, 0], [.045, .004], [.050, .02], [.050, .24], [.038, .275], [.016, .29], [.016, .31], [.0003, .31]], 14, [.335, .40, -.25], [0, 1, .05]); M.ferro(.4, [.2, .19, .18]); trave(M, [.335, .705, -.27], [.335, .72, -.18], [.010, .006], [.012, .004]);
  // imbottiture di stoffa dove può battere la testa, amuleto che dondola
  const mon = t => V.mix([.42, .86, .52], [.345, 1.50, .20], t); M.stoffa(CUOIO, .85); fascia(M, mon(.42), mon(.80), .024, 7); fascia(M, [.17, 1.50, .20], [-.13, 1.50, .20], .022, 7); M.mx = -1; M.stoffa(TELA, .95); fascia(M, mon(.21), mon(.56), .024, 6); M.mx = 1;
  M.ferro(.4, [.3, .28, .26]); M.tubo(morbida([[-.215, 1.49, .185], [-.213, 1.42, .18], [-.216, 1.375, .182]], 3), .0025, 4); M.osso([.55, .47, .34]); M.corno([[-.216, 1.378, .182], [-.214, 1.345, .186], [-.204, 1.312, .198]], .011, { anelli: 0, seg: 7, passi: 3 }); M.corno([[-.222, 1.378, .180], [-.230, 1.35, .176], [-.232, 1.322, .166]], .008, { anelli: 0, seg: 7, passi: 3 });
}

// ------------------------------------------------------------------ portamozzo, disco del freno e parafango: seguono la ruota (e devono essere uguali davanti e dietro)
function mozzo(r, b, R, ap) {
  const M = new Modello(), xi = -b - .040; M.ferro(.5, [.21, .195, .18]); M.tornio([[.0003, xi - .015], [.040, xi - .015], [.050, xi], [.050, -b * .3], [.0003, -b * .3]], 12, [0, 0, 0], [1, 0, 0]); trave(M, [xi, -.115, 0], [xi, .15, 0], [.014, .032], [.014, .026], [0, 0, 1], { stazioni: [[0, .8], [.12, 1], [.45, 1.5], [.9, 1], [1, .8]] });
  M.ferro(.25, [.40, .38, .35], .35); M.tornio([[.07, -b - .004], [r * .34, -b - .004], [r * .345, -b], [r * .34, -b + .006], [.07, -b + .006]], 24, [0, 0, 0], [1, 0, 0]); M.vernice(ROSSO, .4); trave(M, [-b, r * .30, -.055], [-b, r * .30, .055], [.026, .030], [.026, .030], [1, 0, 0]);
  const vv = [0, .10, .41, .455, .545, .59, .90, 1], F = (u, v, alza = 0) => { const a = mix(-ap, ap, u), t = v * 2 - 1, q = R + alza - .032 * Math.abs(t) ** 3 + .012 * Math.exp(-((t / .13) ** 2)) + .05 * Math.max(0, Math.abs(u * 2 - 1) - .8) + .010 * rum(u * 5 + 2, v * 3); return [b * mix(-1.02, .88, v), Math.cos(a) * q, Math.sin(a) * q]; };
  M.vernice(TURCHESE, .45); lamiera(M, (u, v) => F(u, vv[Math.round(v * 7)]), 14, 7, .004, { buco: (i, j) => i === 13 && j === 6, colore: (i, j) => j === 3 || j === 4 ? CREMA : TURCHESE, dentro: () => M.ferro(.75), filo: .0055, lati: ['v0', 'v1'] });
  M.vernice(OCRA, .5); lamiera(M, (u, v) => F(mix(.10, .31, u), mix(.60, .95, v), .007), 4, 2, .003); M.ferro(.4, [.165, .155, .145]); for (const u of [.13, .28]) for (const v of [.66, .89]) dado(M, F(u, v, .007), [0, Math.cos(mix(-ap, ap, u)), Math.sin(mix(-ap, ap, u))], .008);
  M.ferro(.5, [.21, .195, .18]); for (const g of [1, -1]) { const a = g * ap * .62, q = R - .034; M.tubo(piega([[xi, .10, g * .012], [xi - .004, Math.cos(a) * q * .82, Math.sin(a) * q * .82], [-b * .98, Math.cos(a) * q, Math.sin(a) * q], [-b * .35, Math.cos(a) * (q + .026), Math.sin(a) * (q + .026)]], .05, 3), .0095, 7); for (const x of [-.72, -.30]) dado(M, [b * x, Math.cos(a) * (R + (x < -.5 ? -.010 : .001)), Math.sin(a) * (R + (x < -.5 ? -.010 : .001))], [0, Math.cos(a), Math.sin(a)], .010); }
  return M.fine();
}

/** Tutto ciò che è fisso alla cassa */
const corpo = () => { const M = new Modello(); telaio(M); muso(M); fianchi(M); tetto(M); retro(M); abitacolo(M); M.due(s => chela(M, s)); coda(M); corna(M); return M.fine(); };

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
    gusci: [ // telaio con muso e torrette delle molle, gabbia, chele, coda (quest'ultima sta un po' a destra: i punti con x <= 0 valgono così come sono)
      [[.40, .37, .95], [.40, .37, -1.2], [.17, .43, 1.62], [.36, .43, -1.63], [.36, .64, -1.62], [.81, .42, .58], [.81, .42, -.50], [.90, .66, 1.40], [1.0, .74, -1.40], [.17, .86, 1.57], [.45, 1.12, .93], [.46, .92, -1.52], [.38, .72, 1.62]],
      [[.46, .80, .50], [.47, .80, -.62], [.41, 1.60, .22], [.35, 1.68, -.50], [.34, .88, -1.42], [.43, 1.38, -.96], [.36, 1.50, -.85]],
      [[.93, .82, 1.72], [.98, .84, 1.86], [.92, 1.08, 1.86], [.88, .78, 2.10], [.74, 1.18, 2.22], [.46, .92, 2.56], [.46, 1.10, 2.50], [.16, .58, 1.60], [.16, .82, 1.60], [.55, .68, 1.74]],
      [[.18, .70, -1.50], [.17, .82, -1.74], [.07, 1.20, -2.08], [-.34, 1.10, -2.02], [-.42, 1.62, -2.12], [-.03, 1.62, -2.14], [-.45, 2.05, -1.97], [-.09, 2.06, -1.98], [-.41, 2.42, -1.64], [-.09, 2.42, -1.64], [-.31, 2.62, -1.18], [.02, 2.64, -1.10], [-.20, 2.66, -.72], [.12, 2.54, -.30], [.05, 2.08, .24], [.18, 1.62, -.62]],
    ],
  },
  ruote: [() => ruotaMezzo({ r: .36, b: .11, cerchio: .20, disegno: 'blocchi', n: 18, vernice: CREMA, ruggine: .55, fori: 6, dentro: .45, leggera: true }), () => ruotaMezzo({ r: .44, b: .17, cerchio: .235, disegno: 'pale', n: 18, alt: .034, vernice: CREMA, ruggine: .55, fori: 8, dentro: .55, anello: true, bulloni: 12 })],
  mozzi: [() => mozzo(.36, .11, .425, .86), () => mozzo(.44, .17, .505, .80)],
  sosp: [
    { t: 'coil', asse: 0, su: MOLLA_ANT, giu: [-.25, -.07, -.02], r: .030, molla: .056, giri: 9, filo: .0095, colMolla: [.46, .075, .02] },
    { t: 'braccio', asse: 0, su: [.18, .43, 1.42], giu: [-.17, -.10, .02], r: .017 }, { t: 'braccio', asse: 0, su: [.21, .41, .98], giu: [-.17, -.10, -.02], r: .017 },
    { t: 'braccio', asse: 0, su: [.19, .70, 1.36], giu: [-.18, .13, .01], r: .014 }, { t: 'braccio', asse: 0, su: [.22, .72, 1.04], giu: [-.18, .13, -.01], r: .014 },
    { t: 'coil', asse: 1, su: MOLLA_POST, giu: [-.27, .06, .06], r: .034, molla: .064, giri: 10, filo: .011, colMolla: [.46, .075, .02] },
    { t: 'braccio', asse: 1, su: [.44, .47, -.42], giu: [-.24, -.02, .02], r: .030, scatolato: 1.5 }, { t: 'braccio', asse: 1, su: [.16, .40, -1.32], giu: [-.22, -.10, -.06], r: .015 },
    { t: 'braccio', asse: 1, su: [.21, .68, -1.30], giu: [-.22, .12, -.05], r: .014 }, { t: 'braccio', asse: 1, su: [.12, .47, -1.15], giu: [-.20, 0, 0], r: .021 },
  ],
  volante: { p: [0, .935, .29], inc: .42, s: .9 }, strumenti: { p: [0, .955, .43], inc: .30, s: .85, max: 200, giri: 8 },
  basso: [.60, .32], vista: { dist: 5.2, alt: 2.1, mira: 1.05, dentro: [0, 1.19, -.28], inc: .06, siede: { piedi: [.48, .44], schiena: .36 } }, ombra: [.45, 1.6, .6, .7],
  fiamme: [{ p: [.50, .945, -1.59], d: [.16, .42, -.89], r: .05, l: .55, quando: 'cambio', due: true }], fumo: [{ p: [.50, .945, -1.59], due: true, col: [.05, .045, .04], quanto: .6 }],
  prove: { t100: [3.8, 5.4], vmax: [160, 200], frena: [36, 52], pendenza: 26, gradino: .5 },
};
