// Modelli più leggeri senza rifarli. I triangoli si riordinano per grandezza del pezzo a cui appartengono: prima le lamiere, per ultimi i bulloni.
// Così da lontano, o per l'ombra, basta fermarsi prima: stessi vertici, stessa memoria.
// Ancora più lontano i vertici della stessa celletta diventano uno solo: cambiano gli indici e basta. Tutte le versioni stanno in fila nello stesso elenco di indici.
export const MISURE = [2, 1, .5, .25, .12, .06, .03]; // metri: diagonale del pezzo più piccolo che si disegna, dal più leggero al più ricco
/** Riordina g.i e aggiunge g.tagli: quanti indici servono per i pezzi grandi almeno MISURE[k]. Le parti che si toccano in un vertice contano come un pezzo solo. */
export function riordina(g) {
  const P = g.p, I = g.i, n = P.length / 3, t = I.length / 3, su = new Int32Array(n); for (let i = 0; i < n; i++) su[i] = i;
  const capo = i => { while (su[i] !== i) i = su[i] = su[su[i]]; return i; }, unisci = (a, b) => { a = capo(a); b = capo(b); if (a !== b) su[a < b ? b : a] = a < b ? a : b; };
  // vertici doppi nello stesso punto (al millimetro): sono lo stesso spigolo
  const B = 1 << 17, testa = new Int32Array(B).fill(-1), poi = new Int32Array(n); for (let i = 0; i < n; i++) { const x = Math.round(P[i * 3] * 1000), y = Math.round(P[i * 3 + 1] * 1000), z = Math.round(P[i * 3 + 2] * 1000), h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (B - 1); let j = testa[h], q = 0; for (; j >= 0 && q < 24; j = poi[j], q++) if (Math.abs(P[j * 3] - P[i * 3]) < .001 && Math.abs(P[j * 3 + 1] - P[i * 3 + 1]) < .001 && Math.abs(P[j * 3 + 2] - P[i * 3 + 2]) < .001) { unisci(i, j); break; } poi[i] = testa[h]; testa[h] = i; }
  for (let k = 0; k < I.length; k += 3) { unisci(I[k], I[k + 1]); unisci(I[k], I[k + 2]); }
  const A = new Float32Array(n * 6); for (let i = 0; i < n; i++) A.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], i * 6);
  for (let k = 0; k < I.length; k++) { const v = I[k], c = capo(v) * 6; for (let a = 0; a < 3; a++) { const x = P[v * 3 + a]; if (x < A[c + a]) A[c + a] = x; if (x > A[c + 3 + a]) A[c + 3 + a] = x; } }
  const classe = new Uint8Array(t), quanti = new Uint32Array(MISURE.length + 1); for (let k = 0; k < t; k++) { const c = capo(I[k * 3]) * 6, d = Math.hypot(A[c + 3] - A[c], A[c + 4] - A[c + 1], A[c + 5] - A[c + 2]); let m = 0; while (m < MISURE.length && d < MISURE[m]) m++; classe[k] = m; quanti[m]++; }
  const da = new Uint32Array(MISURE.length + 1); for (let m = 1; m <= MISURE.length; m++) da[m] = da[m - 1] + quanti[m - 1]; const tagli = Array.from(MISURE, (_, m) => (da[m] + quanti[m]) * 3), o = new I.constructor(I.length); for (let k = 0; k < t; k++) { const d = da[classe[k]]++ * 3; o[d] = I[k * 3]; o[d + 1] = I[k * 3 + 1]; o[d + 2] = I[k * 3 + 2]; }
  const lungo = new Float32Array(n); for (let i = 0; i < n; i++) { const c = capo(i) * 6; su[i] = c / 6; lungo[i] = Math.hypot(A[c + 3] - A[c], A[c + 4] - A[c + 1], A[c + 5] - A[c + 2]); } g.i = o; g.tagli = tagli; g.pezzo = su; g.lungo = lungo; return g;
}

