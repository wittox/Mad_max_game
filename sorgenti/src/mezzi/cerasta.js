// Cerasta, la vipera cornuta: un'auto da record per il lago salato, tutta scaglie di lamiera, con una turbina d'aereo che esce dalla coda.
import { Modello, TIPO, V, lim, mix, sm, curvaPunti, morbida, ruota, versoY } from '../attrezzi.js';
import { ruotaMezzo } from '../pezzi.js';
import { caso } from '../rumore.js';
import { ZA, ZP, XA, XP, testa, tronco, cupola, tetto, orlo, cima, labbro, contorno, xCupola, cornoAnelli, rivetto, dado, squame } from './_cerasta_forma.js';

const AVORIO = [.60, .49, .325], BRUNO = [.040, .019, .010], CUOIO = [.17, .088, .045], ALLU = [.37, .362, .342];
/** Quota dell'asse della turbina. */
const YT = .72;
const allu = (M, ruv = .36, rug = -.25) => M.mat(ALLU, ruv, .92, rug, TIPO.FERRO), nero = (M, k = .018) => M.mat([k, k * .95, k * .9], .85, 0, 0, TIPO.GOMMA);

// ------------------------------------------------------------------ pelle sotto le scaglie
function pelle(M) {
  const ZZ = [2.86, 2.76, 2.66, 2.56, 2.46, 2.38, 2.3, 2.22, 2.16, 2.08, 1.95, 1.75, 1.55, 1.42, 1.32, 1.22]; M.vernice(CUOIO, .5, .7);
  M.due(() => M.griglia((i, j) => testa(ZZ[i], j / 12), ZZ.length - 1, 12, { gira: true, alza: -.006 }));
  const Zt = [1.36, 1.2, 1.0, .8, .66, .5, .3, .1, -.2, -.5, -.8, -1.0, -1.15, -1.3, -1.6, -2.0]; M.due(() => M.griglia((i, j) => { const z = Zt[i], q0 = xCupola(z) > .02 ? tronco.qx(z, xCupola(z) - .02) : 0; return tronco(z, mix(q0, z < -1.05 ? .66 : 1, j / 10)); }, Zt.length - 1, 10, { gira: true, alza: -.006 }));
}
/** Pareti del vano davanti, pancia piatta, bandelle rivettate lungo i bordi. */
function fondo(M) {
  M.ferro(.75, [.10, .095, .09], .7); M.due(() => { M.griglia((i, j) => { const z = mix(2.42, 1.30, i / 5); return [[.470, .455][j], [.262, cima(.46, z) - .035][j], z]; }, 5, 1); });
  M.poli([[-.47, .262, 2.42], [.47, .262, 2.42], [.46, .62, 2.42], [-.46, .62, 2.42]], [0, 0, 1]); M.griglia((i, j) => { const u = i / 16 * 2 - 1, [x, z, a, b] = contorno(1 - Math.abs(u)); return j ? [Math.sign(u) * Math.max(0, x - a * .15), .264, z - b * .15] : [Math.sign(u) * .46 * Math.min(1, Math.abs(u) * 3), .264, 2.25]; }, 16, 1);
  const B = [[2.3, .47], [1.36, .47], [1.0, .50], [.3, .53], [-.9, .48], [-1.05, .42]]; M.griglia((i, j) => [(j * 2 - 1) * B[i][1], .252, B[i][0]], 5, 1, { gira: true });
  // bandella sotto le guance e attorno all'arco della ruota
  const zb = i => mix(2.30, 1.235, i / 22); M.ferro(.5, [.27, .25, .225], .5); M.due(() => { M.griglia((i, j) => { const z = zb(i), l = testa.l(z), q = 1 - [.052, .018, 0, 0][j] / l; return V.add(testa(z, q), testa.n(z, Math.min(.97, q)), [.020, .027, .020, -.008][j]); }, 22, 3, { gira: true }); for (let k = 0; k < 9; k++) { const z = mix(2.24, 1.27, k / 8), q = 1 - .034 / testa.l(z), n = testa.n(z, .97); rivetto(M, V.add(testa(z, q), n, .024), n, .008); } });
  // longherone d'alluminio lungo i fianchi
  allu(M, .5, .1); M.due(() => { M.griglia((i, j) => { const z = mix(1.18, -1.02, i / 9), q = [.905, .955, 1.0][j]; return V.add(tronco(z, q), tronco.n(z, .95), [.018, .030, .012][j]); }, 9, 2, { gira: true }); for (let k = 0; k < 12; k++) { const z = mix(1.12, -.97, k / 11), n = tronco.n(z, .95); rivetto(M, V.add(tronco(z, .945), n, .029), n, .009); } });
}
// ------------------------------------------------------------------ scaglie
const zigzag = (z, x, passo, amp, meta) => { const u = (z / passo % 1 + 1) % 1, t = Math.abs(u * 4 - 2) - 1; return Math.abs(x - t * amp) - meta; };
function scaglie(M) {
  const r = caso(41), F = []; const n = 10; for (let z = 2.83; z > 1.42;) { const p = testa.l(z) / n * .80; F.push([z, p]); z -= p; }
  // il colore di una scaglia: d è la distanza dal disegno a zigzag (negativa = dentro). Ogni tanto una è d'alluminio nudo o di ferro arrugginito
  const colora = (p, d) => {
    const k = .88 + r() * .20, q = r(); let c = d < -.035 ? BRUNO : d < .02 ? CUOIO : AVORIO, rug = -.05 + r() * r() * .34, ruv = .38 + r() * .2, met = 0, tipo = TIPO.VERNICE;
    if (q < .035) { c = ALLU; met = .9; rug = -.2; tipo = TIPO.FERRO; } else if (q < .065) { c = [.2, .17, .15]; met = .85; rug = .8; tipo = TIPO.FERRO; }
    // due riparazioni con lamiere di altre macchine: turchese sul fianco destro, antiruggine rossa sulla guancia sinistra
    if (p[0] < -.45 && Math.hypot(p[2] - .42, (p[1] - .60) * 1.6) < .17) { c = [.085, .185, .175]; rug = .16; met = 0; tipo = TIPO.VERNICE; } else if (p[0] > .8 && Math.hypot(p[2] - 2.02, p[1] - .70) < .13) { c = [.105, .020, .012]; rug = .16; met = 0; tipo = TIPO.VERNICE; }
    return { col: V.per(c, k), rug, ruv, met, tipo, alza: .019 + r() * .008, gira: (r() - .5) * .12, piega: r() < .08 ? .018 : 0, storta: r() < .5 ? 1 : -1, rivetti: p[1] < .34 ? 0 : [[.66, .62], [.66, -.62]] };
  };
  // la testa, poi una fila in più solo sulle guance, poi il tronco (saltando occhi, cupola, prese d'aria e il ventre aperto della coda)
  squame(M, testa, F, n, (q, j) => -.24 * (j / F.length) ** 1.6 * (1 - Math.abs(q)), (p, q) => Math.hypot(Math.abs(p[0]) - .735, p[1] - .61, p[2] - 2.555) < .10 ? null : colora(p, Math.min(zigzag(p[2], p[0], .92, .17, .15), Math.abs(p[0]) > .5 ? zigzag(p[2] + .2, Math.abs(p[0]) - .95, .62, .16, .09) : 9)));
  const Z = F[F.length - 1]; squame(M, testa, [[Z[0] - Z[1], Z[1] * .8]], n, (q) => -.24 * (1 - Math.abs(q)), (p, q) => Math.abs(q) < .60 || Math.abs(q) > .90 ? null : { ...colora(p, zigzag(p[2] + .2, Math.abs(p[0]) - .95, .62, .16, .09)), lunga: .85 });
  const G = []; for (let z = 1.36; z > -1.98; z -= .125) G.push([z, .125]);
  squame(M, tronco, G, 8, () => 0, (p, q) => { const z = p[2], x = Math.abs(p[0]); if (z > 1.12 && Math.abs(q) < .5 || x < xCupola(z) + .035 && p[1] > .7 || z < -1.0 && Math.abs(q) > .64 || z < -.52 && z > -.92 && p[1] > .66 && p[1] < .82) return null; return colora(p, z < -1 ? zigzag(z, p[0], .75, .14, .12) : p[1] < .7 ? zigzag(z, p[1] - .55, .7, .10, .06) : 9); });
}

