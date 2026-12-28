// Le armi che si vedono: torretta sul mezzo o arma in mano, colpi in volo con la loro scia, cavo dell'arpione, raggio dello specchio, vampate, frecce che restano piantate.
import * as T from 'three';
import { U } from '../luce.js';
import { geo, materialeLamiera } from '../mezzo_grafica.js';
import { scegliVersione, ombraLeggera, nitido } from '../leggero.js';
import { ARMI, MONTATE } from './elenco.js';
import { FORME, MONTAGGIO, INMANO } from './forme.js';
import { PASSO } from '../parametri.js';

const K = Math.random, lim = (x, a, b) => Math.max(a, Math.min(b, x)), giro = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Che cosa vola fuori da ogni arma */
const VOLA = { balestrone: 'tondino', chiodi: 'chiodo', chiodi_mano: 'chiodo', balestra: 'freccia', arpione: 'arpione', bidoni: 'bidone', molotov: 'bottiglia' };
const SCIA = { tondino: [5, .035, .30], freccia: [3.6, .022, .26], chiodo: [2.4, .014, .34], arpione: [3, .04, .25], bidone: [2.2, .10, .16], bottiglia: [1.2, .04, .14] }; // quanto lunga, larga, visibile
const RINCULO = { balestrone: .10, chiodi: .035, arpione: .16, bidoni: .22, doppietta: .07, balestra: .05, chiodi_mano: .02, maglio: .05 }, FUOCHI = { doppietta: .52 }, ARIA = { chiodi: .16, chiodi_mano: .09, balestrone: .22, balestra: .12, arpione: .34, bidoni: .55 };
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m1 = new T.Matrix4(), UNO = new T.Vector3(1, 1, 1), ZZ = new T.Vector3(0, 0, 1), XX = new T.Vector3(1, 0, 0), e1 = new T.Euler(), da = [0, 0, 0], dr = [0, 0, 1], SU = [0, 1, 0], SEGNO = 220, TACCHE = 22, ZERI = [0, 0, 0], UNI = [1, 1, 1], AVANTI = [0, 0, 1], NIENTE = {};