/** Indici della forma con un vertice solo per celletta di lato s (il più vicino al centro di ciò che c'è dentro), senza i pezzi più piccoli di MISURE[k]. ombra: non serve distinguere facce e materiali.
 *  cuci: elenco dove aggiungere vertici nuovi [preso da, posto di], così i bordi combaciano anche visti da vicino (non fra le due facce di una lamiera: starebbero una dentro l'altra). fili: i pezzi lunghi e sottili che sparirebbero restano interi */
export function sfoltisci(g, s, k, ombra, cuci, fili) {
  const P = g.p, N = g.n, M = g.m, n = P.length / 3, celle = new Map(), C = new Int32Array(n), S = [], fine = g.tagli ? g.tagli[k] : g.i.length;
  for (let i = 0; i < n; i++) { const a = i * 3, h = ((Math.floor(P[a] / s) + 8192) * 16384 + Math.floor(P[a + 1] / s) + 8192) * 16384 + Math.floor(P[a + 2] / s) + 8192; let c = celle.get(h); if (c === undefined) { celle.set(h, c = S.length); S.push([0, 0, 0, 0, 1e9, 0]); } C[i] = c; const q = S[c]; q[0] += P[a]; q[1] += P[a + 1]; q[2] += P[a + 2]; q[3]++; }
  for (const q of S) { q[0] /= q[3]; q[1] /= q[3]; q[2] /= q[3]; } const d2 = (i, x, y, z) => (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2;
  for (let i = 0; i < n; i++) { const q = S[C[i]], d = d2(i, q[0], q[1], q[2]); if (d < q[4]) { q[4] = d; q[5] = i; } }
  const capi = new Map(), G = new Float64Array(n); for (let i = 0; i < n; i++) { let f = 0; if (!ombra) { const x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2], a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); f = (a > b && a > c ? x > 0 ? 0 : 1 : b > c ? y > 0 ? 2 : 3 : z > 0 ? 4 : 5) * 40 + Math.min(39, Math.round(M[i * 4 + 3] * 4)); } const h = G[i] = C[i] * 256 + f, v = S[C[i]][5], d = d2(i, P[v * 3], P[v * 3 + 1], P[v * 3 + 2]), q = capi.get(h); if (!q) capi.set(h, [i, d]); else if (d < q[1]) { q[0] = i; q[1] = d; } }
  if (cuci) for (const q of capi.values()) { const v = S[C[q[0]]][5]; if (q[1] > 1e-8 && N[v * 3] * N[q[0] * 3] + N[v * 3 + 1] * N[q[0] * 3 + 1] + N[v * 3 + 2] * N[q[0] * 3 + 2] > -.3) { cuci.push(q[0], v); q[0] = n + cuci.length / 2 - 1; } }
  let interi = null; if (fili) { const T = new Map(); for (let t = 0; t < fine; t += 3) { const p = g.pezzo[g.i[t]], a = C[g.i[t]], b = C[g.i[t + 1]], c = C[g.i[t + 2]]; let q = T.get(p); if (!q) T.set(p, q = [0, 0]); q[0]++; if (a !== b && b !== c && a !== c) q[1]++; } interi = new Set(); for (const [p, q] of T) if (q[1] < q[0] * .5 && q[0] < 400 && g.lungo[p] > s * 14) interi.add(p); }
  const o = [], visti = new Set(), nc = S.length; for (let t = 0; t < fine; t += 3) { if (interi && interi.has(g.pezzo[g.i[t]])) { o.push(g.i[t], g.i[t + 1], g.i[t + 2]); continue; } const i = g.i[t], j = g.i[t + 1], l = g.i[t + 2], a = C[i], b = C[j], c = C[l]; if (a === b || b === c || a === c) continue;
    let h; if (ombra) { const x = Math.min(a, b, c), z = Math.max(a, b, c); h = (x * nc + a + b + c - x - z) * nc + z; } else h = a < b && a < c ? (a * nc + b) * nc + c : b < c ? (b * nc + c) * nc + a : (c * nc + a) * nc + b; if (visti.has(h)) continue; visti.add(h); o.push(capi.get(G[i])[0], capi.get(G[j])[0], capi.get(G[l])[0]); }
  return o;
}

