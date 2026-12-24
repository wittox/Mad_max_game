// Ruggine, la prima auto: un vecchio coupé V8 inventato, tenuto in vita con i pezzi di altre auto. Tutto è modellato qui, vertice per vertice: niente file 3D.
//
// Da dove viene ogni pezzo (che cos'era, come sta su, a che serve: le tre domande di MONDO.md):
//  scocca, fanali di sinistra      sono i suoi: del verde petrolio il sole ha lasciato qualche chiazza, il resto è ferro sabbiato
//  portiera sinistra               di un taxi: gli scacchi si indovinano. Appesa a due cerniere da cancello, è l'unica che si apre
//  portiera destra                 di un'auto di pattuglia, saldata chiusa: al finestrino tondini da muratore. Suo è anche il parafango davanti
//  cofano                          ritagliato con la fiamma: i filtri dei due carburatori non ci stavano
//  scarichi                        otto collettori, sette canne: escono dai parafanghi, passano sotto le portiere e risalgono dietro, così nella sabbia fonda non si tappano
//  faro sinistro, faro destro      uno di un camion, l'altro di un trattore. La mascherina sono tondini da cemento
//  paraurti                        davanti un guardrail con il gancio da traino, dietro la trave di un capannone
//  parafanghi larghi dietro        un anello di tubo ondulato da sottopasso, segato in due. Davanti una striscia di copertone
//  fanale destro, targa            la lente rossa di un semaforo morto; un cartello stradale tagliato, con una tacca per ogni traversata
//  portapacchi                     un pezzo di cancello
import { rum } from './rumore.js';
import { Modello, TIPO, V, lim, mix, sm, curvaPunti, morbida, ruota, chiuso } from './attrezzi.js';
import { dado, foglio, putrella, ritaglio, trave } from './grandi.js';
import { ruotaMezzo } from './pezzi.js';
import { DONATORI, sedileBus, specchio, vernice as donatore } from './recupero/carrozzeria.js';
import { gancio, guardrail, telo } from './recupero/strada.js';

// ------------------------------------------------------------------ forma della scocca
const ZA = 1.42, ZP = -1.42, YW = .345, MUSO = 2.36, CODA = -2.46, CR = .715; // assi delle ruote, altezza del mozzo, punte, quota della piega lungo la fiancata
const RUO = [[ZA, .415, 1], [ZP, .47, .30]]; // passaruota: asse, raggio, quanto è gonfia la lamiera attorno. Dietro è stato ritagliato più largo, per le gomme da sterrato
const tM = [[-2.46, .845], [-2.0, .905], [-1.42, .935], [-.7, .905], [.1, .890], [.8, .905], [1.42, .925], [2.0, .900], [2.36, .845]];
const tS = [[-2.46, .770], [-2.0, .820], [-1.35, .848], [-.6, .820], [.2, .818], [.9, .832], [1.5, .835], [2.36, .790]];
const tY = [[-2.46, .945], [-2.0, .972], [-1.35, .985], [-.75, .945], [-.2, .905], [.5, .893], [1.0, .893], [1.6, .888], [2.1, .872], [2.36, .845]];
const inset = z => { const q = z > 2.27 ? (z - 2.27) / .09 : z < -2.36 ? (-2.36 - z) / .10 : 0; return .055 * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, q) ** 2))); };
const xM = z => curvaPunti(tM, z) - inset(z), xS = z => curvaPunti(tS, z) - inset(z), yS = z => curvaPunti(tY, z) - inset(z) * .8;
const soglia = z => z > 1.9 ? mix(.31, .37, (z - 1.9) / .46) : z < -1.85 ? mix(.31, .44, (-1.85 - z) / .61) : .305;
const arco = z => { let y = soglia(z); for (const [w, R] of RUO) { const d = Math.abs(z - w); if (d < R) y = Math.max(y, YW + Math.sqrt(R * R - d * d)); } return y; };
/** x della fiancata a quota y. gola: false toglie l'incavo sotto la piega, che è solo del coupé: le portiere degli altri non ce l'hanno */
function lato(z, y, gola = true) {
  const m = xM(z), s = xS(z), ys = yS(z) - .03; let x = m - .075 * Math.pow(sm(.46, .27, y), 1.4);
  if (y > CR) x -= (m - s) * Math.pow(lim((y - CR) / (ys - CR), 0, 1.2), 1.15) * .92; else if (gola) x -= .012 * sm(CR - .16, CR - .02, y) * sm(CR + .001, CR - .02, y) + .010 * sm(CR - .03, CR - .11, y);
  for (const [w, R, k] of RUO) if (y > YW - .1) x += .034 * k * (1 - sm(R + .015, R + .15, Math.hypot(z - w, y - YW)));
  return x;
}
const boxy = (z, y) => lato(z, y, false);
// contorno dei vetri: alla cintura (B) e al tetto (T)
const B = [[0, .83], [.42, .795], [.695, .66], [.772, .50], [.776, -.86], [.735, -1.42], [.44, -1.66], [0, -1.72]];
const T = [[0, .13], [.33, .11], [.515, .035], [.578, -.06], [.580, -.58], [.530, -.74], [.33, -.83], [0, -.86]];
const cat = (K, u) => { const n = K.length, i = Math.min(n - 2, Math.floor(u)), t = u - i, a = i ? K[i - 1] : [-K[1][0], K[1][1]], b = K[i], c = K[i + 1], d = i < n - 2 ? K[i + 2] : [-K[n - 2][0], K[n - 2][1]]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); };
const CB = [...Array(141)].map((_, i) => cat(B, i / 20));
const xCint = z => { if (z >= .83 || z <= -1.72) return 0; for (let i = 1; i < CB.length; i++) if (CB[i][1] <= z) { const a = CB[i - 1], b = CB[i]; return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1] || 1)); } return 0; };
/** Quota di cofano e baule */
const yTop = (z, x) => {
  const s = xS(z) - .04, q = Math.min(1, x / s), cof = sm(.78, .95, z) * sm(2.33, 2.05, z);
  return yS(z) + .004 + .030 * (1 - q * q) * (z > 0 ? 1 : .7) + cof * (.030 * sm(.37, .31, x) - .010 * Math.exp(-(((x - .345) / .02) ** 2))) - .010 * Math.exp(-(((x - s * .93) / .03) ** 2)) + (z < -2.2 ? .035 * sm(-2.2, -2.40, z) * sm(1.0, .8, q) : 0);
};
const yCint = z => yS(z) + .022;
/** Superficie dei finestrini: u gira attorno al tetto, v 0 cintura - 1 tetto */
function serra(u, v) {
  const b = cat(B, u), t = cat(T, u), g = Math.sin(v * Math.PI) * .022, yb = u < 2.6 ? mix(.935, yCint(b[1]), sm(1.2, 2.6, u)) : u > 4.6 ? mix(yCint(b[1]), .995, sm(4.6, 6, u)) : yCint(b[1]);
  const x = mix(b[0], t[0], v), z = mix(b[1], t[1], v), l = Math.hypot(b[0], b[1] + .4) || 1;
  return [x + g * b[0] / l * .9, mix(yb, 1.305 + .012 * (1 - (t[0] / .58) ** 2), v), z + g * (b[1] + .4) / l];
}
const TETTO = [0, 1, 2, 3, 4, 5, 6].reduce((a, u) => a + serra(u, 1)[1], 0) / 7; // quota media del bordo del tetto: al centro è .034 più alto

// ------------------------------------------------------------------ attrezzi di questo file
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], TAU = 6.28318;
const nero = (M, k = .03, ru = .8) => M.gomma(k, ru), buio = M => M.mat([.010, .009, .008], .95, 0, 0, TIPO.GOMMA), ottone = M => M.mat([.26, .165, .060], .34, 1, .05, TIPO.FERRO), rame = M => M.mat([.36, .15, .065], .36, .9, -.2, TIPO.FERRO), cuoio = (M, k = 1) => M.stoffa([.085 * k, .044 * k, .022 * k], .62);
const seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
/** Fa f da una parte sola: s 1 a sinistra, -1 specchiato a destra */
const dal = (M, s, f) => { const m = M.mx; M.mx = m * s; f(s); M.mx = m; };
/** Il materiale scelto da f, da dare a lamiera() per cambiare vernice da una cella all'altra */
const tinta = (M, f) => { const c = M.col, m = M.mm; f(); const t = [M.col, M.mm]; M.col = c; M.mm = m; return t; };
/** Lamiera a griglia, con P[i][j] punti; la faccia guarda verso (d/di) x (d/dj), con gira dall'altra parte.
 *  op: salta(i, j) celle che mancano; tinte(i, j) il materiale di ogni cella, con i confini netti; usura(p, col, mm) lo ritocca punto per punto; alza quanto sta sopra; orlo quanto è spesso il bordo; normale(p, n) */
