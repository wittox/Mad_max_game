// Polvere, fumo, sassolini, scintille e tracce delle gomme.
import * as T from 'three';
import { U, ATMOSFERA } from './luce.js';

const MAX = 420;
export class Particelle {
  constructor(tex, scena) {
    this.n = 0; this.max = MAX; this.L = []; this.lib = []; for (let i = 0; i < MAX; i++) this.lib.push({ vivo: false }); this.vivi = [];
    const g = this.geo = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (nome, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(nome, a); return a; };
    this.aP = mk('aP', 4); this.aC = mk('aC', 4); this.aR = mk('aR', 4); g.instanceCount = 0;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, uT: { value: tex } },
      vertexShader: `attribute vec4 aP, aC, aR; varying vec2 vU, vQ; varying vec4 vC; varying float vTipo, vRot; varying vec3 vMondo; varying float vOmb; uniform highp sampler2D uDatiT; uniform float uMeta;
        void main(){ vec4 c = viewMatrix * vec4(aP.xyz, 1.); float s = sin(aR.x), k = cos(aR.x); vec2 q = position.xy; vTipo = aR.y; vRot = aR.x;
          if (aR.y < 3.5) { vec2 r = mat2(k, s, -s, k) * q; c.xy += r * aP.w; vQ = r; vU = (q * .5 + .5) * .5 + vec2(mod(aR.y, 2.), floor(aR.y * .5)) * .5; }
          else { vec3 v = (viewMatrix * vec4(aR.xzw, 0.)).xyz; vec2 d = length(v.xy) > 1e-4 ? normalize(v.xy) : vec2(1., 0.); c.xyz += v * q.x * .5; c.xy += (d * q.x + vec2(-d.y, d.x) * q.y) * aP.w; vQ = q; vU = q; }
          vC = aC; if (aR.y < 3.5) vC.a *= smoothstep(1.5, 8., -c.z) * .62 + .38 * smoothstep(.4, 2.5, -c.z); vMondo = transpose(mat3(viewMatrix)) * c.xyz; vOmb = textureLod(uDatiT, (aP.xz + uMeta + .5) / (uMeta * 2. + 1.), 0.).b; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `varying vec2 vU, vQ; varying vec4 vC; varying float vTipo, vRot, vOmb; varying vec3 vMondo; uniform sampler2D uT; uniform highp sampler2D uH; ${ATMOSFERA}
        void main(){ vec3 c; float a; if (vTipo < 3.5) { vec2 u = vec2(vU.x / 3., vU.y); a = texture2D(uT, u + vec2(2. / 3., 0.)).r; a = pow(smoothstep(.03, 1., a), 1.35) * (1. - smoothstep(.35, 1., length(vQ))) * vC.a; float su = textureLod(uH, (vMondo.xz + cameraPosition.xz + uMeta + .5) / (uMeta * 2. + 1.), 0.).r; a *= smoothstep(0., .55, vMondo.y + cameraPosition.y - su); if (a < .004) discard;
            float R = texture2D(uT, u).r, A = texture2D(uT, u + vec2(1. / 3., 0.)).r; vec3 L = (viewMatrix * vec4(uSole, 0.)).xyz; float s = sin(-vRot), k = cos(-vRot); L.xy = mat2(k, s, -s, k) * L.xy;
            float l = (L.x > 0. ? R : 1. - R) * abs(L.x) + (L.y > 0. ? A : 1. - A) * abs(L.y); l /= abs(L.x) + abs(L.y) + .001; float contro = max(-L.z, 0.); l = mix(l * .9 + .1, 1., contro * .35);
            c = vC.rgb * vec3(1.10, .95, .80) * (mix(vec3(2.3, 1.55, .95), vec3(.17, .22, .37), uNotte) * l * vOmb * (1. + contro * contro * 1.4 * (1. - a)) + mix(vec3(.44, .40, .38), vec3(.030, .033, .055), uNotte) + vec3(1., .88, .70) * fascio(vMondo + cameraPosition) * .22); }
          else if (vTipo < 4.5) { a = (1. - smoothstep(.7, 1., length(vQ))) * vC.a; c = vC.rgb * (mix(vec3(1.6, 1.1, .7), vec3(.12, .16, .27), uNotte) * vOmb * (.5 + .5 * vQ.y) + mix(.30, .035, uNotte)); }
          else { a = 0.; float d = 1. - length(vQ); if (d < 0.) discard; gl_FragColor = vec4(vC.rgb * vC.a * d * 9., 0.);
            #include <tonemapping_fragment>
            gl_FragColor.a = 0.; return; }
          float f = 1. - exp(-length(vMondo) * uFoschia); c = mix(c, aria(vMondo), f); gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` });
    const o = this.o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 30; scena.add(o);
  }
  nuova(x, y, z, vx, vy, vz, o) { // o: {tipo,vita,r0,r1,a,col,attr,grav,spin}
    if (this.vivi.length >= this.max) { if (o.tipo < 4 && Math.random() < .5) return; this.vivi.shift().vivo = false; }
    const p = this.lib.find(q => !q.vivo); if (!p) return; Object.assign(p, { vivo: true, x, y, z, vx, vy, vz, t: 0, rot: Math.random() * 6.28, tipo: o.tipo === 0 ? (Math.random() * 4) | 0 : o.tipo, vita: o.vita, r0: o.r0, r1: o.r1, a: o.a, c: o.col, attr: o.attr, grav: o.grav || 0, spin: o.spin || 0, suolo: o.suolo, h: Math.random() }); this.vivi.push(p);
  }
  aggiorna(dt, cam, vento) {
    const V = this.vivi, c = cam.position, d = cam.getWorldDirection(this._d || (this._d = new T.Vector3()));
    for (let i = V.length - 1; i >= 0; i--) { const p = V[i]; p.t += dt; if (p.t >= p.vita) { p.vivo = false; V.splice(i, 1); continue; } const k = Math.exp(-p.attr * dt); if (p.tipo < 4) { p.vx = (p.vx - vento[0]) * k + vento[0]; p.vy *= k; p.vz = (p.vz - vento[1]) * k + vento[1]; } p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt; if (p.suolo !== undefined && p.y < p.suolo) { p.y = p.suolo; p.vy *= -.35; p.vx *= .6; p.vz *= .6; } p.d = (p.x - c.x) * d.x + (p.y - c.y) * d.y + (p.z - c.z) * d.z; }
    V.sort((a, b) => b.d - a.d); let n = 0, pieni = 0; const P = this.aP.array, C = this.aC.array, R = this.aR.array, tg = Math.tan(cam.fov * .00873);
    // Tetto alla polvere: vicino alla telecamera ogni sbuffo copre tutto lo schermo e disegnarne cento mette in ginocchio il telefono e nasconde l'auto.
    // Si contano gli "schermi pieni"; oltre max/16 (almeno 12) se ne disegna una parte, sempre gli stessi sbuffi e un po' più densi.
    for (const p of V) if (p.tipo < 4 && p.d > -1) { const h = (p.r0 + (p.r1 - p.r0) * Math.sqrt(p.t / p.vita)) / (Math.max(p.d, .3) * tg); pieni += Math.min(1, h) * Math.min(1, h / cam.aspect); }
    const tieni = Math.min(1, Math.max(12, this.max / 16) / (pieni + .01)), denso = Math.min(2, 1 / tieni);
    for (const p of V) { if (p.d < -1) continue; const t = p.t / p.vita, i = n * 4, r = p.r0 + (p.r1 - p.r0) * Math.sqrt(t), a0 = p.tipo < 4 ? p.a * Math.min(1, t * 9) * (1 - t) * (1 - t * .35) : p.tipo > 4.5 ? 1 - t : p.a, a = p.tipo < 4 && tieni < 1 ? (1 - Math.pow(1 - Math.min(1, a0), denso)) * Math.min(1, Math.max(0, (tieni * 1.1 - p.h) * 10)) : a0; if (a < .002 && p.tipo < 4) continue; P[i] = p.x; P[i + 1] = p.y + (p.tipo < 4 ? r * .30 : 0); P[i + 2] = p.z; P[i + 3] = r; C[i] = p.c[0]; C[i + 1] = p.c[1]; C[i + 2] = p.c[2]; C[i + 3] = a; if (p.tipo < 4) { R[i] = p.rot; R[i + 1] = p.tipo; } else { const q = p.tipo > 4.5 ? .022 : .006; R[i] = p.vx * q; R[i + 1] = p.tipo; R[i + 2] = p.vy * q; R[i + 3] = p.vz * q; } n++; }
    this.geo.instanceCount = n; for (const a of [this.aP, this.aC, this.aR]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}

const TR = 460, RU = 6;
export class Tracce { // strisce che seguono le ruote: nere sull'asfalto, solchi su terra e sabbia
  constructor(scena, t) {
    this.t = t; const n = RU * (TR + 1) * 2; this.P = new Float32Array(n * 3); this.Q = new Float32Array(n * 4); const I = [];
    for (let w = 0; w < RU; w++) for (let i = 0; i < TR; i++) { const a = (w * (TR + 1) + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', this.aP = new T.BufferAttribute(this.P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aQ', this.aQ = new T.BufferAttribute(this.Q, 4).setUsage(T.DynamicDrawUsage)); g.setIndex(I);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, side: T.DoubleSide, uniforms: U,
      vertexShader: 'attribute vec4 aQ; varying vec4 vQ; varying float vD; void main(){ vQ = aQ; vec4 p = viewMatrix * vec4(position, 1.); vD = length(p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec4 vQ; varying float vD; uniform float uFoschia; // x: lato -1..1, y: metri, z: forza, w: 0 gomma nera - 1 solco
        void main(){ float b = (1. - smoothstep(.80, 1., abs(vQ.x))), f = vQ.y * 9.; float tas = smoothstep(.25, .45, abs(fract(f + abs(vQ.x) * .8) - .5)); tas = mix(tas, .5, smoothstep(12., 30., vD));
          float ner = .60 * (.75 + .25 * sin(vQ.x * 14.)), sol = .20 + .22 * tas + .14 * smoothstep(.55, .95, abs(vQ.x)); float a = vQ.z * b * mix(ner, sol, vQ.w) * exp(-vD * .011);
          gl_FragColor = vec4(mix(vec3(1.), mix(vec3(.10), vec3(.34, .27, .22), vQ.w), a), 1.); }` });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; scena.add(o); this.w = Array.from({ length: RU }, () => ({ i: 0, giu: false, x: 0, z: 0, s: 0, ultimo: null }));
  }
  /** Si cambia mezzo: le tracce vecchie restano, quelle nuove non si attaccano alle vecchie. */
  stacca() { this.w.forEach((w, k) => { if (w.giu && w.i > 0) for (let s = 0; s < 2; s++) this.Q[((k * (TR + 1) + w.i - 1) * 2 + s) * 4 + 2] = 0; w.ultimo = null; w.giu = false; w.x = 1e6; }); this.aQ.needsUpdate = true; }
  aggiorna(v) {
    let sporco = false; this.Fz = v.Fz0;
    v.ruote.forEach((o, k) => {
      if (v.P.moto && k & 1) return; const w = this.w[k], t = this.t, scala = o.largo; let f = 0, tipo = 1;
      if (o.aTerra) { const morb = o.sup[1] * .75 + o.sup[2] + o.sup[3] * .08 + o.sup[4] * .5; tipo = morb > .4 ? 1 : 0; f = tipo ? morb * (.55 + Math.min(.45, o.vScorr * .06)) : Math.max(0, Math.min(1, (o.slip - .95) * .9)) * Math.min(1, o.vScorr / 2) * (.35 + o.carico / this.Fz * .6); }
      const cx = o.cx, cz = o.cz, d = Math.hypot(cx - w.x, cz - w.z); if (d > 4) { w.ultimo = null; if (w.giu && w.i > 0) for (let s = 0; s < 2; s++) this.Q[((k * (TR + 1) + w.i - 1) * 2 + s) * 4 + 2] = 0; } if (d < .24) return;
      const dx = (cx - w.x) / d, dz = (cz - w.z) / d; w.s += d; const prima = !w.ultimo; w.x = cx; w.z = cz; if (f < .02 && !w.giu) { w.ultimo = [cx, cz]; return; }
      const scrivi = (j, F) => { for (let s = 0; s < 2; s++) { const l = s ? 1 : -1, i = ((k * (TR + 1) + j) * 2 + s), x = cx + dz * scala * l, z = cz - dx * scala * l; this.P[i * 3] = x; this.P[i * 3 + 1] = t.altezza(x, z) + .022; this.P[i * 3 + 2] = z; this.Q[i * 4] = l; this.Q[i * 4 + 1] = w.s; this.Q[i * 4 + 2] = F; this.Q[i * 4 + 3] = tipo; } };
      if (w.i > TR) { for (let s = 0; s < 6; s++) { const a = k * (TR + 1) * 2 + TR * 2 + (s >> 1 ? 0 : 0) + (s & 1); void a; } w.i = 0; this.taglia(k, 0); }
      if (!w.giu || prima) { scrivi(w.i, 0); w.i++; if (w.i > TR) w.i = 0; }
      scrivi(w.i, f < .02 ? 0 : f); this.taglia(k, w.i + 1); w.i++; w.giu = f >= .02; w.ultimo = [cx, cz]; sporco = true;
    });
    if (sporco) { this.aP.needsUpdate = true; this.aQ.needsUpdate = true; }
  }
  taglia(k, j) { for (let q = j; q < j + 2 && q <= TR; q++) for (let s = 0; s < 2; s++) { const i = (k * (TR + 1) + q) * 2 + s; this.Q[i * 4 + 2] = 0; if (q === j && j > 0) { const p = i - 2; this.P[i * 3] = this.P[p * 3]; this.P[i * 3 + 1] = this.P[p * 3 + 1]; this.P[i * 3 + 2] = this.P[p * 3 + 2]; } } }
}

