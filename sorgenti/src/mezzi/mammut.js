// Mammut: camion da miniera inventato, il pezzo più grosso del gioco. Zanne lunghe sei metri, pelliccia di catene, copertoni e funi, cassone pieno di rottami.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota } from '../attrezzi.js';
import { ruotaMezzo } from '../pezzi.js';
import { caso, rum } from '../rumore.js';
import { piu, botte, gobba, lastra, faccette, trave, dado, dadi, cordone, catenella, fune, striscia, pelo, zanna, crepa, fascia, scritta, fanale, bidoneR, copertone, ingranaggio, carcassa, lavatrice, straccio } from './_mammut_forma.js';

const GIALLO = [.60, .33, .024], SBIADITO = [.50, .32, .075], OSSO = [.50, .42, .30], VERDE = [.12, .17, .10], ROSSO = [.28, .05, .03], BLU = [.07, .13, .18], CELESTE = [.12, .24, .26], NERO = [.018, .017, .016], FANGO = [.17, .105, .06], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], DIETRO = [0, 0, -1];
const R = 1.30, B = .42, XR = 1.90, ZA = 2.10, ZP = -2.00;
/** Sporco di anni sopra una vernice: fango verso il basso (t = 0), chiazze, sbiadita in alto. Da passare a lastra() come colore */
const sporco = (c, k = .5, seme = 0) => (s, t) => V.per(V.mix(c, FANGO, lim(k * (1.1 * (1 - t) ** 2 + .35 * rum(s * 4.1 + seme, t * 2.3 - seme)), 0, .85)), 1 + k * .35 * rum(s * 9 - seme, t * 1.7 + seme) + .10 * t);
/** Toppa imbullonata su una superficie S(u, v, alza) */
function toppa(M, S, u0, u1, v0, v1, via, col, rug, n = 4) { M.vernice(col, rug, .5); lastra(M, (s, t) => S(mix(u0, u1, s), mix(v0, v1, t), .014 + .006 * Math.sin(s * 9 + t * 7)), n, n, { via, sp: .012, retro: false, colore: sporco(col, .35, u0) }); M.ferro(.6); for (const s of [.08, .92]) for (const t of [.07, .93]) dado(M, S(mix(u0, u1, s), mix(v0, v1, t), .016), via, .018); }

// ------------------------------------------------------------------ telaio, ganci, sotto
function telaio(M) {
  // due longheroni a cassetta che si alzano sopra gli assali, con le ali saldate
  const zz = [3.46, 2.62, 1.45, .98, -1.02, -1.52, -2.60, -3.26], sot = [1.66, 1.97, 1.97, 1.46, 1.46, 1.97, 1.97, 2.04], sop = 2.30;
  M.due(() => {
    M.vernice(GIALLO, .98, .6); trave(M, zz.map((z, i) => [.67, (sop + sot[i]) / 2, z]), X, .25, i => sop - sot[i], .012);
    M.ferro(.8); trave(M, zz.map((z, i) => [.67, sot[i] - .012, z]), X, .36, .034, .008); trave(M, [[.67, sop + .010, 3.40], [.67, sop + .010, -3.26]], X, .36, .034, .008); dadi(M, [.80, 1.62, .55], [.80, 1.62, -.60], 3, X, .026);
    // torrette delle molle dietro: due piastre e il perno
    M.vernice(SBIADITO, .9); for (const z of [-2.82, -2.42]) M.piastra([[.74, 2.00], [.98, 2.30], [1.24, 2.86], [1.24, 3.06], [1.12, 3.12], [.98, 3.06], [.74, 2.42]], .034, [0, 0, z], X, Y); M.ferro(.5); M.tubo([[1.10, 3.02, -2.90], [1.10, 3.02, -2.34]], .045, 8); dado(M, [1.10, 3.02, -2.90], DIETRO, .07, .04);
    // torrette davanti: treppiede che sbuca dalla plancia
    M.vernice(GIALLO, .8); for (const [x, z] of [[.60, 2.52], [.60, 1.70], [1.0, 2.46]]) M.tubo([[x, 2.30, z], [mix(x, .80, .5), 3.10, mix(z, 2.1, .5)], [.80, 3.80, 2.10]], .040, 6, { aperto: true }); M.ferro(.6); M.tornio([[.17, -.03], [.18, .0], [.17, .03], [.09, .06], [.0003, .06]], 12, [.80, 3.86, 2.10], Y); for (let k = 0; k < 4; k++) dado(M, [.80 + Math.cos(k * 1.571) * .135, 3.89, 2.10 + Math.sin(k * 1.571) * .135], Y, .020);
    // cerniere del cassone
    M.vernice(GIALLO, .85); for (const x of [.50, .84]) M.piastra([[2.70, 2.28], [3.30, 2.28], [3.34, 2.60], [3.18, 3.14], [3.04, 3.24], [2.90, 3.14]], .036, [x, 0, 0], DIETRO, Y); M.ferro(.4); M.tubo([[.44, 3.12, -3.05], [.91, 3.12, -3.05]], .055, 10);
  });
  // traverse e trave di coda con il gancio da traino
  M.ferro(.75); for (const [y, z, r] of [[1.74, 1.18, .10], [1.76, -.92, .10], [2.12, 3.30, .11]]) M.tubo([[-.62, y, z], [.62, y, z]], r, 10); M.tubo([[0, 1.66, 1.2], [0, 1.52, -1.5]], .075, 8);
  M.vernice(GIALLO, .95); trave(M, [[-1.05, 2.18, -3.33], [1.05, 2.18, -3.33]], Z, .22, .46, .02); M.ferro(.6); M.piastra([[-.24, -.20], [.24, -.20], [.24, .20], [-.24, .20]], .04, [0, 2.18, -3.455], [-1, 0, 0], Y); for (const [x, y] of [[-.18, -.14], [.18, -.14], [.18, .14], [-.18, .14]]) dado(M, [x, 2.18 + y, -3.475], DIETRO, .032);
  const pg = [[-.255, 1.965], [.255, 1.965], [.255, 2.395], [-.255, 2.395]]; pg.forEach(([x, y], k) => { const [a, b] = pg[(k + 1) % 4]; cordone(M, [[x, y, -3.442], [mix(x, a, .5) + .008, mix(y, b, .5) - .006, -3.442], [a, b, -3.442]], DIETRO, .020); });
  M.ferro(.35, [.16, .15, .145]); M.tubo(morbida([[0, 2.20, -3.46], [0, 2.20, -3.60], [0, 2.26, -3.70], [0, 2.20, -3.79], [0, 2.09, -3.76], [0, 2.07, -3.66]], 3), t => .052 - .018 * t, 8); M.due(() => { M.tubo([[.62, 2.04, -3.45], [.62, 2.04, -3.62]], .035, 7); M.tubo(morbida([[.62, 2.10, -3.60], [.72, 2.04, -3.66], [.62, 1.93, -3.69], [.52, 2.04, -3.66], [.62, 2.10, -3.60]], 2), .024, 5, { aperto: true }); });
  // motore: si vede solo di lato, fra ruota e plancia
  M.vernice([.20, .19, .13], .8, .6); M.scatola([0, 2.36, 2.22], [.40, .36, .92], .05); M.due(() => { M.ferro(.5, [.24, .23, .21]); M.scatola([.36, 2.80, 2.22], [.13, .10, .86], .03, ruota(0, 0, -.5)); for (let k = 0; k < 5; k++) { M.caldo([.26, .18, .13]); M.tubo([[.46, 2.70, 1.56 + k * .32], [.61, 2.65, 1.52 + k * .32], [.64, 2.52, 1.40 + k * .30]], .045, 5, { aperto: true }); } M.tubo([[.65, 2.52, 2.75], [.65, 2.50, 1.10]], .075, 8); });
}