// ------------------------------------------------------------------ muso: punta d'alluminio, bocca, mandibola, occhi
const OCCHIO = [.735, .605, 2.555], DO = V.n([.60, .14, .79]);
function muso(M) {
  const r = caso(12), Zm = [2.72, 2.78, 2.84, 2.90, 2.95, 2.99, 3.025, 3.050, 3.068];
  // punta battuta a mano: ammaccature e un'unghia piegata sopra la prima fila di scaglie
  const urto = (x, z) => -.012 * Math.exp(-((x - .22) ** 2 + (z - 2.86) ** 2) / .006) - .016 * Math.exp(-((x + .30) ** 2 + (z - 2.80) ** 2) / .009) + .003 * Math.sin(x * 23 + z * 11) * Math.sin(z * 31 - x * 7);
  allu(M, .34); M.griglia((i, j) => { const q = j / 24 * 2 - 1, p = testa(Zm[i], q), n = testa.n(Math.min(3.03, Zm[i]), lim(q, -.96, .96)); return V.add(p, n, .016 + urto(p[0], p[2])); }, 8, 24);
  M.griglia((i, j) => { const q = i / 24 * 2 - 1, p = testa(2.72, q), n = testa.n(2.72, lim(q, -.96, .96)); return V.add(p, n, .016 + urto(p[0], 2.72) - j * .012); }, 24, 1);
  M.ferro(.35, [.30, .28, .25], .4); for (let k = -11; k <= 11; k++) { const q = k / 12, n = testa.n(2.755, q); rivetto(M, V.add(testa(2.755, q), n, .016), n, .009); }
  // scudo sulla punta, cucitura al centro e due narici che soffiano aria ai freni
  const ps = (u, j) => { const z = [2.925, 2.96, 3.0, 3.035, 3.055, 3.067][j], q = u * Math.min(.95, [.075, .11, .125, .13, .13, .13][j] / testa.l(z)), p = testa(z, q), n = testa.n(Math.min(3.03, z), q); return [V.add(p, n, .024 + urto(p[0], p[2])), n]; };
  M.ferro(.5, [.20, .185, .165], .45); M.griglia((i, j) => ps(i / 4 - 1, j)[0], 8, 5, { gira: true }); M.ferro(.3, [.36, .33, .28]); for (const [u, j] of [[-.72, 1], [0, 1], [.72, 1], [-.75, 3], [.75, 3]]) rivetto(M, ...ps(u, j), .010);
  M.ferro(.4, [.26, .245, .22], .5); M.griglia((i, j) => { const z = mix(2.728, 2.945, i / 5), x = (j - 1) * .030; return [x, testa(z, x / testa.l(z))[1] + [.013, .032, .013][j], z]; }, 5, 2); M.ferro(.3, [.36, .33, .28]); M.due(() => { for (let k = 0; k < 4; k++) { const z = mix(2.75, 2.94, k / 3); rivetto(M, [.021, testa(z, .021 / testa.l(z))[1] + .018, z], [.25, 1, .2], .007); } });
  M.due(() => { const y = z => cima(.20, z) + .014, G = (i, j) => { const a = i / 8 * 3.14159, t = j / 4, z = mix(2.925, 2.77, t); return [.195 + Math.cos(a) * mix(.055, .030, t), y(z) - .004 + Math.sin(a) * mix(.034, .004, t), z + .02 * Math.sin(a) * (1 - t)]; }; allu(M, .4, 0); M.griglia(G, 8, 4, { gira: true }); M.ferro(.45, [.22, .21, .19]); M.tubo([...Array(9)].map((_, i) => G(i, 0)), .006, 5); nero(M, .006); M.poli([...Array(9)].map((_, i) => { const p = G(i, 0); return [p[0], p[1], p[2] - .012]; }), [0, .2, 1]); });
  // labbro di sopra: un tondino saldato tutto attorno
  const L = [...Array(31)].map((_, i) => { const t = 1 - Math.abs(i - 15) / 15, [x, z, a, b] = contorno(t), s = i < 15 ? 1 : -1; return [s * Math.max(0, x - a * .012), labbro(Math.min(3.05, z)) - .004, z - b * .012]; });
  M.ferro(.45, [.26, .24, .22], .45); M.tubo(L, .013, 7);
  // mandibola: fascia d'alluminio imbullonata, arrotolata sotto
  const J = [[[-.11, .366], [-.030, .371]], [[-.030, .371], [-.016, .355], [-.024, .306], [-.040, .290]], [[-.040, .290], [-.16, .262]]];
  const ma = (i, n, d, y) => { const u = i / n * 2 - 1, t = 1 - Math.abs(u), [x, z, a, b] = contorno(t), g = sm(.16, 0, t); return [(u < 0 ? 1 : -1) * Math.max(0, x + a * d), y + .050 * g * (y - .26) / .11 + .003 * Math.sin(i * 1.7), z + b * d]; };
  allu(M, .42, -.1); for (const f of J) M.griglia((i, j) => ma(i, 32, ...f[j]), 32, f.length - 1);
  M.ferro(.4, [.24, .22, .20], .45); for (let k = 0; k < 17; k++) { const i = 1.5 + k * 29 / 16; rivetto(M, ma(i, 32, -.0165, .345), V.sub(ma(i, 32, .1, .345), ma(i, 32, 0, .345)), .010); }
  M.ferro(.45, [.25, .235, .21], .5); for (const c of [4, 10.4, 16, 21.6, 28]) M.griglia((i, j) => ma(c + (i - .5) * 1.1, 32, [-.036, -.010, -.018, -.036][j], [.378, .359, .306, .284][j]), 1, 3);
  // dentro la bocca è buio
  nero(M, .012); M.griglia((i, j) => { const t = 1 - Math.abs(i / 20 * 2 - 1), s = i < 10 ? 1 : -1, [x, z, a, b] = contorno(t); return [s * Math.max(0, x - a * .10), mix(.35, .45, j), z - b * .10]; }, 20, 1, { gira: true });
  // zanne: due corna d'antilope che scendono dal labbro
  M.due(() => { M.osso([.62, .55, .42]); M.corno([[.27, .425, 2.965], [.275, .37, 3.00], [.275, .315, 2.985], [.27, .270, 2.94]], .020, { seg: 7, anelli: 0, passi: 3, base: [.60, .53, .40], punta: [.42, .33, .22] }); });
  // occhi: una coppa incassata sotto il sopracciglio, il faro d'ambra e la pupilla verticale
  M.due(() => { M.ferro(.45, [.13, .12, .11], .5); M.tornio([[.118, .000], [.124, .012], [.116, .022], [.100, .010], [.092, -.045], [.0003, -.055]], 20, OCCHIO, DO); allu(M, .3); M.tornio([[.122, .008], [.128, .020], [.118, .028], [.108, .020]], 20, OCCHIO, DO);
    M.mat([.62, .27, .035], .10, .35, 0, TIPO.FARO); const c = V.add(OCCHIO, DO, -.052); M.tornio([[.088, 0], [.084, .022], [.062, .040], [.032, .050], [.0003, .053]], 18, c, DO);
    const R = versoY(DO); M.ferro(.5, [.05, .045, .04]); M.griglia((i, j) => { const y = mix(-1, 1, i / 8), w = .015 * (1 - y * y) + .003, h = .053 * Math.sqrt(1 - (y * .080 / .0885) ** 2) + .0015; return V.add(c, R([mix(-w, w, j), h, y * .080])); }, 8, 1);
    // palpebra di lamiera spessa, più bassa verso il naso: è lei che dà lo sguardo cattivo
    const U = V.n(V.x([0, 1, 0], DO)), W = V.x(DO, U), pal = (i, j, q) => { const a = mix(-1.45, 1.45, i / 9), e = mix(1.75, .50 + .24 * a, j / 4), h = Math.cos(e); return V.add(V.add(V.add(V.add(OCCHIO, DO, -.012), DO, h * Math.cos(a) * q), U, h * Math.sin(a) * q), W, Math.sin(e) * q * .98); };
    M.vernice(BRUNO, .20, .5); M.griglia((i, j) => pal(i, j, .146), 9, 4, { gira: true }); M.ferro(.3, [.33, .30, .26]); M.griglia((i, j) => pal(i, 4, [.146, .134][j]), 9, 1, { gira: true }); M.vernice(BRUNO, .3, .6); M.griglia((i, j) => pal(i, 4 - j * 2, .134), 9, 2, { gira: true }); for (const i of [1.2, 4.5, 7.8]) rivetto(M, pal(i, 2.9, .146), V.sub(pal(i, 2.9, .2), pal(i, 2.9, .1)), .009); });
  // lingua: il tubo di Pitot, biforcuto, con la vernice rossa quasi andata
  M.ferro(.45, [.20, .19, .17]); M.tubo([[0, .392, 2.92], [0, .388, 3.12]], .016, 7); M.vernice([.36, .035, .02], .22, .4); M.tubo([[0, .388, 3.11], [0, .388, 3.24]], .0115, 6); M.due(() => M.tubo(morbida([[0, .388, 3.225], [.012, .389, 3.27], [.045, .396, 3.34], [.070, .414, 3.42]], 3), t => .0095 - .006 * t, 6));
}

