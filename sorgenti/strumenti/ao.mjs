// Ombre di contatto (AO) di un mezzo o di un luogo: quanto cielo vede ogni punto, con le ruote al loro posto e il terreno sotto.
// lontano: oltre questa distanza una parete non fa più ombra (2.2 m per i mezzi, di più per le costruzioni).
import * as T from 'three'; import { MeshBVH } from 'three-mesh-bvh'; import { caso } from '../src/rumore.js'; import { assiDi } from '../src/parametri.js';
export function calcolaAO(def, K = 96, suolo = true, lontano = 2.2) {
  const g = def.corpo(), n = g.p.length / 3, r = caso(5), P = Array.from(g.p), I = Array.from(g.i);
  if (def.P) assiDi(def.P).forEach((a, k) => { const q = def.ruote[Math.min(k, def.ruote.length - 1)](); for (const s of [1, -1]) { const b = P.length / 3; for (let i = 0; i < q.p.length; i += 3) P.push((q.p[i] + a.x) * s, q.p[i + 1] + a.r, q.p[i + 2] + a.z); for (const k of q.i) I.push(k + b); } });
  if (suolo) { const b = P.length / 3; const q = def.P ? 9 : 90; P.push(-q, 0, -q, -q, 0, q, q, 0, q, q, 0, -q); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); geo.setIndex(I); const bvh = new MeshBVH(geo), ray = new T.Ray(), out = new Uint8Array(n), N = new T.Vector3(), D = new T.Vector3();
  const luce = K => { let s = 0; for (let k = 0; k < K; k++) { const a = 6.28318 * r(), z = 2 * r() - 1, q = Math.sqrt(1 - z * z); D.set(q * Math.cos(a), q * Math.sin(a), z).add(N).normalize(); ray.origin.copy(O).addScaledVector(N, .006); ray.direction.copy(D); const h = bvh.raycastFirst(ray, T.DoubleSide, 0, lontano); s += h ? Math.min(1, h.distance / lontano) * .75 : 1; } return 255 * s / K; }, O = new T.Vector3(), normale = (i, j, t) => N.set(...[0, 1, 2].map(k => g.n[i * 3 + k] * (1 - t) + g.n[j * 3 + k] * t)).normalize();
  for (let i = 0; i < n; i++) { normale(i, i, 0); O.set(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); out[i] = luce(K); }
  // Le punte di tubi e travi infilate in un altro pezzo o sotto terra sarebbero nere, e scurirebbero tutto il tratto: prendono la luce che c'è dove il pezzo esce allo scoperto.
  const base = Uint8Array.from(out), meglio = new Float32Array(n); for (let q = 0; q < g.i.length; q += 3) for (let a = 0; a < 3; a++) for (const b of [1, 2]) { const i = g.i[q + a], j = g.i[q + (a + b) % 3]; if (base[i] > 45) continue; const L = Math.hypot(...[0, 1, 2].map(k => g.p[j * 3 + k] - g.p[i * 3 + k])); if (L < .35) continue;
    for (const t of [.06, .12, .2, .3, .42, .56]) { normale(i, j, t); O.set(...[0, 1, 2].map(k => g.p[i * 3 + k] * (1 - t) + g.p[j * 3 + k] * t)); const l = luce(K >> 1); if (l > 60) { meglio[i] = Math.max(meglio[i], Math.min(255, (l - t * Math.max(base[j], l * .8)) / (1 - t))); break; } } }
  for (let i = 0; i < n; i++) if (meglio[i] > out[i]) out[i] = meglio[i];
  return out;
}