// ------------------------------------------------------------------ cassone: fondo inclinato, fiancate con la pancia spinta in fuori dal carico
const COSTE = [.66, .02, -.62, -1.26, -1.90, -2.54, -3.18];
const yF = z => 2.50 + (.80 - z) * .225 + Math.max(0, -3 - z) * .30, yT = (z, s) => 4.30 - (.80 - z) * .045 - (s < 0 ? .13 * gobba(z, -1.55, .55) : .04 * gobba(z, -.3, .4));
const fianco = (s, z, t, h = 0) => { const y = mix(yF(z) + .10, yT(z, s), t); let k = 0; while (k < 5 && z < COSTE[k + 1]) k++; const q = lim((COSTE[k] - z) / (COSTE[k] - COSTE[k + 1]), 0, 1); return [2.15 + .10 * t + h + .055 * Math.sin(q * 3.1416) * Math.max(0, Math.sin(lim(t * 1.1, 0, 1) * 3.1416)) ** .7 + .03 * botte(z, y, s * 2 + 3), y, z]; };
const sponda = (x, v, h = 0) => [x, 3.24 + .90 * v, -3.56 + .10 * v - h - .022 * botte(x, v, 5) - .03 * gobba(x + .9, 0, .5) * v];
function cassone(M) {
  M.due(s => {
    const pz = (a, t) => mix(.84, mix(-3.50, -3.36, t), a), S = (z, t, h) => fianco(s, z, t, h);
    M.vernice(GIALLO, .59, .5); lastra(M, (a, t) => S(pz(a, t), t), 28, 6, { via: X, colore: sporco(GIALLO, .6, s) }); M.vernice(GIALLO, .95, .6); lastra(M, (a, t) => S(pz(a, t), .5 + t * .5, -.05), 13, 2, { via: [-1, 0, 0] });
    if (s > 0) { toppa(M, S, -.72, -1.16, .22, .72, X, VERDE, .5); toppa(M, S, .54, .14, .52, .9, X, [.20, .085, .055], .5, 3); } else { toppa(M, S, -2.02, -2.44, .04, .96, X, OSSO, .4); toppa(M, S, -.10, -.50, .30, .74, X, BLU, .55); }
    // uno strappo per parte: saldato e tenuto da tre piattine messe di traverso
    const St = faccette((a, t) => S(pz(a, t), t), 28, 6), su = (z, t, h) => piu(St(lim((.84 - z) / (4.34 - .14 * t), 0, 1), t), X, h), [z0, z1, t0, t1] = s > 0 ? [-1.40, -1.76, .90, .22] : [-2.68, -3.02, .18, .82], za = q => mix(z0, z1, q) + .012 * Math.sin(q * 13), ta = q => mix(t0, t1, q);
    cordone(M, [0, .2, .4, .6, .8, 1].map(q => su(za(q), ta(q), .002)), X, .013); M.ferro(.75, [.24, .22, .20]); for (const [q, a] of [[.20, .9], [.50, 1.2], [.78, .8]]) trave(M, [-1, 0, 1].map(k => su(za(q) + .095 * k, ta(q) + .05 * k * a * (s > 0 ? 1 : -1), .006)), Y, .055, .016, .004, { dietro: [-1, 0, 0] });
    // costole color osso; a destra una è stata rifatta con un trave di recupero legato con la corda
    COSTE.forEach((z, k) => { const rif = s < 0 && k === 2; if (rif) M.ferro(.85); else M.vernice(OSSO, .46 + (k * 7 % 3) * .1, .5); trave(M, [-.06, .10, .42, .74, 1].map((t, i) => [2.15 + .10 * t + (t < 0 ? 0 : .045), S(z, t)[1], z + (rif ? .05 - .025 * i : 0)]), Z, rif ? .10 : .15, i => [.05, .11, .13, .12, .10][i], .018, { tappi: false, dietro: [-1, 0, 0] }); if (k % 2) { M.ferro(.5); dadi(M, [2.262, S(z, .16)[1], z], [2.30, S(z, .86)[1], z], 3, X, .021); } });
    // bordo in alto ammaccato, corrente in basso, montante d'angolo, travi sotto il fondo
    M.vernice(GIALLO, .66, .5); trave(M, [...Array(12)].map((_, i) => { const z = mix(.92, -3.40, i / 11); return [2.27 - (s < 0 ? .06 * gobba(z, -1.55, .5) : 0), yT(z, s) + .03, z]; }), X, .18, .13, .025); M.ferro(.85); trave(M, [.84, -1.2, -3.0, -3.50].map(z => [2.26, yF(z) + .10, z]), X, .15, .09, .015);
    M.vernice(GIALLO, .9); trave(M, [[2.18, yF(-3.4) - .02, -3.48], [2.25, 4.20, -3.38]], Z, .14, .14, .02); trave(M, [[.67, yF(.7) - .06, .7], [.67, yF(-3.0) - .06, -3.0]], X, .20, .16, .015);
    // catene e ganci che tengono chiusa la sponda
    M.ferro(.5, [.17, .16, .15]); catenella(M, [[2.20, 4.12, -3.50], [2.02, 3.62, -3.70], [1.78, 3.26, -3.68]], .019, .215, { n: 3 }); M.tubo(morbida([[1.78, 3.26, -3.68], [1.76, 3.16, -3.70], [1.70, 3.10, -3.70], [1.64, 3.16, -3.69], [1.66, 3.22, -3.68]], 2), .020, 5);
  });
  M.ferro(.9); for (const z of COSTE) trave(M, [[-2.16, yF(z) + .06, z], [2.16, yF(z) + .06, z]], Z, .14, .11, .012, { tappi: false }); lastra(M, (a, t) => { const z = mix(.84, -3.52, t); return [mix(-2.18, 2.18, a), yF(z) + .12, z]; }, 2, 8, { via: [0, -1, 0] });
  // testata: la parete verso la cabina
  const testa = (x, t, h = 0) => [x, mix(2.55, 4.30, t), .86 + h + .035 * botte(x, t * 1.7, 9)]; M.vernice(GIALLO, .58, .5); lastra(M, (a, t) => testa(mix(-2.22, 2.22, a), t), 16, 5, { via: Z, colore: sporco(GIALLO, .5, 7) }); M.vernice(GIALLO, .95, .6); lastra(M, (a, t) => testa(mix(-2.2, 2.2, a), .55 + .45 * t, -.05), 10, 2, { via: DIETRO });
  M.vernice(OSSO, .55, .5); for (const x of [-1.86, -1.24, -.62, 0, .62, 1.24, 1.86]) trave(M, [.05, .5, 1].map(t => testa(x, t, .05)), X, .13, .11, .016, { tappi: false, dietro: DIETRO }); M.vernice(GIALLO, .66, .5); trave(M, [-2.32, -1.2, -.3, .8, 2.32].map((x, i) => [x, 4.33 - [0, .03, -.02, .01, 0][i], .90]), Z, .17, .13, .025);
  // sponda di dietro: sei riquadri fra sette costole, uno è una lamiera presa altrove
  const col = [[GIALLO, .46], [GIALLO, .56], [SBIADITO, .48], [OSSO, .40], [GIALLO, .44], [GIALLO, .60]], gonfia = (s, t) => .025 * Math.sin(s * 3.14) * Math.sin(t * 3.14);
  [...'MAMMUT'].forEach((c, k) => { const a = 2.10 - k * .70, f = (s, t) => sponda(a - .70 * s, t, gonfia(s, t)), piatta = faccette(f, 5, 5), st = k === 3 ? .10 : 0; M.vernice(...col[k], .5); lastra(M, f, 5, 5, { via: DIETRO, sp: .03, colore: sporco(col[k][0], .45, k) });
    M.vernice([.026, .024, .022], k === 3 ? .12 : .30, .6); scritta(M, c, (x, y) => V.add(piatta((.115 + x - st * (y - .3)) / .70, .17 + (y + st * (x - .23)) / .90), [0, 0, -.004]), .47, .60, 0, DIETRO, { fitta: 3 }); });
  for (let k = 0; k <= 6; k++) { const a = 2.10 - k * .70; M.vernice(OSSO, .50, .5); trave(M, [0, .5, 1].map(v => sponda(a, v, .035)), X, .10, .08, .014, { tappi: false, dietro: Z }); M.ferro(.5); for (const v of [.12, .88]) dado(M, sponda(a, v, .075), DIETRO, .022); }
  M.vernice(GIALLO, .62, .5); trave(M, [-2.16, -1.2, -.4, .6, 2.16].map(x => sponda(x, 1.03, .02)), Z, .16, .12, .02); trave(M, [-2.16, 0, 2.16].map(x => sponda(x, -.03, .02)), Z, .13, .12, .02);
}

