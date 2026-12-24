// Spazzaneve: l'autocarro dell'azienda che teneva pulita l'autostrada. Per regolamento ogni deposito doveva averne uno, e qui la neve non è mai caduta: adesso con la lama sposta i relitti, e chi sta davanti.
// È sempre rimasto al distributore, e chi l'ha rimesso in moto ha usato quello che c'era lì attorno: il magazzino dell'azienda (lama, spargisale, guardrail, cartelli, tubi da ponteggio)
// e le auto ferme alle pompe (portiera di un taxi a sinistra, di un furgone delle consegne a destra, un fianco d'autobus al posto di una sponda, il cofano di un pickup come tetto).
// Davanti guida uno, dietro nella torretta di cartelli sta seduto l'altro, girato all'indietro: apre lo spargisale, che adesso butta sabbia e chiodi, e tiene la lancia della sabbiatrice.
// Suoi sono il telaio, il V12, il muso, la cabina, il cofano e un parafango: lì resta il rosso mattone, bruciato dal sole. Tutto il resto è ferro.
import { Modello, TIPO, V, lim, mix, sm, morbida, ruota, versoY } from '../attrezzi.js';
import { ruotaMezzo, motoreV } from '../pezzi.js';
import { caso, rum } from '../rumore.js';
import { trave, ritaglio, pneumatico } from '../grandi.js';
import { portiera, vetroPortiera, specchio, faroDi, fiancoBus, cofano as cofanoDi, sedileDi, coda as codaDi, numero } from '../recupero/carrozzeria.js';
import { lamaNeve, martinetto, guardrail, terminaleGuardrail, segnale, grata, rete, tubiPonteggio, spargisale, sacco, telo, verricello, gancio } from '../recupero/strada.js';
import { seq, via, nor, pelle, giro, cornice, fascia, orlo, fuga, tappo, dado, dadi, chioda, lastra, catena, bidone, sedia, ambo, facce, ritaglia, pala, battuta, CINT, TETTO, ALTO, FONDO, cab, tetto, F_PARABREZZA, F_VANO, F_DIETRO, cofano, cofW, cofH, parafango, bidoneSteso, tanica, brucia, spegni, grafite, acciaio, vecchio, lucido, ottone, cuoio, tela, legno, corda, legatura, fascina, lanterna, manometro, leva } from './_toro_forma.js';

const ROSSO = [.205, .036, .022], NERO = [.030, .027, .025], STRACCIO = [.26, .030, .018], SABBIA = [.40, .215, .098];
const tubi = (M, pt, r, seg = 7, n = 3) => M.tubo(morbida(pt, n), r, seg), perno = (M, a, b, r, seg = 7) => M.tubo([a, b], r, seg);
// asta fra due pezzi: i capi stanno dentro ad altra roba e sarebbero neri, così il buio resta solo vicino all'attacco
const asta = (M, a, b, r, seg = 6) => M.tubo([a, V.mix(a, b, .1), V.mix(a, b, .9), b], r, seg, { aperto: true });
// il rosso resta vivo a chiazze; dove batte il sole è bruciato e quasi grigio. su: quanto (0..1)
const sole = (p, c, su = .45) => { const v = sm(-.12, .40, rum(p[0] * 1.7 + p[2] * 1.3 + 4, p[1] * 2.1 + p[2] * .6)), k = lim(su * (1.15 - .75 * v), 0, 1); return V.per(V.mix(c, [.105, .088, .076], k), .78 + .34 * v); };
// scarichi spaiati. A sinistra cinque canne in fascio: salgono dritte fino sopra il cassone, poi il gomito e via all'indietro. [x, z, lunghezza dopo il gomito]
const ZS = -.620, YG = 2.40, GOMITO = V.n([.055, 1, -.44]), CINQUE = [[.80, -.545, 1.42], [.96, -.545, 1.20], [1.12, -.545, .98], [.885, -.700, .84], [1.045, -.700, .62]], FASCIO = CINQUE.map(([x, z, l]) => ({ p: V.add([x, YG, z], GOMITO, l), d: GOMITO }));
// a destra due corte e grosse, prese da due macchine diverse. [x, raggio, lunghezza, quanto pende in fuori]
const DUE = [[.78, .098, 1.46, .02], [1.035, .078, .98, .10]].map(([x, r, l, f]) => { const d = V.n([-f, 1, -.05]), o = [-x, 1.35, ZS + .02]; return { o, r, l, d, p: V.add(o, d, l) }; });

// ------------------------------------------------------------------ telaio, cambio, albero
function telaio(M) {
  M.ferro(.72, [.13, .12, .115]); ambo(M, () => {
    M.scatola([.385, 1.04, -.08], [.042, .11, 3.40], .012); for (const y of [.925, 1.155]) M.scatola([.400, y, -.08], [.062, .012, 3.40], .004); dadi(M, [.428, 1.10, -.9], [.428, 1.10, -3.3], 7, [1, 0, 0], .014);
    asta(M, [.42, 1.06, 2.12], [.62, 1.35, 2.33], .026, 6); asta(M, [.42, 1.06, 2.58], [.62, 1.35, 2.37], .026, 6); M.scatola([.62, 1.37, 2.35], [.055, .016, .075], .006);
  });
  for (const z of [3.22, 1.0, -.74, -2.0, -3.38]) asta(M, [-.36, 1.04, z], [.36, 1.04, z], .05);
  M.ferro(.6, [.15, .14, .13]); M.tornio([[.0003, .40], [.09, .40], [.15, .56], [.16, .92], [.25, 1.10], [.25, 1.20], [.0003, 1.20]], 12, [0, 1.17, 0], [0, 0, 1]); asta(M, [0, 1.13, .44], [0, .88, -.70], .045); M.scatola([0, .90, -.72], [.10, .07, .05], .02);
}

// ------------------------------------------------------------------ la lama spazzaneve, tenuta alzata per viaggiare, con il suo telaio di spinta
const LAMA = { l: 2.86, y: .36, z: 3.76, v: .32, s: 1.08 }; // larghezza (per la scala: 3.09 m), altezza da terra a riposo, quanto sta avanti, quanto è a cuneo, scala
function lama(M) {
  const { l, y, z, v, s: k } = LAMA, h = l / 2, r = caso(17);
  M.con([0, y, z], null, k, () => {
    brucia(M, { k: .50, luce: .60, rug: .10, seme: 3 }, () => lamaNeve(M, l, { v, strisce: 'gialle', attacco: false, bandiere: false, consumo: .78, seme: 4 }));
    // in cima, al posto del paraneve, un battistrada di camion tagliato e stretto sotto un piatto di ferro: ributta giù la sabbia che risale
    const su = x => [x, .812 + .06 * Math.abs(x) / h, .172 - Math.abs(x) * v], gom = (x, t) => { const p = su(x), o = .014 * rum(x * 2.7, 5); return [x, p[1] - .06 + .225 * t + o * t, p[2] - .030 + .02 * t + .125 * t * t]; }, X = seq(-h + .02, h - .02, 12);
    M.gomma(.016, .92); lastra(M, gom, X, [0, .4, .75, 1], .022); const n = 24; for (let i = 0; i < n; i++) for (const [t0, t1, q] of [[.30, .50, 0], [.53, .73, .5], [.76, .96, 0]]) { if (r() < .05) continue; const w = (l - .06) / n, a = -h + .03 + (i + q * .6) * w, b = a + w * .74; if (b > h - .02) continue; const m = [(a + b) / 2, (t0 + t1) / 2], N = nor(gom, ...m); M.gomma(.036 + .012 * r(), .9); M.poli([[a, t0], [b, t0], [b + w * .16, t1], [a + w * .16, t1]].map(([x, t]) => V.add(gom(Math.min(x, h - .02), t), N, .006)), N); }
    acciaio(M, .4); for (const s of [1, -1]) { trave(M, V.add(gom(.02 * s, .13), [0, 0, .020]), V.add(gom((h - .03) * s, .13), [0, 0, .020]), .012, .045, [0, 1, 0]); vecchio(M, .5); for (let q = 0; q < 5; q++) { const x = s * (.10 + q * .30); dado(M, V.add(gom(x, .13), [0, 0, .026]), [0, 0, 1], .015); } acciaio(M, .4); }
    // due tondini con uno straccio dicono a chi guida dove finisce la lama
    for (const s of [1, -1]) { const p = su(s * (h - .05)), a = V.add(p, [s * .015, .34, -.05]), b = V.add(a, [s * (s > 0 ? .10 : .01), .19, -.02]); vecchio(M, .5); M.tubo([V.add(p, [0, -.2, -.05]), a, b], .009, 4, { aperto: true }); M.stoffa(V.per(STRACCIO, .8), .95); const F = (u, t) => V.add(V.mix(a, b, .30 + .66 * t), [-s * .20 * u, -.10 * u * u - .02 * t, -.06 * u + .03 * Math.sin(u * 5 + t * 2)]); lastra(M, F, [0, .5, 1], [0, 1], .003); }
    // forcella col perno, puntoni che vanno al telaio, traversa, due martinetti che tengono le ali: uno è di un'altra macchina
    vecchio(M, .7); for (const q of [.27, .44]) ritaglio(M, [[-.20, -.24], [.20, -.24], [.08, -.50], [-.08, -.50]], .018, [0, q, 0], [1, 0, 0], [0, 0, 1]); acciaio(M, .3); perno(M, [0, .225, -.43], [0, .50, -.43], .036, 8);
    vecchio(M, .6); for (const s of [1, -1]) trave(M, [s * .035, .355, -.42], [s * .357, .44, -.945], .085, .10); trave(M, [-.47, .42, -.76], [.47, .42, -.76], .09, .085);
    for (const s of [1, -1]) martinetto(M, [s * .43, .42, -.73], [s * 1.03, .355, -.275 - 1.03 * v], { r: .044, det: .5, col: s > 0 ? [.20, .125, .025] : [.10, .105, .10], corsa: .58 });
  });
  // piastre imbullonate ai longheroni; braccio di sollevamento con il martinetto e la catena
  ambo(M, () => { vecchio(M, .6); for (const x of [.335, .435]) M.scatola([x, .92, 2.74], [.010, .19, .085], .005); acciaio(M, .3); perno(M, [.31, .83, 2.74], [.46, .83, 2.74], .028, 6); vecchio(M, .5); dadi(M, [.447, 1.00, 2.69], [.447, 1.00, 2.79], 2, [1, 0, 0], .017); });
  vecchio(M, .5); trave(M, [0, 1.13, 3.27], [0, 1.31, 3.62], .07, .10); for (const s of [1, -1]) M.piastra([[-.10, -.12], [.10, -.12], [.05, .14], [-.05, .14]], .012, [s * .05, 1.08, 3.27], [0, 0, -s], [0, 1, 0]);
  martinetto(M, [0, .97, 3.32], [0, 1.25, 3.50], { r: .036, det: .5, col: [.10, .105, .10], tubi: false }); acciaio(M, .45); catena(M, [[0, 1.27, 3.61], [0, 1.06, 3.47], [0, .85, 3.32]], .013, .11, 6);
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
    M.caldo([.30, .235, .18]); for (let k = 0; k < 6; k++) { const z = 1.352 + k * .1792; M.tubo(morbida([[.31, 1.475, z], [.40, 1.505, z], [.50, 1.625, z - .01], [.605, 1.674, z - .035], [.695, 1.600, z - .06]], 2), .031, 5, { aperto: true }); }
    M.caldo([.22, .17, .135]); M.tubo(morbida([[.695, 1.610, 2.36], [.695, 1.610, 1.75], [.70, 1.60, 1.36], [.775, 1.50, 1.13], [.905, 1.26, .97], [1.0, 1.10, .81], [1.03, 1.06, .55], [1.03, 1.055, -.28], [1.02, 1.10, -.53], [.98, 1.24, ZS]], 3), t => mix(.050, .062, sm(0, .3, t)), 8);
    M.cromo(.45); pelle(M, (a, z) => { const t = mix(-.7, 2.3, a); return [1.03 + Math.cos(t) * .080, 1.057 + Math.sin(t) * .080 + .004 * Math.sin(z * 52), z]; }, seq(0, 1, 6), seq(-.20, .48, 9), { bordo: .006 }); vecchio(M, .5); for (const [c, d] of [[[1.03, 1.06, .50], [0, 0, 1]], [[1.03, 1.056, -.22], [0, 0, 1]], [[.695, 1.608, 1.50], [0, 0, 1]]]) M.tornio([[.066, -.02], [.088, -.012], [.088, .012], [.066, .02]], 10, c, d);
  });
}

