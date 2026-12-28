// Gli attori del filmato: mezzi, persone, bestie e fuochi. Ognuno sa mettersi a posto a un istante qualunque; quello che devono fare è scritto nel copione.
import * as T from 'three';
import { U } from '../luce.js';
import { MezzoGrafica, creaFiamme, creaAloni } from '../mezzo_grafica.js';
import { scegliVersione } from '../leggero.js';
import { postoDi } from '../pilota_grafica.js';
import { assiDi } from '../parametri.js';
import { MostriGrafica } from '../mostri/grafica.js';
import { BESTIE } from '../mostri/tutti.js';
import { ONDE } from '../suolo_grafica.js';
import { ArmiGrafica } from '../armi/grafica.js';
import { ARMI } from '../armi/elenco.js';
import { OGGETTI } from '../luoghi/tutti.js';
import { Ripresa } from './riprese.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, avv = a => Math.atan2(Math.sin(a), Math.cos(a));

/** Valore di una pista [[t, v], ...] all'istante t: curva morbida che passa per tutte le chiavi. v può essere un numero o un elenco. ferma: agli estremi arriva e parte da ferma. Due chiavi a meno di 3 centesimi: uno stacco */
export function curva(K, t, ferma) {
  const n = K.length; if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t >= K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], h = b - a, u = (t - a) / h, u2 = u * u, u3 = u2 * u, A = i && a - K[i - 1][0] > .03 ? K[i - 1] : null, B = i + 2 < n && K[i + 2][0] - b > .03 ? K[i + 2] : null; if (h < .03) return p;
  const uno = (p, q, o, r) => { const m = o === null ? ferma ? 0 : q - p : (q - o) / (b - A[0]) * h, k = r === null ? ferma ? 0 : q - p : (r - p) / (B[0] - a) * h; return (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * q + (u3 - u2) * k; };
  return Array.isArray(p) ? p.map((x, k) => uno(x, q[k], A && A[1][k], B && B[1][k])) : uno(p, q, A && A[1], B && B[1]);
}
/** Valore a scatti: l'ultima chiave già passata */
export const scatto = (K, t) => { let v = K[0][1]; for (const [a, x] of K) if (a <= t) v = x; return v; };
/** Un posto scritto rispetto a una guida registrata, { c: ciak, s: secondi del ciak, l: di lato (+ a sinistra), a: avanti, h: dal suolo }, diventa [x, z, h, rotta] */
export function dove(f, q) { if (Array.isArray(q) || !q || !q.c) return q; const K = f.ciak[q.c], R = new Ripresa(K, f.mezzi.ruggine.def, f.mezzi.ruggine.assi, f.g.terreno), p = R.dove(q.s), a = R.dove(Math.max(0, q.s - .2)), b = R.dove(q.s + .2), r = Math.atan2(b[0] - a[0], b[2] - a[2]), C = Math.cos(r), S = Math.sin(r), l = q.l || 0, d = q.a || 0; return [p[0] + l * C + d * S, p[2] - l * S + d * C, q.h || 0, r]; }