// ------------------------------------------------------------------ carico: il mucchio di rottami
const mucchio = (x, z) => 3.98 + .50 * Math.exp(-(((x + .15) / 1.5) ** 2) - ((z + .45) / 1.3) ** 2) - .20 * sm(-1.9, -3.3, z) - .10 * sm(1.5, 2.1, Math.abs(x)) + .10 * rum(x * 2.3, z * 2.3) + .05 * rum(x * 6, z * 6 + 9);
function carico(M) {
  const r = caso(71), TINTE = [[.085, .040, .024], [.075, .072, .068], [.14, .060, .030], [.045, .040, .037], [.075, .12, .12], [.20, .040, .026], [.34, .29, .21], [.40, .23, .03], [.11, .050, .028]], T = () => TINTE[r() * TINTE.length | 0], q = [], met = c => r() < .5 ? M.vernice(c, .7, .6) : M.ferro(.7, V.per(c, 1.4), .55);
  // fondo: lamiere schiacciate, ogni faccia di un colore
  for (let i = 0; i <= 11; i++) { q.push([]); for (let j = 0; j <= 20; j++) { const b = i % 11 && j % 20 ? .8 : 0, x = mix(-2.10, 2.10, (i + (r() - .5) * b) / 11), z = mix(.78, -3.46, (j + (r() - .5) * b) / 20); q[i].push([x, mucchio(x, z) - .05 + (r() - .5) * .20, z]); } }
  for (let i = 0; i < 11; i++) for (let j = 0; j < 20; j++) { const a = q[i][j], b = q[i + 1][j], d = q[i + 1][j + 1], e = q[i][j + 1]; met(T()); if (r() < .5) { M.poli([a, b, d], Y); if (r() < .5) met(T()); M.poli([a, d, e], Y); } else { M.poli([a, b, e], Y); if (r() < .5) met(T()); M.poli([b, d, e], Y); } }
  // ferraglia piccola: lamiere, tubi, angolari. Quello che sbatte contro le sponde si schiaccia, non le buca
  M.tr = { p: q => q[1] < 4.42 ? [lim(q[0], -2.12, 2.12), q[1], lim(q[2], -3.42, .78)] : q, n: n => n };
  for (let k = 0; k < 50; k++) { const x = mix(-1.95, 1.95, r()), z = mix(.55, -3.25, r()), c = T(); M.con([x, mucchio(x, z) + .05, z], ruota((r() - .5) * 1.5, r() * 6.28, (r() - .5) * 1.5), 1, () => { met(c); const t = r(); if (t < .4) straccio(M, .24 + r() * .4, .2 + r() * .4, k, 2, false); else if (t < .72) M.tubo([[0, -.4 - r() * .4, 0], [.03, .3 + r() * .4, .02]], .018 + r() * .03, 6); else trave(M, [[0, -.3 - r() * .4, 0], [0, .3 + r() * .3, 0]], X, .05 + r() * .09, .03 + r() * .06, .008); }); }
  // pezzi grossi che si riconoscono da lontano
  const p = (x, y, z, rot, s, f) => M.con([x, y, z], rot, s, f);
  p(.86, 4.02, -1.72, ruota(-.16, 2.74, .12), 1, () => carcassa(M, CELESTE)); p(-.95, 4.50, -.62, ruota(1.02, .5, .35), 1, () => { M.ferro(.7, [.17, .15, .135]); ingranaggio(M, .52, 11, .13); });
  p(-.42, 4.10, -2.62, ruota(.45, .3, 1.35), 1, () => bidoneR(M, .29, .88, ROSSO, .5)); p(1.60, 4.36, .22, ruota(.35, 0, -.4), 1, () => bidoneR(M, .29, .88, SBIADITO, .55)); p(-1.72, 4.10, -2.55, ruota(1.35, .15, .1), 1, () => bidoneR(M, .29, .88, BLU, .5));
  p(.30, 4.62, .20, ruota(1.1, .4, .2), 1, () => copertone(M, .46, .28)); p(-.98, 4.02, -3.06, ruota(.35, 0, .22), 1, () => copertone(M, .42, .26)); p(-1.72, 4.30, .22, ruota(.5, .5, .55), 1, () => copertone(M, .40, .24));
  p(-.40, 4.40, -1.62, ruota(-.3, 3.6, .4), 1, () => lavatrice(M)); p(-1.85, 4.30, -.92, ruota(.5, 1.2, .9), 1, () => straccio(M, 1.0, .8, 3, 4));
  // travi, tubi e costole di qualche bestia che spuntano
  M.ferro(.85); trave(M, [[-.3, 4.0, .1], [-1.55, 5.0, .35]], Z, .14, .10, .02); M.vernice(ROSSO, .6); M.tubo([[-.2, 3.9, -2.4], [-.55, 4.80, -3.25]], .055, 8, { aperto: true }); M.ferro(.6); M.tubo([[.0, 4.1, -.6], [.12, 5.02, -.95]], .05, 8, { aperto: true });
  for (const [z, a, l] of [[-.42, 1, .90], [-.80, .85, .98], [-1.16, .7, .84]]) M.corno([[2.02, 4.0, z], [2.14, 4.0 + l * .55, z - .06], [1.92, 4.0 + l * .95, z - .16], [1.54, 4.0 + l * 1.08, z - .24]], .075 * a + .012, { seg: 6, anelli: 0, passi: 3, punta: [.40, .33, .23], forma: t => 1 - .55 * t, schiaccia: .4 });
  // la zanna vecchia, spezzata chissà quando, legata sopra il carico con la punta che sporge dietro
  const Q = zanna(M, [[-.55, 4.52, -.25], [-1.00, 4.66, -.95], [-1.36, 4.64, -1.80], [-1.52, 4.66, -2.65], [-1.42, 4.92, -3.30], [-1.08, 5.26, -3.55], [-.68, 5.44, -3.50]], .185, { k: 9, seg: 12, passi: 30, forma: [[0, .98], [.4, 1], [.7, .76], [.88, .46], [.97, .2], [1, .04]], schegge: [{ t: .25, d: Y, dt: .07, da: .7, h: .04 }] }); crepa(M, Q, .06, .34, [-.4, 1, 0], .012, 2); crepa(M, Q, .42, .66, [0, 1, -.5], .010, 5); M.osso([.60, .50, .36], .7); M.poli([...Array(10)].map((_, i) => piu(Q.P(0, i * .628), Q.b(0).d, -.05 * (i * 7 % 3))), V.per(Q.b(0).d, -1));
  for (const t of [.36, .62]) fune(M, [...Array(17)].map((_, i) => Q.P(t + i * .0011, i * .785, .014)), .018, [.30, .21, .12], { passi: 16, n: 1, lati: 4 });
  M.tr = null;
  // funi tese sopra il mucchio e legate ai bordi
  for (const [z, w, h] of [[-.98, .1, .34], [-2.72, -.2, .30]]) fune(M, [[-2.365, yT(z, -1) - .02, z + w], [-2.28, yT(z, -1) + .12, z + w], [-1.35, mucchio(-1.35, z) + .62, z], [.6, mucchio(.6, z) + h + .55, z - w * .5], [2.28, yT(z, 1) + .12, z - w], [2.365, yT(z, 1) - .02, z - w]], .024, [.30, .21, .12], { passi: 24, lati: 4 });
}