// ------------------------------------------------------------------ cofano tagliato con la fiamma, tiranti
// il bordo di dietro segue la curva della cabina, così non resta la fessura nera sotto il parabrezza
const contro = s => { const p = cofano(.77, s), h = lim((CINT - p[1]) / (CINT - FONDO), 0, 1); return .018 - .10 * Math.pow(Math.min(1, Math.abs(p[0]) / .78), 1.25) + .030 * Math.sin(Math.PI * Math.pow(h, .75)) - .055 * h * h; };
const cofanoCurvo = (z, s) => cofano(z + contro(s) * sm(1.08, .77, z), s);
function cofanoTagliato(M) {
  const F = { a: [1.10, 2.56], b: [.36, 1.64], r: [.11, .10], n: [10, 13], strappo: .011 }, C = giro(F).map(([a, b]) => [a, b]), orl = (z, s) => sm(.14, .0, Math.min(Math.max(1.10 - z, z - 2.56, Math.abs(s - 1) > .64 ? (Math.abs(s - 1) - .64) * 1.1 : 0)));
  M.vernice(ROSSO, .30, .55); cornice(M, cofanoCurvo, [.77, 3.06, 0, 2], F, { nj: 4, gira: true, col: (z, s, p, c) => V.per(sole(p, c, .35 + .45 * sm(.55, 1, Math.min(s, 2 - s))), 1 - .5 * orl(z, s)), rug: (z, s, p, r) => r + .20 * orl(z, s) + .12 * sm(2.4, 3.0, z) });
  M.ferro(.8, [.10, .085, .08]); fascia(M, cofano, C, .002, .013, -1); fascia(M, cofano, C, -.006, .008, -1); M.gomma(.012); fuga(M, cofano, seq(0, 2, 22).map(s => [2.74, s]), .010, .006, -1);
  // due tiranti dalla cabina alla calandra: senza, con tutto quel buco il cofano ballerebbe
  vecchio(M, .55); ambo(M, () => { tubi(M, [[.478, 1.846, .70], [.42, 1.895, 1.2], [.36, 1.865, 2.4], [.325, 1.825, 3.02]], .020, 6, 2); for (const [x, z] of [[.44, 1.02], [.345, 2.66]]) M.scatola([x, cofH(z) - .005, z], [.03, .05, .024], .008); for (let k = 0; k < 5; k++) M.scatola([cofW(2.80) + .012, 1.42, 2.80 + k * .055], [.012, .085, .011], .005, ruota(0, .5, 0)); });
}

// ------------------------------------------------------------------ parafanghi: a sinistra il suo, a destra la metà davanti è un bidone aperto e spianato
function parafanghi(M) {
  const A = [0, .25, .6, 1, 1.4, 1.8, 2.3, 2.8, 3.4, 4, 4.6, 5.2, 5.7, 6.2, 6.7, 7.2, 7.8, 8.4, 9.2, 10], B = [0, .16, .30, .43, .55, .67, .79, .90, 1], rug = (a, t, p, r) => r + .22 * sm(.7, 1, t);
  grafite(M, .30); pelle(M, parafango, A, B, { gira: true, rug }); vecchio(M, .6); orlo(M, parafango, [...seq(0, 1, 7).map(t => [0, t]), ...A.slice(1).map(a => [a, 1])], .013, 5); const F = facce(parafango, A, B); for (const a of [2.1, 3.1, 4.3, 5.5]) dado(M, F(a, .20), V.per(nor(parafango, a, .20), -1), .015);
  M.destra(() => {
    const A2 = A.filter(a => a > 5.4); grafite(M, .40); pelle(M, parafango, A2, B, { gira: true, rug }); vecchio(M, .6); orlo(M, parafango, A2.map(a => [a, 1]), .013, 5);
    // il bidone: le due nervature, il bordo arrotolato in fuori, e quel che resta del blu, della fascia bianca e del rombo
    const BLU = [.040, .098, .155], BIANCO = [.44, .42, .36], AB = [.15, .5, .9, 1.4, 1.9, 2.4, 2.9, 3.4, 3.9, 4.4, 4.9, 5.4, 5.95], T = [0, .13, .27, .305, .33, .355, .39, .60, .635, .66, .685, .72, .86, .95, 1];
    brucia(M, { k: .60, luce: .60, rug: .20, seme: 8 }, () => {
      M.vernice(BLU, .26, .50); pelle(M, bidoneSteso, AB, T, { gira: true, bordo: .010, col: (a, t, p, c) => t > .37 && t < .62 ? BIANCO : c, rug: (a, t, p, r) => r + .24 * sm(.9, .15, a) + .16 * sm(5.4, 5.95, a) }); M.vernice(BLU, .4, .5); orlo(M, bidoneSteso, AB.map(a => [a, 1]), .017, 6); M.ferro(.85, [.09, .07, .06]); orlo(M, bidoneSteso, seq(0, 1, 9).map(t => [.15, t]), .008, 4);
      const FB = facce(bidoneSteso, AB, T), n = V.per(nor(bidoneSteso, 2.9, .495), -1), q = (a, t) => V.add(FB(a, t), n, .006); M.vernice([.50, .15, .02], .3, .5); M.poli([q(2.52, .495), q(2.9, .395), q(3.28, .495), q(2.9, .595)], n);
      vecchio(M, .5); for (const t of [.08, .22, .5, .78, .93]) dado(M, FB(5.78, t), V.per(nor(bidoneSteso, 5.78, t), -1), .016); for (const a of [1.1, 2.6, 4.2]) dado(M, FB(a, .09), V.per(nor(bidoneSteso, a, .09), -1), .015);
    });
  });
  vecchio(M, .6); ambo(M, () => { asta(M, [.42, 1.10, 2.95], [1.0, 1.36, 2.93], .018, 5); asta(M, [.42, 1.08, 1.98], [1.12, 1.33, 2.02], .018, 5); });
}

