// Toro: camion a sei ruote con le corna. Muso lungo con il V12 scoperto, cabina ribassata, otto scarichi, cassone con le costole di tubo.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { ruotaMezzo, motoreV } from '../pezzi.js';
import { caso, rum } from '../rumore.js';
import { seq, via, nor, pelle, giro, cornice, fascia, orlo, fuga, tappo, dado, dadi, chioda, catena, bidone, spuntone, sedia, ambo, lastra, facce, CINT, TETTO, ALTO, FONDO, cab, tetto, F_PARABREZZA, F_PORTA, F_DIETRO, cofano, cofW, cofH, parafango, corno, cranio, faro, tanica, marchio } from './_toro_forma.js';

const ROSSO = [.205, .020, .014], NERO = [.030, .027, .025], OCRA = [.42, .245, .06], CREMA = [.50, .42, .30];
const tubi = (M, pt, r, seg = 7, n = 3) => M.tubo(morbida(pt, n), r, seg), perno = (M, a, b, r, seg = 7) => M.tubo([a, b], r, seg);
// asta fra due pezzi: i capi stanno dentro ad altra roba e sarebbero neri, così il buio resta solo vicino all'attacco
const asta = (M, a, b, r, seg = 6) => M.tubo([a, V.mix(a, b, .1), V.mix(a, b, .9), b], r, seg, { aperto: true });
const SCAR = [.46, .65, .84, 1.03], CIMA = [2.95, 2.87, 2.77, 2.65], ZS = -.665; // scarichi: posizioni e altezze

// ------------------------------------------------------------------ telaio, cambio, albero
function telaio(M) {
  M.ferro(.72, [.13, .12, .115]); ambo(M, () => {
    M.scatola([.385, 1.04, -.08], [.042, .11, 3.40], .012); for (const y of [.925, 1.155]) M.scatola([.400, y, -.08], [.062, .012, 3.40], .004); dadi(M, [.428, 1.10, -.9], [.428, 1.10, -3.3], 7, [1, 0, 0], .014);
    asta(M, [.42, 1.06, 2.12], [.62, 1.35, 2.33], .026, 6); asta(M, [.42, 1.06, 2.58], [.62, 1.35, 2.37], .026, 6); M.scatola([.62, 1.37, 2.35], [.055, .016, .075], .006);
  });
  for (const z of [3.22, 1.0, -.74, -2.0, -3.38]) asta(M, [-.36, 1.04, z], [.36, 1.04, z], .05);
  M.ferro(.6, [.15, .14, .13]); M.tornio([[.0003, .40], [.09, .40], [.15, .56], [.16, .92], [.25, 1.10], [.25, 1.20], [.0003, 1.20]], 12, [0, 1.17, 0], [0, 0, 1]); asta(M, [0, 1.13, .44], [0, .88, -.70], .045); M.scatola([0, .90, -.72], [.10, .07, .05], .02);
}

// ------------------------------------------------------------------ motore a vista, radiatore, collettori
function motore(M) {
  // il V12 pronto spende 2300 triangoli in cavi delle candele e bulloni: qui li faccio più semplici, da fuori non cambia niente
  const tubo = M.tubo; M.tubo = (pt, r, seg, op) => r < .008 ? tubo.call(M, pt.filter((_, i) => i % 2 === 0), r * 1.15, 4, { aperto: true }) : tubo.call(M, pt, r, seg, op); M.bullone = (p, n, r) => dado(M, p, n, r * 1.35);
  motoreV(M, [0, 1.08, 1.80], null, 1.12, { cil: 12, compressore: true, collettori: null }); delete M.tubo; delete M.bullone;
  M.ferro(.5, [.06, .055, .05]); M.scatola([0, 1.42, 3.10], [.43, .33, .035], .01); M.ferro(.6); M.tornio([[.31, 2.86], [.33, 2.86], [.33, 3.06]], 16, [0, 1.42, 0], [0, 0, 1]);
  for (let k = 0; k < 6; k++) { const a = k * 1.0472; M.griglia((i, j) => { const r = mix(.05, .28, i / 2), w = (j - .5) * .11; return [Math.cos(a) * r - Math.sin(a) * w * .88, 1.42 + Math.sin(a) * r + Math.cos(a) * w * .88, 2.80 + w * .48]; }, 2, 1); } perno(M, [0, 1.42, 2.36], [0, 1.42, 2.84], .035);
  M.gomma(.03); tubi(M, [[.16, 1.60, 2.36], [.21, 1.71, 2.65], [.22, 1.66, 3.08]], .036, 7, 4); tubi(M, [[-.18, 1.30, 2.36], [-.27, 1.20, 2.65], [-.28, 1.18, 3.08]], .036, 6, 3); for (const p of [[[.34, 1.60, 1.4], [.46, 1.44, 1.1], [.48, 1.30, .80]], [[-.30, 1.62, 1.5], [-.40, 1.50, 1.1], [-.44, 1.42, .80]]]) tubi(M, p, .011, 5, 3);
  // collettori: sei cannelli per lato si arrampicano fuori dal cofano e si buttano in un tubone, che scavalca il parafango e corre sotto la porta
  ambo(M, () => {
    M.caldo([.30, .235, .18]); for (let k = 0; k < 6; k++) { const z = 1.352 + k * .1792; M.tubo(morbida([[.31, 1.475, z], [.40, 1.505, z], [.50, 1.625, z - .01], [.605, 1.674, z - .035], [.695, 1.600, z - .06]], 2), .031, 6, { aperto: true }); }
    M.caldo([.22, .17, .135]); M.tubo(morbida([[.695, 1.610, 2.36], [.695, 1.610, 1.75], [.70, 1.60, 1.36], [.775, 1.50, 1.13], [.905, 1.26, .97], [1.0, 1.10, .81], [1.03, 1.06, .55], [1.03, 1.055, -.28], [1.02, 1.10, -.53], [.98, 1.24, ZS]], 3), t => mix(.050, .062, sm(0, .3, t)), 9);
    M.cromo(.55); pelle(M, (a, z) => { const t = mix(-.7, 2.3, a); return [1.03 + Math.cos(t) * .080, 1.057 + Math.sin(t) * .080 + .004 * Math.sin(z * 52), z]; }, seq(0, 1, 6), seq(-.20, .48, 9), { bordo: .006 }); M.ferro(.5); for (const [c, d] of [[[1.03, 1.06, .50], [0, 0, 1]], [[1.03, 1.056, -.22], [0, 0, 1]], [[.695, 1.608, 1.50], [0, 0, 1]]]) M.tornio([[.066, -.02], [.088, -.012], [.088, .012], [.066, .02]], 10, c, d);
  });
}

