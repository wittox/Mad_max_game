// Le bestie che si vedono. Tutte le parti di pelle di un tipo stanno in una forma sola e ogni vertice sa a quale osso appartiene: le matrici viaggiano in una piccola immagine (una riga per bestia),
// così tutte le bestie di un tipo costano una chiamata sola, più una per ogni scocca di lamiera diversa. Più tutto ciò che fanno alla sabbia:
// l'onda che corre sopra chi ci nuota sotto (vedi ONDE in suolo_grafica.js), polvere dei passi, sabbia che scivola via, schizzi.
import * as T from 'three';
import { geo, materialeLamiera } from '../mezzo_grafica.js';
import { scegliVersione, ombraLeggera, nitido } from '../leggero.js';
import { ONDE } from '../suolo_grafica.js';
import { materialePelle, perCopie } from './pelle.js';
import { BESTIE } from './tutti.js';
import { PASSO } from '../parametri.js';

const K = Math.random, lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), dolce = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// quante: posti pronti (crescono da soli); vede: fin dove si disegna; r: ingombro; ombra: fin dove fa ombra; fondo: di quanto affonda morendo
const TIPI = { paguro: { quante: 5, vede: 330, r: 3.2, ombra: 60, fondo: 2.1 }, pulce: { quante: 14, vede: 95, r: .8, ombra: 26, fondo: .5 }, nido: { quante: 4, vede: 150, r: 1.3, ombra: 34, fondo: .7 }, murena: { quante: 2, vede: 280, r: 11, ombra: 60, fondo: 1.1 }, madre: { quante: 1, vede: 1000, r: 46, ombra: 110, fondo: 4.2 } };
const ONDA = { murena: { h: .86, r: 2.5, passo: 4.4, sbuffi: 52 }, madre: { h: 2.5, r: 7.6, passo: 14, sbuffi: 70 } }, TR = 20; // l'onda: quanto alta, quanto larga, ogni quanto un capo della scia
const RENA = [.62, .44, .285], TERRA = [.34, .235, .15], FUMO = [.05, .045, .04], SU = [0, 1, 0], pt = [0, 0, 0], dv = [0, 0, 0];

