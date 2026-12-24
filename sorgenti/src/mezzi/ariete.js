// Ariete: vecchio carro funebre blindato per sfondare. Davanti ha una testa d'ariete forgiata e due corna a spirale grandi come ruote.
import { Modello, TIPO, V, mix, sm, curvaPunti, morbida, ruota, versoY } from '../attrezzi.js';
import { ruotaMezzo, sedile } from '../pezzi.js';
import { rum } from '../rumore.js';
import { GR, SEZ, tratti, dado, lamiera, orlo, trave, catenella, CINT, GRONDA, pB, pT, serra, uDi, bassa, tetto, ZA, ZP, RW, largC, cofY, parafango, testa, CORNO, pelle, corno } from './_ariete_forma.js';

const NERO = [.021, .021, .022], PIOMBO = [.130, .136, .143], PIOMBO2 = [.075, .078, .083], VERDE = [.080, .100, .045], VERDE2 = [.056, .071, .036], OSSA = [.60, .48, .315], ROSSO = [.25, .045, .025], CREMA = [.42, .36, .25], TELA = [.27, .20, .115], LEGNO = [.25, .165, .092];
const buio = M => M.mat([.010, .009, .008], .95, 0, 0, TIPO.GOMMA), vetroNero = M => M.mat([.010, .012, .013], .42, 0, 0, TIPO.GOMMA), nuda = M => M.ferro(.18, [.36, .35, .33], .38), scuro = (M, r = .45) => M.ferro(r, [.13, .125, .12]);
const num = (f, x) => typeof f === 'function' ? f(x) : f, asse = (M, k) => M.osso(V.per(LEGNO, .72 + .55 * Math.abs(Math.sin(k * 7.3))), .85);
/** Tubo dritto: ha due anelli in più vicino ai capi, che di solito sono infilati in altri pezzi e lì restano al buio. */
const asta = (M, a, b, r = .02, n = 6) => M.tubo([a, V.mix(a, b, .1), V.mix(a, b, .9), b], r, n, { aperto: true });
/** Scatola a spigoli vivi: dodici triangoli, per assi di legno e ferri piatti. */
const cassa6 = (M, c, h, rot) => { const R = rot || (p => p); for (let a = 0; a < 3; a++) for (const k of [-1, 1]) { const b = (a + 1) % 3, d = (a + 2) % 3, n = [0, 0, 0]; n[a] = k; M.poli([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = [0, 0, 0]; p[a] = k * h[a]; p[b] = u * h[b]; p[d] = v * h[d]; return V.add(R(p), c); }), R(n)); } };
const anello = (M, c, r, f, n = 8, piano = [[1, 0, 0], [0, 1, 0]], q = 4) => M.tubo(tratti(n).map(t => { const a = t * 6.28318; return V.add(V.add(c, piano[0], r * Math.sin(a)), piano[1], r * Math.cos(a)); }), f, q, { aperto: true });

// ------------------------------------------------------------------ telaio a longheroni, con la gobba sopra gli assali
function telaio(M) {
  M.ferro(.5, [.10, .095, .09]); const L = [[2.50, .72], [2.15, .74], [1.98, .86], [1.34, .86], [1.08, .69], [-1.02, .69], [-1.28, .87], [-1.94, .87], [-2.16, .80], [-2.90, .76]];
  M.due(() => trave(M, L.map(([z, y]) => [.39, y, z]), .035, .065)); for (const [z, y] of [[2.36, .73], [1.02, .70], [-.25, .69], [-1.12, .75], [-2.12, .82]]) asta(M, [-.36, y, z], [.36, y, z], .034, 7);
  // cambio, ripartitore e alberi
  M.ferro(.45, [.13, .125, .12]); M.tornio([[.10, .01], [.115, .20], [.17, .26], [.17, .40], [.10, .44], [.09, .70], [.13, .76], [.13, .86], [.0003, .90]], 11, [0, .80, .20], [0, 0, 1]); asta(M, [0, .74, .24], [0, .57, -1.30], .036, 8); asta(M, [-.14, .74, .40], [-.30, .56, 1.38], .030, 8); M.scatola([-.12, .74, .34], [.13, .09, .11], .03);
  // fondo, vasca del cassone, torrette delle molle davanti
  buio(M); const giu = (x, z0, z1, y0, y1 = y0) => M.poli([[-x, y0, z0], [x, y0, z0], [x, y1, z1], [-x, y1, z1]], [0, -1, 0]), muro = (z, y0, y1, n) => M.poli([[-.66, y0, z], [.66, y0, z], [.66, y1, z], [-.66, y1, z]], [0, 0, n]); giu(.80, .74, -1.0, .625); giu(.66, -1.0, -2.2, .94); giu(.70, -2.2, -2.72, .775, .79); muro(-1, .625, .94, -1); muro(-2.2, .775, .94, 1); M.poli([[-.74, .60, .80], [.74, .60, .80], [.72, 1.29, .80], [-.72, 1.29, .80]], [0, 0, 1]);
  M.due(() => { scuro(M, .5); trave(M, [[.44, .84, 1.66], [.50, 1.12, 1.66], [.50, 1.31, 1.66]], .05, .07, { lato: [0, 0, 1] }); M.scatola([.54, 1.30, 1.66], [.075, .018, .085], .006); });
}

// ------------------------------------------------------------------ scocca: lamiera bassa con il passaruota, montanti e cornici dei vetri, tetto
const zArco = z => { const q = (z - ZP) / .62; return Math.abs(q) < 1 ? Math.sqrt(1 - q * q) : 0; };
const yBassa = u => { const z = pB(u)[1]; return u > 7.2 ? .77 : z < ZP - .62 ? mix(.62, .77, sm(ZP - .62, ZP - .80, z)) : .62 + .665 * zArco(z); };
const uv = (M, a, b, c, d, ni, nj, op) => M.griglia((i, j) => serra(mix(a, b, i / ni), mix(c, d, j / nj)), ni, nj, op), staccato = (u, v, d) => V.add(serra(u, v), V.n(V.x(V.sub(serra(u + .02, v), serra(u - .02, v)), V.sub(serra(u, v + .02), serra(u, v - .02)))), d);
function scocca(M) {
  const U = [2, 2.3, 2.6, 2.85, 3.05, 3.4, 3.8, 4.2, 4.6]; for (let k = 0; k <= 10; k++) U.push(uDi(ZP + .62 * Math.cos(k / 10 * Math.PI))); U.push(uDi(-2.32), uDi(-2.45), 7.3, 7.6, 7.85, 8.1, 8.4, 9, 10);
  M.due(() => {
    M.vernice(NERO, .04, .55); M.griglia((i, j) => bassa(U[i], mix(yBassa(U[i]), CINT, j / 5)), U.length - 1, 5);
    uv(M, 0, 2, 0, .06, 8, 1); uv(M, 0, 2, .965, 1, 8, 1); uv(M, 2, 2.26, 0, 1, 2, 5); uv(M, 2.26, 2.90, 0, .07, 3, 1); uv(M, 2.26, 2.90, .84, 1, 3, 1); uv(M, 2.90, 3.1, 0, 1, 1, 5); uv(M, 3.1, 4.42, 0, .06, 5, 1); uv(M, 3.1, 4.42, .92, 1, 5, 1); uv(M, 4.42, 7, 0, 1, 7, 4); uv(M, 7, 10, 0, 1, 11, 5);
    M.griglia((i, j) => tetto(i / 22 * 10, [0, .03, .08, .17, .35, .65, 1][j]), 22, 6, { normale: (p, n) => p[0] < 1e-3 ? V.n([0, Math.abs(n[1]) + .01, n[2]]) : n });
    // gocciolatoio, modanatura della cintura, guarnizioni dei vetri aperti
    M.vernice(NERO, .12, .5); M.tubo(tratti(14).map(t => { const p = pT(mix(1.9, 8, t)); return [p[0] * 1.012, GRONDA, p[1]]; }), .013, 4); M.cromo(.45); M.tubo(tratti(12).map(t => bassa(mix(2.1, 7.9, t), 1.292)), .011, 4);
    M.gomma(.02, .7); for (const c of [[[3.1, .06], [3.76, .06], [4.42, .06], [4.42, .5], [4.42, .92], [3.76, .92], [3.1, .92], [3.1, .5], [3.1, .06]], [[2.26, .07], [2.90, .07], [2.90, .45], [2.90, .84], [2.26, .84], [2.26, .45], [2.26, .07]], [[0, .06], [1, .06], [2, .06], [2, .35], [2, .65], [2, .965], [1, .965], [0, .965]]]) M.tubo(c.map(([u, v]) => serra(u, v)), .013, 4);
    // ferro a S da carro funebre sull'angolo dietro, e lanterna sul montante
    M.ferro(.30, [.215, .205, .185], .42); M.tubo(morbida([[7.52, .74], [7.42, .86], [7.20, .89], [7.04, .76], [7.06, .58], [7.30, .47], [7.62, .39], [7.92, .27], [7.98, .10], [7.80, -.02], [7.58, .02], [7.52, .13]].map(([u, v]) => staccato(u, v, .028)), 2), t => .009 + .013 * Math.sin(t * 3.14), 5); M.tornio([[.050, -.012], [.046, .010], [.020, .024], [.0003, .027]], 10, staccato(7.46, .43, .030), V.n(V.sub(staccato(7.46, .43, .05), serra(7.46, .43))));
    M.con([.925, 1.665, -.535], null, 1, () => { M.ferro(.30, [.20, .19, .175]); M.tornio([[.0003, -.105], [.030, -.10], [.046, -.085], [.046, -.072]], 6, [0, 0, 0], [0, 1, 0]); M.tornio([[.050, .070], [.052, .080], [.028, .112], [.010, .120], [.013, .134], [.0003, .150]], 6, [0, 0, 0], [0, 1, 0]); M.mat([.40, .33, .20], .12, .4, 0, TIPO.FARO); M.tornio([[.034, -.075], [.043, .072]], 6, [0, 0, 0], [0, 1, 0]); M.ferro(.35, [.20, .19, .175]); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28318, c = Math.cos(a), s = Math.sin(a); M.tubo([[c * .037, -.076, s * .037], [c * .046, .072, s * .046]], .0045, 3, { aperto: true }); } }); asta(M, [.915, 1.615, -.535], [.79, 1.60, -.545], .013, 5); asta(M, [.915, 1.765, -.535], [.76, 1.755, -.545], .009, 4);
    // parete interna del passaruota
    buio(M); M.griglia((i, j) => { const a = i / 10 * Math.PI; return [mix(.66, .86, j), .62 + .672 * Math.sin(a), ZP + .628 * Math.cos(a)]; }, 10, 1, {}); M.griglia((i, j) => { const a = i / 10 * Math.PI; return [.66, .62 + .672 * Math.sin(a) * j, ZP + .628 * Math.cos(a)]; }, 10, 1, {});
  });
  M.vernice(NERO, .3, .5); trave(M, [.04, .35, .65, .95].map(v => V.add(serra(0, v), [0, 0, .004])), .016, .014, { lato: [1, 0, 0] });
  // visiera saldata sopra il parabrezza
  M.vernice(PIOMBO, .10, .55); lamiera(M, (s, w) => { const x = mix(-.60, .60, s), q = (x / .6) ** 2; return [x, mix(1.925 - .035 * q, 1.965 - .055 * q, w) + .004 * rum(x * 5, w * 2), mix(.40 - .05 * q, .73 - .10 * q, w)]; }, 8, 2, .010, { gira: true, sotto: true, filo: true, dadi: [.08, .36, .64, .92].map(s => [s, .12]), rd: .015 }); M.due(() => { scuro(M); M.tubo([[.50, 1.925, .64], [.56, 1.80, .47]], .009, 5); });
}