// Versioni di una forma: e = quanto sbaglia (metri). Un errore grande come un punto dello schermo non si vede. k = indice in MISURE: pezzi più piccoli tolti; s = lato della celletta (niente: solo pezzi tolti)
const RICETTE = { mezzo: { vedi: [[.008, 6], [.011, 6, .02, true], [.015, 6, .03, true], [.05, 5, .06], [.12, 4, .12], [.25, 3, .25]], ombra: [4, .08] }, luogo: { vedi: [[.04, 5], [.08, 4], [.12, 4, .12], [.25, 3, .25], [.5, 2, .5], [1, 1, 1], [2, 1, 2]], ombra: [2, .20] }, oggetto: { vedi: [[.04, 5], [.08, 4], [.12, 4, .12], [.25, 3, .25], [.5, 2, .5]], ombra: [3, .12] } };
/** Prepara le versioni leggere: g.i le contiene tutte in fila, g.versioni = [{ e, da, n }] dalla più ricca alla più povera, g.versOmbra = { da, n } per le ombre, g.pieno = quanti indici ha la forma intera. g.base = quanti vertici aveva, g.da = da chi copiano la luce quelli aggiunti */
export function alleggerisci(g, tipo) {
  riordina(g); const R = RICETTE[tipo], X = [], n = g.pieno = g.i.length, V = g.versioni = [{ e: 0, da: 0, n }], L = []; let da = n;
  const metti = o => { L.push(o); da += o.length; return { da: da - o.length, n: o.length }; };
  for (const [e, k, s, cuci] of R.vedi) V.push({ e, ...(s ? metti(sfoltisci(g, s, k, false, cuci && X, s < (tipo === 'mezzo' ? .1 : .3))) : { da: 0, n: g.tagli[k] }) }); g.versOmbra = metti(sfoltisci(g, R.ombra[1], R.ombra[0], true));
  const o = new Uint32Array(da); o.set(g.i); let q = n; for (const l of L) { o.set(l, q); q += l.length; } g.i = o; delete g.pezzo; delete g.lungo;
  if (X.length) { const b = g.base = g.p.length / 3, m = X.length / 2, D = g.da = new Uint32Array(m); for (const [k, q] of [['p', 3], ['n', 3], ['c', 3], ['m', 4]]) { const A = g[k], B = new Float32Array((b + m) * q); B.set(A); for (let i = 0; i < m; i++) { const v = X[i * 2 + (k === 'p' ? 1 : 0)] * q; for (let j = 0; j < q; j++) B[(b + i) * q + j] = A[v + j]; } g[k] = B; } for (let i = 0; i < m; i++) D[i] = X[i * 2]; }
  return g;
}
/** Sceglie la versione da disegnare: errore = quanti metri si possono sbagliare senza che si veda. geo: BufferGeometry fatta da geo() */
export function scegliVersione(geo, errore) { const V = geo.userData.versioni; if (!V) return; let k = V.length - 1; while (k && V[k].e > errore) k--; if (geo.userData.v === k) return; geo.userData.v = k; geo.setDrawRange(V[k].da, V[k].n); }
/** Nella mappa delle ombre la forma usa la sua versione leggera. L: quante copie contano (solo per gli oggetti ripetuti, le più vicine sono le prime) */
export function ombraLeggera(m, copie) {
  const o = m.geometry.userData.versOmbra, r = m.geometry.drawRange; if (!o && !copie) return m; let a = 0, b = 0, c = 0;
  m.onBeforeShadow = () => { a = r.start; b = r.count; if (o) { r.start = o.da; r.count = o.n; } if (copie) { c = m.count; m.count = Math.min(c, copie()); } }; m.onAfterShadow = () => { r.start = a; r.count = b; if (copie) m.count = c; }; return m;
}
/** Punti dello schermo per metro a un metro di distanza, divisi per quanti punti si possono sbagliare: distanza / nitido() = errore ammesso */
export const nitido = (fov, alto, dett) => Math.min(1000, Math.max(280, alto)) / (2 * Math.tan(fov * .008727)) / (dett < .6 ? 1.6 : 1);