export class MostriGrafica {
  /** forme: il risultato del lavoro 'bestie' della squadra, o la sua promessa, o niente (si danno dopo con prepara) */
  constructor({ scena, tex, forme, eff, terreno }) {
    this.scena = scena; this.eff = eff; this.t = terreno; this.tex = tex; this.ferro = perCopie(materialeLamiera(tex, 'luogo')); this.parti = null; this.mem = new Map(); this.tick = 0; this.lista = [];
    this.terra = (x, z) => terreno.suolo(x, z); this._f = new T.Frustum(); this._m = new T.Matrix4(); this._s = new T.Sphere(); this.colli = Array.from({ length: 4 }, () => ({ x: 0, z: 0, h: 0, r: 1, t: 9, d: 1 }));
    this.metti = (nome, k, m) => {
      const o = this._C.osso[nome]; if (o) { if (o.i >= o.n) return; const i = (this._C.i * this._C.ossa + o.da + o.i++) * 16, M = this._C.M; M.set(m, i); if (this._giu) M[i + 13] -= this._giu; return; } // pelle: conta da sé quante ne arrivano, k può anche saltare dei numeri
      const p = this._C.lamiera[nome + '/' + this._d] || this._C.lamiera[nome + '/']; if (!p) return; const i = p.i; if (!p.m || i >= p.cap) this.cresci(p); p.M.set(m, i * 16); if (this._giu) p.M[i * 16 + 13] -= this._giu; p.A.set(this._I, i * 4); p.i = i + 1; if (this._dist < p.vicino) p.vicino = this._dist; if (this._dist < this._O) p.om = i + 1; };
    this._I = [0, 0, 0, 0]; if (forme) Promise.resolve(forme).then(F => this.prepara(F)).catch(e => console.warn('bestie:', e));
  }
  /** Un tipo alla volta, lasciando respirare il gioco fra l'uno e l'altro */
  async prepara(F) {
    const parti = {}; this.tutte = []; for (const [tipo, def] of Object.entries(BESTIE)) if (F[tipo]) { parti[tipo] = this.fondi(tipo, def, F[tipo]); await new Promise(r => setTimeout(r, 0)); }
    // i programmi della scheda grafica nascono adesso e non quando arriva la prima bestia: una copia invisibile per materiale, per due quadri
    this.scalda = [Object.values(parti)[0], Object.values(parti).flatMap(C => Object.values(C.lamiera))[0]].filter(Boolean); for (const q of this.scalda) { if (!q.m) this.crea(q); q.m.count = 1; q.m.visible = q.m.castShadow = true; q.om = 1; } this.caldo = 3; this.parti = parti;
  }
  /** Mette insieme le parti di pelle (con le copie che servono a una bestia, versioni leggere comprese) */
  fondi(tipo, def, F) {
    const C = { pelle: true, osso: {}, lamiera: {}, ossa: 0, cap: TIPI[tipo].quante, n: 1, i: 0, om: 0, vicino: 1e9, m: null }, P = []; let nv = 0;
    for (const [n, p] of Object.entries(def.parti)) { if (p.lamiera) { for (const [d, f] of p.forme ? Object.entries(F[n]) : [['', F[n]]]) if (f) this.tutte.push(C.lamiera[n + '/' + d] = { G: geo(f, f.ao || null), mat: this.ferro, n: p.n, cap: p.n * 2, i: 0, om: 0, vicino: 1e9, m: null }); continue; } const f = p.forme ? Object.values(F[n])[0] : F[n]; if (!f) continue; C.osso[n] = { da: C.ossa, n: p.n, i: 0 }; P.push([f, p.n, C.ossa]); C.ossa += p.n; nv += f.p.length / 3 * p.n; }
    if (!P.length) return C; const g = { p: new Float32Array(nv * 3), n: new Float32Array(nv * 3), c: new Float32Array(nv * 3), m: new Float32Array(nv * 4) }, O = new Uint16Array(nv), A = new Uint8Array(nv).fill(200), nV = P[0][0].versioni.length, I = Array.from({ length: nV + 1 }, () => []); let v = 0;
    for (const [f, n, o] of P) { const q = f.p.length / 3; for (let k = 0; k < n; k++) { g.p.set(f.p, v * 3); g.n.set(f.n, v * 3); g.c.set(f.c, v * 3); g.m.set(f.m, v * 4); O.fill(o + k, v, v + q); if (f.ao && !f.da) A.set(f.ao, v); for (let l = 0; l <= nV; l++) { const V = l < nV ? f.versioni[l] : f.versOmbra, L = I[l]; for (let i = V.da; i < V.da + V.n; i++) L.push(f.i[i] + v); } v += q; } }
    let da = 0; const tot = I.reduce((a, l) => a + l.length, 0); g.i = nv > 65535 ? new Uint32Array(tot) : new Uint16Array(tot); const D = I.map(l => { g.i.set(l, da); da += l.length; return { da: da - l.length, n: l.length }; }); g.versOmbra = D.pop(); g.versioni = D.map((d, l) => ({ e: P[0][0].versioni[l].e, ...d })); g.pieno = D[0].n;
    C.G = geo(g, A); C.G.setAttribute('aOsso', new T.BufferAttribute(O, 1)); this.tutte.push(C); return C;
  }
  crea(q) {
    if (q.pelle) { q.M = new Float32Array(q.ossa * q.cap * 16); q.tx = new T.DataTexture(q.M, q.ossa * 4, q.cap, T.RGBAFormat, T.FloatType); q.tx.needsUpdate = true; if (!q.u) { q.u = { value: null }; const [mat, ombra] = this.materiali(q.u); q.mat = mat; q.ombraM = ombra; } q.u.value = q.tx; }
    const m = q.m = new T.InstancedMesh(q.G, q.mat, q.cap); if (q.pelle) { m.customDepthMaterial = q.ombraM; } else { q.M = m.instanceMatrix.array.fill(0); m.instanceMatrix.setUsage(T.DynamicDrawUsage); } q.a = new T.InstancedBufferAttribute(q.A = new Float32Array(q.cap * 4), 4).setUsage(T.DynamicDrawUsage); q.G.setAttribute('aIst', q.a); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.visible = false; ombraLeggera(m, () => q.om); this.scena.add(m);
  }
  /** La pelle e la sua ombra con le matrici prese dall'immagine u invece che dalle copie: stesso programma per tutti i tipi, cambia solo l'immagine */
  materiali(u) {
    const osso = (mat, chiave) => { const f = mat.onBeforeCompile, k = mat.customProgramCacheKey; mat.onBeforeCompile = (s, r) => { if (f) f.call(mat, s, r); s.uniforms.uOssa = u; for (const c of ['project_vertex', 'worldpos_vertex', 'defaultnormal_vertex', 'shadowmap_vertex']) s.vertexShader = s.vertexShader.replace(`#include <${c}>`, T.ShaderChunk[c]);
        s.vertexShader = s.vertexShader.replaceAll('instanceMatrix', 'ossoM').replace('#include <common>', '#include <common>\nattribute float aOsso; uniform highp sampler2D uOssa; mat4 ossoM;').replace('void main() {', 'void main() {\n int oX = int(aOsso + .5) * 4; ossoM = mat4(texelFetch(uOssa, ivec2(oX, gl_InstanceID), 0), texelFetch(uOssa, ivec2(oX + 1, gl_InstanceID), 0), texelFetch(uOssa, ivec2(oX + 2, gl_InstanceID), 0), texelFetch(uOssa, ivec2(oX + 3, gl_InstanceID), 0));'); }; mat.customProgramCacheKey = () => (chiave || k.call(mat)) + '_ossa'; return mat; };
    return [osso(materialePelle(this.tex)), osso(new T.MeshDepthMaterial({ side: T.DoubleSide }), 'ombra')];
  }
  cresci(q) { if (!q.m) { this.crea(q); return; } const M = q.M, A = q.A; this.scena.remove(q.m); q.m.dispose(); if (q.tx) q.tx.dispose(); q.cap = Math.ceil(q.cap * 1.6) + (q.pelle ? 1 : q.n); this.crea(q); q.M.set(M); q.A.set(A); }
  memoria(b) {
    let o = this.mem.get(b.id); if (o) return o; const v = Object.create(b); o = { b, v, spina: b.spina ? new Float32Array(96) : null, visto: 0, passi: b.passi || 0, sabbia: b.sabbia || 0, onda: 0, T: new Float32Array(TR * 2), n: 0, ac: 0, morto: 0, y0: 0, fuori: false, fuori2: false, lx: b.x, lz: b.z, R: b.rotta }; this.mem.set(b.id, o); return o;
  }
  /** k 0..1: a che punto siamo fra un passo di fisica e il prossimo */
  aggiorna(dt, mostri, cam, dett = 1, k = 1) {
    const t = this.tick++, L = this.lista, c = cam.position, lontano = dett < .6 ? .7 : 1; L.length = 0; for (const b of mostri.attivi) { const o = this.memoria(b); o.visto = t; o.d = Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z); L.push(o); } L.sort((a, b) => a.d - b.d);
    if (this.mem.size > L.length) for (const [id, o] of this.mem) if (o.visto !== t) this.mem.delete(id);
    this.tel = mostri.finte ? null : cam.userData.tel; if (dt) for (const e of mostri.eventi) this.evento(e); if (dt && this.tel) this.davanti(L, cam);
    if (this.parti) {
      for (const q of this.tutte) { q.i = q.om = 0; q.vicino = 1e9; } if (this.caldo && --this.caldo === 0) for (const q of this.scalda) q.m.visible = false;
      this._m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this._f.setFromProjectionMatrix(this._m); const N = nitido(cam.fov, innerHeight, dett) / (dett < .6 ? 2.2 : 1), poco = dett < .6 ? .055 : 0, h = (k - 1) * PASSO;
      for (const o of L) {
        const b = o.b, Z = TIPI[b.tipo], C = this.parti[b.tipo]; if (!Z || !C || o.d > Z.vede * lontano + Z.r) continue; this._s.center.set(b.x, b.y, b.z); this._s.radius = Z.r * 1.15; if (o.d > Z.r + 14 && !this._f.intersectsSphere(this._s)) continue; if (b.stato === 'sotto' && b.spina && !(b.alza > .02)) { if (this.sepolta(b)) continue; }
        const v = o.v; v.x = b.x + b.vx * h; v.y = b.y + b.vy * h; v.z = b.z + b.vz * h; if (b.spina) this.spina(o, b, h);
        let giu = 0, S = b.sabbia || 0; if (b.stato === 'muore') { const s = b.t / 2.5; S = Math.max(S, dolce(.25, .9, s) * .95); giu = Math.max(0, Z.fondo * dolce(.42, 1, s) - Math.max(0, o.y0 - (b.y - this.t.altezza(b.x, b.z)))); }
        const I = this._I; I[0] = b.colpo || 0; I[1] = b.brucia || 0; I[2] = S; I[3] = b.seme || 0; this._giu = giu; this._C = C; this._d = b.scocca || ''; this._dist = Math.max(0, b.spina ? this.lontana(b.spina, c) - Z.r * .06 : o.d - Z.r); this._O = Z.ombra * (dett < .6 ? .14 : 1); if (C.G) { if (!C.m || C.i >= C.cap) this.cresci(C); for (const n in C.osso) C.osso[n].i = 0; C.M.fill(0, C.i * C.ossa * 16, (C.i + 1) * C.ossa * 16); C.A.set(I, C.i * 4); if (this._dist < C.vicino) C.vicino = this._dist; if (this._dist < this._O) C.om = C.i + 1; } BESTIE[b.tipo].posa(v, b.t, this.terra, this.metti); if (C.G) C.i++;
      }
      for (const q of this.tutte) { const m = q.m; if (!m || this.caldo && this.scalda.includes(q)) continue; m.visible = q.i > 0; if (!q.i) continue; m.count = q.i; m.castShadow = q.om > 0; if (q.pelle) q.tx.needsUpdate = true; else { const a = m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, q.i * 16); a.needsUpdate = true; } q.a.clearUpdateRanges(); q.a.addUpdateRange(0, q.i * 4); q.a.needsUpdate = true; scegliVersione(q.G, Math.max(poco, q.vicino / N)); }
    }
    if (dt) for (const o of L) this.segue(o, dt); this.onde(L, dt);
  }
  /** Distanza dal punto più vicino del corpo */
  lontana(s, c) { let m = 1e9; for (let i = 0; i < 96; i += 9) m = Math.min(m, (s[i] - c.x) ** 2 + (s[i + 1] - c.y) ** 2 + (s[i + 2] - c.z) ** 2); return Math.sqrt(m); }
  /** Tutta sotto terra? Allora non c'è niente da disegnare */
  sepolta(b) { const s = b.spina, r = b.tipo === 'madre' ? 4.8 : .6; for (let i = 0; i < 32; i += 3) if (s[i * 3 + 1] + r > this.t.altezza(s[i * 3], s[i * 3 + 2])) return false; return true; }
  /** Fra un passo e l'altro il corpo scivola lungo sé stesso: ogni punto verso quello che lo segue */
  spina(o, b, h) {
    const A = b.spina, B = o.spina || (o.spina = new Float32Array(96)), v = Math.hypot(b.vx, b.vy, b.vz) * -h; o.v.spina = B; if (v < 1e-4 || b.stato === 'muore') { B.set(A); return; }
    for (let i = 0; i < 32; i++) { const j = i * 3, u = i < 31 ? j + 3 : j, w = i < 31 ? j : j - 3, dx = A[u] - A[w], dy = A[u + 1] - A[w + 1], dz = A[u + 2] - A[w + 2], q = v / (Math.hypot(dx, dy, dz) || 1); B[j] = A[j] + dx * q; B[j + 1] = A[j + 1] + dy * q; B[j + 2] = A[j + 2] + dz * q; }
  }
  evento(e) {
    const E = this.eff, b = e.b, f = e.forza ?? .5, tipo = b && b.tipo, p = e.p || (b ? (pt[0] = b.x, pt[1] = b.y, pt[2] = b.z, pt) : null); if (!p) return; const gr = tipo === 'madre' ? 5.2 : tipo === 'murena' ? 1.7 : tipo === 'paguro' ? 1.9 : tipo === 'nido' ? .9 : .35;
    if (e.come === 'sabbia' && e.dir) { const r = tipo === 'madre' ? 1.6 : .6; for (let i = 26 * (.4 + .6 * E.q) | 0; i > 0; i--) { const v = 9 + K() * 22; E.p.metti(i % 3 ? 0 : 4, p[0], p[1] + r * .5, p[2], e.dir[0] * v + (K() - .5) * 4, e.dir[1] * v + K() * 4, e.dir[2] * v + (K() - .5) * 4, 1 + K() * 1.2, i % 3 ? r * .4 : .05, i % 3 ? r * (1.4 + K() * 1.6) : .03, i % 3 ? .7 : 1, RENA, i % 3 ? 1.1 : .2, i % 3 ? 1.5 : 9.8, i % 3 ? undefined : this.t.altezza(p[0], p[2])); } return; } // la madre sputa sabbia
    if (e.cosa === 'sveglio') { if (tipo === 'paguro') E.sabbia(p, 2.1, .35); }
    else if (e.cosa === 'esce') { if (tipo === 'pulce') E.sabbia(p, .45, .3); else { E.sabbia(p, tipo === 'madre' ? 6.6 : gr, tipo === 'madre' ? 1.75 : 1.25); this.trema(p, tipo); this.collo(p[0], p[2], gr * 1.9, tipo === 'madre' ? 1.5 : .55, 2.6); } }
    else if (e.cosa === 'tuffo') { this.trema(p, tipo); E.sabbia(p, gr * 1.1, tipo === 'madre' ? 1.2 : .9); this.collo(p[0], p[2], gr * 2, tipo === 'madre' ? 1.2 : .45, 2.2); }
    else if (e.cosa === 'atterra') { if (tipo === 'pulce') this.polvere(p[0], p[1], p[2], .5, 2, .35); else E.sabbia(p, gr, .25); }
    else if (e.cosa === 'colpisce') { if (e.chi === 'mezzo' && tipo !== 'pulce') E.scintille(p, SU, 7); }
    else if (e.cosa === 'ferito' || e.cosa === 'muore') {
      const morto = e.cosa === 'muore', come = e.come, m = tipo === 'pulce' ? .45 : tipo === 'madre' ? 1.9 : 1; let dx = b.x - p[0], dz = b.z - p[2]; const l = Math.hypot(dx, dz) || 1; dv[0] = -dx / l * .7; dv[1] = .5; dv[2] = -dz / l * .7;
      if (e.dir) { dv[0] = -e.dir[0]; dv[1] = .4 - e.dir[1] * .5; dv[2] = -e.dir[2]; }
      if (come === 'urto' && tipo !== 'nido') { const A = E.v, W = A && A.vel ? A.vel : [-dx * 8, 0, -dz * 8], q = Math.hypot(W[0], W[2]), g = tipo === 'pulce'; if (q > 2) { E.urto([p[0], Math.max(p[1], b.y + (g ? .2 : .8)), p[2]], W, g ? .35 : tipo === 'madre' ? 2.4 : 1.6, lim(q / 18)); if (this.tel) this.tel.urto(g ? .10 : lim(.22 + q * .022, 0, .75) * (A && A.P.massa > 4000 ? .5 : 1)); } }
      if (come !== 'fuoco') E.schizzo(p, dv, lim((morto ? .75 : .18 + f * .5) * m, 0, 1.6)); else if (K() < .3) this.eff.p.metti(0, p[0], p[1], p[2], 0, 1.5, 0, .8, .1, .5, .4, FUMO, 1.5, -.4);
      if (tipo === 'paguro' && come !== 'fuoco' && (e.parte === 'scocca' || f < .25)) E.scintille(p, dv, 5);
      if (morto) { const o = this.memoria(b); o.y0 = b.y - this.t.altezza(b.x, b.z); if (tipo === 'nido') { dv[0] = dv[2] = 0; dv[1] = 1; E.schizzo(p, dv, 1.2); } if (come === 'urto' && tipo !== 'pulce') this.polvere(p[0], p[1], p[2], 1.6, 6, .5); }
    }
  }
  /** La terra che trema quando una bestia lunga esce o ricade vicino */
  trema(p, tipo) { if (!this.tel) return; const c = this.tel.c.position, d = Math.hypot(p[0] - c.x, p[2] - c.z), q = tipo === 'madre' ? .55 * lim(1 - d / 95) : .28 * lim(1 - d / 28); if (q > .02) this.tel.scossa(q, -1); }
  /** Quanto conta quello che c'è davanti al mezzo: la telecamera si alza un poco per farlo vedere oltre il tetto */
  davanti(L, cam) { const e = cam.matrixWorld.elements; let k = 0; for (const o of L) { const b = o.b; if (b.stato === 'finto' || b.stato === 'sotto' || b.stato === 'aggrappata' || b.stato === 'muore' && b.t > .8) continue; const x = b.x - e[12], z = b.z - e[14], d = Math.hypot(x, z) || 1; if (d < 60 && -(x * e[8] + z * e[10]) / d > .78) k = Math.max(k, lim((60 - d) / 18)); } this.tel.caccia(k); }
  /** Il colletto di sabbia che resta un momento dove una bestia è uscita o rientrata */
  collo(x, z, r, h, d) { let q = this.colli[0]; for (const o of this.colli) if (o.d - o.t < q.d - q.t) q = o; q.x = x; q.z = z; q.r = r; q.h = h; q.t = 0; q.d = d; }
  polvere(x, y, z, r, n, a) { const E = this.eff; E.ter.superficie(x, z, E._s); const s = E._s, pol = s[1] * .8 + s[2] + s[4] * .5 + s[3] * .3; if (pol < .15) return; const c = E.polveredi(s); for (let i = n * (.4 + .6 * E.q) + K() | 0; i > 0; i--) E.p.metti(0, x + (K() - .5) * r, y + .06, z + (K() - .5) * r, (K() - .5) * 1.6, .3 + K() * .8, (K() - .5) * 1.6, .7 + K() * .8, r * .25, r * (.7 + K() * .7), a * pol, c, 2.2, .1); }
  /** Quello che una bestia lascia dietro di sé: passi, sabbia che scivola, fiamme, polvere di quando affonda */
  segue(o, dt) {
    const b = o.b, E = this.eff, P = E.p, q = .4 + .6 * E.q, tipo = b.tipo; if (o.d > 130) { o.passi = b.passi; o.sabbia = b.sabbia; return; }
    if (tipo === 'paguro') { const a = b.passi / .85 | 0; if (a !== (o.passi / .85 | 0)) { const s = a & 1 ? 1 : -1, C = Math.cos(b.rotta), S = Math.sin(b.rotta), x = s * (1 + K() * .4), z = (K() - .5) * 1.8, X = b.x + C * x + S * z, Z = b.z - S * x + C * z; this.polvere(X, this.t.altezza(X, Z), Z, .55, 2, .42); } } else if (tipo === 'pulce' && b.stato !== 'aria' && b.stato !== 'aggrappata' && (b.passi / 1.3 | 0) !== (o.passi / 1.3 | 0)) this.polvere(b.x, b.y, b.z, .22, 1, .28);
    o.passi = b.passi; const cala = Math.max(0, o.sabbia - b.sabbia); o.sabbia = b.sabbia;
    if (cala > 0 && b.stato !== 'muore') { // sabbia che scivola giù
      o.ac = Math.min(30, o.ac + cala * (tipo === 'madre' ? 420 : tipo === 'paguro' ? 130 : tipo === 'murena' ? 90 : 12) * q); while (o.ac >= 1) { o.ac--; let x, y, z, r = .5; if (b.spina) { const i = (K() * K() * 31 | 0) * 3; x = b.spina[i]; y = b.spina[i + 1]; z = b.spina[i + 2]; r = tipo === 'madre' ? 1.7 : .42; if (y < this.t.altezza(x, z)) continue; } else { const C = Math.cos(b.rotta), S = Math.sin(b.rotta), u = tipo === 'paguro' ? (K() < .5 ? -.85 : .85) : (K() - .5) * .4, w = (K() - .5) * (tipo === 'paguro' ? 3.8 : .6); x = b.x + C * u + S * w; z = b.z - S * u + C * w; y = b.y + (tipo === 'paguro' ? .5 + b.alza * 1.1 + K() * .5 : .3); r = .18; }
        const X = x + (K() - .5) * r * 2, Z = z + (K() - .5) * r * 2, g = this.t.altezza(X, Z); if (K() < .62) P.metti(4, X, y, Z, b.vx * .4, -K(), b.vz * .4, 1.2, .010 + K() * .016 * (tipo === 'madre' ? 3 : 1), .01, 1, RENA, .2, 9.8, g); else P.metti(0, X, y, Z, b.vx * .3, -1.5 - K(), b.vz * .3, .7 + K() * .5, r * .5 + .08, r + .3 + K() * .4, .34, RENA, 1.2, 3.5); } }
    if (b.brucia > .06) { const g = tipo === 'paguro' ? 1.1 : tipo === 'pulce' ? .25 : tipo === 'nido' ? .6 : tipo === 'madre' ? 2.2 : .6, i = b.spina ? (K() * 14 | 0) * 3 : 0, x = b.spina ? b.spina[i] : b.x, y = b.spina ? b.spina[i + 1] : b.y + (tipo === 'paguro' ? .6 + b.alza * .6 : .1), z = b.spina ? b.spina[i + 2] : b.z; if (y > this.t.altezza(x, z) - .2) E.fuoco(x, y, z, g, b.brucia * (tipo === 'pulce' ? .5 : .85), b.id); }
    if (b.stato === 'muore' && b.t > 1 && b.t < 2.5 && K() < dt * (tipo === 'pulce' ? 5 : 16) * q) { const r = tipo === 'pulce' ? .4 : tipo === 'madre' ? 5 : 1.5, i = b.spina ? (K() * 31 | 0) * 3 : 0, x = (b.spina ? b.spina[i] : b.x) + (K() - .5) * r * 2, z = (b.spina ? b.spina[i + 2] : b.z) + (K() - .5) * r * 2; P.metti(0, x, this.t.altezza(x, z) + .08, z, 0, .3, 0, 1 + K() * .8, r * .3, r * (.8 + K() * .5), .45, RENA, 2, .1); }
  }
  /** Le gobbe di sabbia: tre pezzi in fila per ogni bestia che nuota, dalla testa alla scia che si spiana, più i colletti */
  onde(L, dt) {
    let n = 0; const A = ONDE.uOndaA.value, B = ONDE.uOndaB.value, E = this.eff, q = .4 + .6 * E.q;
    for (const o of L) {
      const b = o.b, W = ONDA[b.tipo]; if (!W) continue; const s = b.spina, x = s ? s[0] : b.x, z = s ? s[2] : b.z, g = this.t.altezza(x, z), y = s ? s[1] : b.y, v = Math.hypot(b.vx, b.vz), sotto = b.stato === 'sotto' || (b.stato === 'esce' && y < g + W.r * .2) || (b.stato === 'tuffo' && y < g);
      if (dt) { const vuole = sotto ? lim(.10 + v / (b.tipo === 'madre' ? 9 : 7)) * (1 - dolce(W.r * 1.6, W.r * 3.4, g - y)) : 0; o.onda += lim(vuole - o.onda, -dt * .75, dt * 1.8); if (Math.hypot(x - o.lx, z - o.lz) > 12) o.n = 0; o.lx = x; o.lz = z;
        // la strada fatta, un segno ogni tanto: T[0] è il più recente
        const S = o.T, pa = W.passo / 3; if (!o.n || Math.hypot(x - S[0], z - S[1]) > pa) { S.copyWithin(2, 0, TR * 2 - 2); S[0] = x; S[1] = z; o.n = Math.min(TR, o.n + 1); } }
      if (o.onda < .02 || !o.n || o.d > (b.tipo === 'madre' ? 700 : 240)) continue; if (n > 3) break; const S = o.T, H = W.h * o.onda, m = o.n - 1, i1 = Math.min(m, 3) * 2, i2 = Math.min(m, 7) * 2, i3 = Math.min(m, 15) * 2, l = Math.max(v, .5), a = lim(v / 4) * W.r * .55, hx = x + b.vx / l * a, hz = z + b.vz / l * a;
      A[n].set(hx, hz, H, W.r); B[n++].set(S[i1], S[i1 + 1], H * .78, W.r * 1.06); A[n].copy(B[n - 1]); B[n++].set(S[i2], S[i2 + 1], H * .34, W.r * 1.18); A[n].copy(B[n - 1]); B[n++].set(S[i3], S[i3 + 1], 0, W.r * 1.05);
      if (dt && o.d < 170) { // la cresta fuma, e zolle rotolano giù dai fianchi
        const P = E.p, da = lim((v - 2) / 9) * o.onda; o.ac = Math.min(8, o.ac + dt * W.sbuffi * da * q); while (o.ac >= 1) { o.ac--; const u = K(), j = Math.min(m, u * u * 6 | 0) * 2, X0 = u < .45 ? hx : S[j], Z0 = u < .45 ? hz : S[j + 1], lato = K() < .5 ? -1 : 1, w = W.r * (.10 + K() * .5) * lato, nx = b.vz / l, nz = -b.vx / l, X = X0 + nx * w, Z = Z0 + nz * w, Y = this.t.altezza(X, Z) + H * (u < .45 ? .8 : .5), R = W.r;
          if (K() < .62) P.metti(0, X, Y, Z, b.vx * .30 + nx * lato * (.6 + K() * 1.6), .7 + K() * 1.6 * Math.sqrt(H), b.vz * .30 + nz * lato * (.6 + K() * 1.6), 1 + K() * 1.4, R * .10, R * (.26 + K() * .52), .50 * (.5 + .5 * da), RENA, 1.7, .15); else P.metti(4, X, Y, Z, b.vx * .55 + nx * lato * (1 + K() * 2), 1.2 + K() * 2.6 * Math.sqrt(H), b.vz * .55 + nz * lato * (1 + K() * 2), .9, (.014 + K() * .030) * Math.sqrt(R / 2.4), .012, 1, K() < .5 ? RENA : TERRA, .25, 9.8, Y - H * .6); } }
    }
    for (const c of this.colli) { if (c.t >= c.d) continue; c.t += dt; if (n > 5) continue; const h = c.h * Math.min(1, c.t * 7) * (1 - dolce(.35, 1, c.t / c.d)); if (h < .01) continue; A[n].set(c.x, c.z, h, c.r); B[n++].set(c.x + .1, c.z, h, c.r); }
    ONDE.uOndaN.value = n;
  }
  svuota() { this.mem.clear(); ONDE.uOndaN.value = 0; for (const c of this.colli) c.t = 9; if (this.parti) for (const q of this.tutte) if (q.m) q.m.visible = false; }
}
