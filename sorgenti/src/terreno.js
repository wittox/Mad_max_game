// Il mondo: 4 x 4 km di deserto, sempre uguale. Al centro il vecchio anello con le quattro superfici, attorno i posti da scoprire, più in là le terre nuove.
// La griglia ha un punto ogni PS metri: qui dentro i, j, k contano i punti, x e z sono metri (x = k * PS - M).
// genera() fa solo conti e restituisce dati semplici: gira anche in un Web Worker. La classe Terreno serve a interrogarli.
import { rum, fbm, liscia, caso } from './rumore.js';

export const SOLE = (() => { const a = [0.72, 0.30, 0.66], l = Math.hypot(...a); return a.map(x => x / l); })();
const N = 2048, PS = 2, M = (N - 1) / 2 * PS, mix = (a, b, t) => a + (b - a) * t, lim = (x, a, b) => Math.max(a, Math.min(b, x)), ipo = (a, b) => Math.sqrt(a * a + b * b);

// ------------------------------------------------------------------ posti
export const MONTE = { x: -640, z: 690, alto: 118, r0: 27, r1: 250, esp: 1.35 }, CAVA = { x: 820, z: -820, fondo: -36 }, LAGO = { x: -700, z: -700, r: 215 }, NAVE = { x: 650, z: 700 }, GOLA = { x: 800, z: 40 };
const VIAD = { x: 90, z: 1500 }, RAFF = { x: 1480, z: 430 }, CITTA = { x: -1500, z: 260 }, DIGA = { x: -140, z: -1520 }, ARENA = { x: 1460, z: -1440 }, MARE = { x: 1390, z: 1400, a: 610, b: 560 }, LABI = { x: -1210, z: 1230, a: 560, b: 520 }, PIANA = { x: -1235, z: -1465, a: 840, b: 300, tx: .855, tz: -.518 }, BRULLE = { x: 1500, z: -930, a: 390, b: 330 }, DITA = { x: 1590, z: -310, r: 330 }, ROSSE = { x: 720, z: -1590, a: 400, b: 270 }, TAVOLE = { x: 190, z: 1790, a: 850, b: 260 };
/** Dove stanno i mezzi. rot: direzione da cui arriva la strada (il mezzo guarda da quella parte). */
export const POSTI = [
  { id: 'distributore', mezzo: 'toro', x: -286, z: -96, rot: -Math.PI / 2, raggio: 28 },
  { id: 'vetta', mezzo: 'stambecco', x: MONTE.x, z: MONTE.z, rot: -.82, raggio: 16 },
  { id: 'cava', mezzo: 'mammut', x: CAVA.x, z: CAVA.z, rot: 2.45, raggio: 38 },
  { id: 'nave', mezzo: 'scorpione', x: NAVE.x, z: NAVE.z, rot: -2.5, raggio: 45 },
  { id: 'aereo', mezzo: 'cerasta', x: -745, z: -735, rot: .95, raggio: 45 },
  { id: 'portale', mezzo: 'ariete', x: GOLA.x, z: GOLA.z, rot: -1.9, raggio: 20 },
  // le terre nuove: mezzo null = un posto da vedere e basta
  { id: 'viadotto', mezzo: 'moto', x: VIAD.x, z: VIAD.z, rot: 3.14, raggio: 82, sfuma: 30 },
  { id: 'raffineria', mezzo: null, x: RAFF.x, z: RAFF.z, rot: -1.67, raggio: 60, sfuma: 30 },
  { id: 'citta', mezzo: null, x: CITTA.x, z: CITTA.z, rot: 1.72, raggio: 72, sfuma: 30 },
  { id: 'diga', mezzo: null, x: DIGA.x, z: DIGA.z, rot: 0, raggio: 44, sfuma: 3 },
  { id: 'arena', mezzo: null, x: ARENA.x, z: ARENA.z, rot: -.64, raggio: 52, sfuma: 20 },
];

// ------------------------------------------------------------------ strade
// punti [x, z, superficie, quota]; superficie: 0 asfalto, 1 terra, 2 sabbia, 3 roccia (vale dal punto in poi)
const PERCORSO = [
  [-330, -390, 0], [-330, -230, 0], [-330, -60, 0], [-330, 110, 0], [-328, 250, 0],
  [-300, 345, 1], [-215, 388, 1], [-130, 340, 1], [-95, 250, 1], [-30, 205, 1], [40, 250, 1],
  [110, 330, 2], [220, 352, 2], [318, 290, 2], [330, 180, 2], [265, 95, 2],
  [285, 0, 3], [352, -90, 3], [345, -205, 3], [262, -270, 3], [215, -355, 3],
  [110, -395, 1], [10, -335, 1], [-70, -300, 1], [-160, -345, 1], [-215, -430, 1], [-290, -455, 0],
];
/** Spirale su un cono: da (r, quota) iniziali a finali, con pendenza costante. */
function spirale(cx, cz, ang, verso, h0, h1, pend, raggio, sup) {
  const o = [], d = 14, dh = Math.sign(h1 - h0) * d * pend; let a = ang, h = h0, r = raggio(h);
  for (;;) { o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, sup, h]); if ((h1 - h) * Math.sign(dh) <= 0) break; const g = Math.sign(dh) > 0 ? Math.min(h1, h + dh) : Math.max(h1, h + dh), q = raggio(g); a += verso * Math.sqrt(Math.max(9, d * d - (q - r) ** 2 - dh * dh)) / ((q + r) / 2); h = g; r = q; }
  return o;
}
const quotaMonte = r => MONTE.alto * Math.pow(1 - lim((r - MONTE.r0) / MONTE.r1, 0, 1), MONTE.esp), raggioMonte = h => MONTE.r0 + MONTE.r1 * (1 - Math.pow(lim(h / MONTE.alto, 0, 1), 1 / MONTE.esp));
const SALITA = spirale(MONTE.x, MONTE.z, -.26, 1, 3, MONTE.alto, .135, raggioMonte, 1), DISCESA = spirale(CAVA.x, CAVA.z, 2.52, 1, 0, CAVA.fondo, .13, h => mix(146, 60, h / CAVA.fondo), 1);
/** In cima la spirale lascia il posto a una curva larga, che entra dritta fra i due pali con i catarifrangenti: misure nel riferimento della vetta */
const ARRIVO = [[18.3, 22.7, 2.1], [9.3, 21.5, .7], [2.6, 15.6, 0], [0, 7, 0]].map(([x, z, giu]) => { const g = POSTI[1].rot, c = Math.cos(g), q = Math.sin(g); return [MONTE.x + x * c + z * q, MONTE.z - x * q + z * c, 1, MONTE.alto - giu]; });
/** Le altre strade: da e a dicono su quale strada già fatta si innestano (la quota lì combacia); stretta: gola con le pareti addosso. quote: true = quella scritta nei punti. */
const STRADE = [
  { nome: 'cava', da: true, punti: [[186, -372, 1], [250, -425, 1], [340, -515, 1], [470, -590, 1], [600, -655, 1], [672, -715, 1], ...DISCESA, [CAVA.x + 22, CAVA.z - 26, 1, CAVA.fondo], [CAVA.x + 11, CAVA.z - 12.5, 1, CAVA.fondo]], quote: true },
  { nome: 'gola', da: true, punti: [[352, -92, 3], [425, -72, 1], [520, -18, 1], [600, 22, 1], [672, -4, 1], [738, 18, 1], [784, 34, 1]], stretta: true },
  { nome: 'dune', da: true, punti: [[316, 292, 2], [372, 335, 2], [418, 425, 2], [500, 505, 2], [560, 570, 2], [604, 622, 2], [628, 668, 2]] },
  { nome: 'monte', da: true, punti: [[-317, 302, 1], [-332, 400, 1], [-362, 510, 1], [-380, 580, 1], ...SALITA.slice(0, 60), ...ARRIVO], quote: true },
  { nome: 'sale', da: true, punti: [[-300, -450, 1], [-372, -500, 1], [-450, -565, 1], [-520, -612, 1], [-560, -632, 1]] },
  { nome: 'est', da: true, a: true, punti: [[585, -648, 1], [690, -585, 1], [835, -500, 1], [905, -350, 1], [890, -180, 3], [908, -20, 3], [902, 150, 3], [880, 300, 1], [872, 440, 1], [900, 580, 2], [880, 740, 2], [790, 870, 2], [620, 912, 2], [440, 885, 0], [230, 905, 0], [20, 880, 0], [-160, 840, 0], [-290, 760, 1], [-335, 640, 1], [-364, 520, 1]] },
  { nome: 'ovest', da: true, punti: [[-350, 470, 1], [-450, 392, 1], [-600, 352, 1], [-745, 330, 0], [-862, 235, 0], [-900, 70, 0], [-898, -110, 0], [-880, -290, 0], [-820, -410, 1], [-745, -478, 1], [-715, -508, 1]] },
  { nome: 'sosta', segno: true, punti: [[-330, -110, 1], [-319, -99.5, 1], [-306, -97, 1], [-288, -96, 1], [-306, -95, 1], [-319, -92.5, 1], [-330, -82, 1]] },
  { nome: 'sud', da: false, a: true, punti: [[-505, -770, 1], [-400, -835, 2], [-250, -880, 2], [-90, -862, 2], [60, -890, 2], [220, -858, 1], [370, -872, 1], [490, -800, 1], [545, -710, 1], [600, -655, 1]] },
  { nome: 'viadotto', da: true, punti: [[20, 881, 0], [42, 985, 0], [112, 1085, 1], [58, 1195, 1], [94, 1310, 0], [90, 1428, 0]] },
  { nome: 'raffineria', da: true, punti: [[893, 200, 1], [980, 214, 1], [1085, 292, 1], [1185, 330, 0], [1295, 392, 0], [1424, 424, 0]] },
  { nome: 'citta', da: true, punti: [[-900, 70, 0], [-985, 62, 0], [-1085, 128, 0], [-1190, 150, 1], [-1300, 214, 0], [-1433, 250, 0]] },
  { nome: 'diga', da: true, punti: [[-90, -862, 1], [-112, -950, 1], [-66, -1060, 1], [-104, -1180, 1], [-152, -1290, 1], [-152, -1390, 1], [-141, -1480, 1]] },
  { nome: 'arena', da: true, punti: [[835, -500, 1], [940, -542, 1], [1060, -640, 1], [1150, -790, 3], [1165, -960, 3], [1250, -1120, 1], [1330, -1268, 1], [1427, -1396, 1]] },
  // il grande giro delle terre nuove: la quota si adatta alle strade che incrocia
  { nome: 'grande', chiusa: true, R: 74, punti: [[1330, 400, 0], [1352, 640, 0], [1300, 900, 2], [1195, 1085, 2], [1085, 1240, 2], [900, 1330, 2], [670, 1296, 1], [420, 1372, 1], [110, 1300, 0], [-150, 1246, 0], [-380, 1395, 1], [-600, 1480, 1], [-820, 1400, 3], [-985, 1235, 3], [-1250, 1150, 3], [-1400, 960, 3], [-1560, 700, 1], [-1450, 450, 1], [-1300, 210, 0], [-1302, -30, 0], [-1395, -210, 0], [-1430, -400, 1], [-1372, -590, 1], [-1476, -790, 1], [-1500, -1000, 1], [-1395, -1232, 1], [-1150, -1402, 1], [-860, -1562, 1], [-600, -1590, 1], [-390, -1420, 1], [-120, -1300, 0], [180, -1322, 0], [500, -1420, 2], [760, -1510, 2], [1000, -1560, 1], [1190, -1430, 1], [1330, -1280, 1], [1470, -1110, 3], [1548, -900, 3], [1512, -700, 3], [1572, -500, 3], [1500, -300, 3], [1402, -90, 1], [1442, 160, 1]] },
  { nome: 'rettilineo', segno: true, punti: [[-1830, -1100, 1], [-1235, -1465, 1], [-640, -1830, 1]] },
];

/** Spline chiusa o aperta, un punto al metro: { x, z, tx, tz, l, s, y? } */
function linea(K, chiusa) {
  const n = K.length, pt = [], P = i => chiusa ? K[(i + n) % n] : K[lim(i, 0, n - 1)]; let l = 0;
  for (let i = 0; i < (chiusa ? n : n - 1); i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), m = Math.ceil(ipo(c[0] - b[0], c[1] - b[1]));
    for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); const o = { x: f(0), z: f(1), s: b[2] }; if (b[3] !== undefined && c[3] !== undefined) o.q = mix(b[3], c[3], t); pt.push(o); }
  }
  const np = pt.length; for (let i = 0; i < np; i++) { const p = pt[i], q = chiusa ? pt[(i + 1) % np] : pt[Math.min(np - 1, i + 1)], o = q === p ? pt[i - 1] : p, dx = q.x - o.x, dz = q.z - o.z, h = ipo(dx, dz) || 1; p.tx = dx / h; p.tz = dz / h; p.l = l; l += h; }
  for (let i = 0; i < np; i++) { const w = [0, 0, 0, 0]; for (let k = -30; k <= 30; k += 6) w[pt[chiusa ? (i + k + np) % np : lim(i + k, 0, np - 1)].s] += 1 / 11; pt[i].w = w; }
  return pt;
}
/** Media mobile ripetuta tre volte. */
function ammorbidisci(h, chiusa, R = 26) { const n = h.length, c = i => chiusa ? (i + n * 2) % n : lim(i, 0, n - 1); for (let g = 0; g < 3; g++) { const o = new Float32Array(n); let s = 0; for (let k = -R; k <= R; k++) s += h[c(k)]; for (let i = 0; i < n; i++) { o[i] = s / (2 * R + 1); s += h[c(i + R + 1)] - h[c(i - R)]; } h = o; } return h; }