/** Un'auto: ferma, che ripete una guida registrata, o che si costruisce da sola */
export class Mezzo {
  constructor(f, d, def) { this.f = f; this.d = d; this.def = def; const m = this.g = new MezzoGrafica(def, f.g.tex, f.g.ombre[def.id] || null, f.g.scena); this.assi = assiDi(def.P); m.g.visible = false; this.posto = postoDi(def); this.fermo = new Ripresa({ n: 2, c: [], S: [] }, def, this.assi, f.g.terreno); }
  mostra(si) { this.g.g.visible = si; if (si && !(this.d && this.d.nasce)) MezzoGrafica.vivi.add(this.g); else MezzoGrafica.vivi.delete(this.g); }
  /** I pezzi arrivano in volo, dal più grande al più piccolo, ancora caldi di saldatura */
  costruibile() {
    if (this.nasce) return; const q = this.nasce = { value: 9 }, veste = (o, m) => { const g = o.geometry, V = g.userData.versioni, v = V ? V[0] : { da: 0, n: g.index.count }, I = g.index.array, N = g.attributes.position.count, A = new Float32Array(N).fill(-1), D = new Float32Array(N * 3), P = g.attributes.position.array; for (let k = v.da; k < v.da + v.n; k++) if (A[I[k]] < 0) A[I[k]] = (k - v.da) / v.n;
      const capo = new Int32Array(N).map((_, i) => i), tr = i => { while (capo[i] !== i) i = capo[i] = capo[capo[i]]; return i; }; for (let k = v.da; k < v.da + v.n; k += 3) { const a = tr(I[k]); capo[tr(I[k + 1])] = a; capo[tr(I[k + 2])] = a; } const S = new Map(); for (let i = 0; i < N; i++) { const c = tr(i); let s = S.get(c); if (!s) S.set(c, s = [0, 0, 0, 0, 2]); s[0] += P[i * 3]; s[1] += P[i * 3 + 1]; s[2] += P[i * 3 + 2]; s[3]++; if (A[i] >= 0) s[4] = Math.min(s[4], A[i]); }
      for (let i = 0; i < N; i++) { const s = S.get(tr(i)), x = s[0] / s[3], y = s[1] / s[3], z = s[2] / s[3], c = Math.sin(x * 31.7 + y * 17.3 + z * 23.1) * .5; A[i] = s[4]; D[i * 3] = x * 1.5 + Math.sign(x || c) * .5; D[i * 3 + 1] = .5 + y * .9 + c * .5; D[i * 3 + 2] = z * .55 + c; } g.setAttribute('aNato', new T.BufferAttribute(A, 1)); g.setAttribute('aVola', new T.BufferAttribute(D, 3)); g.setDrawRange(v.da, v.n); this.intera = () => { g.userData.v = -1; g.setDrawRange(v.da, v.n); }; void m; };
    const mat = this.g.matC, prima = mat.onBeforeCompile; mat.onBeforeCompile = s => { prima(s); s.uniforms.uNasce = q; s.vertexShader = 'attribute float aNato; attribute vec3 aVola; uniform float uNasce; varying float vCaldoN;\n' + s.vertexShader.replace('#include <project_vertex>', 'float eta = uNasce - aNato * .86, arriva = clamp(eta / .085, 0., 1.); arriva = 1. - (1. - arriva) * (1. - arriva) * (1. - arriva); transformed += aVola * (1. - arriva); vCaldoN = eta < 0. ? 0. : exp(-max(0., eta - .06) * 26.) * smoothstep(.03, .08, eta);\n#include <project_vertex>\nif (eta < 0.) gl_Position = vec4(0., 0., -2., 1.);'); s.fragmentShader = 'varying float vCaldoN;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += vec3(1.5, .30, .035) * vCaldoN * vCaldoN * (.35 + .65 * max(0., normalize(vNormal).z));\n#include <opaque_fragment>'); }; mat.customProgramCacheKey = () => 'filmNasce'; mat.needsUpdate = true;
    veste(this.g.corpo, 0); for (const z of this.g.pezzi) z.m.visible = false;
  }
  /** k: 0 niente, 1 finita */
  costruisci(k) {
    this.nasce.value = k; const g = this.g; this.intera(); for (const q of g.versioni) if (q !== g.corpo.geometry) scegliVersione(q, .002); const r = sm(.80, .97, k); g.corpo.castShadow = k > .5; const m = g.vetri; if (m) m.visible = k > .90; if (g.volante) g.volante.visible = k > .55; for (const z of g.pezzi) z.m.visible = k > .62; if (g.pan) g.pan.visible = k > .7; g.g.children.forEach(o => { if (o.isMesh && o !== g.corpo && o !== m && o !== g.volante && !g.pezzi.some(z => z.m === o)) o.visible = o === g.fiamme ? k >= 1 : k > .93; });
    g.ruote.forEach((o, i) => { const u = sm(.80 + i * .035, .90 + i * .03, k); o.p.visible = u > 0; o.p.position.x += o.lato * (1 - u) * 1.9; o.m.rotation.x = o.lato * (1 - u) * 5; }); void r;
  }
  quadro(t, dt) {
    const { d, f, g } = this, K = d.ciak && f.ciak[d.ciak]; let v, st; if (d !== this.era) { this.era = d; this.r = null; }
    if (K) { const r = this.r && this.r.K === K ? this.r : (this.r = new Ripresa(K, this.def, this.assi, f.g.terreno)); const T0 = this.tc(t); st = r.leggi(T0, dt); v = r.v; const q = dt ? Math.max(0, this.tc(t) - this.tc(t - dt)) / dt : 1; if (q < .95) { v.vel = v.vel.map(x => x * q); v.kmh *= q; v.ruote.forEach(o => { o.vScorr *= q; }); } }
    else { v = this.fermo.v; st = this.fermo.st; const [x, z, ro, y] = d.p, Y = (y ?? f.g.terreno.altezza(x, z)) + (d.su || 0), s = Math.sin(ro / 2), c = Math.cos(ro / 2), n = y === undefined ? f.g.terreno.normale(x, z) : [0, 1, 0]; const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...n)).multiply(new T.Quaternion(0, s, 0, c)); v.pos = st.pos = [x, Y, z]; v.quat = st.quat = q.toArray(); v.R[6] = Math.sin(ro); v.R[8] = Math.cos(ro); v.R[7] = 0; v.R[0] = Math.cos(ro); v.R[2] = -Math.sin(ro); v.R[4] = 1; v.ruote.forEach((o, i) => { st.lung[i] = o.attacco - o.r; o.cx = 1e6; o.aTerra = false; }); v.giri = 800; v.gasEff = 0; v.spento = !!d.spento; v.scoppio = 0; if (d.motore) { const a = curva(d.motore, t); v.giri = 780 + 3600 * Math.max(0, a); v.gasEff = Math.max(0, a); v.spento = a < 0; if (d.scoppi && dt) for (const s of d.scoppi) if (s > t - dt && s <= t) v.scoppio = 1; const q = v.spento ? 0 : .012 * Math.sin(t * 41) * (.3 + a); st.pos = [x, Y + q * .25, z]; } }
    this.v = v; this.st = st; g.aggiorna(st, dt, v); if (d.sporco !== undefined) { g.matC.u.uPolvere.value = d.sporco; } if (d.nasce) { this.costruibile(); this.costruisci(curva(d.nasce, t)); } else if (this.nasce && this.nasce.value !== 9) { this.costruisci(9); this.g.sospVive = -1; }
    const p = f.attori.get(d.guida); if (p) { const S = this.posto; if (p.g.g.parent !== g.g) { g.g.add(p.g.g); p.g.g.position.set(...S.r); p.g.g.rotation.set(0, 0, 0); p.g.seduto.value = 1; p.g.mosse.azzera(); p.g.m.castShadow = false; } p.g.g.visible = true; S.S.dt = dt || 1 / 60; if (S.S.volante) S.S.volante.giro = st.sterzo * 5.2; S.S.testa[0] += (lim(st.sterzo * 1.1, -.5, .5) - S.S.testa[0]) * Math.min(1, dt * 4); p.g.muovi(S.S); }
  }
  /** L'istante del ciak: tempo [[t, secondi del ciak], ...] per rallentare, altrimenti parte da 'dal' all'inizio dell'inquadratura */
  tc(t) { const d = this.d; return d.tempo ? curva(d.tempo, t) : (t - (d.da || 0)) * (d.ritmo || 1) + (d.dal || 0); }
  get pos() { return this.st ? this.st.pos : [this.d.p[0], 0, this.d.p[1]]; }
  /** Rotta di marcia, senza scossoni */
  rotta() { const R = this.v.R; if (this.d.ciak) { const r = this.r, t = this.tc(this.f.ts), a = r.dove(Math.max(0, t - .3)), b = r.dove(t + .3), h = Math.hypot(b[0] - a[0], b[2] - a[2]); if (h > 1.2) return Math.atan2(b[0] - a[0], b[2] - a[2]); } return Math.atan2(R[6], R[8]); }
  elimina() { this.g.elimina(); }
}

