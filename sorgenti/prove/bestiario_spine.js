// Spine finte per fotografare murene e madre senza il motore: 32 punti dalla testa alla coda, a distanza uguale lungo un percorso. u dice a che punto è (0..1)
const N = 32, mix = (a, b, t) => a + (b - a) * t;
const PERCORSI = { // funzioni di s (metri lungo il percorso, 0 = dove la testa buca la sabbia), in misure di una bestia lunga L
  salto: (s, L) => { const w = L * .62, h = L * .30, x = s / (w * 1.18); if (s < 0) return [0, s * .93, s * .36]; if (x > 1) return [0, -(x - 1) * w * 1.0, w + (x - 1) * w * .45]; return [Math.sin(x * 3.1) * L * .02, 4 * h * x * (1 - x), w * x]; },
  esce: (s, L) => s < 0 ? [0, s, 0] : [Math.sin(s / L * 5) * L * .035, L * .42 * Math.sin(Math.min(1.45, s / (L * .42))), L * .30 * (1 - Math.cos(Math.min(1.7, s / (L * .42))))],
  nuota: (s, L) => [Math.sin(s / L * 9) * L * .055, -L * .010 + L * .020 * Math.sin(s / L * 14), s],
  dritta: (s, L) => [0, L * .05, s],
};
export function spinaDi(nome, u, L, b = {}) {
  const f = PERCORSI[nome] || PERCORSI.dritta, testa = nome === 'salto' ? mix(.05, 1.55, u) * L * .78 : nome === 'esce' ? mix(.08, .72, u) * L : u * L, o = new Float32Array(N * 3), S = Math.sin(b.rotta || 0), C = Math.cos(b.rotta || 0);
  for (let i = 0; i < N; i++) { const p = f(testa - i * L / (N - 1), L); o[i * 3] = (b.x || 0) + p[0] * C + p[2] * S; o[i * 3 + 1] = p[1]; o[i * 3 + 2] = (b.z || 0) - p[0] * S + p[2] * C; } return o;
}