// ------------------------------------------------------------------ calandra, fari rialzati
function muso(M) {
  const K = [[3.00, .016], [3.16, .024], [3.25, .022], [3.30, .006], [3.318, -.014], [3.312, -.036], [3.28, -.050], [3.18, -.052]], S = (k, s) => { const [z, o] = via(K, k), p = cofano(3.06, s, .98, o || 1e-6); return [p[0], p[1], z]; };
  M.ferro(.42, [.34, .325, .30], .38); pelle(M, S, [0, 1, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7], [0, .2, .38, .45, .52, .60, .70, .84, 1, 1.16, 1.30, 1.40, 1.48, 1.55, 1.62, 1.8, 2], { gira: true });
  vecchio(M, .6); M.scatola([0, .985, 3.25], [.47, .035, .065], .012); M.ferro(.45, [.30, .285, .265], .4); for (let k = -5; k <= 5; k++) { const x = k * .076, c = Math.pow(Math.abs(x) / .43, 1.25), yt = 1.54 + .20 * Math.pow(Math.max(0, 1 - c * c), .4); M.scatola([x, (yt + 1.0) / 2, 3.262 + .035 * (1 - Math.abs(k) / 5)], [.012, (yt - 1.0) / 2, .030], .006); }
  // tappo del radiatore: un termometro di ottone, l'unico modo di sapere quanto scalda
  ottone(M, .1); M.tornio([[.0003, 0], [.050, 0], [.050, .022], [.040, .034], [.016, .040], [.014, .085], [.036, .095], [.036, .120], [.0003, .124]], 9, [0, 1.795, 3.14], [0, 1, 0]);
  // fari a lampadina rialzati sui parafanghi, perché la lama coprirebbe quelli bassi: a sinistra il suo con la grata, a destra quello doppio di un taxi
  M.con([.80, 1.66, 3.06], null, 1.25, () => faroDi(M, 'autocarro', { seme: 2 })); brucia(M, { k: .5, luce: .7, rug: .1 }, () => M.con([-.82, 1.62, 3.02], null, 1.15, () => faroDi(M, 'taxi', { seme: 4 })));
  vecchio(M, .5); for (const x of [-.055, .055]) M.tubo([[.80 + x, 1.50, 3.085], [.80 + x, 1.60, 3.135], [.80 + x, 1.72, 3.135], [.80 + x, 1.82, 3.085]], .006, 4, { aperto: true }); M.tubo([[.64, 1.66, 3.085], [.74, 1.66, 3.140], [.86, 1.66, 3.140], [.96, 1.66, 3.085]], .006, 4, { aperto: true });
  for (const [x, y] of [[.80, 1.56], [-.74, 1.55], [-.90, 1.55]]) asta(M, [x, 1.40, 2.92], [x, y, 2.98], .017, 6);
}

// ------------------------------------------------------------------ cabina ribassata con parabrezza in due pezzi
const pianta = (y, k) => [[-.86, -.34], [-.86, .50], [-.68, .64], [.68, .64], [.86, .50], [.86, -.34], [.72, -.44], [-.72, -.44]].map(([x, z]) => [x * k, y, z * k]); // il pavimento, con gli angoli tagliati come la lamiera
function cabina(M) {
  // fuliggine degli scarichi sul retro
  const alto = [CINT, TETTO], fon = [1.10, 1.15, 1.24, 1.275, 1.325, 1.36, 1.40, 1.435, 1.485, 1.52, 1.56, 1.595, 1.645, 1.68, 1.75, CINT], fum = (u, y, p, c) => V.per(sole(p, c, .40), 1 - .70 * sm(.55, .1, Math.abs(Math.abs(p[0]) - .75)) * sm(-.25, -.46, p[2])), col = (u, y, p, c) => sole(p, c, .40), cima = (u, k, p, c) => V.per(sole(p, c, .55 + .45 * sm(.05, .5, k)), 1 - .55 * sm(.55, .1, Math.abs(Math.abs(p[0]) - .75)) * sm(-.20, -.42, p[2]));
  ambo(M, () => {
    M.vernice(ROSSO, .26, .55); pelle(M, cab, [.95, 1.35, 1.7, 2.05, 2.35, 2.66], [1.10, 1.3, 1.5, 1.7, CINT], { col }); pelle(M, cab, [6.5, 6.8, 7.1, 7.4, 7.7, 8.0, 8.3, 8.8, 9.4, 10], fon, { col: fum });
    cornice(M, cab, [0, 2.66, ...alto], F_PARABREZZA, { col }); cornice(M, cab, [2.66, 6.5, FONDO, TETTO], F_VANO, { nj: 2, col, rug: (u, y, p, r) => r + .30 * sm(1.4, 1.1, y) }); pelle(M, cab, [6.5, 6.9, 7.3, 7.7, 8.1, 8.5], seq(...alto, 3), { col: fum });
    pelle(M, tetto, [0, .5, 1, 1.5, 2, 2.35, 2.7, 3.05, 3.5, 4.2, 5, 5.8, 6.5, 6.9, 7.3, 7.7, 8.1, 8.6, 9.3, 10], [0, .02, .06, .13, .24, .40, .60, .80, .9995], { col: cima, rug: (u, k, p, r) => r + .16 * sm(.5, 1, k) });
    // spessore delle aperture, guarnizioni, gocciolatoio, modanatura
    M.gomma(.018, .6); { const C = giro(F_PARABREZZA); fascia(M, cab, C, .006, -.045, -1); fuga(M, cab, C, .034, .005); } M.vernice(V.per(ROSSO, .5), .6, .6); battuta(M, F_VANO, .045);
    M.vernice(NERO, .45); orlo(M, cab, seq(0, 10, 26).map(u => [u, TETTO]), .013, 4, .006); vecchio(M, .6); orlo(M, cab, seq(1.4, 2.66, 5).map(u => [u, CINT]), .011, 4, .002); orlo(M, cab, seq(6.5, 10, 8).map(u => [u, CINT]), .011, 4, .002); M.vernice(V.per(ROSSO, .6), .6); orlo(M, cab, seq(1.4, 10, 16).map(u => [u, FONDO]), .016, 4);
    // visiera sul parabrezza
    grafite(M, .40); pelle(M, (u, q) => { const p = cab(u, TETTO + .012), k = sm(2.35, 1.7, u); return [p[0] * (1 + .03 * q), p[1] + .075 * q - .03 * q * q, p[2] + (.05 + .13 * k) * q]; }, seq(0, 2.35, 8), [0, .5, 1], { gira: true, bordo: .008 });
  });
  // tergicristallo di chi guida; davanti al passeggero, dove il vetro è l'ultimo rimasto, una grata di tondini
  { const W = ([u, y], h = .020) => V.add(cab(u, y), nor(cab, u, y), h), [a, b, c, d] = [[1.62, 1.868], [.66, 1.918], [.22, 1.905], [1.12, 1.930]]; M.ferro(.4, [.075, .07, .065]); M.tubo([W(a, .026), W(b, .028)], .006, 4, { aperto: true }); M.tubo([W(c, .014), W(d, .014)], .009, 4, { aperto: true }); dado(M, W(a, .004), nor(cab, ...a), .016); }
  M.destra(() => { const W = (u, y, h) => V.add(cab(u, y), nor(cab, u, y), h); vecchio(M, .6); for (const y of [1.905, 2.345]) M.tubo(seq(.16, 2.32, 6).map(u => W(u, y, .046)), .010, 5); for (const [k, u] of [.36, .74, 1.12, 1.50, 1.88, 2.18].entries()) M.tubo([W(u, 1.885, .052), W(u + (k === 3 ? .07 : 0), 2.12, k === 3 ? .085 : .055), W(u, 2.365, .052)], .0085, 5); for (const [u, y] of [[.16, 1.905], [2.32, 1.905], [.16, 2.345], [2.32, 2.345]]) dado(M, W(u, y, .002), nor(cab, u, y), .018); });
  M.vernice(ROSSO, .28); cornice(M, cab, [8.5, 11.5, ...alto], F_DIETRO, { col: fum }); M.gomma(.018, .6); fascia(M, cab, giro(F_DIETRO), .006, -.045, -1); fuga(M, cab, giro(F_DIETRO), .034, .005); vecchio(M, .6); for (const x of [-.22, 0, .22]) asta(M, [x, 1.90, -.535], [x, 2.34, -.498], .012, 6);
  M.gomma(.02); M.poli(pianta(1.112, .97), [0, -1, 0]); M.vernice(ROSSO, .5); M.poli([[-.66, 1.10, .64], [.66, 1.10, .64], [.74, 1.86, .69], [-.74, 1.86, .69]], [0, 0, 1]);
}