function lamiera(M, P, op = {}) {
  const ni = P.length - 1, nj = P[0].length - 1, g = op.gira ? -1 : 1, al = op.alza || 0, base = [M.col, M.mm], id = new Map(), T = [], L = new Map();
  const N = P.map((r, i) => r.map((p, j) => { let n = V.x(V.sub(P[Math.min(ni, i + 1)][j], P[Math.max(0, i - 1)][j]), V.sub(P[i][Math.min(nj, j + 1)], P[i][Math.max(0, j - 1)])); if (V.l(n) < 1e-12) n = chiuso(P, i, j, ni, nj); n = V.per(V.n(n), g); return op.normale ? op.normale(p, n) : n; }));
  const Q = (i, j) => al ? V.add(P[i][j], N[i][j], al) : P[i][j], bordo = (a, b) => { const k = Math.min(a, b) * 65536 + Math.max(a, b); if (L.has(k)) L.delete(k); else L.set(k, [a, b]); };
  const vert = (i, j, t) => { let k = T.indexOf(t); if (k < 0) k = T.push(t) - 1; const c = (k * 256 + i) * 256 + j; let q = id.get(c); if (q === undefined) { [M.col, M.mm] = op.usura ? op.usura(P[i][j], t[0], t[1]) : t; id.set(c, q = M.vert(Q(i, j), N[i][j])); } return q; };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    if (op.salta && op.salta(i, j)) continue; const t = op.tinte ? op.tinte(i, j) : base, G = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; if (g < 0) G.reverse();
    const [a, b, c, d] = G.map(([x, y]) => vert(x, y, t)); M.tri(a, b, c); M.tri(a, c, d); if (op.orlo) G.forEach(([x, y], k) => { const [u, w] = G[(k + 1) % 4]; bordo(x * 256 + y, u * 256 + w); });
  }
  if (op.orlo) { M.mat([.070, .052, .042], .6, .5, .35, TIPO.FERRO); for (const [a, b] of L.values()) { const [i, j, k, l] = [a >> 8, a & 255, b >> 8, b & 255], p = Q(i, j), q = Q(k, l); M.poli([p, q, V.add(q, N[k][l], -op.orlo), V.add(p, N[i][j], -op.orlo)], V.x(V.sub(q, p), N[i][j])); } } [M.col, M.mm] = base;
}
/** Appoggia un pezzo sulla fiancata sinistra: il suo +Z guarda fuori, +Y sta in su, +X va verso la coda. al: quanto lo stacca, giro: radianti */
function appoggia(M, z, y, f, al = 0, L = lato, giro = 0) {
  const e = .012, a = V.sub([L(z, y + e), y + e, z], [L(z, y - e), y - e, z]), b = V.sub([L(z + e, y), y, z + e], [L(z - e, y), y, z - e]); posa(M, [L(z, y), y, z], V.n(V.x(a, b)), V.n(a), f, al, giro);
}
/** Lo stesso su cofano e baule: +Z in alto, +Y verso il muso, +X verso destra */
function sopra(M, x, z, f, al = 0, giro = 0) { const e = .03; posa(M, [x, yTop(z, Math.abs(x)), z], V.n([(yTop(z, Math.abs(x - e)) - yTop(z, Math.abs(x + e))) / (2 * e), 1, (yTop(z - e, Math.abs(x)) - yTop(z + e, Math.abs(x))) / (2 * e)]), Z, f, al, giro); }
/** Terna con +Z lungo n e +Y più vicino possibile a su */
function posa(M, o, n, su, f, al = 0, giro = 0, s = 1) { const w = V.n(V.add(su, n, -V.p(su, n))), u = V.x(w, n), c = Math.cos(giro), q = Math.sin(giro); M.con(V.add(o, n, al), p => V.add(V.add(V.per(u, p[0] * c - p[1] * q), w, p[0] * q + p[1] * c), n, p[2]), s, f); }
/** Graffio fino al ferro lungo i punti [z, y] della fiancata, largo w al centro */
function graffio(M, pt, w, L = lato, al = .003) { const c = M.col, m = M.mm, n = pt.length - 1; M.mat([.30, .28, .25], .36, .9, .05, TIPO.FERRO); lamiera(M, pt.map(([z, y], k) => { const h = w * (.12 + Math.sin(k / n * 3.1416)); return [y - h / 2, y + h / 2].map(q => [L(z, q), q, z]); }), { alza: al }); M.col = c; M.mm = m; }
/** Cerniera da cancello avvitata fuori: nocca sull'origine, bandella verso +X lunga l, piastra corta verso -X */
function cerniera(M, l = .20) {
  M.ferro(.40, [.085, .078, .070]); M.tornio([[.0003, -.046], [.012, -.044], [.0135, -.038], [.0135, .038], [.012, .044], [.0003, .046]], 8, [0, 0, .012], Y); ritaglio(M, [[.008, -.026], [l * .75, -.013], [l, -.008], [l, .008], [l * .75, .013], [.008, .026]], .006, [0, 0, .006], X, Y); ritaglio(M, [[-.085, -.030], [-.008, -.030], [-.008, .030], [-.085, .030]], .006, [0, 0, .006], X, Y);
  for (const [x, y] of [[l * .32, 0], [l * .62, 0], [l * .92, 0], [-.066, .018], [-.066, -.018], [-.032, 0]]) { if (x > 0) M.ferro(.35, [.22, .205, .18]); else M.ferro(.45, [.16, .15, .135]); dado(M, [x, y, .009], Z, .0085); }
}
/** Corda di canapa tesa lungo i punti */
const corda = (M, pt, r = .0075, n = 4, seg = 4) => { M.stoffa([.165, .125, .075], .95); const P = morbida(pt, n); M.tubo(P, t => r * (.88 + .18 * (Math.round(t * (P.length - 1)) % 2)), seg); };
/** Manometro vero: ghiera, quadrante sporco, tacche e lancetta. c centro del dorso, n verso in cui guarda, a dove punta la lancetta (radianti, 0 = in alto) */
function manometro(M, c, n, r, a, su = Y, ghiera = ottone) {
  posa(M, c, n, su, () => {
    ghiera(M); M.tornio([[.0003, 0], [r * .92, 0], [r * 1.04, r * .10], [r * 1.10, r * .30], [r * 1.10, r * .50], [r * .98, r * .56], [r * .93, r * .44]], 12, [0, 0, 0], Z); M.mat([.27, .235, .170], .5, 0, 0, TIPO.GOMMA); M.poli(Array.from({ length: 12 }, (_, k) => [Math.cos(k / 12 * TAU) * r * .95, Math.sin(k / 12 * TAU) * r * .95, r * .43]), Z);
    const raggio = (b, r0, r1, w, h) => { const u = [Math.sin(b), Math.cos(b)], q = (t, s) => [u[0] * t + u[1] * s, u[1] * t - u[0] * s, h]; M.poli([q(r0, -w), q(r1, -w * .6), q(r1, w * .6), q(r0, w)], Z); }; nero(M, .02, .6); for (let k = 0; k <= 8; k++) raggio(-2.3 + k * .575, r * .66, r * .86, r * (k % 2 ? .016 : .034), r * .445); M.mat([.30, .030, .018], .5, 0, 0, TIPO.GOMMA); raggio(1.95, r * .60, r * .84, r * .15, r * .44); nero(M, .015, .5); raggio(a, -r * .20, r * .78, r * .045, r * .47); dado(M, [0, 0, r * .46], Z, r * .11, 6);
  });
}

// ------------------------------------------------------------------ la finitura: quasi un colore solo
const PETROLIO = [.085, .175, .172], ACCIAIO = [.082, .076, .069], RUGGINE = [.074, .041, .027];
/** Macchie grandi e piccole, sempre uguali: rumore in un punto dello spazio */
const macchia = (p, s, k = 1) => { const a = p[2] + p[0] * .6, b = p[1] * 1.4 - p[0] * .8; return rum(a * 1.7 * k + s, b * 1.7 * k) + .45 * rum(a * 5.3 * k, b * 5.3 * k + s); };
/** Fuliggine: attorno alle bocche degli scarichi e dove escono i collettori */
const NERO_FUMO = [[1, .60, .80, .30, .85], [1, .42, -1.98, .30, .7], [1, .98, -2.42, .27, .45]];
const fumo = p => NERO_FUMO.reduce((m, [x, y, z, r, k]) => p[0] * x > 0 ? Math.max(m, k * sm(r, r * .1, Math.hypot(p[1] - y, (p[2] - z) * (p[2] < z ? .7 : 1.8)))) : m, 0);
/** Lamiera bruciata dal sole e sabbiata dal vento: la vernice resta a chiazze, sotto ci sono acciaio e ruggine scura.
 *  q: quanta ne resta (.36 circa un quarto), k: quanto è scurita, s: un altro disegno, lato: 1 sinistra, -1 destra */
const bruciata = (q = .36, k = .60, s = 3.1, sx = 1) => (p, c, m) => {
  if (m[3] !== TIPO.VERNICE) return [c, m]; const w = [p[0] * sx, p[1], p[2]]; let r = 0; for (const [z, R] of RUO) r = Math.max(r, sm(.12, 0, Math.hypot(p[2] - z, p[1] - YW) - R)); const f = fumo(w);
  const t = sm(.40, .62, q + .5 * macchia(w, s) - .4 * sm(1.4, 2.3, p[2])), g = sm(.45, .75, .50 + .6 * macchia(w, s + 5.6, 1.4) + .15 * r + .12 * sm(.55, .35, p[1]));
  return [V.per(V.mix(V.mix(ACCIAIO, RUGGINE, g), V.per(c, k), t), 1 - .85 * f), [mix(mix(.50, .72, g), .60, t) + .2 * f, mix(mix(.90, .15, g), .03, t), lim(mix(mix(.18, .42, g), m[2] * .85, t) + .10 * r - .5 * f, 0, 1), t > .5 ? TIPO.VERNICE : TIPO.FERRO]];
};
/** SUA: usura della lamiera sua. scuro2: scurisce di k (e arrugginisce di g) i pezzi del magazzino, che nascono più puliti */
const SUA = bruciata(.35, .62, 3.1), petrolio = M => M.vernice(PETROLIO, .30, .5), scuro2 = (M, k, f, g = 1) => { const a = M.c.length / 3; f(); for (let i = a * 3; i < M.c.length; i++) M.c[i] *= k; for (let i = a * 4 + 2; i < M.m.length; i += 4) M.m[i] *= g; }, legno = (M, k = 1) => M.mat([.135 * k, .088 * k, .052 * k], .9, 0, 0, TIPO.OSSO), grezzo = (M, r = .55, k = 1) => M.ferro(r, [.105 * k, .092 * k, .080 * k], .6);