/** Una persona a piedi. via: [[t, [x, z]], ...] e, se deve guardare altrove, rot: [[t, rotta], ...]; testa: [[t, [gira, alza]], ...]; mani: [[t, [x, y, z]], ...] (dove tiene le mani, davanti a sé) */
export class Persona {
  constructor(f, d, g) { this.f = f; this.d = d; this.g = g; g.g.visible = false; }
  mostra(si) { this.g.g.visible = si; }
  quadro(t, dt) {
    const { d, f, g } = this, T0 = f.g.terreno, p = curva(d.via, t), h = 1 / 30, a = curva(d.via, t - h), b = curva(d.via, t + h), vx = (b[0] - a[0]) / (2 * h), vz = (b[1] - a[1]) / (2 * h), v = Math.hypot(vx, vz); if (g.g.parent !== f.g.scena || d !== this.era) { this.era = d; f.g.scena.add(g.g); g.seduto.value = 0; g.testa(true); g.mosse.azzera(); g.m.castShadow = true; this.r = undefined; } g.g.visible = true;
    let r = d.rot ? curva(d.rot, t) : this.r; if (v > .25 && !(d.rot && d.fisso)) r = Math.atan2(vx, vz); if (r === undefined) r = 0; const da = this.r === undefined || !dt ? r : this.r, k = dt ? 1 - Math.exp(-dt * (v > 2 ? 12 : 7)) : 1; this.r = da + avv(r - da) * k; const giro = dt ? lim(avv(this.r - da) / dt, -9, 9) : 0, s = Math.sin(this.r), c = Math.cos(this.r), alza = d.alza ? curva(d.alza, t) : 0, y = T0.altezza(p[0], p[1]) + alza; this.pos = [p[0], y, p[1]]; const av = vx * s + vz * c, te = d.testa ? curva(d.testa, t) : [0, 0], M = d.mani && curva(d.mani, t);
    const arma = Array.isArray(d.arma) ? scatto(d.arma, t) : d.arma, num = (k, v) => k === undefined ? v : Array.isArray(k) ? curva(k, t) : k; let sparo = 0; for (const q of d.sparo || []) if (t >= q && t < q + .3) sparo = 1 - (t - q) / .3;
    const S = { dt: Math.max(dt, .001), v: av, lato: vx * c - vz * s, giro, aTerra: alza < .03, vy: d.alza ? (curva(d.alza, t + h) - curva(d.alza, t - h)) / (2 * h) : 0, testa: te, suolo: (x, z) => lim(T0.suolo(p[0] + x * c + z * s, p[1] - x * s + z * c) - y, -.45, .45), arma: arma ? { id: arma === 'torcia' ? 'molotov' : arma, mira: num(d.mira, arma === 'torcia' ? 0 : 1), su: num(d.su, 0), giro: num(d.giroArma, 0), sparo } : null, ferito: num(d.ferito, 0) }; void M; this.arma = arma;
    const o = g.muovi(S); g.g.position.set(p[0], y, p[1]); g.g.rotation.set(0, this.r, 0); f.armi.inMano(this, arma); if (o && o.piede && dt && f.vivo) { T0.superficie(p[0], p[1], this.s || (this.s = [0, 0, 0, 0, 0])); f.g.eff.passo(p[0], y, p[1], this.r, o.piede === 'S' ? 1 : -1, this.s, Math.min(1, v / 5.5), true); f.suona('passo', this.s, Math.min(1, v / 5.5), false); }
  }
  elimina() { this.g.elimina(); }
}