// ------------------------------------------------------------------ parafanghi staccati dalla scocca, col bordo arrotolato e tre scaglie bullonate
function parafanghi(M) {
  M.due(s => { for (const [zc, a0, a1, xi, C] of [[ZA, 36, 178, .56, s > 0 ? [PIOMBO, PIOMBO2, PIOMBO] : [PIOMBO2, PIOMBO, VERDE2]], [ZP, 4, 152, .85, s > 0 ? [PIOMBO, PIOMBO2, VERDE] : [PIOMBO2, VERDE2, PIOMBO]]]) {
    const f = (i, j) => parafango(zc, mix(a0, a1, i / 13) * GR, [0, .2, .4, .6, .8, .92, 1][j], xi); M.vernice(NERO, .04, .6); M.griglia(f, 13, 6, { gira: true }); M.tubo(tratti(13).map(i => f(i * 13, 6)), .013, 4, { aperto: true });
    for (let k = 0; k < 3; k++) { const b0 = mix(a0, a1, k / 3) + (k ? -3 : 2), b1 = mix(a0, a1, (k + 1) / 3) - (k === 2 ? 3 : 0); M.vernice(C[k], [.02, .10, -.03][(k + (s > 0 ? 0 : 1)) % 3], .5); lamiera(M, (u, w) => parafango(zc, mix(b0, b1, u) * GR, mix(.16, .90, w), xi), 4, [0, .3, .65, 1], .010, { gira: true, filo: true, alza: u => k === 1 ? .013 : .003 + .004 * Math.sin(u * 3), dadi: [[.10, .12], [.90, .12], [.10, .90], [.90, .90]], rd: .017 }); } } });
}

// ------------------------------------------------------------------ V8 a vista: testate, coperchi con le alette, candele, filtro tondo e tre trombette nude dietro
function motore(M) {
  M.con([0, .885, 1.47], null, 1.1, () => {
    M.ferro(.4, [.17, .165, .155], .55); cassa6(M, [0, .16, 0], [.17, .17, .37]); M.ferro(.25, [.33, .32, .30], .4); M.scatola([0, .385, 0], [.085, .05, .32], .015); M.scatola([0, .432, .155], [.062, .022, .070], .008); M.scatola([0, .432, -.150], [.055, .022, .130], .008); M.gomma(.035, .5); M.tornio([[.040, 0], [.046, .02], [.046, .065], [.026, .085], [.0003, .09]], 9, [.02, .43, -.335], [0, 1, 0]);
    M.due(q => { const R = ruota(0, 0, -.74), T = (x, y, z) => V.add([.055, .235, 0], R([x, y, z])); M.ferro(.4, [.19, .18, .17], .55); cassa6(M, T(0, .11, 0), [.085, .11, .345], R); M.ferro(.25, [.32, .31, .29], .45); M.scatola(T(0, .245, 0), [.095, .035, .355], .010, R); M.vernice(ROSSO, .12, .38); M.scatola(T(0, .307, 0), [.068, .036, .335], .022, R); nuda(M); for (let k = 0; k < 4; k++) cassa6(M, T(-.036 + k * .024, .344, 0), [.0045, .006, .285], R); for (const z of [-.31, .31]) dado(M, T(0, .343, z), R([0, 1, 0]), .016);
      if (q > 0) { M.cromo(.2); M.tornio([[.022, 0], [.022, .022], [.030, .024], [.030, .038], [.0003, .042]], 9, T(0, .34, .20), R([0, 1, 0])); } M.gomma(.05, .5); for (let k = 0; k < 4; k++) { const z = -.24 + k * .16; M.tubo([T(.10, .245, z), T(.145, .29, z), T(.10, .375, z * .92), T(-.05, .345, z * .75 - .04), [.03, .515, -.325]], .0075, 4, { aperto: true }); } }); });
  M.stoffa([.36, .27, .15]); M.tornio([[.121, .014], [.123, .04], [.121, .070]], 16, [0, 1.38, 1.64], [0, 1, 0]); M.vernice(ROSSO, .18, .4); M.tornio([[.10, 0], [.137, 0], [.141, .010], [.128, .018]], 18, [0, 1.38, 1.64], [0, 1, 0]); M.tornio([[.128, .068], [.141, .076], [.136, .088], [.05, .097], [.0003, .098]], 18, [0, 1.38, 1.64], [0, 1, 0]); M.cromo(.3); dado(M, [0, 1.478, 1.64], [0, 1, 0], .018);
  for (let k = 0; k < 3; k++) { const o = [k % 2 ? .035 : -.035, 1.375, 1.24 + k * .064]; nuda(M); M.tornio([[.026, 0], [.028, .045], [.047, .080], [.050, .076]], 9, o, [0, 1, 0]); buio(M); M.tornio([[.042, .072], [.024, .045], [.0003, .042]], 9, o, [0, 1, 0]); }
}