// ------------------------------------------------------------------ cupola
function calotta(M) {
  const uv = (u0, u1, v0, v1, ni, nj, op) => M.griglia((i, j) => cupola(mix(u0, u1, i / ni), mix(v0, v1, j / nj)), ni, nj, { normale: (p, n) => Math.abs(p[0]) < 1e-4 ? V.n([0, n[1], n[2]]) : n, ...op }), telaio = () => M.ferro(.42, [.17, .155, .14], .5), chiodi = (u0, u1, v, n) => { for (let k = 0; k < n; k++) { const u = mix(u0, u1, k / Math.max(1, n - 1)), p = cupola(u, v), t = V.n(V.x(V.sub(cupola(u + .05, v), cupola(Math.max(0, u - .05), v)), V.sub(cupola(u, v + .05), p))); rivetto(M, V.add(p, t, .007), t, .006); } };
  // scossalina: la lamiera che chiude fra la cupola e le scaglie
  M.vernice(CUOIO, .30, .5); M.due(() => M.griglia((i, j) => orlo(i / 24 * 7, [-.012, .030, .076, .082][j], [.036, .030, .025, .002][j]), 24, 3, { gira: true })); allu(M, .4, 0); M.due(() => { for (let k = 0; k < 15; k++) rivetto(M, orlo(.12 + k / 14 * 6.6, .044, .028), [0, 1, 0], .007); });
  // telaio dei vetri
  telaio(); M.due(() => { uv(0, 3.02, -.02, .075, 14, 1, { alza: .006 }); uv(0, 3.02, .925, 1.01, 14, 1, { alza: .006 }); uv(2.92, 3.13, .0, 1, 2, 6, { alza: .008 }); uv(4.80, 5.02, 0, 1, 1, 6, { alza: .008 }); uv(3.12, 4.82, -.02, .085, 6, 1, { alza: .006 }); uv(3.12, 4.82, .915, 1.01, 6, 1, { alza: .006 }); M.ferro(.3, [.36, .34, .30], .4); chiodi(.15, 2.8, .035, 7); chiodi(.3, 2.7, .965, 5); chiodi(3.03, 3.03, .3, 1); chiodi(3.25, 4.7, .045, 4); });
  M.vernice(AVORIO, .12); M.due(() => uv(4.9, 7, -.05, 1, 8, 5)); M.griglia((i, j) => tetto(i / 8 - 1, j / 7), 16, 7);
  // zigzag bruno sul tetto: tre lamiere piegate a freccia, rivettate sopra
  for (let k = 0; k < 3; k++) { M.vernice(k === 1 ? CUOIO : BRUNO, .14, .5); const t0 = .10 + k * .20; M.griglia((i, j) => V.add(tetto((i / 4 - 1) * .80, t0 + .13 * (1 - Math.abs(i / 4 - 1)) + j * .105), [0, .005, 0]), 8, 1); M.ferro(.3, [.36, .33, .28]); for (const i of [-1, 1]) rivetto(M, V.add(tetto(i * .7, t0 + .10), [0, .005, 0]), [0, 1, 0], .007); }
  // la cupola si ribalta di lato: due cerniere a destra, a sinistra la maniglia di un frigorifero
  for (const u of [3.55, 4.65]) { const p = orlo(u, .020, .030), q = [-p[0], p[1], p[2]]; M.ferro(.45, [.20, .19, .17]); M.tubo([V.add(q, [0, .012, -.045]), V.add(q, [0, .012, .045])], .013, 7); M.scatola(V.add(q, [-.028, .004, 0]), [.028, .006, .030], .003, ruota(0, 0, .25)); }
  { const p = orlo(4.1, .030, .040); M.cromo(.4); M.tubo(morbida([V.add(p, [0, -.010, .075]), V.add(p, [.022, .016, .055]), V.add(p, [.024, .018, -.055]), V.add(p, [0, -.010, -.075])], 3), .0085, 6); M.ferro(.45, [.22, .21, .19]); for (const z of [-.078, .078]) M.scatola(V.add(p, [-.002, -.012, z]), [.018, .008, .016], .003, ruota(0, 0, -.25)); }
  // tergicristallo a molla, montato al centro
  M.gomma(.02, .5); const p = u => V.add(cupola(u, .10 + .035 * u), [0, .013, .006]); M.tubo([p(.12), p(.8), p(1.5), p(2.1)], .0065, 5); M.ferro(.4); M.tornio([[.0003, .03], [.014, .028], [.018, 0]].reverse(), 8, orlo(0, .02, .03), [0, 1, .3]);
}