// ------------------------------------------------------------------ cofano tagliato con la fiamma, tiranti
// il bordo di dietro segue la curva della cabina, così non resta la fessura nera sotto il parabrezza
const contro = s => { const p = cofano(.77, s), h = lim((CINT - p[1]) / (CINT - FONDO), 0, 1); return .018 - .10 * Math.pow(Math.min(1, Math.abs(p[0]) / .78), 1.25) + .030 * Math.sin(Math.PI * Math.pow(h, .75)) - .055 * h * h; };
const cofanoCurvo = (z, s) => cofano(z + contro(s) * sm(1.08, .77, z), s);
function cofanoTagliato(M) {
  const F = { a: [1.10, 2.56], b: [.36, 1.64], r: [.11, .10], n: [10, 13], strappo: .011 }, C = giro(F).map(([a, b]) => [a, b]), orl = (z, s) => sm(.14, .0, Math.min(Math.max(1.10 - z, z - 2.56, Math.abs(s - 1) > .64 ? (Math.abs(s - 1) - .64) * 1.1 : 0)));
  M.vernice(ROSSO, .20); cornice(M, cofanoCurvo, [.77, 3.06, 0, 2], F, { nj: 4, gira: true, col: (z, s, p, c) => V.per(c, 1 - .5 * orl(z, s)), rug: (z, s, p, r) => r + .20 * orl(z, s) });
  M.ferro(.8, [.10, .085, .08]); fascia(M, cofano, C, .002, .013, -1); fascia(M, cofano, C, -.006, .008, -1); M.gomma(.012); fuga(M, cofano, seq(0, 2, 22).map(s => [2.74, s]), .010, .006, -1);
  M.ferro(.55, [.15, .14, .13]); ambo(M, () => { tubi(M, [[.478, 1.846, .70], [.42, 1.895, 1.2], [.36, 1.865, 2.4], [.315, 1.845, 3.08], [.325, 1.745, 3.47]], .023, 7, 2); for (const [x, z] of [[.44, 1.02], [.345, 2.66]]) M.scatola([x, cofH(z) - .005, z], [.03, .05, .024], .008); for (let k = 0; k < 5; k++) M.scatola([cofW(2.80) + .012, 1.42, 2.80 + k * .055], [.012, .085, .011], .005, ruota(0, .5, 0)); });
}

// ------------------------------------------------------------------ parafanghi neri, con bordo arrotolato
function parafanghi(M) {
  ambo(M, s => {
    const A = [0, .25, .6, 1, 1.4, 1.8, 2.3, 2.8, 3.4, 4, 4.6, 5.2, 5.7, 6.2, 6.7, 7.2, 7.8, 8.4, 9.2, 10], B = [0, .16, .30, .43, .55, .67, .79, .90, 1];
    if (s > 0) M.vernice(NERO, .18, .36); else M.vernice([.055, .050, .046], .25, .5);
    pelle(M, parafango, A, B, { gira: true, rug: (a, t, p, r) => r + .22 * sm(.7, 1, t) }); M.ferro(.6, [.12, .11, .10]); orlo(M, parafango, [...seq(0, 1, 7).map(t => [0, t]), ...A.slice(1).map(a => [a, 1])], .013, 5);
    asta(M, [.42, 1.10, 2.95], [1.0, 1.36, 2.93], .018, 5); const F = facce(parafango, A, B); for (const a of [2.1, 3.1, 4.3, 5.5]) dado(M, F(a, .20), V.per(nor(parafango, a, .20), -1), .015);
  });
}

// ------------------------------------------------------------------ mascherina, fari, cranio e corna
const CORNO = [[.385, 1.655, 3.53], [.66, 1.615, 3.60], [1.02, 1.595, 3.65], [1.35, 1.69, 3.65], [1.62, 1.965, 3.56], [1.765, 2.34, 3.41], [1.81, 2.78, 3.22], [1.785, 3.19, 3.04], [1.72, 3.52, 2.90]];
function muso(M) {
  const K = [[3.00, .016], [3.16, .024], [3.25, .022], [3.30, .006], [3.318, -.014], [3.312, -.036], [3.28, -.050], [3.18, -.052]], S = (k, s) => { const [z, o] = via(K, k), p = cofano(3.06, s, .98, o || 1e-6); return [p[0], p[1], z]; };
  M.cromo(.60); pelle(M, S, [0, 1, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7], [0, .2, .38, .45, .52, .60, .70, .84, 1, 1.16, 1.30, 1.40, 1.48, 1.55, 1.62, 1.8, 2], { gira: true });
  M.ferro(.6, [.14, .13, .12]); M.scatola([0, .985, 3.25], [.47, .035, .065], .012); M.cromo(.62); for (let k = -5; k <= 5; k++) if (k) { const x = k * .076, c = Math.pow(Math.abs(x) / .43, 1.25), yt = 1.54 + .20 * Math.pow(Math.max(0, 1 - c * c), .4); M.scatola([x, (yt + 1.0) / 2, 3.262 + .035 * (1 - Math.abs(k) / 5)], [.012, (yt - 1.0) / 2, .030], .006); }
  // fari grossi con le palpebre di lamiera: sguardo cattivo
  ambo(M, s => { const c = [.765, 1.275, 3.21], d = [.04, -.03, 1]; faro(M, c, d, s > 0 ? .130 : .118, s > 0 ? NERO : [.30, .27, .22], s > 0); M.ferro(.6); asta(M, [.71, 1.22, 3.09], [.45, 1.18, 3.12], .024, 6); M.vernice(ROSSO, .4); lastra(M, (a, b) => { const t = mix(.30, 2.62, a), r = .154 + .010 * b; return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r - .020 * b, 3.13 + (.20 + .03 * a) * b]; }, seq(0, 1, 7), [0, 1], .010); });
  cranio(M, [0, 1.81, 3.42], ruota(1.15, 0, 0), 1.0);
  // corna infilate su un'anima di tubo, con le fasce imbullonate e i puntoni che scendono al telaio
  M.ferro(.5, [.15, .14, .13]); M.tubo([[-.46, 1.65, 3.55], [-.36, 1.656, 3.525], [.36, 1.656, 3.525], [.46, 1.65, 3.55]], .118, 12);
  ambo(M, () => {
    corno(M, CORNO, .200); const cerchio = (p, d, r, w, nb) => { d = V.n(d); const R = versoY(d); M.ferro(.45, [.13, .12, .115]); M.tornio([[r * .55, -w * .6], [r * 1.02, -w * .55], [r * 1.07, -w * .4], [r * 1.07, w * .4], [r * .98, w * .55]], 16, p, d); for (let k = 0; k < nb; k++) { const a = (k + .5) / nb * 6.28318, q = R([Math.cos(a), 0, Math.sin(a)]); dado(M, V.add(p, q, r * 1.06), q, .015); } };
    cerchio([.40, 1.653, 3.533], [.28, -.040, .07], .202, .085, 8); cerchio([.93, 1.599, 3.643], [.36, -.01, .040], .178, .055, 0);
    M.ferro(.6, [.14, .13, .12]); M.tornio([[.10, -.03], [.122, -.024], [.122, .024], [.10, .03]], 12, [.318, 1.656, 3.525], [1, 0, 0]); tubi(M, [[.318, 1.58, 3.525], [.38, 1.36, 3.51], [.42, 1.10, 3.43], [.40, 1.0, 3.28]], .042, 8, 3); M.piastra([[0, 0], [.15, 0], [0, -.26]], .014, [.33, 1.59, 3.51], [.96, -.25, 0], [.25, .96, 0]);
    catena(M, [[.93, 1.41, 3.65], [.75, 1.17, 3.73], [.45, 1.0, 3.79], [.10, .915, 3.90]], .018, .17, 8);
  });
}