// ------------------------------------------------------------------ cofano tagliato a cannello attorno al motore
function cofano(M) {
  const c = (x, z) => [x, cofY(x, z), z], z0 = .82, z1 = 2.20, a0 = 1.0, a1 = 1.97, b = .345, sega = x => .016 * rum(x * 13, 3) + .010 * rum(x * 31, 8), T = [-1, -.8, -.5, 0, .5, .8, 1].map(x => (x + 1) / 2);
  M.vernice(NERO, .07, .55); lamiera(M, (s, w) => { const q = mix(-1, 1, s), z = mix(z0, a0 + sega(q), w); return c(q * largC(z), z); }, T, 2, .006, { gira: true, filo: true }); lamiera(M, (s, w) => { const q = mix(-1, 1, s), z = mix(a1 + sega(q + 4), z1, w); return c(q * largC(z), z); }, T, 2, .006, { gira: true, filo: true, dadi: [[.12, .8], [.88, .8]] });
  M.due(q => { M.vernice(NERO, .07, .55); lamiera(M, (s, w) => { const z = mix(a0 - .01, a1 + .01, w); return c(mix(b + sega(z * 2 + q), largC(z), s), z); }, [0, .55, .85, 1], 7, .006, { gira: true, filo: true });
    const lato = (z, y) => [largC(z) + .02 * (1.27 - y) / .34, y, z]; M.vernice(NERO, .07, .55); M.griglia((i, j) => { const z = mix(.74, 2.20, i / 10); return lato(z, mix(cofY(largC(z), z), .92 + .15 * Math.exp(-(((z - 1.62) / .36) ** 4)), j / 2)); }, 10, 2); M.tubo(tratti(6).map(t => { const z = mix(.76, 2.20, t); return lato(z, cofY(largC(z), z) - .004); }), .010, 4);
    // feritoie di sfogo e ganci di gomma
    M.vernice(PIOMBO2, .25, .5); for (let k = 0; k < 5; k++) { const z = 1.45 + k * .115; cassa6(M, [largC(z) + .018, 1.10, z], [.010, .085, .036], ruota(0, -.42, 0)); } M.gomma(.03, .7); for (const z of [1.10, 1.88]) M.tubo(morbida([lato(z, 1.16), [largC(z) + .03, 1.25, z], [largC(z) + .012, cofY(largC(z), z) + .012, z], [largC(z) - .07, cofY(largC(z) - .07, z) + .014, z]], 2), .010, 4); });
  // radiatore dietro la testa
  M.ferro(.4, [.09, .085, .08]); M.scatola([0, 1.03, 2.14], [.36, .26, .035], .01); M.gomma(.03, .6); M.tubo(morbida([[.16, 1.22, 2.12], [.17, 1.30, 2.02], [.12, 1.27, 1.92]], 3), .028, 6);
}

// ------------------------------------------------------------------ testa d'ariete: cranio di ferro, scaglie sovrapposte, sopracciglia, fari, muso con le narici
const scaglia = (M, t0, t1, a0, a1, S, T, sp, op) => lamiera(M, (s, w) => testa(mix(num(t0, w), num(t1, w), s), mix(num(a0, s), num(a1, s), w) * GR), S, T, sp, { filo: true, ...op });
function testaM(M) {
  M.ferro(.25, [.075, .072, .068]); M.griglia((i, j) => testa(i / 20, mix(-90, 90, j / 18) * GR), 20, 18);
  // fronte: tre scaglie una sull'altra, poi il blocco che prende i colpi
  const su = (a, b) => s => mix(a, b, s); M.vernice(PIOMBO2, .05, .5); scaglia(M, .005, .14, -80, 80, 2, 10, .012, { alza: su(.002, .020), senza: ['s0'], dadi: [-60, -36, 36, 60].map(a => [.62, (a + 80) / 160]), rd: .017 });
  M.vernice(PIOMBO, .05, .5); scaglia(M, .115, w => .27 + .02 * Math.sin(w * 3.14), -84, 84, 2, 12, .013, { smusso: .006, alza: su(.003, .022), senza: ['s0'], dadi: [-66, -44, 44, 66].map(a => [.72, (a + 84) / 168]), rd: .018 });
  M.vernice(PIOMBO2, .05, .5); scaglia(M, .245, w => .395 + .045 * (1 - Math.abs(2 * w - 1)), -84, 84, 3, 12, .014, { smusso: .006, alza: su(.004, .024), senza: ['s0'], dadi: [-64, -42, 42, 64].map(a => [.78, (a + 84) / 168]), rd: .018 });
  nuda(M); scaglia(M, .155, w => .40 + .03 * (1 - Math.abs(2 * w - 1)), s => -27 + 8 * Math.abs(2 * s - 1), s => 27 - 8 * Math.abs(2 * s - 1), 5, 6, .030, { smusso: .010, alza: (s, w) => .030 + .007 * rum(s * 7 + 2, w * 6) - .012 * Math.exp(-(((s - .55) / .16) ** 2 + ((w - .35) / .18) ** 2)), dadi: [[.10, .14], [.10, .86], [.5, .07], [.5, .93], [.88, .20], [.88, .80]], rd: .021 });
  // canna del naso con la cresta, guance, labbro di sopra e mandibola
  M.vernice(PIOMBO, .02, .45); const mezzo = s => mix(3, 19, sm(0, .22, s)) - 3 * Math.sin(s * 3.14) + 5 * sm(.75, 1, s); scaglia(M, .415, .765, s => -mezzo(s), mezzo, 8, [0, .25, .5, .75, 1], .015, { smusso: .007, alza: .010, dadi: [[.36, .13], [.36, .87], [.92, .12], [.92, .88]], rd: .014 });
  M.due(q => { M.vernice(q > 0 ? PIOMBO2 : VERDE2, .05, .5); scaglia(M, w => .572 + .060 * Math.exp(-(((w - .52) / .30) ** 2)), .775, 20, 86, 4, 6, .012, { smusso: .006, alza: s => .004 + .010 * s, dadi: [[.85, .10], [.85, .5], [.85, .90], [.30, .94]], rd: .015 });
    // sopracciglio: barra forgiata che scende arrabbiata verso il naso
    const P = [[.580, 10], [.540, 20], [.496, 35], [.462, 52], [.440, 69], [.425, 85]].map(([t, a], i) => testa(t, a * GR, i ? .046 : .016)), m = morbida(P, 3); M.ferro(.22, [.20, .195, .185], .42); M.tubo(m, t => .008 + .040 * Math.sin(Math.min(1, t * 1.05 + .02) * 2.80), 7);
    // occhio: faro incassato nella sua orbita, con la palpebra di lamiera e le sbarre
    const e = testa(.548, 54 * GR), d = V.n([.34, -.05, 1]), c = V.add(e, d, .035), R = versoY(d); M.ferro(.35, [.13, .125, .12]); M.tornio([[.128, -.10], [.136, 0], [.134, .030], [.120, .040], [.108, .022]], 16, c, d); M.cromo(.25); M.tornio([[.108, .0], [.111, .010], [.104, .016], [.092, .004]], 16, c, d); M.mat([.50, .165, .008], .10, .10, 0, TIPO.FARO); M.tornio([[.094, .004], [.078, .014], [.044, .023], [.0003, .027]], 16, c, d);
    M.ferro(.28, [.15, .145, .135], .45); M.griglia((i, j) => { const x = mix(-.104, .104, i / 8), su = -Math.sqrt(.106 * .106 - x * x), z = mix(su, Math.max(su, -.040 - .24 * x), Math.min(1, j / 3)), r2 = (x * x + z * z) / .0113; return V.add(c, R([x, j > 3 ? .012 : .010 + .030 * (1 - r2), z])); }, 8, 4, { gira: true });
    scuro(M, .35); const arc = (x, k) => [-1, -.5, 0, .5, 1].map(u => V.add(c, R(k ? [u * .125, .040 + .022 * (1 - u * u), x] : [x, .040 + .022 * (1 - u * u), u * .125]))); M.tubo(arc(0, 1), t => .010 + .010 * Math.sin(t * 3.14), 5, { aperto: true }); if (q < 0) M.tubo(arc(.01, 0), .007, 4, { aperto: true }); });
  M.vernice(PIOMBO2, .0, .5); scaglia(M, .745, .900, -86, 86, [0, .12, .5, .88, 1], 12, .013, { smusso: .006, alza: (s, w) => .006 + .006 * Math.sin(s * 3.14), dadi: [[.5, .05], [.5, .95], [.84, .5]], rd: .015 }); M.ferro(.35, [.14, .135, .13]); scaglia(M, .918, .997, -80, 80, 2, 8, .014, { smusso: .006, alza: .002, dadi: [[.45, .10], [.45, .30], [.45, .70], [.45, .90]], rd: .014 });
  // narici: anello saldato attorno a un buco nero
  M.due(() => { const nar = (q, k, h) => testa(.815 - .034 * Math.cos(q) * k + .021 * Math.sin(q) * k * (1 + .35 * Math.cos(q)), (30 + 12.5 * Math.cos(q) * k - 3 * Math.sin(q) * k) * GR, h); buio(M); M.griglia((i, j) => nar(i / 12 * 6.28318, j ? 1 : .02, .0325), 12, 1, { chiusa: true, gira: true }); M.ferro(.25, [.24, .235, .225], .42); M.tubo(tratti(12).map(t => nar(t * 6.28318, 1.04, .031)), t => .0135 + .0045 * Math.sin(t * 6.28), 6, { aperto: true }); });
  // orecchie: due badili piegati, sotto la radice delle corna
  M.due(q => { M.ferro(.45, [.17, .165, .155]); const o = [.40, .955, 2.42], R = ruota(0, .42, q > 0 ? -.10 : .05); lamiera(M, (s, w) => V.add(o, R([s * .38, .055 * Math.sin(s * 2.6) - .30 * (w - .5) ** 2 * (1 - s * .5) + .02, (w - .5) * .22 * Math.pow(Math.sin(Math.min(1, s * .93 + .10) * 3.0), .6)])), 6, 4, .008, { gira: true, sotto: true, filo: true, dadi: [[.10, .35], [.10, .65]], rd: .013 }); });
}

