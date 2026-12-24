// La cassetta degli attrezzi con cui sono costruiti tutti i mezzi e i relitti: niente file 3D esterni.
// Ogni vertice porta: posizione, normale, colore, e "mat" = [ruvidità, metallo, ruggine, tipo].
// Assi: +Z avanti, +Y su, +X a sinistra. Metri. Il terreno è a y = 0 con il mezzo fermo sulle sue ruote.
import { ShapeUtils, Vector2 } from 'three';
import { caso } from './rumore.js';

// VERNICE si scrosta e arrugginisce, FERRO arrugginisce, GOMMA vale anche per plastica, stoffa e cuoio, FARO e STOP si accendono,
// NEON e SCHERMO fanno luce da soli (elettronica recuperata), OSSO è roba opaca che non arrugginisce (legno, cemento, roccia), CALDO è metallo che diventa rovente quando si dà gas (bocche degli scarichi, ugelli)
export const TIPO = { VERNICE: 0, FERRO: .25, GOMMA: .5, FARO: .75, STOP: 1, OSSO: 1.25, CALDO: 1.5, NEON: 1.75, SCHERMO: 2 };
/** Regola di MONDO.md: l'elettronica è morta. LED, neon e schermi restano vetro spento, senza aloni. */
export const ELETTRONICA = false;
export const lim = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], per: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], p: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  l: a => Math.hypot(a[0], a[1], a[2]), n: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
};
/** Rotazioni per scatola() e con(): ruota(x, y, z) in radianti, prima X, poi Y, poi Z. */
export const ruota = (x = 0, y = 0, z = 0) => { const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z); return p => { let [a, b, c] = p; [b, c] = [b * cx - c * sx, b * sx + c * cx]; [a, c] = [a * cy + c * sy, -a * sy + c * cy]; [a, b] = [a * cz - b * sz, a * sz + b * cz]; return [a, b, c]; }; };
/** Rotazione che porta l'asse +Y su d (versore qualsiasi). */
export const versoY = d => { const n = V.n(d), u = V.n(Math.abs(n[1]) > .98 ? V.x([0, 0, 1], n) : V.x([0, 1, 0], n)), w = V.x(u, n); return p => [u[0] * p[0] + n[0] * p[1] + w[0] * p[2], u[1] * p[0] + n[1] * p[1] + w[1] * p[2], u[2] * p[0] + n[2] * p[1] + w[2] * p[2]]; };
export function curvaPunti(t, x) { // interpolazione monotona dolce su tabella [[x,y],...] crescente
  if (x <= t[0][0]) return t[0][1]; const n = t.length; if (x >= t[n - 1][0]) return t[n - 1][1];
  let i = 1; while (x > t[i][0]) i++; const p0 = t[Math.max(0, i - 2)], a = t[i - 1], b = t[i], p3 = t[Math.min(n - 1, i + 1)], h = b[0] - a[0], u = (x - a[0]) / h;
  const m0 = (b[1] - p0[1]) / (b[0] - p0[0] || 1) * h, m1 = (p3[1] - a[1]) / (p3[0] - a[0] || 1) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * m1;
}
/** Curva morbida che passa per i punti dati (3D): n tratti fra un punto e l'altro. Per tubi piegati e cavi. */
export const morbida = (pt, n = 6) => { const o = []; for (let i = 0; i < pt.length - 1; i++) for (let k = 0; k < n; k++) { const g = j => pt[lim(j, 0, pt.length - 1)], t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } o.push(pt[pt.length - 1]); return o; };

/** Verso di un vertice di griglia(), lamiera() o foglio() dove la superficie si chiude in un punto o in uno spigolo e i vicini coincidono: la somma delle facce che toccano quel punto dello spazio, o quelle più vicine lungo j. */
export function chiuso(P, i, j, ni, nj, ch) {
  const stesso = (a, b) => V.l(V.sub(a, b)) < 1e-9, facce = (I, J) => { let n = [0, 0, 0]; for (const a of [I - 1, I]) for (const b of [J - 1, J]) { const u = ch ? (a + ni) % ni : a; if (u < 0 || u >= ni || b < 0 || b >= nj) continue; n = V.add(n, V.x(V.sub(P[u + 1][b + 1], P[u][b]), V.sub(P[u][b + 1], P[u + 1][b]))); } return n; };
  for (let k = 0; k <= nj; k++) for (const J of k ? [j - k, j + k] : [j]) { if (J < 0 || J > nj) continue; let n = [0, 0, 0]; for (let I = 0; I < ni + (ch ? 0 : 1); I++) if (stesso(P[I][J], P[i][J])) n = V.add(n, facce(I, J)); if (V.l(n) < 1e-12) n = facce(i, J); if (V.l(n) > 1e-12) return n; }
  return [0, 1, 0];
}

