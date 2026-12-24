// In fondo alla gola: un portone fra due pilastri di auto schiacciate, con sopra una testa d'ariete di lamiera dagli occhi in fiamme. Dietro c'è il cortile del fabbro:
// la fucina, l'incudine, gli argani del portone, le gabbie, gli stendardi. In mezzo aspetta l'Ariete. La strada arriva da +Z.
import { Modello, TIPO, V, lim, mix, morbida, ruota, versoY } from '../attrezzi.js';
import { caso, rum } from '../rumore.js';
import { foglio, trave, putrella, asta, dadi, pneumatico, bidone, sasso, cornoLamiera, blocco, tronco, sposta } from './distributore.js';
import { traliccio, parete, pietra, mucchio, ringhiera, cerchio } from './cava.js';
import { cranio, straccio } from './oggetti.js';

const TAU = 6.28318, LEGNO = [.17, .108, .066], PIETRA = [.27, .150, .092], ROSSO = [.205, .030, .020], OSSO = [.52, .45, .33];
const legno = (M, k = 1) => M.mat(V.per(LEGNO, k), .92, 0, 0, TIPO.OSSO), scuro = M => M.mat([.03, .024, .02], .95, 0, 0, TIPO.OSSO), nero = (M, k = 1) => M.ferro(.72, V.per([.135, .108, .09], k)), roccia = (M, k = 1) => M.mat(V.per(PIETRA, k), .95, 0, 0, TIPO.OSSO);
const GZ = 14, LUCE = 4.95, PL = 3.3, PP = 2.7, PH = 9.3, PX = LUCE + PL / 2; // portone: quota Z, mezza luce, larghezza, profondità e altezza dei pilastri