// ------------------------------------------------------------------ portiere di altre macchine: taxi a sinistra, furgone delle consegne a destra
const VANO = { p: [.930, 1.150, .136], r: ruota(0, -.048, 0) }, TAXI = { l: .928, h: .712, cornice: .500, seme: 3, ammacca: .45 }, FURGONE = { l: .928, h: .712, cornice: .500, seme: 2, ammacca: .4 };
// triangolo fra il montante della cabina e quello del taxi, che è molto più coricato: chiuso con un vetro ritagliato
const triangolo = (t, k) => { const y = mix(1.895, 2.366, t); return cab(mix(2.835, 2.97 + 1.10 * t, k), y); };
function porte(M) {
  brucia(M, { k: .58, luce: .56, rug: .20, seme: 2 }, () => M.con(VANO.p, VANO.r, 1, () => portiera(M, 'taxi', TAXI))); M.gomma(.018, .6); orlo(M, triangolo, [[.02, 0], [.35, 0], [.7, 0], [1, 0], [1, .5], [1, 1], [.7, 1], [.35, 1], [.02, 1]], .010, 4);
  M.destra(() => {
    brucia(M, { k: .55, luce: .48, rug: .18, seme: 5 }, () => M.con(VANO.p, VANO.r, 1, () => portiera(M, 'furgone', FURGONE)));
    // dove la portiera del furgone è mangiata dal passaruota il buco è chiuso da una lamiera rivettata
    grafite(M, .45); pelle(M, cab, [2.82, 3.2, 3.6, 4.1, 4.6], [1.14, 1.28, 1.40, 1.52], { alza: -.020 }); acciaio(M, .5); chioda(M, cab, [[2.95, 1.17], [2.95, 1.30], [2.95, 1.43], [3.5, 1.17], [4.1, 1.17]], .010, -.018);
  });
  brucia(M, { k: .6, luce: .7, rug: .15 }, () => { M.con(cab(2.42, 1.98), null, 1.05, () => specchio(M, 'autocarro', { seme: 2 })); M.destra(() => M.con(cab(2.42, 1.96), null, 1.05, () => specchio(M, 'furgone', { seme: 5, rotto: true }))); });
}

// ------------------------------------------------------------------ sul tetto: una freccia da autostrada come paravento, trombe, un faro in più, telo e copertone legati
function sulTetto(M) {
  brucia(M, { k: .55, luce: .62, rug: 0, seme: 6 }, () => M.con([-.03, 2.655, .47], ruota(-.20, 0, -.035), 1, () => segnale(M, 'freccia', .70, { seme: 5, storto: .35, staffe: false, rug: .24 }))); vecchio(M, .55); for (const x of [-.48, .44]) { trave(M, [x, 2.45, .42], [x, 2.80, .425], .05, .012, [0, 0, 1]); trave(M, [x, 2.48, .16], [x, 2.74, .41], .03, .012, [0, 1, 0]); dado(M, [x, 2.70, .475], [0, .2, 1], .015); }
  // faro da ricerca: quello di un autobus, su un tubo che si gira dalla cabina
  vecchio(M, .5); perno(M, [.66, 2.40, .30], [.66, 2.62, .30], .016, 6); brucia(M, { k: .5, luce: .7, rug: .1 }, () => M.con([.66, 2.74, .36], ruota(.10, .10, 0), 1.05, () => faroDi(M, 'autobus', { seme: 6 })));
  for (const [x, l] of [[-.36, .50], [-.49, .40]]) { lucido(M, .25); M.tornio([[.0003, 0], [.022, .01], [.022, l * .6], [.045, l * .90], [.075, l], [.040, l * .92], [.0003, l * .7]], 10, [x, TETTO + .155, -.36], [0, .02, 1]); vecchio(M, .5); perno(M, [x, TETTO + .07, -.14], [x, TETTO + .14, -.14], .014, 5); }
  M.con([.10, 2.655, .20], ruota(0, Math.PI / 2, 0), 1, () => telo(M, 1.02, .125, { col: [.20, .16, .105], seme: 3, lembo: false })); pneumatico(M, [.20, 2.605, -.12], [.03, 1, .06], .33, .10, { seg: 16, nero: .030 });
  corda(M, [[.62, 2.44, -.10], [.50, 2.67, -.10], [.20, 2.72, -.12], [-.12, 2.66, -.14], [-.26, 2.48, -.16]], .011, 2); corda(M, [[.20, 2.49, .38], [.20, 2.79, .20], [.22, 2.72, -.05], [.24, 2.70, -.30], [.25, 2.46, -.42]], .011, 2);
}

// ------------------------------------------------------------------ interni: manometri di ottone, leve della lama, cuoio
function interni(M) {
  const scuro = (k = .03, r = .9) => M.mat([k * 1.15, k, k * .85], r, 0, .12, TIPO.GOMMA), dentro = { gira: true, alza: .045 };
  M.vernice([.12, .030, .022], .42, .6); ambo(M, () => { cornice(M, cab, [0, 2.66, CINT, TETTO], F_PARABREZZA, { ...dentro, nj: 2 }); cornice(M, cab, [2.66, 6.5, FONDO, TETTO], F_VANO, { ...dentro, nj: 1 }); pelle(M, cab, [6.5, 6.9, 7.3, 7.7, 8.1, 8.5], [CINT, TETTO], dentro); }); cornice(M, cab, [8.5, 11.5, CINT, TETTO], F_DIETRO, { ...dentro, nj: 2 });
  tela(M, .62); ambo(M, () => pelle(M, tetto, [0, .8, 1.6, 2.4, 3, 4, 5, 6, 7, 7.6, 8.4, 10], [0, .05, .14, .35, .7, .9995], { gira: true, alza: .030 })); ambo(M, () => { M.vernice(ROSSO, .45, .6); pelle(M, cab, [6.5, 7, 7.4, 8.1, 9, 10], [1.16, 1.5, 1.72, CINT], { gira: true, alza: .055 }); pelle(M, cab, [1.9, 2.3, 2.66], [1.16, 1.5, CINT], { gira: true, alza: .055 }); });
  scuro(.028); M.poli(pianta(1.175, 1), [0, 1, 0]); M.poli([[-.76, 1.17, .645], [.76, 1.17, .645], [.78, 1.86, .665], [-.78, 1.86, .665]], [0, 0, -1]);
  // plancia tagliata da un autobus: sotto la polvere c'è ancora un po' del suo verde acqua
  const PR = [[.79, 1.872], [.745, 1.882], [.704, 1.873], [.676, 1.845], [.668, 1.78], [.676, 1.67], [.70, 1.615], [.76, 1.60]], ZP = x => .11 * Math.sqrt(x * x + .01), pl = (x, k) => { const p = via(PR, k); return [x, p[1], p[0] - ZP(x)]; };
  brucia(M, { k: .55, luce: .60, rug: .20, seme: 4 }, () => { M.vernice([.050, .175, .160], .30, .5); pelle(M, pl, seq(-.86, .86, 10), [0, .7, 1.4, 2, 2.6, 3.2, 4, 5, 5.6, 6.3, 7]); });
  M.con([.44, 1.862, .604], ruota(.35, 0, 0), 1, () => { M.vernice(NERO, .25, .5); M.griglia((i, j) => { const a = i / 20 * 6.28318, c = Math.cos(a), s = Math.sin(a), e = .42, [w, h, z] = [[.174, .086, .008], [.188, .097, -.004], [.193, .102, .014], [.186, .095, .11]][j]; return [Math.sign(c) * Math.abs(c) ** e * w, Math.sign(s) * Math.abs(s) ** e * h, z]; }, 20, 3, { chiusa: true, gira: true }); M.gomma(.012); M.poli([[-.175, -.086, .010], [.175, -.086, .010], [.175, .086, .010], [-.175, .086, .010]], [0, 0, -1]); });
  // manometri: olio, acqua, aria, e i due martinetti della lama, con i loro tubicini di rame
  for (const [x, y, r, a] of [[.155, 1.835, .054, .5], [.030, 1.822, .050, -.7], [-.090, 1.838, .058, 1.6], [-.215, 1.815, .044, -1.3], [-.310, 1.830, .044, .1]]) { const z = .668 - ZP(x); manometro(M, [x, y, z - .012], [0, .22, -.98], r, a); M.mat([.40, .17, .08], .4, .85, .1, TIPO.FERRO); tubi(M, [[x, y - r * 1.05, z - .004], [x + .012, y - r * 1.05 - .05, z - .022], [x - .02, 1.63, z + .01]], .0055, 4, 2); }
  // leve della lama e della sabbiatrice, su un ceppo di ferro fra i sedili; ognuna ha un pomello diverso
  vecchio(M, .5); M.scatola([.0, 1.30, .40], [.13, .13, .07], .010); for (const [x, t, q] of [[.085, 0, 0], [.02, 1, .05], [-.045, 2, -.05], [-.105, 0, .02]]) leva(M, [x, 1.40, .40], [x - .012, 1.735 + q * .3, .30 + q], t);
  // sedile, cassa di legno con gli attrezzi, estintore, leva del cambio con un pistone in cima
  sedia(M, [.44, 1.40, -.14], [.085, .047, .027]); legno(M, .9); M.scatola([-.46, 1.32, -.16], [.27, .13, .21], .008); legno(M, .6); for (const y of [1.26, 1.36]) M.scatola([-.46, y, -.16], [.276, .008, .216], .003); vecchio(M, .5); for (const x of [-.66, -.26]) M.scatola([x, 1.32, -.16], [.018, .136, .216], .005); M.con([-.44, 1.485, -.12], ruota(0, .5, Math.PI / 2), .9, () => tanica(M, [0, 0, 0], null, [.055, .050, .045])); M.vernice(V.per(STRACCIO, .9), .4, .45); M.tornio([[.0003, 0], [.058, .01], [.058, .30], [.03, .345], [.02, .36], [.0003, .365]], 10, [-.12, 1.18, -.30], [0, 1, 0]);
  acciaio(M, .4); tubi(M, [[.17, 1.18, .30], [.17, 1.50, .28], [.20, 1.72, .22]], .011, 6, 2); lucido(M, .15); M.tornio([[.0003, -.034], [.027, -.034], [.027, .006], [.023, .010], [.027, .014], [.027, .030], [.0003, .032]], 10, [.20, 1.745, .212], [0, 1, -.2]); vecchio(M, .45); tubi(M, [[-.80, 1.20, -.42], [-.80, 1.9, -.41], [-.70, 2.29, -.36], [.70, 2.29, -.36], [.80, 1.9, -.41], [.80, 1.20, -.42]], .020, 6, 2);
  // un ciondolo di dadi e un pistoncino, appeso al montante di mezzo
  M.ferro(.3, [.2, .19, .18]); M.tubo([[-.02, 2.34, .50], [-.02, 2.18, .495]], .0025, 3, { aperto: true }); for (const [y, r] of [[2.275, .017], [2.248, .013]]) { ottone(M, .1); M.tornio([[.0003, -.007], [r, -.007], [r, .007], [.0003, .007]], 6, [-.02, y, .498], [0, 1, 0]); } lucido(M, .1); M.tornio([[.0003, -.026], [.020, -.026], [.020, .012], [.017, .015], [.020, .018], [.020, .026], [.0003, .026]], 9, [-.02, 2.162, .495], [0, 1, 0]);
}