// ------------------------------------------------------------------ corna
const CORNO = [[.448, 1.105, -.44], [.468, 1.195, -.82], [.500, 1.275, -1.22], [.590, 1.360, -1.68], [.760, 1.510, -2.13], [.925, 1.715, -2.42], [1.022, 1.935, -2.575], [1.052, 2.120, -2.625], [1.040, 2.290, -2.615]], CORNETTO = [[.555, .69, 2.36], [.585, .85, 2.42], [.64, 1.00, 2.37], [.715, 1.11, 2.24], [.80, 1.17, 2.06]];
const LUNGO = morbida(CORNO, 6), lungo = t => { const a = lim(t, 0, 1) * (LUNGO.length - 1), i = Math.min(LUNGO.length - 2, a | 0); return V.mix(LUNGO[i], LUNGO[i + 1], a - i); };
function corna(M) {
  M.due(s => {
    cornoAnelli(M, LUNGO, .102, { anelli: 24, fino: .62, seg: 10, rilievo: .085, esp: .74 }); cornoAnelli(M, morbida(CORNETTO, 5), .068, { anelli: 9, fino: .5, seg: 9, rilievo: .08, esp: .70 });
    // boccola d'acciaio saldata al montante, con i dadi
    const d = V.n(V.sub(lungo(.10), lungo(0))), o = V.add(lungo(0), d, -.035); M.ferro(.5, [.17, .16, .15]); M.tornio([[.0003, -.052], [.1025, -.052], [.104, -.045], [.1392, -.0445], [.141, -.039], [.141, -.022], [.137, -.018], [.116, -.016], [.112, .092], [.106, .098], [.097, .092]], 14, o, d); const R = versoY(d); M.ferro(.4, [.30, .28, .25]); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; dado(M, V.add(o, R([Math.cos(a) * .122, -.044, Math.sin(a) * .122])), V.per(d, -1), .011); }
    M.ferro(.5, [.19, .18, .165]); for (const z of [-.415, -.495]) M.piastra([[.012, -.100], [.016, -.225], [.098, -.305], [.120, -.290], [.106, -.045]], .009, [.450, 1.108 + (z + .44) * -.24, z], [1, 0, 0], [0, 1, 0]);
    // due collari con i puntoni che le tengono al tetto e all'arco di coda
    for (const [t, giu, k] of [[.20, [.34, 1.07, -.92], 1.04], [.42, [.40, 1.04, -1.72], 1.05]]) { const p = lungo(t), e = V.n(V.sub(lungo(t + .03), lungo(t - .03))), q = .106 * Math.pow(1 - t, .74) * k; M.ferro(.45, [.22, .21, .19]); M.tornio([[q, -.024], [q + .008, -.022], [q + .008, .022], [q, .024]], 11, p, e); M.tubo([V.add(p, V.n(V.sub(giu, p)), q), giu], .013, 6); dado(M, V.add(p, V.n(V.sub(p, giu)), q + .006), V.sub(p, giu), .011); }
    // boccola dei cornetti: colletto di lamiera sul sopracciglio
    const c = V.n(V.sub(CORNETTO[1], CORNETTO[0])); M.ferro(.5, [.19, .18, .165]); M.tornio([[.100, -.005], [.104, .010], [.076, .030], [.068, .062], [.060, .064]], 12, V.add(CORNETTO[0], c, .025), c); if (s < 0) { M.cromo(.5); M.tornio([[.043, 0], [.047, .006], [.047, .044], [.043, .05]], 9, V.add(CORNETTO[2], [0, 0, 0]), V.n(V.sub(CORNETTO[3], CORNETTO[1]))); } });
}

// ------------------------------------------------------------------ turbina recuperata da un aereo: cassa, camere di scoppio, ugello con i petali
function turbina(M) {
  const A = [0, 0, -1], O = [0, YT, 0], r = caso(7), G = (a, q, h) => [Math.cos(a) * q, YT + Math.sin(a) * q, -h];
  allu(M, .46, -.05); M.tornio([[.335, 1.5], [.335, 1.90], [.345, 1.915], [.372, 1.918], [.372, 1.958], [.345, 1.962], [.300, 1.99]], 24, O, A);
  M.ferro(.35, [.25, .235, .215], .45); M.tornio([[.300, 1.99], [.292, 2.26], [.345, 2.285], [.366, 2.288], [.366, 2.322], [.340, 2.326]], 24, O, A);
  M.caldo([.27, .22, .185], .45); for (let k = 0; k < 9; k++) { const a = (k + .5) / 9 * 6.283; M.tubo([G(a, .315, 1.965), G(a, .330, 2.00), G(a, .336, 2.19), G(a, .318, 2.285)], t => .066 * (t < .1 ? .7 : t > .9 ? .62 : 1), 8, { aperto: true }); }
  M.ferro(.18, [.30, .28, .27], .42); M.tornio([[.340, 2.326], [.336, 2.42], [.342, 2.425], [.342, 2.445], [.334, 2.45], [.322, 2.60], [.336, 2.605], [.336, 2.635], [.316, 2.64]], 24, O, A);
  M.ferro(.3, [.33, .31, .28], .4); for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * 6.283; dado(M, G(a, .358, 1.958), A, .011); rivetto(M, G(a, .353, 2.322), A, .011); }
  // petali: quattordici lame sovrapposte una sì e una no; il calore le ha tinte di paglia, bronzo e blu fino al nero di fumo in punta
  const TINTE = [[.62, .50, .24], [.55, .30, .10], [.22, .07, .16], [.05, .10, .30], [.028, .025, .024]];
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, st = k % 2 ? .007 : 0, pie = (r() - .5) * .014, da = .250, H = [2.61, 2.72, 2.85, 2.98, 3.10 + (r() - .5) * .02], Q = [.322, .313, .294, .267, .240], P = (i, j) => G(a + (i - 1) * da * (1 - .025 * j), Q[j] + st + pie * (j / 4) ** 2 + (i === 1 ? .004 : 0), H[j]); M.caldo([.30, .25, .22], .40); M.griglia(P, 2, 4, { gira: true, colore: (i, j) => V.per(TINTE[j], .75 + (k * 7 % 5) * .13) }); M.caldo([.07, .055, .05], .6); M.griglia((i, j) => V.add(P(i, 4), V.sub(P(i, 4), [0, YT, -3.1]), -.035 * j), 2, 1); }
  for (let k = 0; k < 7; k++) { const a = (k * 2 + 1) / 14 * 6.283; M.ferro(.45, [.16, .15, .14]); M.tubo([G(a, .366, 2.335), G(a, .354, 2.56)], .017, 6); M.cromo(.35); M.tubo([G(a, .354, 2.56), G(a, .334, 2.74)], .0075, 5); M.ferro(.4, [.28, .26, .23]); dado(M, G(a, .311, 2.745), [Math.cos(a), Math.sin(a), 0], .017); }
  // dentro: camicia, anelli portafiamma, ogiva, palette
  M.caldo([.17, .13, .11], .6); M.tornio([[.236, 3.09], [.272, 2.93], [.296, 2.76], [.282, 2.60], [.282, 2.12]], 22, O, A); M.tornio([[.135, 2.12], [.130, 2.30], [.085, 2.46], [.0003, 2.56]], 14, O, A); for (const q of [.115, .205]) M.tornio([[q - .018, 2.50], [q, 2.46], [q + .018, 2.50]], 20, O, A); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; M.tubo([G(a, .08, 2.47), G(a, .30, 2.47)], .008, 4, { aperto: true }); }
  for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283; M.poli([G(a, .12, 2.14), G(a + .10, .12, 2.18), G(a + .13, .30, 2.18), G(a, .30, 2.13)], [Math.sin(a) * .5, -Math.cos(a) * .5, -.8]); } nero(M, .006); M.poli([...Array(18)].map((_, i) => G(i / 18 * 6.283, .30, 2.125)), A);
  // anello del carburante con i tubicini
  M.ferro(.25, [.36, .20, .10], .35); M.tubo([...Array(25)].map((_, i) => G(i / 24 * 6.2832, .388, 1.985)), .010, 5, { aperto: true }); for (let k = 0; k < 9; k++) { const a = (k + .5) / 9 * 6.283; M.tubo([G(a + .12, .388, 1.985), G(a + .08, .41, 2.03), G(a, .398, 2.06)], .006, 4, { aperto: true }); }
}