/** Spuntone di ferro con poche facce */
const spina = (M, p, d, r, l) => M.tornio([[r * 1.4, -.02], [r, r * .7], [.0005, l]], 5, p, V.n(d));
/** Auto passata sotto la pressa: un blocco di lamiera accartocciata, a facce piatte. h: mezze misure */
function pacco(M, c, h, g, col, seme) {
  const r = caso(seme * 91 + 7), nx = 5, nz = 4, giro = []; for (let k = 0; k < nx; k++) giro.push([mix(-1, 1, k / nx), 1]); for (let k = 0; k < nz; k++) giro.push([1, mix(1, -1, k / nz)]); for (let k = 0; k < nx; k++) giro.push([mix(1, -1, k / nx), -1]); for (let k = 0; k < nz; k++) giro.push([-1, mix(-1, 1, k / nz)]);
  const K = giro.length, nj = 3, P = giro.map(([x, z]) => Array.from({ length: nj + 1 }, (_, j) => { const f = 1 + (r() - .62) * .17 - (j === 0 || j === nj ? .035 : 0); return [x * h[0] * f + (r() - .5) * .16, mix(-h[1], h[1], j / nj) + (j && j < nj ? (r() - .5) * .22 : (r() - .5) * .05), z * h[2] * f + (r() - .5) * .16]; }));
  M.con(c, ruota(0, g, 0), 1, () => { const tri = (a, b, d) => { const m = V.per(V.add(V.add(a, b), d), 1 / 3), n = V.n(V.x(V.sub(b, a), V.sub(d, a))); M.vernice(V.per(col, .68 + .62 * r()), .30 + .42 * r(), .5); M.poli([a, b, d], V.p(n, [m[0], 0, m[2]]) < 0 ? V.per(n, -1) : n); };
    for (let k = 0; k < K; k++) for (let j = 0; j < nj; j++) { const a = P[k][j], b = P[(k + 1) % K][j], d = P[(k + 1) % K][j + 1], e = P[k][j + 1]; if (r() < .5) { tri(a, b, d); tri(a, d, e); } else { tri(a, b, e); tri(b, d, e); } }
    M.vernice(V.per(col, .7), .7, .6); for (const s of [1, -1]) M.poli(P.map(q => q[s > 0 ? nj : 0]), [0, s, 0]);
    M.cromo(.7); if (r() < .75) trave(M, [-h[0] * .8, h[1] * (r() - .5), h[2] + .05], [h[0] * .75, h[1] * (r() - .5), h[2] + .02], .06, .12); if (r() < .6) trave(M, [h[0] * .9, h[1] * (r() - .6), -h[2] - .02], [-h[0] * .5, h[1] * (r() - .4), -h[2] - .06], .06, .12); if (r() < .7) M.tornio([[.14, -.03], [.15, .04], [.10, .05], [.0004, .01]], 8, [h[0] * (r() * 1.4 - .7), h[1] * .1, h[2] + .02], [0, .1, 1]);
  });
}
const TINTE = [[.30, .085, .045], [.10, .175, .18], [.42, .34, .21], [.13, .135, .14], [.38, .22, .06], [.17, .20, .13], [.33, .29, .24]];
function pilastri(M) {
  for (const s of [1, -1]) {
    const x = s * PX, n = 7, h = PH / n; for (let k = 0; k < n; k++) pacco(M, [x + .10 * Math.sin(k * 2.7 + s), h * (k + .5), GZ + .08 * Math.cos(k * 1.9 + s)], [PL / 2 - .06, h / 2 - .03, PP / 2 - .06], (k % 2 ? .05 : -.04) * s, TINTE[(k * 3 + (s > 0 ? 0 : 2)) % 7], k + (s > 0 ? 0 : 20));
    nero(M); for (const a of [1, -1]) for (const b of [1, -1]) putrella(M, [x + a * PL / 2, -1.5, GZ + b * PP / 2], [x + a * PL / 2, PH + (b > 0 ? 1.3 : .2), GZ + b * PP / 2], .24, .26, [0, 0, 1], .035); for (const y of [.35, 3.3, 6.3, PH - .1]) { for (const b of [1, -1]) trave(M, [x - PL / 2, y, GZ + b * (PP / 2 + .05)], [x + PL / 2, y, GZ + b * (PP / 2 + .05)], .16, .20); for (const a of [1, -1]) trave(M, [x + a * (PL / 2 + .05), y, GZ - PP / 2], [x + a * (PL / 2 + .05), y, GZ + PP / 2], .16, .20); }
    for (const [y, q] of [[1.3, .3], [4.4, -.4], [7.6, .2]]) pneumatico(M, [x + q, y, GZ + PP / 2 + .02], [.1, .15, 1], .44, .14, { seg: 10 }); nero(M, .8); for (const y of [3.3, 6.3]) for (const a of [1, -1]) spina(M, [x + a * PL / 2, y, GZ + PP / 2 + .12], [a * .25, .1, 1], .09, .95); // spuntoni agli angoli
    // le zanne di lato al passaggio
    M.vernice([.47, .40, .29], .42, .55); for (const [y, l] of [[2.2, 1], [5.2, .8]]) cornoLamiera(M, [[s * (LUCE + .2), y, GZ + PP / 2 + .1], [s * (LUCE + .1), y + .1, GZ + PP / 2 + .9 * l], [s * (LUCE + .25), y + .55 * l, GZ + PP / 2 + 1.75 * l], [s * (LUCE + .7), y + 1.35 * l, GZ + PP / 2 + 2.25 * l]], .24 * l, 4, 6);
  }
}
function architrave(M) {
  nero(M, 1.1); traliccio(M, [-PX - 1.4, PH + .62, GZ], [PX + 1.4, PH + .62, GZ], () => 1.5, () => 1.25, 9, { c: .17, r: .055, passo: 9, freccia: q => [0, -.35 * 4 * q * (1 - q) * .5, 0] }); M.ferro(.85, [.17, .125, .095]); const r = caso(8); for (let k = 0; k < 15; k++) if (k !== 4 && k !== 11) trave(M, [-PX - .9 + k * 1.0, PH + 1.28 - .16 * Math.sin((k + 1) / 16 * 3.14), GZ - .72], [-PX - .9 + k * 1.0, PH + 1.28 - .16 * Math.sin((k + 1) / 16 * 3.14) + .02 * r(), GZ + .72], .86, .05, [0, 1, 0], false);
  ringhiera(M, [[-PX - 1.2, PH + 1.28, GZ - .74], [-2.2, PH + 1.14, GZ - .74], [PX + 1.2, PH + 1.28, GZ - .74]], { r: .04, manca: (q, k) => q === 2 && k === 2 });
  // punte e stracci sul bordo davanti
  for (let k = 0; k < 14; k++) { const x = -PX - .6 + k * (2 * PX + 1.2) / 13; if (Math.abs(x) < 2.9) continue; nero(M, 1.1); spina(M, [x, PH + 1.2, GZ + .78], [.12 * Math.sin(k * 3), 1, .55], .075, 1.1 + .5 * r()); }
  for (const [x, l, c] of [[-5.9, 1.9, ROSSO], [-4.4, 1.4, [.33, .27, .18]], [4.1, 1.6, [.33, .27, .18]], [5.6, 2.1, ROSSO], [3.2, 1.1, ROSSO], [-3.3, 1.0, ROSSO]]) straccio(M, [x, PH + .02, GZ + .82], [1, 0, 0], [-.10, -.95, .22], .62, l, c, x * 3);
}
// ------------------------------------------------------------------ testa d'ariete
const TESTA = [0, PH + 2.05, GZ + .55], GIRO = ruota(.26, 0, 0), GRANDE = 1.12, OCCHIO = [.60, .20, 1.02], OCCHI = [1, -1].map(s => V.add(GIRO(V.per([s * (OCCHIO[0] + .06), OCCHIO[1] + .02, OCCHIO[2] + .04], GRANDE)), TESTA));
const spira = Array.from({ length: 23 }, (_, k) => { const t = k / 22, a = 2.05 - 8.3 * t, r = mix(1.24, .34, t ** .85); return [1.52 + .20 * t + Math.cos(a) * r, .28 - .10 * t + Math.sin(a) * r, .05 + .78 * t]; }), CORNO = [[.30, .52, .32], [.58, .98, .20], ...spira];
function ariete(M) {
  M.con(TESTA, GIRO, GRANDE, () => {
    const K = [[-.25, .46, .60, -.30], [.25, .72, .84, -.58], [.80, .74, .84, -.72], [1.30, .56, .72, -.70], [1.80, .44, .46, -.66], [2.22, .37, .12, -.60], [2.38, .22, -.08, -.50]], anello = ([z, w, a, b]) => [[w * .46, a], [w, a * .52 + b * .10], [w * .88, b * .55], [w * .42, b], [-w * .42, b], [-w * .88, b * .55], [-w, a * .52 + b * .10], [-w * .46, a]].map(([x, y]) => [x, y, z]), A = K.map(anello), r = caso(19), buco = (k, j) => k === 2 && (j === 0 || j === 6);
    for (const d of [1, 0]) for (let k = 0; k + 1 < A.length; k++) for (let j = 0; j < 8; j++) { if (buco(k, j)) continue; const q = [A[k][j], A[k][(j + 1) % 8], A[k + 1][(j + 1) % 8], A[k + 1][j]], m = V.per(q.reduce((a, b) => V.add(a, b)), .25), g = V.n(V.x(V.sub(q[1], q[0]), V.sub(q[3], q[0]))), n = V.p(g, [m[0], m[1] - .05, 0]) < 0 ? V.per(g, -1) : g; if (d) { M.vernice(V.per(j > 1 && j < 5 ? [.20, .135, .09] : k > 3 ? [.24, .175, .125] : [.40, .32, .22], .75 + .45 * r()), .36 + .3 * r(), .5); const f = .02 * r(); M.poli(q.map(p => V.add(V.mix(m, p, .965), n, f)), n); } else { scuro(M); M.poli(q.map(p => [p[0] * .955, p[1] * .955, p[2]]), n); } }
    M.vernice([.30, .22, .15], .5); M.poli(A[0], [0, 0, -1]); M.poli(A[A.length - 1], [0, 0, 1]); nero(M); for (let k = 0; k < 5; k++) { const z = .35 + k * .36, y = [.86, .85, .74, .56, .30][k]; dadi(M, [.22 - .02 * k, y, z], [-.22 + .02 * k, y, z], 3, [0, 1, .35], .040); }
    M.ambo(() => {
      M.ferro(.85, [.12, .09, .07]); M.tornio([[.32, .06], [.29, .07], [.21, -.16], [.0004, -.18]], 9, OCCHIO, V.n([.88, .34, .24])); M.vernice([.20, .135, .09], .5); trave(M, [.80, .34, .62], [.52, .60, 1.42], .20, .09, [.6, .8, 0]); scuro(M); M.poli([[.17, -.10, 2.392], [.05, -.22, 2.392], [.06, -.12, 2.392]], [0, 0, 1]);
      M.vernice([.40, .32, .22], .55); for (const g of [1, -1]) M.poli([[.62, .16, .34], [1.18, -.10, .30], [1.26, -.42, .40], [.72, -.18, .60]].map(p => [p[0], p[1], p[2] + g * .008]), [.1 * g, .2 * g, g]);
      M.vernice([.50, .43, .315], .36, .55); cornoLamiera(M, CORNO, .47, 15, 8, 1.05); nero(M); M.tornio([[.50, -.05], [.55, -.04], [.55, .06], [.48, .07]], 10, [.46, .78, .25], V.n([.55, .82, -.2]));
      nero(M, .9); for (const [a, b] of [[[.35, .1, .1], [.9, .1, -.55]], [[.2, -.45, .4], [.5, -1.25, -.3]]]) asta(M, a, b, .07, 5);
    });
    // briglia di catena
    nero(M, 1.2); catena(M, [[.45, -.05, 1.72], [0, .52, 1.70], [-.45, -.05, 1.72]], .34, .055); catena(M, [[.48, -.45, 1.6], [1.6, -1.05, .9], [3.6, -.75, .2]], .46, .070); catena(M, [[-.48, -.45, 1.6], [-1.6, -1.05, .9], [-3.6, -.75, .2]], .46, .070);
  });
}
/** Catena grossa lungo una curva: l lunghezza di una maglia, r raggio del tondino */
function catena(M, pt, l, r) {
  const m = morbida(pt, 7), L = [0]; for (let i = 1; i < m.length; i++) L.push(L[i - 1] + V.l(V.sub(m[i], m[i - 1]))); const tot = L[L.length - 1], n = Math.max(2, Math.round(tot / (l - 2.2 * r))), dove = s => { let k = 1; while (k < m.length - 1 && L[k] < s) k++; return V.mix(m[k - 1], m[k], lim((s - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1)); };
  for (let k = 0; k < n; k++) { const a = dove(k / n * tot), b = dove((k + 1) / n * tot), d = V.n(V.sub(b, a)), c = V.mix(a, b, .5), R = versoY(d), g = k % 2 ? 1.5708 : 0, pt = Array.from({ length: 6 }, (_, i) => { const t = (i + .5) / 6 * TAU, u = Math.cos(t) * l * .30, v = Math.sin(t) * l * .5; return V.add(c, R([Math.cos(g) * u, v, Math.sin(g) * u])); }); pt.push(pt[0]); M.tubo(pt, r, 3, { aperto: true }); }
}
// ------------------------------------------------------------------ ante del portone, spalancate verso il cortile
const ANTE = [[1, 1.40], [-1, 1.74]], AL = 4.55, AH = 7.7; // lato, apertura in radianti
const cardine = (s, a) => [[s * (LUCE - .05), 0, GZ - PP / 2 - .25], s > 0 ? Math.PI + a : -a]; // l'anta chiusa va verso il centro; aperta va verso -Z
function ante(M) {
  for (const [s, a] of ANTE) { const [o, g] = cardine(s, a); M.con(o, ruota(0, g, 0), 1, () => {
    const r = caso(s > 0 ? 31 : 57), z0 = s > 0 ? -1 : 1; nero(M); for (const x of [.10, AL / 2, AL - .10]) trave(M, [x, .22, 0], [x, AH, 0], .20, .16, [0, 0, 1]); for (const y of [.30, AH * .36, AH * .68, AH - .10]) trave(M, [.1, y, 0], [AL - .1, y, 0], .16, .20); for (const [y0, y1] of [[.4, AH * .36], [AH * .36, AH * .68]]) asta(M, [.2, y0, -z0 * .10], [AL - .2, y1, -z0 * .10], .055, 5);
    const X = [0, AL * .52, AL], Y = [.18, 1.7, 3.35, 4.9, 6.5, AH + .1]; for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) { if (s < 0 && i === 1 && j === 3) continue; const sp = .03 + .03 * r(), x0 = X[i] + .02, x1 = X[i + 1] - .02 + .10 * r(), y0 = Y[j] + .02, y1 = Y[j + 1] + .10 * r(), z = z0 * (.11 + sp * (i + j) % .06); M.vernice(TINTE[(i * 3 + j * 2 + (s > 0 ? 1 : 4)) % 7], .55 + .35 * r(), .55); trave(M, [x0, (y0 + y1) / 2, z], [x1, (y0 + y1) / 2 + .05 * (r() - .5), z], .05, y1 - y0, [0, 1, 0]); M.ferro(.6); dadi(M, [x0 + .12, y0 + .14, z + z0 * .025], [x1 - .12, y0 + .14, z + z0 * .025], 3, [0, 0, z0], .050); dadi(M, [x0 + .12, y1 - .14, z + z0 * .025], [x1 - .12, y1 - .14, z + z0 * .025], 3, [0, 0, z0], .050); }
    nero(M, .85); for (const [x, y] of [[.9, 1.0], [2.2, 1.1], [3.5, .95], [1.5, 2.6], [3.0, 2.7], [.8, 4.2], [2.3, 4.3], [3.8, 4.1]]) spina(M, [x, y, z0 * .16], [0, .12, z0], .10, .62); M.ferro(.5, [.24, .20, .165]); cerchio(M, [AL - .55, 3.05, z0 * .24], [0, .1, 1], .20, .30, .045, 10);
    for (const y of [.9, 4.0, 7.0]) { nero(M); M.tornio([[.17, -.22], [.17, .22]], 8, [0, y, 0], [0, 1, 0]); trave(M, [-.35, y, -z0 * .02], [1.0, y, z0 * .19], .05, .22, [0, 1, 0]); }
  }); }
}
// ------------------------------------------------------------------ mura di lamiera fino alla roccia
const MURO = [[LUCE + PL + .1, GZ + .1], [16.6, GZ + .9], [25.2, GZ + 1.7]];
function mura(M) {
  for (const s of [1, -1]) { const r = caso(s > 0 ? 5 : 6), P = MURO.map(([x, z]) => [s * x, 0, z]), alto = (q, u) => mix(q ? 6.0 : 6.9, q ? 6.6 : 6.0, u / 8.5) + .55 * rum(u * .55 + s * 4 + q * 7, 3) + (Math.floor(u / 1.24) % 3 ? 0 : -.45);
    for (const q of [0, 1]) { const a = P[q], b = P[q + 1], t = V.n(V.sub(b, a)), L = V.l(V.sub(b, a)), dietro = V.per([-t[2], 0, t[0]], s > 0 ? -1 : 1), y = u => alto(q, u);
      M.vernice([[.25, .22, .18], [.33, .115, .06]][q ^ (s > 0 ? 0 : 1)], .74, .6); if (s > 0) parete(M, a, b, -.6, y, [], { passo: .62, nv: 2 }); else parete(M, b, a, -.6, u => y(L - u), [], { passo: .62, nv: 2 }); M.ferro(1, [.10, .065, .045]); const A = V.add(a, dietro, .06), B = V.add(b, dietro, .06); if (s > 0) parete(M, B, A, -.6, u => y(L - u), [], { passo: .62, nv: 1 }); else parete(M, A, B, -.6, y, [], { passo: .62, nv: 1 });
      nero(M); for (let k = 0; k <= 2; k++) { const p = V.add(V.add(a, t, L * (k + .15) / 2.4), dietro, .30), h = y(L * (k + .15) / 2.4) + .3; putrella(M, [p[0], -1.5, p[2]], [p[0], h, p[2]], .22, .24, t, .03); asta(M, [p[0], h * .72, p[2]], V.add([p[0], -.3, p[2]], dietro, 2.9), .075, 5); } for (const h of [1.6, 4.4]) trave(M, V.add(V.add(a, dietro, .18), [0, h, 0]), V.add(V.add(b, dietro, .18), [0, h, 0]), .12, .16, [0, 1, 0], false);
      // pali appuntiti piegati in fuori, qualche gomma appesa
      for (let k = 0; k < 8; k++) { const u = L * (k + .5) / 8, p = V.add(a, t, u), h = y(u); legno(M, .75 + .5 * r()); const c = V.add([p[0], h - 1.6, p[2]], dietro, -.18), d = V.n(V.add(V.add([0, 1, 0], dietro, -.50), t, (r() - .5) * .35)); M.tubo([c, V.add(c, d, 2.3 + .7 * r()), V.add(c, d, 3.3 + .5 * r())], q => q > .9 ? .012 : .12, 6, { aperto: true }); }
      if (q === 0) for (const [u, h, g] of [[2.2, 2.2, .46], [5.6, 3.0, .52]]) pneumatico(M, V.add(V.add(a, t, u), dietro, -.20).map((v, i) => i === 1 ? h : v), V.per(dietro, -1), g, .15, { seg: 11 });
      if (q === 0) spirale(M, V.add(V.add(a, t, L * .60), dietro, -.30).map((v, i) => i === 1 ? 3.5 : v), V.per(t, s), V.per(dietro, -1), 1.35, s); }
  }
}
/** Il segno dell'ariete: una spirale di ferro piatto saldata al muro. U: verso orizzontale, N: verso fuori */
function spirale(M, c, U, N, R, verso) {
  const n = 26, P = (i, j) => { const t = i / n, a = 2.4 - 8.4 * t, q = mix(1, .10, t ** .9) * R + (j ? 1 : -1) * mix(.17, .05, t) * R * .6; return V.add(V.add(V.add(c, U, Math.cos(a) * q * verso), [0, 1, 0], Math.sin(a) * q), N, .02); }; M.vernice([.52, .44, .31], .30, .6); const A = V.n(V.x(V.sub(P(1, 0), P(0, 0)), V.sub(P(0, 1), P(0, 0)))), su = V.p(A, N) > 0; M.griglia(P, n, 1, { gira: !su }); M.ferro(.8); M.griglia((i, j) => V.add(P(i, j), N, -.05), n, 1, { gira: su });
}
// ------------------------------------------------------------------ cortile: argani, fucina, incudine, gabbie, stendardi
const ARG = [[9.4, 9.6], [-9.4, 9.6]], FUC = [-11.6, 0, -1.6], FG = 1.35, INC = [-8.2, 0, 1.7], GAB = [11.2, 0, .6], FORCA = [9.6, 0, -8.8], FONDO = -14.6;
const inFuc = p => V.add(ruota(0, FG, 0)(p), FUC);
function argani(M) {
  for (const [x, z] of ARG) { const s = Math.sign(x); M.con([x, 0, z], ruota(0, s * .12, 0), 1, () => {
    legno(M, .8); for (const q of [-.75, .75]) trave(M, [-1.25, .12, q], [1.25, .12, q], .26, .24); nero(M); for (const u of [-1, 1]) { for (const q of [-.7, .7]) asta(M, [u * .95, .2, q], [u * .95, 1.42, 0], .075, 5); M.tornio([[.19, -.10], [.19, .10]], 8, [u * .95, 1.36, 0], [1, 0, 0]); } M.ferro(.6, [.21, .165, .13]); M.tornio([[.62, -.74], [.62, -.66], [.36, -.62], [.38, 0], [.36, .62], [.62, .66], [.62, .74]], 11, [0, 1.36, 0], [1, 0, 0]); M.tornio([[.075, -1.35], [.075, 1.35]], 6, [0, 1.36, 0], [1, 0, 0]);
    cerchio(M, [1.22, 1.36, 0], [1, 0, 0], .72, .90, .06, 14); for (let k = 0; k < 3; k++) { const a = k * 1.0472, d = [0, Math.cos(a) * .75, Math.sin(a) * .75]; trave(M, V.add([1.22, 1.36, 0], d, -1), V.add([1.22, 1.36, 0], d), .07, .09, [1, 0, 0], false); } for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, d = [0, Math.cos(a), Math.sin(a)]; trave(M, V.add([1.22, 1.36, 0], d, .88), V.add([1.22, 1.36, 0], d, 1.02), .09, .12, [1, 0, 0]); }
    nero(M, 1.15); for (let k = 0; k < 4; k++) M.tornio([[.40, -.075], [.47, -.03], [.47, .03], [.40, .075]], 10, [-.42 + k * .28, 1.36, 0], [1, .06, 0]); M.ferro(.5, [.25, .2, .16]); asta(M, [-1.35, 1.36, 0], [-1.42, .85, .42], .045, 5); asta(M, [-1.42, .85, .42], [-1.85, .85, .42], .04, 5);
  }); nero(M, 1.15); catena(M, [[x, 1.8, z + .1], [x - s * 1.4, 5.2, z + 1.6], [s * (LUCE + .5), 8.6, GZ - PP / 2 - .3]], .58, .080); M.tornio([[.32, -.09], [.40, -.10], [.34, 0], [.40, .10], [.32, .09]], 10, [s * (LUCE + .5), 8.75, GZ - PP / 2 - .3], [1, 0, .2]); }
}
function fucina(M) {
  M.con(FUC, ruota(0, FG, 0), 1, () => { // guarda +Z locale
    const r = caso(14); roccia(M, .95); for (let f = 0; f < 3; f++) for (let k = 0; k < 5; k++) for (const [x, z] of [[-1.2 + k * .6 + (f % 2) * .18, .78], ...(k < 2 ? [[1.32, .35 - k * .7], [-1.32, .35 - k * .7]] : [])]) { roccia(M, .7 + .5 * r()); pietra(M, [x, .15 + f * .30, z], .37, 700 + f * 60 + k * 9 + (x > 0 ? 3 : 0), [1, .52, .75], { n: 3 }); } scuro(M); M.scatola([0, .42, -.05], [1.22, .46, .78], .04); M.mat([.75, .17, .025], .8, 0, 0, TIPO.GOMMA); M.poli([[.75, .905, .5], [-.75, .905, .5], [-.75, .905, -.45], [.75, .905, -.45]], [0, 1, 0]); for (let k = 0; k < 9; k++) { M.mat(k % 3 ? [.045, .035, .03] : [.55, .11, .02], .9, 0, 0, TIPO.GOMMA); sasso(M, [-.6 + .15 * k, .95, .3 * Math.sin(k * 2.4)], .13, 40 + k); }
    // cappa e camino
    M.vernice([.21, .165, .13], .85, .6); foglio(M, (i, j) => { const a = (i + .5) / 4 * TAU, k = [1, .97, .30][j]; return [Math.sign(Math.cos(a)) * 1.42 * k, [2.05, 2.30, 3.55][j], Math.sign(Math.sin(a)) * 1.02 * k - .05]; }, 4, 2, { chiusa: true, gira: true, sp: .04, retro: M => M.ferro(1, [.07, .05, .04]) }); M.ferro(.8, [.17, .135, .11]); M.tubo([[0, 3.45, -.05], [.03, 4.6, -.08], [-.10, 5.6, -.15], [-.28, 6.6, -.22]], .30, 9, { aperto: true }); for (const y of [3.7, 4.7, 5.7]) M.tornio([[.33, -.05], [.33, .05]], 9, [-.03 * (y - 3.4), y, -.07], [0, 1, 0]); M.tornio([[.30, 0], [.52, .05], [.10, .32], [.0004, .33]], 9, [-.30, 6.85, -.24], [-.1, 1, 0]); for (const x of [-1.3, 1.3]) for (const z of [-.92, .82]) trave(M, [x, -.8, z], [x, 2.15, z], .12, .12, [0, 0, 1], false);
    // mantice, pinze e martelli, spade in lavorazione
    legno(M, .9); for (const g of [.10, .38]) M.con([-2.35, .85 + g, -.1], ruota(0, 0, g > .2 ? .24 : -.06), 1, () => M.scatola([0, 0, 0], [.72, .035, .36], .02)); M.stoffa([.115, .055, .03]); for (const s of [1, -1]) M.poli([[-3.0, .9, s * .38], [-1.7, .98, s * .34], [-1.7, 1.12, s * .34], [-3.05, 1.12, s * .38]], [0, 0, s]); nero(M); asta(M, [-1.7, 1.0, -.1], [-1.15, .92, -.05], .06, 6); trave(M, [-2.9, -.5, .3], [-2.9, .92, .3], .09, .09, [0, 0, 1]); trave(M, [-1.9, -.5, -.4], [-1.9, .92, -.4], .09, .09, [0, 0, 1]);
    legno(M, .8); trave(M, [1.75, 1.5, .8], [3.3, 1.5, .55], .08, .16); for (const x of [1.75, 3.3]) trave(M, [x, -.6, mix(.8, .55, (x - 1.75) / 1.55)], [x, 1.9, mix(.8, .55, (x - 1.75) / 1.55)], .11, .11, [0, 0, 1]); M.ferro(.6, [.23, .19, .16]); for (let k = 0; k < 5; k++) { const p = [1.95 + k * .29, 1.46, .86 - k * .045]; asta(M, p, V.add(p, [.02 * Math.sin(k * 3), -.75 - .2 * (k % 2), .02]), .028, 4); if (k % 2) M.scatola(V.add(p, [0, -.92, .02]), [.12, .07, .07], .015); }
  });
  // incudine sul ceppo, vasca, corno di lamiera ancora sul cavalletto
  legno(M, .7); M.tornio([[.46, -.4], [.44, .1], [.41, .56], [.0004, .57]], 9, INC, [0, 1, 0]); nero(M, .9); M.con([INC[0], .57, INC[2]], ruota(0, .5, 0), 1, () => { M.scatola([0, .06, 0], [.30, .06, .17], .02); M.scatola([0, .20, 0], [.15, .10, .10], .02); M.scatola([.04, .39, 0], [.40, .10, .14], .02); M.tornio([[.10, 0], [.095, .10], [.05, .32], [.0004, .44]], 8, [-.36, .40, 0], [-1, .06, 0]); }); legno(M, 1.3); M.con([INC[0] + .1, 1.09, INC[2] + .05], ruota(0, 1.1, .05), 1, () => { asta(M, [0, 0, 0], [.75, .03, 0], .024, 5); M.ferro(.5, [.24, .20, .17]); M.scatola([0, .02, 0], [.07, .07, .16], .015); });
  M.vernice([.14, .19, .19], .6); M.con([-8.6, .02, -2.6], ruota(0, .3, 0), 1, () => { foglio(M, (i, j) => { const a = (i + .5) / 4 * TAU, k = [.86, 1][j]; return [Math.sign(Math.cos(a)) * .95 * k, j * .62, Math.sign(Math.sin(a)) * .46 * k]; }, 4, 1, { chiusa: true, gira: true, sp: .04 }); M.mat([.03, .035, .035], .06, .1, 0, TIPO.GOMMA); M.poli([[.86, .46, .40], [-.86, .46, .40], [-.86, .46, -.40], [.86, .46, -.40]], [0, 1, 0]); });
  legno(M, .85); for (const x of [-10.6, -8.6]) { trave(M, [x, .86, 5.2], [x, .86, 6.3], .14, .13); for (const z of [5.3, 6.2]) for (const q of [-.3, .3]) asta(M, [x, .82, z], [x + q, -.3, z + q * .2], .05, 4); } M.vernice([.47, .40, .29], .30, .55); cornoLamiera(M, [[-7.6, 1.05, 5.9], [-8.6, 1.15, 5.6], [-10.0, 1.15, 5.6], [-11.4, 1.18, 6.1], [-12.1, 1.35, 7.1], [-11.7, 1.55, 7.9]], .36, 7, 8); nero(M); M.poli(Array.from({ length: 8 }, (_, k) => [-7.58, 1.05 + Math.cos(k / 8 * TAU) * .30, 5.9 + Math.sin(k / 8 * TAU) * .30]), [1, 0, .1]);
}
function sbarre(M, x0, x1, z0, z1, y0, y1, passo) { nero(M, 1.05); const C = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; C.forEach(([x, z], k) => { const [u, w] = C[(k + 1) % 4], L = Math.hypot(u - x, w - z), n = Math.round(L / passo); for (const y of [y0, (y0 + y1) / 2, y1]) trave(M, [x, y, z], [u, y, w], .07, .07, [0, 1, 0], false); for (let i = 0; i < n; i++) if ((i * 7 + k * 5) % 11 !== 3) asta(M, [mix(x, u, i / n), y0, mix(z, w, i / n)], [mix(x, u, i / n), y1, mix(z, w, i / n)], i ? .030 : .055, i ? 3 : 5); }); for (let i = 0; i <= 5; i++) trave(M, [mix(x0, x1, i / 5), y1, z0], [mix(x0, x1, i / 5), y1, z1], .05, .05, [0, 1, 0], false); M.ferro(.9, [.14, .10, .08]); trave(M, [(x0 + x1) / 2, y0 - .03, z0], [(x0 + x1) / 2, y0 - .03, z1], x1 - x0, .06); }
function gabbie(M) {
  M.con(GAB, ruota(0, -.25, 0), 1, () => { sbarre(M, -1.2, 1.2, -1.2, 1.2, .12, 2.4, .30); cranio(M, [.3, .36, .2], ruota(.2, 2.2, .2), .62, { colore: [.50, .43, .32], piccolo: true }); cranio(M, [-.5, .30, -.5], ruota(.1, .8, -.3), .5, { colore: [.44, .37, .27], piccolo: true }); legno(M, .7); M.scatola([-.75, .33, .75], [.28, .20, .28], .02); });
  // forca con la gabbia appesa
  legno(M, .85); const [x, , z] = FORCA; trave(M, [x, -1.5, z], [x - .15, 6.2, z], .30, .30, [0, 0, 1]); trave(M, [x + .5, 6.0, z - .1], [x - 3.1, 6.35, z + .5], .26, .28); trave(M, [x - .1, 4.6, z], [x - 1.5, 6.1, z + .22], .18, .18, [0, 0, 1], false); nero(M, 1.15); const g = [x - 2.8, 6.2, z + .45]; catena(M, [g, V.add(g, [.02, -.9, 0]), V.add(g, [0, -1.75, 0])], .34, .05); M.con([g[0], 2.35, g[2]], ruota(.03, .4, .05), 1, () => { sbarre(M, -.62, .62, -.62, .62, 0, 1.75, .31); nero(M); for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) asta(M, [a * .62, 1.75, b * .62], [0, 2.15, 0], .035, 4); cranio(M, [0, .22, 0], ruota(.1, .4, 0), .55, { piccolo: true }); }); straccio(M, [x - .15, 6.1, z + .16], [0, 1, 0], V.n([.6, -.1, .5]), .5, 1.5, ROSSO, 5);
}
function fondo(M) {
  // stendardi rossi con il segno dell'ariete, appesi a una trave fra due pali con le corna
  legno(M, .9); for (const s of [1, -1]) { legno(M, .9); M.tubo([[s * 5.4, -1.5, FONDO], [s * 5.45, 4, FONDO], [s * 5.3, 8.6, FONDO]], .17, 7, { aperto: true }); M.osso(); M.corno([[s * 5.3, 8.4, FONDO + .1], [s * 6.0, 8.7, FONDO + .25], [s * 6.7, 9.4, FONDO + .2], [s * 6.75, 10.3, FONDO - .1]], .16, { seg: 6, anelli: 5, passi: 3, rilievo: .14 }); cranio(M, [s * 5.3, 7.7, FONDO + .1], ruota(.5, 0, 0), .85); }
  nero(M); M.tubo([[-6.0, 7.6, FONDO + .2], [0, 7.45, FONDO + .2], [6.0, 7.6, FONDO + .2]], .075, 6);
  for (const [x, w, l] of [[-3.55, 1.0, 4.7], [0, 1.45, 5.7], [3.55, 1.0, 4.4]]) { for (const g of [1, -1]) { M.stoffa([.17, .022, .016]); M.griglia((i, j) => { const u = i / 5 * 2 - 1, v = j / 8, st = j === 8 ? .30 * Math.abs(Math.sin(i * 2.6 + x)) : 0; return [x + u * w * (1 - .05 * v), 7.5 - .12 * u * u - v * l + st, FONDO + .32 + .16 * Math.sin(v * 5 + u * 1.4 + x) * v]; }, 5, 8, { gira: g > 0 }); }
    M.stoffa([.47, .39, .26]); const R = w * .36, cy = 7.5 - l * .42; for (const s of [1, -1]) M.griglia((i, j) => { const t = i / 18, a = 2.3 - 7.6 * t, q = R * mix(1, .16, t) + (j ? 1 : -1) * R * mix(.17, .05, t); const px = x + s * (R * .95 + Math.cos(a) * q), py = cy + Math.sin(a) * q, v = (7.5 - py) / l, u = (px - x) / w; return [px, py, FONDO + .355 + .16 * Math.sin(v * 5 + u * 1.4 + x) * v]; }, 18, 1, { gira: s < 0 }); M.poli([[x + R * .30, cy + R * .35, 0], [x - R * .30, cy + R * .35, 0], [x - R * .16, cy - R * 1.2, 0], [x + R * .16, cy - R * 1.2, 0]].map(([a, b]) => { const v = (7.5 - b) / l; return [a, b, FONDO + .36 + .16 * Math.sin(v * 5 + (a - x) / w * 1.4 + x) * v]; }), [0, 0, 1]); }
  // mucchio di teschi su un gradone di gomme e lamiere
  const r = caso(77); for (let k = 0; k < 5; k++) pneumatico(M, [-2.5 + k * 1.25, .24, FONDO + 2.1], [0, 1, 0], .62, .24, { seg: 11 }); M.ferro(.85, [.18, .13, .10]); trave(M, [-3.1, .52, FONDO + 1.75], [3.1, .54, FONDO + 1.75], 1.9, .07); for (let k = 0; k < 8; k++) cranio(M, [-2.2 + k * .63, .72 + .30 * (k % 2), FONDO + 1.9 - .45 * (k % 2)], ruota(.15 + .3 * r(), (r() - .5) * 1.4, (r() - .5) * .6), .55 + .2 * r(), { colore: V.per(OSSO, .8 + .3 * r()), piccolo: true });
}
// ------------------------------------------------------------------ bracieri, torce, roba in giro
const BR = [[6.4, 18.2], [-6.4, 18.2], [4.6, -11.6], [-4.6, -11.6]], TOR = [[LUCE + .15, 5.0], [-LUCE - .15, 5.0]], FUSTI = [[12.6, 5.2], [13.3, 5.9], [12.4, 6.3], [-13.6, 9.4], [-14.3, 8.7]], PILE = [[-14.6, -5.6, 4], [13.6, 11.2, 4], [-7.4, -9.0, 3]];
function resto(M) {
  const brace = (x, y, z, r) => { M.mat([.60, .13, .02], .8, 0, 0, TIPO.GOMMA); M.poli(Array.from({ length: 8 }, (_, k) => [x + Math.cos(k / 8 * TAU) * r * .86, y, z - Math.sin(k / 8 * TAU) * r * .86]), [0, 1, 0]); legno(M, .35); for (let k = 0; k < 4; k++) { const a = k * 1.7 + x; asta(M, [x - Math.cos(a) * r * .7, y - .05, z - Math.sin(a) * r * .7], [x + Math.cos(a) * r * .75, y + .12 + .05 * k, z + Math.sin(a) * r * .75], .045, 4); } };
  for (const [x, z] of BR) { M.vernice([.17, .13, .11], .85); bidone(M, [x, .44, z], [0, 1, 0], .36, .88, { aperto: true, seg: 11 }); nero(M); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; spina(M, [x + Math.cos(a) * .35, .80, z + Math.sin(a) * .35], [Math.cos(a), .6, Math.sin(a)], .035, .38); } brace(x, .82, z, .34); }
  for (const [x, y] of TOR) { const s = Math.sign(x), z = GZ + PP / 2 + .55; nero(M); asta(M, [x + s * .3, y - .9, GZ + PP / 2], [x, y - .1, z], .05, 5); M.tornio([[.05, -.35], [.10, -.10], [.22, .12], [.24, .14], [.16, .05], [.0004, .04]], 8, [x, y, z], [0, 1, 0]); }
  FUSTI.forEach(([x, z], k) => { M.vernice(TINTE[(k * 2 + 1) % 7], .6, .5); bidone(M, [x, .44, z], [0, 1, 0], .29, .88, { seg: 8 }); }); M.vernice(TINTE[4], .6); bidone(M, [-13.0, .29, 7.7], [.8, 0, .6], .29, .88, { seg: 9 }); PILE.forEach(([x, z, n]) => { for (let k = 0; k < n; k++) pneumatico(M, [x + .06 * Math.sin(k * 3 + x), .16 + k * .30, z + .05 * Math.cos(k * 2)], [.02, 1, .02], .47, .15, { seg: 10, coperto: k < n - 1 }); });
  mucchio(M, [15.6, 0, -9.6], 3.2, 2.4, 1.5, 61, { n: 10, m: 2, sassi: [5, .5], col: [.24, .135, .085] }); const r = caso(90); for (let k = 0; k < 9; k++) { const a = r() * TAU, q = 1.2 + r() * 1.6; nero(M, .8 + .6 * r()); const p = [15.6 + Math.cos(a) * q, .5 + r() * .8, -9.6 + Math.sin(a) * q * .7]; trave(M, V.add(p, [-.7 * r(), -.7, -.5 + r()]), V.add(p, [.5 * r(), .5 + r(), .5 * r()]), .10 + .1 * r(), .08); } pacco(M, [-15.4, .62, 3.6], [1.45, .62, 1.15], .5, TINTE[1], 71); pacco(M, [-15.2, 1.85, 3.5], [1.4, .60, 1.1], .2, TINTE[0], 72); pacco(M, [16.4, .62, 7.4], [1.45, .62, 1.15], -.4, TINTE[2], 73);
  for (const [x, z, g] of MASSI) { roccia(M, .7 + .3 * r()); pietra(M, [x, g * .2, z], g, 800 + (x * 10 | 0), [1.15, .8, 1], { n: 6 }); }
}
export const zone = { pilastri, architrave, ariete, ante, mura, argani, fucina, gabbie, fondo, resto };
const anta = ([s, a]) => { const [o, g] = cardine(s, a), R = ruota(0, g, 0); return [0, AL].flatMap(x => [-.2, .2].flatMap(z => [.1, AH].map(y => V.add(R([x, y, z]), o)))); };
const muro = (s, q) => { const [a, b] = [MURO[q], MURO[q + 1]]; return [a, b].flatMap(([x, z]) => [-.15, .45].flatMap(d => [-1, 5.9].map(y => [s * x, y, z - d]))); };
const MASSI = [[-9.6, 21.0, 1.1], [10.4, 21.6, 1.3], [-12.2, 19.6, .7], [13.6, 19.4, .9], [-17.4, -8.6, 1.5], [7.6, -16.6, 1.2], [-8.8, -16.4, 1.4]]; // x, z, grandezza: gli stessi numeri per il disegno e per i blocchi solidi
export default {
  id: 'portale', raggio: 20,
  corpo() { const M = new Modello(); for (const z of Object.values(zone)) z(M); return M.fine(); },
  basso: [1.3, 0],
  gusci: [
    ...MASSI.map(([x, z, g]) => tronco([x, -.3, z], [x, g * .85, z], g, g * .6, 6)),
    ...[1, -1].flatMap(s => [blocco([s * PX, PH / 2 - .5, GZ], [PL / 2 + .1, PH / 2 + .5, PP / 2 + .1]), muro(s, 0), muro(s, 1)]), ...ANTE.map(anta), blocco([0, PH + .6, GZ], [PX + 1.4, .7, .8]), ...ARG.map(([x, z]) => blocco([x, .9, z], [1.4, 1.0, .85], Math.sign(x) * .12)),
    ...sposta(FUC, FG, [blocco([0, .4, 0], [1.6, .55, 1.0]), blocco([-2.35, .5, 0], [.75, .65, .4])]), tronco([INC[0], -.3, INC[2]], [INC[0], 1.05, INC[2]], .46, .40, 6), blocco([-8.6, .2, -2.6], [.95, .45, .46], .3), blocco([-9.7, .5, 5.8], [2.4, .8, .5]), blocco([GAB[0], 1.2, GAB[2]], [1.25, 1.25, 1.25], -.25), tronco([FORCA[0], -1, FORCA[2]], [FORCA[0] - .15, 6.2, FORCA[2]], .2, .2, 4), blocco([FORCA[0] - 2.8, 3.2, FORCA[2] + .45], [.65, .9, .65], .4),
    ...[1, -1].map(s => tronco([s * 5.4, -1, FONDO], [s * 5.3, 8.4, FONDO], .18, .18, 5)), blocco([0, .3, FONDO + 1.75], [3.1, .55, .95]), ...BR.map(([x, z]) => tronco([x, -.2, z], [x, .9, z], .36, .36, 6)), tronco([12.8, -.2, 5.8], [12.8, .88, 5.8], .95, .95, 6), tronco([-13.9, -.2, 9.0], [-13.9, .88, 9.0], .8, .8, 6), ...PILE.map(([x, z, n]) => tronco([x, -.2, z], [x, .3 * n, z], .47, .47, 6)), tronco([15.6, -.3, -9.6], [15.6, 1.3, -9.6], 2.9, .9, 7), blocco([-15.3, 1.2, 3.55], [1.45, 1.25, 1.15], .35), blocco([16.4, .6, 7.4], [1.45, .65, 1.15], -.4),
  ],
  fuochi: [...OCCHI.map(p => ({ p, r: .30, l: 1.5 })), ...BR.map(([x, z]) => ({ p: [x, .84, z], r: .28, l: 1.3 })), ...TOR.map(([x, y]) => ({ p: [x, y + .08, GZ + PP / 2 + .55], r: .18, l: .95 })), { p: inFuc([0, .95, 0]), r: .42, l: .9 }],
  segnale: inFuc([-.30, 7.0, -.24]),
};