// ------------------------------------------------------------------ vomere con i denti
// in mezzo al bordo di sopra c'è un incavo, dove poggia il muso del cranio
const vom = (x, h) => [x, .41 + (.56 - .13 * Math.exp(-x * x * 11)) * h, 3.74 - .36 * (Math.sqrt(x * x + .03) - .173) - .11 * Math.sin(Math.PI * Math.pow(lim(h, 0, 1), .85)) + .07 * h * h + .010 * rum(x * 3, h * 4)];
function vomere(M) {
  const X = seq(-1.2, 1.2, 16), H = [0, .16, .34, .52, .70, .86, 1], F = facce(vom, X, H); M.vernice(NERO, .16, .45); pelle(M, vom, X, H, { rug: (x, h, p, r) => r + .26 * sm(.45, .1, h) + .10 * sm(.9, 1, h) });
  M.vernice(OCRA, .30, .55); for (const s of [1, -1]) for (const x of [1.13, .93, .73]) { const w = .034; for (let k = 0; k < 6; k++) { const q = t => { const h = mix(.17, .97, t); return [s * (x - .20 * t), h]; }, a = q(k / 6), b = q((k + 1) / 6), n = [0, 0, 1], v = ([x, h], d) => M.vert(V.add(F(x + d, h), n, .005), n), i = [v(a, -w), v(a, w), v(b, w), v(b, -w)]; M.tri(i[0], i[1], i[2]); M.tri(i[0], i[2], i[3]); } }
  M.ferro(.38, [.25, .235, .22]); pelle(M, vom, seq(-1.2, 1.2, 14), [-.10, .04, .17], { alza: .016, bordo: .030 }); chioda(M, vom, seq(-1.1, 1.1, 10).map(x => [x, .11]), .015, .016);
  M.ferro(.6, [.13, .12, .11]); orlo(M, vom, seq(-1.2, 1.2, 14).map(x => [x, 1]), .026, 6); ambo(M, () => { orlo(M, vom, seq(0, 1, 5).map(h => [1.2, h]), .018, 5); asta(M, [.45, .70, 3.48], [.385, 1.0, 3.0], .040); asta(M, [.92, .74, 3.36], [.40, .98, 3.05], .028, 6); });
  // denti da ripper: gambo imbullonato e punta forgiata; uno è spezzato
  for (let k = 0; k < 8; k++) { const x = -1.05 + k * .30, p = vom(x, 0), U = V.n(V.sub(vom(x + .05, 0), vom(x - .05, 0))), n = V.n(V.x(U, [0, 1, 0])), l = k === 2 ? .13 : .25; M.ferro(.35, [.27, .255, .24]); M.piastra([[-.062, -.13], [.062, -.13], [.058, .03], [k === 2 ? .040 : .012, l], [k === 2 ? -.020 : -.012, l * .97], [-.058, .03]], .046, V.add(p, V.add(V.per(n, .035), [0, .02, 0])), U, V.n(V.add(V.per(n, 1), [0, -.36, 0])), { smusso: .012 }); }
}