/** Impronte di stivali su terra, sabbia e sale: le ultime 160 */
export class Impronte {
  constructor(scena, t) {
    this.t = t; this.n = 160; this.k = 0; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, .5], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.A = new Float32Array(this.n * 4); this.B = new Float32Array(this.n * 4); this.aA = new T.InstancedBufferAttribute(this.A, 4).setUsage(T.DynamicDrawUsage); this.aB = new T.InstancedBufferAttribute(this.B, 4).setUsage(T.DynamicDrawUsage); g.setAttribute('aA', this.aA); g.setAttribute('aB', this.aB); g.instanceCount = 0; this.g = g;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, side: T.DoubleSide, uniforms: U,
      vertexShader: 'attribute vec4 aA, aB; varying vec2 vQ; varying float vF, vD; void main(){ float s = sin(aA.w), c = cos(aA.w); vec2 p = position.xz * vec2(.125, .31); vQ = position.xz * 2.; vQ.x *= aB.w; vec3 w = aA.xyz + vec3(p.x * c + p.y * s, 0., p.y * c - p.x * s); w.y += .014 - (aB.x * (w.x - aA.x) + aB.y * (w.z - aA.z)); vF = aB.z; vec4 q = viewMatrix * vec4(w, 1.); vD = length(q.xyz); gl_Position = projectionMatrix * q; }',
      fragmentShader: `varying vec2 vQ; varying float vF, vD; // suola e tacco, con le righe del carrarmato
        void main(){ vec2 q = vQ; q.x += .10 * q.y * q.y - .04; float su = length((q - vec2(.02, .36)) / vec2(.82, .60)), ta = length((q - vec2(0., -.66)) / vec2(.62, .32)), a = max(1. - smoothstep(.80, 1.02, su), 1. - smoothstep(.78, 1.04, ta)); float righe = .55 + .45 * step(.42, fract(q.y * 4.6)); righe = mix(righe, .8, smoothstep(4., 11., vD)); a *= righe * vF * exp(-vD * .035); gl_FragColor = vec4(mix(vec3(1.), vec3(.40, .33, .28), a), 1.); }` });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; scena.add(o);
  }
  nuova(x, z, rotta, lato, s) { const f = Math.min(1, s[1] * .55 + s[2] * .85 + s[4] * .30); if (f < .12) return; const n = this.t.normale(x, z), i = this.k * 4; this.k = (this.k + 1) % this.n; this.A.set([x, this.t.suolo(x, z), z, rotta], i); this.B.set([n[0] / n[1], n[2] / n[1], f, lato], i); this.g.instanceCount = Math.min(this.n, this.g.instanceCount + 1); this.aA.needsUpdate = this.aB.needsUpdate = true; }
}