/** Un fuoco: fiamme, alone e luce. forza: [[t, 0..1], ...]; mano: [x, y, z] = in cima a quello che la persona 'su' tiene in mano */
export class Fuoco {
  constructor(f, d) { this.f = f; this.d = d; const p = this.p = this.p0 = d.fisso ? d.p : [d.p[0], f.g.terreno.altezza(d.p[0], d.p[2]) + d.p[1], d.p[2]]; this.a = creaFiamme([{ p, d: [0, 1, 0], r: d.r || .3, l: d.l || 1.1, quando: 'gas' }]); this.b = creaAloni([{ a: [p[0], p[1] + .25 * (d.l || 1.1), p[2]], b: [p[0], p[1] + .6 * (d.l || 1.1), p[2]], r: (d.r || .3) * (d.alone || 5), col: [1, .42, .10], forza: .8, guizzo: .3 }]); this.c = this.b.geometry.attributes.aC.array.slice(); f.g.scena.add(this.a, this.b); this.mostra(false); }
  mostra(si) { this.a.visible = this.b.visible = si; }
  quadro(t) { const A = this.d.su && this.f.attori.get(this.d.su); if (A && A.pos) { const p = A.pos, r = A.rotta ? A.rotta() : A.r || 0, c = Math.cos(r), s = Math.sin(r), [x, y, z] = this.d.p; if (this.d.mano && A.g.mano) { this.a.position.set(...this.d.mano).applyMatrix4(A.g.mano('molotov')); this.a.position.set(this.a.position.x - this.p0[0], this.a.position.y - this.p0[1], this.a.position.z - this.p0[2]); } else this.a.position.set(p[0] + x * c + z * s - this.p0[0], p[1] + y - this.p0[1], p[2] - x * s + z * c - this.p0[2]); this.b.position.copy(this.a.position); this.p = this.p0.map((q, i) => q + this.a.position.getComponent(i)); } const k = this.k = this.d.forza ? lim(curva(this.d.forza, t), 0, 1.3) : 1; this.a.userData.uF.set(0, k, 0); this.b.geometry.attributes.aC.array.set(this.c.map((x, i) => i < 3 ? x * k : x)); this.b.geometry.attributes.aC.needsUpdate = true; if (k <= .001) this.a.visible = this.b.visible = false; }
  elimina() { for (const o of [this.a, this.b]) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }
}

/** Oggetti di scena (relitti, pompe, bidoni): si aggiungono alle copie che i posti disegnano già. via: [[t, [x, y, z, rotta, beccheggio, rollio]], ...] con y dal suolo */
export class Comparse {
  constructor(posti, terreno) { this.t = terreno; const nomi = Object.keys(OGGETTI).filter(n => terreno.oggetti.some(o => o.tipo === n)); this.G = {}; if (nomi.length === posti.gruppi.length) nomi.forEach((n, i) => { this.G[n] = posti.gruppi[i]; }); for (const n in this.G) this.G[n].V0 = this.G[n].V; }
  scena(L = []) { for (const n in this.G) this.G[n].V = this.G[n].V0; this.L = L.map((d, i) => { const G = this.G[d.tipo]; if (!G) return null; const o = { m: new T.Matrix4(), x: 0, z: 0, c: [...(d.col || [.95, .92, .88]), -1e3], d, i }; if (G.V === G.V0) G.V = [...G.V0]; G.V.unshift(o); if (G.V.length > G.V0.length + 0) G.V.length = G.V0.length; return o; }).filter(Boolean); }
  /** Preso fra le mascelle: da quell'istante segue la testa della bestia. morso: { chi, da, p: posto (metri dalla nuca: sinistra, su, verso il muso), r: come sta girato, in: secondi per arrivarci } */
  inBocca(o, t, f) { const q = o.d.morso, b = q && t >= q.da && f && f.attori.get(q.chi), M = b && b.bestia && b.bestia.testaM; if (!M) return; const A = new T.Matrix4().fromArray(M), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(); A.extractBasis(x, y, z); x.normalize(); y.normalize(); z.normalize(); const p = new T.Vector3().setFromMatrixPosition(A).addScaledVector(x, q.p[0]).addScaledVector(y, q.p[1]).addScaledVector(z, q.p[2]), Q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)).multiply(new T.Quaternion().setFromEuler(new T.Euler(q.r[0], q.r[1], q.r[2], 'YXZ'))), k = sm(0, 1, (t - q.da) / (q.in || .18)), p0 = new T.Vector3(), q0 = new T.Quaternion(), s0 = new T.Vector3(); o.m.decompose(p0, q0, s0); o.m.compose(p0.lerp(p, k), q0.slerp(Q, k), s0); o.x = p0.x; o.z = p0.z; }
  quadro(t, f) { const q = new T.Quaternion(), n = new T.Quaternion(), e = new T.Euler(), su = new T.Vector3(0, 1, 0), p = new T.Vector3(); for (const o of this.L || []) { const d = o.d, [x, y, z, r, b = 0, w = 0] = d.via ? curva(d.via, t) : d.p, N = this.t.normale(x, z); o.x = x; o.z = z; q.setFromEuler(e.set(b, r, w, 'YXZ')); if (!d.dritto) q.premultiply(n.setFromUnitVectors(su, p.set(...N))); const s = d.s || 1, via = d.a !== undefined && t > d.a || d.da !== undefined && t < d.da; o.m.compose(p.set(x, this.t.altezza(x, z) + y - (via ? 900 : 0), z), q, new T.Vector3(s, s, s)); this.inBocca(o, t, f); } }
  elimina() { for (const n in this.G) this.G[n].V = this.G[n].V0; }
}