// ------------------------------------------------------------------ coda: arco, culla di tubi, cambio, luci di stop, bombola e paracadute
function coda(M) {
  M.ferro(.5, [.19, .18, .165]); M.tubo(morbida([[-.385, .33, -1.72], [-.445, .62, -1.72], [-.425, .96, -1.72], [-.30, 1.125, -1.72], [0, 1.165, -1.72], [.30, 1.125, -1.72], [.425, .96, -1.72], [.445, .62, -1.72], [.385, .33, -1.72]], 3), .023, 7);
  M.due(() => { M.tubo(morbida([[.30, .285, -.90], [.32, .300, -1.4], [.31, .310, -1.95], [.29, .325, -2.45], [.24, .335, -2.62], [0, .335, -2.65]], 3), .024, 7); M.tubo([[.31, .31, -1.95], [.255, .465, -2.305]], .015, 6); M.tubo([[.385, .36, -1.72], [.31, .32, -2.05]], .016, 6); M.tubo([[.29, .325, -2.45], [.24, .48, -2.31]], .014, 6);
    M.ferro(.6); M.scatola([.425, .985, -1.775], [.030, .045, .045], .008, ruota(0, 0, -.25)); });
  M.ferro(.55, [.15, .14, .13]); M.scatola([0, .42, -1.52], [.17, .115, .24], .04); M.tubo([[-.33, .315, -1.28], [.33, .315, -1.28]], .018, 6); M.tubo([[-.33, .315, -1.92], [.33, .315, -1.92]], .018, 6); M.due(() => M.tornio([[.075, .0], [.075, .05], [.045, .06], [.045, .10]], 10, [.17, .43, -1.55], [1, 0, 0]));
  // bombola d'aria turchese per avviare la turbina, legata alle flange; dall'altra parte il barilotto del paracadute
  const B = [.300, 1.078], X = (t, r, h) => [B[0] + Math.cos(t) * r, B[1] + Math.sin(t) * r, h];
  M.vernice([.055, .175, .165], .30, .42); M.tornio([[.0003, 0], [.040, .008], [.064, .040], [.068, .075], [.068, .40], [.060, .445], [.032, .475], [.026, .478]], 14, [B[0], B[1], -1.87], [0, 0, -1]);
  M.cromo(.45); M.tornio([[.024, .47], [.024, .50], [.016, .505], [.016, .53], [.0003, .532]], 8, [B[0], B[1], -1.87], [0, 0, -1]); M.tornio([[.0003, -.016], [.030, -.012], [.032, .004], [.0003, .010]], 8, [B[0], B[1] + .045, -2.385], [0, 1, 0]);
  M.gomma(.035, .6); M.tubo(morbida([[B[0], B[1] - .016, -2.385], [B[0] + .03, B[1] - .10, -2.40], [.37, .93, -2.22], [.375, .86, -2.02]], 4), .010, 6);
  M.vernice([.42, .36, .24], .5, .7); for (const z of [-2.02, -2.17]) M.griglia((i, j) => X(i / 14 * 6.28318, .0715, z + (j - .5) * .030), 14, 1, { chiusa: true }); M.ferro(.5, [.20, .19, .17]); for (const z of [-1.945, -2.305]) M.piastra([[-.046, -.050], [.046, -.050], [.032, -.115], [-.032, -.115]], .02, [B[0], B[1], z], V.n([1, -.85, 0]), V.n([.85, 1, 0]));
  M.ferro(.35, [.30, .285, .255]); M.tornio([[.0003, 0], [.074, .002], [.080, .012], [.080, .20], [.086, .205], [.086, .225], [.078, .23]], 14, [-B[0], B[1] + .012, -1.90], [0, 0, -1]);
  M.stoffa([.27, .20, .105], .95); const gr = caso(5); M.griglia((i, j) => { const a = i / 12 * 6.283, u = j / 5, q = [.076, .092, .096, .080, .040, .0003][j] * (1 + (j > 0 && j < 5 ? .10 * Math.sin(a * 5 + j) + .06 * gr() : 0)); return [-B[0] + Math.cos(a) * q, B[1] + .012 + Math.sin(a) * q - .012 * u, -2.125 - .165 * u]; }, 12, 5, { chiusa: true, gira: true });
  M.stoffa([.10, .030, .018], .9); for (const a of [.6, 2.2, 4.0, 5.5]) M.tubo([0, 1, 2, 3].map(k => { const q = [.090, .101, .092, .03][k]; return [-B[0] + Math.cos(a) * q, B[1] + .012 + Math.sin(a) * q - .003 * k, -2.11 - .064 * k]; }), .0055, 4);
  M.tubo(morbida([[-B[0], B[1], -2.29], [-.33, .98, -2.36], [-.36, .80, -2.34], [-.30, .62, -2.33], [-.27, .50, -2.36]], 3), .008, 5); M.ferro(.5, [.20, .19, .17]); for (const z of [-1.945, -2.10]) M.piastra([[-.07, -.06], [.07, -.06], [.035, -.115], [-.035, -.115]], .02, [-B[0], B[1], z], V.n([1, .85, 0]), V.n([-.85, 1, 0]));
  // stop: due lampade tonde da camion
  M.due(() => { const c = [.462, .515, -2.40]; M.ferro(.5, [.16, .15, .14]); M.tubo([[.29, .325, -2.45], [.42, .40, -2.42], [.455, .49, -2.36]], .012, 6); M.tornio([[.0003, -.05], [.045, -.045], [.062, 0], [.066, .012], [.058, .016]], 14, c, [0, 0, -1]); M.mat([.24, .010, .006], .18, .1, 0, TIPO.STOP); M.tornio([[.058, .008], [.048, .020], [.025, .028], [.0003, .030]], 14, c, [0, 0, -1]); });
}
// ------------------------------------------------------------------ pinna dorsale: due pelli di lamiera su un'ossatura, con lo zigzag di lamierini imbullonati sopra
function pinna(M) {
  const Z0 = -.68, Z1 = -2.30, alt = t => .43 * Math.pow(Math.sin(Math.min(1, t * 1.10) * 1.5708), 1.35), P = (t, v, d = 0) => { const z = mix(Z0, Z1, t), h = alt(t); return [mix(.030, .008, v) * Math.min(1, t * 7) * (t > .97 ? .6 : 1) + d, T3(z) - .02 + (h + .02) * v, z - v * h * .50]; };
  M.vernice(AVORIO, .12); M.due(() => M.griglia((i, j) => P(i / 14, j / 4), 14, 4));
  // zigzag: una striscia bruna con il bordo color cuoio, rivetti a ogni gomito
  const K = [[.26, .55], [.38, .20], [.50, .72], [.62, .24], [.74, .78], [.86, .28], [.97, .74]]; M.due(() => { M.vernice(BRUNO, .14, .5); M.griglia((i, j) => P(K[i][0], K[i][1] + (j - .5) * .34, .004), 6, 1); M.vernice(CUOIO, .2, .5); M.griglia((i, j) => P(K[i][0] + .004, K[i][1] - .225 + j * .055, .0035), 6, 1); M.ferro(.3, [.36, .33, .28]); for (const [t, v] of K) rivetto(M, P(t, v, .004), [1, 0, 0], .009); for (const t of [.32, .56, .80]) for (const v of [.08, .5, .93]) rivetto(M, P(t, v), [1, 0, 0], .007); });
  M.ferro(.45, [.24, .23, .21]); M.tubo([...Array(12)].map((_, i) => { const p = P(i / 11, 1); return [0, p[1], p[2]]; }), .012, 6); M.tubo([[0, P(1, 1)[1], P(1, 1)[2]], [0, P(1, .5)[1], P(1, .5)[2]], [0, P(1, 0)[1], P(1, 0)[2]]], .011, 6);
  allu(M, .5, .1); M.due(() => M.griglia((i, j) => { const t = mix(.05, 1, i / 8), p = P(t, 0); return [p[0] + [.003, .006, .055][j], p[1] + [.075, .024, .018][j], p[2]]; }, 8, 2, { gira: true }));
}
const T3 = z => curvaPunti([[-2.45, 1.075], [-1.9, 1.105], [-1.5, 1.115], [-1.2, 1.115], [-.9, 1.135], [-.66, 1.15]], z);