// ------------------------------------------------------------------ scarichi: cinque canne piegate all'indietro da un lato, due grosse e corte dall'altro. Acciaio nudo, bruniti in alto, neri in cima
function scarichi(M) {
  const n = 11, can = (P, giu) => M.griglia((i, j) => { const [q, y, g = 0] = P[j], t = i / n * 6.28318; return [Math.cos(t) * q, y + g * Math.sin(t), Math.sin(t) * q]; }, n, P.length - 1, { chiusa: true, gira: !giu });
  // riparo forato: di qui passa chi sale in torretta
  const riparo = (r, a, b) => { vecchio(M, .6); M.tornio([[r + .003, a], [r + .022, a + .02], [r + .022, b - .02], [r + .003, b]], n, [0, 0, 0], [0, 1, 0]); M.gomma(.010, 1); for (let y = a + .10; y < b - .11; y += .115) M.poli([[.020, y], [-.020, y], [-.020, y + .07], [.020, y + .07]].map(([u, v]) => [u, v, -r - .0235]), [0, 0, -1]); };
  const bruno = [.17, .115, .070], cima = (r, l) => { M.mat([.30, .285, .26], .27, .95, .12, TIPO.FERRO); can([[r, .0, .0], [r, l - .62]]); M.mat(bruno, .34, .9, .15, TIPO.FERRO); can([[r, l - .62], [r + .001, l - .40]]); M.caldo([.080, .060, .052]); can([[r + .001, l - .40], [r + .001, l - .20]]); M.caldo([.022, .020, .018]); can([[r + .001, l - .20], [r + .003, l - .10], [r * 1.19, l, r * 1.23]]); can([[r - .007, l - .14], [r * 1.07, l, r * 1.23]], true); };
  // le due marmitte messe di traverso dietro la cabina
  vecchio(M, .65); M.tornio([[.0003, .69], [.105, .70], [.132, .74], [.132, 1.17], [.105, 1.21], [.0003, 1.22]], 14, [0, 1.27, ZS], [1, 0, 0]); M.tornio([[.0003, .60], [.095, .61], [.120, .65], [.120, 1.11], [.095, 1.15], [.0003, 1.16]], 12, [0, 1.27, ZS], [-1, 0, 0]);
  const r = .057, H = YG - 1.37, m = r * Math.tan(Math.acos(GOMITO[1]) / 2);
  CINQUE.forEach(([x, z, l], k) => {
    M.con([x, 1.37, z], versoY([0, 1, 0]), 1, () => { acciaio(M, .5); can([[r * 1.33, -.03], [r * 1.33, .03], [r + .001, .045]]); if (!k) riparo(r, .16, .80); M.mat([.30, .285, .26], .27, .95, .12, TIPO.FERRO); can([[r, k ? .03 : .78], [r, H, -m]]); });
    M.con([x, YG, z], versoY(GOMITO), 1, () => { cima(r, l); });
    // il gomito è tagliato a quartabuono e saldato: resta il cordone, brunito
    M.mat([.13, .085, .055], .5, .85, .3, TIPO.FERRO); M.tornio([[r - .002, -.012], [r + .009, -.004], [r + .009, .005], [r - .002, .012]], 9, [x, YG, z], V.n(V.add(GOMITO, [0, 1, 0])));
  });
  // piatti saldati che tengono insieme il fascio, e due zanche che lo legano alla testata
  vecchio(M, .55); const q = (k, h) => { const [x, z] = CINQUE[k]; return h < 0 ? [x, YG + h, z] : V.add([x, YG, z], GOMITO, h); }, lega = (a, b, h, s) => { const u = V.add(q(a, h), [0, 0, s]), v = V.add(q(b, h), [0, 0, s]); trave(M, u, v, .010, .038, [0, 1, 0]); if (h > 0) for (const p of [u, v]) dado(M, V.add(p, [0, 0, -.006]), [0, 0, -1], .014); };
  for (const h of [-.18, .42]) { lega(0, 1, h, -.062); lega(1, 2, h, -.062); lega(3, 4, h, -.062); } for (const x of [.965, 1.10]) trave(M, [x, YG - .18, -.60], [x, YG - .14, -.82], .036, .010, [0, 1, 0]);
  // le due spaiate: una viene da una motrice, con il suo riparo; l'altra è un tubo da cantiere fasciato di tela bruciata
  DUE.forEach(({ o, r, l, d }, k) => M.con(o, versoY(d), 1, () => {
    acciaio(M, .5); can([[r * 1.25, -.05], [r * 1.25, .04], [r + .001, .055]]); if (k) { vecchio(M, .75); can([[r, .03], [r, .16]]); tela(M, .30); M.tornio([0, 1, 2, 3, 4].flatMap(i => [[r + .004, .15 + i * .062], [r + .013, .18 + i * .062]]).concat([[r + .002, .47]]), n, [0, 0, 0], [0, 1, 0]); M.mat(bruno, .5, .8, .5, TIPO.FERRO); can([[r, .44], [r, l - .28]]); M.caldo([.030, .026, .023]); can([[r, l - .28], [r + .002, l - .05], [r + .002, l]]); can([[r - .008, l - .16], [r + .002, l]], true); M.tornio([[r + .001, l - .05], [r + .012, l - .045], [r + .012, l - .005], [r + .001, l]], n, [0, 0, 0], [0, 1, 0]); }
    else { riparo(r, .12, .74); cima(r, l); }
  }));
  vecchio(M, .55); for (const { o, d, r } of DUE) { const a = V.add(o, d, .84), b = [a[0], a[1] + .02, -.80]; trave(M, V.add(a, [0, 0, -r]), b, .045, .010, [0, 1, 0]); M.con(a, versoY(d), 1, () => M.tornio([[r + .001, -.022], [r + .010, -.022], [r + .010, .022], [r + .001, .022]], n, [0, 0, 0], [0, 1, 0])); }
}

// ------------------------------------------------------------------ fianchi: serbatoio, taniche, bombole d'aria, predellini
function fianchi(M) {
  grafite(M, .40); M.tornio([[.0003, -.66], [.20, -.655], [.235, -.62], [.245, -.57], [.245, .87], [.235, .92], [.20, .955], [.0003, .96]], 18, [1.0, .715, 0], [0, 0, 1]); acciaio(M, .5); for (const z of [-.36, .15, .66]) M.tornio([[.246, -.028], [.254, -.024], [.254, .024], [.246, .028]], 18, [1.0, .715, z], [0, 0, 1]); ottone(M, .2); M.tornio([[.05, 0], [.055, .02], [.045, .035], [.0003, .038]], 10, [1.13, .92, -.12], [.5, .85, 0]);
  // predellini lucidati dagli stivali
  M.ferro(.25, [.30, .29, .27], .35); M.scatola([1.19, .97, .40], [.10, .012, .24], .004); M.scatola([1.20, .60, .40], [.085, .012, .20], .004); vecchio(M, .5); for (const g of [-1, 1]) asta(M, [1.25, .60, .40 + g * .18], [1.25, .97, .40 + g * .21], .012, 5);
  M.destra(() => {
    vecchio(M, .5); for (const z of [.14, .98]) { trave(M, [.80, .56, z], [1.20, .56, z], .04, .012); for (const x of [.81, 1.20]) trave(M, [x, .55, z], [x, .95, z], .035, .012, [0, 0, 1]); } for (const [x, y] of [[1.20, .60], [1.20, .78]]) trave(M, [x, y, .14], [x, y, .98], .030, .010, [1, 0, 0]); M.scatola([1.0, .555, .56], [.20, .008, .43], .004);
    for (const [z, c, a] of [[.25, [.075, .070, .062], .05], [.43, [.16, .045, .030], -.04], [.62, [.070, .078, .050], .03], [.81, [.060, .056, .050], -.02]]) tanica(M, [1.0, .745, z], ruota(0, 1.5708 + a, 0), c, .88);
    // aria compressa: fa partire il V12, gonfia le gomme e spinge la sabbia nella lancia della torretta
    acciaio(M, .55); for (const y of [.62, .86]) M.tornio([[.0003, -.62], [.07, -.61], [.105, -.56], [.105, -.08], [.07, -.03], [.0003, -.02]], 12, [1.06, y, 0], [0, 0, 1]); vecchio(M, .6); for (const z of [-.50, -.16]) M.scatola([1.06, .74, z], [.118, .24, .014], .004); ottone(M, .2); M.tornio([[.022, 0], [.022, .03], [.012, .035], [.012, .06], [.0003, .062]], 7, [1.06, .86, -.62], [0, 0, -1]);
    M.ferro(.25, [.30, .29, .27], .35); M.scatola([1.12, .965, .56], [.13, .012, .43], .004);
  });
}