// ------------------------------------------------------------------ cabina ribassata con parabrezza in due pezzi
const pianta = (y, k) => [[-.86, -.34], [-.86, .50], [-.68, .64], [.68, .64], [.86, .50], [.86, -.34], [.72, -.44], [-.72, -.44]].map(([x, z]) => [x * k, y, z * k]); // il pavimento, con gli angoli tagliati come la lamiera
function cabina(M) {
  const alto = [CINT, TETTO], fon = [1.10, 1.15, 1.24, 1.275, 1.325, 1.36, 1.40, 1.435, 1.485, 1.52, 1.56, 1.595, 1.645, 1.68, 1.75, CINT], fum = (u, y, p, c) => V.per(c, 1 - .62 * sm(.55, .1, Math.abs(Math.abs(p[0]) - .75)) * sm(-.25, -.46, p[2])); // fuliggine degli scarichi sul retro
  ambo(M, s => {
    const PORTA = s > 0 ? ROSSO : OCRA, vis = { a: [2.79, 6.30], b: [1.140, TETTO - .019], r: [.24, .08], n: [6, 6] }; // la fuga della porta gira lontano dai vertici: se ci passa sopra l'ombra li fa neri
    M.vernice(ROSSO, .17); pelle(M, cab, [.95, 1.35, 1.7, 2.05, 2.35, 2.55, 2.68], [1.10, 1.3, 1.5, 1.7, CINT]); pelle(M, cab, [6.36, 6.7, 7, 7.3, 7.6, 7.9, 8.2, 8.7, 9.3, 10], fon, { col: fum });
    const PA = [2.68, 3.05, 3.5, 4, 4.6, 5.2, 5.8, 6.36], PB = [1.10, 1.18, 1.28, 1.40, 1.54, 1.68, 1.78, CINT]; M.vernice(PORTA, s > 0 ? .17 : .26); pelle(M, cab, PA, PB, { rug: (u, y, p, r) => r + .18 * sm(1.35, 1.12, y) });
    M.vernice(ROSSO, .16); cornice(M, cab, [0, 2.65, ...alto], F_PARABREZZA); cornice(M, cab, [2.65, 6.9, ...alto], F_PORTA, { nj: 4 }); pelle(M, cab, [6.9, 7.2, 7.5, 7.8, 8.1, 8.5], seq(...alto, 3), { col: fum });
    pelle(M, tetto, [0, .5, 1, 1.5, 2, 2.35, 2.7, 3.05, 3.5, 4.2, 5, 5.8, 6.5, 6.9, 7.3, 7.7, 8.1, 8.6, 9.3, 10], [0, .02, .06, .13, .24, .40, .60, .80, .9995], { col: fum, rug: (u, k, p, r) => r + .16 * sm(.5, 1, k) });
    // spessore delle finestre, guarnizioni, gocciolatoio, modanatura, fughe della porta
    M.gomma(.018, .6); for (const F of [F_PARABREZZA, F_PORTA]) { const C = giro(F); fascia(M, cab, C, .006, -.045, -1); fuga(M, cab, C, .034, .005); } fuga(M, cab, giro(vis), .010);
    M.vernice(NERO, .45); orlo(M, cab, seq(0, 10, 26).map(u => [u, TETTO]), .013, 4, .006); M.cromo(.65); orlo(M, cab, seq(1.4, 10, 20).map(u => [u, CINT]), .011, 4, .002); M.vernice(ROSSO, .55); orlo(M, cab, seq(1.4, 10, 16).map(u => [u, FONDO]), .016, 4);
    if (s > 0) { M.vernice(CREMA, .20, .6); marchio(M, facce(cab, PA, PB), 4.55, 1.53, .225, .34); }
    // tergicristalli: quello del guidatore è a riposo, l'altro si è fermato a mezz'aria
    { const W = ([u, y], h = .020) => V.add(cab(u, y), nor(cab, u, y), h), [a, b, c, d] = s > 0 ? [[1.62, 1.868], [.66, 1.918], [.22, 1.905], [1.12, 1.930]] : [[1.50, 1.868], [.88, 2.075], [.66, 1.965], [1.13, 2.195]]; M.ferro(.4, [.075, .07, .065]); M.tubo([W(a, .026), W(b, .028)], .006, 4, { aperto: true }); M.tubo([W(c, .014), W(d, .014)], .009, 4, { aperto: true }); dado(M, W(a, .004), nor(cab, ...a), .016); }
    // visiera sul parabrezza, cerniere, maniglia, specchio
    M.vernice(NERO, .36); pelle(M, (u, q) => { const p = cab(u, TETTO + .012), k = sm(2.35, 1.7, u); return [p[0] * (1 + .03 * q), p[1] + .075 * q - .03 * q * q, p[2] + (.05 + .13 * k) * q]; }, seq(0, 2.35, 8), [0, .5, 1], { gira: true, bordo: .008 });
    M.ferro(.5, [.15, .14, .13]); for (const y of [1.34, 1.70]) { const p = cab(2.68, y), n = nor(cab, 2.68, y); perno(M, V.add(V.add(p, n, .018), [0, -.05, 0]), V.add(V.add(p, n, .018), [0, .05, 0]), .015, 6); } { const p = cab(5.75, 1.72); M.cromo(.45); tubi(M, [[p[0], 1.72, p[2] + .07], [p[0] + .035, 1.72, p[2] + .06], [p[0] + .035, 1.72, p[2] - .06], [p[0], 1.72, p[2] - .07]], .011, 5, 2); }
    M.ferro(.5, [.12, .11, .10]); tubi(M, [[.90, 1.82, .56], [1.10, 1.92, .60], [1.14, 2.02, .60], [1.10, 2.20, .58], [.84, 2.26, .44]], .012, 5, 2); if (s > 0) M.vernice(NERO, .5); else M.vernice(CREMA, .5); M.scatola([1.15, 2.05, .585], [.085, .125, .022], .016, ruota(0, .12, 0)); M.mat([.45, .47, .50], .08, 1, 0, TIPO.GOMMA); M.scatola([1.146, 2.05, .561], [.072, .110, .004], .003, ruota(0, .12, 0));
  });
  M.vernice(ROSSO, .20); cornice(M, cab, [8.5, 11.5, ...alto], F_DIETRO, { col: fum }); M.gomma(.018, .6); fascia(M, cab, giro(F_DIETRO), .006, -.045, -1); fuga(M, cab, giro(F_DIETRO), .034, .005); M.ferro(.6, [.12, .11, .10]); for (const x of [-.22, 0, .22]) asta(M, [x, 1.90, -.535], [x, 2.34, -.498], .012, 6);
  M.gomma(.02); M.poli(pianta(1.112, .97), [0, -1, 0]); M.vernice(ROSSO, .5); M.poli([[-.66, 1.10, .64], [.66, 1.10, .64], [.74, 1.86, .69], [-.74, 1.86, .69]], [0, 0, 1]);
  // sul tetto: luci d'ingombro, trombe, toppa imbullonata
  for (const x of [-.56, -.28, 0, .28, .56]) { const z = .50 - .16 * x * x; M.mat([.46, .17, .02], .25, .1, 0, TIPO.GOMMA); M.tornio([[.036, -.01], [.034, .022], [.020, .046], [.0003, .050]], 8, [x, TETTO + ALTO * .57, z], [0, 1, 0]); }
  for (const [x, l] of [[-.40, .50], [-.53, .40]]) { M.cromo(.45); M.tornio([[.0003, 0], [.022, .01], [.022, l * .6], [.045, l * .90], [.075, l], [.040, l * .92], [.0003, l * .7]], 10, [x, TETTO + .160, -.20], [0, .02, 1]); M.ferro(.5); perno(M, [x, TETTO + .07, .02], [x, TETTO + .145, .02], .014, 5); }
  M.vernice(CREMA, .50); const top = (x, z) => { const k = 1 - Math.max(Math.abs(x) / .82, Math.abs(z - .06) / .50); return [x, TETTO + ALTO * Math.pow(1 - Math.pow(1 - lim(k, 0, 1), 2.3), 1 / 2.3) + .003, z]; }; pelle(M, (z, x) => top(x, z), seq(-.24, .16, 3), seq(.12, .52, 3), { alza: .008, bordo: .012 }); M.ferro(.6); for (const x of [.15, .49]) for (const z of [-.21, .13]) dado(M, V.add(top(x, z), [0, .008, 0]), [0, 1, 0], .012);
}