// ------------------------------------------------------------------ corna: collare saldato alla fronte, fasce di ferro e puntoni che le tengono
function corna(M) {
  M.due(s => { const lA = CORNO.lDi(82), lB = CORNO.lDi(214), A = pelle(lA, 3.5, 1.03, .014), B = pelle(lB, 3.0, 1.03, .012); corno(M, s > 0 ? 31 : 77, OSSA, lB);
    const fascia = (l, w, sp, n = 15) => M.griglia((i, j) => pelle(l + [-.5, -.5, .5, .5][j] * w, SEZ + i / n * 6.28318, 1.045, [-.006, sp, sp, -.006][j]), n, 3, { chiusa: true });
    // collare: due anelli e otto dadi grossi
    M.ferro(.30, [.17, .165, .155]); fascia(.235, .07, .030); fascia(.310, .06, .016); for (let q = 0; q < 8; q++) { const a = q / 8 * 6.28318 + .2, p = pelle(.235, a, 1.045, .030); dado(M, p, V.sub(p, CORNO.asse(.235).c), .019); }
    // fasce con il morsetto, puntoni fino al telaio, tirante al tetto
    scuro(M, .35); fascia(lA, .065, .013); fascia(lB, .055, .011); fascia(CORNO.lDi(s > 0 ? 330 : 300), .045, .010, 9);
    for (const [p, l] of [[A, lA], [B, lB]]) { const n = V.n(V.sub(p, CORNO.asse(l).c)); M.scatola(V.add(p, n, .012), [.030, .024, .030], .006, versoY(n)); }
    M.ferro(.4, [.15, .145, .14]); const g = [.55, 1.17, 1.98]; asta(M, A, g, .022, 7); asta(M, V.mix(A, g, .10), [.56, 1.20, 1.52], .017, 6); asta(M, B, [1.02, 1.17, 1.36], .021, 7); M.scatola([.56, 1.17, 1.97], [.018, .055, .065], .006); M.scatola([1.0, 1.165, 1.35], [.055, .014, .055], .005); dado(M, [.58, 1.20, 2.0], [1, 0, 0], .016); dado(M, [.58, 1.14, 1.94], [1, 0, 0], .016);
    M.gomma(.05, .6); M.cavo(pelle(lA, 5.2, 1.03, .014), [.62, 2.13, .30], .006, .03); });
}

// ------------------------------------------------------------------ paraurti: trave a doppia T con due testate ammaccate, catena e campanaccio
function paraurti(M) {
  const z = 2.60, X = [-.87, -.80, 0, .80, .87]; M.vernice(PIOMBO, 0, .5); for (const [dz, w, h] of [[.075, .011, .088], [0, .066, .010], [-.075, .011, .088]]) trave(M, X.map(x => [x, .67, z + dz]), w, h);
  M.due(q => { scuro(M, .4); for (const x of [.54, .72]) M.scatola([x, .67, z], [.008, .078, .066], .003); asta(M, [.80, .67, z - .08], [.41, .74, 2.12], .028, 7); asta(M, [.40, .69, z - .08], [.39, .73, 2.36], .045, 7);
    const S = [[-.13, .10], [-.10, .118], [.04, .122], [.10, .124]], F = [[.10, .124], [.135, .131], [.175, .146], [.205, .142], [.222, .118]], gir = (T, k) => M.griglia((l, j) => { const i = l % 16, [d, r] = T[j], a = i / 16 * 6.28318 + .19635, c = Math.cos(a), s = Math.sin(a), e = .34, u = k * Math.min(1, j), n = 1 + .09 * rum(i * .9 + q * 3, j * .8 + k) * u; return [.99 + Math.sign(c) * Math.abs(c) ** e * r * n, .67 + Math.sign(s) * Math.abs(s) ** e * r * n * .95, z + d + .010 * rum(i * .7 + q, 4) * u]; }, 16, T.length - 1, { chiusa: true }); M.vernice(PIOMBO2, .30, .5); gir(S, 0); nuda(M); gir(F, 1); const faccia = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(i => { const a = i / 16 * 6.28318 + .19635, c = Math.cos(a), s = Math.sin(a), r = .118 * (1 + .09 * rum(i * .9 + q * 3, 4.2)); return [.99 + Math.sign(c) * Math.abs(c) ** .34 * r, .67 + Math.sign(s) * Math.abs(s) ** .34 * r * .95, z + .222 + .010 * rum(i * .7 + q, 4)]; }), mz = [.985, .675, z + .212]; for (let i = 0; i < 16; i++) M.poli([mz, faccia[i], faccia[(i + 1) % 16]], [0, 0, 1]); scuro(M, .4); for (const d of [-.055, .075]) M.scatola([.99, .67, z + d], [.138, .134, .012], .004); });
  M.ferro(.35, [.17, .165, .155]); catenella(M, [[.86, .57, z + .08], [.62, .47, z + .12], [.36, .55, z + .12]], .013); M.tubo([[-.55, .60, z + .10], [-.55, .52, z + .10]], .010, 5); anello(M, [-.55, .485, z + .10], .045, .012);
  M.ferro(.12, [.42, .30, .12], .38); M.tornio([[.052, .005], [.075, 0], [.070, .06], [.058, .12], [.030, .145], [.0003, .15]], 12, [-.55, .305, z + .10], [0, 1, 0]);
}

// ------------------------------------------------------------------ blindature: due file di piastre sui fianchi con la feritoia in mezzo, portiere rinforzate
const xF = z => curvaPunti([[-2.72, -.150], [-2.42, -.046], [-1.8, -.008], [-.95, 0], [-.10, -.008], [.53, -.046], [.74, -.16]], z), corazza = (z, y) => [curvaPunti([[.95, .906], [1.30, .893], [1.55, .839], [1.80, .760], [1.85, .742]], y) + xF(z) + .004 * rum(z * 3 + y, y * 4), y, z], sopraRuota = z => { const q = (z - ZP) / .765; return Math.abs(q) < 1 ? .62 + .765 * Math.sqrt(1 - q * q) + .018 : 0; }, terra = () => 1.0;
function blindature(M) {
  M.due(q => { const sin = q > 0;
    // vetri oscurati dietro le feritoie, con le sbarre
    vetroNero(M); uv(M, 4.70, 6.95, .28, .70, 6, 1, { alza: .004 }); scuro(M); for (let k = 0; k < 16; k++) { const z = mix(-.70, -2.28, k / 15); M.tubo([V.add(corazza(z, 1.50), [-.012, 0, 0]), V.add(corazza(z, 1.65), [-.016, 0, 0])], .010, 4, { aperto: true }); }
    const pia = (z0, z1, y0, y1, C, al, S, op = {}) => { M.vernice(C, op.rug ?? -.03, .55); lamiera(M, (s, w) => { const z = mix(z0, z1, s); return corazza(z, mix(Math.max(num(y0, z), y0 === terra ? sopraRuota(z) : 0), num(y1, z), w)); }, S, y0 === terra ? 3 : 2, .012, { filo: true, alza: al, dadi: orlo(op.n || 3, op.m ?? 0, .08, .12), rd: .017, quadri: true }); };
    if (sin) { pia(-.62, -1.22, terra, 1.53, VERDE, .020, 5); pia(-1.14, -1.90, terra, 1.53, VERDE2, .006, 7, { rug: .10 }); pia(-1.80, -2.40, terra, 1.53, VERDE, .020, 5); pia(-.64, -1.52, 1.615, 1.835, VERDE2, .010, 4); pia(-1.44, -2.32, 1.615, 1.83, PIOMBO, .020, 4); }
    else { pia(-.62, -1.42, terra, 1.53, VERDE2, .006, 7); pia(-1.32, -2.08, terra, 1.53, VERDE, .020, 7); pia(-1.98, -2.40, terra, 1.53, PIOMBO, .008, 4, { n: 2, rug: .06 }); pia(-.64, -1.20, 1.615, 1.835, VERDE, .020, 4); pia(-1.12, -2.32, 1.615, 1.83, VERDE2, .008, 5, { n: 4, rug: .13 }); }
    // portiera: piastra verde grande e una toppa sopra; davanti la piastra della cerniera
    pia(.46, -.55, 1.0, 1.285, VERDE, .006, 5, { n: 4, rug: sin ? .06 : -.02 }); if (sin) { M.vernice(CREMA, .14, .55); lamiera(M, (s, w) => corazza(mix(.02, -.40, s), mix(1.035, 1.245, w)), 3, 2, .008, { filo: true, alza: .020, dadi: orlo(2, 0, .10, .13), rd: .015, quadri: true }); }
    M.vernice(PIOMBO, .12, .55); lamiera(M, (s, w) => bassa(mix(2.12, 2.92, s), mix(.99, 1.27, w)), 3, 2, .010, { filo: true, alza: .008, dadi: orlo(2, 0, .12, .12), rd: .016, quadri: true });
    // finestrino: a sinistra mezza piastra con l'intaglio per il gomito, a destra saracinesca con la feritoia
    M.vernice(VERDE2, sin ? -.02 : .08, .55); if (sin) lamiera(M, (s, w) => serra(mix(3.05, 4.46, s), mix(.02, .40 - .13 * Math.exp(-(((s - .56) / .17) ** 2)), w)), 8, 2, .010, { filo: true, alza: .012, sotto: true, dadi: [[.05, .15], [.5, .15], [.95, .15], [.05, .85], [.95, .85]], rd: .015 });
    else { for (const [a, b] of [[.02, .46], [.64, .97]]) lamiera(M, (s, w) => serra(mix(3.05, 4.46, s), mix(a, b, w)), 5, 2, .010, { filo: true, alza: .012, sotto: true, dadi: orlo(3, 0, .06, .14), rd: .015 }); scuro(M); for (let k = 0; k < 6; k++) M.tubo([.42, .68].map(v => serra(mix(3.25, 4.28, k / 5), v)), .009, 4, { aperto: true }); }
    // cerniere e maniglia
    scuro(M, .3); for (const y of [1.06, 1.24]) M.tubo([V.add(corazza(.50, y - .035), [.012, 0, 0]), V.add(corazza(.50, y + .035), [.012, 0, 0])], .014, 6); M.cromo(.3); M.tubo(morbida([corazza(-.42, 1.262), V.add(corazza(-.43, 1.262), [.055, 0, 0]), V.add(corazza(-.53, 1.262), [.055, 0, 0]), corazza(-.54, 1.262)], 2), .010, 5); });
  // tacche dei muri sfondati sulla toppa chiara; dall'altra parte il segno del padrone, una spirale dipinta a mano
  M.vernice(NERO, .1, .7); for (let k = 0; k < 9; k++) { const g = Math.floor(k / 5), z = -.055 - (k % 5) * .030 - g * .185; if (k % 5 === 4) cassa6(M, V.add(corazza(z + .075, 1.14), [.030, 0, 0]), [.0015, .005, .075], ruota(.45, 0, 0)); else cassa6(M, V.add(corazza(z, 1.14), [.030, 0, 0]), [.0015, .045, .005], ruota(.06 * Math.sin(k * 5), 0, 0)); }
  M.vernice(CREMA, .16, .65); M.griglia((i, j) => { const t = i / 30, a = t * 9.6 - 2.2, r = .118 * (1 - t * .80) + (j ? 1 : -1) * (.0105 - .005 * t) * (.85 + .3 * rum(i * .8, 2)) + (i < 1 ? .012 * j : 0), p = corazza(-.02 + r * Math.cos(a), 1.142 + r * Math.sin(a)); return [-p[0] - .0195, p[1], p[2]]; }, 30, 1, { gira: true });
  // griglia davanti al parabrezza, solo dalla parte del passeggero
  scuro(M); for (let k = 0; k < 4; k++) { const u = mix(.35, 1.85, k / 3); M.tubo([.05, .35, .65, .95].map(v => { const a = serra(u, v); return [-a[0], a[1], a[2] + .035]; }), .0065, 4); } for (const v of [.36, .68]) M.tubo(tratti(5).map(t => { const a = serra(mix(.12, 1.95, t), v); return [-a[0], a[1], a[2] + .040]; }), .0065, 4);
}