// ------------------------------------------------------------------ campi lenti: calcolati ogni 4 punti e poi allargati con una cubica (il rumore costa caro)
const G4 = N / 4 + 3;
function lento(f) { // -> righe già allargate in x: G4 righe da N
  const C = new Float32Array(G4 * G4), o = new Float32Array(G4 * N); for (let j = 0; j < G4; j++) for (let i = 0; i < G4; i++) C[j * G4 + i] = f((i - 1) * 4 * PS - M, (j - 1) * 4 * PS - M);
  for (let j = 0; j < G4; j++) for (let i = 0; i < N; i++) { const a = i >> 2, W = PESI[i & 3], r = j * G4 + a; o[j * N + i] = C[r] * W[0] + C[r + 1] * W[1] + C[r + 2] * W[2] + C[r + 3] * W[3]; }
  return o;
}
const PESI = [0, .25, .5, .75].map(t => [(-t + 2 * t * t - t ** 3) / 2, (2 - 5 * t * t + 3 * t ** 3) / 2, (t + 4 * t * t - 3 * t ** 3) / 2, (t ** 3 - t * t) / 2]);
function riga(C, j, o) { const a = (j >> 2) * N, W = PESI[j & 3], [p, q, r, s] = W; for (let i = 0; i < N; i++) o[i] = C[a + i] * p + C[a + N + i] * q + C[a + 2 * N + i] * r + C[a + 3 * N + i] * s; return o; }

const base = (x, z) => { const f = liscia(470, 760, Math.max(Math.abs(x), Math.abs(z))); return fbm(x / 270 + 3.1, z / 270 - 1.7, 3) * 9 + fbm(x / 70, z / 70, 3) * 1.5 + (f > 0 ? f * fbm(x / 520 - 8, z / 520 + 3, 2) * 16 : 0); };

/** Dove c'è qualcosa di nuovo da calcolare, a quadri di 32 metri: [x0, x1, z0, z1] degli stessi rettangoli controllati qui sotto. */
const TERRE = new Uint8Array(128 * 128); for (const [a, b, c, d] of [[720, 2050, 780, 2050], [-2050, -600, 660, 2050], [-760, 1100, 1500, 2050], [-2050, -960, -560, 860], [-2050, -930, -1010, -250], [-2050, -330, -2050, -930], [-560, 290, -2050, -900], [270, 1190, -2050, -1250], [1200, 2050, -2050, -1180], [1060, 2050, -1330, -560], [1210, 2050, -690, 70], [1080, 2050, 60, 900], [-170, 350, 1240, 1760]]) for (let j = Math.max(0, Math.floor((c + M) / 32 - .1)); j <= Math.min(127, (d + M) / 32 + .1); j++) for (let i = Math.max(0, Math.floor((a + M) / 32 - .1)); i <= Math.min(127, (b + M) / 32 + .1); i++) TERRE[j * 128 + i] = 1;

/** Le terre oltre gli 800 metri dal centro. E: [quota, duna, torri, roccia] in entrata; in uscita anche [pareti, stacco, sale, nera, rossa, ocra]. Sta fuori da genera() perché così il motore la traduce meglio: metà del tempo. */
function terreNuove(x, z, wx, wz, dd, nn, ri, QUOTE, yPiana, E) {
  let y = E[0], duna = E[1], bt = E[2], roc = E[3], pareti = 0, stacco = 0, bassa = 0, nera = 0, rossa = 0, ocra = 0; const lib = liscia(12, 30, dd), lib1 = liscia(9, 21, dd);
  // il mare di dune, a nord-est: creste lunghe alte fino a 35 metri, con le onde piccole sulla schiena
  if (x > 720 && z > 780) { const d = 1 - liscia(.76, 1.04, ipo((x + wx * 1.3 - MARE.x) / MARE.a, (z + wz * 1.3 - MARE.z) / MARE.b)); if (d > .001) { const u = (x * .42 + z * .91 + wz * 1.5 + wx * .7) / 240, t = u - Math.floor(u), am = 12 + 24 * liscia(-.28, .30, rum(x / 330 + 7, z / 330 - 3)), pr = t < .66 ? liscia(0, .66, t) : liscia(0, .34, 1 - t), u2 = (x * .80 - z * .60 + wx * 1.5 + wz * 1.9) / 64, t2 = u2 - Math.floor(u2), p2 = t2 < .66 ? liscia(0, .66, t2) : liscia(0, .34, 1 - t2); y += d * mix(.45, 1, liscia(12, 44, dd)) * (pr * am + p2 * 2.8 * (1 - pr * .6) + 1.5 + rum(x / 19, z / 19) * .5); duna = Math.max(duna, d); bt *= 1 - d; } }
  // il labirinto, a nord-ovest: un altopiano rosso tagliato da corridoi che si incrociano
  if (x < -600 && z > 660) { const d = 1 - liscia(.80, 1.03, ipo((x + wx - LABI.x) / LABI.a, (z + wz - LABI.z) / LABI.b)); if (d > .001) { const a = Math.abs(rum((x + wx * .6) / 165 + 30, (z + wz * .6) / 165 + 2)), b = Math.abs(rum((x - wz * .5) / 128 - 12, (z + wx * .5) / 128 + 40)), m = liscia(.075, .145, a + nn * .05) * liscia(.085, .16, b + nn * .05); pareti = Math.max(pareti, m * liscia(.05, .55, d) * lib1 * (31 + nn * 40)); y = mix(y, y * .4 + 1, d); rossa = Math.max(rossa, d); bt *= 1 - d; } }
  // i tavolati alti, a nord
  if (z > 1500 && x > -760 && x < 1100) { const d = 1 - liscia(.8, 1.05, ipo((x + wx - TAVOLE.x) / TAVOLE.a, (z + wz - TAVOLE.z) / TAVOLE.b)); if (d > .001) { pareti = Math.max(pareti, liscia(.015, .10, ri + nn * .10) * d * lib * liscia(112, 150, ipo(x - VIAD.x, z - VIAD.z) + nn * 26) * (54 + nn * 50)); rossa = Math.max(rossa, d * .6); bt *= 1 - d; } }
  // la scarpata della città: un gradino di 22 metri verso il vecchio mondo, che diventa una salita lunga dove passa la strada
  if (x < -960 && z > -560 && z < 860) { const d = (1 - liscia(280, 560, Math.abs(z - 150 + wz * .8))), a = x + wx * .7 + nn * 50, netto = 1 - liscia(-1268, -1254, a), dolce = 1 - liscia(-1250, -1010, a), g = liscia(16, 60, dd); if (d > 0) { y += 22 * d * mix(dolce, netto, g); stacco = d * g * netto * (1 - netto) * 4; const c = 1 - liscia(110, 230, ipo(x - CITTA.x, z - CITTA.z)); y = mix(y, QUOTE.citta, c); bt *= 1 - c; } }
  // la schiena: una cresta scura da scavalcare, la strada passa in una sella
  if (x < -930 && z > -1010 && z < -250) { const e = z + 655 - (x + 1430) * .16 + wz * 1.2, d = 1 - liscia(-1130, -950, x), h = Math.exp(-((e / 200) ** 2)) * d; y += h * (mix(36, 46, liscia(14, 44, dd)) + fbm(x / 90, z / 90, 3) * 26 * liscia(14, 44, dd)); pareti = Math.max(pareti, Math.exp(-((e / 42) ** 2)) * d * liscia(16, 60, dd) * (17 + nn * 40)); nera = Math.max(nera, h); bt *= 1 - Math.min(1, h * 2); }
  // la distesa di sale, a sud-ovest: piatta per un chilometro e mezzo
  if (x < -330 && z < -930) { const a = x + wx * .5 - PIANA.x, b = z + wz * .5 - PIANA.z, r = ipo((a * PIANA.tx + b * PIANA.tz) / PIANA.a, (a * PIANA.tz - b * PIANA.tx) / PIANA.b), d = 1 - liscia(1, 1.32, r); if (d > 0) { y = mix(y, yPiana, d); bt *= 1 - d; bassa = 255 * (1 - liscia(.93, 1.05, r + fbm(x / 40, z / 40, 2) * .14)); } }
  // la gola della diga: pareti dritte a 46 metri dal centro, dietro la conca vuota, davanti il letto del fiume asciutto
  if (x > -560 && x < 290 && z < -900) { const X = x - DIGA.x, Z = z - DIGA.z, d = 1 - liscia(.72, 1, ipo(X / 350, (Z + 95) / 300) + nn * .16), l = 44.6 + 105 * liscia(70, 190, -Z) + 34 * liscia(70, 170, Z) + nn * 14 * liscia(50, 90, Math.abs(Z)), sp = 1 - liscia(9, 14, Math.abs(Z + 25)), m = liscia(l - .3 * sp, l + 5.5 - 2.1 * sp, Math.abs(X)); if (d > 0) { y = mix(y, QUOTE.diga, Math.min(1, d * 2.2)); pareti = Math.max(pareti, Math.min(1, d * 1.6) * Math.max(m, liscia(205, 235, -Z + nn * 30)) * (Math.abs(Z) < 70 ? 1 : lib) * (37 + nn * 26 * liscia(40, 90, Math.abs(Z)))); bt *= 1 - d; }
    if (Z > 12) { const e = Math.abs(X - 27 - 16 * Math.sin(Z / 74) * liscia(40, 130, Z) - 40 * liscia(170, 420, Z)), f = liscia(12, 60, Z) * (1 - liscia(480, 590, Z)), c = (1 - liscia(7, 15, e + nn * 5)) * f; y -= c * 3.1; ocra = Math.max(ocra, (1 - liscia(12, 30, e)) * f); if (c > .3) roc = Math.max(roc, liscia(-.05, .25, nn) * .6); } else if (Z < -70) ocra = Math.max(ocra, d); }
  // le dune basse e rosse, a sud
  if (x > 270 && x < 1190 && z < -1250) { const d = 1 - liscia(.74, 1.04, ipo((x + wx - ROSSE.x) / ROSSE.a, (z + wz - ROSSE.z) / ROSSE.b)); if (d > .001) { const u = (x * .93 - z * .36 + wx * 1.6) / 84, t = u - Math.floor(u), pr = t < .66 ? liscia(0, .66, t) : liscia(0, .34, 1 - t); y += d * mix(.4, 1, liscia(12, 44, dd)) * (pr * (6 + 8 * (rum(x / 120 - 4, z / 120) + .5)) + 1); duna = Math.max(duna, d); rossa = Math.max(rossa, d); bt *= 1 - d; } }
  // l'arena dentro un cratere: orlo rialzato, fondo piatto
  if (x > 1200 && z < -1180) { const r = ipo(x - ARENA.x, z - ARENA.z) + nn * 16, d = 1 - liscia(95, 260, r); if (d > 0) { y = mix(y, QUOTE.arena, d) + liscia(66, 134, r) * (1 - liscia(134, 215, r)) * 21 * mix(.12, 1, liscia(12, 46, dd)); roc = Math.max(roc, liscia(82, 104, r) * (1 - liscia(140, 175, r)) * .7); nera = Math.max(nera, d * .8); bt *= 1 - d; } }
  // le colline brulle: schiene scavate dall'acqua, a sud-est
  if (x > 1060 && z < -560 && z > -1330) { const d = 1 - liscia(.72, 1.05, ipo((x + wx - BRULLE.x) / BRULLE.a, (z + wz - BRULLE.z) / BRULLE.b)); if (d > .001) { const a = 1 - Math.min(1, Math.abs(rum(x / 96 + 60, z / 96)) * 2.3), b = 1 - Math.min(1, Math.abs(rum(x / 41, z / 41 + 70)) * 2.3); y += d * (a * a * 19 + b * b * 6 * (.3 + a) - 4) * mix(.22, 1, lib); roc = Math.max(roc, d * .62 * liscia(.25, .7, a)); ocra = Math.max(ocra, d); rossa = Math.max(rossa, d * .4); bt *= 1 - d; } }
  // le dita: pinnacoli di roccia a est, uno per casella
  if (x > 1210 && z > -690 && z < 70) { const d = 1 - liscia(.80, 1.02, ipo(x + wx - DITA.x, z + wz - DITA.z) / DITA.r); if (d > .001) { const C = 52, X = x + wx * .9, Z = z + wz * .9, ci = Math.floor(X / C), cj = Math.floor(Z / C); let m = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const a = ci + u, b = cj + v; let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; if ((h & 7) === 7) continue; const qx = (a + .2 + (h >>> 3 & 255) / 425) * C, qz = (b + .2 + (h >>> 11 & 255) / 425) * C, R = 6 + (h >>> 19 & 15) * .5, e = ipo(X - qx, Z - qz) + nn * 7; if (e < R + 7) m = Math.max(m, (1 - liscia(R, R + 6.5, e)) * (15 + (h >>> 23 & 31) * .95) * liscia(10 + R * .5, 20 + R * .5, dd)); } pareti = Math.max(pareti, m * d); rossa = Math.max(rossa, d * .8); y += d * rum(x / 60, z / 60) * 5; bt *= 1 - d; } }
  // la piana della raffineria: terra nera e piatta
  if (x > 1080 && z > 60 && z < 900) { const d = 1 - liscia(170, 380, ipo(x - RAFF.x, z - RAFF.z) + wx * .8); if (d > 0) { y = mix(y, QUOTE.raffineria, d * .85); nera = Math.max(nera, d); bt *= 1 - d; } }
  // il viadotto: la linea della strada sopraelevata resta piana fino a 165 metri, da tutte e due le parti: è la rincorsa del salto, e dove si atterra
  if (x > -200 && x < 380 && z > 1300 && z < 1700) { const e = ipo(x - VIAD.x, z - VIAD.z), a = Math.abs(x - VIAD.x), b = Math.abs(z - VIAD.z - 13), k = (1 - liscia(172, 250, a)) * (1 - liscia(9, 62, b)); if (e < 260) bt *= liscia(150, 260, e); if (k > 0) y = mix(y, QUOTE.viadotto, k); const c = (1 - liscia(185, 240, a)) * (1 - liscia(20, 48, b)); if (c > 0) { pareti *= 1 - c; roc *= 1 - c; } }
  E[0] = y; E[1] = duna; E[2] = bt; E[3] = roc; E[4] = pareti; E[5] = stacco; E[6] = bassa; E[7] = nera; E[8] = rossa; E[9] = ocra;
}