export class Modello {
  constructor() { this.luci = []; this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; this.mx = 1; this.verso = 1; this.tr = null; this.r = caso(1234); this.mat([.5, .5, .5], .5, 0, 0, 0); }
  // ---- materiali: da chiamare prima della forma
  mat(col, ruv, met, rug, tipo) { this.col = col; this.mm = [ruv, met, rug, tipo]; return this; }
  vernice(col, rug = .34, ruv = .42) { return this.mat(col, ruv, 0, rug, TIPO.VERNICE); }
  ferro(rug = .7, col = [.20, .19, .18], ruv = .5) { return this.mat(col, ruv, .85, rug, TIPO.FERRO); }
  cromo(rug = .32) { return this.mat([.62, .60, .56], .24, 1, rug, TIPO.FERRO); }
  gomma(k = .03, ruv = .8) { return this.mat([k, k * .97, k * .93], ruv, 0, 0, TIPO.GOMMA); }
  stoffa(col, ruv = .9) { return this.mat(col, ruv, 0, .1, TIPO.GOMMA); }
  osso(col = [.52, .44, .33], ruv = .6) { return this.mat(col, ruv, 0, .3, TIPO.OSSO); }
  caldo(col = [.22, .17, .14], ruv = .5) { return this.mat(col, ruv, .8, .5, TIPO.CALDO); }
  /** Tubo al neon o LED: col = colore della luce, forza 0..1.5, guizzo 0 fisso - 1 quasi morto, fase 0..1 perché non tremino tutti insieme */
  neon(col = [.10, .85, 1], forza = 1, guizzo = 0, fase = 0) { if (!ELETTRONICA) { const g = .035 + .05 * (col[0] + col[1] + col[2]) / 3; return this.mat([g, g * .97, g * .90], .30, 0, 0, TIPO.GOMMA); } return this.mat(col, guizzo, forza, fase, TIPO.NEON); }
  // ---- posizionamento
  /** Un punto del pezzo nelle coordinate del modello intero */
  qui(p) { if (this.tr) p = this.tr.p(p); return [p[0] * this.mx, p[1], p[2]]; }
  /** Esegue f due volte, a sinistra (s = 1) e specchiata a destra (s = -1). */
  due(f) { const m = this.mx; for (const s of [1, -1]) { this.mx = m * s; f(s); } this.mx = m; return this; }
  /** Come due, ma lo specchio è quello del pezzo: dentro con() bisogna usare questo, perché due specchia rispetto al centro del modello. */
  ambo(f) { const t = this.tr, v = this.verso, g = s => p => [p[0] * s, p[1], p[2]]; for (const s of [1, -1]) { const a = g(s); this.tr = t ? { p: p => t.p(a(p)), n: n => t.n(a(n)) } : { p: a, n: a }; this.verso = v * s; f(s); } this.tr = t; this.verso = v; return this; }
  /** Esegue f una volta sola, specchiata a destra (x diventa -x): per usare a destra un pezzo fatto per il lato sinistro. Fuori da con(); dentro usa ambo */
  destra(f) { const m = this.mx; this.mx = -m; f(); this.mx = m; return this; }
  /** Esegue f con tutto spostato in o, ruotato da rot (vedi ruota, versoY) e ingrandito di s. Si può annidare. */
  con(o, rot, s, f) { const t = this.tr, R = rot || (p => p), g = p => V.add(V.per(R(p), s || 1), o), h = n => R(n); this.tr = t ? { p: p => t.p(g(p)), n: n => t.n(h(n)) } : { p: g, n: h }; f(); this.tr = t; return this; }
  vert(p, n) { if (this.tr) { p = this.tr.p(p); n = this.tr.n(n); } this.p.push(p[0] * this.mx, p[1], p[2]); this.n.push(n[0] * this.mx, n[1], n[2]); this.c.push(this.col[0], this.col[1], this.col[2]); this.m.push(...this.mm); return this.p.length / 3 - 1; }
  tri(a, b, c) { if (this.mx * this.verso > 0) this.i.push(a, b, c); else this.i.push(a, c, b); }
  // ---- forme di base
  /** Superficie a griglia con normali morbide: f(i, j) -> [x, y, z]. La faccia guarda verso (d/di) x (d/dj); op.gira la volta. op.chiusa: l'ultimo i si ricongiunge al primo.
   *  op.alza: spinge fuori; op.normale(p, n); op.colore(i, j) -> [r, g, b]. */
  griglia(f, ni, nj, op = {}) {
    const P = []; for (let i = 0; i <= ni; i++) { P.push([]); for (let j = 0; j <= nj; j++) P[i].push(f(i, j)); }
    const s = op.gira ? -1 : 1, ch = op.chiusa, id = [], col = this.col;
    for (let i = 0; i <= ni; i++) { id.push([]); for (let j = 0; j <= nj; j++) {
      const a = ch ? P[(i - 1 + ni) % ni][j] : P[Math.max(0, i - 1)][j], b = ch ? P[(i + 1) % ni][j] : P[Math.min(ni, i + 1)][j];
      let n = V.x(V.sub(b, a), V.sub(P[i][Math.min(nj, j + 1)], P[i][Math.max(0, j - 1)])); if (V.l(n) < 1e-12) n = chiuso(P, i, j, ni, nj, ch); n = V.n(n); if (s < 0) n = n.map(x => -x);
      if (op.colore) this.col = op.colore(i, j);
      if (op.normale) n = op.normale(P[i][j], n); id[i].push(this.vert(op.alza ? V.add(P[i][j], n, op.alza) : P[i][j], n)); } }
    this.col = col;
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (s > 0) { this.tri(a, b, c); this.tri(a, c, d); } else { this.tri(a, c, b); this.tri(a, d, c); } }
  }
  /** Poligono piano convesso. Se la normale è data, il verso dei triangoli la segue: altrimenti la faccia prende la luce dal lato sbagliato. */
  poli(q, n) {
    let g = [0, 0, 0]; for (let k = 2; k < q.length; k++) g = V.add(g, V.x(V.sub(q[k - 1], q[0]), V.sub(q[k], q[0]))); n = n ? V.n(n) : V.n(g); if (V.p(g, n) < 0) q = [...q].reverse(); // il verso si legge su tutto il contorno: tre punti quasi in fila non bastano
    const v = q.map(p => this.vert(p, n)); for (let k = 2; k < v.length; k++) this.tri(v[0], v[k - 1], v[k]);
  }
  /** Scatola con spigoli smussati; c = centro, h = mezze misure, s = smusso, rot opzionale (vedi ruota). */
  scatola(c, h, s = .012, rot) {
    const R = rot || (p => p), T = p => V.add(R(p), c), N = n => R(n), S = [-1, 1];
    for (let a = 0; a < 3; a++) for (const k of S) {
      const b = (a + 1) % 3, d = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = [0, 0, 0]; p[a] = k * h[a]; p[b] = u * (h[b] - s); p[d] = v * (h[d] - s); return p; }); const n = [0, 0, 0]; n[a] = k; if (k < 0) q.reverse(); this.poli(q.map(T), N(n));
      for (const u of S) { // smusso verso l'asse b
        const e = [0, 0, 0], q2 = []; for (const [x, v] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { const p = [0, 0, 0]; p[a] = k * (x ? h[a] - s : h[a]); p[b] = u * (x ? h[b] : h[b] - s); p[d] = v * (h[d] - s); q2.push(p); }
        e[a] = k * .707; e[b] = u * .707; if (k * u > 0) q2.reverse(); this.poli(q2.map(T), N(e));
      }
    }
  }
  /** Tubo lungo i punti pt; r = raggio o funzione(t 0..1) -> raggio; op.aperto: senza tappi. */
  tubo(pt, r, seg = 8, op = {}) {
    const n = pt.length; let su = Math.abs(V.n(V.sub(pt[1], pt[0]))[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const A = [];
    for (let i = 0; i < n; i++) { const t = V.n(V.sub(pt[Math.min(n - 1, i + 1)], pt[Math.max(0, i - 1)])); const u = V.n(V.x(su, t)), v = V.x(t, u); su = v; const q = typeof r === 'function' ? r(i / (n - 1)) : r; A.push({ u, v, q, t }); }
    const base = this.p.length / 3;
    for (let i = 0; i < n; i++) for (let k = 0; k <= seg; k++) { const a = k / seg * 6.28318, c = Math.cos(a), s = Math.sin(a), { u, v, q } = A[i], d = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; this.vert(V.add(pt[i], d, q), d); }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + 1, c = a + seg + 1, d = c + 1; this.tri(a, b, c); this.tri(b, d, c); }
    if (!op.aperto) for (const e of [0, n - 1]) { const nn = A[e].t.map(x => e ? x : -x), o = this.vert(pt[e], nn), r0 = []; for (let k = 0; k <= seg; k++) { const a = k / seg * 6.28318, c = Math.cos(a), s = Math.sin(a), { u, v, q } = A[e]; r0.push(this.vert(V.add(pt[e], [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s], q), nn)); } for (let k = 0; k < seg; k++) e ? this.tri(o, r0[k], r0[k + 1]) : this.tri(o, r0[k + 1], r0[k]); }
  }
  /** Tornio: prof = [[raggio, quota], ...] attorno a "asse" (versore) con centro c. Percorrendo il profilo dal fondo (quota bassa) alla cima la faccia guarda fuori. */
  tornio(prof, seg, c, asse) {
    const u = V.n(Math.abs(asse[1]) > .9 ? V.x(asse, [1, 0, 0]) : V.x([0, 1, 0], asse)), v = V.x(asse, u);
    this.griglia((i, j) => { const a = i / seg * 6.28318, [r, h] = prof[j], q = [u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)]; return V.add(V.add(c, q, r), asse, h); }, seg, prof.length - 1, { chiusa: true });
  }
  bullone(p, n, r = .011) { n = V.n(n); this.tornio([[r * 1.45, 0], [r * 1.45, r * .25], [r, r * .3], [r * .92, r * .9], [r * .5, r * 1.1], [0.0002, r * 1.12]], 6, p, n); }
  /** Fila di n bulloni o rivetti da a a b, con normale nn. */
  bulloni(a, b, n, nn, r = .010) { for (let k = 0; k < n; k++) this.bullone(V.mix(a, b, n > 1 ? k / (n - 1) : .5), nn, r); }

  // ---- pezzi pronti
  /** Piastra di lamiera ritagliata: contorno = [[u, v], ...] (anche concavo, senso antiorario visto da fuori), sp = spessore, messa nello spazio da o + u*U + v*W; la faccia guarda verso U x W. op.buchi = altri contorni. */
  piastra(contorno, sp, o, U, W, op = {}) {
    U = V.n(U); W = V.n(W); const N = V.n(V.x(U, W)), area = c => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), or = (c, g) => (area(c) > 0) === g ? c : [...c].reverse();
    const C = or(contorno, true), B = (op.buchi || []).map(b => or(b, false)), tutti = [C, ...B], P = (p, h) => V.add(V.add(V.add(o, U, p[0]), W, p[1]), N, h), v2 = c => c.map(p => new Vector2(p[0], p[1]));
    const T = ShapeUtils.triangulateShape(v2(C), B.map(v2)), piatti = tutti.flat(), s = Math.min(op.smusso ?? sp * .35, sp * .49);
    // bordo smussato: la faccia è appena più piccola del contorno
    const dentro = c => c.map((p, i) => { const a = c[(i - 1 + c.length) % c.length], b = c[(i + 1) % c.length], e = V.n([p[0] - a[0], p[1] - a[1], 0]), f = V.n([b[0] - p[0], b[1] - p[1], 0]), m = V.n([-(e[1] + f[1]), e[0] + f[0], 0]), k = Math.min(3, 1 / Math.max(.33, m[0] * -e[1] + m[1] * e[0])); return [p[0] + m[0] * s * k, p[1] + m[1] * s * k]; }), D = tutti.map(dentro).flat();
    void piatti; for (const g of [1, -1]) { const h = g > 0 ? sp / 2 : -sp / 2, id = D.map(p => this.vert(P(p, h), g > 0 ? N : N.map(x => -x))); for (const [a, b, c] of T) g > 0 ? this.tri(id[a], id[b], id[c]) : this.tri(id[a], id[c], id[b]); }
    for (const c of tutti) { const d = dentro(c); for (let i = 0; i < c.length; i++) { const j = (i + 1) % c.length, e = V.n(V.add(V.per(U, c[j][1] - c[i][1]), W, c[i][0] - c[j][0])), q = (a, b, k, l) => this.poli([P(a[i], k), P(a[j], k), P(b[j], l), P(b[i], l)], V.add(e, N, k === -l ? 0 : (k > 0 || l > 0) ? 1 : -1)); const h = sp / 2 - s; q(c, c, -h, h); q(c, d, h, sp / 2); q(d, c, -sp / 2, -h); } }
  }
  /** Spuntone saldato: p base, d direzione, r raggio, l lunghezza; op.lati: 4 = lama squadrata, 10 = cono */
  punta(p, d, r, l, op = {}) { const n = V.n(d), lati = op.lati ?? 9, b = op.flangia ?? 1.35; this.tornio([[.0003, -.004], [r * b, -.004], [r * b, r * .22], [r * 1.02, r * .34], [r * .74, l * .38], [r * .40, l * .72], [r * .07, l * .99], [.0002, l]], lati, p, n); }
  /** Cordone di saldatura lungo i punti */
  saldatura(pt, r = .006) { const m = morbida(pt, Math.max(2, Math.ceil(V.l(V.sub(pt[pt.length - 1], pt[0])) / (pt.length - 1) / (r * 2.2)))), em = this.mm, ec = this.col; this.mat([.24, .22, .20], .45, .9, .35, TIPO.FERRO); this.tubo(m, t => r * (.8 + .35 * Math.abs(Math.sin(t * m.length * 1.57))), 5); this.mm = em; this.col = ec; }
  /** Catena appesa lungo i punti: maglie vere, alternate. r = raggio del tondino, passo = lunghezza della maglia */
  catena(pt, r = .008, passo) {
    passo = passo ?? r * 7; const m = morbida(pt, 10), L = [0]; for (let i = 1; i < m.length; i++) L.push(L[i - 1] + V.l(V.sub(m[i], m[i - 1]))); const n = Math.max(1, Math.round(L[L.length - 1] / (passo * .74))), a = s => { let k = 1; while (k < m.length - 1 && L[k] < s) k++; return V.mix(m[k - 1], m[k], (s - L[k - 1]) / (L[k] - L[k - 1] || 1)); };
    for (let k = 0; k < n; k++) { const p = a((k + .5) / n * L[L.length - 1]), q = a(Math.min(1, (k + .9) / n) * L[L.length - 1]), R = versoY(V.sub(q, V.add(p, V.sub(q, p), -.6))), an = k % 2 ? 1.5708 : 0, w = passo * .30, h = passo * .5 - w, c = []; for (let j = 0; j <= 10; j++) { const b = j / 10 * 6.28318, x = Math.cos(b) * w, y = Math.sin(b) * w + Math.sign(Math.sin(b) || 1) * h; c.push(V.add(p, R([x * Math.cos(an), y, x * Math.sin(an)]))); } this.tubo(c, r, 5, { aperto: true }); }
  }
  /** Faro tondo: c centro della lente, d direzione, r raggio; op.guscio colore, op.griglia barre di protezione, op.staffa punto dove è fissato */
  faro(c, d, r, op = {}) {
    const n = V.n(d), e = this.mm, ec = this.col; if (op.guscio) this.vernice(op.guscio, .5); else this.ferro(.55, [.12, .11, .10]);
    this.tornio([[.0003, -r * 1.15], [r * .34, -r * 1.10], [r * .72, -r * .78], [r * .98, -r * .25], [r * 1.04, 0]], 18, c, n); this.cromo(.4); this.tornio([[r * 1.04, -r * .06], [r * 1.13, -r * .02], [r * 1.13, r * .10], [r * 1.02, r * .13], [r * .93, r * .05]], 22, c, n);
    this.mat([.36, .35, .31], .10, .55, 0, TIPO.FARO); this.tornio([[r * .95, r * .02], [r * .78, r * .12], [r * .48, r * .19], [r * .2, r * .22], [.0003, r * .225]], 20, c, n);
    if (op.griglia) { this.ferro(.6, [.10, .095, .09]); const R = versoY(n); for (let k = -1; k <= 1; k++) for (const g of [0, 1]) { const w = r * .55 * k, l = Math.sqrt(r * r * 1.1 - w * w), P = s => { const u = s * l, h = r * (.20 + .14 * (1 - s * s)); return V.add(c, R(g ? [u, h, w] : [w, h, u])); }; this.tubo([P(-1), P(-.5), P(0), P(.5), P(1)], r * .035, 5); } }
    if (op.staffa) { this.ferro(.6); this.tubo([V.add(c, n, -r * .55), op.staffa], r * .13, 6); } this.mm = e; this.col = ec;
  }
  /** Fusto di lamiera con nervature: c centro, asse versore, r raggio, l lunghezza (usa il materiale corrente) */
  fusto(c, asse, r, l) { const h = l / 2, k = r * .035; this.tornio([[.0003, -h + k], [r * .93, -h + k], [r * .95, -h - k * .4], [r * 1.02, -h], [r * 1.02, -h + k], [r * .975, -h + 2 * k], [r * .97, -h * .36], [r * 1.01, -h * .33], [r * 1.01, -h * .29], [r * .97, -h * .26], [r * .97, h * .26], [r * 1.01, h * .29], [r * 1.01, h * .33], [r * .97, h * .36], [r * .975, h - 2 * k], [r * 1.02, h - k], [r * 1.02, h], [r * .95, h + k * .4], [r * .93, h - k], [.0003, h - k]], 22, c, V.n(asse)); }
  /** Tanica da 20 litri: c centro, rot opzionale (alta lungo Y, larga lungo Z) */
  tanica(c, rot, col = [.26, .055, .030]) { this.con(c, rot, 1, () => { const e = this.mm, ec = this.col; this.vernice(col, .5, .55); this.scatola([0, 0, 0], [.080, .20, .165], .028); this.ambo(() => { for (const g of [1, -1]) this.tubo([[.081, -.13, -.11 * g], [.084, 0, 0], [.081, .13, .11 * g]], .009, 5); }); for (const z of [-.06, 0, .06]) this.tubo(morbida([[0, .195, z - .045], [0, .232, z - .03], [0, .232, z + .03], [0, .195, z + .045]].map(p => [z * .55, p[1], p[2] - z]), 4), .008, 5); this.gomma(.04); this.tornio([[.0003, 0], [.026, 0], [.028, .028], [.0003, .03]], 10, [0, .195, .125], [0, 1, 0]); this.mm = e; this.col = ec; }); }
  /** Bagliore attorno a una luce, da a a b (stesso punto: tondo). Lo fanno già tuboNeon, led e schermo. r non segue la scala di con(). op: forza, guizzo, fase, n (verso della faccia su cui sta la luce: da dietro l'alone non si vede) */
  alone(a, b, r, col, op = {}) { if (!ELETTRONICA) return; let n = op.n; if (n) { if (this.tr) n = this.tr.n(n); n = [n[0] * this.mx, n[1], n[2]]; } this.luci.push({ a: this.qui(a), b: this.qui(b), r, col, forza: op.forza ?? 1, guizzo: op.guizzo ?? 0, fase: op.fase ?? 0, n }); }
  /** Tubo al neon lungo i punti, con le due ghiere nere e il suo bagliore. op: r raggio, forza, guizzo (0 fisso, 1 quasi morto), fase, alone (raggio del bagliore, 0 = niente), seg */
  tuboNeon(pt, col, op = {}) {
    const e = this.mm, c = this.col, r = op.r ?? .012, g = op.guizzo ?? 0, f = op.fase ?? (Math.abs(pt[0][0] * 7.3 + pt[0][1] * 3.1 + pt[0][2] * 5.7) % 1), k = op.forza ?? 1, n = pt.length - 1; this.neon(col, k, g, f); this.tubo(pt, r, op.seg ?? 6); this.gomma(.02, .6); for (const [i, j] of [[0, 1], [n, n - 1]]) { const d = V.n(V.sub(pt[j], pt[i])); this.tubo([V.add(pt[i], d, -r * 1.6), V.add(pt[i], d, r * 2.2)], r * 1.7, 6); }
    const R = op.alone ?? r * 14; if (R) { const q = Math.max(1, Math.ceil(n / 4)); for (let i = 0; i < n; i += q) this.alone(pt[i], pt[Math.min(n, i + q)], R, col, { forza: k * .5, guizzo: g, fase: f }); } this.mm = e; this.col = c;
  }
  /** Fila di n LED da a a b sulla faccia che guarda nn. op: r mezza misura, forza, guizzo, fase, spenti: elenco di quelli morti, alone */
  led(a, b, n, nn, col, op = {}) {
    const e = this.mm, c = this.col, r = op.r ?? .010, N = V.n(nn), U = V.n(V.sub(b, a)), W = V.x(N, U), g = op.guizzo ?? 0, f = op.fase ?? (Math.abs(a[0] * 5.1 + a[1] * 7.7 + a[2] * 3.3) % 1), k = op.forza ?? 1; for (let i = 0; i < n; i++) { if ((op.spenti || []).includes(i)) this.gomma(.05, .4); else this.neon(col, k, g, f); const p = V.mix(a, b, n > 1 ? i / (n - 1) : .5); this.poli([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V.add(V.add(V.add(p, U, x * r), W, y * r), N, r * .4)), N); for (const [x, y, x1, y1, m] of [[-1, -1, 1, -1, [0, -1]], [1, -1, 1, 1, [1, 0]], [1, 1, -1, 1, [0, 1]], [-1, 1, -1, -1, [-1, 0]]]) this.poli([[x, y, 0], [x1, y1, 0], [x1, y1, .4], [x, y, .4]].map(([s, t, h]) => V.add(V.add(V.add(p, U, s * r), W, t * r), N, h * r)), V.add(V.per(U, m[0]), W, m[1])); }
    const R = op.alone ?? r * 11; if (R) this.alone(V.add(a, N, r), V.add(b, N, r), R, col, { forza: k * .42, guizzo: g, fase: f, n: N }); this.mm = e; this.col = c;
  }
  /** Schermo acceso: o angolo in basso a sinistra visto da davanti, U lato lungo e W lato alto (vettori interi, la faccia guarda verso U x W).
   *  scena: 'onda' | 'radar' | 'livelli' | 'frecce' (pannello LED da cantiere) | 'rotto'; tinta: 0 azzurro, .33 verde, .67 ambra, 1 rosa. Cornice e guscio dietro si fanno a parte */
  schermo(o, U, W, op = {}) { const e = this.mm, c = this.col, n = V.n(V.x(U, W)); if (!ELETTRONICA) { this.mat([.018, .020, .021], .16, 0, 0, TIPO.GOMMA); this.poli([o, V.add(o, U), V.add(V.add(o, U), W), V.add(o, W)], n); this.mm = e; this.col = c; return; } this.mm = [{ onda: 0, radar: .2, livelli: .4, frecce: .6, rotto: .8 }[op.scena || 'onda'], op.forza ?? 1, op.fase ?? 0, TIPO.SCHERMO]; const v = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { this.col = [a, b, op.tinta ?? 0]; return this.vert(V.add(V.add(o, U, a), W, b), n); }); this.tri(v[0], v[1], v[2]); this.tri(v[0], v[2], v[3]); this.mm = e; this.col = c;
    const T = op.tinta ?? 0, col = T < .17 ? [.10, .85, 1] : T < .5 ? [.16, 1, .28] : T < .84 ? [1, .46, .05] : [1, .10, .55], h = V.l(W) * .5, m = V.add(V.add(o, W, .5), n, .02), l = Math.max(0, V.l(U) / 2 - h * .6), u = V.n(U), k = V.add(m, U, .5); if (op.alone !== 0) this.alone(V.add(k, u, -l), V.add(k, u, l), op.alone ?? h * 2.1, col, { forza: (op.forza ?? 1) * .22, guizzo: .12, fase: op.fase ?? 0, n }); }
  /** Cavo o tubo di gomma che pende fra due punti */
  cavo(a, b, r = .010, cala = .08) { this.tubo(morbida([a, V.add(V.mix(a, b, .28), [0, -cala * .8, 0]), V.add(V.mix(a, b, .55), [0, -cala, 0]), V.add(V.mix(a, b, .8), [0, -cala * .65, 0]), b], 5), r, 6); }
  fine() { return { p: new Float32Array(this.p), n: new Float32Array(this.n), c: new Float32Array(this.c), m: new Float32Array(this.m), i: new Uint32Array(this.i), luci: this.luci }; }
}