// ------------------------------------------------------------------ la scocca del coupé
const PORTA = [.60, -.66], GOLA = 19; // fessure davanti e dietro delle portiere; colonna della sezione che corre lungo la fessura del cofano e del baule
/** Mezza sezione a una quota z: dal labbro del passaruota, su per il fianco, fino al centro del cofano (o alla base dei vetri). I punti da 2 a 14 stanno sul fianco, fino a 18 sullo spigolo, GOLA sulla fessura del cofano */
const sezione = z => {
  const yb = arco(z), rs = .050, ys = yS(z), q = [[lato(z, yb) - (z > 0 ? .040 : .022), yb + .004, z], [lato(z, yb) - .004, yb, z]];
  for (let k = 0; k <= 12; k++) { const y = mix(yb + .004, ys - rs, Math.pow(k / 12, .85)); q.push([lato(z, y), y, z]); }
  for (let k = 1; k <= 4; k++) q.push(spigolo(z, k / 4));
  const x1 = xS(z) - .045, xi = Math.max(0, xCint(z) - .02), g = Math.min(x1 - .012, z > .83 ? .735 : z < -1.72 ? .66 : mix(x1, xi, .12)); // agli spigoli di muso e coda la fessura si stringe con la lamiera
  q.push([g, yTop(z, g), z]); for (const f of [.06, .2, .36, .51, .54, .57, .615, .75, .87, 1]) { const x = mix(g, xi, f); q.push([x, yTop(z, x), z]); }
  return q;
};
/** Lo spigolo alto della fiancata, fra il fianco (t 0) e il piano di sopra (t 1) */
const spigolo = (z, t, L = lato) => { const ys = yS(z), y = ys - .05, x = L(z, y), x1 = xS(z) - .045; return [mix(mix(x, x - .012, t), mix(x - .012, x1, t), t), mix(mix(y, ys, t), mix(ys, yTop(z, x1), t), t), z]; };
/** s0: da che parte sta il parafango della pattuglia (lì la scocca ha il buco) */
function scocca(M, s0) {
  const Zs = new Set([1.80, 1.04, MUSO, 2.358, 2.35, 2.31, 2.27, 2.2, 1.9, .95, .9, .83, .78, PORTA[0], .3, 0, -.3, PORTA[1], -.88, -1.9, -2.2, -2.28, -2.36, -2.44, -2.455, CODA]);
  for (const [w, RA] of RUO) { for (let k = 0; k <= 12; k++) Zs.add(+(w + RA * Math.cos(k / 12 * Math.PI)).toFixed(5)); for (const e of [RA, -RA]) for (const d of [.0004, -.0004, .06, -.06]) Zs.add(+(w + e + d).toFixed(5)); }
  const zz = [...Zs].sort((a, b) => b - a), S = zz.map(sezione), dove = z => zz.findIndex(q => q <= z), [a0, a1, a2, h0, h1] = [2.27, ...PORTA, 1.80, 1.04].map(dove), sim = (p, n) => p[0] < 1e-4 ? V.n([0, n[1], n[2]]) : n;
  petrolio(M); for (const s of [1, -1]) dal(M, s, () => lamiera(M, S, { normale: sim, usura: SUA, salta: (i, j) => j >= GOLA + 7 && i >= h0 && i < h1 || i >= a1 && i < a2 && j >= 3 || s === s0 && i >= a0 && i < a1 && j > 0 && j < GOLA }));
  parafango(M, s0, S.slice(a0, a1 + 1).map(q => q.slice(1, GOLA + 1)));
  calotta(M, S[0], MUSO, 1, .675, .715, .115, .13, 9); calotta(M, S[S.length - 1], CODA, -1, .725, .70, .085, .05, 10); padiglione(M);
  // fessure di cofano e baule
  nero(M, .012, .9); const nastro = (f, a, b, n, w) => lamiera(M, seq(a, b, n).map(t => { const p = f(t), d = V.n(V.sub(f(t + .002), p)), l = V.x(Y, d); return [-.5, .5].map(k => V.add(p, l, k * w)); }), { alza: .0016 }), lungo = x => z => [x, yTop(z, x), z], largo = z => x => [x, yTop(z, x), z];
  for (const s of [1, -1]) dal(M, s, () => { nastro(lungo(.735), .93, 2.27, 16, .009); nastro(lungo(.66), -2.38, -1.80, 8, .008); nastro(largo(.93), 0, .735, 8, .009); nastro(largo(2.27), 0, .735, 8, .009); nastro(largo(-1.80), 0, .66, 8, .008); });
}
/** Muso e coda: la cornice e la bocca incassata. S0 sezione di partenza, z quota, dz verso, cy altezza del centro, hw e hh mezze misure della bocca, prof quanto è fonda, e quanto è squadrata */
function calotta(M, S0, z, dz, cy, hw, hh, prof, e) {
  const fuori = S0.slice(1).map(p => [p[0], p[1]]), yb = S0[1][1]; fuori.unshift([0, yb], [.3, yb], [.6, yb]);
  const bocca = fuori.map(([x, y]) => { const a = Math.atan2(y - cy, x), c = Math.cos(a), s = Math.sin(a), t = 1 / Math.pow(Math.pow(Math.abs(c) / hw, e) + Math.pow(Math.abs(s) / hh, e), 1 / e); return [Math.max(0, c * t), cy + s * t]; }), n = bocca.length - 1; bocca[0] = [0, cy - hh]; bocca[n] = [0, cy + hh];
  const anello = (f, m) => { for (const s of [1, -1]) dal(M, s, () => lamiera(M, fuori.map((_, i) => Array.from({ length: m + 1 }, (_, j) => f(i, j))), { gira: dz < 0, usura: SUA })); };
  petrolio(M); anello((i, j) => { const t = [0, .5, .93, 1][j], a = fuori[i], b = bocca[i]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), z + dz * [0, .010, .012, .004][j]]; }, 3);
  buio(M); anello((i, j) => { const b = bocca[i]; return [b[0] * (1 - .02 * j), cy + (b[1] - cy) * (1 - .02 * j), z + dz * .004 - dz * prof * j / 2]; }, 2); anello((i, j) => { const b = bocca[i]; return [b[0] * .96 * (1 - j), cy + (b[1] - cy) * .96 * (1 - j), z - dz * prof]; }, 1);
}
/** Tetto, montanti e cornici dei vetri */
function padiglione(M) {
  const uv = (u0, u1, v0, v1, ni, nj, op) => lamiera(M, seq(u0, u1, ni).map(u => seq(v0, v1, nj).map(v => serra(u, v))), { usura: SUA, ...op });
  for (const s of [1, -1]) dal(M, s, () => {
    petrolio(M); uv(1.90, 3.10, -.10, 1, 7, 6); uv(3.96, 5.22, -.10, 1, 8, 6); // montante davanti e montante dietro
    uv(0, 1.9, .93, 1, 14, 2); uv(3.1, 3.96, .925, 1, 6, 2); uv(5.22, 7, .92, 1, 12, 2); uv(0, 1.9, -.10, .035, 14, 2); uv(3.1, 3.96, -.10, .03, 6, 2); uv(5.22, 7, -.10, .04, 12, 2); uv(3.505, 3.535, .03, .93, 1, 6, { alza: .004 });
    lamiera(M, seq(0, 26, 26).map(i => [0, 1, 2, 3, 4, 5, 6].map(j => { const u = i / 26 * 7, k = [0, .04, .10, .2, .4, .65, 1][j], p = serra(u, 1); return [mix(p[0], 0, k), mix(p[1], TETTO, k * k * (3 - 2 * k)) + .034 * Math.sqrt(1 - (1 - k) ** 2), mix(p[2], -.36, k)]; })), { usura: SUA, normale: (p, n) => Math.hypot(p[0], p[2] + .36) < .01 ? [0, 1, 0] : n[1] < 0 ? n.map(x => -x) : n });
    grezzo(M, .4, 1.6); M.tubo(seq(1.95, 5.15, 13).map(u => { const p = serra(u, 1), l = Math.hypot(p[0], p[2] + .36) || 1; return [p[0] + p[0] / l * .009, p[1] - .004, p[2] + (p[2] + .36) / l * .009]; }), .0065, 4); // grondaia
    nero(M, .018, .6); for (const [a, b, c, d, n] of [[0, 1.9, .035, .055, 14], [0, 1.9, .905, .93, 14], [3.1, 3.96, .03, .05, 6], [3.1, 3.96, .90, .925, 6], [5.22, 7, .04, .06, 12], [5.22, 7, .895, .92, 12]]) uv(a, b, c, d, n, 1, { alza: .003 }); for (const [a, b] of [[1.86, 1.91], [3.09, 3.115], [3.945, 3.97], [5.20, 5.25]]) uv(a, b, .03, .93, 1, 6, { alza: .003 });
  });
}

// ------------------------------------------------------------------ i pezzi degli altri
/** Parafango davanti della pattuglia: era un'auto di polizia blu. Imbullonato lungo la fessura del cofano, saldato in cima al montante, un dito fuori dal filo della portiera */
function parafango(M, s, P) {
  dal(M, s, () => {
    const botta = ([x, y, z]) => .020 * Math.exp(-(((z - 2.08) / .10) ** 2) - ((y - .60) / .11) ** 2) + .012 * Math.exp(-(((z - .82) / .09) ** 2) - ((y - .52) / .07) ** 2) + .005 * rum(z * 4.1, y * 5.3); donatore(M, 'pattuglia', { ruggine: .30 });
    lamiera(M, P.map(q => q.map(p => p[1] < .84 ? [p[0] - botta(p), p[1], p[2]] : p)), { alza: .005, orlo: .015, usura: bruciata(.34, .8, 5.1, -1) });
    for (const z of [1.02, 1.20, 1.44, 1.70, 1.95, 2.18]) { if (z === 1.70) M.cromo(.4); else M.ferro(.6); sopra(M, .752, z, () => dado(M, [0, 0, 0], Z, .011), .004); } M.saldatura([[.75, .905, .90], [.752, .908, .80], [.745, .912, .70], [.74, .915, .62]], .006);
    appoggia(M, 2.02, .555, () => { nero(M, .02, .5); M.scatola([0, 0, .002], [.062, .026, .008], .004); for (let k = 0; k < 4; k++) { M.mat(V.per([.20, .06, .010], k % 2 ? 1 : .7), .18, 0, 0, TIPO.GOMMA); M.poli([[-.054 + k * .027, -.019, .011 + .005 * (k % 2)], [-.027 + k * .027, -.019, .016 - .005 * (k % 2)], [-.027 + k * .027, .019, .016 - .005 * (k % 2)], [-.054 + k * .027, .019, .011 + .005 * (k % 2)]], Z); } }, .004); // la sua freccia arancio
    graffio(M, [[1.95, .70], [1.80, .735], [1.64, .772], [1.44, .782], [1.22, .764]], .010, lato, .009); graffio(M, [[.98, .60], [.88, .585], [.74, .60]], .008, lato, .009);
  });
}
/** Punto della pelle di una portiera: r è la quota, oppure 10 + t lungo lo spigolo alto, 12 alla base del vetro. e: quanto sporge */
const pelle = (z, r, L, e) => { if (r < 10) return [L(z, r) + e, r, z]; if (r <= 11) { const t = r - 10, p = spigolo(z, t, L); return [p[0] + e * Math.cos(t * 1.57), p[1] + e * Math.sin(t * 1.57), z]; } const x = xCint(z) - .02; return [x, yTop(z, x) + e, z]; };
/** Portiera sinistra di un taxi, ocra a scacchi: quella sua era marcia. Tagliata sotto il finestrino, perché la cornice è rimasta quella del coupé, e appesa a due cerniere da cancello */
function portieraTaxi(M) {
  const zA = PORTA[0] - .008, zP = PORTA[1] + .008, n = 15, q = (zA - zP) / n, Zc = [zA, zA - .007, ...seq(zA - q, zP + q, n - 2), zP + .007, zP], R = [.372, .379, .41, .45, .492, .500, .545, .59, .634, .675, .7155, .757, .798, .807, .828, 10, 10.35, 10.7, 11, 12];
  const giallo = tinta(M, () => donatore(M, 'taxi')), nera = tinta(M, () => donatore(M, 'taxi', { col: [.030, .028, .026] })), bianca = tinta(M, () => donatore(M, 'taxi', { due: true })), stampo = r => r < .496 || r > .802 ? .004 : .012;
  const botta = (z, y) => .013 * Math.exp(-(((z + .28) / .15) ** 2) - ((y - .47) / .08) ** 2) + .010 * Math.exp(-(((z - .33) / .08) ** 2) - ((y - .68) / .09) ** 2) + .003 * rum(z * 5, y * 6);
  lamiera(M, Zc.map((z, i) => R.map((r, j) => { const o = i === 0 || i === Zc.length - 1 || j === 0; return pelle(z, r, boxy, (o ? .001 : stampo(r)) + (z < -.5 ? .006 * sm(-.5, -.65, z) : 0) - (r < 10 ? botta(z, r) : 0)); })), {
    orlo: .020, tinte: (i, j) => j >= 8 && j < 12 && i > 0 && i <= n ? (i + (j > 9 ? 1 : 0)) % 2 ? nera : bianca : giallo,
    usura: bruciata(.42, .27, 12.4) });
  nero(M, .030, .6); const x = z => boxy(z, .557) + .013; for (const [a, b] of [[.575, .26], [.26, -.06], [-.06, -.36], [-.36, -.635]]) trave(M, [x(a), .557, a], [x(b), .557, b], .016, .034, Y, true); // il listello di gomma, consumato
  appoggia(M, -.515, .822, () => { nero(M, .02, .5); ritaglio(M, [[-.080, -.024], [.080, -.024], [.080, .020], [-.080, .020]], .006, [0, 0, 0], X, Y, { retro: false }); M.cromo(.18); M.poli([[-.072, -.010, .006], [.072, -.010, .006], [.072, .014, .016], [-.072, .014, .016]], [0, -.35, 1]); M.poli([[-.072, .014, .016], [.072, .014, .016], [.072, .019, .003], [-.072, .019, .003]], Y); M.poli([[-.072, -.010, .006], [-.072, .014, .016], [-.072, .019, .003]], [-1, 0, 0]); M.poli([[.072, -.010, .006], [.072, .014, .016], [.072, .019, .003]], X); M.cromo(.3); M.tornio([[.011, 0], [.010, .005], [.0003, .006]], 8, [.045, -.042, .002], Z); }, .010, boxy); // maniglia ad aletta e serratura
  graffio(M, [[.44, .60], [.24, .585], [.02, .598], [-.20, .575]], .009, boxy, .015); graffio(M, [[-.47, .775], [-.53, .762], [-.60, .77]], .006, boxy, .016);
  for (const [y, l] of [[.455, .24], [.735, .20]]) appoggia(M, PORTA[0], y, () => cerniera(M, l), .017, boxy);
  M.con([boxy(.47, .85) - .030, .900, .455], ruota(0, .06, 0), 1, () => scuro2(M, .45, () => specchio(M, 'taxi', { corto: true })));
}
/** Portiera destra di una pattuglia: bianca sopra, blu sotto, tutte e due quasi andate. È saldata chiusa: si entra dall'altra parte */
function portieraPattuglia(M) {
  dal(M, -1, () => {
    const zA = PORTA[0] - .009, zP = PORTA[1] + .009, L = (z, y) => { const m = xM(z), s = xS(z), ys = yS(z) - .03; return m - .050 * sm(.44, .27, y) ** 1.4 - (y > .66 ? (m - s) * lim((y - .66) / (ys - .66), 0, 1.2) ** 1.5 * .92 : 0) - .008 * sm(.600, .612, y) * sm(.70, .66, y); };
    const Zc = [zA, zA - .008, ...seq(zA - .10, zP + .10, 11), zP + .008, zP], R = [.374, .383, .42, .47, .475, .53, .585, .600, .612, .65, .68, .73, .78, .82, 10, 10.35, 10.7, 11, 12], blu = tinta(M, () => donatore(M, 'pattuglia')), bianca = tinta(M, () => donatore(M, 'pattuglia', { due: true }));
    const botta = (z, y) => .022 * Math.exp(-(((z - .20) / .17) ** 2) - ((y - .53) / .09) ** 2) + .003 * rum(z * 5, y * 6);
    lamiera(M, Zc.map((z, i) => R.map((r, j) => { const o = i === 0 || i === Zc.length - 1 || j === 0; return pelle(z, r, L, (o ? .001 : r < .472 ? .014 : .008) - (r < 10 ? botta(z, r) : 0)); })), { orlo: .020, tinte: (i, j) => j < 7 ? blu : bianca, usura: (p, c, m) => bruciata(c[0] > .3 ? .40 : .46, c[0] > .3 ? .26 : .80, 6.3, -1)(p, c, m) });
    M.saldatura(seq(.40, .80, 5).map(y => [L(zP, y) + .008, y, zP - .004]), .008); M.saldatura(seq(.40, .78, 5).map(y => [L(zA, y) + .008, y, zA + .004]), .007);
    appoggia(M, -.50, .775, () => { nero(M, .02, .5); ritaglio(M, [[-.085, -.022], [.085, -.022], [.085, .022], [-.085, .022]], .006, [0, 0, 0], X, Y, { retro: false }); M.scatola([0, .006, .010], [.070, .010, .007], .004); }, .008, L);
    // la toppa di lamiera sopra lo strappo più lungo, chiuso con il fil di ferro
    grezzo(M, .7, .9); lamiera(M, seq(-.22, -.50, 4).map(z => [.46, .53, .60].map(y => [L(z, y) + .013, y + .03 * (z + .36), z])), { orlo: .006 }); for (const [z, y] of [[-.48, .475], [-.36, .478], [-.24, .485], [-.48, .578], [-.24, .590]]) { M.ferro(.4, [.17, .16, .14]); appoggia(M, z, y, () => dado(M, [0, 0, 0], Z, .010, 5), .014, L); }
    // tondini da muratore al finestrino
    grezzo(M, .8, .8); for (const v of [.24, .47, .70]) M.tubo(seq(2.98, 4.12, 5).map((u, k) => { const p = serra(u, v), l = Math.hypot(p[0], p[2] + .4); return [p[0] + .026 * p[0] / l, p[1] + .006 * Math.sin(k * 2 + v * 9), p[2]]; }), .0085, 5); for (const u of [3.28, 3.78]) M.tubo(seq(-.06, .97, 4).map(v => { const p = serra(u, v); return [p[0] + .014, p[1], p[2]]; }), .0085, 5);
    M.con([L(.47, .85) - .044, .902, .47], null, 1, () => scuro2(M, .6, () => specchio(M, 'pattuglia', { corto: true })));
  });
}