// ------------------------------------------------------------------ cassone: assi, traverse, torri degli ammortizzatori. In mezzo, dietro, il pavimento è tagliato per lo spargisale
const ZN = -2.72; // dove finisce il pavimento in mezzo
function cassone(M) {
  const r = caso(41); for (const [x, w, z1] of [[.125, .115, ZN], [.355, .105, ZN], [.80, .125, -3.46], [1.075, .135, -3.46]]) for (const s of [1, -1]) { const k = .75 + r() * .6, a = r() * .05, z0 = -.80 - r() * .04; legno(M, k); M.scatola([x * s, 1.366 + r() * .004, (z0 + z1 + a) / 2], [w, .019, (z0 - z1 - a) / 2], .005, ruota(0, (r() - .5) * .006, 0)); }
  vecchio(M, .7); ambo(M, () => { M.scatola([.56, 1.362, -1.72], [.095, .014, .92], .003); M.scatola([.93, 1.25, -3.36], [.27, .092, .034], .008); M.scatola([.665, 1.30, -3.08], [.018, .060, .38], .005); }); for (const z of [-.86, -2.0]) M.scatola([0, 1.25, z], [1.20, .092, .034], .008);
  ambo(M, () => { grafite(M, .42); M.scatola([1.232, 1.385, -2.13], [.026, .054, 1.35], .006); asta(M, [.74, 1.38, -2.66], [.585, 2.03, -2.66], .030); asta(M, [.40, 1.17, -2.66], [.525, 2.03, -2.66], .030); M.scatola([.555, 2.0, -2.65], [.062, .045, .045], .012); vecchio(M, .55); M.scatola([.74, 1.392, -2.66], [.055, .010, .07], .004); });
  grafite(M, .5); M.tubo([-.66, -.56, .56, .66].map(x => [x, 2.03, -2.66]), .034, 7);
  // testata dietro la cabina
  vecchio(M, .5); tubi(M, [[1.16, 1.39, -.81], [1.16, 2.16, -.81], [1.04, 2.34, -.81], [-1.04, 2.34, -.81], [-1.16, 2.16, -.81], [-1.16, 1.39, -.81]], .034, 7, 2); asta(M, [-1.15, 1.88, -.81], [1.15, 1.88, -.81], .022, 6);
}

// ------------------------------------------------------------------ sponde: due nastri di guardrail a sinistra, un fianco d'autobus tagliato a destra
function sponde(M) {
  brucia(M, { luce: .45, rug: .16, seme: 4 }, () => {
    M.mat([.33, .34, .34], .44, .66, .4, TIPO.FERRO); for (const [z, y] of [[-.98, 1.36], [-2.0, 1.20], [-3.12, 1.36]]) trave(M, [1.200, y, z], [1.200, 2.07, z], .09, .045, [1, 0, 0]);
    M.con([1.262, 1.570, -2.07], null, 1, () => guardrail(M, 2.42, { seme: 3, storto: .7 })); M.con([1.262, 1.905, -1.87], null, 1, () => guardrail(M, 1.98, { seme: 6, storto: .55 })); M.con([1.262, 1.905, -2.86], ruota(Math.PI, 0, 0), 1, () => terminaleGuardrail(M, { seme: 2 }));
  });
  M.destra(() => {
    brucia(M, { k: .58, luce: .46, rug: .20, seme: 9 }, () => M.con([1.238, .922, -2.03], null, 1, () => ritaglia(M, T => fiancoBus(T, { n: 2, h: 1.82, vetri: [1], seme: 5, ammacca: .3 }), [[0, -1, 0, -.44], [0, 1, 0, 1.555]])));
    // nel finestrino davanti, al posto del vetro, un pezzo di recinzione saldato
    brucia(M, { luce: .3, rug: .2 }, () => M.con([1.185, 2.05, -1.47], ruota(0, Math.PI / 2, 0), 1, () => rete(M, .98, .74, { squarcio: .3, seme: 4 })));
    vecchio(M, .6); trave(M, [1.210, 2.480, -.86], [1.210, 2.480, -3.20], .065, .018); for (const z of [-.90, -2.03, -3.15]) trave(M, [1.165, 1.38, z], [1.165, 2.47, z], .05, .03, [1, 0, 0]);
    vecchio(M, .5); for (const z of [-1.0, -1.7, -2.4, -3.1]) { M.scatola([1.262, 1.40, z], [.008, .055, .035], .003); dado(M, [1.270, 1.425, z], [1, 0, 0], .014); }
  });
}

// ------------------------------------------------------------------ carico: fusti, legna, sacchi di sabbia, taniche, pala, catene (le ruote di scorta sono in "scorte")
function carico(M) {
  M.vernice([.13, .085, .030], .52, .55); bidone(M, [-.885, 1.785, -2.20], [0, 1, 0], .27, .80, 12); M.vernice([.060, .056, .052], .55, .55); bidone(M, [-.885, 1.785, -3.02], [.01, 1, .02], .27, .80, 12);
  fascina(M, [-.86, 2.335, -3.36], [-.90, 2.345, -1.98], .150, 14, 3); corda(M, [[-1.17, 1.44, -2.52], [-1.17, 2.36, -2.50], [-.98, 2.52, -2.50], [-.78, 2.51, -2.50], [-.60, 2.30, -2.50], [-.58, 1.44, -2.52]], .012, 2);
  for (const [z, c, a] of [[-1.02, [.070, .064, .056], .1], [-1.22, [.15, .045, .030], -.05], [-1.42, [.075, .080, .052], .06]]) tanica(M, [1.02, 1.585, z], ruota(0, 1.5708 + a, 0), c); tanica(M, [-1.0, 1.585, -1.10], ruota(0, 1.45, 0), [.060, .057, .052]); tanica(M, [-.99, 1.585, -1.34], ruota(0, 1.62, 0), [.12, .085, .035]);
  for (const [x, z, a, s] of [[.30, -2.14, .3, 1], [-.18, -2.20, 1.4, 2], [.10, -2.50, 2.2, 3]]) M.con([x, 1.386, z], ruota(0, a, 0), 1, () => sacco(M, { det: .5, seme: s, col: [.25, .195, .12] }));
  M.con([1.222, 2.135, -1.55], null, 1, () => pala(M, 1.10)); vecchio(M, .5); for (const z of [-1.20, -1.90]) trave(M, [1.205, 2.05, z], [1.205, 2.115, z], .05, .012, [0, 0, 1]);
  // la catena che tiene la ruota di scorta contro la sponda
  acciaio(M, .5); catena(M, [[1.20, 1.78, -2.62], [1.17, 2.30, -2.50], [.955, 2.54, -2.34], [.745, 2.30, -2.30], [.70, 1.80, -2.40]], .016, .165, 5);
}