export function genera(avanza = () => {}) {
  const NN = N * N, H = new Float32Array(NN), dist = new Float32Array(NN).fill(1e4), quale = new Uint16Array(NN), sup = new Uint8Array(NN * 4), RG = 44;
  // ---- strade: punti e distanza di ogni cella dalla più vicina
  const strade = [{ nome: 'anello', chiusa: true, pt: linea(PERCORSO, true) }, ...STRADE.map(s => ({ ...s, punti: undefined, pt: linea(s.punti, false) }))], tutti = [], celle = [];
  // un punto ogni 8 metri dà il vicino approssimato, poi la proiezione sulla tangente lo rende esatto
  const D = new Float32Array(NN), Q = new Uint16Array(NN), A = new Uint8Array(NN), idx = new Int32Array(500000), PASSO = 8; // A: celle già toccate da questa strada
  for (const s of strade) {
    const pt = s.pt, p0 = tutti.length, np = pt.length; for (const p of pt) tutti.push(p); s.p0 = p0; let ni = 0; const X = Float64Array.from(pt, p => p.x + M), Z = Float64Array.from(pt, p => p.z + M), TX = Float64Array.from(pt, p => p.tx), TZ = Float64Array.from(pt, p => p.tz), R2 = (RG + 2) * (RG + 2);
    for (let i = 0; i < np + PASSO - 1; i += PASSO) {
      const e = Math.min(i, np - 1), px = X[e], pz = Z[e], j0 = Math.max(0, Math.ceil((pz - RG - 2) / PS)), j1 = Math.min(N - 1, Math.floor((pz + RG + 2) / PS));
      for (let j = j0; j <= j1; j++) { const dz = j * PS - pz, w = Math.sqrt(R2 - dz * dz), k0 = Math.max(0, Math.ceil((px - w) / PS)), k1 = Math.min(N - 1, Math.floor((px + w) / PS)); for (let id = j * N + k0, dx = k0 * PS - px, f = j * N + k1; id <= f; id++, dx += PS) { const d = dx * dx + dz * dz; if (A[id] === 0) { A[id] = 1; idx[ni++] = id; D[id] = d; Q[id] = e; } else if (d < D[id]) { D[id] = d; Q[id] = e; } } }
    }
    const I = idx.slice(0, ni).sort(), d = new Float32Array(ni), q = new Uint16Array(ni); let m = 0;
    for (let c = 0; c < ni; c++) { const id = I[c], x = id % N * PS, z = ((id / N) | 0) * PS; A[id] = 0; let i = Q[id]; for (let g = 0; g < 3; g++) { let k = Math.round((x - X[i]) * TX[i] + (z - Z[i]) * TZ[i]); if (k === 0) break; k += i; i = s.chiusa ? (k + np) % np : k < 0 ? 0 : k >= np ? np - 1 : k; } const e = ipo(x - X[i], z - Z[i]); if (e > RG) continue; I[m] = id; d[m] = e; q[m++] = i; if (e < dist[id]) { dist[id] = e; quale[id] = p0 + i; } }
    celle.push({ I: I.subarray(0, m), d: d.subarray(0, m), q: q.subarray(0, m) });
  }
  avanza(.2);
  const stretta = new Uint8Array(tutti.length); for (const s of strade) if (s.stretta) stretta.fill(1, s.p0, s.p0 + s.pt.length);

  // ---- forme grandi
  const B = lento(base), WX = lento((x, z) => rum(x / 130, z / 130) * 60), WZ = lento((x, z) => rum(x / 130 + 9, z / 130 + 4) * 60), SA = lento((x, z) => fbm(x / 60 + 3, z / 60 + 12, 3)), BT = lento((x, z) => fbm(x / 150 + 20, z / 150 - 7, 3)); avanza(.35);
  const rB = new Float32Array(N), rX = new Float32Array(N), rZ = new Float32Array(N), rS = new Float32Array(N), rT = new Float32Array(N);
  const yLago = base(LAGO.x, LAGO.z) - 3.2, yCava = base(CAVA.x, CAVA.z) * .5, yMonte = base(MONTE.x, MONTE.z) * .3, sale = new Uint8Array(512 * 512), zona = new Uint8Array(512 * 512 * 4), TI = lento((x, z) => fbm(x / 210 - 4, z / 210 + 9, 3)), NB = lento((x, z) => fbm(x / 62 + 8, z / 62 + 2, 3) * .5), rN = new Float32Array(N), rI = new Float32Array(N);
  const E = new Float64Array(10), quota = p => base(p.x, p.z), QUOTE = { viadotto: quota(VIAD) - 2, raffineria: quota(RAFF), citta: quota(CITTA) * .5 + 23, diga: quota(DIGA) * .3 - 3, arena: quota(ARENA) - 4 }, yPiana = quota(PIANA) - 3;
  const RGB = new Float64Array(3), tinta = (u, v, w, t) => { if (t > 0) { RGB[0] *= mix(1, u, t); RGB[1] *= mix(1, v, t); RGB[2] *= mix(1, w, t); } };
  const formaRiga = j => { // una riga per chiamata: così il motore la ottimizza bene già dal primo avvio
    const z = j * PS - M; riga(B, j, rB); riga(WX, j, rX); riga(WZ, j, rZ); riga(SA, j, rS); riga(BT, j, rT); riga(TI, j, rI); riga(NB, j, rN);
    for (let k = 0; k < N; k++) {
      const id = j * N + k, x = k * PS - M, wx = rX[k], wz = rZ[k], dd = dist[id], fuori = Math.max(Math.abs(x), Math.abs(z)); let y = rB[k], duna = 0, mesa = 0, roc = 0, bt = fuori > 500 ? liscia(500, 640, fuori) : 0, bassa = 0, nera = 0, rossa = 0, ocra = 0;
      if (fuori < 1120) { // le forme del vecchio mondo non arrivano più in là
      // dune: quelle dell'anello e quelle alte della nave
      if (x > -60 && x < 540 && z > -60 && z < 540) { duna = 1 - liscia(150, 255, ipo(x + wx * 0.8 - 235, z + wz * 0.8 - 235)); if (duna > 0.001) { const u = (x * 0.8 + z * 0.6 + wx * 0.9) / 62, t = u - Math.floor(u), am = 3.2 + 4.8 * (rum(x / 95 + 40, z / 95) + 0.5), pr = t < 0.68 ? liscia(0, 0.68, t) : liscia(0, 0.32, 1 - t); y += duna * (pr * am + 1.2 + rum(x / 17, z / 17) * 0.35); } }
      if (x > 340 && z > 390) { const r = ipo(x + wx * .6 - NAVE.x, z + wz * .6 - NAVE.z), d = 1 - liscia(190, 290, r); if (d > .001) { const u = (x * .55 + z * .84 + wz * 1.1) / 104, t = u - Math.floor(u), am = 8 + 9 * (rum(x / 140 + 11, z / 140) + .5), pr = t < .70 ? liscia(0, .70, t) : liscia(0, .30, 1 - t); y += d * (pr * am + 1.5 + rum(x / 19, z / 19) * .5); duna = Math.max(duna, d); bt *= 1 - d; } }
      // montagna: cono a gradoni con costoni di roccia, la strada le gira attorno
      if (x < -300 && z > 350) { const r = ipo(x - MONTE.x, z - MONTE.z); if (r < 330) { const dentro = liscia(20, 60, r), a = quotaMonte(r + (wx * .22 + rum(x / 34, z / 34) * 15) * dentro), k0 = 1 - liscia(225, 325, r), libera = liscia(7, 26, dd); let h = a; if (h > 2) { const g = 11, q = h / g + rum(x / 31, z / 31) * .5, f = Math.floor(q), e = q - f, gr = (f + liscia(.35, .95, e) - rum(x / 31, z / 31) * .5) * g; h = mix(h, gr, .75 * dentro * (.25 + .75 * libera)) + (fbm(x / 13, z / 13, 3) * 3.4 + Math.abs(rum(x / 22 + 5, z / 22)) * 5) * libera * dentro * Math.min(1, h / 12); } y = mix(y, yMonte, k0) + h; roc = Math.max(roc, liscia(3, 9, a) * (.35 + .65 * libera)); bt *= 1 - k0; } }
      // cava a gradoni
      if (x > 560 && z < -560) { const dx = x - CAVA.x, dz = z - CAVA.z, r = ipo(dx, dz) + rum(x / 26, z / 26) * 7 * liscia(40, 60, ipo(dx, dz)) + rum(x / 7, z / 7) * 1.2; const k0 = 1 - liscia(150, 235, r); if (k0 > 0) { const g = liscia(45, 50, r) + liscia(80, 86, r) + liscia(114, 121, r); y = mix(y, yCava, k0) + CAVA.fondo * (1 - g / 3) + (5.5 + rum(x / 15, z / 15) * 5) * Math.exp(-(((r - 146) / 13) ** 2)) * liscia(9, 24, dd); roc = Math.max(roc, (1 - liscia(120, 134, r)) * .75); bt *= 1 - k0; } }
      // lago salato
      if (x < -390 && z < -390) { const r = ipo(x + wx * .45 - LAGO.x, z + wz * .45 - LAGO.z), k0 = 1 - liscia(LAGO.r - 5, LAGO.r + 75, r); if (k0 > 0) { y = mix(y, yLago, k0); bt *= 1 - k0; if ((j & 3) === 1 && (k & 3) === 1) sale[(j >> 2) * 512 + (k >> 2)] = 255 * (1 - liscia(LAGO.r - 16, LAGO.r + 10, r + fbm(x / 22, z / 22, 2) * 22)); } }
      }
      // le terre nuove
      let pareti = 0, stacco = 0; if (fuori > 800 && TERRE[(j >> 4) * 128 + (k >> 4)]) { E[0] = y; E[1] = duna; E[2] = bt; E[3] = roc; terreNuove(x, z, wx, wz, dd, rN[k], rI[k], QUOTE, yPiana, E); y = E[0]; duna = E[1]; bt = E[2]; roc = E[3]; pareti = E[4]; stacco = E[5]; bassa = E[6]; nera = E[7]; rossa = E[8]; ocra = E[9]; }
      // altopiani: canyon dell'anello, gola, bordo del mondo, torri di roccia sparse
      const bordo = fuori > 1840 ? Math.max(Math.abs(x + wx * 0.35), Math.abs(z + wz * 0.35)) : 0, dentro = fuori < 1120, cany = dentro && x > 40 && x < 640 && z > -500 && z < 170 ? 1 - liscia(150, 260, ipo(x + wx * 0.5 - 330, (z + wz * 0.5 + 170) * 0.85)) : 0, gol = dentro && x > 440 && z > -210 && z < 290 ? 1 - liscia(.60, 1, ipo((x + wx * .35 - 735) / 262, (z + wz * .35 - 34) / 172)) : 0, tor = bt > 0 ? liscia(.30, .40, rT[k]) * bt : 0;
      if (fuori > 2000) mesa = 44 + rN[k] * 46 + rum(x / 23, z / 23) * 3; // oltre il ciglio non ci arriva nessuno: basta una forma alla buona
      else if (bordo > 1910 || cany > 0 || gol > 0 || tor > .001 || pareti > .1) {
        const st = stretta[quale[id]] && dd < 44, lib = st ? liscia(6.5, 17, dd) : liscia(13, 31, dd), nn = cany > 0 || gol > 0 ? fbm(x / 62 + 8, z / 62 + 2, 4) * 0.5 : rN[k], pad = gol > 0 ? liscia(23, 36, ipo(x - GOLA.x, z - GOLA.z) + nn * 14) : 1;
        mesa = Math.max(cany > 0 ? liscia(0.42, 0.78, cany * 0.95 + nn * 0.55) * lib * 27 : 0, pareti, bordo > 1890 ? liscia(1944, 1984, bordo + nn * 60) * (44 + nn * 46) : 0, gol > 0 ? liscia(.18, .52, gol * .95 + nn * .5) * lib * pad * (40 + nn * 22) : 0, tor * lib * (21 + nn * 30));
        if (mesa > 0.2) { const g = 7.5, w = rum(x / 23, z / 23) * 0.35, q = mesa / g + w, f = Math.floor(q), r = q - f; mesa = Math.max(0, (f + liscia(0.55, 0.98, r) * 0.86 + r * 0.14 - w) * g) + fbm(x / 9, z / 9, 2) * 1.1 * Math.min(1, mesa / 5); }
      }
      if ((j & 3) === 1 && (k & 3) === 1) { // tinta: rossa nella gola, dorata sulle dune, scura sul monte, grigia nella cava, chiara attorno al sale
        const c = rI[k], dM = x < -300 && z > 350 ? 1 - liscia(200, 330, ipo(x - MONTE.x, z - MONTE.z)) : 0, dC = x > 560 && z < -560 ? 1 - liscia(120, 200, ipo(x - CAVA.x, z - CAVA.z)) : 0, dL = x < -350 && z < -350 ? 1 - liscia(LAGO.r, LAGO.r + 150, ipo(x - LAGO.x, z - LAGO.z)) : 0, q = ((j >> 2) * 512 + (k >> 2)) * 4;
        RGB[0] = 1 + c * .20; RGB[1] = 1 + c * .10; RGB[2] = 1 - c * .06; const m = tinta; m(1.10, 1.05, .90, duna); m(1.16, .88, .74, gol); m(1.20, .86, .72, rossa); m(.60, .60, .66, nera); m(1.12, 1.10, 1.02, ocra); m(1.05, .95, .88, cany); m(.80, .76, .78, dM); m(.86, .87, .86, dC); m(1.13, 1.16, 1.20, dL); m(.94, .92, .95, bordo > 0 ? liscia(1920, 1980, bordo) : 0); if (bassa > 0) { sale[q >> 2] = Math.max(sale[q >> 2], bassa * (1 - liscia(.5, 4, mesa))); m(1.13, 1.16, 1.20, bassa / 255); }
        zona[q] = Math.min(255, RGB[0] * 128); zona[q + 1] = Math.min(255, RGB[1] * 128); zona[q + 2] = Math.min(255, RGB[2] * 128); zona[q + 3] = sale[q >> 2];
      }
      H[id] = y + mesa; if (stacco > .15) roc = Math.max(roc, liscia(.15, .6, stacco)); if (mesa > 0.6) roc = Math.max(roc, liscia(0.6, 2.2, mesa));
      let wS = dd < 40 ? duna : Math.max(duna, liscia(0.26, 0.42, rS[k]) * 0.85); wS = Math.min(1 - roc, wS); const q = id * 4; sup[q + 2] = wS * 255; sup[q + 3] = roc * 255;
    }
  };
  for (let j = 0; j < N; j++) formaRiga(j);
  avanza(.6);
  const leggi = (x, z) => { const u = lim((x + M) / PS, 0, N - 1.001), v = lim((z + M) / PS, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, r = j * N + i; return (H[r] * (1 - a) + H[r + 1] * a) * (1 - b) + (H[r + N] * (1 - a) + H[r + N + 1] * a) * b; };

  // ---- piazzole piatte dei posti e poi le strade, una dopo l'altra: ognuna parte dalla quota di ciò che c'è già
  const piazza = (p, y, d0) => { const R = p.raggio, R1 = R + (p.sfuma || 15), x0 = Math.round((p.x + M) / PS), z0 = Math.round((p.z + M) / PS), G = Math.ceil(R1 / PS) + 1; for (let j = z0 - G; j <= z0 + G; j++) for (let k = x0 - G; k <= x0 + G; k++) { if (j < 0 || k < 0 || j >= N || k >= N) continue; const id = j * N + k, r = ipo(k * PS - M - p.x, j * PS - M - p.z), m = (1 - liscia(R, R1, r)) * (d0 ? liscia(d0[0], d0[1], dist[id]) : 1); if (m <= 0) continue; H[id] = mix(H[id], y, m); if (p.terra !== false) { const q = id * 4; sup[q + 2] *= 1 - m; sup[q + 3] *= 1 - m; } } p.y = y; };
  const posti = POSTI.map(p => ({ ...p }));
  const orlo = new Uint8Array(NN); // quanto si è dentro il bordo dell'asfalto: 128 = sul bordo, 32 = un metro. Il bordo vero lo rifinisce lo shader
  strade.forEach((s, n) => {
    if (s.segno) { for (const p of s.pt) p.y = leggi(p.x, p.z); return; }
    const pt = s.pt, np = pt.length, { I, d, q: Q } = celle[n], L = pt[np - 1].l;
    if (n === 1) { const [st, ve, ca, na, ae, po, ...nuovi] = posti; let v = pt[0], m = 1e9; for (const p of strade[0].pt) { const e = ipo(p.x - st.x, p.z - st.z); if (e < m) { m = e; v = p; } } piazza(st, v.y, [6.5, 12]); piazza(ve, MONTE.alto + yMonte); piazza(ca, CAVA.fondo + yCava); na.sfuma = 34; na.terra = false; piazza(na, leggi(na.x, na.z) * .4 + base(na.x, na.z) * .6); ae.terra = false; piazza(ae, yLago); piazza(po, base(po.x, po.z)); for (const p of nuovi) piazza(p, QUOTE[p.id]); }
    // quota della strada. Nell'anello chiuso le gobbe si spengono dove la fine tocca l'inizio, altrimenti lì resta un gradino
    const grezza = Float32Array.from(pt, p => n ? leggi(p.x, p.z) : base(p.x, p.z)); let h = ammorbidisci(grezza, s.chiusa, s.R);
    if (n && s.chiusa) { // dove passa sopra un'altra strada sta alla sua stessa quota: niente gradini agli incroci
      const fatte = strade.slice(0, n).filter(q => !q.segno && q.nome !== 'anello'), L = pt[np - 1].l; for (const q of fatte) { let v = null; for (let i = 0; i < np; i += 10) { const { x, z } = pt[i]; for (let k = 0; k < q.pt.length; k += 10) { const p = q.pt[k], e = Math.abs(p.x - x) + Math.abs(p.z - z); if (e < 22) for (let a = Math.max(0, i - 12); a < Math.min(np, i + 13); a++) for (let b = Math.max(0, k - 12); b < Math.min(q.pt.length, k + 13); b++) { const f = Math.abs(pt[a].x - q.pt[b].x) + Math.abs(pt[a].z - q.pt[b].z); if (f < 6 && (!v || f < v[0])) v = [f, a, b]; } } } if (!v) continue; const salto = q.pt[v[2]].y - h[v[1]], l0 = pt[v[1]].l; for (let i = 0; i < np; i++) { let e = Math.abs(pt[i].l - l0); e = Math.min(e, L - e); if (e < 130) h[i] += salto * (1 - liscia(7, 130, e)); } } }
    if (s.quote) { const y0 = s.nome === 'monte' ? yMonte : yCava, i0 = pt.findIndex(p => p.q !== undefined), salto = pt[i0].q + y0 - h[i0]; for (let i = 0; i < np; i++) { const p = pt[i]; if (p.q !== undefined) h[i] = p.q + y0; else if (i < i0) h[i] += salto * liscia(p.l > pt[i0].l - 150 ? 0 : -1, 1, (p.l - (pt[i0].l - 150)) / 150) * (p.l > pt[i0].l - 150 ? 1 : 0); else h[i] = h[i - 1]; } h = ammorbidisci(h, false, 7); }
    for (let i = 0; i < np; i++) {
      const p = pt[i], l = p.l; let y = h[i];
      if (!s.quote) y += (s.R ? .2 : 1) * (n && s.chiusa ? liscia(0, 60, Math.min(l, L - l)) : 1) * (p.w[1] * (Math.pow(Math.max(0, rum(l / 34, 5.5 + n * 3.1)), 1.3) * 2.3) + p.w[2] * rum(l / 38, 9.5 + n * 1.7) * (n ? 1.6 : 2.6) + p.w[3] * rum(l / 13, 2.5 + n) * 0.45);
      p.forte = 1; if (s.da !== undefined) { if (s.da) { const k = liscia(12, 75, l); y = mix(grezza[i], y, k); p.forte = liscia(5, 34, l); } else p.forte = liscia(0, 25, l); const m = L - l; if (s.a) { y = mix(grezza[i], y, liscia(12, 75, m)); p.forte *= liscia(5, 34, m); } else p.forte *= liscia(0, 18, m); }
      p.y = y;
    }
    const largo = 5.2, montana = s.quote ? 1 : 0;
    const stendi = (c0, c1) => { for (let c = c0; c < c1; c++) {
      const dd = d[c]; if (dd >= 40) continue; const id = I[c], p = pt[Q[c]], W = p.w, fo = p.forte; if (fo <= 0) continue; const x = id % N * PS - M, z = (id / N | 0) * PS - M, q4 = id * 4, ripida = montana && p.q !== undefined;
      const k0 = W[2] * (n ? 0.22 : 0.62), vic = (1 - liscia(largo + (ripida ? 2.6 : 1.5), (ripida ? 19 : s.stretta ? 14 : 24) - W[3] * 7, dd)) * fo; let y = H[id]; const burrone = ripida ? liscia(.8, 3, p.y - y) : 0;
      y = y * (1 - vic * (1 - k0 * 0.8)) + p.y * vic * (1 - k0 * 0.8);
      if (dd < 13) y += ripida ? fo * mix(.3, 1.35, burrone) * Math.exp(-Math.pow((dd - 8.5) / 1.7, 2)) * (1.02 + .45 * rum(x / 9, z / 9)) : fo * (W[1] + W[0] * 0.5) * 0.30 * Math.exp(-Math.pow((dd - 7.4) / 1.9, 2)) * (0.6 + rum(x / 11, z / 11)); // cordolo di terra; sulle strade scavate nel fianco è un argine, alto dalla parte del burrone
      let wA = sup[q4] / 255, wS = sup[q4 + 2] / 255, wR = sup[q4 + 3] / 255; const rosic = dd < 26 && (W[0] > 0 || W[3] > .1) ? fbm(x / 6.5, z / 6.5, 3) * 2.6 + rum(x / 1.9, z / 1.9) * 0.5 : 0;
      if (n) { const g = (1 - liscia(4.2, 7.5, dd)) * fo; wR *= 1 - g * (1 - W[3]); wS *= 1 - g * (1 - W[2]); if (W[2] > 0) wS = Math.max(wS, W[2] * (1 - liscia(9, 22, dd)) * fo); wA *= 1 - g * (1 - fo) * 0; }
      let a = W[0] > 0.5 && dd < 14 ? 1 - liscia(4.1, 5.0, dd + rosic * 0.75 + (1 - W[0]) * 8) : 0;
      if (W[0] > .3 && dd < 10) { let e = 4.6 - dd - rosic * .5 - (1 - W[0]) * 8 - (1 - fo) * 6; if (e > -1) e = Math.min(e, (.44 - fbm(x / 8 + 50, z / 8, 2)) * 9); e = lim(128 + e * 32, 0, 255); if (e > orlo[id]) orlo[id] = e; }
      if (a > 0) { const buco = fbm(x / 8 + 50, z / 8, 2); if (buco > 0.40) { const b = liscia(0.40, 0.50, buco); a *= 1 - b; y -= b * 0.055 * fo; } a *= fo; if (a > 0) y += a * 0.045; }
      wA = Math.max(wA, a); wR = Math.max(wR, Math.max(0, W[3] * 1.35 - 0.2) * (1 - liscia(9, 17, dd + rosic * 2)) * fo); wS *= 1 - W[3] * 0.9 * fo;
      if (W[0] > 0.6) wS = Math.max(wS, liscia(0.33, 0.48, fbm(x / 34 + 3, z / 34 + 12, 3)) * 0.8 * (1 - wA * 0.5));
      H[id] = y; wA = Math.min(1, wA); wR = Math.min(1 - wA, wR); wS = Math.min(1 - wA - wR, wS); sup[q4] = wA * 255; sup[q4 + 2] = wS * 255; sup[q4 + 3] = wR * 255;
    } };
    for (let c = 0; c < I.length; c += 4096) stendi(c, Math.min(I.length, c + 4096));
  });
  for (let i = 0; i < NN; i++) { const q = i * 4; sup[q + 1] = 255 - Math.min(255, sup[q] + sup[q + 2] + sup[q + 3]); }
  avanza(.75);

  // ---- i crinali affilati, larghi un punto solo, si vedrebbero come una fila di denti: si arrotondano, lontano da strade e posti
  for (let giro = 0, C = null; giro < 3; giro++) {
    const via = [], lama = c => { if (dist[c] < 12) return; const h = H[c], g = h - .5; if ((H[c + 1] < g && H[c - 1] < g) || (H[c + N] < g && H[c - N] < g) || (H[c + N + 1] < g - .2 && H[c - N - 1] < g - .2) || (H[c + N - 1] < g - .2 && H[c - N + 1] < g - .2)) { if (!C) { const x = c % N * PS - M, z = (c / N | 0) * PS - M; if (posti.some(p => ipo(p.x - x, p.z - z) < p.raggio + 40)) return; } via.push(c, Math.max(h - 2, (h * 4 + 2 * (H[c + 1] + H[c - 1] + H[c + N] + H[c - N]) + H[c + N + 1] + H[c + N - 1] + H[c - N + 1] + H[c - N - 1]) / 16)); } };
    if (C) for (let k = 0; k < C.length; k += 2) lama(C[k]); else for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) lama(j * N + i);
    for (let k = 0; k < via.length; k += 2) H[via[k]] = via[k + 1]; C = via;
  }

  // ---- filtro 1-6-1: la stessa superficie morbida per ruote, cassa e grafica
  const T = D, S = new Float32Array(NN); // D non serve più: si riusa
  for (let j = 0; j < N; j++) { const r = j * N; for (let k = 1; k < N - 1; k++) T[r + k] = (H[r + k - 1] + 6 * H[r + k] + H[r + k + 1]) / 8; T[r] = H[r]; T[r + N - 1] = H[r + N - 1]; }
  for (let j = 0; j < N; j++) { const r = j * N, a = Math.max(0, j - 1) * N, b = Math.min(N - 1, j + 1) * N; for (let k = 0; k < N; k++) S[r + k] = (T[a + k] + 6 * T[r + k] + T[b + k]) / 8; }
  const ombra = ombre(S, T); avanza(.88); // T adesso dice fin dove sale l'ombra del terreno, colonna per colonna: serve alle cose alte
  for (const p of posti) { const n = Math.ceil((p.raggio + 14) / PS) * 2, i0 = Math.round((p.x + M) / PS) - n / 2, j0 = Math.round((p.z + M) / PS) - n / 2, A = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) A[j * n + i] = T[lim(j0 + j, 0, N - 1) * N + lim(i0 + i, 0, N - 1)]; p.buio = { n, passo: PS, x: i0 * PS - M, z: j0 * PS - M, A }; }
  const pista = A; for (let i = 0; i < NN; i++) pista[i] = Math.min(255, dist[i] * 5);
  const t = new Terreno({ N, passo: PS, grezzo: H, liscio: S, sup, sale, zona, ombra, dist: pista, strade: strade.map(s => ({ nome: s.nome, pt: s.pt.map(p => ({ x: p.x, z: p.z, tx: p.tx, tz: p.tz, l: p.l, y: p.y, w: p.w })) })), posti });
  spargi(t); for (const o of t.d.oggetti) o.buio = T[Math.round((o.z + M) / PS) * N + Math.round((o.x + M) / PS)]; avanza(.95); Object.assign(t.d, perGrafica(H, S, T, ombra, t, dist, orlo)); return t.d;
}