// ------------------------------------------------------------------ davanti
function davanti(M) {
  // la mascherina: tondini da cemento saldati su due angolari, uno storto e uno più grosso dove ne mancava uno
  grezzo(M, .65, .9); for (const y of [.548, .826]) trave(M, [-.465, y, 2.374], [.465, y, 2.374], .018, .026, Z); for (const s of [1, -1]) trave(M, [s * .465, .53, 2.372], [s * .465, .845, 2.372], .026, .016, X);
  for (let k = 0; k < 15; k++) { const x = -.420 + k * .060, g = k === 10; M.ferro(g ? .85 : .5, V.per([.165, .15, .13], .75 + .35 * ((k * 7) % 5) / 4), .5); const y1 = .848 + .014 * ((k * 3) % 4); M.tubo(k === 4 ? [[x, .525, 2.392], [x + .014, .64, 2.406], [x - .010, .74, 2.380], [x, y1, 2.392]] : [[x, .525, 2.392], [x, y1, 2.392]], g ? .016 : .0115, 6); }
  M.ferro(.75, [.050, .042, .036]); for (let k = 0; k < 9; k++) trave(M, [-.58, .60 + k * .021, 2.300], [.58, .60 + k * .021, 2.300], .020, .003, Y, false);
  // a sinistra il faro tondo di un camion, a destra quello di un trattore: ognuno con la sua staffa
  scuro2(M, .62, () => M.faro([.612, .715, 2.415], [.02, 0, 1], .142, { griglia: true })); grezzo(M, .6); trave(M, [.612, .50, 2.345], [.612, .59, 2.345], .07, .012, Z); for (const x of [.50, .724]) trave(M, [x, .715, 2.27], [x, .715, 2.42], .030, .006, X);
  grezzo(M, .75, .8); ritaglio(M, [[-.145, -.120], [.135, -.126], [.142, .118], [-.128, .124]], .006, [-.630, .690, 2.372], X, Y); for (const [x, y] of [[-.755, .586], [-.505, .582], [-.500, .792], [-.745, .796]]) { M.ferro(.4, [.17, .16, .14]); dado(M, [x, y, 2.375], Z, .010, 5); } scuro2(M, .62, () => M.faro([-.622, .688, 2.455], [-.03, .02, 1], .088, { guscio: [.080, .128, .122] }));
  // il paraurti è un guardrail tagliato con la fiamma, su due pezzi di trave
  scuro2(M, .42, () => M.con([0, .455, 2.462], ruota(0, -Math.PI / 2, 0), .84, () => guardrail(M, 2.20, { taglio: true, storto: .34, piega: .30, seme: 4 }))); grezzo(M, .8, .8); for (const x of [-.46, .46]) { trave(M, [x, .455, 2.24], [x, .455, 2.425], .07, .10, Y); M.ferro(.35, [.20, .185, .165]); for (const y of [.40, .51]) dado(M, [x, y - .004, 2.482], Z, .017, 6); grezzo(M, .8, .8); }
  M.mat([.080, .064, .052], .65, .8, .7, TIPO.FERRO); M.griglia((i, j) => { const x = mix(-.62, .62, i / 6); return [x, mix(.300, .400, j), mix(2.24, 2.42, j) - .04 * (x / .62) ** 2]; }, 6, 1);
  // gancio da traino e catena, sempre pronti: chi si pianta nella sabbia paga in benzina
  scuro2(M, .55, () => M.con([.18, .475, 2.528], ruota(0, .3, 0), .78, () => gancio(M, { fune: 0, col: [.12, .03, .02] }))); M.ferro(.45, [.13, .12, .105]); M.catena([[.18, .465, 2.53], [.02, .372, 2.538], [-.22, .350, 2.532], [-.44, .492, 2.512]], .0120, .108); M.catena([[-.44, .492, 2.512], [-.455, .40, 2.525], [-.45, .30, 2.520]], .0120, .108);
}

// ------------------------------------------------------------------ cofano: il motore affiora
function motore(M) {
  const Z0 = 1.04, Z1 = 1.80, w = .283, y = z => yTop(z, .28), yf = .69;
  buio(M); M.poli([[-w, yf, Z0], [w, yf, Z0], [w, yf, Z1], [-w, yf, Z1]], Y); for (const s of [1, -1]) M.poli([[s * w, yf, Z0], [s * w, yf, Z1], [s * w, y(Z1), Z1], [s * w, y(Z0), Z0]], [-s, 0, 0]); for (const [z, n] of [[Z0, 1], [Z1, -1]]) M.poli([[-w, yf, z], [w, yf, z], [w, y(z) + .02, z], [-w, y(z) + .02, z]], [0, 0, n]);
  // il taglio è rifinito con un angolare imbullonato
  grezzo(M, .55, 1.15); for (const s of [1, -1]) trave(M, [s * (w + .006), y(Z0) + .006, Z0 - .02], [s * (w + .006), y(Z1) + .006, Z1 + .02], .034, .010, Y); for (const z of [Z0, Z1]) trave(M, [-w, yTop(z, .2) + .006, z], [w, yTop(z, .2) + .006, z], .034, .010, Y); for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const z = mix(Z0 + .02, Z1 - .02, k / 5); M.ferro(.4, k === 2 ? [.28, .26, .23] : [.13, .12, .105]); dado(M, [s * (w + .008), yTop(z, .28) + .011, z], Y, .010, 5); }
  // testate e collettore di aspirazione
  M.ferro(.5, [.070, .062, .055]); M.scatola([0, .745, 1.42], [.13, .055, .35], .02); for (const s of [1, -1]) dal(M, s, () => { M.ferro(.30, [.15, .138, .122], .42); const R = ruota(0, 0, -.42), T = (a, b, c) => V.add([.190, .848, 1.42], R([a, b, c])); M.scatola([.190, .848, 1.42], [.070, .034, .330], .016, R); for (let k = -2; k <= 2; k++) M.scatola(T(k * .022, .036, 0), [.0045, .006, .29], .002, R); for (const c of [-.27, 0, .27]) { ottone(M); dado(M, T(.048, .034, c), R(Y), .010, 6); } nero(M, .02, .7); for (let k = 0; k < 4; k++) M.tubo(morbida([[.262, .80, 1.18 + k * .16], [.272, .905, 1.19 + k * .15], [.15, .925, 1.24 + k * .12], [.05, .90, 1.08]], 2), .0065, 4); });
  M.ferro(.35, [.17, .16, .145]); M.scatola([0, .838, 1.42], [.090, .034, .30], .014);
  // due carburatori doppio corpo, ognuno con il suo filtro: uno di un camion, uno di un'auto. Carta pieghettata e coperchio lucidato a mano
  for (const [z, r, h, k] of [[1.605, .168, .078, 1], [1.240, .140, .062, 0]]) {
    ottone(M); M.scatola([0, .895, z], [.066, .032, .060], .012); rame(M); M.tubo(morbida([[.070, .895, z + .02], [.13, .905, z + .05], [.17, .86, z + .10]], 3), .006, 5); const y0 = .932, y1 = y0 + .016 + h;
    grezzo(M, .4, 1.3); M.tornio([[.05, y0 - .006], [r * .96, y0], [r, y0 + .008], [r * .97, y0 + .018]], 24, [0, 0, z], Y); const n = 42; M.stoffa(k ? [.125, .092, .056] : [.085, .066, .044], .95); M.griglia((i, j) => { const a = i / n * TAU, q = r * (i % 2 ? .93 : .87); return [Math.sin(a) * q, mix(y0 + .010, y1, j), z + Math.cos(a) * q]; }, n, 1, { chiusa: true });
    if (k) M.mat([.30, .275, .24], .24, 1, .10, TIPO.FERRO); else M.ferro(.45, [.20, .185, .165], .38); M.tornio([[r * .97, y1 - .010], [r * 1.02, y1 - .006], [r * 1.01, y1 + .006], [r * .93, y1 + .012], [r * .62, y1 + .012], [r * .56, y1 + .019], [.0003, y1 + .021]], 26, [0, 0, z], Y); ottone(M); M.tornio([[.013, y1 + .018], [.013, y1 + .034], [.0003, y1 + .036]], 8, [0, 0, z], Y); for (const s of [1, -1]) M.scatola([s * .020, y1 + .032, z], [.013, .008, .004], .003);
  }
  // i manicotti del radiatore e due cinghie di cuoio che tengono chiuso il cofano
  nero(M, .022, .6); M.tubo(morbida([[.10, .84, 1.70], [.12, .90, 1.75], [.08, .86, 1.80], [.05, .80, 1.80]], 3), .024, 7); for (const s of [1, -1]) dal(M, s, () => { cuoio(M); lamiera(M, seq(1.92, 2.345, 9).map(z => [.475, .515].map(x => [x, yTop(z, x) + .006, z])), { orlo: .004 }); ottone(M); sopra(M, .495, 2.12, () => { for (const [a, b] of [[[-.028, -.022], [.028, -.022]], [[.028, -.022], [.028, .022]], [[.028, .022], [-.028, .022]], [[-.028, .022], [-.028, -.022]]]) trave(M, [...a, .010], [...b, .010], .007, .007, Z); }, .003); });
}