// ------------------------------------------------------------------ scarichi: tre tubi per parte escono dal cofano, corrono sotto la portiera e si alzano davanti al parafango dietro
const TUBI = [[[.50, 1.12, 1.30], [.70, 1.155, 1.27], [.90, 1.125, 1.10], [.985, 1.02, .88], [.985, .950, .66], [.985, .945, -.22], [1.0, 1.0, -.40], [1.045, 1.18, -.54], [1.085, 1.36, -.63]], [[.52, 1.11, 1.13], [.70, 1.135, 1.10], [.90, 1.07, .95], [.985, .93, .77], [.985, .850, .56], [.985, .845, -.36], [1.0, .90, -.55], [1.05, 1.07, -.70], [1.095, 1.24, -.79]], [[.54, 1.09, .96], [.71, 1.105, .93], [.90, 1.0, .80], [.985, .85, .64], [.985, .750, .46], [.985, .745, -.50], [1.0, .80, -.70], [1.055, .96, -.85], [1.105, 1.12, -.94]]];
function scarichi(M) {
  M.due(q => { TUBI.forEach((T, k) => { const c = morbida(T, 3), n = c.length; M.ferro(.42 + .10 * k, [.27, .23, .19], .5); M.tubo(c.slice(0, n - 7), .044, 7, { aperto: true }); M.caldo([.32, .26, .21]); M.tubo(c.slice(n - 8), t => .044 + .009 * sm(.55, 1, t), 8, { aperto: true }); buio(M); M.tornio([[.050, 0], [.040, -.03], [.0003, -.035]], 7, c[n - 1], V.n(V.sub(c[n - 1], c[n - 2]))); scuro(M, .35); M.tornio([[.068, -.010], [.068, .006], [.044, .012]], 9, [largC(T[0][2]) + .008, 1.125 - .02 * k, T[0][2] - .012], V.n([1, .12, 0])); });
    // staffe, pedana, scalino forato
    scuro(M, .5); for (const z of [.40, -.18]) { cassa6(M, [1.032, .845, z], [.006, .155, .022]); for (const y of [.71, .985]) cassa6(M, [.945, y, z], [.092, .008, .020]); } M.vernice(PIOMBO2, .10, .6); trave(M, [.87, .80, 0, -.80, -.93].map(z => [.955, .655, z]), .115, .014); trave(M, [.87, 0, -.93].map(z => [1.066, .672, z]), .006, .022); M.vernice(q > 0 ? VERDE : PIOMBO, .3, .6); cassa6(M, [.965, 1.0, .10], [.085, .007, .20]); nuda(M); for (let k = 0; k < 4; k++) cassa6(M, [.965, 1.010, -.04 + k * .095], [.066, .004, .012]); });
}