// ------------------------------------------------------------------ fianchi: prese d'aria della turbina e scarichi che salgono davanti alle ruote
function fianchi(M) {
  M.due(s => {
    // presa d'aria: guscio battuto, labbro di tubo, dentro buio con la paratia
    const f = (i, j) => { const a = mix(1.5708, -1.5708, i / 8), t = j / 5, z = mix(-.47 + .05 * Math.cos(a), -1.03, t), k = 1 - t * t * .96, xb = T4(z); return [xb + .150 * k * Math.pow(Math.max(0, Math.cos(a)), .75), .735 + .125 * Math.sin(a) * (1 - .35 * t), z]; };
    if (s > 0) allu(M, .42, 0); else M.vernice([.085, .185, .175], .32, .45);
    M.griglia((i, j) => { const t = [0, .05, .17, .20, .27, .30, .56, .59, .66, .69, 1][j], a = mix(1.5708, -1.5708, i / 8), c = Math.max(0, Math.cos(a)), g = j === 3 || j === 4 || j === 7 || j === 8 ? .008 : -.002 + .004 * Math.sin(i * 2.7 + j), z = mix(-.47 + .05 * Math.cos(a), -1.03, t), k = 1 - t * t * .96; return [T4(z) + (.150 * k + g) * Math.pow(c, .75), .735 + (.125 * (1 - .35 * t) + g) * Math.sin(a), z]; }, 8, 10); M.ferro(.45, [.22, .21, .19]); M.tubo([...Array(9)].map((_, i) => f(i, 0)), .015, 6); nero(M, .008); M.griglia((i, j) => { const p = f(i, 0); return j < 2 ? [mix(.56, p[0], [.95, .72][j]), mix(.735, p[1], [.94, .72][j]), p[2] - j * .16] : [.52, .735, -.66]; }, 8, 2, { gira: true });
    M.ferro(.5, [.12, .11, .10]); M.poli([[.60, .73, -.45], [.735, .73, -.45], [.70, .73, -.62], [.58, .73, -.62]], [0, 1, 0]);
    M.ferro(.3, [.36, .33, .28]); for (let k = 0; k < 7; k++) { const a = mix(1.4, -1.4, k / 6), p = [T4(-.56) + .150 * .985 * Math.pow(Math.cos(a), .75), .735 + .125 * .97 * Math.sin(a), -.56]; rivetto(M, p, [Math.cos(a), Math.sin(a), 0], .007); }
    // scarico: quattro bocche dal collo, un tubo lungo la soglia, poi su davanti alla ruota
    const PX = .685; for (let k = 0; k < 4; k++) { const z = 1.08 - k * .125; M.caldo([.33, .22, .15], .5); M.tubo(morbida([[.50, .60, z], [.60, .585, z - .02], [.655, .50, z - .07], [PX, .375, z - .16]], 2), .030, 6, { aperto: true }); M.ferro(.5); M.tornio([[.050, -.008], [.050, .006], [.032, .009]], 8, [.575, .592, z - .01], V.n([1, -.2, -.2])); }
    M.caldo([.27, .20, .155], .5); M.tubo([[PX - .01, .372, 1.00], [PX, .362, .70], [PX, .355, .05], ...morbida([[PX - .003, .355, -.52], [PX - .015, .44, -.85], [PX - .03, .72, -.995], [PX - .02, .94, -1.03], [PX + .02, 1.09, -1.11]], 4)], t => .042 + .010 * sm(.90, 1, t), 9, { aperto: true });
    { const o = [PX + .02, 1.09, -1.11], d = V.n([.25, .85, -.45]); M.tornio([[.053, -.026], [.057, .010], [.053, .018], [.046, .014], [.044, -.020]], 10, o, d); nero(M, .008); M.tornio([[.045, -.018], [.0003, -.024]], 10, o, d); }
    M.ferro(.45, [.20, .19, .175]); for (const z of [.42, -.18]) M.griglia((i, j) => { const a = mix(-1.9, 1.7, i / 7); return [PX + Math.cos(a) * .048, .357 + Math.sin(a) * .048, z + (j - .5) * .035]; }, 7, 1);
    // paracalore sullo scarico: solo a sinistra è ancora il suo, a destra è una lamiera di recupero
    if (s > 0) allu(M, .5, .15); else M.vernice([.10, .20, .19], .35, .5); M.griglia((i, j) => { const a = mix(-.5, 1.25, i / 4), z = mix(.34, -.10, j / 3); return [PX + Math.cos(a) * .062, .357 + Math.sin(a) * .062, z]; }, 4, 3, { gira: true });
  });
}
const T4 = z => curvaPunti([[-1.05, .515], [-.9, .560], [-.6, .598], [-.3, .615]], z);