/** Strisce rivolte a chi guarda, tutte in una chiamata sola. tipo 0 scia di polvere, 1 cavo d'acciaio, 2 raggio di sole, 3 macchia di luce dove arriva */
class Strisce {
  constructor(scena) {
    const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const mk = n => { const a = new T.InstancedBufferAttribute(new Float32Array(SEGNO * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.A = mk('aA'); this.B = mk('aB'); this.C = mk('aC'); g.instanceCount = 0; this.n = 0;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, uPx: this.px = { value: .001 } },
      vertexShader: `attribute vec4 aA, aB, aC; uniform float uPx; varying vec2 vQ; varying vec4 vC; varying float vL, vS; varying vec3 vW;
        void main(){ vec3 a = (viewMatrix * vec4(aA.xyz, 1.)).xyz, b = (viewMatrix * vec4(aB.xyz, 1.)).xyz, p; vC = aC; vQ = position.xy; vL = length(aB.xyz - aA.xyz); vS = 1.;
          if (aC.x > 2.5) { float w = max(aA.w, -a.z * uPx * 2.); p = a + vec3(position.x, position.y * 2. - 1., 0.) * w; p *= 1. - min(.35 / max(length(p), .4), .5); vQ = vec2(position.x, position.y * 2. - 1.); }
          else { p = mix(a, b, position.y); vec3 s = cross(b - a, p); s = length(s) > 1e-6 ? normalize(s) : vec3(1., 0., 0.); float w = mix(aA.w, aB.w, position.y), z = max(length(p) * uPx * (aC.x > .5 && aC.x < 1.5 ? .75 : .6), 1e-4); vS = min(1., w / z); p += s * position.x * max(w, z); if (aC.x > 1.5) vS = max(w, z); }
          vW = mix(aA.xyz, aB.xyz, position.y); gl_Position = projectionMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vL, vS; varying vec3 vW; uniform float uNotte, uTempo; // vC: tipo, forza, seme, quanto è lontano il principio
        float r3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); } float ru(float x) { float i = floor(x), f = fract(x); return mix(fract(sin(i * 91.7) * 4375.5), fract(sin((i + 1.) * 91.7) * 4375.5), f * f * (3. - 2. * f)); }
        void main(){ float x = abs(vQ.x), a = 0.; vec3 c = vec3(0.); float piu = 0.;
          if (vC.x < .5) { a = (1. - x) * (1. - x) * vC.y * smoothstep(1., .55, vQ.y) * mix(.6, 1., vS); a *= pow(1. - vQ.y, .7); c = mix(vec3(1.05, .78, .52), vec3(.10, .13, .20), uNotte); }
          else if (vC.x < 1.5) { float to = .5 + .5 * sin((vQ.y * vL + vC.w) * 90. + vQ.x * 2.); a = vS * .95 * vC.y; c = mix(vec3(.10, .085, .075), vec3(.012, .015, .022), uNotte) * (1.35 - x * x) * (.7 + .5 * to); }
          else if (vC.x < 2.5) { float l = vC.w + vQ.y * vL, vel = .55 + .45 * ru(l * 1.7 - uTempo * 2.1 + vC.z), gr = 0.; for (float k = 0.; k < 2.; k++) { vec2 g = vec2(l * (4. + k * 3.) - uTempo * (.5 + k * .4), vQ.x * vS * (4. + k * 3.) + uTempo * .35 + k * 7.3), i = floor(g); vec2 o = vec2(r3(vec3(i, 1.)), r3(vec3(i, 2.))) * .6 + .2; gr += step(.72, r3(vec3(i, 3. + k))) * (1. - smoothstep(.02, .13, length(fract(g) - o))); } // pulviscolo che attraversa la luce
            float b = 1. - x; piu = (b * sqrt(b) * mix(.62, .28, uNotte) * vel + gr * .85 * b) * vC.y; c = mix(vec3(1.5, 1.12, .62), vec3(1.2, .80, .42), uNotte); }
          else { float d = length(vQ); if (d > 1.) discard; float cr = 1. - smoothstep(.0, .16, d), al = pow(1. - d, 3.2), an = atan(vQ.y, vQ.x), st = pow(abs(cos(an * 2. + .4)), 40.) * (1. - d) * .5 + pow(abs(cos(an * 3. + 1.9 + sin(uTempo * 17.) * .05)), 60.) * (1. - d) * .35; piu = (cr * 7. + al * 1.15 + st) * vC.y; c = mix(vec3(1.6, 1.25, .78), vec3(1.4, .95, .52), uNotte); }
          gl_FragColor = vec4(piu > 0. ? c * piu : c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = piu > 0. ? vec4(gl_FragColor.rgb * min(1., piu * 1.4 + .15), min(.9, piu * .12)) : vec4(gl_FragColor.rgb * a, a); }` });
    const o = this.o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 31; o.visible = false; scena.add(o);
  }
  metti(tipo, x, y, z, w, X, Y, Z, W, a, seme = 0, da0 = 0) { if (this.n >= SEGNO) return; const i = this.n++ * 4, A = this.A.array, B = this.B.array, C = this.C.array; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = w; B[i] = X; B[i + 1] = Y; B[i + 2] = Z; B[i + 3] = W; C[i] = tipo; C[i + 1] = a; C[i + 2] = seme; C[i + 3] = da0; }
  chiudi(cam) { const n = this.n; this.o.visible = n > 0; this.g.instanceCount = n; this.px.value = Math.tan(cam.fov * .008727) * 2 / Math.min(1400, U.uInv.value.y > 0 ? 1 / U.uInv.value.y : innerHeight); if (n) for (const a of [this.A, this.B, this.C]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.n = 0; }
}

export class ArmiGrafica {
  /** forme: il risultato del lavoro 'armi' della squadra, o la sua promessa; finché non arriva le armi non si vedono ma tutto il resto funziona */
  constructor({ scena, tex, forme, eff, suono }) {
    this.scena = scena; this.eff = eff; this.suono = suono; this.F = null; this.G = new Map(); this.mat = materialeLamiera(tex); this.mat.u.uBasso.value.set(-50, -51); this.matC = this.mat; this.st = new Strisce(scena); this.volano = {}; this.piantati = []; for (let i = 0; i < TACCHE; i++) this.piantati.push({ cosa: '', t: 9, d: 1, p: new T.Vector3(), q: new T.Quaternion() }); this.ip = 0;
    this.g = null; this.id = null; this.mano = null; this.rin = 0; this.sp = 9; this.tiene = {}; this.cavo = { fase: 0, t: 0, p: new T.Vector3(), q: new T.Quaternion(), a: new T.Vector3() }; this.bocche = Array.from({ length: 12 }, () => [0, 0, 0]); this.ib = 0; this.tracce = Array.from({ length: 24 }, () => ({ t: 9, d: .1, a: [0, 0, 0], b: [0, 0, 0] })); this.it = 0; this.yaw = this.alt = this.vy = this.va = this.tq = 0;
    if (forme) Promise.resolve(forme).then(F => this.prepara(F)).catch(e => console.warn('armi:', e));
  }
  prepara(F) { this.F = F; if (this.g) { const g = this.g, d = this.def; this.g = null; this.monta(d, g); } if (this.vuole) { const [i, p] = this.vuole; this.aMano(i, p); } }
  forma(k, f) { let g = this.G.get(k); if (!g && f) { this.G.set(k, g = geo(f, f.ao || null)); g.computeBoundingSphere(); } return g || null; }
  pezzo(k, f, padre) { const g = this.forma(k, f); if (!g) return null; const m = new T.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; ombraLeggera(m); padre.add(m); return m; }
  /** Monta l'arma del mezzo def. g: la sua MezzoGrafica (così la doppietta della moto gira con il manubrio) o soltanto il suo gruppo */
  monta(def, g) {
    this.smonta(); const id = MONTATE[def.id]; this.def = def; this.g = g; this.id = id || null; if (!id) return; const f = FORME[id], M = MONTAGGIO[def.id] || { p: [0, 1.6, 0], rot: 0, s: 1 }, r = this.radice = new T.Group(), t = this.torre = new T.Group(), k = this.forca = new T.Group(); this.f = f; if (g.g) g = M.su === 'manubrio' && g.manubrio ? g.manubrio : g.g; const p = [...M.p]; if (M.su === 'manubrio' && g !== this.g.g && def.manubrio) for (let i = 0; i < 3; i++) p[i] -= def.manubrio.perno[i];
    r.position.set(...p); if (Array.isArray(M.rot)) r.rotation.set(...M.rot); else r.rotation.y = M.rot || 0; r.scale.setScalar(M.s || 1); t.position.set(...(f.perno || [0, 0, 0])); t.rotation.order = 'YXZ'; k.position.copy(t.position); r.add(k); r.add(t); g.add(r); this.perno = t.position.clone(); this.yaw = this.alt = this.vy = this.va = 0; this.mobili = [];
    const F = this.F && this.F.montate[id]; if (!F) return; this.pezzo(id + '/base', F.base, r); this.pezzo(id + '/torre', F.torre, t); this.pezzo(id + '/forca', F.forca, k); for (const n in F.mobile) { const su = f.mobile[n].su, m = this.pezzo(`${id}/${n}`, F.mobile[n], su === 'base' ? r : su === 'forca' ? k : t); if (m) { m.rotation.order = 'ZYX'; this.mobili.push([m, f.mobile[n]]); } } this.muoviPezzi(0);
  }
  smonta() { if (this.radice) this.radice.removeFromParent(); this.radice = this.torre = this.forca = this.g = this.id = null; this.mobili = []; this.cavo.fase = 0; }
  /** Un'arma in mano a chi cammina (id di INMANO), o null per metterla via. pil: PilotaGrafica; se ha mano() l'arma si attacca a quell'osso */
  aMano(id, pil) {
    if (this.mano) this.mano.removeFromParent(); if (this.zaino) this.zaino.removeFromParent(); this.mano = this.zaino = null; this.nelMondo = false; this.manoId = id || null; this.pil = pil || this.pil; this.vuole = id ? [id, pil] : null; if (!id) return; const f = INMANO[id], F = this.F && this.F.aMano[id], o = this.mano = new T.Group(); this.fm = f; const osso = pil && pil.mano && pil.mano(id); if (osso && osso.isMatrix4) { this.nelMondo = true; o.matrixAutoUpdate = false; this.scena.add(o); this.posaMano(); } else if (osso) osso.add(o); else if (pil && pil.g) { o.position.set(-.22, 1.28, .30); pil.g.add(o); } else return;
    if (F) { const m = this.pezzo('mano/' + id, F, o); if (m) m.position.set(-f.presa[0], -f.presa[1], -f.presa[2]); }
    const Z = this.F && this.F.schiena && this.F.schiena[id], b = Z && pil.ossa && (pil.ossa.find(o => o.name === 'petto') || pil.ossa.find(o => o.name === 'schiena')); if (b) { const g = this.zaino = new T.Group(); this.pezzo('schiena/' + id, Z, g); pil.g.updateWorldMatrix(true, true); g.position.set(0, .06, -.10); b.add(g); }
  }
  /** pil.mano(id) dà una matrice nel mondo: l'arma la segue, senza stare dentro lo scheletro */
  posaMano() { if (!this.nelMondo) return; this.mano.matrix.copy(this.pil.mano(this.manoId)); this.mano.matrixWorldNeedsUpdate = true; }
  inMano() { return !!(this.mano && this.mano.parent); }
  /** La bocca dell'arma che si sta usando, nel mondo */
  bocca(n = 0) {
    const o = this.bocche[this.ib = (this.ib + 1) % 12]; if (this.inMano()) { const f = this.fm; this.posaMano(); this.mano.updateWorldMatrix(true, false); v1.set(f.bocca[0] - f.presa[0], f.bocca[1] - f.presa[1], f.bocca[2] - f.presa[2]).applyMatrix4(this.mano.matrixWorld); } else if (this.torre) { this.torre.updateWorldMatrix(true, false); const B = this.f.bocche && this.f.bocche[n] || this.f.bocca || AVANTI; v1.set(B[0], B[1], B[2]).applyMatrix4(this.torre.matrixWorld); } else if (this.g) { const g = this.g.g || this.g; g.updateWorldMatrix(true, false); v1.set(0, 1.6, 1).applyMatrix4(g.matrixWorld); } else v1.set(0, 0, 0); o[0] = v1.x; o[1] = v1.y; o[2] = v1.z; return o;
  }
  /** Pezzi mobili fra la posa a riposo (da) e quella appena sparato (a). Una posa: { p, r, s } come le scrive il fabbro, o solo [x, y, z] */
  muoviPezzi(k) {
    for (const [m, d] of this.mobili || []) { const a = d.da || NIENTE, b = d.a || a, pa = a.p || (a.length ? a : ZERI), pb = b.p || (b.length ? b : ZERI), ra = a.r || ZERI, rb = b.r || ZERI, sa = a.s || UNI, sb = b.s || UNI; m.visible = !(d.colpo && k > .3); // d.colpo: è il colpo in canna, si vede solo quando l'arma è pronta
      m.position.set(pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k, pa[2] + (pb[2] - pa[2]) * k); m.rotation.set(ra[0] + (rb[0] - ra[0]) * k, ra[1] + (rb[1] - ra[1]) * k, ra[2] + (rb[2] - ra[2]) * k); m.scale.set(sa[0] + (sb[0] - sa[0]) * k, sa[1] + (sb[1] - sa[1]) * k, sa[2] + (sb[2] - sa[2]) * k); }
  }
  /** La torretta insegue la mira: molla quasi ferma, così parte e arriva con un po' di peso */
  gira(mira, dt) {
    const f = this.f, t = this.torre; this.radice.updateWorldMatrix(true, false); v1.set(mira[0], mira[1], mira[2]).applyMatrix4(m1.copy(this.radice.matrixWorld).invert()).sub(this.perno); const g = f.gira || [-1.5, 1.5], a = f.alza || [-.2, .6], Y = lim(Math.atan2(v1.x, v1.z), g[0], g[1]), A = lim(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), a[0], a[1]), k = 190, s = 23, n = Math.min(4, Math.ceil(dt / .012)), h = dt / n;
    for (let i = 0; i < n; i++) { this.vy += (giro(Y - this.yaw) * k - this.vy * s) * h; this.yaw += this.vy * h; this.va += ((A - this.alt) * k - this.va * s) * h; this.alt += this.va * h; } t.rotation.y = this.forca.rotation.y = this.yaw; t.rotation.x = -this.alt;
  }
  evento(e, armi) {
    const E = this.eff, id = e.arma, D = ARMI[id] || {}, a = e.a, d = e.da || this.bocca(); if (a) { v1.set(a[0] - d[0], a[1] - d[1], a[2] - d[2]); const l = v1.length() || 1; dr[0] = v1.x / l; dr[1] = v1.y / l; dr[2] = v1.z / l; } else { const m = armi.mira; v1.set(m[0] - d[0], m[1] - d[1], m[2] - d[2]).normalize(); v1.toArray(dr); }
    if (e.cosa === 'sparo') {
      this.sp = 0; if (D.cadenza === 0) { this.tiene[id] = .14; return; } this.rin = 1; if (FUOCHI[id]) E.bocca(d, dr, FUOCHI[id], true); else if (ARIA[id]) E.bocca(d, dr, ARIA[id]);
      if (id === 'arpione') { this.cavo.fase = 1; this.cavo.t = 0; } if (id === 'maglio') { const p = [d[0] + dr[0] * 1.6, d[1], d[2] + dr[2] * 1.6]; E.sabbia(p, 1.7, .15); }
      if (id === 'doppietta' && a) for (let i = 0; i < 4; i++) this.traccia(d, [a[0] + (K() - .5) * 1.4, a[1] + (K() - .5) * 1.1, a[2] + (K() - .5) * 1.4], .07);
    } else if (e.cosa === 'colpo' && a) {
      if (id === 'arpione') { const c = this.cavo; c.fase = 2; c.t = 0; c.a.set(a[0], a[1], a[2]); c.p.copy(c.a); c.q.setFromUnitVectors(ZZ, v2.set(dr[0], dr[1], dr[2])); } if (id === 'doppietta') this.traccia(d, a, .07); if (D.cadenza === 0) return;
      if (e.b) { if (!e.b.tipo) E.scintille(a, dr.map(x => -x), 6); if (id === 'maglio') { E.scintille(a, SU, 12); E.impatto(a, 1); } return; } const sotto = a[1] - E.ter.altezza(a[0], a[2]); if (sotto > .5) { E.scintille(a, dr.map(x => -x), D.tipo === 'pallini' ? 2 : 5); return; }
      E.impatto(a, id === 'maglio' ? 1.3 : D.tipo === 'pallini' ? .16 : id.startsWith('chiodi') ? .18 : .34); const c = VOLA[id]; if (c === 'tondino' || c === 'freccia' || c === 'chiodo' && K() < .4) this.pianta(c, a, dr);
    } else if (e.cosa === 'botto' && (a || d)) { const p = a || d; if (id === 'molotov') { for (let i = 0; i < 3; i++) E.fuoco(p[0] + (K() - .5) * 2, p[1] + .1, p[2] + (K() - .5) * 2, 1.6, 9); E.luce(p[0], p[1] + 1, p[2], 26, 26, .5); E.scintille(p, SU, 8); E.ma.nuova(p[0], p[2], 2.4, 0, .85); } else E.botto(p, e.r || D.raggio || 5); }
  }
  traccia(a, b, d) { const t = this.tracce[this.it = (this.it + 1) % 24]; t.t = 0; t.d = d; for (let i = 0; i < 3; i++) { t.a[i] = a[i]; t.b[i] = b[i]; } }
  pianta(cosa, a, d) { const o = this.piantati[this.ip = (this.ip + 1) % TACCHE]; o.cosa = cosa; o.t = 0; o.d = 9; o.p.set(a[0] - d[0] * (cosa === 'chiodo' ? .05 : .28), a[1] - d[1] * .28, a[2] - d[2] * (cosa === 'chiodo' ? .05 : .28)); o.q.setFromUnitVectors(ZZ, v2.set(d[0] + (K() - .5) * .15, d[1] - .12, d[2] + (K() - .5) * .15).normalize()); }
  copia(cosa, p, q) { let m = this.volano[cosa]; if (!m) { const g = this.F && this.forma('colpo/' + cosa, this.F.colpi[cosa]); if (!g) return; m = this.volano[cosa] = new T.InstancedMesh(g, this.mat, 48); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = cosa !== 'chiodo'; ombraLeggera(m); m.n = 0; this.scena.add(m); } if (m.n < 48) m1.compose(p, q, UNO).toArray(m.instanceMatrix.array, m.n++ * 16); }
  /** k 0..1: a che punto siamo fra un passo di fisica e il prossimo */
  aggiorna(dt, armi, cam, dett = 1, k = 1) {
    const E = this.eff, S = this.st, h = (k - 1) * PASSO; if (dt) for (const e of armi.eventi) this.evento(e, armi);
    if (armi.spara && armi.def && !armi.def.cadenza) this.tiene[armi.id] = .05; // armi continue: il motore dice se stanno andando
    let W = armi.verso, mira = armi.mira; if (W && this.radice) { v1.setFromMatrixPosition(this.radice.matrixWorld); mira = da; for (let i = 0; i < 3; i++) da[i] = v1.getComponent(i) + W[i] * 60; }
    // contraccolpo e pezzi in movimento
    if (dt) { this.sp += dt; const D = ARMI[armi.id] || {}, c = D.cadenza || 0; this.rin *= Math.exp(-dt * (c > 5 ? 26 : 11)); let s; if (!c) s = this.tiene[armi.id] > 0 ? .5 + .5 * Math.sin(U.uTempo.value * 40) : 0; else { const T0 = Math.min(1.1, .85 / c), u = this.sp / T0; s = u >= 1 ? 0 : u < .12 ? u / .12 : 1 - ((u - .12) / .88) ** 1.6; } const R = (RINCULO[armi.id] || 0) * this.rin;
      if (this.torre && !this.inMano()) { this.gira(mira, dt); this.muoviPezzi(s); this.torre.position.copy(this.perno); this.torre.position.addScaledVector(v1.set(0, 0, -1).applyEuler(this.torre.rotation), R); } if (this.mano && this.mano.children[0]) { const f = this.fm; this.mano.children[0].position.set(-f.presa[0], -f.presa[1], -f.presa[2] - R * 1.5); } }
    if (this.radice) { this.radice.updateWorldMatrix(true, false); const d = v1.setFromMatrixPosition(this.radice.matrixWorld).distanceTo(cam.position) / nitido(cam.fov, innerHeight, dett); this.radice.traverse(o => { if (o.isMesh) scegliVersione(o.geometry, d); }); }
    if (this.mano) { this.posaMano(); this.mano.visible = !(this.manoId === 'molotov' && this.sp < .55); } // tirata una bottiglia, la prossima arriva dopo un momento
    // colpi in volo e piantati
    for (const c in this.volano) this.volano[c].n = 0; let arp = false;
    for (const c of armi.colpi) { const cosa = VOLA[c.arma]; if (!cosa) continue; const p = c.p, v = c.v, l = Math.hypot(v[0], v[1], v[2]) || 1; v1.set(p[0] + v[0] * h, p[1] + v[1] * h, p[2] + v[2] * h); q1.setFromUnitVectors(ZZ, v2.set(v[0] / l, v[1] / l, v[2] / l)); if (cosa === 'bidone' || cosa === 'bottiglia') q1.multiply(q2.setFromAxisAngle(XX, c.t * (cosa === 'bidone' ? 5.5 : 11))); this.copia(cosa, v1, q1); const s = SCIA[cosa], L = Math.min(s[0], l * (c.t + .004));
      S.metti(0, v1.x, v1.y, v1.z, s[1], v1.x - v2.x * L, v1.y - v2.y * L, v1.z - v2.z * L, s[1] * 2.6, s[2]); if (cosa === 'arpione') { arp = true; this.cavo.p.copy(v1); this.cavo.q.copy(q1); }
      if (dt && cosa === 'bidone' && K() < dt * 22 * E.q) E.p.metti(0, v1.x, v1.y, v1.z, 0, .3, 0, .6, .1, .5, .22, GRIGIO, 1); if (dt && cosa === 'bottiglia' && K() < dt * 40) { FIAMMELLA[0] = .7; E.p.metti(6, v1.x, v1.y + .1, v1.z, v[0] * .3, 1, v[2] * .3, .25, .07, .16, .9, FIAMMELLA, 1, -2); E.luce(v1.x, v1.y, v1.z, 12, 5, .1, 'straccio'); } }
    for (const o of this.piantati) { if (o.t >= o.d) continue; o.t += dt; const u = o.t / o.d; v1.copy(o.p); if (u > .85) v1.y -= (u - .85) * 4; this.copia(o.cosa, v1, q1.copy(o.q).multiply(q2.setFromAxisAngle(XX, Math.sin(o.t * 60) * .07 * Math.exp(-o.t * 7)))); }
    this.fune(dt, arp, armi);
    for (const c in this.volano) { const m = this.volano[c]; m.count = m.n; m.visible = m.n > 0; if (m.n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.n * 16); m.instanceMatrix.needsUpdate = true; } }
    for (const t of this.tracce) { if (t.t >= t.d) continue; t.t += dt; const a = t.a, b = t.b, u = Math.min(1, t.t / t.d), w = Math.max(0, u - .45); S.metti(0, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, .012, a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w, .03, .4 * (1 - u * .5)); }
    // armi continue
    for (const id in this.tiene) { if (!(this.tiene[id] > 0)) continue; this.tiene[id] -= dt; const D = ARMI[id], b = this.bocca(); da[0] = b[0]; da[1] = b[1]; da[2] = b[2]; const m = armi.mira; v1.set(m[0] - b[0], m[1] - b[1], m[2] - b[2]); const l = v1.length() || 1; v1.divideScalar(l).toArray(dr); if (D.tipo !== 'fuoco') continue;
      if (W) { dr[0] = W[0]; dr[1] = W[1]; dr[2] = W[2]; }
      if (id === 'specchio') { let L = Math.min(l, D.lungo), tocca = true; if (armi.arrivo) { v1.set(armi.arrivo[0] - b[0], armi.arrivo[1] - b[1], armi.arrivo[2] - b[2]); L = Math.max(.5, v1.length()); tocca = !!armi.su; v1.divideScalar(L).toArray(dr); } this.raggio(b, dr, L, dt, tocca, armi.foga === undefined ? 1 : .55 + .45 * armi.foga); }
      else if (dt) { const mano = id === 'fiamme_mano', L = Math.max(1.5, armi.getto > 0 ? armi.getto + 1 : Math.min(D.lungo, Math.max(armi.bersaglio ? l + 1.5 : D.lungo, 2.5))); if (!mano && this.f && this.f.bocche) { const c = this.bocca(this.tq = (this.tq + 1) % this.f.bocche.length || 0); da[0] = c[0]; da[1] = c[1]; da[2] = c[2]; } E.vampa(da, dr, L, mano ? .75 : 1.25); const x = da[0] + dr[0] * L * .8, z = da[2] + dr[2] * L * .8, y = E.ter.altezza(x, z); if (da[1] + dr[1] * L * .8 - y < 1.2 && K() < dt * 5) E.ma.nuova(x + (K() - .5), z + (K() - .5), mano ? .9 : 1.7, 0, .7); } }
    if (dt) armi.fuochi.forEach((f, i) => { const r = f[3] || 1.5; E.fuoco(f[0], f[1], f[2], r * .8, f[4] === undefined ? 1 : Math.min(1, .25 + f[4]), i < 4 ? 't' + i : null); E.ma.nuova(f[0], f[2], r * 1.25, 0, .85); });
    S.chiudi(cam);
  }
  /** Il cavo dell'arpione: 1 in volo (si srotola, molle), 2 piantato (si tende di colpo e vibra), 3 si riavvolge con l'arpione attaccato */
  fune(dt, inVolo, armi) {
    const c = this.cavo, V = armi.cavo; if (V) { const f = V.stato === 'va' ? 1 : V.stato === 'tiene' ? 2 : 4; if (f !== c.fase) c.t = 0; c.fase = f; if (f !== 1) c.p.set(V.a[0], V.a[1], V.a[2]); } else if (V === null) c.fase = 0; // se il motore tiene il conto del cavo comanda lui, altrimenti si fa qui
    if (!c.fase) return; c.t += dt; if (!V) { if (c.fase === 1 && !inVolo && c.t > .12) { c.fase = 3; c.t = 0; c.a.copy(c.p); } if (c.fase === 2) { c.p.copy(c.a); if (c.t > .16) { c.fase = 3; c.t = 0; } } } const b = this.bocca(); v3.set(b[0], b[1], b[2]);
    if (c.fase === 3) { const u = Math.min(1, c.t / .62), w = u * u * (3 - 2 * u); c.p.lerpVectors(c.a, v3, w); c.p.y += Math.sin(w * 3.14) * .5; const y = this.eff.ter.altezza(c.p.x, c.p.z) + .12; if (c.p.y < y) { c.p.y = y; if (dt && K() < dt * 30) this.eff.impatto([c.p.x, y, c.p.z], .2); } if (u >= 1) { c.fase = 0; return; } }
    if (c.fase !== 1) this.copia('arpione', c.p, c.q); const l = c.p.distanceTo(v3), n = 14, molle = c.fase === 1 ? l * .030 : c.fase === 2 ? l * .004 : l * .05 * (1 - Math.min(1, c.t * 1.2)), onda = Math.min(1, l / 9) * (c.fase === 1 ? .16 * Math.exp(-c.t * 3) : c.fase === 2 ? .12 * Math.exp(-c.t * 16) : .10), T0 = U.uTempo.value; let x = v3.x, y = v3.y, z = v3.z;
    for (let i = 1; i <= n; i++) { const u = i / n, s = Math.sin(u * 3.1416), X = v3.x + (c.p.x - v3.x) * u + Math.sin(u * 19 - T0 * 31) * onda * s, Y = v3.y + (c.p.y - v3.y) * u - molle * s + Math.cos(u * 16 - T0 * 27) * onda * s, Z = v3.z + (c.p.z - v3.z) * u; this.st.metti(1, x, y, z, .011, X, Y, Z, .011, 1, 0, (u - 1 / n) * l); x = X; y = Y; z = Z; }
  }
  /** Il sole concentrato: un cono di luce che si stringe, visibile solo perché c'è polvere nell'aria, e dove arriva brucia */
  raggio(b, d, l, dt, tocca = true, foga = 1) {
    const E = this.eff, S = this.st, no = U.uNotte.value, f = foga * (no ? .75 : 1) * (.92 + .08 * Math.sin(U.uTempo.value * 23)), n = 5, w0 = .62, w1 = .10; for (let i = 0; i < n; i++) { const a = l * i / n, c = l * (i + 1) / n, wa = w0 + (w1 - w0) * i / n, wc = w0 + (w1 - w0) * (i + 1) / n; S.metti(2, b[0] + d[0] * a, b[1] + d[1] * a, b[2] + d[2] * a, wa, b[0] + d[0] * c, b[1] + d[1] * c, b[2] + d[2] * c, wc, f * (.55 + .9 * ((i + 1) / n) ** 2), 0, a); }
    const x = b[0] + d[0] * l, y = b[1] + d[1] * l, z = b[2] + d[2] * l; if (tocca) S.metti(3, x, y, z, .95, x, y, z, 0, f); S.metti(3, b[0], b[1], b[2], .55, b[0], b[1], b[2], 0, f * .22); if (!dt || !tocca) return; E.luce(x - d[0] * .6, y + .5, z - d[2] * .6, 17, 11, .14, 'raggio'); const q = .4 + .6 * E.q;
    if (K() < dt * 16 * q) { v1.set(-d[0] * .6, .7, -d[2] * .6).toArray(dr); E.p.metti(5, x, y, z, dr[0] * 3 + (K() - .5) * 4, 1 + K() * 3, dr[2] * 3 + (K() - .5) * 4, .3 + K() * .4, .010, .005, 1, BRACE, .6, 8); } if (K() < dt * 13 * q) E.p.metti(0, x, y, z, (K() - .5) * .5, 1 + K(), (K() - .5) * .5, 1 + K() * 1.4, .08, .5 + K() * .5, .4, K() < .5 ? GRIGIO : SCURO, .9, -.6); if (K() < dt * 14 * q) { FIAMMELLA[0] = .8; E.p.metti(6, x, y, z, 0, 1.2, 0, .3 + K() * .25, .06, .24, .9, FIAMMELLA, 1.2, -2.5); }
    if (y - E.ter.altezza(x, z) < .5 && K() < dt * 8) E.ma.nuova(x, z, .5, 0, .9);
  }
  svuota() { for (const o of this.piantati) o.t = 99; for (const o of this.tracce) o.t = 99; this.cavo.fase = 0; this.tiene = {}; this.eff.ma.svuota(); }
}
const GRIGIO = [.46, .44, .42], SCURO = [.06, .055, .05], FIAMMELLA = [.7, 1, .14], BRACE = [1, .62, .22];