/** Ombra del sole precalcolata: si cammina verso il sole portandosi dietro l'altezza dell'ombra. */
function ombre(L, sh) {
  // il sole cala lungo x: si va per colonne, a gruppi di 16 copiate in fila, altrimenti ogni lettura salta di riga
  const out = new Uint8Array(N * N), [sx, sy, sz] = SOLE, k = sz / sx, cal = sy / Math.abs(sx) * PS, B = 16, C = new Float32Array(N * B), V = new Float32Array(N * B), prima = new Float32Array(N), U = new Uint8Array(N * B), F0 = new Int32Array(N).fill(-1), FT = new Float64Array(N); if (sx < 0 || Math.abs(sx) < Math.abs(sz)) throw new Error('ombre: il sole deve calare lungo +x');
  for (let q = 0; q < N; q++) { const f = q + k, f0 = Math.floor(f); if (f0 >= 0 && f0 < N - 1) { F0[q] = f0; FT[q] = f - f0; } }
  let ok = false; for (let p1 = N - 1; p1 >= 0; p1 -= B) {
    for (let q = 0; q < N; q++) for (let b = 0, r = q * N + p1; b < B; b++) C[b * N + q] = L[r - b];
    for (let b = 0; b < B; b++) { const r = b * N; for (let q = 0; q < N; q++) { const h = C[r + q], f0 = F0[q]; let s = -1e9; if (ok && f0 >= 0) { const a0 = prima[f0]; s = a0 + (prima[f0 + 1] - a0) * FT[q] - cal; } V[r + q] = s; U[r + q] = 255 * (1 - liscia(-0.05, 0.75, s - h)); } for (let q = 0; q < N; q++) { const h = C[r + q], v = V[r + q]; prima[q] = v > h ? v : h; } ok = true; }
    for (let q = 0; q < N; q++) for (let b = 0, r = q * N + p1; b < B; b++) { sh[r - b] = V[b * N + q]; out[r - b] = U[b * N + q]; }
  }
  return out;
}