// ------------------------------------------------------------------ passaruota
function passaruota(M) {
  for (const s of [1, -1]) dal(M, s, () => {
    // dietro: tubo ondulato da sottopasso, segato e saldato. Le estremità sono state tagliate per far passare le gomme da sterrato
    { const R = RUO[1][1], a0 = s > 0 ? .10 : .16, a1 = s > 0 ? 2.98 : 2.86, W = [0, .16, .32, .48, .64, .80, .93, 1]; const f = (i, j) => { const a = mix(a0, a1, i / 15), st = (i === 0 || i === 15) ? .02 * ((j * 5) % 3 - 1) : 0, y0 = YW + R * Math.sin(a), z0 = ZP + R * Math.cos(a), x0 = lato(z0, Math.max(.40, Math.min(y0, .92))) - .030, x = mix(x0, 1.012 - .010 * (s < 0 ? Math.exp(-(((a - 1.9) / .2) ** 2)) * 3 : 0), W[j]), r = R + .020 + .0105 * (j % 2 ? -1 : 1) - .012 * W[j]; return [x, YW + r * Math.sin(a + st), ZP + r * Math.cos(a + st)]; };
      M.mat([.095, .080, .066], .62, .75, .55, TIPO.FERRO); foglio(M, f, 15, 7, { sp: .006, gira: false, colore: (i, j) => V.per([.100, .084, .070], .72 + .45 * (.5 + .5 * rum(i * .7 + s * 4, j * .5))), retro: M => M.mat([.04, .032, .027], .9, .3, .6, TIPO.FERRO) });
      M.saldatura(seq(.35, 2.75, 10).map(a => { const y = YW + (R + .034) * Math.sin(a), z = ZP + (R + .034) * Math.cos(a); return [lato(z, Math.min(y, .90)) + .002, y, z]; }), .008); }
    // davanti: una striscia di copertone imbullonata sul labbro tagliato
    { const R = RUO[0][1], a0 = .42, a1 = s > 0 ? 2.80 : 2.62; nero(M, .026, .95); foglio(M, (i, j) => { const a = mix(a0, a1, i / 16), y = YW + R * Math.sin(a), z = ZA + R * Math.cos(a), r = R + .012 + .020 * [0, .5, .8, 1][j] - .030 * j / 3 + (j === 3 ? .010 * (i % 2) : 0); return [mix(lato(z, y) - .020, .995, j / 3), YW + r * Math.sin(a), ZA + r * Math.cos(a)]; }, 16, 3, { sp: .010 }); for (let k = 0; k < 9; k++) { const a = mix(a0 + .1, a1 - .1, k / 8), y = YW + (R + .032) * Math.sin(a), z = ZA + (R + .032) * Math.cos(a); M.ferro(.45, k % 4 === 1 ? [.26, .24, .21] : [.12, .11, .095]); appoggia(M, z, y, () => dado(M, [0, 0, 0], Z, .011, 5), .006); } }
  });
}

// ------------------------------------------------------------------ scarichi: collettori dai parafanghi, canne sotto le portiere, bocche dietro
const RC = .033, CANNE = [0, 1, 2, 3].map(k => { const p = [[.955, .42, -1.955 - .088 * k], [.962, .62, -2.015 - .088 * k], [.850 + .050 * k, 1.440 - .128 * k, -2.330 - .072 * k]]; return { p, d: V.n(V.sub(p[2], p[1])) }; });
/** Le bocche vere: a sinistra quattro canne, a destra tre (la prima è rimasta sotto un sasso) */
export const BOCCHE = [1, -1].flatMap(s => CANNE.slice(s > 0 ? 0 : 1).map(({ p, d }) => ({ p: [p[2][0] * s, p[2][1], p[2][2]], d: [d[0] * s, d[1], d[2]] })));
function scarichi(M) {
  const brunito = (k = 1) => M.mat([.105 * k, .070 * k, .058 * k], .36, .9, .22, TIPO.FERRO), canna = k => M.mat(V.per([.235, .205, .175], k % 2 ? .72 : 1), .27, 1, .16, TIPO.FERRO);
  for (const s of [1, -1]) dal(M, s, () => {
    // il buco nel parafango, con il bordo saldato
    const q = (z, y, e) => [lato(z, y) + e, y, z], al = s < 0 ? .012 : .005; buio(M); lamiera(M, seq(.965, .635, 5).map(z => seq(.545, .735, 3).map(y => q(z, y, al)))); M.saldatura([[.968, .54], [.968, .74], [.80, .742], [.632, .74], [.632, .54], [.80, .538], [.968, .54]].map(([z, y]) => q(z, y, al)), .009);
    for (let k = 0; k < 4; k++) {
      const z = .925 - k * .083, y = .247 + .060 * k, x = .938 + .004 * k; brunito(.9 + .2 * (k % 2)); M.tornio([[.050, 0], [.050, .008], [RC, .012]], 9, [lato(z, .645) + al, .645, z], X);
      M.tubo(morbida([[.86, .645, z], [.945, .648, z], [.985, .610, z - .012], [.978, mix(.60, y, .55), z - .045], [x + .010, y + .030, z - .085], [x, y, z - .150]], 3), RC, 8, { aperto: true }); canna(k); const z1 = -.70; M.tubo([[x, y, z - .145], [x - .002, y - .002, z1]], RC * .97, 9, { aperto: true }); brunito(.8); M.tubo(morbida([[x, y, z1 + .01], [x - .010, y, z1 - .08], [.84, mix(y, .34, .4), z1 - .16], [.68, .34, -1.02]], 2), RC, 7, { aperto: true });
      for (const c of [z - .150, z1 + .01]) { M.ferro(.35, [.16, .15, .13]); M.tornio([[RC + .005, -.013], [RC + .005, .013]], 8, [x, y, c], Z); }
    }
    grezzo(M, .6); for (const z of [.33, -.52]) { trave(M, [.976, .215, z], [.980, .470, z], .034, .007, X); trave(M, [.86, .208, z], [.978, .212, z], .034, .008, Y); M.ferro(.4, [.18, .165, .145]); for (const y of [.277, .337, .397]) dado(M, [.982, y, z], X, .011, 5); grezzo(M, .6); }
    // dietro la ruota le canne escono da sotto e salgono inclinate, legate da due fasce
    const C = s > 0 ? CANNE : CANNE.slice(1); C.forEach(({ p, d }, i) => {
      const [a, b, c] = p; brunito(.85); M.tubo(morbida([[.66, .36, a[2] + .10], [.86, .345, a[2] + .055], [.945, .370, a[2] + .015], V.add(a, [0, .03, -.01]), V.mix(b, c, .04)], 2), RC, 8, { aperto: true }); canna(i); M.tubo([V.mix(b, c, .03), V.mix(b, c, .66)], RC, 11, { aperto: true });
      const u = V.n(V.x(d, X)), w = V.x(d, u), anello = (t, r, st) => k => { const g = k / 12 * TAU; return V.add(V.add(V.add(V.mix(b, c, t), d, st * Math.cos(g)), u, Math.cos(g) * r), w, Math.sin(g) * r); }, tubo2 = (A, inv) => M.griglia((k, j) => A[j](k), 12, A.length - 1, { chiusa: true, gira: inv });
      M.mat([.075, .046, .042], .42, .85, .25, TIPO.FERRO); tubo2([anello(.65, RC + .002, 0), anello(.80, RC + .002, 0)], false); M.caldo([.030, .024, .022], .7); tubo2([anello(.80, RC + .002, 0), anello(1, RC + .004, -.026)], false); buio(M); tubo2([anello(1, RC - .003, -.026), anello(.90, RC - .004, 0), anello(.90, .0004, 0)], false);
      if (i % 2) { M.ferro(.4, [.17, .155, .135]); M.tornio([[RC + .005, -.015], [RC + .005, .015]], 10, V.mix(b, c, .34), d); }
    });
    grezzo(M, .6); for (const [t, o] of [[.12, .038], [.44, .038]]) { const A = V.mix(C[0].p[1], C[0].p[2], t), E = V.mix(C[C.length - 1].p[1], C[C.length - 1].p[2], t); for (const g of [1, -1]) trave(M, V.add(A, [g * o, 0, .045]), V.add(E, [g * o, 0, -.045]), .030, .006, X); if (t < .3) for (const P of [A, E]) trave(M, [.84, P[1], P[2]], [P[0] - .03, P[1], P[2]], .032, .018, Y); }
  });
}