const N = 32;
/** La spina di murena e Madre lungo un arco: s metri dalla sabbia, L lunghezza, u quanto è avanti la testa (0..1.6) */
export function spina(d, u) { const L = d.L, S = Math.sin(d.rotta), C = Math.cos(d.rotta), w = (d.largo || .62) * L, h = (d.alto || .30) * L, testa = u * L, o = new Float32Array(N * 3);
  const A = s => { if (d.arco === 'esce') return s < 0 ? [Math.sin(s * .4) * .2, s, 0] : [Math.sin(s / L * 5) * L * .035, L * .42 * Math.sin(Math.min(1.45, s / (L * .42))), L * .30 * (1 - Math.cos(Math.min(1.7, s / (L * .42))))]; const x = s / (w * 1.18); return s < 0 ? [0, s * .93, s * .36] : x > 1 ? [0, -(x - 1) * w, w + (x - 1) * w * .45] : [Math.sin(x * 3.1) * L * .02, 4 * h * x * (1 - x), w * x]; };
  for (let i = 0; i < N; i++) { const p = d.arco === 'onda' ? [0, 0, 0] : A(testa - i * L / (N - 1)); o[i * 3] = d.x + p[0] * C + p[2] * S; o[i * 3 + 1] = d.y + p[1]; o[i * 3 + 2] = d.z - p[0] * S + p[2] * C; } return o; }

// Una murena più grande di quelle del gioco (grande: 2.8): la posa lavora sulla spina rimpicciolita attorno alla testa e le matrici tornano a misura. Senza 'grande' non cambia niente
const _s = new Float32Array(96), _M = new Float32Array(16);
for (const n of ['murena', 'madre']) { const B = BESTIE[n], posa = B.posa; if (!posa || B.delFilm) continue; B.delFilm = true; B.posa = (b, t, terra, metti) => { const g = b.grande; if (!g || !b.spina) return posa(b, t, terra, metti); const S = b.spina, c = [S[0], S[1], S[2]]; for (let i = 0; i < 96; i++) _s[i] = c[i % 3] + (S[i] - c[i % 3]) / g; b.spina = _s; posa(b, t, terra, (nome, k, m) => { for (let i = 0; i < 16; i++) _M[i] = i % 4 === 3 ? m[i] : i < 12 ? m[i] * g : c[i - 12] + (m[i] - c[i - 12]) * g; if (nome === 'testa') b.testaM.set(_M); metti(nome, k, _M); }); b.spina = S; }; }