// ------------------------------------------------------------------ coda: portellone corazzato, ruota di scorta con lo spuntone, scaletta, rampino, catene, torri delle molle
const coda = (x, y, o = 0) => [x, y, -2.80 + .085 * (x / .69) ** 2 + (y > CINT ? (y - CINT) * .304 : 0) - o];
function retro(M) {
  const pia = (x0, x1, y0, y1, C, al, S, T, d, rug = -.02) => { M.vernice(C, rug, .55); lamiera(M, (s, w) => coda(mix(x1, x0, s), mix(y0, y1, w)), S, T, .012, { filo: true, alza: al, dadi: d, rd: .018, quadri: true }); };
  pia(-.62, .62, .80, 1.275, PIOMBO, .030, 6, 2, orlo(4, 1, .06, .12)); pia(-.53, .53, 1.335, 1.545, VERDE, .016, 5, 1, orlo(4, 0, .06, .18), .12); pia(-.52, .52, 1.635, 1.825, VERDE2, .016, 5, 1, orlo(4, 0, .06, .20)); pia(.10, .60, .86, 1.12, PIOMBO2, .043, 2, 1, orlo(2, 0, .10, .16)); vetroNero(M); M.griglia((i, j) => coda(mix(.50, -.50, i / 5), mix(1.53, 1.65, j), .004), 5, 1); scuro(M); for (let k = 0; k < 9; k++) { const x = mix(-.46, .46, k / 8); M.tubo([coda(x, 1.51, .014), coda(x, 1.67, .014)], .010, 4, { aperto: true }); }
  // trave dietro, gancio e grilli, fanali sulla trave
  const X = [-.85, -.70, 0, .70, .85]; M.vernice(PIOMBO2, .10, .55); trave(M, X.map(x => [x, .70, -2.93]), .050, .012); trave(M, X.map(x => [x, .70, -2.975]), .010, .085); M.due(() => { M.scatola([.862, .70, -2.92], [.012, .092, .070], .004); M.scatola([.39, .74, -2.90], [.05, .07, .05], .008); }); M.ferro(.35, [.17, .165, .155]); M.scatola([0, .70, -2.99], [.085, .075, .014], .005); M.tubo(morbida([[0, .70, -2.98], [0, .70, -3.10], [0, .665, -3.17], [0, .60, -3.165], [0, .575, -3.10], [0, .595, -3.06]], 2), t => .030 - .012 * t, 6); for (const [x, y] of [[.06, .05], [-.06, .05], [.06, -.05], [-.06, -.05]]) dado(M, [x, .70 + y, -3.004], [0, 0, -1], .015);
  M.due(() => anello(M, [.55, .625, -3.0], .045, .013, 7)); catenella(M, [[.55, .59, -3.01], [.30, .49, -3.03], [0, .53, -3.12], [-.30, .47, -3.03], [-.55, .59, -3.01]], .0135);
  scuro(M, .35); M.scatola([.735, .855, -2.955], [.082, .078, .040], .010); M.scatola([-.735, .845, -2.955], [.092, .066, .040], .010); M.mat([.26, .010, .007], .20, .1, 0, TIPO.STOP); M.tornio([[.064, 0], [.062, .016], [.038, .030], [.0003, .034]], 14, [.735, .855, -2.993], [0, 0, -1]); M.scatola([-.735, .845, -2.995], [.074, .048, .010], .006); scuro(M, .35); for (const k of [-1, 1]) { M.tubo([[.735 + k * .032, .775, -3.0], [.735 + k * .032, .855, -3.036], [.735 + k * .032, .935, -3.0]], .006, 4); M.tubo([[-.735 + k * .04, .775, -3.0], [-.735 + k * .04, .845, -3.024], [-.735 + k * .04, .915, -3.0]], .006, 4); }
  // torri delle molle: scatola, tre puntoni e montante fino alla trave
  M.due(() => { scuro(M, .4); M.scatola([.93, 1.555, -2.30], [.060, .040, .055], .010); for (const [p, r] of [[[.79, 1.40, -2.02], .022], [[.78, 1.33, -2.52], .022], [[.65, 2.10, -2.22], .018]]) asta(M, [.91, 1.555, -2.30], p, r, 6); M.tubo(morbida([[.90, 1.54, -2.33], [.87, 1.30, -2.62], [.83, .95, -2.85], [.82, .74, -2.92]], 3), .024, 6); });
  // ruota di scorta: braccio, piatto e spuntone che la infilza
  M.ferro(.4, [.14, .135, .13]); const S = [-.27, 1.20]; for (const y of [.94, 1.46]) { trave(M, [[-.70, y, -2.80], [-.60, y, -2.875], [S[0], S[1] + (y - 1.20) * .4, -2.885]], .020, .028); M.tubo([[-.705, y - .06, -2.80], [-.705, y + .06, -2.80]], .022, 6); } M.tornio([[.11, 0], [.11, .03], [.0003, .03]], 12, [S[0], S[1], -2.895], [0, 0, -1]); nuda(M); M.tornio([[.115, 0], [.115, .014], [.060, .020], [.060, .055], [.056, .062], [.048, .20], [.030, .36], [.004, .50], [.0003, .502]], 11, [S[0], S[1], -3.125], [0, 0, -1]); scuro(M, .3); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28318; dado(M, [S[0] + .088 * Math.cos(a), S[1] + .088 * Math.sin(a), -3.139], [0, 0, -1], .016); }
  // scaletta di tondino a sinistra
  M.ferro(.4, [.16, .15, .14]); for (const x of [.39, .63]) M.tubo(morbida([coda(x, .84, .03), coda(x, .88, .11), coda(x, 1.30, .11), coda(x, 1.80, .11), coda(x, 2.02, .09), [x, 2.12, -2.48]], 2), .015, 5); for (let k = 0; k < 6; k++) { const y = .95 + k * .19; asta(M, coda(.39, y, .11), coda(.63, y, .11), .012, 5); }
  // rampino a quattro marre appeso al portapacchi con la sua catena
  const g = [.17, 1.66, -2.83]; nuda(M); M.tubo([V.add(g, [0, -.17, 0]), V.add(g, [0, .24, 0])], t => .026 - .008 * t, 7); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28318 + .5, d = (r, y) => V.add(g, [Math.cos(a) * r, y, Math.sin(a) * r * .60]); M.tubo(morbida([d(0, -.15), d(.07, -.20), d(.15, -.14), d(.175, .0)], 2), t => .020 * (1.12 - t), 5); } anello(M, V.add(g, [0, .275, 0]), .036, .010); M.ferro(.35, [.17, .165, .155]); catenella(M, [V.add(g, [0, .31, .02]), [.17, 2.05, -2.63], [.17, 2.13, -2.47]], .012); catenella(M, [[.17, 2.12, -2.49], [.04, 1.97, -2.67], [-.14, 1.93, -2.69], [-.32, 2.0, -2.65], [-.42, 2.12, -2.49]], .012);
}

// ------------------------------------------------------------------ portapacchi: tubi, casse, telone legato, taniche, fari
const Y0 = 2.135;
function tanichetta(M, c, rot, col) { M.con(c, rot, 1, () => { M.vernice(col, .22, .5); const S = [[-.20, .80], [-.185, .97], [-.13, 1], [.13, 1], [.175, .97], [.20, .72]]; M.griglia((i, j) => { const a = i / 12 * 6.28318 + .2618, x = Math.cos(a), z = Math.sin(a), [y, k] = S[j]; return [Math.sign(x) * Math.abs(x) ** .30 * .080 * k, y - (j > 3 && z < 0 ? .02 : 0), Math.sign(z) * Math.abs(z) ** .30 * .165 * k]; }, 12, 5, { chiusa: true, gira: true }); M.poli([[-.055, .2, -.12], [.055, .2, -.12], [.055, .2, .12], [-.055, .2, .12]], [0, 1, 0]); for (const g of [1, -1]) for (const h of [1, -1]) M.tubo([[.080 * h, -.12, -.10 * g], [.085 * h, 0, 0], [.080 * h, .12, .10 * g]], .009, 3, { aperto: true }); for (const x of [-.04, 0, .04]) M.tubo([[x, .185, -.075], [x, .228, -.055], [x, .228, .055], [x, .185, .075]], .008, 4, { aperto: true }); M.gomma(.04); M.tornio([[.026, 0], [.028, .028], [.0003, .03]], 7, [0, .195, .125], [0, 1, 0]); }); }
function portapacchi(M) {
  scuro(M, .4); const giro = morbida([[0, Y0, .36], [.52, Y0, .35], [.64, Y0, .22], [.655, Y0, -1.0], [.64, Y0, -2.34], [.52, Y0, -2.46], [0, Y0, -2.47]], 3); M.due(() => { M.tubo(giro, .019, 5, { aperto: true }); M.tubo([[.655, Y0 + .11, -.30], [.655, Y0 + .11, -1.0], [.64, Y0 + .11, -2.30]], .014, 5); for (const z of [-.30, -.95, -1.62, -2.30]) M.tubo([[.655, Y0 + .01, z], [.655, Y0 + .11, z]], .011, 4, { aperto: true }); for (const z of [.12, -.70, -1.50, -2.22]) { const p = pT(uDi(z, pT)); M.tubo([[p[0] + .012, GRONDA - .01, z], [p[0] + .008, GRONDA + .05, z], [.64, Y0, z]], .015, 5); } }); for (let k = 0; k < 8; k++) cassa6(M, [0, Y0 - .006, .18 - k * .355], [.632, .007, .026]);
  const b = Y0 + .012;
  // cassa di ferro a destra, cassa di legno a sinistra
  M.vernice(VERDE, .20, .55); M.scatola([-.235, b + .135, -2.10], [.24, .135, .21], .010); M.vernice(VERDE2, .22, .55); M.scatola([-.235, b + .285, -2.10], [.250, .022, .22], .008); scuro(M, .3); for (const x of [-.375, -.095]) { cassa6(M, [x, b + .25, -2.323], [.022, .040, .008]); dado(M, [x, b + .235, -2.331], [0, 0, -1], .012); } M.tubo([[-.315, b + .14, -2.312], [-.305, b + .13, -2.35], [-.165, b + .13, -2.35], [-.155, b + .14, -2.312]], .009, 5); for (const x of [-.455, -.015]) cassa6(M, [x, b + .13, -2.10], [.006, .125, .215]);
  const o = [.25, b + .165, -2.06], lx = .20; M.stoffa([.05, .034, .02]); cassa6(M, o, [lx - .013, .150, .235]); for (let k = 0; k < 4; k++) { const y = o[1] - .125 + k * .083; asse(M, k); cassa6(M, [o[0], y, o[2] - .242], [lx, .036, .009], ruota(0, 0, .012 * Math.sin(k * 3))); asse(M, k + 5); cassa6(M, [o[0] + lx - .005, y, o[2]], [.009, .036, .235]); asse(M, k + 9); cassa6(M, [o[0], y, o[2] + .242], [lx, .036, .009]); asse(M, k + 13); cassa6(M, [o[0] - .15 + k * .10, o[1] + .158, o[2]], [.046, .010, .250], ruota(0, .01 * Math.sin(k * 5), 0)); } asse(M, 3); for (const x of [-.165, .165]) cassa6(M, [o[0] + x, o[1], o[2] - .256], [.026, .160, .008]);
  // telone cerato sopra un carico: le corde lo stringono e lui fa le pieghe
  const corda = w => [.20, .50, .79].reduce((s, a) => s + Math.exp(-(((w - a) / .035) ** 2)), 0), tel = (s, w) => { const x = mix(-1, 1, s), z = mix(-1.76, -.72, w), bx = Math.pow(Math.max(0, 1 - Math.abs(x) ** 5), .5), bz = Math.pow(Math.max(0, 1 - Math.abs(w * 2 - 1) ** 7), .5), gob = .25 + .10 * rum(x * 2.1 + 3, z * 2.8) + .07 * Math.exp(-(((x - .35) / .3) ** 2 + ((z + 1.35) / .25) ** 2)) - .030 * corda(w), p = .016 * Math.sin(z * 31 + x * 5 + 3 * rum(x * 2, z * 3)) * (1 - bx * .7) + .012 * rum(x * 7, z * 9); return [x * (.585 - .012 * corda(w)) * (1 + .035 * Math.sin(z * 17)), b - .01 + gob * bx * bz + p, z + .018 * Math.sin(x * 13)]; };
  M.stoffa(TELA, .92); const sx = [0, .015, .05, .11, .20, .34, .50, .66, .80, .89, .95, .985, 1], sz = [0, .03, .09, .15, .20, .26, .36, .44, .50, .57, .67, .74, .79, .85, .92, .97, 1]; M.griglia((i, j) => tel(sx[i], sz[j]), sx.length - 1, sz.length - 1, { gira: true, colore: (i, j) => V.per(TELA, .92 + .55 * rum(sx[i] * 5, sz[j] * 6) - .22 * Math.min(1, corda(sz[j]))) }); M.stoffa([.40, .33, .22], .95); for (const w of [.20, .50, .79]) M.tubo(sx.map(s => V.add(tel(s, w), [0, .006, 0])), .008, 3, { aperto: true }); M.tubo([.03, .15, .36, .57, .74, .92].map(w => V.add(tel(.5 + .05 * Math.sin(w * 7), w), [0, .012, 0])), .008, 3, { aperto: true });
  // telo arrotolato davanti, taniche in fila, badile di fianco
  M.stoffa([.15, .15, .115], .95); const ro = [[.0003, -.54], [.045, -.555], [.082, -.54], [.092, -.44], [.074, -.31], [.094, -.16], [.088, 0], [.095, .15], [.072, .29], [.092, .42], [.084, .55], [.040, .565], [.0003, .545]]; M.griglia((i, j) => { const a = i / 10 * 6.28318, [r0, x] = ro[j], k = r0 * (1 + .13 * rum(i % 10 * 1.7, j * 1.3)); return [x + .02 * Math.sin(a * 2 + j), b + .085 + Math.cos(a) * k * .93, .16 + Math.sin(a) * k]; }, 10, 12, { chiusa: true, colore: (i, j) => V.per([.15, .15, .115], .9 + .5 * rum(i % 10 * 1.3, j * .9)) }); M.gomma(.03, .7); for (const x of [-.31, .29]) M.tornio([[.083, -.018], [.084, .018]], 10, [x, b + .083, .16], [1, 0, 0]);
  tanichetta(M, [.50, b + .20, -.36], ruota(0, .03, .03), ROSSO); tanichetta(M, [.32, b + .20, -.35], ruota(0, -.04, 0), VERDE); tanichetta(M, [.14, b + .20, -.36], ruota(0, .02, -.02), CREMA); M.gomma(.03, .8); M.tubo([[.595, b + .02, -.36], [.60, b + .27, -.36], [.58, b + .285, -.36], [.05, b + .285, -.36], [.04, b + .27, -.36], [.04, b + .02, -.36]], .010, 4);
  asse(M, 2); M.tubo([[-.69, Y0 + .08, -.10], [-.692, Y0 + .075, -1.15]], .015, 6); M.ferro(.30, [.13, .125, .12]); lamiera(M, (s, w) => [-.700 - .030 * (1 - (2 * w - 1) ** 2), Y0 + .075 + (w - .5) * .205 * Math.sqrt(1 - Math.max(0, (s - .35) / .67) ** 2.2), mix(-1.12, -1.43, s)], [0, .3, .6, .8, .92, 1], 4, .005, { sotto: true, filo: true });
  // due fari sul bordo davanti, uno più piccolo dell'altro
  for (const [x, r] of [[.40, .092], [-.36, .075]]) { M.faro([x, Y0 + .035 + r, .40], [0, -.03, 1], r, { guscio: x > 0 ? PIOMBO2 : ROSSO }); scuro(M); M.tubo([[x, Y0, .355], [x, Y0 + .06, .355]], .012, 5); }
  // antenna con lo straccio
  M.gomma(.02, .5); M.tubo([[-.64, Y0, -2.34], [-.66, 2.75, -2.40], [-.71, 3.30, -2.52]], t => .007 * (1 - t * .7), 4); M.stoffa([.34, .055, .035], .95); M.griglia((i, j) => [-.70 - .012 * Math.sin(i * 1.9 + j), 3.20 - j * .045 - .02 * i * i / 9 - .012 * Math.sin(i * 1.3), -2.50 - i * .062 + (i === 4 ? .02 * (j % 2) : 0)], 4, 3, {});
}