// ------------------------------------------------------------------ interni
function interni(M) {
  const scuro = (k = .03, r = .9) => M.mat([k * 1.15, k, k * .85], r, 0, .12, TIPO.GOMMA), dentro = { gira: true, alza: .045 };
  M.vernice([.17, .030, .022], .30, .6); ambo(M, () => { cornice(M, cab, [0, 2.65, CINT, TETTO], F_PARABREZZA, { ...dentro, nj: 2 }); cornice(M, cab, [2.65, 6.9, CINT, TETTO], F_PORTA, { ...dentro, nj: 3 }); pelle(M, cab, [6.9, 7.3, 7.7, 8.1, 8.5], [CINT, TETTO], dentro); }); cornice(M, cab, [8.5, 11.5, CINT, TETTO], F_DIETRO, { ...dentro, nj: 2 });
  M.stoffa([.17, .135, .095]); ambo(M, () => pelle(M, tetto, [0, .8, 1.6, 2.4, 3, 4, 5, 6, 7, 7.6, 8.4, 10], [0, .05, .14, .35, .7, .9995], { gira: true, alza: .030 })); ambo(M, s => { M.vernice(s > 0 ? ROSSO : OCRA, .35, .6); pelle(M, cab, [2.4, 2.8, 3.2, 4, 5, 6, 6.8, 7.4, 8.1, 9, 10], [1.16, 1.5, 1.72, CINT], { gira: true, alza: .055 }); });
  M.ferro(.35, [.20, .19, .18]); ambo(M, () => orlo(M, cab, seq(2.3, 7.6, 12).map(u => [u, CINT]), .016, 4, -.050));
  scuro(.028); M.poli(pianta(1.175, 1), [0, 1, 0]); M.poli([[-.76, 1.17, .645], [.76, 1.17, .645], [.78, 1.86, .665], [-.78, 1.86, .665]], [0, 0, -1]);
  // plancia di lamiera verniciata, con il cruscotto davanti al guidatore
  const PR = [[.79, 1.872], [.745, 1.882], [.704, 1.873], [.676, 1.845], [.668, 1.78], [.676, 1.67], [.70, 1.615], [.76, 1.60]], ZP = x => .11 * Math.sqrt(x * x + .01), pl = (x, k) => { const p = via(PR, k); return [x, p[1], p[0] - ZP(x)]; };
  M.vernice([.23, .035, .024], .30, .42); pelle(M, pl, seq(-.86, .86, 10), [0, .7, 1.4, 2, 2.6, 3.2, 4, 5, 5.6, 6.3, 7]);
  M.con([.44, 1.862, .604], ruota(.35, 0, 0), 1, () => { M.vernice(NERO, .25, .5); M.griglia((i, j) => { const a = i / 20 * 6.28318, c = Math.cos(a), s = Math.sin(a), e = .42, [w, h, z] = [[.174, .086, .008], [.188, .097, -.004], [.193, .102, .014], [.186, .095, .11]][j]; return [Math.sign(c) * Math.abs(c) ** e * w, Math.sign(s) * Math.abs(s) ** e * h, z]; }, 20, 3, { chiusa: true, gira: true }); M.gomma(.012); M.poli([[-.175, -.086, .010], [.175, -.086, .010], [.175, .086, .010], [-.175, .086, .010]], [0, 0, -1]); });
  for (const [x, a] of [[.11, .5], [-.03, -.7], [-.17, 1.9]]) { const r = .054, c = [x, 1.795, .664 - ZP(x)], d = [0, .20, -.98]; M.cromo(.35); M.tornio([[r * 1.10, 0], [r * 1.18, .014], [r, .018]], 14, c, d); const Q = versoY(d), P = (a, q, h) => V.add(c, Q([Math.sin(a) * q, h, -Math.cos(a) * q])); M.mat([.40, .35, .24], .5, 0, 0, TIPO.GOMMA); M.griglia((i, j) => P(i / 14 * 6.28318, r * [.0003, .62, 1][j], .010), 14, 2, { chiusa: true, normale: () => V.n(d) }); M.gomma(.02); for (let q = -4; q <= 4; q++) perno(M, P(q * .55 + 3.1416, r * .70, .0115), P(q * .55 + 3.1416, r * (q % 2 ? .82 : .90), .0115), q % 2 ? .0014 : .0024, 3); M.mat([.55, .05, .02], .5, 0, 0, TIPO.GOMMA); perno(M, V.add(c, [0, 0, -.012]), V.add(c, [Math.sin(a) * r * .75, Math.cos(a) * r * .75, -.012]), .003, 3); }
  for (const [k, x] of [-.30, -.35, -.40].entries()) { M.cromo(.4); perno(M, [x, 1.79, .635], [x, 1.80 + .01 * k, .58], .007, 5); }
  // sedile, cassa al posto del passeggero, estintore, leva del cambio con un cornetto
  sedia(M, [.44, 1.40, -.14], [.085, .035, .022]); M.stoffa([.20, .13, .075]); M.scatola([-.46, 1.36, -.16], [.27, .17, .21], .012); M.ferro(.6); for (const x of [-.66, -.26]) M.scatola([x, 1.36, -.16], [.018, .176, .216], .005); M.vernice([.34, .02, .015], .3, .35); M.tornio([[.0003, 0], [.058, .01], [.058, .30], [.03, .345], [.02, .36], [.0003, .365]], 10, [-.12, 1.18, -.30], [0, 1, 0]);
  M.ferro(.4); tubi(M, [[.08, 1.18, .30], [.08, 1.50, .28], [.12, 1.72, .22]], .011, 6, 2); M.osso(); M.corno([[.12, 1.71, .225], [.128, 1.78, .195], [.130, 1.85, .225]], .026, { seg: 8, anelli: 0, passi: 4 }); M.ferro(.45, [.12, .11, .10]); tubi(M, [[-.80, 1.20, -.42], [-.80, 1.9, -.41], [-.70, 2.29, -.36], [.70, 2.29, -.36], [.80, 1.9, -.41], [.80, 1.20, -.42]], .020, 6, 2);
}

// ------------------------------------------------------------------ scarichi verticali
function scarichi(M) {
  ambo(M, () => {
    M.ferro(.65, [.13, .12, .11]); M.tornio([[.0003, .33], [.075, .34], [.096, .38], [.096, 1.11], [.075, 1.15], [.0003, 1.16]], 12, [0, 1.27, ZS], [1, 0, 0]);
    SCAR.forEach((x, k) => {
      const y1 = CIMA[k], P = [[.070, 1.33], [.070, 1.37], [.056, 1.38], [.056, 2.27], [.058, y1 - .34], [.059, y1 - .16], [.068, y1]], n = 13, can = (r, giu, a, b) => M.griglia((i, j) => { const [q, y] = P[a + j], t = i / n * 6.28318, c = Math.cos(t), s = Math.sin(t); return [x + c * q * r, y + (a + j === 6 ? .070 * s : 0), ZS + s * q * r]; }, n, b - a, { chiusa: true, gira: giu });
      M.cromo(.72); can(1, true, 0, 4); M.caldo([.24, .185, .15]); can(1, true, 4, 6); M.caldo([.05, .04, .035]); can(.90, false, 5, 6); M.ferro(.5, [.17, .16, .15]); M.tornio([[.060, 1.50], [.077, 1.52], [.077, 2.00], [.060, 2.02]], n, [x, 0, ZS], [0, 1, 0]);
    });
    M.ferro(.6, [.13, .12, .115]); for (const y of [2.12, 2.42]) M.scatola([.745, y, ZS - .066], [.38, .020, .008], .003); for (const x of SCAR) dado(M, [x, 2.12, ZS - .074], [0, 0, -1], .014);
  });
}

// ------------------------------------------------------------------ fianchi: serbatoio, cassette, predellini
function fianchi(M) {
  M.mx = 1; M.vernice(NERO, .26, .42); M.tornio([[.0003, -.66], [.20, -.655], [.235, -.62], [.245, -.57], [.245, .87], [.235, .92], [.20, .955], [.0003, .96]], 18, [1.0, .715, 0], [0, 0, 1]); M.ferro(.6); for (const z of [-.36, .15, .66]) M.tornio([[.246, -.028], [.254, -.024], [.254, .024], [.246, .028]], 18, [1.0, .715, z], [0, 0, 1]); M.cromo(.5); M.tornio([[.05, 0], [.055, .02], [.045, .035], [.0003, .038]], 10, [1.13, .92, -.12], [.5, .85, 0]);
  M.ferro(.5, [.19, .18, .17]); M.scatola([1.19, .97, .40], [.10, .012, .24], .004); M.scatola([1.20, .60, .40], [.085, .012, .20], .004); for (const g of [-1, 1]) asta(M, [1.25, .60, .40 + g * .18], [1.25, .97, .40 + g * .21], .012, 5);
  M.mx = -1; M.vernice([.055, .050, .046], .45); M.scatola([1.0, .74, .58], [.22, .20, .34], .02); M.ferro(.6); for (const z of [.34, .82]) M.scatola([1.0, .74, z], [.226, .206, .014], .004); M.vernice(OCRA, .42); for (const y of [.62, .86]) M.tornio([[.0003, -.62], [.07, -.61], [.105, -.56], [.105, .08], [.07, .13], [.0003, .14]], 12, [1.06, y, 0], [0, 0, 1]); M.ferro(.6); for (const z of [-.46, -.06]) M.scatola([1.06, .74, z], [.118, .24, .014], .004);
  M.ferro(.5, [.19, .18, .17]); M.scatola([1.18, .965, .58], [.10, .012, .30], .004); M.mx = 1;
}