// ------------------------------------------------------------------ torretta di cartelli, guardrail e grate fra la cabina e il cassone: chi ci sta seduto guarda indietro
const TOR = { z: -1.10, r: .78 }; // centro e raggio dell'anello di guardrail
const inT = (f, r, y) => [Math.sin(f) * r, y, TOR.z - Math.cos(f) * r], verT = (f, giu = 0, storto = 0) => { const a = ruota(giu, Math.PI - f, 0), b = ruota(0, 0, storto); return p => a(b(p)); }; // f: da che parte guarda, 0 dietro, positivo verso sinistra
const otto = r => Array.from({ length: 8 }, (_, k) => { const a = (k + .5) / 8 * 6.28318; return [Math.cos(a) * r, Math.sin(a) * r]; });
function torretta(M) {
  // gabbia di tubi da ponteggio, con i loro morsetti
  const P = [[.76, -.93], ...[1.08, .32, -.32, -1.08].map(f => { const p = inT(f, .72, 0); return [p[0], p[2]]; }), [-.76, -.93]], alti = [3.00, 2.93, 2.90, 2.90, 2.93, 3.00], M_ = P.map(([x, z], i) => [[x, 1.39, z], [x, alti[i], z]]), fuori = ([x, z], y) => { const l = Math.hypot(x, z - TOR.z) || 1; return [x + x / l * .05, y, z + (z - TOR.z) / l * .05]; };
  const G = P.slice(1).map((p, i) => { const a = fuori(P[i], 2.86), b = fuori(p, 2.86), d = V.n(V.sub(b, a)); return [V.add(a, d, -.06), V.add(b, d, .06)]; }); tubiPonteggio(M, [...M_, ...G, [[-.84, 2.86, -.88], [.84, 2.86, -.88]]], { det: .5, fasce: false, seme: 3 });
  // parapetto: un nastro di guardrail piegato a mezzo cerchio
  brucia(M, { luce: .55, rug: .10, seme: 7 }, () => { M.con([0, 2.12, TOR.z - TOR.r], ruota(0, Math.PI / 2, 0), 1, () => guardrail(M, 2.45, { piega: 3.14, storto: .45, seme: 4 })); for (const s of [1, -1]) { M.mat([.33, .34, .34], .44, .66, .4, TIPO.FERRO); M.scatola([s * .775, 2.12, -1.0], [.006, .13, .13], .003); } });
  // scudo: il cartello dello stop su una lastra spessa, con la feritoia tagliata dentro. Le tacche: un relitto spostato, una riga
  M.con([.02, 2.50, -1.955], verT(.03, -.05, .045), 1, () => {
    const U = [1, 0, 0], W = [0, 1, 0], fer = (g = 0) => [[-.27 - g, .045 - g], [.27 + g, .045 - g], [.27 + g, .140 + g], [-.27 - g, .140 + g]]; vecchio(M, .75); ritaglio(M, otto(.535), .018, [0, 0, 0], U, W, { buchi: [fer()] });
    brucia(M, { k: .30, luce: .62, rug: .10, seme: 5 }, () => { M.vernice([.55, .52, .45], .46, .45); ritaglio(M, otto(.500), .008, [0, 0, .013], U, W, { buchi: [fer(.006)], retro: false }); M.vernice([.38, .040, .022], .50, .45); ritaglio(M, otto(.452), .004, [0, 0, .019], U, W, { buchi: [fer(.010)], retro: false }); });
    acciaio(M, .3); for (const y of [.030, .155]) trave(M, [-.31, y, .034], [.31, y, .034], .026, .030); for (const x of [-.300, .300]) trave(M, [x, .035, .034], [x, .150, .034], .026, .026, [0, 0, 1], false); vecchio(M, .4); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28318 + .39; dado(M, [Math.cos(a) * .476, Math.sin(a) * .476, .016], [0, 0, 1], .019); }
    const r = caso(91); for (let g = 0; g < 5; g++) for (let k = 0; k < (g === 4 ? 3 : 5); k++) { const x = -.285 + g * .125 + .01 * r(), y = -.13 - (g % 2) * .012, h = .045 + .008 * r(), w = .0055; M.vernice([.52, .49, .42], .22, .7); M.poli((k < 4 ? [[k * .024 - w, -h], [k * .024 + w, -h], [k * .024 + w, h], [k * .024 - w, h]] : [[-.014, -.030], [-.006, -.038], [.088, .028], [.080, .036]]).map(([u, v]) => [x + u, y + v, .0225]), [0, 0, 1]); }
  });
  // cartelli imbullonati attorno, uno sopra l'altro; a destra una grata, per vedere e per la lanterna
  brucia(M, { k: .50, luce: .56, rug: .14, seme: 11 }, () => { M.con(inT(.98, .875, 2.60), verT(.98, .03, -.05), 1, () => segnale(M, 'precedenza', .43, { seme: 4, storto: .4, rug: .40, staffe: false })); M.con([.815, 2.62, -1.19], ruota(0, Math.PI / 2, .04), 1, () => segnale(M, 'curva', .37, { seme: 2, storto: .4, rug: .42, staffe: false })); M.con([-.815, 2.60, -1.17], ruota(0, -Math.PI / 2, 0), 1, () => segnale(M, 'divieto', .30, { seme: 7, storto: .5, rug: .42, staffe: false })); });
  M.con(inT(-.93, .845, 2.585), verT(-.93, 0, .03), 1, () => grata(M, .66, .58, { passo: .092, seme: 6, det: .9 }));
  // tetto: il cofano di un pickup, con la sua gobba e le feritoie. Fa ombra, e qui l'ombra conta quanto l'acqua
  brucia(M, { k: .58, luce: .62, rug: .16, seme: 13 }, () => M.con([0, 3.0, -.88], ruota(.07, Math.PI, 0), 1, () => cofanoDi(M, 'campagna', { w: 1.52, l: 1.26, seme: 3, ammacca: .55 }))); vecchio(M, .5); for (const x of [-.52, .52]) for (const z of [-1.30, -1.72]) if (z > -1.5 || Math.abs(x) < .4) perno(M, [x, 2.87, z], [x, 2.99, z], .012, 5);
  // sedile di taxi rifoderato di cuoio, sul mozzo di una ruota: gira
  M.con([.03, 1.82, -1.26], ruota(0, Math.PI + .06, 0), 1, () => sedileDi(M, 'taxi', { seme: 4, col: [.085, .046, .026], col2: [.13, .075, .040], rotto: .5, basi: false, det: .8 })); vecchio(M, .5); M.tornio([[.17, 1.386], [.17, 1.41], [.06, 1.43], [.055, 1.64], [.15, 1.66], [.15, 1.70], [.0003, 1.70]], 10, [.03, 0, -1.26], [0, 1, 0]);
  // lancia della sabbiatrice, che esce dalla feritoia: serviva a pulire la lama dalla ruggine
  { const a = [.12, 2.66, -1.40], b = [-.05, 2.515, -2.62], d = V.n(V.sub(b, a)), p = h => V.add(a, d, h), L = V.l(V.sub(b, a)); acciaio(M, .4); M.tubo([a, p(L - .10)], .024, 8); ottone(M, .15); M.tornio([[.026, L - .20], [.036, L - .19], [.036, L - .12], [.022, L - .02], [.022, L], [.012, L], [.012, L - .05]], 9, a, d); vecchio(M, .5); M.tornio([[.024, .06], [.050, .07], [.050, .20], [.024, .21]], 9, a, d); cuoio(M, 1.1); M.tubo([V.add(p(.10), [0, -.03, 0]), V.add(p(.06), [0, -.17, .03])], .020, 6); M.gomma(.024, .8); tubi(M, [a, [.16, 2.58, -1.22], [.30, 2.10, -1.16], [.40, 1.62, -1.20], [.42, 1.46, -1.30]], .024, 7, 4); }
  acciaio(M, .5); M.tornio([[.0003, 1.39], [.15, 1.40], [.165, 1.46], [.165, 1.82], [.12, 1.90], [.04, 1.93], [.04, 1.97], [.0003, 1.975]], 11, [-.47, 0, -1.28], [0, 1, 0]); manometro(M, [-.47, 1.84, -1.45], [0, .35, -1], .045, .8);
  // le due leve: una apre la tramoggia con un tondino, l'altra stacca il verricello
  leva(M, [-.24, 1.95, -1.62], [-.26, 2.34, -1.60], 1); leva(M, [-.31, 1.95, -1.62], [-.33, 2.30, -1.66], 0); acciaio(M, .5); M.tubo([[-.24, 1.97, -1.62], [-.22, 1.93, -2.20], [-.20, 1.80, -2.86]], .010, 5, { aperto: true });
  lanterna(M, inT(-.86, .60, 2.83), 1.15); vecchio(M, .6); trave(M, inT(-1.08, .72, 2.835), inT(-.32, .72, 2.835), .018, .010);
  // uno straccio rosso legato al montante: da lontano si vede da che parte tira il vento
  M.stoffa(STRACCIO, .95); lastra(M, (u, t) => { const p = inT(1.08, .74, 2.80); return [p[0] + .05 + .30 * u, p[1] - .10 * t - .26 * u * u + .02 * Math.sin(u * 7 + t * 3), p[2] - .06 * Math.sin(u * 4) - .10 * u]; }, [0, .3, .65, 1], [0, 1], .003); legatura(M, inT(1.08, .72, 2.77), [0, 1, 0], .030, { n: 6, filo: .009 });
}

// ------------------------------------------------------------------ spargisale appoggiato sui longheroni: adesso butta sabbia e chiodi sotto le gomme di chi insegue
const SALE = { p: [0, 1.10, -3.24], s: .9 };
function salino(M) {
  M.con(SALE.p, null, SALE.s, () => {
    brucia(M, { k: .60, luce: .50, rug: .16, seme: 12 }, () => { spargisale(M, { seme: 2, angolo: .6, cavo: false }); numero(M, (u, w) => [-u, .84 - w, mix(-.207, -.477, (.21 - w) / .40) - .012], '31', 0, 0, .19, V.n([0, -.27, -.40]), [.60, .56, .46]); });
    const su = (x, z) => 1.04 + .17 * (1 - Math.max(Math.abs(x) / .64, Math.abs(z) / .41) ** 2) + .05 * rum(x * 3, z * 4 + 2); M.mat(SABBIA, .97, 0, 0, TIPO.OSSO); pelle(M, (z, x) => [x, su(x, z), z], seq(-.41, .41, 4), seq(-.64, .64, 6));
    // chiodi da traversina e tondini tagliati, buttati alla rinfusa sulla sabbia
    const r = caso(77); for (let k = 0; k < 44; k++) { const x = (r() - .5) * 1.10, z = (r() - .5) * .66, a = r() * 6.28318, l = .11 + .07 * r(), i = (r() - .35) * .9; r() < .5 ? M.ferro(.3, [.30, .285, .26], .35) : vecchio(M, .7); const d = V.n([Math.cos(a), i, Math.sin(a)]), p = [x, su(x, z) + .012, z]; M.tubo([V.add(p, d, -l / 2), V.add(p, d, l / 2)], t => .010 * (1.15 - .8 * t), 3, { aperto: true }); }
  });
}