// ------------------------------------------------------------------ muso: paraurti, radiatore, luci, scaletta
const PAR = [[1.62, 3.49], [1.66, 3.54], [1.66, 3.70], [1.61, 3.79], [1.34, 3.84], [1.06, 3.81], [.97, 3.73], [.95, 3.60], [.99, 3.49]];
const par = (k, x, h = 0) => { const i = lim(Math.floor(k), 0, 7), f = k - i, y = mix(PAR[i][0], PAR[i + 1][0], f), z = mix(PAR[i][1], PAR[i + 1][1], f), q = sm(1.45, 2.32, Math.abs(x)), d = sm(3.52, 3.74, z); return [x, y + (y > 1.4 ? -.05 : .15) * q - .03 * gobba(x, -1.7, .5), z + h - (.15 * q * q + .09 * gobba(x, -2.0, .42) - .02 * botte(x, y, 2)) * d]; };
function muso(M) {
  const f = (a, b) => par(b * 8, mix(-2.32, 2.32, a)), piatto = faccette(f, 26, 8); M.vernice(GIALLO, .42, .5); lastra(M, f, 26, 8, { via: Z, colore: (s, t) => sporco(GIALLO, .55, 2)(s, 1 - t) }); for (const s of [1, -1]) M.poli([0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => par(k, 2.32 * s)), [s, 0, 0]);
  cordone(M, [0, 1, 2, 3, 4].map(i => piatto(.875 + .020 * i + .004 * (i % 2), (4.8 - .42 * i) / 8)), Z, .013);
  // strisce di pericolo, dove la ruggine ne ha lasciate
  for (let k = -7; k <= 7; k++) { if (Math.abs(k) === 3 || k === 5) continue; M.vernice(NERO, .26, .6); lastra(M, (s, t) => V.add(piatto(.5 + (k * .30 + (s - .5) * .15 - (t - .5) * .34) / 4.64, (3.06 + t * 1.86) / 8), [0, 0, .004]), 2, 4, { via: Z }); }
  // radiatore: cornice, otto moduli tutti diversi, barre di protezione
  M.vernice(GIALLO, .62, .5); M.due(() => trave(M, [[1.40, 1.60, 3.56], [1.40, 3.14, 3.56]], X, .18, .28, .02, { tappi: false })); trave(M, [[-1.48, 1.70, 3.56], [1.48, 1.70, 3.56]], Z, .30, .15, .02); trave(M, [[-1.3, 3.06, 3.56], [1.3, 3.06, 3.56]], Z, .28, .18, .02);
  const mod = [[.34, .19, .10], [.17, .16, .15], [.22, .20, .18], [.20, .11, .07], [.19, .17, .155], [.36, .22, .12], null, [.18, .165, .15]];
  for (let c = 0; c < 4; c++) for (let f = 0; f < 2; f++) { const x0 = -1.29 + c * .65, y0 = 1.79 + f * .60, m = mod[c + f * 4]; if (!m) { M.vernice(VERDE, .55); lastra(M, (s, t) => [x0 + .015 + s * .62, y0 + .01 + t * .57, 3.63 + .02 * botte(s * 2, t * 2, 4)], 4, 4, { via: Z, sp: .02 }); M.ferro(.5); for (const [u, v] of [[.06, .06], [.94, .06], [.94, .94], [.06, .94], [.5, .06], [.5, .94]]) dado(M, [x0 + .01 + u * .62, y0 + .01 + v * .57, 3.65], Z, .02); continue; }
    M.ferro(.45, m, .5); lastra(M, (s, t) => { const k = Math.round(s * 24); return [x0 + s * .64, y0 + t * .59, 3.57 + (k % 2 ? .03 : 0) - .03 * gobba(s - .5, .1 * f, .3) * gobba(t, .4, .4)]; }, 24, 2, { via: Z, colore: s => V.per(m, Math.round(s * 24) % 2 ? 1.6 : .22) }); }
  M.vernice(GIALLO, .66); for (const x of [-.645, 0, .645]) trave(M, [[x, 1.76, 3.62], [x, 3.0, 3.62]], X, .07, .08, .01, { tappi: false, dietro: DIETRO }); trave(M, [[-1.32, 2.385, 3.62], [1.32, 2.385, 3.62]], Z, .08, .06, .01, { tappi: false, dietro: DIETRO });
  M.ferro(.5, [.20, .185, .17]); for (const [x, p] of [[-1.0, .03], [-.34, -.03], [.34, .07], [1.0, 0]]) M.tubo(morbida([[x, 1.62, 3.76], [x + p, 1.95, 3.84], [x - p, 2.5, 3.82 - Math.abs(p)], [x, 3.08, 3.74]], 2), .036, 6, { aperto: true }); M.vernice(ROSSO, .5); M.tornio([[.0003, 0], [.085, 0], [.085, .05], [.05, .07], [.0003, .07]], 10, [-.95, 3.14, 3.62], Y);
  // fari: a sinistra uno solo, a destra tre diversi
  fanale(M, [1.62, 2.20, 3.80], [.04, -.05, 1], .18, { sbarre: true, staffa: [1.46, 1.95, 3.60], guscio: SBIADITO, seg: 16 }); fanale(M, [-1.70, 2.24, 3.82], [-.03, -.05, 1], .21, { sbarre: true, staffa: [-1.46, 2.0, 3.60], guscio: OSSO, seg: 16 }); fanale(M, [-2.07, 1.93, 3.70], [-.10, -.05, 1], .13, { staffa: [-2.02, 1.62, 3.62], guscio: ROSSO }); fanale(M, [-2.07, 2.34, 3.70], [-.1, -.05, 1], .12, { staffa: [-1.86, 2.10, 3.66] });
  // scaletta di sinistra: gradini fissi, gli ultimi due appesi a strisce di gomma
  M.vernice(GIALLO, .55, .5); for (const x of [1.86, 2.24]) M.tubo(morbida([[x, 1.60, 3.74], [x, 3.10, 3.80], [x, 3.46, 3.80], [x, 3.54, 3.70], [x, 3.52, 3.52], [x, 3.24, 3.48]], 2), .024, 6, { aperto: true }); M.ferro(.55); for (let k = 0; k < 5; k++) trave(M, [[1.84, 1.86 + k * .30, 3.79], [2.26, 1.86 + k * .30, 3.79]], Z, .10, .028, .006); for (const y of [.56, .82]) trave(M, [[1.86, y, 3.68], [2.24, y + .02, 3.68]], Z, .10, .03, .006); for (const x of [1.88, 2.22]) striscia(M, [x, 1.14, 3.72], [0, -1, -.04], Z, .62, .07, { col: [.07, .06, .05] });
}