// ------------------------------------------------------------------ cassone: assi, sponde rattoppate, costole di tubo, torri degli ammortizzatori
const nervata = (z, y) => [1.232 + .013 * [1.53, 1.65, 1.77].reduce((s, q) => s + sm(.036, .018, Math.abs(y - q)), 0) + .016 * rum(z * 2.2, y * 3), y, z], ondulata = (z, y) => [1.236 + .013 * Math.sin(z * 44) + .014 * rum(z * 2, y * 2 + 7), y, z], piana = (z, y) => [1.236 + .026 * rum(z * 2.6 + 3, y * 3.1), y, z];
const COSTE = [[-1.02, 2.50, .84, .50], [-1.74, 2.44, .86, .54], [-2.58, 2.32, .90, .60], [-3.40, 2.14, .95, .68]]; // z, altezza, dove si piega e dove finisce la punta
function cassone(M) {
  const r = caso(41); for (const [x, w] of [[.125, .115], [.355, .105], [.80, .125], [1.075, .135]]) for (const s of [1, -1]) { const k = .8 + r() * .6, a = r() * .05, b = r() * .05; M.stoffa([.165 * k, .108 * k, .068 * k], .92); M.scatola([x * s, 1.366 + r() * .004, -2.12 + (a - b) / 2], [w, .019, 1.32 - (a + b) / 2], .005, ruota(0, (r() - .5) * .006, 0)); }
  M.ferro(.7, [.16, .15, .14]); ambo(M, () => { M.scatola([.56, 1.362, -1.62], [.095, .014, .82], .003); M.scatola([.56, 1.362, -3.16], [.095, .014, .30], .003); M.scatola([1.232, 1.392, -2.13], [.026, .046, 1.35], .006); }); for (const z of [-.86, -2.0, -3.36]) M.scatola([0, 1.25, z], [1.20, .092, .034], .008);
  const Y = [1.44, 1.495, 1.51, 1.55, 1.565, 1.615, 1.63, 1.67, 1.685, 1.735, 1.75, 1.79, 1.805, 1.86], pannello = (S, z0, z1, A, B, c, g) => { M.vernice(c, g); pelle(M, S, A, B, { gira: true, bordo: .02 }); pelle(M, S, seq(z0, z1, 3), [B[0], (B[0] + B[B.length - 1]) / 2, B[B.length - 1]], { alza: .02 }); }, alta = y => [1.44, 1.56, 1.68, y];
  ambo(M, s => {
    const nerv = (z0, z1, c, g) => pannello(nervata, z0, z1, seq(z0, z1, 6), Y, c, g), onde = (z0, z1, y, c, g) => pannello(ondulata, z0, z1, seq(z0, z1, 24), alta(y), c, g), lisc = (z0, z1, y, c, g) => pannello(piana, z0, z1, seq(z0, z1, 6), alta(y), c, g);
    if (s > 0) { nerv(-1.70, -1.05, ROSSO, .20); onde(-2.55, -1.76, 1.95, [.30, .28, .25], .50); nerv(-3.37, -2.60, ROSSO, .17); } else { nerv(-1.70, -1.05, ROSSO, .22); lisc(-2.55, -1.76, 1.90, [.055, .075, .085], .34); nerv(-3.37, -2.60, ROSSO, .25); }
    M.vernice(s > 0 ? OCRA : CREMA, .40, .5); if (s > 0) M.piastra([[-.24, 0], [0, -.24], [.24, 0], [0, .24]], .008, [1.268, 1.66, -2.98], [0, 0, -1], [0, 1, 0]); else pelle(M, piana, seq(-3.05, -2.66, 3), [1.48, 1.62, 1.76], { gira: true, alza: .024, bordo: .022 }); M.ferro(.6); if (s > 0) for (const [a, b] of [[-.19, 0], [.19, 0], [0, .19], [0, -.19]]) dado(M, [1.272, 1.66 + b, -2.98 + a], [1, 0, 0], .013); else for (const z of [-3.02, -2.69]) for (const y of [1.50, 1.74]) dado(M, [1.262, y, z], [1, 0, 0], .013);
    // costole: salgono dalle sponde, si chiudono in alto e calano verso la coda, come la gabbia di una bestia
    for (const [z, h, x, q] of COSTE) { M.ferro(.45, [.17, .16, .15]); M.tubo(morbida([[1.255, 1.36, z], [1.272, 1.72, z], [1.255, mix(1.72, h, .50), z - .01], [1.12, mix(1.72, h, .87), z - .03], [x, h, z - .06], [q, h - .055, z - .08]], 3), t => .050 * Math.pow(1 - Math.pow(t, 2.4), .72) + .003, 7, { aperto: true }); M.scatola([1.264, 1.47, z], [.034, .055, .060], .008); }
    M.ferro(.55, [.15, .14, .13]); tubi(M, [[1.262, 1.92, -1.0], [1.272, 1.93, -1.74], [1.268, 1.88, -2.58], [1.262, 1.80, -3.42]], .020, 6, 2);
    // torri degli ammortizzatori posteriori, a cavalletto
    M.vernice(ROSSO, .30, .5); asta(M, [.74, 1.38, -2.66], [.585, 2.03, -2.66], .030); asta(M, [.40, 1.38, -2.66], [.525, 2.03, -2.66], .030); asta(M, [.62, 1.39, -3.34], [.56, 2.0, -2.68], .026, 6); M.scatola([.555, 2.0, -2.65], [.062, .045, .045], .012); M.ferro(.55, [.15, .14, .13]); for (const x of [.40, .74]) M.scatola([x, 1.392, -2.66], [.055, .010, .07], .004);
    asta(M, [.40, 1.39, -.81], [.40, 2.33, -.81], .024, 6);
  });
  M.vernice(ROSSO, .33, .5); M.tubo([-1.255, -.56, .56, 1.255].map(x => [x, 2.03, -2.66]), .036, 8); M.ferro(.55, [.15, .14, .13]); tubi(M, [[1.16, 1.39, -.81], [1.16, 2.16, -.81], [1.04, 2.34, -.81], [-1.04, 2.34, -.81], [-1.16, 2.16, -.81], [-1.16, 1.39, -.81]], .034, 7, 2); asta(M, [-1.15, 1.88, -.81], [1.15, 1.88, -.81], .022, 6);
  // campanaccio appeso alla traversa
  M.ferro(.3, [.33, .25, .12], .4); M.griglia((i, j) => { const a = i / 10 * 6.28318, [q, y] = [[.028, 0], [.060, -.02], [.075, -.10], [.092, -.19], [.080, -.185]][j]; return [Math.cos(a) * q * 1.2, 1.90 + y, -2.66 + Math.sin(a) * q * .8]; }, 10, 4, { chiusa: true }); perno(M, [0, 1.76, -2.66], [0, 1.68, -2.66], .018, 6); M.ferro(.5); tubi(M, [[-.03, 1.89, -2.66], [-.035, 2.03, -2.62], [0, 2.075, -2.66], [.035, 2.03, -2.70], [.03, 1.89, -2.66]], .010, 5, 2);
}