/** Tutto ciò che serve alla scheda grafica, già impacchettato: altezze a 16 bit, normali + ombra + cavità a 8 bit, altezze grossolane per la polvere. */
function perGrafica(H, L, tmp, ombra, t, dist, orlo) {
  const NN = N * N, n2 = N / 2; let min = 1e9, max = -1e9; for (let i = 0; i < NN; i++) { const h = H[i]; if (h < min) min = h; if (h > max) max = h; } min -= .01; const k = 65535 / (max - min + .02), alt = new Uint16Array(NN); for (let i = 0; i < NN; i++) alt[i] = (H[i] - min) * k + .5; // altezze grezze: lo shader fa la stessa curva di Terreno.campo()
  const m2 = new Float32Array(n2 * n2); for (let j = 0; j < n2; j++) for (let i = 0; i < n2; i++) { const r = j * 2 * N + i * 2; m2[j * n2 + i] = (L[r] + L[r + 1] + L[r + N] + L[r + N + 1]) / 4; }
  const sf = sfoca(m2, n2, 2, tmp), sf2 = sfoca(m2, n2, 5, tmp), n21 = n2 + 1, d = new Uint8Array(NN * 4); const G = new Int32Array(1).fill(12345), b8 = x => { const r = G[0] = Math.imul(G[0], 1664525) + 1013904223 | 0, v = x * 255 + (r >>> 16) / 65536; return v < 0 ? 0 : v > 255 ? 255 : v; }; // il grano nasconde i gradini degli 8 bit
  for (let i = 0; i < sf.length; i++) sf[i] = sf[i] * .16 + sf2[i] * .035; // le due cavità insieme: una lettura sola per punto
  for (let j = 0; j < N; j++) { const su = Math.min(N - 1, j + 1) * N, giu = Math.max(0, j - 1) * N; for (let i = 0; i < N; i++) {
    const id = j * N + i, x = (L[i < N - 1 ? id + 1 : id] - L[i > 0 ? id - 1 : id]) / (2 * PS), z = (L[su + i] - L[giu + i]) / (2 * PS), l = 1 / Math.sqrt(x * x + 1 + z * z), q = id * 4;
    const u = lim(i / 2 - .25, 0, n2 - 1.01), v = lim(j / 2 - .25, 0, n2 - 1.01), a = u | 0, b = v | 0, fa = u - a, fb = v - b, g = b * n2 + a, cava = (sf[g] * (1 - fa) + sf[g + 1] * fa) * (1 - fb) + (sf[g + n2] * (1 - fa) + sf[g + n21] * fa) * fb;
    d[q] = b8(-x * l * .5 + .5); d[q + 1] = b8(-z * l * .5 + .5); d[q + 2] = ombra[id]; d[q + 3] = 255 / 1.1 * lim(1 - cava + L[id] * .195, .35, 1.08);
  } }
  // superfici per il disegno. Rosso: quanto si è dentro l'asfalto (vedi orlo). Verde: distanza dal centro della strada al quadrato, 255 in mezzo e 0 a otto metri: al quadrato è una curva liscia, e resta giusta anche fra un punto e l'altro
  const s = new Uint8Array(t.d.sup), verde = d => 255 * Math.max(0, 1 - d * d / 64); for (let i = 0; i < NN; i++) { const q = i * 4, a = s[q]; if (a > 0 && a < 235) { const f = 255 / (255 - a); s[q + 2] = Math.min(255, s[q + 2] * f); s[q + 3] = Math.min(255 - s[q + 2], s[q + 3] * f); } s[q] = orlo[i]; s[q + 1] = verde(dist[i]); }
  for (const p of t.posti) if (p.terra !== false) { const R = p.raggio, G = Math.ceil(R / PS), x0 = Math.round((p.x + M) / PS), z0 = Math.round((p.z + M) / PS); for (let j = z0 - G; j <= z0 + G; j++) for (let i = x0 - G; i <= x0 + G; i++) { const q = (j * N + i) * 4 + 1, r = ipo(i - x0, j - z0) * PS + fbm(i * PS / 9, j * PS / 9, 2) * 9; s[q] = Math.max(s[q], verde(8 - 6.27 * (1 - liscia(R * .45, R * .92, r)))); } }
  const mezze = new Uint16Array(n2 * n2); for (let i = 0; i < mezze.length; i++) mezze[i] = mezzo(m2[i]);
  const pezzi = new Float32Array(1024 * 2); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { let a = 1e9, b = -1e9; for (let y = j * 64; y <= Math.min(N - 1, j * 64 + 64); y += 2) for (let x = i * 64; x <= Math.min(N - 1, i * 64 + 64); x += 2) { const h = L[y * N + x]; if (h < a) a = h; if (h > b) b = h; } pezzi[(j * 32 + i) * 2] = a; pezzi[(j * 32 + i) * 2 + 1] = b; }
  return { alt, altMin: min, altPasso: 1 / k, media: mezze, normali: d, supG: s, pezzi, mappa: mappa(t, d) };
}
/** Numero a mezza precisione (16 bit), come lo vuole la scheda grafica. */
const F32 = new Float32Array(1), I32 = new Int32Array(F32.buffer);
function mezzo(x) { F32[0] = x; const b = I32[0], s = b >>> 16 & 0x8000, e = (b >>> 23 & 255) - 112; return e <= 0 ? s : s | e << 10 | b >>> 13 & 1023; }
/** La mappa vista dall'alto per il garage: +Z in alto, +X a sinistra. */
export const LATO_MAPPA = 640;
function mappa(t, nor) {
  const W = LATO_MAPPA, o = new Uint8ClampedArray(W * W * 4), S = t.d.sup, Z = t.d.zona, C = [[92, 88, 88], [172, 118, 80], [224, 176, 116], [128, 80, 60]], k = N / W;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const x = Math.min(N - 1, ((W - 1 - i + .5) * k) | 0), z = Math.min(N - 1, ((W - 1 - j + .5) * k) | 0), id = z * N + x, q = id * 4, p = (j * W + i) * 4, g = ((z >> 2) * 512 + (x >> 2)) * 4, nx = nor[q] / 127.5 - 1, nz = nor[q + 1] / 127.5 - 1, ny = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz)), l = .34 + ny * .16 + Math.max(0, nx * SOLE[0] + ny * SOLE[1] + nz * SOLE[2]) * 1.35 * (nor[q + 2] / 255), a = Z[g + 3] / 255; const d = 1 - liscia(8, 15, t.d.dist[id] / 5); // strade più larghe del vero: a quattro chilometri si devono leggere
    for (let c = 0; c < 3; c++) { let y = 0; for (let s = 0; s < 4; s++) y += S[q + s] / 255 * C[s][c]; y = y * Z[g + c] / 128 * (1 - a) + [232, 226, 218][c] * a; y = mix(y, [58, 40, 30][c], .80 * d); o[p + c] = y * l; } o[p + 3] = 255;
  }
  return o;
}
function sfoca(A, n, R, tmp) { const o = new Float32Array(n * n), t = tmp.subarray(0, n * n), k = 1 / (2 * R + 1), c = i => i < 0 ? 0 : i >= n ? n - 1 : i; for (let j = 0; j < n; j++) { let s = 0; const r = j * n; for (let i = -R; i <= R; i++) s += A[r + c(i)]; for (let i = 0; i < n; i++) { t[r + i] = s * k; s += A[r + c(i + R + 1)] - A[r + c(i - R)]; } } for (let i = 0; i < n; i++) { let s = 0; for (let j = -R; j <= R; j++) s += t[c(j) * n + i]; for (let j = 0; j < n; j++) { o[j * n + i] = s * k; s += t[c(j + R + 1) * n + i] - t[c(j - R) * n + i]; } } return o; }

