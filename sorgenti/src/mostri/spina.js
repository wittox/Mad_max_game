// La spina di chi nuota nella sabbia: dai 32 punti del motore (testa prima) a terne di assi lungo il corpo, col dorso in alto e senza torsioni a scatti. Niente three.js, niente memoria nuova a ogni quadro.
// Come: assi trasportati senza torsione dalla testa alla coda, poi un angolo di rollio per punto che vuole il dorso in alto quanto più il corpo è orizzontale e resta morbido fra vicini. L'angolo è un vettore (cos, sin): nessun salto a 180 gradi, e in verticale decidono i vicini.
const lim = (x, a, b) => x < a ? a : x > b ? b : x;
export class Spina {
  constructor(n = 32) { this.n = n; const f = k => new Float64Array(n * k); this.P = f(3); this.T = f(3); this.U = f(3); this.A = f(3); this.L = f(1); this.w = f(1); this.c = f(1); this.s = f(1); this.d = f(1); this.p = [0, 0, 0]; this.x = [1, 0, 0]; this.y = [0, 1, 0]; this.z = [0, 0, 1]; this.lunga = 1; }
  /** Legge la spina di b (se manca ne fa una dritta lunga L). agita = metri di serpeggio in più (stordita), fase = a che punto è l'onda, cede = 0..1 quanto si rovescia sul fianco (muore) */
  leggi(b, L, agita = 0, fase = 0, cede = 0) {
    const { n, P, T, U, A, w, c, s, d } = this, sp = b.spina, fx = Math.sin(b.rotta || 0), fz = Math.cos(b.rotta || 0);
    for (let i = 0; i < n; i++) { if (sp) for (let k = 0; k < 3; k++) P[i * 3 + k] = sp[i * 3 + k]; else { const q = i * L / (n - 1); P[i * 3] = b.x - fx * q; P[i * 3 + 1] = b.y; P[i * 3 + 2] = b.z - fz * q; } }
    const tang = () => { for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 3, e = Math.min(n - 1, i + 1) * 3; let x = P[a] - P[e], y = P[a + 1] - P[e + 1], z = P[a + 2] - P[e + 2], l = Math.hypot(x, y, z); if (l < 1e-6) { if (i) { x = T[i * 3 - 3]; y = T[i * 3 - 2]; z = T[i * 3 - 1]; } else { x = fx; y = 0; z = fz; } l = 1; } T[i * 3] = x / l; T[i * 3 + 1] = y / l; T[i * 3 + 2] = z / l; } };
    tang();
    if (agita) { for (let i = 0; i < n; i++) { const u = i / (n - 1), h = Math.hypot(T[i * 3], T[i * 3 + 2]) || 1, a = agita * (.35 + u) * Math.sin(u * 11 - fase), q = agita * .35 * Math.sin(u * 7 - fase * 1.7 + 1); P[i * 3] += T[i * 3 + 2] / h * a; P[i * 3 + 1] += q; P[i * 3 + 2] -= T[i * 3] / h * a; } tang(); }
    this.L[0] = 0; for (let i = 1; i < n; i++) this.L[i] = this.L[i - 1] + Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 1] - P[i * 3 - 2], P[i * 3 + 2] - P[i * 3 - 1]); this.lunga = Math.max(this.L[n - 1], .01); this.scala = this.lunga / L;
    let ux = -T[1] * T[0], uy = 1 - T[1] * T[1], uz = -T[1] * T[2]; if (uy < .01) { ux = 1 - T[0] * T[0]; uy = -T[0] * T[1]; uz = -T[0] * T[2]; }
    for (let i = 0; i < n; i++) { const j = i * 3, x = T[j], y = T[j + 1], z = T[j + 2], k = ux * x + uy * y + uz * z; ux -= k * x; uy -= k * y; uz -= k * z; const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; A[j] = ux; A[j + 1] = uy; A[j + 2] = uz;
      const vx = y * uz - z * uy, vy = z * ux - x * uz, vz = x * uy - y * ux, o = Math.max(0, 1 - y * y), g = -.05 * y, tx = g * fx, ty = 1, tz = g * fz; let cc = ux * tx + uy * ty + uz * tz, ss = vx * tx + vy * ty + vz * tz; const m = Math.hypot(cc, ss) || 1; w[i] = o + .003; c[i] = cc / m; s[i] = ss / m; if (cede) { const a = cede * (1.15 + .5 * Math.sin(i * .5 + (b.seme || 0) * 6)) * (((b.seme || 0) * 10 | 0) % 2 ? 1 : -1), C = Math.cos(a), S = Math.sin(a), q = c[i]; c[i] = q * C - s[i] * S; s[i] = q * S + s[i] * C; } }
    // sistema a tre diagonali: (w + vicini) z - vicini = w z0
    const K = 1.5; for (let i = 0; i < n; i++) { const a = i ? K : 0, e = i < n - 1 ? K : 0, D = w[i] + a + e - (i ? a * d[i - 1] : 0); d[i] = e / D; c[i] = (w[i] * c[i] + (i ? a * c[i - 1] : 0)) / D; s[i] = (w[i] * s[i] + (i ? a * s[i - 1] : 0)) / D; } for (let i = n - 2; i >= 0; i--) { c[i] += d[i] * c[i + 1]; s[i] += d[i] * s[i + 1]; }
    for (let i = 0; i < n; i++) { const j = i * 3, l = Math.hypot(c[i], s[i]), C = l > 1e-6 ? c[i] / l : 1, S = l > 1e-6 ? s[i] / l : 0, x = T[j], y = T[j + 1], z = T[j + 2], a = A[j], e = A[j + 1], g = A[j + 2]; U[j] = a * C + (y * g - z * e) * S; U[j + 1] = e * C + (z * a - x * g) * S; U[j + 2] = g * C + (x * e - y * a) * S; }
    return this;
  }
  /** Terna a q metri dalla punta del muso (misure della bestia distesa; oltre le estremità continua dritta): p posto, x sinistra, y dorso, z verso la testa */
  a(q) {
    const { n, P, T, U, L, p, x, y, z } = this, m = q * this.scala, v = lim(m, 0, this.lunga); let i = Math.min(n - 2, v / this.lunga * (n - 1) | 0); while (i > 0 && L[i] > v) i--; while (i < n - 2 && L[i + 1] < v) i++;
    const h = L[i + 1] - L[i], t = h > 1e-6 ? (v - L[i]) / h : 0, t2 = t * t, t3 = t2 * t, a = i * 3, b = a + 3, h0 = 2 * t3 - 3 * t2 + 1, h1 = 3 * t2 - 2 * t3, k0 = -(t3 - 2 * t2 + t) * h, k1 = -(t3 - t2) * h; let l = 0;
    for (let k = 0; k < 3; k++) { z[k] = T[a + k] * (1 - t) + T[b + k] * t; l += z[k] * z[k]; } l = Math.sqrt(l) || 1; let o = 0; for (let k = 0; k < 3; k++) { z[k] /= l; y[k] = U[a + k] * (1 - t) + U[b + k] * t; o += y[k] * z[k]; p[k] = h0 * P[a + k] + h1 * P[b + k] + k0 * T[a + k] + k1 * T[b + k]; }
    l = 0; for (let k = 0; k < 3; k++) { y[k] -= o * z[k]; l += y[k] * y[k]; p[k] += z[k] * (v - m); } l = Math.sqrt(l) || 1; y[0] /= l; y[1] /= l; y[2] /= l; x[0] = y[1] * z[2] - y[2] * z[1]; x[1] = y[2] * z[0] - y[0] * z[2]; x[2] = y[0] * z[1] - y[1] * z[0]; return this;
  }
}