// ------------------------------------------------------------------ carico: fusti, taniche, catene (le ruote di scorta sono in "scorte")
function carico(M) {
  M.vernice(OCRA, .28, .5); bidone(M, [.88, 1.785, -1.20], [0, 1, 0], .285, .80); M.vernice([.07, .115, .13], .30, .5); bidone(M, [.27, 1.785, -1.18], [.02, 1, .01], .285, .80); M.vernice(ROSSO, .38, .5); bidone(M, [.80, 1.785, -1.80], [0, 1, .02], .285, .80);
  tanica(M, [1.035, 1.585, -2.27], ruota(0, 1.45, 0), ROSSO); tanica(M, [.80, 1.585, -2.30], ruota(0, 1.62, 0), [.10, .12, .06]);
  M.ferro(.5, [.12, .11, .10]); catena(M, [[1.235, 1.90, -2.02], [1.155, 2.08, -1.98], [1.075, 2.215, -1.935], [.80, 2.225, -1.76], [.52, 2.23, -1.50], [.28, 2.225, -1.25], [.085, 2.215, -.955], [.03, 2.06, -.865], [0, 1.88, -.845]], .018, .185); catena(M, [[-1.22, 1.93, -1.5], [-.95, 2.27, -1.42], [-.60, 2.32, -1.45], [-.20, 2.18, -1.55], [-.02, 1.75, -1.75], [-.10, 1.40, -2.0]], .018, .185);
}

// ------------------------------------------------------------------ coda: pannello luci, paraurti con le punte, argano
function coda(M) {
  const cp = (x, y) => [x, y, -3.50 - .014 * rum(x * 2.4, y * 3 + 5)]; const CX = seq(-1.22, 1.22, 14), CY = [1.09, 1.12, 1.20, 1.29, 1.36]; M.vernice(ROSSO, .17); pelle(M, cp, CX, CY, { gira: true, bordo: .03 }); M.vernice(CREMA, .28, .6); marchio(M, facce(cp, CX, CY), .30, 1.222, .13, 1, -1); M.vernice([.20, .19, .17], .6, .5); pelle(M, cp, [-.52, -.34, -.16], [1.13, 1.22, 1.31], { gira: true, alza: .010, bordo: .012 }); M.ferro(.6); for (const x of [-.50, -.18]) for (const y of [1.15, 1.29]) dado(M, [x, y, -3.512], [0, 0, -1], .012);
  M.ferro(.55, [.14, .13, .12]); tubi(M, [[1.21, 1.0, -3.24], [1.21, 1.0, -3.46], [1.10, .99, -3.60], [.6, .985, -3.645], [-.6, .985, -3.645], [-1.10, .99, -3.60], [-1.21, 1.0, -3.46], [-1.21, 1.0, -3.24]], .058, 8, 3);
  ambo(M, () => { M.ferro(.6); M.scatola([.385, 1.0, -3.54], [.05, .085, .10], .012); for (const x of [.99, .75]) { M.ferro(.5, [.10, .095, .09]); M.tornio([[.095, 0], [.099, .032], [.086, .046], [.078, .034]], 14, [x, 1.225, -3.50], [0, 0, -1]); M.mat([.20, .008, .006], .20, .1, 0, TIPO.STOP); M.tornio([[.080, .030], [.050, .050], [.0003, .058]], 14, [x, 1.225, -3.50], [0, 0, -1]); } });
  for (let k = 0; k < 9; k++) { const x = -1.06 + k * .265; if (k === 4) continue; M.ferro(.35, [.27, .26, .245]); spuntone(M, [x, .99, -3.645 + .05 * Math.abs(x) ** 3 - .052], [x * .25, .06, -1], .038, k === 6 ? .10 : .20); }
  // argano: tamburo con il cavo avvolto, motore, rulli e gancio
  const giri = seq(0, 14, 14).map(k => [k % 2 ? .154 : .141, -.19 + k * .38 / 14]), c = [0, 1.61, -3.10]; M.ferro(.5, [.15, .14, .13]); M.tornio([[.0003, -.23], [.20, -.23], [.20, -.205], [.135, -.20]], 14, c, [1, 0, 0]); M.tornio([[.135, .20], [.20, .205], [.20, .23], [.0003, .23]], 14, c, [1, 0, 0]); M.ferro(.25, [.24, .23, .22]); M.tornio(giri, 14, c, [1, 0, 0]);
  M.vernice(OCRA, .4); M.tornio([[.0003, .25], [.090, .26], [.090, .46], [.07, .49], [.0003, .49]], 10, c, [1, 0, 0]); M.ferro(.6); M.scatola([-.30, 1.56, -3.10], [.05, .17, .13], .02); for (const x of [-.25, .25]) M.piastra([[-.16, 0], [.16, 0], [.10, .30], [-.10, .30]], .014, [x, 1.385, -3.10], [0, 0, 1], [0, 1, 0]);
  M.ferro(.3, [.30, .29, .27]); tubi(M, [[.05, 1.762, -3.12], [.03, 1.62, -3.32], [.01, 1.46, -3.505], [0, 1.30, -3.560], [0, 1.10, -3.73]], .012, 5, 3); M.ferro(.5); M.tubo([[-.12, 1.42, -3.47], [.12, 1.42, -3.47]], .032, 8); tubi(M, [[0, 1.12, -3.73], [0, 1.04, -3.76], [0, .97, -3.82], [0, .91, -3.77], [0, .95, -3.70]], .019, 6, 3);
}