// ------------------------------------------------------------------ plancia, ringhiera e roba sopra
const fronte = (x, t, h = 0) => [x, 3.20 + t * .50 - .05 * (x / 2.3) ** 2, 3.80 + h + .10 * Math.sin(t * 1.9) - .10 * (x / 2.3) ** 2 + .025 * botte(x, t, 8)];
function plancia(M) {
  M.vernice(GIALLO, .78, .6); lastra(M, (a, b) => { const x = mix(-2.36, 2.36, a), z = mix(1.02, 3.74, b); return [x, 3.22 - .02 * gobba(x, -1.2, 1) * gobba(z, 2.4, 1) + .012 * botte(x, z, 6), z]; }, 14, 7, { via: Y, colore: (s, t) => V.per(FANGO, 1.1 + .4 * rum(s * 7, t * 5)) });
  M.due(() => { M.gomma(.008, 1); M.tornio([[.22, .012], [.0003, .012]], 14, [.80, 3.22, 2.10], Y); M.ferro(.6); M.tornio([[.29, 0], [.29, .03], [.225, .035], [.215, .010]], 14, [.80, 3.22, 2.10], Y); });
  M.vernice(GIALLO, .60, .5); trave(M, [-2.36, -1.6, -.5, .8, 2.36].map((x, i) => [x, 3.15 - [.05, .02, 0, 0, 0][i], 3.76]), Z, .05, .17, .012); M.due(() => trave(M, [[2.37, 3.15, 3.78], [2.37, 3.15, 1.0]], X, .05, .16, .012)); trave(M, [[-2.36, 3.15, 1.0], [2.36, 3.15, 1.0]], Z, .05, .16, .012);
  M.ferro(.85); for (const z of [1.04, 3.50]) { trave(M, [[-2.3, 3.08, z], [2.3, 3.08, z]], Z, .12, .13, .012, { tappi: false, dietro: Y }); M.due(() => trave(M, [[.72, 2.32, z], [.72, 3.06, z]], X, .16, .12, .012)); }
  M.vernice(GIALLO, .95, .6); lastra(M, (a, b) => [mix(-2.34, 2.34, a), 3.185, mix(1.04, 3.74, b)], 8, 4, { via: [0, -1, 0] }); M.due(() => trave(M, [[1.55, 3.12, 1.06], [1.55, 3.12, 3.72]], X, .09, .11, .01, { tappi: false, dietro: Y }));
  // fronte: scudo bombato da cui pende la pelliccia, con il numero della cava
  const fr = (a, t) => fronte(mix(-2.34, 1.04, a), t), piatto = faccette(fr, 16, 4); M.vernice(GIALLO, .44, .5); lastra(M, fr, 16, 4, { via: Z, sp: .03, colore: sporco(GIALLO, .4, 5) }); M.ferro(.5); for (let k = 0; k < 9; k++) dado(M, fronte(-2.2 + k * .39, .94, .002), Z, .022); M.vernice([.026, .024, .022], .20, .6); scritta(M, 'CAVA 7', (x, y) => V.add(piatto((.62 + x) / 3.38, .17 + y / .50), [0, 0, .004]), .29, .34, .37, Z, { fitta: 3 });
  cordone(M, [0, 1, 2, 3, 4].map(i => piatto(.040 + .017 * i + .004 * (i % 2), .97 - .23 * i)), Z, .012);
  // ringhiera piegata
  M.vernice([.55, .32, .035], .50, .45); const P = [[-2.30, 1.12], [-2.30, 2.4], [-2.30, 3.62], [-1.45, 3.70], [-.55, 3.70], [.35, 3.70], [1.0, 3.70]], pie = [.02, .10, .02, -.03, 0, .06, 0]; P.forEach(([x, z], i) => M.tubo([[x, 3.20, z], [x + pie[i] * .5, 3.7, z], [x + pie[i], 4.08 - Math.abs(pie[i]) * .6, z + pie[i] * .5]], .027, 6, { aperto: true }));
  for (const [t, h] of [[1, 4.08], [.6, 3.82]]) M.tubo(morbida(P.map(([x, z], i) => [x + pie[i] * t, h - Math.abs(pie[i]) * .6 * t, z + pie[i] * .5 * t]), 2), .025, 6);
  // due filtri dell'aria grossi come bidoni, quadro elettrico, taniche
  for (const [x, z, c, h] of [[-1.62, 3.12, OSSO, .78], [-1.02, 3.20, GIALLO, .70]]) { M.vernice(c, .50, .5); M.tornio([[.27, 0], [.27, .16], [.255, .18], [.255, h - .18], [.27, h - .16], [.27, h - .08], [.12, h], [.12, h + .11], [.30, h + .13], [.31, h + .20], [.18, h + .27], [.0003, h + .29]], 14, [x, 3.23, z], Y); }
  M.vernice(BLU, .55, .5); M.scatola([-1.86, 3.58, 1.42], [.34, .36, .26], .03); M.ferro(.5); for (const y of [3.36, 3.78]) M.tubo([[-1.50, y, 1.69], [-1.50, y + .08, 1.69]], .016, 6); M.vernice(GIALLO, .3); M.poli([[-1.98, 3.52, 1.684], [-1.74, 3.52, 1.684], [-1.86, 3.74, 1.684]], Z);
  for (const [x, c] of [[-.30, ROSSO], [-.08, VERDE]]) { M.vernice(c, .5, .55); M.scatola([x, 3.45, 1.28], [.085, .21, .165], .03); M.ferro(.5); M.tubo([[x, 3.65, 1.20], [x, 3.70, 1.22], [x, 3.70, 1.34], [x, 3.65, 1.36]], .012, 5); }
}

// ------------------------------------------------------------------ cabina: u 0..4 gira attorno (davanti, sinistra, dietro, destra)
const Uc = [0, .035, .075, .28, .5, .72, .925, .965], UU = [0, 1, 2, 3].flatMap(k => Uc.map(u => u + k)).concat(4);
const cab = (u, y, h = 0) => { const t = (y - 3.24) / 1.48, x0 = 1.00 + .03 * t - h, x1 = 2.30 - .03 * t + h, z0 = 1.20 + .02 * t - h, z1 = 2.74 + .13 * t + h, r = .11 + h, k = Math.floor((u + 4) % 4 + 1e-9) % 4, f = (u + 4) % 1, w = .075, an = 1.5708 * (1 - k), A = [[x0 + r, z1 - r], [x1 - r, z1 - r], [x1 - r, z0 + r], [x0 + r, z0 + r]], a = A[k], b = A[(k + 1) % 4], d = q => [Math.cos(q) * r, Math.sin(q) * r]; const g = f < w ? .7854 * (1 - f / w) : f > 1 - w ? -.7854 * (f - 1 + w) / w : 0, e = d(an + g), q = lim((f - w) / (1 - 2 * w), 0, 1); return [mix(a[0], b[0], q) + e[0], y, mix(a[1], b[1], q) + e[1]]; };
const FIN = [[.042, .958], [1.055, 1.86], [2.28, 2.72], [3.12, 3.945]], CINTA = 3.76, ALTO = 4.655; // finestre: davanti, porta, dietro, destra
function pan(M, a, b, y0, y1, nv, op = {}) { const L = UU.filter(u => u > a + .01 && u < b - .01), U = [a, ...L, b], n = U.length - 1, f = s => { const q = lim(s * n, 0, n), i = Math.min(n - 1, Math.floor(q)); return mix(U[i], U[i + 1], q - i); }, m = (U[0] + U[n]) / 2, c = cab(m, 4), d = cab(m, 4, .1); lastra(M, (s, t) => { const u = f(s), y = mix(y0, y1, t), p = cab(u, y, op.h || 0), q = cab(u, y, (op.h || 0) + .1), k = op.liscia ? 0 : .10 * botte(p[0] + p[2], y * 1.5, 11); return V.add(p, V.sub(q, p), k); }, n, nv, { via: V.sub(d, c), sp: .045, dietro: () => M.vernice([.15, .17, .13], .50, .7), ...op }); }
function cabina(M) {
  const G = () => M.vernice(GIALLO, .46, .45), sg = sporco(GIALLO, .45, 3); G(); for (let k = 0; k < 4; k++) { pan(M, k, k + 1, 3.24, CINTA, 3, { bordi: '3', colore: sg }); pan(M, k, k + 1, ALTO, 4.72, 1, { bordi: '2' }); }
  FIN.forEach((f, k) => pan(M, f[1], k < 3 ? FIN[k + 1][0] : 4 + FIN[0][0], CINTA, ALTO, 3, { bordi: '01' }));
  // porta presa da un altro mezzo, cerniere, maniglia, corrimano
  M.vernice(VERDE, .45, .5); pan(M, 1.11, 1.86, 3.30, CINTA - .02, 3, { h: .012, sp: .012, retro: false, colore: sporco(VERDE, .5, 1) }); M.ferro(.5); for (const y of [3.40, 3.70]) M.tubo([[2.335, y, 2.60], [2.335, y + .10, 2.60]], .020, 6); trave(M, [[2.345, 3.66, 1.46], [2.345, 3.66, 1.62]], Y, .03, .03, .006); M.tubo(morbida([[2.29, 3.55, 1.27], [2.36, 3.62, 1.25], [2.36, 4.40, 1.25], [2.28, 4.48, 1.27]], 3), .017, 6);
  // guarnizione del parabrezza
  M.gomma(.02); for (const [a, b, c, d] of [[.034, .966, CINTA - .03, CINTA + .010], [.034, .966, ALTO - .010, ALTO + .03], [.030, .053, CINTA, ALTO], [.947, .970, CINTA, ALTO]]) pan(M, a, b, c, d, 1, { h: .008, sp: 0, liscia: true });
  // tetto bombato con il bordo che sporge, soffitto, visiera
  const c = [1.65, 2.04]; M.vernice(OSSO, .46, .5); M.griglia((i, j) => { const k = [0, 0, .12, .30, .65, 1][j], p = cab(UU[i], 4.72, .06); return [mix(p[0], c[0], k), [4.68, 4.75, 4.79, 4.82, 4.84, 4.85][j] + (j > 1 && j < 5 ? .015 * botte(p[0] * (1 - k), p[2] * (1 - k), 3) : 0), mix(p[2], c[1], k)]; }, 32, 5, { chiusa: true, normale: (p, n) => Math.hypot(p[0] - c[0], p[2] - c[1]) < .01 ? Y : n });
  M.vernice([.13, .13, .11], .4, .8); M.griglia((i, j) => j ? [c[0], 4.70, c[1]] : cab(UU[i], 4.69), 32, 1, { chiusa: true, gira: true, normale: () => [0, -1, 0] });
  M.vernice(GIALLO, .55); lastra(M, (s, t) => [mix(1.00, 2.30, s), 4.785 - .012 * t + .03 * Math.sin(s * 3.14) * t, mix(2.88, 3.08, t)], 8, 2, { via: Y, sp: .02 });
  // sul tetto: tre fari da lavoro, trombe, lampeggiante rotto, telo arrotolato, antenna
  for (const [x, r] of [[1.22, .085], [1.63, .10], [2.04, .085]]) fanale(M, [x, 4.93, 2.86], [0, -.10, 1], r, { seg: 12, staffa: [x, 4.80, 2.74], guscio: x > 1.5 && x < 1.8 ? ROSSO : undefined }); M.vernice(VERDE, .15, .9); M.tubo([[1.12, 4.93, 1.36], [1.6, 4.94, 1.38], [2.20, 4.93, 1.36]], t => .095 + .012 * Math.sin(t * 9), 9); for (const x of [1.30, 1.98]) fune(M, [[x, 4.82, 1.24], [x, 5.00, 1.29], [x, 5.03, 1.40], [x, 4.94, 1.49], [x, 4.82, 1.50]], .014, [.30, .22, .13], { passi: 7, lati: 4 });
  M.cromo(.5); for (const x of [1.06, 1.16]) M.tornio([[.012, 0], [.018, .16], [.030, .24], [.062, .30], [.056, .30], [.018, .22], [.0003, .2]], 10, [x, 4.92 + (x - 1) * .4, 2.42], Z); M.mat([.42, .15, .02], .25, 0, .1, TIPO.GOMMA); M.tornio([[.07, 0], [.065, .10], [.045, .13], [.0003, .14]], 10, [2.05, 4.84, 1.80], Y); M.gomma(.03); M.tubo([[2.18, 4.80, 1.62], [2.20, 5.1, 1.56], [2.18, 5.48, 1.44]], t => .009 * (1 - t * .6), 4);
  M.ferro(.4, [.05, .048, .045]); M.tubo([[1.50, 3.745, 2.80], [1.50, 3.755, 2.835], [2.02, 3.805, 2.845]], .010, 4); trave(M, [[1.70, 3.785, 2.83], [2.20, 3.835, 2.838]], Z, .02, .022, .005);
  // specchio su un braccio di tubo
  M.ferro(.5); M.tubo(morbida([[2.27, 4.52, 2.82], [2.32, 4.50, 3.05], [2.32, 4.10, 3.06], [2.29, 4.05, 2.80]], 3), .014, 6); M.vernice(GIALLO, .5); M.scatola([2.26, 4.30, 3.08], [.085, .17, .022], .012); M.mat([.45, .47, .50], .08, 1, 0, TIPO.GOMMA); M.poli([[2.19, 4.15, 3.056], [2.33, 4.15, 3.056], [2.33, 4.45, 3.056], [2.19, 4.45, 3.056]], DIETRO);
}
export const vetri = () => { const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0); for (const [a, b] of FIN) pan(M, a, b, CINTA, ALTO, 2, { h: -.022, sp: 0, liscia: true }); return M.fine(); };