// ------------------------------------------------------------------ abitacolo: una vasca d'aereo color verde officina, strumenti, leve, sedile
const VERDE = [.105, .125, .050];
function abitacolo(M) {
  const v = () => M.vernice(VERDE, .22, .6), cin = z => { const x = Math.max(.06, xCupola(z) - .012); return [x, tronco(z, tronco.qx(z, x))[1] + .012]; };
  // pareti, pavimento, paratia dietro
  v(); M.due(() => M.griglia((i, j) => { const z = mix(.60, -.98, i / 10), [x, y] = cin(z); return [[x, x + .025, Math.min(.52, x + .06), Math.min(.50, x + .05), .40][j], [y, y - .05, .70, .40, .315][j], z]; }, 10, 4)); M.griglia((i, j) => [(j * 2 - 1) * .41, .315, mix(.62, -1.0, i)], 1, 1, { gira: true });
  M.griglia((i, j) => { const s = i / 6 * 2 - 1, y = [.31, .62, .92, 1.115][j], w = [.42, .50, .44, .27][j]; return [s * w, y - (j === 3 ? .03 * s * s : 0), [-.74, -.80, -.88, -.92][j]]; }, 6, 3, { gira: true });
  // ordinate: costole rivettate sulle pareti
  allu(M, .5, .1); M.due(() => { for (const z of [.18, -.10, -.42]) { const [x, y] = cin(z); M.tubo([[x + .012, y - .02, z], [x + .048, .70, z], [x + .038, .40, z]], .009, 4); } });
  // cruscotto: palpebra imbottita, pannello, cornici
  M.stoffa([.050, .038, .028], .85); M.griglia((i, j) => { const s = i / 12 * 2 - 1, [d, y] = [[.60, .868], [.44, .872], [.345, .866], [.322, .850], [.330, .832]][j], w = [.24, .405, .445, .455, .455][j]; return [s * w, y - .022 * s * s * (j > 1 ? 1 : .4) + (j > 1 && j < 4 ? .012 * Math.exp(-((s / .42) ** 4)) : 0), d - .05 * s * s]; }, 12, 4);
  v(); M.griglia((i, j) => { const s = i / 10 * 2 - 1; return [s * .46, mix(.846, .56, j / 2) - .022 * s * s, .338 - .05 * s * s + .03 * (j / 2)]; }, 10, 2);
  M.ferro(.4, [.20, .19, .17]); for (const x of [-.068, .068]) M.tornio([[.060, .0], [.069, .004], [.069, .016], [.063, .020]], 18, [x, .777, .312], [0, 0, -1]);
  // strumenti piccoli: quadrante nero, ghiera, sette tacche chiare, lancetta rossa
  for (const [x, y, q, a] of [[-.215, .800, .036, .7], [-.300, .765, .032, 2.2], [-.215, .715, .030, -.6], [.215, .800, .036, 1.9], [.300, .770, .030, .2]]) {
    const z = .325 - .05 * (x / .46) ** 2; M.mat([.012, .011, .010], .3, 0, 0, TIPO.GOMMA); M.tornio([[q, .001], [.0003, .0012]], 12, [x, y, z], [0, 0, -1]); M.ferro(.35, [.30, .28, .25]); M.tornio([[q * .98, 0], [q * 1.18, .006], [q * 1.0, .014]], 12, [x, y, z], [0, 0, -1]);
    M.mat([.55, .48, .34], .6, 0, 0, TIPO.GOMMA); for (let k = 0; k < 7; k++) { const b = 2.4 + k / 6 * 4.4, c = Math.cos(b), d = Math.sin(b), w = .0022; M.poli([[x + c * q * .72 - d * w, y + d * q * .72 + c * w, z - .003], [x + c * q * .72 + d * w, y + d * q * .72 - c * w, z - .003], [x + c * q * .92 + d * w, y + d * q * .92 - c * w, z - .003], [x + c * q * .92 - d * w, y + d * q * .92 + c * w, z - .003]], [0, 0, -1]); }
    M.mat([.60, .10, .03], .5, 0, 0, TIPO.GOMMA); const c = Math.cos(a), d = Math.sin(a); M.poli([[x - d * .003, y + c * .003, z - .004], [x + d * .003, y - c * .003, z - .004], [x + c * q * .85, y + d * q * .85, z - .004]], [0, 0, -1]);
  }
  // interruttori a levetta; a sinistra la leva della turbina col pomello rosso
  for (let k = 0; k < 6; k++) { const x = -.14 + k * .056, z = .318, on = [1, 0, 1, 1, 0, 1][k] ? .5 : -.5; M.ferro(.3, [.30, .28, .25]); M.tornio([[.010, 0], [.010, .006], [.004, .008]], 6, [x, .660, z + .012], [0, 0, -1]); M.cromo(.1); M.tubo([[x, .660, z + .006], [x, .660 + on * .020, z - .020]], .0035, 5); }
  M.ferro(.5); M.scatola([.405, .70, .02], [.028, .045, .11], .010); M.cromo(.3); M.tubo([[.395, .72, .03], [.375, .83, .085]], .007, 6); M.mat([.42, .03, .015], .35, 0, 0, TIPO.GOMMA); M.tornio([[.0003, -.022], [.017, -.014], [.022, 0], [.017, .014], [.0003, .022]], 10, [.372, .845, .092], [0, 1, 0]);
  // tubi e cavi, arco antirollio attorno alla testa
  M.gomma(.02, .6); M.cavo([-.40, .62, .30], [-.43, .60, -.55], .010, .05); M.cavo([-.38, .60, .30], [-.42, .55, -.55], .007, .07); M.ferro(.25, [.38, .21, .10], .4); M.tubo(morbida([[.36, .60, .33], [.42, .62, .15], [.43, .60, -.5]], 3), .006, 5); M.ferro(.5, [.15, .14, .13]); M.due(() => M.tubo(morbida([[.42, .33, -.70], [.455, .85, -.70], [.315, 1.085, -.68], [.26, 1.105, -.45], [.27, 1.09, -.24]], 3), .017, 6)); M.tubo([[-.30, 1.095, -.68], [.30, 1.095, -.68]], .017, 6);
  // cielo di tela cerata teso su due centine
  M.stoffa([.085, .066, .042], .95); M.griglia((i, j) => { const p = tetto((i / 5 - 1) * .985, j / 5 * .80); return [p[0], p[1] - .022 - .006 * Math.sin(j * 2.6), p[2]]; }, 10, 5, { gira: true }); M.ferro(.45, [.17, .16, .15]); for (const [t, e] of [[.02, [.272, 1.086, -.245]], [.40, [.285, 1.092, -.60]]]) M.tubo(morbida([[-e[0], e[1], e[2]], ...[-.6, 0, .6].map(q => V.add(tetto(q, t), [0, -.034, 0])), e], 2), .012, 5);
  // sedile: vasca di lamiera con il cuscino, poggiatesta e cinghie
  M.stoffa([.13, .075, .040], .8); M.griglia((i, j) => { const s = i / 8 * 2 - 1, [z, y] = [[-.10, .42], [-.14, .455], [-.42, .400], [-.55, .43], [-.68, .66], [-.76, .90], [-.79, .93]][j]; return [s * [.18, .20, .21, .22, .21, .17, .15][j], y + .055 * s ** 4 + (j === 3 || j === 4 ? .02 * s ** 4 : 0), z + (j > 3 ? .06 * s ** 4 : 0)]; }, 8, 6, { gira: true }); M.scatola([0, .985, -.775], [.105, .065, .035], .025, ruota(-.12, 0, 0));
  M.stoffa([.045, .042, .036], .9); M.due(() => M.griglia((i, j) => { const [x, y, z] = [[.055, .93, -.735], [.085, .74, -.665], [.09, .56, -.575]][i]; return [x + (j - .5) * .045, y, z + .012]; }, 2, 1, { gira: true }));
}