/** Le bestie finte, nel formato del contratto (BESTIE.md), mosse dal copione */
export class Bestie {
  constructor(f, forme) { this.f = f; this.finte = { attivi: [], eventi: [], finte: true /* la telecamera del gioco non le guarda */ }; const { scena, tex, eff, terreno } = f.g; this.mg = new MostriGrafica({ scena, tex, forme, eff, terreno }); this.n = 0; }
  async pronte() { for (let i = 0; i < 400 && !this.mg.parti; i++) await new Promise(r => setTimeout(r, 5)); }
  crea(d) { const f = this.f; if (d.via) d.via = d.via.map(([t, p]) => [t, dove(f, p).slice(0, 3)]); if (d.salti) d.salti = d.salti.map(q => q); const b = { id: 1e6 + ++this.n, tipo: d.bestia, x: 0, y: 0, z: 0, rotta: 0, vx: 0, vy: 0, vz: 0, su: [0, 1, 0], stato: 'insegue', t: 0, salute: 1, seme: d.seme ?? this.n * .37 % 1, notte: 1, passi: 0, alza: 1, apre: 0, colpo: 0, brucia: 0, spina: null, scocca: d.scocca || 'taxi', sabbia: 0, sfere: [], grande: d.grande || 0, testaM: new Float32Array(16), come: d.come, _cade: d.cade, d }; return b; }
  /** d.via: [[t, [x, z, dal suolo?] | { c, s, l, a, h }], ...]; d.stati: [[t, nome], ...]; d.piste: { alza, apre, brucia, sabbia, colpo, u, quota }; d.eventi: [[t, cosa, forza?, come?], ...]
      d.salti: [[da, quanto dura, quanto alto], ...]; d.tempo: [[t, istante], ...] per rallentarla; d.sopra: { chi, p: posto sull'auto, su: verso, r: rotta, a: fino a quando, v: velocità con cui vola via, nelle coordinate dell'auto } */
  passo(b, t, dt) {
    const d = b.d, T0 = this.f.g.terreno, prima = d.tempo ? curva(d.tempo, t - dt) : t - dt; if (d.tempo) t = curva(d.tempo, t); const D = Math.max(0, t - prima); let s = 'insegue', ts = d.da || 0; for (const [a, x] of d.stati || []) if (a <= t || a === d.stati[0][0]) { s = x; ts = Math.max(a, d.tempo ? -1e9 : d.da || 0); } b.stato = s; b.t = Math.max(0, t - ts);
    for (const k in d.piste || {}) if (k !== 'u' && k !== 'quota') b[k] = lim(curva(d.piste[k], t), 0, 1);
    if (d.sopra) this.sopra(b, t); else {
      const h = 1 / 30, alto = q => { let y = 0; for (const [a, dura, su] of d.salti || []) { const u = (q - a) / dura; if (u > 0 && u < 1) y = 4 * su * u * (1 - u); } return y; }, P = q => { const p = curva(d.via, q); return [p[0], T0.altezza(p[0], p[1]) + (p[2] || 0) + alto(q), p[1]]; }, p = P(t), a = P(t - h), c = P(t + h); b.vx = (c[0] - a[0]) / (2 * h); b.vy = (c[1] - a[1]) / (2 * h); b.vz = (c[2] - a[2]) / (2 * h); b.passi += Math.hypot(b.vx, b.vz) * D; b.x = p[0]; b.y = p[1]; b.z = p[2]; const v = Math.hypot(b.vx, b.vz), r = d.rot ? curva(d.rot, t) : v > .3 ? Math.atan2(b.vx, b.vz) : b.rotta; b.rotta = dt ? b.rotta + avv(r - b.rotta) * Math.min(1, D * 12) : r; b.su = T0.normale(b.x, b.z); if (alto(t) > .02 && s === 'insegue') b.stato = 'aria'; if (s === 'muore' && D === 0) { b._pv = 1; } }
    if (d.arco) { const L = d.L || (d.bestia === 'madre' ? 46 : 11); if (d.arco === 'nuota') b.spina = this.nuota(b, d, t, L); else { b.spina = spina({ ...d, L, x: b.x, y: T0.altezza(b.x, b.z), z: b.z, rotta: d.verso ?? b.rotta }, curva(d.piste.u, t)); b.x = b.spina[0]; b.y = b.spina[1]; b.z = b.spina[2]; const q = b.s0 || b.spina; if (D) { b.vx = (b.x - q[0]) / D; b.vy = (b.y - q[1]) / D; b.vz = (b.z - q[2]) / D; } b.s0 = b.spina; } }
    b.sfere = [{ x: b.x, y: b.y + .5, z: b.z, r: .5, parte: 'corpo' }]; if (D) for (const [q, cosa, forza = 1, come, giu = 0] of d.eventi || []) if (q > prima && q <= t) this.finte.eventi.push({ cosa, b, p: [b.x, b.y + giu, b.z], forza, come });
  }
  /** Nuota lungo la sua strada: ogni punto del corpo passa dove è passata la testa, a 'quota' metri dal suolo (la coda più giù) */
  nuota(b, d, t, L) { const T0 = this.f.g.terreno, o = new Float32Array(N * 3), q = curva(d.piste.quota, t), K = d.via, v0 = K.length > 1 ? [0, 1].map(i => (K[1][1][i] - K[0][1][i]) / (K[1][0] - K[0][0])) : [0, 1], P = s => s >= K[0][0] ? curva(K, s) : [0, 1].map(i => K[0][1][i] + v0[i] * (s - K[0][0])); let s = t, p = P(s), fatto = 0, i = 0; const metti = (x, z, m) => { const u = m / L; o[i * 3] = x; o[i * 3 + 1] = T0.altezza(x, z) + q - (d.coda ?? 1.5) * u * u * L * .12 + Math.sin(u * 9 - t * 2.2) * (d.onda || 0); o[i * 3 + 2] = z; i++; }; metti(p[0], p[1], 0); for (let k = 0; k < 4000 && i < N; k++) { const s1 = s - .02, a = P(s1), l = Math.hypot(a[0] - p[0], a[1] - p[1]) || .02; while (i < N && fatto + l >= i * L / (N - 1)) { const u = (i * L / (N - 1) - fatto) / l; metti(p[0] + (a[0] - p[0]) * u, p[1] + (a[1] - p[1]) * u, i * L / (N - 1)); } fatto += l; s = s1; p = a; } b.y = o[1]; return o; }
  /** Aggrappata alla carrozzeria, poi via */
  sopra(b, t) { const q = b.d.sopra, A = this.f.attori.get(q.chi), G = A && A.g.g, T0 = this.f.g.terreno; if (!G) return; G.updateMatrixWorld(); const v = new T.Vector3(); if (t < q.a) { v.set(...q.p).applyMatrix4(G.matrixWorld); b.x = v.x; b.y = v.y; b.z = v.z; v.set(...q.su).applyQuaternion(G.quaternion); b.su = v.toArray(); b.rotta = A.rotta() + (q.r || 0); [b.vx, b.vy, b.vz] = A.v.vel; b.via = null; return; }
    if (!b.via) { v.set(...q.v).applyQuaternion(G.quaternion); const w = A.v.vel; b.via = { p: [b.x, b.y, b.z], v: [v.x + w[0] * .8, v.y + 1, v.z + w[2] * .8], r: b.rotta }; if (!b.x) { v.set(...q.p).applyMatrix4(G.matrixWorld); b.via.p = v.toArray(); } } const u = t - q.a, V = b.via; b.x = V.p[0] + V.v[0] * u; b.z = V.p[2] + V.v[2] * u; b.y = Math.max(T0.altezza(b.x, b.z), V.p[1] + V.v[1] * u - 4.9 * u * u); [b.vx, , b.vz] = V.v; b.vy = V.v[1] - 9.8 * u; b.rotta = V.r + u * 9; b.su = [Math.sin(u * 8) * .7, Math.cos(u * 8), .3]; }
  quadro(t, dt, vive, cam, dett) {
    this.finte.attivi = vive; for (const b of vive) this.passo(b, t, dt); this.mg.aggiorna(dt, this.finte, cam, dett); this.finte.eventi.length = 0;
    // onda1: quanto è alta l'onda di sabbia rispetto a quella del gioco
    const w = vive.find(b => b.d.onda1), k = w ? w.d.onda1 : 1; if (k !== 1) for (const n of ['uOndaA', 'uOndaB']) for (const v of ONDE[n].value) { v.z *= k; v.w *= Math.sqrt(k); }
  }
  elimina() { this.finte.attivi = []; this.finte.eventi.length = 0; this.mg.aggiorna(.016, this.finte, this.f.g.cam, 1); this.mg.svuota(); for (const q of this.mg.tutte || []) { if (q.m) { q.m.removeFromParent(); q.m.dispose(); if (q.tx) q.tx.dispose(); } q.G.dispose(); if (q.pelle && q.mat) { q.mat.dispose(); q.ombraM.dispose(); } } }
}