// ------------------------------------------------------------------ interni: plancia di lamiera, cruscotto, sedile, leve, tubi, paratia
function interni(M) {
  const X = (c = [.035, .03, .026], ru = .9) => M.mat(c, ru, 0, .12, TIPO.GOMMA);
  X(); M.poli([[-.79, .645, .78], [.79, .645, .78], [.79, .645, -.66], [-.79, .645, -.66]], [0, 1, 0]); M.poli([[-.74, .60, .79], [.74, .60, .79], [.72, 1.31, .79], [-.72, 1.31, .79]], [0, 0, -1]);
  // paratia dietro i sedili
  M.vernice(PIOMBO, .2, .7); M.poli([[-.82, .64, -.66], [.82, .64, -.66], [.83, 1.30, -.66], [.69, 1.87, -.66], [-.69, 1.87, -.66], [-.83, 1.30, -.66]], [0, 0, 1]); scuro(M); for (const x of [-.55, 0, .55]) cassa6(M, [x, 1.25, -.645], [.03, .58, .012]);
  // plancia: lamiera verde con il bordo piegato, cuoio crepato sopra; cassetta degli strumenti davanti al guidatore
  const pr = [[.86, 1.315], [.70, 1.322], [.555, 1.315], [.515, 1.29], [.510, 1.20], [.52, 1.10], [.58, 1.06], [.70, 1.05]], pl = (a, b, n) => M.griglia((i, j) => { const x = mix(-.735, .735, i / 10), [z, y] = pr[a + j]; return [x * (z > .75 ? .86 : 1), y, z - .06 * (x / .735) ** 2]; }, 10, b - a); X([.060, .040, .026], .8); pl(0, 3); M.vernice([.115, .135, .075], .16, .5); pl(3, 7);
  M.vernice(PIOMBO, .2, .6); const c = [.37, 1.378]; M.griglia((i, j) => { const q = [[-.185, -.085], [-.185, .070], [-.16, .098], [.16, .098], [.185, .070], [.185, -.085]][i], z = [.585, .505, .50, .515][j], k = [1.02, 1.02, .97, .93][j]; return [c[0] + q[0] * k, c[1] + q[1] * k, z]; }, 5, 3); buio(M); M.poli([[c[0] - .18, c[1] - .085, .575], [c[0] + .18, c[1] - .085, .575], [c[0] + .18, c[1] + .095, .575], [c[0] - .18, c[1] + .095, .575]], [0, 0, -1]);
  // interruttori, bottone rosso, maniglia del passeggero
  M.ferro(.25, [.24, .23, .22]); M.scatola([-.02, 1.235, .500], [.13, .045, .010], .004); M.cromo(.2); for (let k = 0; k < 5; k++) M.tubo([[.07 - k * .045, 1.235, .490], [.07 - k * .045, 1.235 + (k % 2 ? .016 : -.014), .462]], .005, 4); M.vernice(ROSSO, .1, .4); cassa6(M, [-.115, 1.250, .482], [.014, .018, .012]); scuro(M, .2); M.tubo(morbida([[-.62, 1.20, .47], [-.60, 1.21, .42], [-.34, 1.21, .42], [-.32, 1.20, .48]], 2), .012, 5);
  // sedile del guidatore; il passeggero sta su una cassa con la coperta. Leve e pedali
  sedile(M, [.37, .93, -.14], [.095, .062, .040], .84); X(); cassa6(M, [.37, .75, -.12], [.20, .11, .22]); asse(M, 4); cassa6(M, [-.37, .80, -.20], [.21, .155, .24]); M.stoffa([.17, .055, .040]); M.scatola([-.37, .975, -.19], [.225, .024, .25], .018); M.stoffa([.10, .09, .065]); M.scatola([-.37, 1.23, -.53], [.21, .23, .05], .04, ruota(-.16, 0, 0));
  M.ferro(.3, [.2, .19, .18]); M.tubo(morbida([[.02, .66, .22], [.03, .92, .20], [.05, 1.12, .12]], 2), .010, 5); M.tubo([[-.07, .66, .20], [-.075, .95, .15]], .009, 5); M.vernice(ROSSO, .1, .35); M.tornio([[.0003, -.03], [.024, -.018], [.028, 0], [.022, .02], [.0003, .028]], 8, [.052, 1.145, .11], [0, 1, 0]); M.gomma(.03, .5); cassa6(M, [-.075, .965, .147], [.016, .03, .016]); scuro(M); for (const x of [.27, .38, .50]) { M.tubo([[x, .80, .62], [x, .68, .74]], .008, 4); cassa6(M, [x, .80, .61], [.028, .040, .008], ruota(.5, 0, 0)); }
  // tubi di rinforzo lungo i montanti e sopra il parabrezza, pannelli delle portiere, campanella appesa
  M.due(() => { M.ferro(.3, [.16, .15, .145]); M.tubo(morbida([[.655, .98, .70], [.655, 1.28, .675], [.548, 1.795, .375], [.575, 1.845, .12], [.60, 1.83, -.55], [.74, 1.28, -.60], [.77, .66, -.61]], 2), .018, 5); X([.075, .055, .038], .8); M.griglia((i, j) => { const z = mix(.52, -.62, i / 4), y = mix(.68, 1.285, j / 3); return [.80 + xF(z) - .015 * (j === 3 ? 1 : 0), y, z]; }, 4, 3, { gira: true }); }); M.ferro(.3, [.16, .15, .145]); M.tubo([[-.55, 1.835, .20], [0, 1.865, .22], [.55, 1.835, .20]], .017, 6);
  M.stoffa([.05, .04, .03]); M.tubo([[-.10, 1.86, .47], [-.10, 1.795, .47]], .003, 3); M.vernice([.34, .23, .06], .2, .3); M.tornio([[.022, 0], [.027, .002], [.020, .035], [.010, .046], [.0003, .047]], 9, [-.10, 1.75, .47], [0, 1, 0]);
}