const COL = { asfalto: [.42, .40, .38], terra: [.52, .37, .245], sabbia: [.68, .49, .315], roccia: [.47, .33, .25], sale: [.86, .82, .76], fumo: [.62, .60, .58] }, ORD = [COL.asfalto, COL.terra, COL.sabbia, COL.roccia, COL.sale], K = Math.random;
export class Effetti {
  constructor(tex, scena, t) { this.p = new Particelle(tex, scena); this.t = new Tracce(scena, t); this.im = new Impronte(scena, t); this.ter = t; this.q = 1; this.vento = [1.1, -.6]; this._s = [0, 0, 0, 0, 0]; this.mezzo({}); }
  /** Nuovo mezzo: si azzerano i conti delle sue ruote e si imparano i suoi scarichi. */
  mezzo(def) { this.acc = Array(RU).fill(0); this.accS = Array(RU).fill(0); this.giu = Array(RU).fill(true); this.fumi = (def.fumo || []).flatMap(f => f.due ? [f, { ...f, p: [-f.p[0], f.p[1], f.p[2]] }] : [f]).map(f => ({ ...f, a: 0 })); this.gp = 0; this.t.stacca(); }
  /** Un piede che tocca terra: sbuffo di polvere e, dove è morbido, l'impronta. lato: 1 sinistro, -1 destro */
  passo(x, y, z, rotta, lato, s, forza, terreno) { const pol = s[1] * .8 + s[2] + s[4] * .5; if (terreno) this.im.nuova(x, z, rotta, lato, s); if (pol > .15 && forza > .15) for (let n = Math.ceil(forza * 2.4 * this.q); n > 0; n--) this.p.nuova(x + (K() - .5) * .14, y + .05, z + (K() - .5) * .14, (K() - .5) * .7 - Math.sin(rotta) * forza * .5, .15 + K() * .4 * forza, (K() - .5) * .7 - Math.cos(rotta) * forza * .5, { tipo: 0, vita: .6 + K() * .7, r0: .05, r1: .22 + K() * .30 * forza, a: .30 * pol * forza, col: this.polveredi(s), attr: 2.4, spin: K() - .5, grav: -.03 }); }
  polveredi(s) { return [0, 1, 2].map(j => { let c = 0, t = 1e-6; for (let k = 0; k < 5; k++) { c += ORD[k][j] * s[k]; t += s[k]; } return c / t * (.9 + K() * .2); }); }
  aggiorna(dt, v, cam, urti) {
    const R = v.R, vx = v.vel[0], vz = v.vel[2], P = this.p, k = v.kmh, nr = 4 / v.ruote.length;
    const moto = !!v.P.moto; v.ruote.forEach((o, i) => {
      if (moto && i & 1) return; // la moto ha due contatti per ruota: ne basta uno
      if (!o.aTerra) { this.giu[i] = false; return; } const s = o.sup, G = Math.max(.9, Math.min(2.6, o.r / .34)), pol = s[0] * .04 + s[1] * .8 + s[2] * 1.0 + s[3] * .22 + s[4] * .5, sc = Math.min(o.vScorr, 22), cx = o.cx - R[6] * .22 * G, cy = o.cy + .06, cz = o.cz - R[8] * .22 * G, st = o.largo * 1.1;
      // ricaduta da un salto: una nuvola attorno alla ruota
      if (!this.giu[i]) { this.giu[i] = true; if (o.velCompr > 1.3 && pol > .15) for (let n = Math.min(7, o.velCompr * 2.2) * this.q + 1 | 0; n > 0; n--) { const a = K() * 6.28, f = 1.5 + K() * 2.5; P.nuova(o.cx, cy, o.cz, vx * .35 + Math.cos(a) * f, .4 + K() * .9, vz * .35 + Math.sin(a) * f, { tipo: 0, vita: 1.2 + K() * 1.2, r0: .3 * G, r1: (1.5 + K() * 1.4) * G, a: .5 * pol, col: this.polveredi(s), attr: 2.2, spin: K() - .5, grav: -.05 }); } }
      // polvere: cresce con velocità, slittamento e tipo di terreno
      const rit = pol * (Math.max(0, k - 14) * .16 + sc * 2.6) * (o.ant ? .45 : 1) * this.q * nr; this.acc[i] += Math.min(rit, 42) * dt;
      while (this.acc[i] > 1) { this.acc[i]--; const c = this.polveredi(s), fo = Math.min(1, .35 + k / 110 + sc * .05), sp = -Math.sign(o.omega || 1) * sc * .20;
        P.nuova(cx + (K() - .5) * st * 2, cy, cz + (K() - .5) * st * 2, vx * .22 + R[6] * sp + (K() - .5) * 1.5, .5 + K() * 1.2 + sc * .07, vz * .22 + R[8] * sp + (K() - .5) * 1.5, { tipo: 0, vita: 1.5 + K() * 1.9 * fo, r0: .24 * G, r1: (1.4 + 2.5 * fo * (.6 + K() * .7)) * Math.sqrt(G), a: .20 + .38 * fo * pol, col: c, attr: 1.5, spin: (K() - .5) * .8, grav: -.05 }); }
      // fumo di gomma sull'asfalto e sulla roccia
      const du = s[0] + s[3] * .5, fu = du * Math.max(0, o.slip - 1.25) * Math.min(1, o.vScorr / 3.5); this.accS[i] += Math.min(fu * 16, 17) * this.q * nr * dt;
      while (this.accS[i] > 1) { this.accS[i]--; P.nuova(cx + (K() - .5) * st, cy, cz + (K() - .5) * st, vx * .25 + (K() - .5) * 1.4, .7 + K() * .8, vz * .25 + (K() - .5) * 1.4, { tipo: 0, vita: 1.6 + K() * 1.6, r0: .2 * G, r1: (1.7 + K() * 1.7) * Math.sqrt(G), a: .20, col: COL.fumo, attr: 1.3, spin: (K() - .5), grav: -.35 }); }
      // sassolini lanciati
      if ((s[1] + s[2] * .7 + s[4] * .6) > .5 && sc > 3 && K() < sc * dt * 3.2 * this.q * nr) { const l = K() - .5, f = sc * (.25 + K() * .35); P.nuova(cx, cy, cz, vx * .4 - R[6] * f + R[0] * l * 4, 1.2 + K() * 3.4, vz * .4 - R[8] * f + R[2] * l * 4, { tipo: 4, vita: .9, r0: (.010 + K() * .020) * Math.sqrt(G), r1: .012, a: 1, col: s[4] > .5 ? [.6, .56, .5] : [.34, .25, .18], attr: .2, grav: 9.8, suolo: o.cy + .01 }); }
    });
    // moto molto piegata sul duro: la pedana gratta e fa scintille
    if (moto && k > 35 && !v.caduta && Math.abs(v.rollio) > .70 && v.ruote[2].aTerra && v.ruote[2].sup[0] + v.ruote[2].sup[3] > .5 && K() < dt * 26 * this.q) { const l = v.rollio > 0 ? -1 : 1, x = l * .27, y = .32; P.nuova(v.pos[0] + R[0] * x + R[3] * y, v.ruote[2].cy + .03, v.pos[2] + R[2] * x + R[5] * y, vx * .55 + (K() - .5) * 3, .6 + K() * 2, vz * .55 + (K() - .5) * 3, { tipo: 5, vita: .2 + K() * .3, r0: .009, r1: .005, a: 1, col: [1, .52, .16], attr: .3, grav: 9.8 }); }
    // fumo nero dagli scarichi: tanto quando si affonda il pedale, poco a regime
    const dg = Math.max(0, v.gasEff - this.gp); this.gp += (v.gasEff - this.gp) * Math.min(1, dt * 2.2);
    if (!v.spento) for (const f of this.fumi) { f.a += (dg * 26 + v.gasEff * 5 + 1.2) * (f.quanto || 1) * this.q * dt * Math.min(1, 3 / this.fumi.length); while (f.a > 1) { f.a--; const [x, y, z] = f.p, forte = Math.min(1, dg * 1.6 + v.gasEff * .35 + .1); P.nuova(v.pos[0] + R[0] * x + R[3] * y + R[6] * z, v.pos[1] + R[1] * x + R[4] * y + R[7] * z, v.pos[2] + R[2] * x + R[5] * y + R[8] * z, vx * .82 + (K() - .5) * .6, v.vel[1] * .6 + 2.2 + forte * 2.6, vz * .82 + (K() - .5) * .6, { tipo: 0, vita: .7 + K() * .7, r0: f.r || .10, r1: .7 + forte * 1.0, a: .12 + .38 * forte, col: f.col || [.05, .045, .04], attr: 1.6, spin: (K() - .5) * 1.4, grav: -.6 }); } }
    for (const u of urti) if (u.vt > 3 && (u.liv !== 0 || u.vt > 8) || u.vn > 4) { const n = Math.min(9, 1 + u.vt * .35 + u.vn * .5); this.ter.superficie(u.x, u.z, this._s); if (u.liv !== 0 || this._s[2] < .4) for (let i = 0; i < n; i++) P.nuova(u.x, u.y, u.z, u.vx * .55 + (K() - .5) * 5, 1 + K() * 4, u.vz * .55 + (K() - .5) * 5, { tipo: 5, vita: .25 + K() * .45, r0: .011, r1: .006, a: 1, col: [1, .52, .16], attr: .3, grav: 9.8 });
      if (u.liv !== 2 && K() < .5) P.nuova(u.x, u.y, u.z, u.vx * .2, .8, u.vz * .2, { tipo: 0, vita: 1.4, r0: .3, r1: 2, a: .3, col: this.polveredi(this._s), attr: 1.5 }); }
    v.scoppio = 0; this.t.aggiorna(v); P.aggiorna(dt, cam, this.vento);
  }
}