// ------------------------------------------------------------------ coda: fanali, verricello con il gancio per i relitti, staffa della ruota piccola
function coda(M) {
  brucia(M, { k: .45, luce: .62, rug: .12, seme: 14 }, () => {
    M.con([0, .80, -3.50], null, 1, () => codaDi(M, 'autocarro', { seme: 3 }));
    // strisce sulla barra: quasi tutte se ne sono andate
    for (let k = -1; k < 13; k++) { if ([0, 4, 5, 9].includes(k)) continue; const x = -1.02 + k * .17, q = [[x, -.043], [x + .085, -.043], [x + .17, .043], [x + .085, .043]].map(([a, b]) => [lim(a, -1.015, 1.015), .80 + b, -3.533]); for (const [i, c] of [[0, [.40, .035, .02]], [.085, [.55, .52, .45]]]) { M.vernice(c, .36, .45); const Q = q.map(p => [lim(p[0] + i, -1.015, 1.015), p[1], p[2]]); if (Q[1][0] - Q[0][0] + Q[2][0] - Q[3][0] > .03) M.poli(Q, [0, 0, -1]); } }
  });
  vecchio(M, .6); ambo(M, () => { M.scatola([.385, 1.02, -3.47], [.075, .10, .03], .01); trave(M, [.95, 1.20, -3.36], [.95, 1.10, -3.46], .05, .02, [0, 0, 1]); });
  // staffa saldata alla traversa, con il mozzo dove è imbullonata la ruota di un furgone: vale come moneta
  trave(M, [-.90, 1.20, -3.42], [-.90, 1.78, -3.42], .10, .035, [0, 0, 1]); trave(M, [-.90, 1.74, -3.40], [-.90, 1.40, -3.05], .04, .03); acciaio(M, .4); M.tornio([[.13, 0], [.13, .03], [.05, .035], [.05, .09], [.0003, .09]], 9, [-.90, 1.62, -3.44], [0, 0, -1]);
  M.con([.95, 1.386, -3.14], ruota(0, Math.PI, 0), .92, () => verricello(M, { gancio: false, seme: 2, col: [.14, .080, .022] })); vecchio(M, .5); perno(M, [.80, 1.435, -3.49], [1.12, 1.435, -3.49], .026, 7); for (const x of [.79, 1.13]) M.scatola([x, 1.42, -3.475], [.008, .045, .045], .003);
  M.ferro(.35, [.30, .29, .27]); tubi(M, [[.95, 1.46, -3.27], [1.0, 1.47, -3.48], [1.02, 1.42, -3.53], [1.02, 1.22, -3.56]], .010, 5, 3); M.con([1.02, 1.20, -3.56], ruota(0, 1.2, 0), 1.25, () => gancio(M, { fune: 0, seme: 2, col: [.20, .045, .028] }));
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
  gusci: [ // la lama a cuneo; muso e parafanghi; cabina con serbatoio e bombole; cassone con lo spargisale; torretta
    [[0, .36, 3.83], [1.54, .36, 3.34], [1.54, .36, 3.13], [0, .40, 3.55], [0, 1.24, 3.96], [1.54, 1.33, 3.46], [1.54, 1.30, 3.22], [.45, .72, 2.72], [.45, 1.0, 2.72]],
    [[1.15, .62, 3.0], [.45, .62, 3.32], [1.2, .55, .95], [1.25, 1.42, 2.75], [1.25, 1.42, 2.0], [.36, 1.80, 3.15], [.60, 1.88, .80], [.95, 1.72, 3.05]],
    [[.95, 1.0, .80], [.95, 1.0, -.55], [.95, 1.9, .72], [.80, 2.46, .42], [.80, 2.46, -.40], [.95, 1.9, -.50], [1.22, .48, .92], [1.22, .48, -.62], [1.22, .95, .92], [1.22, .95, -.62]],
    [[1.27, 1.32, -.72], [1.27, 1.32, -3.48], [1.27, 2.20, -.72], [1.27, 2.20, -3.30], [.45, .62, -.90], [.45, .62, -3.20], [1.10, .80, -3.60], [.30, 1.15, -4.02], [.68, 2.24, -3.72]],
    [[.80, 2.15, -.88], [.80, 2.98, -.88], [.72, 2.15, -1.68], [.62, 2.95, -1.75], [.30, 2.15, -2.0], [.30, 3.05, -2.12], [.20, 3.20, -.90]],
  ],
};

const PARTI = { telaio, lama, motore, cofanoTagliato, parafanghi, muso, cabina, porte, sulTetto, interni, scarichi, fianchi, cassone, sponde, carico, torretta, salino, coda };
// i cerchi restano di ferro scuro; il mozzo, che gira contro la mano di chi ingrassa, è lucido
const cerchi = (g, q) => { for (let i = 0; i < g.p.length / 3; i++) if (g.p[i * 3] > 0 && g.m[i * 4 + 3] === TIPO.FERRO && Math.hypot(g.p[i * 3 + 1], g.p[i * 3 + 2]) < q) { g.c.set([.62, .60, .56], i * 3); g.m.set([.24, 1, .12], i * 4); } return g; };
export default {
  id: 'toro', nome: 'Spazzaneve', P, PARTI,
  corpo() { const M = new Modello(); for (const f of Object.values(PARTI)) f(M); spegni(M, .16, .35, .4, .3); return M.fine(); },
  vetri() {
    const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0); for (const s of [1, -1]) { M.mx = s; tappo(M, cab, F_PARABREZZA, -.022); } M.mx = 1; tappo(M, cab, F_DIETRO, -.022);
    M.con(VANO.p, VANO.r, 1, () => vetroPortiera(M, 'taxi', { ...TAXI, vetro: 'meta', quanto: .45 })); M.destra(() => M.con(VANO.p, VANO.r, 1, () => vetroPortiera(M, 'furgone', { ...FURGONE, vetro: 'intero' }))); pelle(M, triangolo, [.02, .35, .7, 1], [0, 1], { gira: true, alza: .006 });
    return M.fine();
  },
  ruote: [() => cerchi(ruotaMezzo({ r: .56, b: .19, n: 16, disegno: 'blocchi', leggera: true, seg: 32, metallo: [.115, .105, .095], ruggine: .62, anello: true, bulloni: 7, fori: 6, dentro: .3 }), .075), () => cerchi(ruotaMezzo({ r: .56, b: .30, doppia: true, n: 12, disegno: 'blocchi', leggera: true, seg: 24, metallo: [.105, .098, .090], ruggine: .66, fori: 5, dentro: .75, dadi: 5 }), .075)],
  sosp: [
    { t: 'ponte', asse: 0, r: .055, diff: .001, dentro: .20 }, { t: 'coil', asse: 0, su: [.62, 1.36, 2.35], giu: [-.42, .05, 0], r: .036, molla: .072, giri: 7, filo: .013, col: NERO, colMolla: [.13, .055, .030] }, { t: 'braccio', asse: 0, su: [.45, .90, 1.40], giu: [-.50, -.02, -.04], r: .034 },
    ...[1, 2].flatMap(k => [{ t: 'ponte', asse: k, r: .085, diff: .235, dentro: .24 }, { t: 'braccio', asse: k, su: [.47, .86, k === 1 ? -.52 : -1.86], giu: [-.50, -.06, .02], r: .042, scatolato: 1.5 }]),
    { t: 'coil', asse: 1, su: [.555, 1.30, -1.35], giu: [-.42, .06, 0], r: .040, molla: .080, giri: 6, filo: .015, col: NERO, colMolla: [.13, .055, .030] }, { t: 'coil', asse: 2, su: [.555, 1.99, -2.65], giu: [-.42, .06, 0], r: .046, molla: .086, giri: 9, filo: .017, col: NERO, colMolla: [.13, .055, .030] },
  ],
  scorte: [{ p: [.955, 1.95, -2.30], rot: [.4, 0, 0], asse: 0 }, { p: [-.90, 1.62, -3.60], rot: [0, Math.PI / 2, 0], asse: 0, s: .72 }],
  volante: { p: [.44, 1.825, .41], inc: .70, s: 1.04 }, strumenti: { p: [.44, 1.862, .6005], inc: .35, s: 1.08, max: 180, giri: 4 }, tergi: { x: [.38, 9], y: 1.98, r: .27, z: .3 }, cintura: 1.90,
  basso: [1.05, .50], vista: { dist: 10.2, alt: 4.5, mira: 1.70, dentro: [.42, 2.17, .15], inc: .125, siede: { piedi: [1.25, .76], schiena: .16 } }, ombra: [.80, 3.1],
  fiamme: [...FASCIO, ...DUE].flatMap(({ p, d, r = .057 }, k) => { const q = V.add(p, d, -.02), g = r / .057; return [{ p: q, d, r: .06 * g, l: .42 * g ** .5, quando: 'gas' }, ...(k % 3 && k !== 5 ? [] : [{ p: q, d, r: .08 * g, l: .95 * g ** .5, quando: 'cambio' }])]; }),
  fumo: [FASCIO[0], FASCIO[2], FASCIO[4], DUE[0]].map(({ p, d }, k) => ({ p: V.add(p, d, .05), col: [.05, .045, .04], quanto: k === 3 ? 1.4 : 1 })),
  prove: { t100: [8.5, 11.5], vmax: [138, 168], frena: [48, 68], pendenza: 18, gradino: .5 },
};
void ALTO;