function interni(M) {
  const gx = 1.36; M.vernice([.13, .13, .11], .6, .8); M.poli([[1.02, 3.27, 1.24], [2.28, 3.27, 1.24], [2.28, 3.27, 2.72], [1.02, 3.27, 2.72]], Y);
  // sedile sfondato su una cassa
  M.stoffa([.11, .060, .036], .85); M.scatola([gx, 3.66, 1.66], [.23, .07, .23], .05); M.scatola([gx, 3.98, 1.41], [.21, .30, .06], .05, ruota(-.15, 0, 0)); M.ferro(.7); M.scatola([gx, 3.43, 1.66], [.19, .16, .19], .02);
  // cruscotto: mensola bombata, gobba degli strumenti, tre strumentini
  M.mat([.105, .095, .078], .85, 0, .1, TIPO.GOMMA); M.griglia((i, j) => { const q = [[2.72, 3.757], [2.58, 3.775], [2.48, 3.765], [2.45, 3.69], [2.50, 3.50], [2.60, 3.28]][j]; return [mix(1.04, 2.26, i / 10), q[1] + .006 * Math.sin(i * 2.1), q[0]]; }, 10, 5);
  M.vernice([.16, .16, .13], .5, .6); M.griglia((i, j) => { const a = i / 12 * 3.1416, k = [.93, 1, .84, .62][j]; return [gx + Math.cos(a) * .275 * (.6 + .4 * k), 3.72 + Math.max(0, Math.sin(a)) ** .55 * .20 * k, [2.40, 2.38, 2.54, 2.66][j]]; }, 12, 3, { gira: true });
  for (const [x, r, g] of [[1.77, .052, .7], [1.92, .046, 2.2], [2.06, .046, 1.3]]) { const n = V.n([0, .25, -1]), c = [x, 3.705, 2.452], q = V.x([1, 0, 0], n); M.ferro(.4, [.3, .29, .27]); M.tornio([[r * 1.15, -.02], [r * 1.18, .012], [r, .014], [r * .96, .004]], 14, c, n); M.mat([.50, .44, .32], .5, 0, 0, TIPO.GOMMA); M.tornio([[r, .003], [.0003, .003]], 14, c, n); M.mat([.40, .04, .02], .5, 0, 0, TIPO.GOMMA); const o = piu(c, n, .007), P = (a, l) => piu(piu(o, X, Math.cos(a) * l), q, Math.sin(a) * l); M.poli([P(g, r * .85), P(g + 2.5, r * .16), P(g - 2.5, r * .16)], n); }
  // interruttori, targhetta, leve con il pomello
  M.ferro(.3, [.32, .30, .27]); for (let k = 0; k < 5; k++) M.tubo([[1.74 + k * .075, 3.625, 2.462], [1.74 + k * .075, 3.632 + (k * 3 % 2) * .012, 2.435]], .007, 5); M.vernice([.42, .28, .05], .25); lastra(M, (a, b) => [1.72 + a * .16, 3.56 + b * .035, 2.468 + .012 * (1 - b)], 1, 1, { via: DIETRO });
  for (const [x, y, c] of [[1.065, 3.82, ROSSO], [1.095, 3.70, NERO]]) { M.ferro(.4); M.tubo([[x, 3.30, 2.30], [x, 3.6, 2.32], [x, y, 2.36]], .010, 5); M.mat([...c], .4, 0, 0, TIPO.GOMMA); M.tornio([[.0003, -.03], [.028, -.012], [.030, .010], [.016, .030], [.0003, .034]], 9, [x, y, 2.36], Y); }
  // tubi della gabbia, un cavo, un dente appeso allo spago
  M.ferro(.5); for (const x of [1.045, 2.25]) M.tubo([[x, 4.69, 2.73], [x, 4.2, 2.69], [x, 3.75, 2.65]], .014, 6, { aperto: true }); M.gomma(.03); M.tubo([[2.23, 4.67, 2.77], [2.215, 4.2, 2.74], [2.21, 3.76, 2.62]], .010, 5, { aperto: true }); M.stoffa([.30, .21, .12]); M.tubo([[1.09, 4.68, 2.70], [1.09, 4.52, 2.71]], .004, 4, { aperto: true }); M.corno([[1.09, 4.52, 2.71], [1.092, 4.46, 2.712], [1.11, 4.405, 2.715]], .016, { seg: 6, anelli: 0, passi: 2 });
}