// ------------------------------------------------------------------ dietro
function dietro(M) {
  // a sinistra i fanali suoi: tre lenti rigate
  for (let k = 0; k < 3; k++) { const x = .625 - k * .132, y = .725; M.ferro(.5, [.17, .16, .14]); ritaglio(M, [[-.063, -.066], [.063, -.066], [.063, .066], [-.063, .066]], .020, [x, y, CODA + .012], [-1, 0, 0], Y, { buchi: [[[-.053, -.056], [.053, -.056], [.053, .056], [-.053, .056]]], retro: false }); if (k === 2) { grezzo(M, .8, .7); M.poli([[x - .054, y - .057, CODA + .004], [x + .054, y - .057, CODA + .004], [x + .054, y + .057, CODA + .004], [x - .054, y + .057, CODA + .004]], [0, 0, -1]); continue; } for (let i = 0; i < 6; i++) { M.mat(V.per([.17, .008, .006], i % 2 ? 1 : .72), .22, .1, 0, TIPO.STOP); const a = x + .053 - i * .01767, b = a - .01767, q = CODA + .010, d = .005; M.poli([[a, y - .056, q - (i % 2 ? d : 0)], [b, y - .056, q - (i % 2 ? 0 : d)], [b, y + .056, q - (i % 2 ? 0 : d)], [a, y + .056, q - (i % 2 ? d : 0)]], [i % 2 ? -.3 : .3, 0, -1]); } }
  semaforo(M, [-.560, .760, CODA], .92); targa(M);
  // il paraurti è la trave di un capannone, tagliata storta con la fiamma e saldata ai longheroni
  M.mat([.092, .066, .050], .62, .8, .62, TIPO.FERRO); putrella(M, [-.90, .500, CODA - .070], [.90, .512, CODA - .070], .100, .175, Y, .016); for (const x of [-.62, -.20, .24, .66]) { grezzo(M, .7, .9); ritaglio(M, [[-.045, -.071], [.045, -.071], [.045, -.040], [.012, .071], [-.045, .071]], .012, [x, .506, CODA - .080], Z, Y); }
  for (const x of [-.47, .47]) { grezzo(M, .75, .85); trave(M, [x, .505, CODA + .12], [x, .505, CODA - .058], .07, .10, Y); M.ferro(.35, [.20, .185, .16]); for (const y of [.462, .548]) dado(M, [x, y, CODA - .079], [0, 0, -1], .015, 6); }
  for (const s of [1, -1]) M.saldatura([[s * .43, .597, CODA - .018], [s * .47, .601, CODA - .020], [s * .51, .598, CODA - .018]], .009);
  // l'anello di traino e un pezzo di catena
  M.ferro(.4, [.15, .138, .12]); M.con([.02, .452, CODA - .118], ruota(.25, 0, 0), 1, () => M.tubo(seq(0, TAU, 14).map(a => [Math.cos(a) * .046, Math.sin(a) * .046, 0]), .013, 7, { aperto: true })); M.catena([[.02, .405, CODA - .130], [.16, .335, CODA - .125], [.32, .345, CODA - .122], [.47, .430, CODA - .125]], .0115, .106);
  // le nervature saldate che tengono insieme la coda
  grezzo(M, .65); for (const x of [-.24, .27]) M.tubo([[x, .59, CODA - .010], [x, .82, CODA - .022], [x, .945, CODA + .025]], .014, 6);
}
/** La targa: un cartello stradale tagliato. Una tacca graffiata per ogni traversata da cui è tornata */
function targa(M) {
  posa(M, [.015, .700, CODA - .030], [0, .06, -1], Y, () => {
    M.vernice([.23, .205, .165], .20, .6); const C = [[-.215, -.098], [.205, -.104], [.220, .070], [.180, .102], [-.208, .098]]; ritaglio(M, C, .006, [0, 0, 0], X, Y); const h = .0045; M.vernice([.12, .020, .013], .24, .6); M.poli([[-.212, -.040, h], [-.212, -.098, h], [-.120, -.099, h]], Z); M.poli([[-.212, .010, h], [-.212, -.040, h], [-.120, -.099, h], [-.060, -.100, h], [.060, .098, h], [-.02, .098, h]], Z);
    nero(M, .018, .8); const tacca = (x, y, g = 0, l = .050) => { const c = Math.cos(g), q = Math.sin(g), P = (a, b) => [x + a * c - b * q, y + a * q + b * c, h + .002]; M.poli([P(-.0045, -l / 2), P(.0045, -l / 2), P(.003, l / 2), P(-.003, l / 2)], Z); }; for (const [x, y, n] of [[.085, .040, 5], [.090, -.045, 5], [-.150, .048, 5], [-.030, -.050, 3]]) for (let k = 0; k < n; k++) k === 4 ? tacca(x + .024, y, 1.05, .085) : tacca(x + k * .016, y + .003 * (k % 2), .06 * (k % 3 - 1));
    for (const [x, y] of [[-.190, .076], [.182, .070], [.184, -.082], [-.188, -.078]]) { M.ferro(.4, [.19, .175, .15]); dado(M, [x, y, .004], Z, .011, 6); }
  }, 0, -.045);
}
/** Una luce sola di semaforo, tagliata via dalle altre due: la rossa fa da fanale destro. Si accende quando si frena, come le altre */
function semaforo(M, c, k0) {
  M.con(c, ruota(0, Math.PI, 0), k0, () => {
    grezzo(M, .75); ritaglio(M, [[-.162, -.138], [.158, -.142], [.164, .128], [-.158, .136]], .007, [0, -.004, .012], X, Y); for (const [x, y] of [[-.146, -.122], [.142, -.126], [.148, .110], [-.143, .118]]) { M.ferro(.5, [.17, .16, .14]); dado(M, [x, y, .016], Z, .010, 5); }
    const a = .128, k = .030; M.vernice([.028, .040, .032], .42, .6); ritaglio(M, [[-a + k, -a], [a - k, -a], [a, -a + k], [a, a - k], [a - k, a], [-a + k, a], [-a, a - k], [-a, -a + k]], .076, [0, 0, .040], X, Y); M.tornio([[.121, .076], [.121, .088], [.108, .092], [.100, .080]], 18, [0, 0, 0], Z);
    M.mat([.20, .008, .006], .20, .1, 0, TIPO.STOP); M.griglia((i, j) => { const w = i / 18 * TAU, [r, h] = [[.103, .080], [.078, .098], [.042, .110], [.0003, .114]][j]; return [Math.cos(w) * r, Math.sin(w) * r, h]; }, 18, 3, { chiusa: true, colore: (i, j) => V.per([.20, .008, .006], (i + j) % 2 ? 1 : .62) });
    M.vernice([.028, .040, .032], .42, .6); foglio(M, (i, j) => { const w = mix(-.42, Math.PI + .42, i / 10); return [Math.cos(w) * .117, Math.sin(w) * .117, .086 + j * mix(.020, .062, sm(-.55, .8, Math.sin(w)))]; }, 10, 1, { sp: .004, retro: M => nero(M, .018, .85) });
  });
}
/** Lamelle di lamiera sul lunotto: ombra e niente sassi. Ai lati due tubi scaricano il portapacchi sul baule */
function lunotto(M) {
  const N = [0, .74, -.67], g = (t, v, e) => { const p = serra(7 - Math.abs(t) * 1.62, v); return V.add([Math.sign(t) * p[0], p[1], p[2]], N, e); };
  for (let k = 0; k < 7; k++) { const v = .90 - k * .125; grezzo(M, .42 + .06 * (k * 3 % 4), k === 4 ? 1.5 : 1.15); foglio(M, (i, j) => g(mix(-1, 1, i / 8), v - .105 * j, j ? .062 : .014), 8, 1, { sp: .004, gira: false }); }
  grezzo(M, .6, .8); for (const t of [-.62, .62]) M.tubo(seq(.93, .04, 4).map(v => g(t, v, .028)), .011, 5);
  for (const s of [1, -1]) dal(M, s, () => { grezzo(M, .5, 1.1); const a = [.555, 1.392, -.80], b = [.655, yTop(-1.86, .65) + .012, -1.86]; M.tubo([a, b], .017, 7); M.scatola(V.add(b, [0, -.006, 0]), [.045, .005, .055], .003); for (const z of [-.035, .035]) dado(M, V.add(b, [.022, 0, z]), Y, .010, 5); const m = V.mix(a, b, .52), p = serra(4.75, .42); M.tubo([m, V.add(p, [0, 0, 0])], .011, 6);
    // il montante crepato, chiuso con due piatti saldati
    for (const [u, v0, v1] of [[4.28, .05, .92], [4.86, .02, .70]]) { const P = seq(v0, v1, 4).map(v => { const p = serra(u, v), l = Math.hypot(p[0], p[2] + .4); return [p[0] + .008 * p[0] / l, p[1] + .004, p[2] + .008 * (p[2] + .4) / l]; }); grezzo(M, .7, .9); for (let k = 0; k < 4; k++) trave(M, P[k], P[k + 1], .008, .045, V.n(V.x(V.sub(P[4], P[0]), [1, .4, -.3]))); } });
}

// ------------------------------------------------------------------ tetto
/** Portapacchi: un pezzo di cancello steso, con la sua ringhiera piegata in su dietro. Tela, cassa, acqua e corda */
function portapacchi(M) {
  const y = 1.388, X0 = .555, Zd = -.80, Zu = .02; grezzo(M, .55, .95);
  for (const s of [1, -1]) trave(M, [s * X0, y, Zd], [s * X0, y, Zu], .026, .020, Y); for (const z of [Zd, -.40, Zu]) trave(M, [-X0, y, z], [X0, y, z], .026, .018, Y); for (let k = 1; k < 9; k++) { const x = mix(-X0, X0, k / 9); M.tubo([[x, y + .004, Zd], [x, y + .004, Zu + .035]], .0085, 5); }
  for (const s of [1, -1]) for (const z of [-.06, -.74]) { const p = [s * .500, 1.306, z]; trave(M, p, [s * .530, y, z], .040, .010, X); M.scatola([s * .497, 1.322, z], [.035, .006, .035], .003); }
  // dietro, la ringhiera con i tondi del cancello
  const h = .108; trave(M, [-X0, y + h, Zd - .012], [X0, y + h, Zd - .012], .012, .022, Y); for (let k = 0; k <= 12; k++) { const x = mix(-X0, X0, k / 12); if (k === 8) continue; trave(M, [x, y, Zd - .012], [x + (k === 3 ? .02 : 0), y + h + .030, Zd - .012], .012, .012, Z); } for (const s of [1, -1]) { trave(M, [s * X0, y + h, Zd], [s * X0, y + h * .9, -.30], .012, .022, Y); trave(M, [s * X0, y + h * .9, -.30], [s * X0, y, -.16], .012, .022, Y); }
  M.con([-.02, y + .108, -.655], ruota(0, Math.PI / 2, 0), 1, () => telo(M, .98, .098, { col: [.150, .125, .088], lembo: false, seme: 3 }));
  // la cassa: assi di pallet e quattro angolari
  M.con([.255, y + .095, -.315], ruota(0, .06, 0), 1, () => { const a = .205, b = .080, c = .165; for (let k = 0; k < 3; k++) { const e = mix(-b, b, (k + .5) / 3), hh = b * .62; for (const s of [1, -1]) { legno(M, .8 + .12 * ((k * 2 + s) % 3)); trave(M, [-a, e, s * c], [a, e, s * c], .014, hh, Y); trave(M, [s * a, e, -c], [s * a, e, c], .014, hh, Y); } } for (let k = 0; k < 4; k++) { legno(M, .75 + .1 * (k % 3)); trave(M, [mix(-a, a, (k + .5) / 4), b + .004, -c], [mix(-a, a, (k + .5) / 4), b + .004, c], a * .47, .012, Y); } grezzo(M, .6); for (const s of [1, -1]) for (const q of [1, -1]) trave(M, [s * (a + .005), -b, q * (c + .005)], [s * (a + .005), b + .010, q * (c + .005)], .026, .026, Z); });
  // l'acqua, coricata, con la sua cinghia di cuoio
  scuro2(M, 1, () => M.tanica([-.265, y + .098, -.305], ruota(0, Math.PI / 2, Math.PI / 2), [.062, .076, .072]), .45); cuoio(M); for (const x of [-.36, -.17]) M.tubo([[x, y + .01, -.135], [x, y + .19, -.140], [x, y + .19, -.475], [x, y + .01, -.480]], .008, 4);
  // la corda: due giri incrociati su tutto, e la matassa che avanza
  const cima = y + .213; corda(M, [[X0, y, -.55], [.47, cima - .012, -.62], [.05, cima, -.60], [-.12, cima - .012, -.38], [-.44, cima - .02, -.22], [-X0, y, -.10]], .0085, 4); corda(M, [[-X0, y, -.62], [-.46, cima - .01, -.66], [-.06, cima, -.62], [.12, cima - .012, -.40], [.44, cima - .012, -.19], [X0, y, -.08]], .0085, 4);
  for (const [r, q] of [[.075, 0], [.066, .014], [.080, .007]]) corda(M, seq(0, TAU, 9).map(a => [.27 + Math.cos(a) * r, y + .200 + q, -.32 + Math.sin(a) * r * .9]), .0080, 1);
}