export default {
  id: 'ariete', nome: 'Ariete',
  P: {
    massa: 4300, inerzia: [12400, 12700, 2600], baricentro: [0, .74, .10], aereo: { cxA: 3.5 },
    assi: [
      { z: ZA, x: .92, r: RW, largo: .20, inerzia: 11, sterza: 1, trazione: .4, freno: 5450, molla: 78000, compr: 6200, estens: 10800, barra: 40000, finecorsa: 640000, aderenza: 1, attacco: 1.0, su: .20, giu: .20 },
      { z: ZP, x: .92, r: RW, largo: .20, inerzia: 11, trazione: .6, freno: 2950, molla: 72000, compr: 5800, estens: 10000, barra: 18000, finecorsa: 640000, aderenza: 1.05, attacco: 1.0, su: .20, giu: .20 }],
    ruota: { rilassamento: .34, sensibilitaCarico: .09 },
    motore: { coppia: [[600, 930], [1000, 1180], [1600, 1360], [2200, 1400], [2800, 1380], [3400, 1290], [4000, 1140], [4500, 960], [5000, 740], [5300, 520]], minimo: 680, limite: 5000, inerzia: .75, attrito: [42, .036] },
    cambio: { rapporti: [2.2, 1.4, 1.0], retro: -2.2, finale: 4.6, rendimento: .86, tempoCambiata: .36, attesaMinima: .9, salita: [2100, 4500], scalata: [1150, 2850], convertitore: { capacita: .021, moltiplica: 1.75, blocco: 14 }, differenziale: { precarico: 230, rigidezza: 150, massimo: 2300 } },
    freni: { stazionamento: 1900, accompagna: 700 }, sterzo: { angoloMax: 34, margine: 1.12, andata: 3.1, andataVeloce: 2.1, ritorno: 4.8, autoallineamento: .62 },
    aiuto: { imbardata: 23000, tagliaGas: .62, slipMax: 2.6, massimo: 29000 },
    gusci: [ // cassa con parafanghi, pedane e ruota di scorta; cabina con il carico; testa col paraurti; corna senza le punte
      [[.45, .62, 2.25], [1.15, .66, 1.05], [1.15, .66, -.95], [.82, .62, -2.98], [1.15, 1.0, 2.2], [1.15, 1.0, -2.15], [1.14, 1.2, 1.75], [1.14, 1.2, -1.75], [.84, 1.34, 2.05], [.33, 1.46, 1.85], [.88, 1.5, -.6], [.86, 1.5, -2.35], [.58, .78, -3.15], [.3, 1.62, -3.15]],
      [[.84, 1.28, .88], [.86, 1.28, -2.55], [.62, 1.93, .68], [.70, 1.88, -.5], [.66, 1.88, -2.55], [.64, 2.16, .36], [.64, 2.24, -2.34], [.52, 2.46, -.3], [.44, 2.46, -2.32]],
      [[.42, .62, 2.1], [.40, 1.36, 2.1], [.48, 1.38, 2.45], [.30, 1.46, 2.55], [.47, 1.22, 2.78], [.24, 1.25, 2.98], [.36, .95, 2.95], [.28, .78, 3.13], [.27, .55, 3.02], [1.13, .55, 2.46], [1.13, .55, 2.80], [1.13, .79, 2.46], [1.13, .79, 2.80]],
      [[.95, 1.24, 2.58], [.92, 1.72, 2.60], [1.08, 1.98, 2.36], [1.31, 2.06, 2.05], [1.48, 1.92, 1.74], [1.56, 1.70, 1.62], [1.56, 1.24, 1.62], [1.36, 1.10, 1.98], [1.0, 1.24, 1.52]]],
  },
  corpo() { const M = new Modello(); telaio(M); scocca(M); parafanghi(M); cofano(M); motore(M); testaM(M); corna(M); paraurti(M); blindature(M); scarichi(M); retro(M); portapacchi(M); interni(M); return M.fine(); },
  vetri() { const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0); M.due(() => uv(M, 0, 2, .06, .965, 8, 4, { alza: -.004 })); return M.fine(); },
  ruote: [() => ruotaMezzo({ r: RW, b: .20, cerchio: .275, disegno: 'blocchi', n: 16, vernice: VERDE, ruggine: .16, fori: 8, dentro: .45, anello: true, dadi: 8, seg: 36 })],
  mozzi: [0, 1].map(k => () => { const M = new Modello(); M.ferro(.35, [.15, .145, .14]); M.tornio([[.055, -.20], [.075, -.19], [.075, -.13], [.185, -.125], [.192, -.11], [.178, -.10], [.178, -.07], [.190, -.065], [.190, -.045], [.176, -.04], [.176, -.01], [.150, .015], [.0003, .02]], 20, [0, 0, 0], [1, 0, 0]); if (!k) { M.scatola([-.15, 0, 0], [.035, .15, .045], .012); M.tubo([[-.16, -.03, .02], [-.17, -.05, .17]], .020, 6); } return M.fine(); }),
  sosp: [
    { t: 'ponte', asse: 0, r: .055, diff: .16, x: -.30, dentro: .16 }, { t: 'ponte', asse: 1, r: .062, diff: .19, dentro: .16 },
    { t: 'coil', asse: 0, su: [.55, 1.285, 1.66], giu: [-.36, .06, 0], r: .036, molla: .072, giri: 7, filo: .011, col: [.50, .36, .06], colMolla: [.42, .06, .025] },
    { t: 'braccio', asse: 0, su: [.43, .66, .70], giu: [-.44, -.04, -.04], r: .028, scatolato: 1.5 },
    { t: 'coil', asse: 1, su: [.94, 1.52, -2.30], giu: [-.02, -.03, -.67], r: .040, molla: .080, giri: 9, filo: .012, col: [.50, .36, .06], colMolla: [.42, .06, .025] },
    { t: 'braccio', asse: 1, su: [.45, .66, -.62], giu: [-.30, -.06, .02], r: .034, scatolato: 1.6 }, { t: 'braccio', asse: 1, su: [-.27, -.02, 0], giu: [-.25, -.04, -.67], r: .030, suRuota: true }, { t: 'braccio', asse: 1, su: [-.25, -.04, -.67], giu: [.02, -.04, -.67], r: .026, suRuota: true },
  ],
  scorte: [{ p: [-.27, 1.20, -3.075], rot: [0, Math.PI / 2, 0], asse: 0, s: .9 }],
  volante: { p: [.37, 1.34, .43], inc: .42, s: 1.05 }, strumenti: { p: [.37, 1.382, .562], inc: -.12, s: 1.08, max: 200, giri: 6 }, tergi: { x: [.36, .36], y: 1.33, r: .36, z: .3 },
  cintura: 1.38, basso: [.82, .46],
  vista: { dist: 7.8, alt: 2.9, mira: 1.15, dentro: [.37, 1.62, -.02], inc: .075, siede: { piedi: [.93, .62], schiena: .20 } },
  ombra: [.72, 2.5],
  fiamme: TUBI.map((T, k) => ({ p: T[8], d: [.20, .80 - .04 * k, -.42], r: .055, l: .55 - .06 * k, quando: 'cambio', due: true })), fumo: [{ p: TUBI[0][8], due: true, col: [.05, .045, .04], quanto: 1 }],
  prove: { t100: [6, 8.8], vmax: [155, 195], frena: [46, 64], pendenza: 26, gradino: .5 },
};