// ------------------------------------------------------------------ zanne
const ZANNA = [[.86, 1.62, 3.30], [.98, 1.36, 3.84], [1.24, 1.10, 4.22], [1.60, 1.03, 4.55], [1.92, 1.28, 4.76], [2.03, 1.86, 4.82], [2.055, 2.56, 4.70], [2.06, 3.28, 4.48], [2.05, 4.02, 4.24], [1.96, 4.80, 4.00], [1.64, 5.38, 3.80], [1.08, 5.64, 3.68], [.44, 5.58, 3.66]];
function zanne(M) {
  M.due(s => {
    // quella di destra è più bassa e ha perso la punta: così dal posto di guida la si vede in alto a destra
    const Q = zanna(M, s > 0 ? ZANNA : ZANNA.map(([x, y, z]) => [x + .05 * sm(4, 5, y), y > 2 ? 2 + (y - 2) * .915 : y, z + .10 * sm(3, 5, y)]), .285, { k: s > 0 ? 0 : 4, fine: s > 0 ? 1 : .945, schegge: s > 0 ? [{ t: .37, d: [.4, .2, 1], dt: .035, da: .75, h: .055 }, { t: .33, d: [1, 0, .5], dt: .022, da: .5, h: .04 }, { t: .71, d: [0, 0, -1], dt: .035, da: .8, h: .035 }, { t: .55, d: [-.3, 0, 1], dt: .03, da: .5, h: .03 }] : [{ t: .29, d: [.6, -.3, 1], dt: .04, da: .7, h: .06 }, { t: .56, d: [.8, 0, 1], dt: .04, da: .8, h: .045 }, { t: .78, d: [0, 0, -1], dt: .04, da: .6, h: .03 }, { t: .90, d: [0, 1, -.4], dt: .03, da: 1, h: .03 }] });
    // bocca d'acciaio nel paraurti, con i bulloni e un collare di pelo
    const q = Q.b(.075); M.vernice(GIALLO, .50, .5); M.tornio([[.50, -.10], [.50, .02], [.47, .05], [.40, .07], [.37, .18], [.34, .20], [.31, .17]], 18, q.c, q.d); M.ferro(.45); for (let k = 0; k < 10; k++) { const a = k * .6283; dado(M, piu(piu(piu(q.c, q.u, Math.cos(a) * .44), q.v, Math.sin(a) * .44), q.d, .045), q.d, .030); }
    for (let k = 0; k < 15; k++) { const a = k * .419, p = Q.P(.108, a, .03), n = V.n(V.sub(p, Q.b(.108).c)); striscia(M, p, V.n(V.add(V.per(q.d, .8), V.add(n, [0, -.9, 0]), .8)), n, .30 + .12 * Math.sin(k * 5.1), .085, { n: 3, col: [[.066, .036, .018], [.040, .031, .024], [.115, .066, .034]][k % 3], curva: -.05, punta: .5, torce: Math.sin(k * 3.3) * .4 }); }
    for (const [t, l] of [[.21, .16], [.41, .11], [.60, .12], [.79, .08]]) { M.ferro(.62, [.15, .14, .13]); fascia(M, Q, t, l, [-.55, 0, 1]); }
    // crepe, e le tacche incise: una per ogni carico portato a casa
    [[.13, .33, [.3, 1, .6], .0085], [.24, .40, [1, .1, .8], .0065], [.40, .60, [.5, 0, 1], .007], [.36, .50, [-.6, 0, 1], .0055], [.44, .58, [-1, 0, -.2], .0065], [.60, .80, [.1, 0, 1], .006], [.52, .70, [1, 0, .3], .005], [.60, .76, [-.4, 0, -1], .0065], [.79, .92, [0, .4, -1], .005]].forEach(([a, b, d, w], k) => crepa(M, Q, a, b, d, w, k * 2 + s));
    M.mat([.045, .028, .018], .9, 0, 0, TIPO.GOMMA); const pa = 6.28318 / Q.seg, a0 = (Math.round(Q.ang(.30, [.05, .3, 1]) / pa) - 1) * pa; for (let k = 0; k < 17; k++) { const g = k % 5 === 4, t0 = .255 + (k - Math.floor(k / 5)) * .0068 + Math.floor(k / 5) * .009 - (g ? .012 : 0), st = (k * 37 % 7 - 3) * .0006; lastra(M, (u, v) => Q.F(t0 + (g ? v * .024 - .004 : v * st) + (u - .5) * .0021, a0 + v * pa * 2, .003), 1, 2, { via: V.sub(Q.P(t0, a0 + pa, .1), Q.P(t0, a0 + pa)) }); }
    // puntone al paraurti e tirante alla plancia
    M.vernice(SBIADITO, .55); for (const [t, e, r] of [[.41, [2.14, 1.42, 3.64], .048], [.60, [2.28, 3.14, 3.76], .036]]) { const c = Q.b(t).c, d = V.sub(e, c), l = V.l(d), a = (.285 * (t > .5 ? .84 : .97) + .03) / l; M.tubo([a * .7, a, .5, 1 - .12 / l, 1].map(k => piu(c, d, k)), r, 7, { aperto: true }); }
    // a destra una catena arrotolata, a sinistra corda
    const gira = (t0, t1, n, h) => [...Array(n * 8 + 1)].map((_, i) => Q.P(mix(t0, t1, i / n / 8), i * .7854, h)); if (s < 0) { M.ferro(.6, [.16, .15, .14]); catenella(M, gira(.47, .53, 2, .030), .022, .25, { n: 1 }); } else fune(M, gira(.47, .512, 4, .018), .021, [.28, .19, .10], { passi: 44, n: 1, lati: 4 });
  });
  // catena tesa fra le due zanne con il campanaccio di bronzo
  M.ferro(.6, [.16, .15, .14]); catenella(M, [[1.96, 1.62, 4.78], [1.1, 1.24, 4.72], [0, 1.10, 4.66], [-1.1, 1.24, 4.72], [-1.96, 1.62, 4.78]], .026, .28, { n: 5 });
  M.ferro(.42, [.15, .092, .030], .34); M.tornio([[.15, -.36], [.172, -.375], [.176, -.35], [.145, -.25], [.125, -.10], [.095, -.02], [.05, .0], [.0003, .0]], 14, [0, 1.06, 4.66], Y); M.ferro(.6); M.tornio([[.0003, -.45], [.035, -.43], [.035, -.39], [.012, -.36], [.012, -.2]], 7, [.02, 1.06, 4.66], Y);
}

// ------------------------------------------------------------------ fianchi fra le ruote: serbatoio, cassetta, cilindri del ribaltabile
function fianchi(M) {
  M.vernice(OSSO, .55, .5); M.tornio([[.0003, -.62], [.36, -.62], [.45, -.58], [.48, -.50], [.48, 0], [.48, .50], [.45, .58], [.36, .62], [.0003, .62]], 20, [1.72, 1.48, .03], Z); M.ferro(.6); for (const z of [-.34, .40]) { M.tornio([[.485, -.045], [.497, -.04], [.497, .04], [.485, .045]], 20, [1.72, 1.48, z], Z); trave(M, [[1.62, 1.98, z], [1.20, 2.26, z]], Z, .09, .03, .006); } M.tornio([[.075, 0], [.075, .06], [.05, .08], [.0003, .08]], 10, [1.86, 1.93, .03], V.n([.3, 1, 0]));
  M.vernice(VERDE, .5, .5); M.scatola([-1.82, 1.40, .03], [.44, .36, .60], .03); trave(M, [[-2.262, 1.60, -.585], [-2.262, 1.60, .645]], X, .030, .022, .005, { dietro: X }); M.ferro(.5); for (const z of [-.12, .18]) trave(M, [[-2.272, 1.655, z], [-2.272, 1.535, z]], Z, .055, .024, .006, { dietro: X }); M.tubo([[-2.262, 1.30, -.09], [-2.325, 1.29, -.07], [-2.325, 1.29, .13], [-2.262, 1.30, .15]], .013, 5); for (const z of [-.30, .36]) { trave(M, [[-2.275, 1.62, z], [-2.275, 1.44, z]], Z, .06, .02, .005); } M.vernice(SBIADITO, .6); for (const x of [-1.62, -2.02]) M.tornio([[.0003, -.56], [.11, -.55], [.155, -.48], [.155, .48], [.11, .55], [.0003, .56]], 12, [x, 1.93, .03], Z);
  M.due(() => { M.vernice(GIALLO, .7); M.tubo([[1.06, 1.50, .42], [1.06, 2.25, -.05]], .13, 12); M.cromo(.3); M.tubo([[1.06, 2.20, -.02], [1.06, 2.70, -.33]], .085, 10); });
}