/** Sassi (solidi), cespugli, bidoni, pali, relitti: posizioni sempre uguali. */
function spargi(t) {
  const d = t.d, r = caso(4242), rocce = d.rocce = [], cesp = d.cespugli = [], bid = d.bidoni = [], pali = d.pali = [], ogg = d.oggetti = [], o = [0, 0, 0, 0, 0], dd = (x, z) => t.distanza(x, z);
  const libero = (x, z, m = 4) => d.posti.every(p => ipo(x - p.x, z - p.z) > p.raggio + m), piano = (x, z, e) => ipo(t.altezza(x + e, z) - t.altezza(x - e, z), t.altezza(x, z + e) - t.altezza(x, z - e));
  for (let i = 0; i < 40000 && rocce.length < 820; i++) {
    const x = (r() - 0.5) * 1940, z = (r() - 0.5) * 1940, q = dd(x, z); t.superficie(x, z, o);
    if (q < 8.5 || r() > 0.10 + o[3] * 0.9 - o[2] * 0.09 - o[4] || !libero(x, z)) continue;
    if (piano(x, z, 1.5) > 1.8) continue; // niente massi incollati alle pareti
    let g = 0.35 + Math.pow(r(), 3.2) * 2.7; if (q < 14) g = Math.min(g, 0.9); else if (r() < .06) g *= 1.7;
    rocce.push({ x, z, g, tipo: (r() * 5) | 0, rot: r() * 6.28, schiaccia: 0.62 + r() * 0.4, incl: (r() - 0.5) * 0.5, y: t.altezza(x, z) - g * (0.18 + r() * 0.2) });
  }
  // terre nuove: metà dei massi vicino alle strade, dove si vedono, l'altra metà dappertutto. In tutto mai più di 2600: ognuno è un corpo solido
  const fuori = d.strade.filter(s => s.nome === 'grande' || s.nome === 'viadotto' || s.nome === 'raffineria' || s.nome === 'citta' || s.nome === 'diga' || s.nome === 'arena').flatMap(s => s.pt), vecchio = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 970;
  const vicino1 = m => { const p = fuori[(r() * fuori.length) | 0], l = (r() < .5 ? -1 : 1) * (8.5 + r() * m); return [p.x + p.tz * l, p.z - p.tx * l]; };
  for (let i = 0; i < 90000 && rocce.length < 2560; i++) {
    const [x, z] = i % 2 ? vicino1(75) : [(r() - .5) * 3860, (r() - .5) * 3860], q = dd(x, z); if (vecchio(x, z)) continue; t.superficie(x, z, o);
    if (q < 8.5 || r() > .10 + o[3] * .9 - o[2] * .09 - o[4] || !libero(x, z) || piano(x, z, 1.5) > 1.8) continue;
    let g = .35 + Math.pow(r(), 3.2) * 2.7; if (q < 14) g = Math.min(g, .9); else if (r() < .08) g *= 1.8;
    rocce.push({ x, z, g, tipo: (r() * 5) | 0, rot: r() * 6.28, schiaccia: .62 + r() * .4, incl: (r() - .5) * .5, y: t.altezza(x, z) - g * (.18 + r() * .2) });
  }
  // archi di roccia a cavallo della strada, dove attorno c'è già la roccia: si vedono da lontano e ci si passa sotto
  const archi = d.archi = []; { const G = d.strade.find(s => s.nome === 'grande').pt; for (const [x, z, L, A] of [[-905, 1310, 46, 25], [-1130, 1185, 44, 22], [-1330, 1060, 48, 27], [1530, -1010, 46, 23], [1512, -640, 44, 24], [1540, -390, 48, 28]]) { let m = 1e9, p = null; for (const q of G) { const e = ipo(q.x - x, q.z - z); if (e < m) { m = e; p = q; } } archi.push({ x: p.x, z: p.z, y: p.y, rot: Math.atan2(p.tx, p.tz), largo: L, alto: A, seme: archi.length }); } }
  const sottoArco = (x, z, m) => archi.some(a => ipo(x - a.x, z - a.z) < a.largo * .5 + 7 + m);
  for (let i = 0; i < 260000 && cesp.length < 15500; i++) {
    if (cesp.length >= 5200) { const [x, z] = i % 5 < 2 ? vicino1(60) : [(r() - .5) * 3880, (r() - .5) * 3880]; if (vecchio(x, z)) continue; t.superficie(x, z, o); if (dd(x, z) < 6.3 || o[2] > .5 || o[3] > .45 || o[4] > .05 || rum(x / 45, z / 45) < r() * .7 - .25 || !libero(x, z, 0)) continue; cesp.push({ x, z, y: t.altezza(x, z) - .03, g: .35 + r() * .75, rot: r() * 6.28, tipo: (r() * 3) | 0 }); continue; }
    const x = (r() - 0.5) * 1960, z = (r() - 0.5) * 1960; t.superficie(x, z, o);
    if (dd(x, z) < 6.3 || o[2] > 0.5 || o[3] > 0.45 || o[4] > .05 || rum(x / 45, z / 45) < r() * 0.7 - 0.25 || !libero(x, z, 0)) continue;
    cesp.push({ x, z, y: t.altezza(x, z) - 0.03, g: 0.35 + r() * 0.75, rot: r() * 6.28, tipo: (r() * 3) | 0 });
  }
  const fila = (pt, i, lato, n) => { const p = pt[i % pt.length]; for (let a = 0; a < n; a++) for (let b = 0; b <= a; b++) bid.push([p.x + p.tz * lato + p.tx * a * 0.72 + p.tz * (b - a / 2) * 0.7, p.z - p.tx * lato + p.tz * a * 0.72 - p.tx * (b - a / 2) * 0.7]); };
  d.strade.forEach((s, n) => { const pt = s.pt; for (let i = 0; i < pt.length; i++) { const p = pt[i];
    if (p.w[0] > 0.9 && i % 46 === 20) { const x = p.x + p.tz * 11.5, z = p.z - p.tx * 11.5; if (libero(x, z, -4) && dd(x, z) > 8) pali.push({ x, z: z + (r() - 0.5) * 3, incl: (r() - 0.5) * 0.18, incl2: (r() - 0.5) * 0.14, rot: Math.atan2(p.tx, p.tz) }); }
    if (p.w[2] > 0.9 && i % 58 === 12) { const l = i % 116 < 58 ? 1 : -1; bid.push([p.x + p.tz * 6.6 * l, p.z - p.tx * 6.6 * l]); } } });
  // ---- relitti e cartelli lungo le strade: tipo, posto, direzione. Lato positivo = a sinistra di chi percorre la strada
  const S = Object.fromEntries(d.strade.map(s => [s.nome, s.pt])), metti = (tipo, pt, i, lato, rot = 0, scala = 1) => { const p = pt[lim(i, 0, pt.length - 1)], x = p.x + p.tz * lato, z = p.z - p.tx * lato; ogg.push({ tipo, x, z, rot: Math.atan2(p.tx, p.tz) + rot, scala }); return p; }, vicino = (pt, x, z) => { let m = 1e9, k = 0; pt.forEach((p, i) => { const e = ipo(p.x - x, p.z - z); if (e < m) { m = e; k = i; } }); return k; };
  const A = S.anello, bivio = (nome, prima, lato) => { const b = S[nome][0], i = vicino(A, b.x, b.z), p = A[(i - prima + A.length) % A.length]; ogg.push({ tipo: 'cartello', x: p.x + p.tz * lato, z: p.z - p.tx * lato, rot: Math.atan2(-p.tx, -p.tz) }); }; // tutte le strade lasciano l'anello a destra: la freccia del cartello guarda sempre di là
  bivio('monte', 26, 7.5); bivio('dune', 26, -7.5); bivio('gola', 26, 7.5); bivio('cava', 26, 7.5); bivio('sale', 26, -7.5);
  // quanto posto occupa ogni cosa; la corsia di una rampa è la rincorsa più l'atterraggio
  const R = { rampa: 9, autobus: 8, relitto: 4.5, furgone: 5, utilitaria: 4, pattuglia: 4.5, campagna: 4.5, coupe: 4.5, serbatoio: 6, container: 6, officina: 6, cartellone: 5, guardrail: 4, barriera: 4.5, copertoni: 3.5, traliccio: 5, totem: 2.5, cartello: 2.5, pompa: 2.5, bibite: 2.5, falo: 3, lampione: 1.6, lampione_rotto: 3.5, soccorso: 1.6, semaforo: 1.6 };
  const corsia = (q, x, z, m) => { if (q.tipo !== 'rampa') return false; const c = Math.cos(q.rot), s = Math.sin(q.rot), dx = x - q.x, dz = z - q.z, b = dx * s + dz * c; return Math.abs(dx * c - dz * s) < 4.4 + m && b > -45 && b < 168; };
  // queste stanno dritte: sotto tutta la loro impronta (mezza larghezza, mezza lunghezza) il terreno non cambia di più di mezzo metro
  const IMPRONTA = { falo: [2.7, 2.6], officina: [3.2, 2.2], cartellone: [2.5, .9] }, ritto = (tipo, x, z, rot) => { const I = IMPRONTA[tipo]; if (!I) return true; const c = Math.cos(rot), s = Math.sin(rot); let a = 1e9, b = -1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const u = i * I[0], v = j * I[1], h = t.altezza(x + u * c + v * s, z - u * s + v * c); if (h < a) a = h; if (h > b) b = h; } return b - a <= .5; };
  const LONTANI = [0, 9, -9, 18, -18, 27, -27, 36, -36, 48, -48, 60, -60, 75, -75, 90, -90, 110, -110, 130, -130];
  // prova(): come metti(), ma solo se il posto è libero; se è occupato si sposta un po' avanti o indietro, altrimenti rinuncia
  // Le cose grosse non stanno mai all'esterno di una curva: è lì che finisce chi arriva troppo forte
  const GROSSI = new Set(['officina', 'barriera', 'pompa', 'bibite', 'falo']), esterno = (pt, i, lato) => { const a = pt[lim(i - 80, 0, pt.length - 1)], b = pt[lim(i, 0, pt.length - 1)], c = a.tx * b.tz - a.tz * b.tx; return Math.abs(c) > .2 && c * lato > 0; };
  const prova = (tipo, pt, i, lato, rot, passi = IMPRONTA[tipo] ? (tipo === 'falo' ? LONTANI.slice(0, 13) : LONTANI) : GROSSI.has(tipo) ? [0, 15, -15, 30, -30, 50, -50, 75, -75, 100, -100, 130, -130] : [0, 9, -9, 18, -18, 27], via = Math.min(Math.abs(lato), 9) - .9) => passi.some(k => { if (k && (i + k < 0 || i + k >= pt.length)) return false; if (GROSSI.has(tipo) && (esterno(pt, i + k, lato) || esterno(pt, i + k + 40, lato))) return false; const p = pt[lim(i + k, 0, pt.length - 1)], x = p.x + p.tz * lato, z = p.z - p.tx * lato; if (dd(x, z) < via || !libero(x, z, 3) || ogg.some(q => ipo(x - q.x, z - q.z) < R[q.tipo] + R[tipo] || corsia(q, x, z, R[tipo] * .5)) || !ritto(tipo, x, z, Math.atan2(p.tx, p.tz) + rot)) return false; metti(tipo, pt, i + k, lato, rot); return true; });
  const verso = lato => lato > 0 ? -Math.PI / 2 : Math.PI / 2, muso = (lato, a = .3) => Math.PI + (lato > 0 ? a : -a); // girato verso la strada; girato verso chi arriva
  // rampe da salto: sempre di fianco alla strada, così chi non vuole saltare passa; le altre sul lago di sale
  for (const [pt, i, lato] of [[A, 460, 9.7], [S.cava, 380, 9.7], [S.est, 510, 9.7], [S.est, 1030, -9.7], [S.est, 2140, -9.7], [S.ovest, 680, -9.7], [S.ovest, 870, -9.7], [S.sud, 470, -9.7], [S.dune, 80, -9.7]]) metti('rampa', pt, i, lato);
  for (const [x, z, a] of [[-640, -640, .8], [-870, -655, 1.25], [-660, -820, -1.9]]) ogg.push({ tipo: 'rampa', x, z, rot: a, scala: 1 });
  metti('autobus', S.sud, 330, 15, .7); metti('autobus', S.est, 1890, -16, 2.3);
  for (const [tipo, pt, i, lato, rot] of [['relitto', A, 210, -9.5, .5], ['furgone', A, 890, 10, 2.2], ['pattuglia', S.cava, 260, -10, 1.1], ['furgone', S.dune, 330, 10, -.6], ['coupe', S.est, 470, -9.5, 2.9], ['campagna', S.ovest, 420, -10, .4], ['utilitaria', S.sud, 900, 10, -1.4], ['campagna', S.monte, 190, 9.5, 1.9], ['furgone', S.est, 2480, 10, 1.2],
    ['coupe', A, 505, -10, 1.3], ['utilitaria', A, 1210, 9.5, 2.6], ['pattuglia', S.ovest, 905, 10, 2.2], ['coupe', S.ovest, 1240, -10, .8], ['relitto', S.est, 1660, 10, -.9], ['campagna', S.est, 860, 10, 1.7], ['pattuglia', S.est, 2230, -10, 2.7], ['utilitaria', S.gola, 215, -8.5, .6], ['pattuglia', S.sale, 150, -10, 2.4], ['relitto', S.sud, 610, -10, .3], ['campagna', S.sud, 1230, 10, 2.0], ['coupe', S.dune, 215, -10, 1.2]]) prova(tipo, pt, i, lato, rot);
  for (const [pt, i, lato] of [[S.gola, 95, 8.5], [S.gola, 95, -8.5], [S.monte, 270, 8.5], [S.monte, 270, -8.5], [S.cava, 520, -8.5], [S.dune, 420, -9], [S.sale, 240, 8.5], [S.sale, 240, -8.5], [S.est, 1000, 8], [S.sud, 60, 8]]) metti('totem', pt, i, lato, muso(lato));
  metti('serbatoio', S.est, 1420, 24, .3); metti('serbatoio', S.ovest, 560, 22, 1.2); metti('container', S.est, 240, 13, .3); metti('container', S.est, 252, 14, 1.4); metti('container', S.sud, 1080, -13, 2); metti('container', S.ovest, 1100, 14, .2); metti('copertoni', A, 640, 8.5); metti('copertoni', S.cava, 470, -8.5); metti('copertoni', S.monte, 120, -8.5); metti('copertoni', S.ovest, 900, 9);
  for (let i = 0; i < 9; i++) { const p = metti('traliccio', S.est, 2000 + i * 105, 42 + (i % 3) * 3, i % 2 ? .1 : -.06); void p; } for (let i = 0; i < 7; i++) metti('traliccio', S.ovest, 430 + i * 115, -40, i % 3 * .1);
  // quello che resta dell'autostrada: cartelloni, semafori morti, distributori, posti di blocco, officine; poi lampioni, guardrail e colonnine del soccorso
  for (const [pt, i, lato] of [[A, 118, -21], [S.ovest, 600, -20], [S.est, 2070, 20], [S.cava, 130, 20]]) prova('cartellone', pt, i, lato, muso(lato, .25));
  for (const [pt, i, lato] of [[S.ovest, 26, 9.5], [S.est, 40, 9.5], [S.sud, 40, -9.5], [A, 612, 9.5]]) prova('semaforo', pt, i, lato, verso(lato));
  for (const [tipo, pt, i, lato] of [['officina', S.dune, 455, 13], ['officina', S.est, 1945, 14], ['bibite', S.dune, 265, 8.5], ['bibite', S.ovest, 1010, -9], ['bibite', S.sud, 745, 9], ['bibite', S.est, 1235, -9], ['pompa', A, 395, 9.5], ['pompa', S.ovest, 760, 9.5], ['pompa', S.est, 2310, -9.5], ['barriera', S.gola, 330, 7.8], ['barriera', S.cava, 90, -8.5], ['barriera', A, 655, -8.5]]) prova(tipo, pt, i, lato, verso(lato) + (tipo === 'barriera' ? .3 : tipo === 'officina' ? -.25 : 0)) || (tipo === 'officina' && prova(tipo, pt, i, -lato, verso(-lato) - .25));
  // cartelli dove partono le strade nuove: la freccia del cartello guarda a destra di chi arriva. Mai davanti a una rampa
  const svolta = (nome, su) => { const b = S[nome][14], i = vicino(su, S[nome][0].x, S[nome][0].z), q = su[i], v = (b.x - q.x) * q.tz - (b.z - q.z) * q.tx < 0 ? 1 : -1; for (const k of [26, 38, 50, 64, 80]) { const p = su[lim(i - k * v, 0, su.length - 1)], x = p.x + p.tz * 7.8 * v, z = p.z - p.tx * 7.8 * v; if (ogg.some(q => corsia(q, x, z, 2) || ipo(x - q.x, z - q.z) < 9)) continue; ogg.push({ tipo: 'cartello', x, z, rot: Math.atan2(-p.tx * v, -p.tz * v) }); return; } };
  svolta('viadotto', S.est); svolta('raffineria', S.est); svolta('arena', S.est); svolta('citta', S.ovest); svolta('diga', S.sud);
  // le terre nuove. g(): un punto della strada grande vicino a (x, z), così le cose restano al loro posto anche se la strada cambia di qualche metro
  const Gr = S.grande, g = (x, z) => vicino(Gr, x, z);
  for (const [pt, i, lato] of [[Gr, g(1340, 700), 9.7], [Gr, g(560, 1330), -9.7], [Gr, g(-300, 1330), 9.7], [Gr, g(-1000, -1490), -9.7], [Gr, g(-1500, -950), 9.7], [Gr, g(300, -1360), -9.7], [Gr, g(-740, -1576), 9.7], [Gr, g(1500, -300), -9.7], [S.arena, 220, 9.7], [S.raffineria, 260, 9.7]]) if (!sottoArco(pt[i].x, pt[i].z, 30)) metti('rampa', pt, i, lato);
  for (const [x, z, a] of [[-1530, -1420, 2.1], [-1010, -1690, 2.1], [-1330, -1610, .6]]) ogg.push({ tipo: 'rampa', x, z, rot: a, scala: 1 });
  for (const [tipo, pt, i, lato, rot] of [['autobus', Gr, g(1351, 560), 15, .6], ['autobus', Gr, g(-20, 1270), -16, 2.1], ['autobus', Gr, g(-1370, -160), 15, 1.2], ['autobus', S.citta, 330, -15, .5], ['serbatoio', S.raffineria, 380, 22, .4], ['serbatoio', S.raffineria, 470, -20, 1.5], ['serbatoio', Gr, g(1340, 470), 24, 1.1], ['container', S.raffineria, 330, -13, .2], ['container', Gr, g(1335, 800), -14, 1.3], ['container', S.viadotto, 470, 14, .3], ['container', S.diga, 330, -13, 2.0], ['container', S.arena, 930, 13, .8], ['container', Gr, g(-240, -1310), 13, 1.7], ['copertoni', S.arena, 1010, 8.5, 0], ['copertoni', S.arena, 1030, -8.5, 0], ['copertoni', Gr, g(1240, -1380), 9, 0], ['copertoni', S.viadotto, 220, -8.5, 0], ['copertoni', Gr, g(-1470, 520), -9, 0]]) prova(tipo, pt, i, lato, rot);
  for (const [pt, i, lato] of [[Gr, g(1120, 1190), 8.5], [Gr, g(980, 1300), -8.5], [Gr, g(-800, 1410), 8.5], [Gr, g(-800, 1410), -8.5], [Gr, g(-1500, 830), 8.5], [Gr, g(-1500, 830), -8.5], [Gr, g(-1400, -640), 8.5], [Gr, g(610, -1465), -8.5], [Gr, g(1575, -940), 8.5], [Gr, g(1480, -220), -8.5], [S.arena, 1000, 9], [S.arena, 1000, -9], [S.diga, 420, 9], [S.diga, 420, -9]]) prova('totem', pt, i, lato, muso(lato));
  { const REL = ['relitto', 'furgone', 'utilitaria', 'pattuglia', 'campagna', 'coupe']; let k = 0; for (const pt of [Gr, S.viadotto, S.raffineria, S.citta, S.diga, S.arena]) for (let i = pt === Gr ? 90 : 140; i < pt.length - 60; i += 285, k++) prova(REL[k % 6], pt, i, k % 2 ? 10 : -10, (k * 1.7) % 6.28); } // un relitto ogni trecento metri, come nel vecchio mondo
  for (const [tipo, pt, i, lato] of [['officina', Gr, g(-520, 1452), 14], ['officina', S.arena, 480, -14], ['officina', Gr, g(-1310, 60), 14], ['cartellone', Gr, g(1349, 600), -20], ['cartellone', Gr, g(-100, 1250), 20], ['cartellone', Gr, g(-1330, -90), -20], ['cartellone', Gr, g(80, -1312), 20], ['cartellone', S.citta, 250, -20], ['cartellone', S.viadotto, 400, 20], ['semaforo', S.citta, 470, 9.5], ['semaforo', S.raffineria, 430, -9.5], ['bibite', Gr, g(-650, 1478), -9], ['bibite', Gr, g(1350, 660), 9], ['bibite', Gr, g(-1420, -480), 9], ['bibite', S.citta, 300, 9], ['pompa', Gr, g(-230, 1290), 9.5], ['pompa', S.raffineria, 220, 9.5], ['pompa', Gr, g(-1306, -20), -9.5], ['pompa', Gr, g(130, -1320), -9.5], ['barriera', S.raffineria, 520, 8.5], ['barriera', S.diga, 470, 8.5], ['barriera', S.arena, 1050, -8.5], ['barriera', Gr, g(-900, 1330), 8.5]]) prova(tipo, pt, i, lato, tipo === 'cartellone' ? muso(lato, .25) : verso(lato) + (tipo === 'barriera' ? .3 : tipo === 'officina' ? -.25 : 0)) || (tipo === 'officina' && prova(tipo, pt, i, -lato, verso(-lato) - .25));
  // gruppetti di cose nei tratti che erano vuoti: [tipo, metri più avanti, lato, giro]
  const SCENE = {
    campo: [['container', 0, 15, .25], ['copertoni', 9, 10, 0], ['campagna', -13, 11, 2.3], ['totem', 17, 8.6, Math.PI]],
    cimitero: [['relitto', 0, 11, .5], ['utilitaria', 10, 13, 2.1], ['coupe', 20, 10.5, -.7], ['furgone', 32, 14, 1.3], ['pattuglia', 43, 11, 2.8]],
    blocco: [['barriera', 0, 8.6, -Math.PI / 2], ['pattuglia', 11, 10.5, 1.9], ['copertoni', -9, 9, 0], ['barriera', 4, -8.6, Math.PI / 2]],
    recinto: [['guardrail', 0, 7.8, -Math.PI / 2], ['guardrail', 9, 8.1, -Math.PI / 2], ['guardrail', 18, 7.8, -Math.PI / 2], ['coupe', 26, 11, 1.1], ['totem', -7, 8.6, Math.PI]],
    bus: [['autobus', 0, 15, .5], ['copertoni', 14, 9.5, 0], ['bibite', -13, 9.5, -Math.PI / 2]],
    cisterna: [['serbatoio', 0, 21, .6], ['utilitaria', 15, 11, 2.2], ['copertoni', -11, 9.5, 0]],
  }, scena = (nome, pt, i, l) => { for (const [tipo, k, lato, rot] of SCENE[nome]) if (i + k > 0 && i + k < pt.length) prova(tipo, pt, i + k, lato * l, l > 0 ? rot : -rot, [0, 4, -4]); };
  for (const [nome, pt, i, l] of [['cimitero', A, 1040, 1], ['blocco', A, 1660, -1], ['recinto', A, 1790, 1], ['bus', A, 2100, -1], ['campo', A, 2440, 1], ['cisterna', A, 2620, -1], ['recinto', A, 2760, 1], ['recinto', S.cava, 640, 1], ['blocco', S.gola, 200, 1], ['campo', S.monte, 420, 1], ['recinto', S.monte, 640, -1], ['blocco', S.monte, 830, 1], ['cimitero', S.est, 640, -1], ['campo', S.est, 2660, 1], ['cisterna', S.est, 2800, -1], ['cimitero', S.est, 2910, 1], ['recinto', S.ovest, 170, 1], ['bus', S.ovest, 285, -1],
    ['campo', Gr, 420, 1], ['cimitero', Gr, 1010, -1], ['blocco', Gr, 1620, 1], ['campo', Gr, 2560, -1], ['cisterna', Gr, 3080, 1], ['recinto', Gr, 3600, -1], ['cimitero', Gr, 4080, 1], ['blocco', Gr, 5150, -1], ['recinto', Gr, 5600, 1], ['bus', Gr, 6050, -1], ['cimitero', Gr, 6700, 1], ['campo', Gr, 7250, -1], ['cisterna', Gr, 7900, 1], ['campo', Gr, 8140, -1], ['blocco', Gr, 8650, 1], ['recinto', Gr, 9500, -1], ['cimitero', Gr, 9900, 1], ['recinto', Gr, 10350, 1]]) scena(nome, pt, i, l);
  for (const [da, n, l] of [[5950, 12, 42], [7960, 9, -42]]) for (let k = 0; k < n; k++) prova('traliccio', Gr, da + k * 92, l, (k % 3) * .09, [0]); // le linee della corrente lungo il sale e verso le dune rosse
  for (let k = 0; k < 10; k++) { const p = Gr[g(1352, 640) - 300 + k * 60]; metti('traliccio', Gr, Gr.indexOf(p), -44, (k % 3) * .08); } for (let k = 0; k < 8; k++) metti('traliccio', Gr, g(-1302, -30) - 200 + k * 95, 46, (k % 3) * .1);
  for (const [a, b, n] of [[[-1830, -1100], [-640, -1830], 8]]) for (let k = 0; k < n; k++) for (const l of [-14, 14]) { const u = k / (n - 1), e = ipo(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / e, tz = (b[1] - a[1]) / e; ogg.push({ tipo: k === 0 || k === n - 1 ? 'copertoni' : 'totem', x: mix(a[0], b[0], u) + tz * l, z: mix(a[1], b[1], u) - tx * l, rot: Math.atan2(tx, tz) + Math.PI, scala: 1 }); } // il rettilineo sul sale: totem ai lati ogni duecento metri
  // le piramidi di bidoni in mezzo alla strada: mai a meno di settanta metri da una rampa
  const rampe = ogg.filter(q => q.tipo === 'rampa'), pila = (pt, i, lato, n) => { for (let k = 0; k < 160; k += 10) for (const s of [1, -1]) { const p = pt[i + k * s]; if (p && rampe.every(q => ipo(q.x - p.x, q.z - p.z) > 78)) { fila(pt, i + k * s, lato, n); return; } } };
  // ogni mucchio è diverso: piramidi piccole e grandi, una fila di traverso, bidoni sparsi. dove: 0 nel tratto della gara (di lato, il centro resta libero), 1 sul resto della strada grande (a volte copertoni o una barriera storta, sempre con metà strada libera), 2 sulle altre strade
  const rp = caso(909), mucchio = (pt, i, dove) => { const l = rp() < .5 ? -1 : 1, q = rp(), p = pt[i], qui = (a, b) => bid.push([p.x + p.tz * b + p.tx * a, p.z - p.tx * b + p.tz * a]), solo = rampe.every(q => ipo(q.x - p.x, q.z - p.z) > 78);
    if (!dove) return pila(pt, i, l * (2.6 + rp() * .6), q < .5 ? 3 : 4);
    if (dove === 1 && solo && q > .62) { q > .82 ? prova('copertoni', pt, i, l * 3.7, 0, [0, 12, -12], 3) : prova('barriera', pt, i, l * 4.3, l * 1.05, [0, 12, -12], 3); return; }
    if (solo && q < .16) { const n = 4 + rp() * 3 | 0; for (let k = 0; k < n; k++) qui(rp() * .5, l * (-.4 + k * .95)); return; }
    if (solo && q < .32) { const n = 5 + rp() * 4 | 0; for (let k = 0; k < n; k++) qui(k * 3.2 + rp() * 1.5, (rp() - .5) * 6.4); return; }
    pila(pt, i, l * (1.8 + rp() * 1.1), q < .5 ? 3 : 4); };
  d.strade.forEach(({ pt, nome }, n) => { if (!n) { pila(pt, 330, 1.5, 4); pila(pt, 1010, -3, 3); pila(pt, 1980, 2, 3); } else if (pt.length > 1000) for (let i = 240 + rp() * 360 | 0; i < pt.length - 200; i += 380 + rp() * 480 | 0) mucchio(pt, i, nome === 'grande' ? i < 3100 ? 0 : 1 : 2); });
  // la strada grande non resta mai vuota per più di cinque secondi a tutta velocità: nei buchi una cosa sola, spesso lontana dal ciglio, che invoglia a uscire
  for (const [tipo, i, lato, rot] of [['container', 560, 26, .5], ['cartellone', 610, -21, 0], ['totem', 735, 8.6, 0], ['pompa', 1140, -9.5, 0], ['serbatoio', 1300, 34, .8], ['furgone', 1375, -10, 2.4], ['totem', 1705, -8.6, 0], ['bibite', 2850, 9, 0], ['relitto', 3800, 10, 1.9], ['furgone', 3930, 10, .9], ['totem', 4005, 8.6, 0], ['campagna', 5385, -10, 2.6], ['cartellone', 5700, 21, 0], ['serbatoio', 5870, -30, 1.7], ['autobus', 7135, 15, .7], ['copertoni', 7655, -9, 0], ['cartellone', 8510, -21, 0], ['autobus', 8820, -17, 2.3], ['container', 9305, 13, .4], ['relitto', 9650, -9.5, 1.2], ['furgone', 10440, -11, 2.0], ['cartellone', 10540, 21, 0]]) prova(tipo, Gr, i, lato, tipo === 'cartellone' || tipo === 'totem' ? muso(lato, .25) : tipo === 'pompa' || tipo === 'bibite' ? verso(lato) : rot);
  // i bidoni accesi di chi ci vive: di notte segnano la via
  for (const s of d.strade) if (s.nome !== 'rettilineo') for (let i = s.nome === 'anello' ? 175 : 130, k = 0; i < s.pt.length - 40; i += 330, k++) { const l = k % 2 ? 1 : -1; prova('falo', s.pt, i, l * 9.2, verso(l)) || prova('falo', s.pt, i, -l * 9.2, verso(-l)); }
  const asfalto = (pt, da, passo, f) => { for (let i = da, k = 0; i < pt.length; i += passo) if (pt[i].w[0] > .95) f(i, k++); };
  for (const pt of [A, S.ovest, S.est, Gr, S.viadotto, S.raffineria, S.citta]) { asfalto(pt, 150, 310, i => prova('soccorso', pt, i, 8.4, verso(1))); asfalto(pt, 70, 118, (i, k) => prova('guardrail', pt, i, k % 2 ? 7.6 : -7.6, verso(k % 2 ? 1 : -1))); asfalto(pt, 22, 52, (i, k) => prova(k % 4 === 2 ? 'lampione_rotto' : 'lampione', pt, i, -8.4, verso(-1), [0, 6, -6])); } // i lampioni stanno dalla parte opposta ai pali della luce
  const rincorsa = (x, z, m) => Math.abs(z - VIAD.z - 13) < 6 + m && Math.abs(x - VIAD.x) < 168 + m; // la linea del salto resta sgombra
  for (let i = ogg.length - 1; i > 0; i--) if (ogg[i].tipo === 'traliccio' && ogg.some((q, k) => k < i && q.tipo === 'traliccio' && ipo(q.x - ogg[i].x, q.z - ogg[i].z) < 25)) ogg.splice(i, 1);
  d.oggetti = ogg.filter(q => { q.y = t.altezza(q.x, q.z); return !rincorsa(q.x, q.z, R[q.tipo] || 3) && Math.max(Math.abs(q.x), Math.abs(q.z)) < M - 60 && !sottoArco(q.x, q.z, R[q.tipo] || 3) && (q.tipo === 'rampa' || q.tipo === 'cartello' || piano(q.x, q.z, 3) < 3.2) && libero(q.x, q.z, 2); });
  // libere anche la rincorsa e l'atterraggio delle rampe. Le cose stanno in caselle da 32 metri: si guardano solo quelle attorno
  const caselle = Array.from({ length: 128 * 128 }, () => null), salti = d.oggetti.filter(q => q.tipo === 'rampa'), cas = v => lim((v + 2048) >> 5, 0, 127); for (const q of d.oggetti) { const k = cas(q.z) * 128 + cas(q.x); (caselle[k] ||= []).push(q); }
  const lontano = (x, z, m) => { const a0 = cas(x - 14 - m), a1 = cas(x + 14 + m), b0 = cas(z - 14 - m), b1 = cas(z + 14 + m); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const L = caselle[b * 128 + a]; if (L) for (const q of L) if (ipo(x - q.x, z - q.z) <= (R[q.tipo] || 3) + m) return false; } return !salti.some(q => ipo(x - q.x, z - q.z) < 180 && corsia(q, x, z, m)); };
  // paletti lungo gli sterrati, un po' di qua e un po' di là; sul monte sempre dalla parte del burrone, sopra l'argine
  const pal = d.paletti = []; d.strade.forEach(s => { if (s.nome === 'rettilineo') return; const pt = s.pt; for (let i = 14; i < pt.length - 8; i += 17) { const p = pt[i], k = i / 17 | 0; if (p.w[0] > .4 || (s.nome === 'anello' && p.w[2] > .8)) continue; const alt = l => t.altezza(p.x + p.tz * l, p.z - p.tx * l), giu = s.nome === 'monte' ? p.y - Math.min(alt(15), alt(-15)) : 0, ripida = giu > 4; const nuda = p.w[3] > .5; if (!ripida && !nuda && k % 2) continue; // sulla roccia i solchi si vedono poco: paletti più fitti, ai due lati
    const lato = ripida ? (alt(15) < alt(-15) ? 8.3 : -8.3) : ((nuda ? k % 2 : k % 4) ? -1 : 1) * (6 + r() * .8), x = p.x + p.tz * lato, z = p.z - p.tx * lato; if (dd(x, z) < 5.2 || !libero(x, z, 1) || !lontano(x, z, .8) || piano(x, z, 1) > 1.6) continue;
    pal.push({ x, z, y: t.altezza(x, z) - .05, tipo: k % 6 === 2 || r() < .22 ? 1 : 0, rot: Math.atan2(p.tx, p.tz) + (lato > 0 ? Math.PI : 0) + (r() - .5) * .7, incl: (r() - .5) * .28, incl2: (r() - .5) * .28, g: .9 + r() * .35 }); } });
  d.rocce = rocce.filter(q => !rincorsa(q.x, q.z, q.g * 1.4 + .5) && lontano(q.x, q.z, q.g + 1) && !sottoArco(q.x, q.z, 0)); d.cespugli = cesp.filter(q => lontano(q.x, q.z, 0)); d.bidoni = bid.filter(q => lontano(q[0], q[1], 1) && libero(q[0], q[1], 0)); d.pali = pali.filter(q => !rincorsa(q.x, q.z, 1) && lontano(q.x, q.z, 1));
  // in curva si scivola larghi: lì le cose dure messe sulla carreggiata della strada grande vanno fuori dal ciglio. Per ultimo, così il resto del mondo non si sposta
  for (const q of d.oggetti) if (q.tipo === 'copertoni' || q.tipo === 'barriera') {
    let m = 1e9, i = 0; Gr.forEach((p, k) => { const e = ipo(p.x - q.x, p.z - q.z); if (e < m) { m = e; i = k; } }); if (m > 5.5) continue; const p = Gr[i], a = Gr[Math.max(0, i - 60)], b = Gr[Math.min(Gr.length - 1, i + 45)]; if (a.tx * b.tx + a.tz * b.tz > .985) continue;
    const l = (q.x - p.x) * p.tz - (q.z - p.z) * p.tx < 0 ? -1 : 1; for (const e of [8.4, 9.6, 11]) { const x = p.x + p.tz * l * e, z = p.z - p.tx * l * e; if (d.oggetti.some(o => o !== q && ipo(o.x - x, o.z - z) < (R[o.tipo] || 3) + 2.6) || piano(x, z, 2) > 2) continue; q.x = x; q.z = z; q.y = t.altezza(x, z); break; }
  }
}