/** Le armi del film: il balestrone sull'auto, la bottiglia e il cannello in mano, la torcia, i colpi in volo. Nel copione stanno in "tiri" */
export class Armeria {
  constructor(f, forme) { this.f = f; const { scena, tex, eff } = f.g; this.ag = new ArmiGrafica({ scena, tex, forme: null, eff, suono: null }); this.ag.prepara(forme); this.finte = { id: 'balestrone', def: ARMI.balestrone, mira: [0, 0, 0], eventi: [], colpi: [], fuochi: [], spara: false };
    const g = new T.Group(), M = (geo, c, r) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: c, roughness: r })); m.castShadow = true; m.material.onBeforeCompile = s => Object.assign(s.uniforms, U); g.add(m); return m; }; M(new T.CylinderGeometry(.016, .021, .62, 8).translate(0, .17, 0), 0x4a3422, .9); const s = new T.CylinderGeometry(.052, .036, .17, 9, 3), P = s.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + .16 * Math.sin(i * 5.3); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } s.computeVertexNormals(); M(s.translate(0, .52, 0), 0x17110d, 1); g.matrixAutoUpdate = false; g.visible = false; scena.add(this.torcia = g); }
  monta(mezzo) { this.ag.monta(mezzo.def, mezzo.g); this.y0 = this.ag.radice.position.y; }
  /** Chi ha in mano che cosa */
  inMano(chi, id) { const T1 = id === 'torcia'; if (T1) { this.torcia.visible = true; this.torcia.matrix.copy(chi.g.mano('molotov')); this.torcia.matrixWorldNeedsUpdate = true; } else if (this.tT === chi) this.torcia.visible = false; this.tT = T1 ? chi : this.tT === chi ? null : this.tT; const v = !id || T1 ? null : id, k = v ? v : null; if (this.di === chi && !k) { this.ag.aMano(null, chi.g); this.di = null; this.id = null; } else if (k && (this.di !== chi || this.id !== k)) { this.ag.aMano(k, chi.g); this.di = chi; this.id = k; this.ag.sp = 9; } }
  entra(s) { this.s = s; if (this.di) this.ag.aMano(null, this.di.g); this.di = this.id = this.tT = null; this.torcia.visible = false; this.ag.svuotaColpi = 0; for (const o of this.ag.piantati) o.t = 99; for (const q of s.tiri || []) { q.p0 = null; } this.finte.fuochi.length = 0; }
  /** tiri: [{ t, id: arma, a: [x, z, dal suolo] | { c, s, l, a, h }, v: m/s oppure dura: secondi, alto: quanto s'inarca, botto }] */
  quadro(t, dt, cam, dett) {
    const F = this.finte, f = this.f, s = this.s, ag = this.ag, T0 = f.g.terreno, io = f.attori.get('ruggine'), arma = io && io.c && io.d.arma; F.colpi.length = 0; F.fuochi.length = 0; if (ag.radice) { ag.radice.visible = arma === undefined || arma === true || t > arma; const u = typeof arma === 'number' ? lim((t - arma) / .16, 0, 1) : 1; ag.radice.position.y = this.y0 + .8 * (1 - u * u); }
    let mira = null, primo = null; for (const q of s.tiri || []) {
      if (!q.A) { const [x, z, h] = dove(f, q.a); q.A = [x, T0.altezza(x, z) + (h || 0), z]; } if (!mira || t > q.t - .3) mira = q.A; primo ||= q; if (t < q.t) continue; const mano = q.id === 'molotov', lascia = q.t + (mano ? .15 : 0); if (dt && t - dt < q.t && f.vivo !== undefined) { ag.sp = 0; if (!mano) { ag.rin = 1; F.eventi.push({ cosa: 'sparo', arma: q.id, da: ag.bocca(), a: q.A }); } }
      if (t < lascia) continue; if (!q.p0) q.p0 = [...(mano && this.di ? new T.Vector3(0, .05, 0).applyMatrix4(this.di.g.mano('molotov')).toArray() : ag.bocca())]; const L = Math.hypot(...q.A.map((x, i) => x - q.p0[i])), dura = q.dura || L / (q.v || 95), u = (t - lascia) / dura, H = q.alto || 0, P = u => q.p0.map((x, i) => x + (q.A[i] - x) * u + (i === 1 ? 4 * H * u * (1 - u) : 0)); if (u < 1) { const p = P(u), p1 = P(u + .01); F.colpi.push({ arma: q.id, p, v: p.map((x, i) => (p1[i] - x) / .01 / dura), t: t - lascia }); }
      const arriva = lascia + dura; if (dt && t >= arriva && t - dt < arriva && q.botto) { const E = f.g.eff, [x, y, z] = q.A; for (let i = 0; i < 34; i++) E.fuoco(x + (Math.random() - .5) * 1.7, y - .7 + Math.random() * .9, z + (Math.random() - .5) * 1.7, .8, .9); E.luce(x, y + 1, z, 26, 26, .5); E.scintille(q.A, [0, 1, 0], 14); E.ma.nuova(x, z, 2.4, 0, .85); } else if (dt && t >= arriva && t - dt < arriva) F.eventi.push({ cosa: 'colpo', arma: q.id, da: q.p0, a: q.A, b: q.b ? { tipo: q.b } : null }); if (q.brucia && t >= arriva && t < arriva + q.brucia) F.fuochi.push([...q.A.map((x, i) => i === 1 ? T0.altezza(q.A[0], q.A[2]) : x), q.r || 2, .8]); }
    if (!mira && io && io.v) { const R = io.v.R, p = io.pos; mira = [p[0] + R[6] * 40, p[1] + 1, p[2] + R[8] * 40]; } if (mira) F.mira = mira; F.id = 'balestrone'; if (dt || F.colpi.length) ag.aggiorna(dt, F, cam, dett); else { ag.posaMano && ag.mano && ag.posaMano(); ag.st.o.visible = false; for (const c in ag.volano) ag.volano[c].visible = false; } F.eventi.length = 0;
  }
  nascondi() { this.torcia.visible = false; this.ag.st.o.visible = false; for (const c in this.ag.volano) this.ag.volano[c].visible = false; if (this.di) { this.ag.aMano(null, this.di.g); this.di = this.id = null; } }
  elimina() { this.nascondi(); this.ag.smonta(); this.ag.st.o.removeFromParent(); this.torcia.removeFromParent(); for (const c in this.ag.volano) this.ag.volano[c].removeFromParent(); for (const g of this.ag.G.values()) g.dispose(); }
}