// ------------------------------------------------------------------ dietro: luci, scarichi agli angoli
function coda(M) {
  M.vernice(GIALLO, .6, .5); trave(M, [[-2.30, 2.70, -3.44], [2.30, 2.70, -3.44]], Z, .10, .20, .015); for (let k = -5; k <= 5; k++) { M.vernice(NERO, .45); M.poli([[k * .24 - .05, 2.605, -3.494], [k * .24 + .07, 2.605, -3.494], [k * .24 + .15, 2.795, -3.494], [k * .24 + .03, 2.795, -3.494]], DIETRO); }
  M.due(s => { M.vernice(GIALLO, .8); trave(M, [0, .28, .72, 1].map(t => [.75 + .05 * t, 2.36 + .30 * t, -3.37 - .05 * t]), X, .12, .10, .01, { tappi: false }); fanale(M, [2.08, 2.70, -3.50], DIETRO, .115, { stop: true }); fanale(M, [1.72, 2.70, -3.50], DIETRO, s > 0 ? .095 : .115, { stop: true, guscio: s > 0 ? undefined : ROSSO });
    // scarichi: salgono agli angoli, con le fascette e la bocca bruciata
    const T = morbida([[1.12, 2.74, -2.98], [1.34, 2.90, -3.22], [1.72, 3.04, -3.58], [2.02, 3.14, -3.70], [2.17, 3.42, -3.70], [2.19, 3.9, -3.69]], 3); M.ferro(.6, [.22, .20, .18]); M.tubo(T, .115, 11, { aperto: true }); M.vernice(SBIADITO, .8); M.tornio([[.128, -.36], [.150, -.35], [.150, .35], [.128, .36]], 12, [2.19, 4.16, -3.685], Y); M.ferro(.5); for (const y of [3.70, 4.58]) M.tornio([[.12, -.03], [.142, -.028], [.142, .028], [.12, .03]], 12, [2.19, y, -3.688], Y); M.tubo([[2.19, 3.70, -3.60], [2.22, 3.72, -3.44]], .03, 6);
    M.caldo(); const F = morbida([[2.19, 4.48, -3.68], [2.19, 4.80, -3.69], [2.21, 4.97, -3.77]], 2); M.tubo(F, t => .125 + .03 * t * t, 12, { aperto: true }); M.mat(NERO, 1, 0, 0, TIPO.GOMMA); M.tubo(F.slice(1), t => .112 + .030 * t * t, 12, { aperto: true }); });
}

// ------------------------------------------------------------------ pelliccia: ciocche di copertone, tela, funi e catene. Sui lati sta fuori dalla ruota, che compressa arriva a x 2.33
function pelliccia(M) {
  const r = caso(17), fr = x => [x, 3.25, 3.875 - .10 * (x / 2.3) ** 2]; pelo(M, r, t => fr(mix(-2.34, 1.04, t)), t => { const x = Math.abs(mix(-2.34, 1.04, t) + .1); return .48 + .48 * sm(.3, 1.4, x) - .10 * sm(1.9, 2.3, x); }, Z, 3.38, { passo: .080, funi: 7 });
  M.tr = { p: q => Math.abs(q[0]) > 2.397 ? [2.397 * Math.sign(q[0]), q[1], q[2]] : q, n: n => n };
  M.due(() => pelo(M, r, t => { const z = mix(.82, -3.42, t); return [2.362, yF(z) + .12, z]; }, t => .56 + .16 * Math.sin(t * 9) ** 2 + .30 * sm(.42, .12, t), X, 4.24, { sporge: .23, maglia: .100, passo: .098, funi: 5, catene: 1.3 })); M.tr = null;
}

// ------------------------------------------------------------------ parti che seguono la ruota: tamburo del freno e riduttore, visti da dentro
function mozzo(sterza) { const M = new Modello(); M.vernice(SBIADITO, .85, .6); M.tornio([[.0003, -.50], [.20, -.50], [.24, -.46], [.26, -.40], [.44, -.38], [.47, -.34], [.47, -.10], [.0003, -.08]], 20, [0, 0, 0], X); M.ferro(.5); for (let k = 0; k < 10; k++) { const a = k * .6283; dado(M, [-.392, Math.cos(a) * .35, Math.sin(a) * .35], [-1, 0, 0], .028); } if (sterza) { M.vernice(GIALLO, .8); trave(M, [[-.44, -.12, -.10], [-.50, -.12, -.46]], Y, .12, .08, .012); } return M.fine(); }

export const ZONE = { telaio, cassone, carico, muso, plancia, cabina, interni, zanne, fianchi, coda, pelliccia };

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
    // sotto la pancia, i fianchi fra le ruote, muso con le zanne, tutto quello che sta sopra le ruote
    gusci: [
      [[.85, 1.45, .95], [.85, 1.45, -1.0], [.85, 1.98, 3.45], [.85, 2.0, -3.45], [.85, 2.5, 3.45], [.85, 2.8, -3.45]],
      [[2.22, 1.05, .62], [2.22, 1.05, -.58], [.8, 1.02, .62], [.8, 1.02, -.58], [2.22, 2.5, .62], [2.22, 2.5, -.58]],
      [[2.32, .98, 3.50], [2.32, 3.2, 3.50], [1.7, .88, 3.84], [1.9, 1.35, 4.80], [2.05, 1.95, 4.98], [2.08, 2.9, 4.75], [1.6, 3.6, 3.95]],
      [[2.36, 2.52, .85], [2.36, 3.12, 3.78], [2.36, 3.35, -3.5], [2.36, 4.3, .9], [2.30, 4.15, -3.72], [2.30, 3.3, -3.72], [2.28, 4.80, 1.2], [2.28, 4.80, 2.9], [2.3, 4.05, 3.72]],
    ],
  },
  corpo() { const M = new Modello(); for (const f of Object.values(ZONE)) f(M); return M.fine(); },
  vetri,
  ruote: [() => ruotaMezzo({ r: R, b: B, cerchio: .68, seg: 56, disegno: 'frecce', n: 18, alt: .105, vernice: OSSO, ruggine: .50, fori: 7, dentro: .42, dadi: 8, seme: 5 }), () => ruotaMezzo({ r: R, b: B, cerchio: .68, seg: 56, disegno: 'frecce', n: 18, alt: .105, vernice: GIALLO, ruggine: .58, fori: 7, dentro: .42, dadi: 8, seme: 9 })],
  mozzi: [() => mozzo(true), () => mozzo(false)],
  sosp: [
    { t: 'ponte', asse: 0, r: .14, diff: .30, dentro: .30 }, { t: 'ponte', asse: 1, r: .17, diff: .44, dentro: .30 },
    { t: 'coil', asse: 0, su: [.80, 3.84, 2.10], giu: [-.82, .10, 0], r: .085, molla: .165, giri: 9, filo: .027, col: OSSO, colMolla: [.42, .055, .025], da: .05, a: .95 },
    { t: 'coil', asse: 1, su: [1.10, 3.02, -2.62], giu: [-.72, .12, -.42], r: .10, molla: .19, giri: 6, filo: .032, col: OSSO, colMolla: [.42, .055, .025], da: .08, a: .95 },
    { t: 'ammo', asse: 1, su: [.48, 2.42, -3.10], giu: [-.95, .06, -.16], r: .075, col: [.50, .30, .03] },
    { t: 'braccio', asse: 0, su: [.72, 1.62, .55], giu: [-.92, -.10, -.18], r: .075, col: GIALLO, scatolato: 1.7 },
    { t: 'braccio', asse: 1, su: [.74, 1.62, -.55], giu: [-.64, -.12, .20], r: .085, col: GIALLO, scatolato: 1.7 },
  ],
  volante: { p: [1.36, 3.635, 2.15], inc: 1.0, s: 1.35 }, strumenti: { p: [1.36, 3.80, 2.44], inc: .45, s: 1.24, max: 120, giri: 2.5 }, tergi: { x: [1.50, 1.50], y: 3.76, r: .58, z: 2.6 },
  cintura: 3.94, basso: [1.9, .7],
  vista: { dist: 14, alt: 6.6, mira: 2.5, dentro: [1.36, 4.22, 1.80], inc: .07, siede: { piedi: [3.40, 2.38], schiena: .10 } },
  ombra: [1.35, 3.0, 1.2, .82],
  fumo: [{ p: [2.21, 5.0, -3.80], due: true, col: [.035, .032, .03], quanto: 1.6, r: .22 }],
  fiamme: [{ p: [2.21, 4.96, -3.76], d: [.05, 1, -.4], r: .11, l: .8, quando: 'cambio', due: true }],
  prove: { t60: [5.5, 9], vmax: [80, 100], pendenza: 20, gradino: 1.0 },
};