// ------------------------------------------------------------------ interrogazioni
export class Terreno {
  constructor(dati = genera()) {
    this.d = dati; this.N = dati.N; this.passo = dati.passo; this.meta = (this.N - 1) / 2 * this.passo; this.dati = true; this.grezzo = dati.grezzo; this.liscio = dati.liscio; this.sup = dati.sup;
    this.strade = dati.strade; this.percorso = dati.strade[0].pt; this.lunghezza = this.percorso[this.percorso.length - 1].l + 1; this.posti = dati.posti; for (const k of ['paletti', 'rocce', 'cespugli', 'bidoni', 'pali', 'oggetti', 'archi']) this[k] = dati[k];
    this.punti = dati.strade.flatMap(s => s.pt.filter((_, i) => i % 4 === 0));
  }
  distanza(x, z) { const N = this.N, D = this.d.dist, u = (x + this.meta) / this.passo, v = (z + this.meta) / this.passo, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, r = j * N + i; if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 99; const d = (D[r] * (1 - a) + D[r + 1] * a) * (1 - b) + (D[r + N] * (1 - a) + D[r + N + 1] * a) * b; return d >= 254 ? 99 : d / 5; } // metri dalla strada più vicina
  campo(A, x, z) { // B-spline quadratica: superficie continua, senza spigoli
    const N = this.N, u = (x + this.meta) / this.passo, v = (z + this.meta) / this.passo, i = Math.min(N - 2, Math.max(1, Math.round(u))), j = Math.min(N - 2, Math.max(1, Math.round(v)));
    const a = Math.max(-0.5, Math.min(0.5, u - i)), b = Math.max(-0.5, Math.min(0.5, v - j));
    const a0 = 0.5 * (0.5 - a) * (0.5 - a), a1 = 0.75 - a * a, a2 = 0.5 * (0.5 + a) * (0.5 + a), b0 = 0.5 * (0.5 - b) * (0.5 - b), b1 = 0.75 - b * b, b2 = 0.5 * (0.5 + b) * (0.5 + b);
    const r = j * N + i; return b0 * (a0 * A[r - N - 1] + a1 * A[r - N] + a2 * A[r - N + 1]) + b1 * (a0 * A[r - 1] + a1 * A[r] + a2 * A[r + 1]) + b2 * (a0 * A[r + N - 1] + a1 * A[r + N] + a2 * A[r + N + 1]);
  }
  altezza(x, z) { return this.campo(this.grezzo, x, z); }
  normale(x, z) { const e = 0.35, dx = (this.altezza(x + e, z) - this.altezza(x - e, z)) / (2 * e), dz = (this.altezza(x, z + e) - this.altezza(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; }
  superficie(x, z, o) {
    const N = this.N, S = this.sup, u = Math.min(N - 2, Math.max(0, (x + this.meta) / this.passo)), v = Math.min(N - 2, Math.max(0, (z + this.meta) / this.passo)), i = u | 0, j = v | 0, a = u - i, b = v - j, r = (j * N + i) * 4, d = N * 4;
    for (let k = 0; k < 4; k++) o[k] = ((S[r + k] * (1 - a) + S[r + 4 + k] * a) * (1 - b) + (S[r + d + k] * (1 - a) + S[r + d + 4 + k] * a) * b) / 255;
    const s = this.sale(x, z); o[4] = s; if (s > 0) for (let k = 0; k < 4; k++) o[k] *= 1 - s;
  }
  sale(x, z) { if (x > -390 || z > -390) return 0; const S = this.d.sale, p = this.passo * 4, u = lim((x + this.meta) / p - .25, 0, 510.9), v = lim((z + this.meta) / p - .25, 0, 510.9), i = u | 0, j = v | 0, a = u - i, b = v - j, r = j * 512 + i; return ((S[r] * (1 - a) + S[r + 1] * a) * (1 - b) + (S[r + 512] * (1 - a) + S[r + 513] * a) * b) / 255; }
  suolo(x, z) { // altezza + ruvidità fine che si sente nelle sospensioni
    const o = this._s || (this._s = [0, 0, 0, 0, 0]); this.superficie(x, z, o); let m = 0;
    if (o[0] > 0.02) { const c = rum(x / 2.3, z / 2.3); m += o[0] * (rum(x * 0.9, z * 0.9) * 0.007 - (c > 0.42 ? (c - 0.42) * 0.22 : 0)); }
    if (o[1] > 0.02) m += o[1] * (rum(x * 0.62, z * 0.62) * 0.030 + rum(x * 1.7, z * 1.7) * 0.012);
    if (o[2] > 0.02) m += o[2] * rum(x * 0.5, z * 0.5) * 0.034;
    if (o[3] > 0.02) m += o[3] * (rum(x * 0.8, z * 0.8) * 0.062 + rum(x * 1.9 + 7, z * 1.9) * 0.022);
    if (o[4] > 0.02) m += o[4] * rum(x * 0.7, z * 0.7) * 0.007;
    return this.altezza(x, z) + m;
  }
}