// ------------------------------------------------------------------ baule
/** La gomma di scorta: la posizione è quella di def.scorte. Sta inclinata, legata con la catena a due occhielli */
export const SCORTA = { p: [.205, 1.238, -2.035], a: -.38 };
function baule(M) {
  const c = SCORTA.p, A = [0, Math.cos(SCORTA.a), Math.sin(SCORTA.a)], T = [0, -A[2], A[1]], q = (x, t, a) => V.add(V.add(V.add(c, X, x), T, t), A, a);
  // la culla di angolari su cui poggia
  grezzo(M, .6); for (const x of [-.17, .17]) { const su = q(x, .28, -.128), z = su[2] + .01; trave(M, [c[0] + x, yTop(z, .3), z], su, .030, .030, Z); trave(M, q(x, -.30, -.128), q(x, .30, -.128), .030, .012, A); } trave(M, q(-.17, .28, -.130), q(.17, .28, -.130), .030, .012, A);
  M.ferro(.42, [.145, .132, .115]); const giro = g => [q(-.375, .10 * g, -.10), q(-.362, .11 * g, .06), q(-.30, .10 * g, .130), q(-.12, .035 * g, .118), q(.12, -.035 * g, .118), q(.30, -.10 * g, .130), q(.362, -.11 * g, .06), q(.375, -.10 * g, -.10)]; for (const g of [1, -1]) M.catena(giro(g), .0115, .108); M.ferro(.35, [.20, .185, .16]); M.con(q(0, 0, .120), p => p, 1, () => { dado(M, [0, 0, 0], A, .030, 6); });
  // la tanica rossa, sbiadita, nel suo portatanica
  const xt = -.480, zt = -2.05, t = yTop(zt, .48) + .012; scuro2(M, 1, () => M.tanica([xt, t + .205, zt], ruota(0, .05, 0), [.150, .026, .017]), .5); grezzo(M, .6); for (const s of [1, -1]) { trave(M, [xt - .10, t + .012, zt + s * .180], [xt + .10, t + .012, zt + s * .180], .024, .028, Y); trave(M, [xt + s * .096, t + .012, zt - .18], [xt + s * .096, t + .012, zt + .18], .024, .028, Y, false); trave(M, [xt, t, zt + s * .184], [xt, t + .24, zt + s * .184], .030, .006, Z); }
  cuoio(M, 1.2); M.tubo([[xt, t + .235, zt - .186], [xt + .090, t + .240, zt - .150], [xt + .092, t + .240, zt + .150], [xt, t + .235, zt + .186], [xt - .092, t + .240, zt + .150], [xt - .090, t + .240, zt - .150], [xt, t + .235, zt - .186]], .010, 4);
  // attrezzi: la pala e il piede di porco di traverso sull'orlo del baule, la chiave a croce contro la tanica
  const zp = -2.375, yp = yTop(zp, .3) + .030; legno(M, 1.15); M.tubo([[-.60, yp + .008, zp], [.30, yp + .002, zp + .008]], .0155, 7); M.ferro(.45, [.150, .135, .118]); M.griglia((i, j) => { const u = i / 6, v = j / 4 * 2 - 1; return [.28 + u * .27, yp + .004 + .022 * v * v - .012 * u, zp + .008 + v * .098 * (u < .15 ? .55 : u > .8 ? .80 - (u - .8) * 1.5 : 1)]; }, 6, 4, { gira: true }); M.tubo([[.20, yp + .004, zp + .008], [.34, yp + .006, zp + .008]], .020, 7);
  grezzo(M, .5, 1.2); M.tubo(morbida([[-.56, yp - .008, zp + .055], [.10, yp - .006, zp + .058], [.16, yp + .010, zp + .058], [.17, yp + .045, zp + .055]], 3), .011, 6); cuoio(M); for (const x of [-.44, -.02]) M.tornio([[.024, -.012], [.026, 0], [.024, .012]], 8, [x, yp + .004, zp + .012], X);
  M.con([xt + .118, t + .19, zt - .01], ruota(0, 0, -.10), 1, () => { M.ferro(.35, [.19, .175, .15]); for (const g of [.62, .62 + Math.PI / 2]) { const e = [0, Math.sin(g) * .175, Math.cos(g) * .175]; M.tubo([V.per(e, -1), e], .010, 6); for (const k of [1, -1]) M.tubo([V.per(e, .84 * k), V.per(e, 1.08 * k)], .017, 6); } });
  // il bocchettone, con il tappo di una bombola
  appoggia(M, -.93, .772, () => { grezzo(M, .6, .8); M.tornio([[.060, 0], [.057, .008], [.048, .003]], 14, [0, 0, 0], Z); grezzo(M, .35, 1.6); M.tornio([[.036, .002], [.040, .010], [.040, .024], [.034, .030], [.0003, .031]], 12, [0, 0, 0], Z); }, .002);
  // lo straccio rosso su un pezzo di tondino: di là dalle dune si vede prima lui
  M.ferro(.6, [.12, .11, .095]); M.tubo(morbida([[-.66, 1.0, -2.24], [-.665, 1.40, -2.255], [-.675, 1.80, -2.30]], 3), .0065, 5); M.stoffa([.095, .012, .009], .95); foglio(M, (i, j) => { const u = i / 6, v = j / 3; return [-.675 + .020 * Math.sin(u * 5 + v), 1.79 - v * .115 * (1 - .25 * u) - .05 * u * u + .010 * Math.sin(u * 7), -2.30 - u * .20]; }, 6, 3, { sp: .003, buco: (i, j) => i < 6 || j % 2 ? 1 : -1 });
}
function sotto(M) {
  nero(M, .025, .95); for (const s of [1, -1]) dal(M, s, () => { for (const [w, R] of RUO) { const xi = w > 0 ? .47 : .50, arcata = a => [YW + (R + .010) * Math.sin(a) + (w > 0 ? .072 : .035) * Math.sin(a) ** 2, w + (R + .010) * Math.cos(a)]; M.griglia((i, j) => { const [y, z] = arcata(i / 14 * Math.PI); return [mix(xi, Math.min(.895, lato(z, y) - .016), j), y, z]; }, 14, 1); M.griglia((i, j) => { const [y, z] = arcata(i / 14 * Math.PI); return [xi, mix(YW, y, j), mix(w, z, j)]; }, 14, 1); } });
  const piano = (x0, x1, z0, z1, y) => M.poli([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, -1, 0]); piano(-.53, .53, -1.85, 1.95, .335); piano(.5, .85, -.95, 1, .33); piano(-.85, -.5, -.95, 1, .33);
  M.poli([[-.8, .447, -2.40], [.8, .447, -2.40], [.53, .335, -1.85], [-.53, .335, -1.85]], [0, -1, 0]); M.poli([[-.53, .335, 1.95], [.53, .335, 1.95], [.78, .378, 2.33], [-.78, .378, 2.33]], [0, -1, 0]);
  M.ferro(.8, [.10, .09, .08]); M.tubo([[0, .36, -1.25], [0, .37, .7]], .035, 8);
}