/** Le zone del corpo, una per una (serve anche a contare i triangoli). */
export const zone = { pelle, fondo, scaglie, muso, calotta, corna, turbina, coda, pinna, fianchi, abitacolo };

export default {
  id: 'cerasta', nome: 'Cerasta',
  P: {
    // la turbina spinge sempre uguale a ogni velocità: è l'aria (cxA alto apposta) che ferma la corsa a 300 all'ora
    massa: 2100, inerzia: [6000, 6500, 850], baricentro: [0, .40, .02], aereo: { cxA: 2.3, schiaccia: 1.2 },
    assi: [
      { z: ZA, x: XA, r: .36, largo: .13, inerzia: 1.6, sterza: 1, trazione: 0, freno: 2350, molla: 50000, compr: 3200, estens: 5700, barra: 26000, finecorsa: 300000, aderenza: 1, attacco: .62, su: .11, giu: .12 },
      { z: ZP, x: XP, r: .43, largo: .25, inerzia: 4.2, sterza: 0, trazione: 1, freno: 1500, molla: 55000, compr: 3500, estens: 6200, barra: 12000, finecorsa: 330000, aderenza: 1.08, attacco: .70, su: .11, giu: .12 }],
    ruota: { rilassamento: .32, sensibilitaCarico: .09 },
    motore: { coppia: [[600, 390], [1000, 490], [1600, 565], [2400, 625], [3200, 650], [4000, 632], [4800, 590], [5400, 535], [6000, 440], [6400, 330]], minimo: 800, limite: 6200, inerzia: .28, attrito: [18, .0150] },
    cambio: { rapporti: [1.95, 1.36, 1.0], retro: -1.9, finale: 2.8, rendimento: .86, tempoCambiata: .30, attesaMinima: .9, salita: [2600, 5800], scalata: [1300, 3500], convertitore: { capacita: .0082, moltiplica: 1.75, blocco: 14 }, differenziale: { precarico: 110, rigidezza: 70, massimo: 1200 } },
    freni: { stazionamento: 900, accompagna: 330 }, sterzo: { angoloMax: 24, margine: 1.02, andata: 3.4, andataVeloce: 1.6, ritorno: 5, autoallineamento: .62 },
    aiuto: { imbardata: 16000, tagliaGas: .62, slipMax: 2.6, massimo: 20000 },
    // testa, tronco con gli scarichi, cupola, coda con l'ugello
    gusci: [
      [[.12, .38, 3.09], [.36, .28, 2.98], [.36, .52, 2.96], [.76, .27, 2.58], [.76, .62, 2.56], [1.04, .30, 2.18], [1.03, .70, 2.18], [.72, .88, 2.14], [1.11, .50, 1.80], [1.10, .72, 1.78], [.80, .925, 1.70], [1.03, .30, 1.22], [.99, .76, 1.18], [.80, .87, 1.08], [.46, .27, 1.25]],
      [[.46, .27, 1.35], [.40, .79, 1.38], [.72, .33, .95], [.72, .33, -.70], [.46, .27, -1.20], [.56, .72, .95], [.74, .76, -.48], [.44, .95, .30], [.46, .97, -.60], [.46, .92, -1.20]],
      [[.20, .88, .64], [.44, .94, .15], [.44, .99, -.98], [.36, 1.05, -1.20], [.13, 1.14, -.12], [.30, 1.14, -.28], [.28, 1.13, -.95], [.14, 1.11, -1.25]],
      [[.33, .28, -1.25], [.31, .29, -2.45], [.20, .32, -2.66], [.46, .62, -1.25], [.45, .74, -2.00], [.30, 1.09, -1.25], [.36, 1.10, -2.35], [.37, .72, -2.33], [.24, .72, -3.10], [.14, .92, -3.10], [.14, .52, -3.10]]],
    razzo: { forza: 7000, da: .85, accende: .9, spegne: .5 },
  },
  corpo() { const M = new Modello(); for (const f of Object.values(zone)) f(M); return M.fine(); },
  vetri() { const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0); M.due(() => { M.griglia((i, j) => cupola(3.04 * i / 14, j / 4), 14, 4, { alza: .001 }); M.griglia((i, j) => cupola(mix(3.04, 4.92, i / 6), j / 4), 6, 4, { alza: .001 }); }); return M.fine(); },
  ruote: [() => ruotaMezzo({ r: .36, b: .13, cerchio: .215, disegno: 'strada', n: 24, fori: 0, vernice: [.46, .455, .44], ruggine: .1, dentro: .2, dadi: 5 }), () => ruotaMezzo({ r: .43, b: .25, cerchio: .235, disegno: 'frecce', n: 20, alt: .024, fori: 0, vernice: AVORIO, ruggine: .3, dentro: .45, anello: true, dadi: 6 })],
  sosp: [
    { t: 'coil', asse: 0, su: [.535, .795, 1.66], giu: [-.205, -.06, -.06], r: .024, molla: .046, giri: 6, filo: .009, col: [.30, .29, .27], colMolla: [.40, .05, .025] },
    { t: 'braccio', asse: 0, su: [.45, .31, 1.50], giu: [-.12, -.10, -.02], r: .019 }, { t: 'braccio', asse: 0, su: [.45, .31, 1.99], giu: [-.12, -.10, .02], r: .019 }, { t: 'braccio', asse: 0, su: [.45, .55, 1.62], giu: [-.12, .10, -.02], r: .015 },
    { t: 'coil', asse: 1, su: [.42, 1.0, -1.78], giu: [-.30, -.02, -.20], r: .030, molla: .058, giri: 7, filo: .010, col: [.30, .29, .27], colMolla: [.40, .05, .025] },
    { t: 'braccio', asse: 1, su: [.23, .43, -1.55], giu: [-.14, 0, 0], r: .021 },
    { t: 'braccio', asse: 1, su: [.18, .33, -1.28], giu: [-.18, -.09, .03], r: .024 }, { t: 'braccio', asse: 1, su: [.18, .33, -1.92], giu: [-.18, -.09, -.03], r: .024 },
  ],
  volante: { p: [0, .684, .07], inc: .46, s: .80 }, strumenti: { p: [0, .777, .300], inc: -.05, s: .9, max: 320, giri: 7 }, tergi: { x: [0, 0], y: .87, r: .26, z: -.12 }, cintura: .94, basso: [.52, .22],
  vista: { dist: 6.8, alt: 1.95, mira: 1.02, dentro: [0, 1.0, -.27], inc: .06, siede: { piedi: [.40, .55], schiena: .55, giu: .06 } }, ombra: [.72, 2.5],
  fiamme: [{ p: [0, YT, -2.74], d: [0, 0, -1], r: .24, l: 3.4, quando: 'getto' }, { p: [.70, 1.085, -1.105], d: [.22, .80, -.55], r: .045, l: .50, quando: 'cambio', due: true }],
  fumo: [{ p: [.70, 1.10, -1.11], due: true, col: [.05, .045, .04], quanto: .7 }],
  prove: { t100: [4.2, 6.8], vmax: [250, 310], frena: [40, 56], pendenza: 14, gradino: .2 },
};
