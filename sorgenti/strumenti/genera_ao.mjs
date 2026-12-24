// Ombre di contatto (AO) dell'auto, calcolate una volta e salvate in dati/ao.bin
import * as T from 'three'; import { MeshBVH } from 'three-mesh-bvh'; import { writeFileSync } from 'fs';
import { creaAuto, creaRuota } from '../src/modello_auto.js'; import { caso } from '../src/rumore.js';
const g = creaAuto(), n = g.p.length / 3, r = caso(5), P = [...g.p], I = [...g.i];
for (const [z, w, x] of [[1.42, 0, .775], [1.42, 0, -.775], [-1.42, 1, .785], [-1.42, 1, -.785]]) { const q = creaRuota(!!w), b = P.length / 3; for (let i = 0; i < q.p.length; i += 3) P.push(q.p[i] * Math.sign(x) + x, q.p[i + 1] + .345, q.p[i + 2] + z); for (const k of q.i) I.push(k + b); }
{ const b = P.length / 3; P.push(-6, 0, -6, -6, 0, 6, 6, 0, 6, 6, 0, -6); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); geo.setIndex(I); const bvh = new MeshBVH(geo), ray = new T.Ray(), out = new Uint8Array(n), K = 96, N = new T.Vector3(), D = new T.Vector3();
for (let i = 0; i < n; i++) { N.set(g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]).normalize(); let s = 0; for (let k = 0; k < K; k++) { const a = 6.28318 * r(), z = 2 * r() - 1, q = Math.sqrt(1 - z * z); D.set(q * Math.cos(a), q * Math.sin(a), z).add(N).normalize(); ray.origin.set(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]).addScaledVector(N, .006); ray.direction.copy(D); const h = bvh.raycastFirst(ray, T.DoubleSide, 0, 2.2); s += h ? Math.min(1, h.distance / 2.2) * .75 : 1; } out[i] = 255 * s / K; }
writeFileSync(new URL('../dati/ao.bin', import.meta.url), out); console.log('AO', n, 'vertici, media', (out.reduce((a, b) => a + b) / n / 255).toFixed(2));