// ------------------------------------------------------------------ cabina
function cabina(M) {
  const scuro = (k = .035, ru = .9) => M.mat([k * 1.15, k, k * .85], ru, 0, .12, TIPO.GOMMA), Zd = [0, 0, -1];
  scuro(.03); M.poli([[-.78, .40, .78], [-.78, .40, -.935], [.78, .40, -.935], [.78, .40, .78]], Y); M.poli([[-.84, .38, .76], [.84, .38, .76], [.80, .935, .76], [-.80, .935, .76]], Zd); // pavimento e parafiamma
  // dietro i sedili la cappelliera è stata tagliata: ci stanno la coperta e l'altra tanica d'acqua
  M.poli([[.80, .38, -.935], [-.80, .38, -.935], [-.74, .893, -.955], [.74, .893, -.955]], [0, .1, 1]); M.poli([[.74, .893, -.955], [-.74, .893, -.955], [-.70, .893, -1.355], [.70, .893, -1.355]], Y); M.poli([[.70, .893, -1.355], [-.70, .893, -1.355], [-.70, 1.012, -1.355], [.70, 1.012, -1.355]], Z); M.poli([[.72, 1.012, -1.355], [-.72, 1.012, -1.355], [-.6, 1.005, -1.68], [.6, 1.005, -1.68]], Y); for (const s of [1, -1]) dal(M, s, () => M.poli([[.73, .85, -.935], [.72, 1.03, -.935], [.69, 1.03, -1.37], [.69, .85, -1.37]], [-1, 0, 0]));
  M.con([0, .975, -1.18], ruota(0, Math.PI / 2, 0), 1, () => telo(M, 1.0, .085, { col: [.090, .066, .046], lembo: false, seme: 8 })); M.tanica([-.50, .985, -1.18], ruota(0, 0, Math.PI / 2), [.075, .080, .070]);
  // dentro le portiere: a sinistra il vinile scuro del taxi, a destra il pannello della pattuglia, con una tasca di cuoio
  const fianco = (z0, z1, n) => M.griglia((i, j) => { const z = mix(z0, z1, i / n), y = mix(.40, yS(z) + .015, j / 4); return [lato(z, y) - .085 - (j === 4 ? 0 : .015), y, z]; }, n, 4);
  for (const s of [1, -1]) dal(M, s, () => { scuro(); fianco(-.93, -.66, 2); fianco(.60, .74, 1); if (s > 0) M.stoffa(DONATORI.taxi.interno, .8); else M.stoffa([.050, .047, .043], .8); fianco(-.66, .60, 4); const x = (z, y) => lato(z, y) - .103;
    if (s > 0) { donatore(M, 'taxi', { ruggine: .5 }); lamiera(M, seq(.58, -.64, 4).map(z => [0, 1].map(k => [xCint(z) - .030 - .035 * k, yS(z) + .017 - .004 * k, z])), { gira: true }); M.stoffa([.030, .028, .026], .75); M.scatola([x(-.05, .70) - .02, .70, -.05], [.028, .026, .20], .014); M.cromo(.35); M.tubo([[x(.30, .72), .72, .30], [x(.30, .72) - .03, .72, .30], [x(.30, .72) - .034, .66, .345]], .006, 5); nero(M, .03, .5); M.tornio([[.0003, -.014], [.012, -.010], [.012, .010], [.0003, .014]], 7, [x(.30, .72) - .046, .655, .349], X); }
    else { cuoio(M); M.scatola([x(-.05, .62) - .02, .62, -.05], [.026, .075, .20], .018); cuoio(M, 1.5); M.scatola([x(-.05, .69) - .030, .685, -.05], [.024, .012, .205], .006); } });
  // cielo e plancia
  scuro(.05); for (const s of [1, -1]) dal(M, s, () => M.griglia((i, j) => { const u = i / 22 * 7, p = serra(u, .955), k = [0, .06, .2, .5, 1][j]; return [mix(p[0] * .975, 0, k), mix(p[1], TETTO, k * k * (3 - 2 * k)) - .014 + .022 * Math.sqrt(1 - (1 - k) ** 2), mix(p[2] * .975 - .009, -.36, k)]; }, 22, 4, { gira: true, normale: (p, n) => Math.hypot(p[0], p[2] + .36) < .01 ? [0, -1, 0] : n }));
  scuro(.042, .75); M.griglia((i, j) => { const x = mix(-.74, .74, i / 14), q = [[.62, .70], [.46, .70], [.435, .74], [.44, .86], [.47, .905], [.55, .925], [.80, .930]][j]; return [x, q[1] + (x > .1 && x < .64 && j > 2 ? .018 * Math.sin((x - .1) / .54 * Math.PI) : 0), q[0]]; }, 14, 6, { gira: true });
  // cornice di lamiera attorno agli strumenti
  M.con([.37, .872, .418], p => ruota(-.12, 0, 0)(ruota(0, Math.PI, 0)(p)), 1, () => { M.vernice([.055, .040, .030], .4, .5); ritaglio(M, [[-.172, -.094], [.172, -.094], [.178, .060], [.160, .092], [-.160, .092], [-.178, .060]], .016, [0, 0, .003], X, Y, { buchi: [[[-.147, -.072], [.147, -.072], [.147, .072], [-.147, .072]]], retro: false }); M.cromo(.4); for (const [x, y] of [[-.160, -.080], [.160, -.080], [.152, .080], [-.152, .080]]) dado(M, [x, y, .011], Z, .0065, 5); });
  // al centro della plancia tre manometri su una targa di lamiera girata verso chi guida: olio, acqua, benzina. Sotto, i pomelli a tirare
  posa(M, [.005, .962, .452], [.34, .12, -.80], Y, () => {
    grezzo(M, .45); ritaglio(M, [[-.150, -.048], [.150, -.052], [.146, .046], [-.138, .052]], .005, [0, 0, 0], X, Y); for (const [x, r, a, y] of [[-.094, .040, -.9, 0], [.003, .046, .35, .004], [.099, .038, 1.5, -.002]]) manometro(M, [x, y, .003], Z, r, a); M.ferro(.4, [.16, .15, .135]); for (const [x, y] of [[-.140, -.040], [.140, -.044], [.136, .037], [-.128, .043]]) dado(M, [x, y, .003], Z, .006, 5);
  }); grezzo(M); trave(M, [.005, .89, .49], [.005, .95, .462], .06, .006, Z);
  M.con([0, .805, .434], ruota(0, Math.PI, 0), 1, () => { grezzo(M, .6); M.scatola([0, 0, 0], [.115, .034, .012], .004); for (const [x, m] of [[-.075, ottone], [-.025, M => M.vernice([.16, .022, .014], .2)], [.028, cuoio], [.078, ottone]]) { M.ferro(.3); M.tubo([[x, 0, .010], [x, 0, .034]], .0045, 5); m(M); M.tornio([[.012, .030], [.016, .036], [.015, .046], [.0003, .050]], 9, [x, 0, 0], Z); } });
  nero(M, .02, .6); for (const [x, y] of [[-.05, .02], [0, 0], [.05, .03]]) M.tubo(morbida([[x, .775, .44], [x + .02, .70 - y, .42], [x * .5 + .03, .64, .45], [x * .4, .60, .52]], 3), .006, 4);
  // il portafortuna: un pistoncino e i dadi delle auto che non ci sono più, appesi a un filo
  M.mat([.10, .085, .07], .6, .6, .3, TIPO.FERRO); M.tubo([[.10, 1.285, .07], [.10, 1.17, .072]], .0018, 3); for (const [y, r, g] of [[1.215, .010, .4], [1.198, .012, 1.2], [1.182, .009, 2]]) { M.ferro(.35, [.20, .18, .15]); M.con([.10, y, .072], ruota(0, g, .2), 1, () => dado(M, [0, 0, -.004], Z, r)); } M.ferro(.3, [.17, .155, .13], .35); M.tornio([[.0003, -.030], [.014, -.030], [.014, -.006], [.0125, -.004], [.014, -.002], [.014, .004], [.0003, .006]], 10, [.10, 1.166, .072], Y);
  scuro(.03); M.scatola([0, .50, .05], [.10, .11, .55], .02); M.ferro(.4); M.tubo([[0, .60, .16], [.01, .74, .10]], .007, 6); nero(M, .02, .4); M.tornio([[.0003, -.02], [.018, -.012], [.022, 0], [.016, .016], [.0003, .02]].reverse(), 10, [.01, .76, .095], Y); 
  // il sedile suo per chi guida, e per chi sale un sedile d'autobus
  M.mat([.105, .062, .038], .78, 0, .05, TIPO.GOMMA); const cuscino = (zc, yc, l, h, inc) => M.griglia((i, j) => { const a = i / 14 * 6.28318, c = Math.cos(a), s = Math.sin(a), e = .5, k = [0, .55, .88, 1, 1, .88, .55, 0][j], d = [-1, -1, -.82, -.45, .45, .82, 1, 1][j], u = Math.sign(c) * Math.abs(c) ** e * .235 * k, v = Math.sign(s) * Math.abs(s) ** e * l * k, w = d * h + (j > 3 ? .030 * (Math.abs(u) / .235) ** 3 - .006 * Math.cos(v * 60) : 0), ci = Math.cos(inc), si = Math.sin(inc); return [.37 + u, yc + v * si + w * ci, zc + v * ci - w * si]; }, 14, 7, { gira: true, chiusa: true }); cuscino(-.16, .52, .25, .075, .12); cuscino(-.437, .710, .206, .065, 1.82); M.scatola([.37, 1.165, -.655], [.115, .062, .036], .022, ruota(-.12, 0, 0)); M.ferro(.3, [.19, .18, .165]); for (const x of [.31, .43]) M.tubo([[x, .87, -.505], [x, 1.05, -.628], [x, 1.14, -.652]], .009, 4, { aperto: true });
  M.con([-.37, .585, -.20], ruota(-.10, 0, 0), 1, () => sedileBus(M, { gambe: false, seme: 4, col: [.050, .046, .040], stoffa: [.075, .042, .026] })); M.ferro(.65, [.14, .13, .12]); for (const x of [-.52, -.22]) { trave(M, [x, .545, -.36], [x, .545, .0], .028, .028, Y); trave(M, [x, .40, -.30], [x, .545, -.30], .028, .028, Z, false); trave(M, [x, .40, -.05], [x, .545, -.05], .028, .028, Z, false); }
  // gabbia di tubo
  M.ferro(.45, [.13, .12, .115]); for (const s of [1, -1]) dal(M, s, () => { M.tubo(morbida([[.68, .40, -.72], [.655, .95, -.68], [.56, 1.235, -.60], [.50, 1.262, -.55]], 4), .019, 7); M.tubo(morbida([[.56, 1.235, -.60], [.555, 1.25, -.1], [.60, 1.12, .28], [.695, .90, .62]], 4), .017, 7); M.tubo([[.62, .96, -.70], [.55, .62, -1.0]], .017, 6); }); M.tubo([[-.5, 1.262, -.55], [.5, 1.262, -.55]], .019, 7); M.tubo([[-.655, .92, -.685], [.655, .92, -.685]], .017, 7);
  // tergicristalli
  nero(M, .02, .5); for (const x of [-.12, .42]) { const f = k => { const u = lim(x - k * .34, -1, 1), p = serra(Math.abs(u) / .42, .07 + k * .06); return [u, p[1] + .012, p[2] + .012]; }; M.tubo([f(0), f(.5), f(1)], .005, 5); }
}

// ------------------------------------------------------------------ il mezzo
export function creaAuto() {
  const M = new Modello(), BOTTA = -1; // la parte davanti che ha preso il colpo: -1 destra
  scocca(M, BOTTA); portieraTaxi(M); portieraPattuglia(M); davanti(M); motore(M); passaruota(M); scarichi(M); dietro(M); lunotto(M); portapacchi(M); baule(M); sotto(M); cabina(M); return M.fine();
}

export function creaVetri() {
  const M = new Modello(); M.mat([.03, .035, .035], .12, 0, 0, 0);
  for (const s of [1, -1]) { M.mx = s; for (const [a, b, n] of [[0, 1.9, 14], [3.1, 3.96, 6], [5.22, 7, 12]]) M.griglia((i, j) => serra(mix(a, b, i / n), mix(.03, .935, j / 6)), n, 6, { alza: -.006 }); }
  return M.fine();
}

export function creaVolante() { // centrato sull'origine, asse Z: ferro, con il cuoio cucito dove si tengono le mani
  const M = new Modello(), arco = (a, b, r, q, n) => M.tubo(seq(a, b, n).map(t => [.172 * Math.cos(t), .172 * Math.sin(t), 0]), typeof r === 'function' ? r : () => r, q, { aperto: true });
  M.mat([.030, .027, .024], .6, 0, 0, TIPO.GOMMA); arco(0, TAU, .0130, 8, 36); cuoio(M, 1.5); for (const [a, b] of [[-.55, 1.05], [2.1, 3.7]]) arco(a, b, t => .0162 + .0012 * Math.abs(Math.sin(t * 34)), 8, 22);
  M.mat([.13, .12, .105], .45, .9, .35, TIPO.FERRO); for (const a of [.12, Math.PI - .12, -Math.PI / 2]) M.tubo([[.03 * Math.cos(a), .03 * Math.sin(a), -.012], [.168 * Math.cos(a), .168 * Math.sin(a), 0]], .009, 6);
  M.mat([.05, .045, .04], .5, .1, .1, TIPO.GOMMA); M.tornio([[.045, .03], [.045, .0], [.03, -.012], [.0003, -.014]].map(q => [q[0], -q[1]]), 18, [0, 0, 0], Z); return M.fine();
}

/** Ruote da sterrato su cerchi di ferro, spaiati: davanti quelli della pattuglia, dietro quelli di un furgone con l'anello imbullonato. Asse X, lato esterno +X */
export function creaRuota(larga) {
  return larga ? ruotaMezzo({ r: .345, b: .146, cerchio: .192, n: 20, alt: .026, disegno: 'blocchi', fori: 6, dadi: 6, metallo: [.090, .080, .070], ruggine: .45, anello: true, bulloni: 10, dentro: .55, seme: 5 })
    : ruotaMezzo({ r: .345, b: .121, cerchio: .190, n: 23, alt: .022, disegno: 'blocchi', fori: 9, dadi: 5, metallo: [.105, .096, .086], ruggine: .38, dentro: .30, seme: 9 });
}