// ------------------------------------------------------------------ insieme
const P = {
  massa: 7800, inerzia: [35000, 37500, 6000], baricentro: [0, .93, -.33], aereo: { cxA: 4.2 },
  assi: [
    { z: 2.35, x: 1.02, r: .56, largo: .19, inerzia: 24, sterza: 1, freno: 6400, molla: 108000, compr: 7200, estens: 13000, barra: 42000, finecorsa: 900000, attacco: .92, su: .22, giu: .22, aderenza: 1.02 },
    { z: -1.35, x: .98, r: .56, largo: .30, inerzia: 46, trazione: .5, freno: 3700, molla: 87000, compr: 5700, estens: 10200, barra: 22000, finecorsa: 720000, attacco: .92, su: .22, giu: .22, aderenza: 1.06 },
    { z: -2.65, x: .98, r: .56, largo: .30, inerzia: 46, trazione: .5, freno: 3700, molla: 87000, compr: 5700, estens: 10200, barra: 22000, finecorsa: 720000, attacco: .92, su: .22, giu: .22, aderenza: 1.06 },
  ],
  ruota: { rilassamento: .42, sensibilitaCarico: .09 },
  motore: { coppia: [[450, 1500], [800, 2050], [1200, 2420], [1700, 2600], [2200, 2560], [2700, 2380], [3100, 2140], [3400, 1880], [3700, 1450]], minimo: 560, limite: 3600, inerzia: 2.2, attrito: [70, .075] },
  cambio: { rapporti: [3.6, 2.35, 1.62, 1.2, .93], retro: -3.4, finale: 5.3, rendimento: .82, tempoCambiata: .42, attesaMinima: .8, salita: [1650, 3350], scalata: [850, 2150], convertitore: { capacita: .082, moltiplica: 1.5, blocco: 14 }, differenziale: { precarico: 700, rigidezza: 420, massimo: 6500, centrale: 420 } },
  freni: { stazionamento: 5200, accompagna: 1500 }, sterzo: { angoloMax: 32, margine: 1.12, andata: 2.7, andataVeloce: 1.9, ritorno: 4.2, autoallineamento: .6 },
  aiuto: { imbardata: 66000, tagliaGas: .62, slipMax: 2.6, massimo: 84000 },
  gusci: [ // vomere, muso e radici delle corna, poi cabina con i serbatoi, cassone, carico: le punte delle corna restano fuori
    [[1.15, .47, 3.36], [.20, .47, 3.72], [1.15, .95, 3.38], [.20, .97, 3.68], [1.2, .55, .95], [1.25, 1.42, 2.75], [1.25, 1.42, 2.0], [.36, 1.80, 3.46], [.32, .92, 3.80], [.60, 1.88, .80], [1.22, 1.46, 3.70], [1.22, 1.80, 3.60], [.90, 1.52, 3.80], [.90, 1.76, 3.76]],
    [[.95, 1.0, .80], [.95, 1.0, -.55], [.95, 1.9, .72], [.80, 2.46, .42], [.80, 2.46, -.40], [.95, 1.9, -.50], [1.22, .48, .92], [1.22, .48, -.62], [1.22, .95, .92], [1.22, .95, -.62]],
    [[1.27, 1.32, -.72], [1.27, 1.32, -3.48], [1.27, 1.86, -.72], [1.27, 1.86, -3.45], [.45, .62, -.90], [.45, .62, -3.20], [1.15, .95, -3.68]],
    [[1.1, 1.4, -.80], [1.1, 2.28, -.82], [.95, 2.32, -1.5], [.80, 2.30, -2.35], [1.1, 1.8, -2.75], [1.1, 1.4, -2.8]],
  ],
};

export default {
  id: 'toro', nome: 'Toro', P,
  corpo() { const M = new Modello(); for (const f of [telaio, motore, cofanoTagliato, parafanghi, muso, vomere, cabina, interni, scarichi, fianchi, cassone, carico, coda]) f(M); return M.fine(); },
  vetri() { const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0); for (const s of [1, -1]) { M.mx = s; tappo(M, cab, F_PARABREZZA, -.022); tappo(M, cab, F_PORTA, -.022); } M.mx = 1; tappo(M, cab, F_DIETRO, -.022); return M.fine(); },
  ruote: [() => ruotaMezzo({ r: .56, b: .19, n: 16, disegno: 'blocchi', leggera: true, seg: 32, vernice: CREMA, ruggine: .42, anello: true, bulloni: 7, fori: 6, dentro: .3 }), () => ruotaMezzo({ r: .56, b: .30, doppia: true, n: 12, disegno: 'blocchi', leggera: true, seg: 24, vernice: CREMA, ruggine: .46, fori: 5, dentro: .75, dadi: 5 })],
  sosp: [
    { t: 'ponte', asse: 0, r: .055, diff: .001, dentro: .20 }, { t: 'coil', asse: 0, su: [.62, 1.36, 2.35], giu: [-.42, .05, 0], r: .036, molla: .072, giri: 7, filo: .013, col: NERO, colMolla: [.55, .30, .04] }, { t: 'braccio', asse: 0, su: [.45, .90, 1.40], giu: [-.50, -.02, -.04], r: .034 },
    ...[1, 2].flatMap(k => [{ t: 'ponte', asse: k, r: .085, diff: .235, dentro: .24 }, { t: 'braccio', asse: k, su: [.47, .86, k === 1 ? -.52 : -1.86], giu: [-.50, -.06, .02], r: .042, scatolato: 1.5 }]),
    { t: 'coil', asse: 1, su: [.555, 1.30, -1.35], giu: [-.42, .06, 0], r: .040, molla: .080, giri: 6, filo: .015, col: NERO, colMolla: [.55, .30, .04] }, { t: 'coil', asse: 2, su: [.555, 1.99, -2.65], giu: [-.42, .06, 0], r: .046, molla: .086, giri: 9, filo: .017, col: NERO, colMolla: [.55, .30, .04] },
  ],
  scorte: [{ p: [-.62, 1.897, -1.35], rot: [-.698, .3, Math.PI / 2], asse: 0 }, { p: [-.60, 1.868, -2.05], rot: [-.611, 0, Math.PI / 2], asse: 0 }],
  volante: { p: [.44, 1.72, .43], inc: .62, s: 1.1 }, strumenti: { p: [.44, 1.862, .6005], inc: .35, s: 1.08, max: 180, giri: 4 }, tergi: { x: [.38, -.37], y: 1.98, r: .27, z: .3 }, cintura: 1.90,
  basso: [1.05, .50], vista: { dist: 10, alt: 4.1, mira: 1.55, dentro: [.42, 2.17, .15], inc: .125, siede: { piedi: [1.30, .74], schiena: .16 } }, ombra: [.80, 3.1],
  fiamme: SCAR.flatMap((x, k) => [{ p: [x, CIMA[k] - .02, ZS], d: [0, 1, -.12], r: .06, l: .42, quando: 'gas', due: true }, ...(k % 2 ? [] : [{ p: [x, CIMA[k], ZS], d: [.05, 1, -.25], r: .08, l: .95, quando: 'cambio', due: true }])]),
  fumo: [{ p: [.56, 3.0, ZS], due: true, col: [.05, .045, .04], quanto: 1.2 }, { p: [.92, 2.8, ZS], due: true, col: [.05, .045, .04], quanto: 1 }],
  prove: { t100: [8.5, 11.5], vmax: [138, 168], frena: [48, 68], pendenza: 18, gradino: .5 },
};
