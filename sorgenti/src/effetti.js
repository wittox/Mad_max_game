// Polvere, fumo, fuoco, sassolini, scintille, scoppi, tracce delle gomme e macchie per terra.
import * as T from 'three';
import { U, ATMOSFERA } from './luce.js';

const MAX = 640; // in Alta; le altre qualità ne chiedono meno
const OP = { tipo: 0, vita: 1, r0: .1, r1: 1, a: 1, col: null, attr: 1, grav: 0, spin: 0, suolo: undefined }; // sempre lo stesso: niente roba nuova a ogni sbuffo
export class Particelle {
  constructor(tex, scena) {
    this._max = MAX; this.lib = []; for (let i = 0; i < MAX; i++) this.lib.push({ vivo: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, d: 0 }); this.vivi = []; this.ordine = (a, b) => b.d - a.d;
    const g = this.geo = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (nome, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(nome, a); return a; };
    this.aP = mk('aP', 4); this.aC = mk('aC', 4); this.aR = mk('aR', 4); g.instanceCount = 0;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, uT: { value: tex } },
      vertexShader: `attribute vec4 aP, aC, aR; varying vec2 vU, vQ; varying vec4 vC; varying float vTipo, vRot; varying vec3 vMondo; varying float vOmb; uniform highp sampler2D uDatiT; uniform float uMeta;
        void main(){ vec4 c = viewMatrix * vec4(aP.xyz, 1.); float s = sin(aR.x), k = cos(aR.x); vec2 q = position.xy; vTipo = aR.y; vRot = aR.x;
          if (aR.y < 3.5) { vec2 r = mat2(k, s, -s, k) * q; c.xy += r * aP.w; vQ = r; vU = (q * .5 + .5) * .5 + vec2(mod(aR.y, 2.), floor(aR.y * .5)) * .5; }
          else { vec3 v = (viewMatrix * vec4(aR.xzw, 0.)).xyz; float lar = aR.y < 4.5 ? max(aP.w, min(-c.z * .0016, aP.w * 3.2)) : aP.w; vec2 d = length(v.xy) > 1e-4 ? normalize(v.xy) : vec2(1., 0.); if (aR.y > 5.5 && length(v) > aP.w * 3.) v *= aP.w * 3. / length(v); float go = aR.y < 4.5 && aC.b > aC.r * 1.2 ? 1. : 0.; c.xyz += v * q.x * (.5 + go * 1.1); c.xy += (d * q.x + vec2(-d.y, d.x) * q.y * (1. - go * .45 * (.6 + .4 * q.x))) * lar; vQ = q; vU = q; if (aR.y > 5.5) vU = (q.yx * .5 + .5) * .5 + vec2(mod(aR.y, 2.), floor((aR.y - 6.) * .5)) * .5; }
          vC = aC; if (aR.y < 3.5) vC.a *= smoothstep(1.5, 8., -c.z) * .62 + .38 * smoothstep(.4, 2.5, -c.z); vMondo = transpose(mat3(viewMatrix)) * c.xyz; vOmb = textureLod(uDatiT, (aP.xz + uMeta + .5) / (uMeta * 2. + 1.), 0.).b; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `varying vec2 vU, vQ; varying vec4 vC; varying float vTipo, vRot, vOmb; varying vec3 vMondo; uniform sampler2D uT; uniform highp sampler2D uH; ${ATMOSFERA}
        void main(){ vec3 c; float a; if (vTipo < 3.5) { vec2 u = vec2(vU.x / 3., vU.y); a = texture2D(uT, u + vec2(2. / 3., 0.)).r; a = pow(smoothstep(.03, 1., a), 1.35) * (1. - smoothstep(.35, 1., length(vQ))) * vC.a; float su = textureLod(uH, (vMondo.xz + cameraPosition.xz + uMeta + .5) / (uMeta * 2. + 1.), 0.).r; a *= smoothstep(0., .55, vMondo.y + cameraPosition.y - su); if (a < .004) discard;
            float R = texture2D(uT, u).r, A = texture2D(uT, u + vec2(1. / 3., 0.)).r; vec3 L = (viewMatrix * vec4(uSole, 0.)).xyz; float s = sin(-vRot), k = cos(-vRot); L.xy = mat2(k, s, -s, k) * L.xy;
            float l = (L.x > 0. ? R : 1. - R) * abs(L.x) + (L.y > 0. ? A : 1. - A) * abs(L.y); l /= abs(L.x) + abs(L.y) + .001; float contro = max(-L.z, 0.); l = mix(l * .9 + .1, 1., contro * .22);
            c = vC.rgb * vec3(1.10, .95, .80) * (mix(vec3(2.3, 1.55, .95), vec3(.17, .22, .37), uNotte) * l * vOmb * (1. + contro * contro * .75 * (1. - a) * (1. - a)) + mix(vec3(.44, .40, .38), vec3(.030, .033, .055), uNotte) + vec3(1., .88, .70) * fascio(vMondo + cameraPosition) * .22); }
          else if (vTipo < 4.5) { a = (1. - smoothstep(.7, 1., length(vQ))) * vC.a; c = vC.rgb * (mix(vec3(1.6, 1.1, .7), vec3(.12, .16, .27), uNotte) * vOmb * (.5 + .5 * vQ.y) + mix(.30, .035, uNotte)); }
          else if (vTipo > 5.5) { // fuoco di cherosene: lingue strappate, giallo solo nel cuore, poi arancio scuro e rosso sporco. vC = età, calore, luce, quanto copre
            float e = vC.r, q = length(vec2(vQ.x > 0. ? vQ.x : vQ.x * .9, vQ.y * (1. + .35 * max(-vQ.x, 0.)))); if (q > 1.) discard; vec2 u = vec2(vU.x / 3., vU.y); float den = texture2D(uT, u + vec2(2. / 3., 0.)).r, ril = texture2D(uT, u).r, fi = texture2D(uT, vec2(fract(vU.y * 1.7 + e) * .32, fract(vU.x * 1.7 + e * .4))).r;
            float f = den * 1.05 * (1. - smoothstep(.22, 1., q)) + (ril - .5) * .55 + (fi - .5) * .50, k = smoothstep(e * .42, e * .42 + .46, f) * smoothstep(0., .25, den); if (k < .012) discard;
            float cal = clamp((ril * .55 + fi * .55) * 1.05 + vC.g * .55 - .42 - e * .62 - q * .42, 0., 1.); c = mix(vec3(.10, .008, .001), vec3(.78, .105, .008), smoothstep(0., .34, cal)); c = mix(c, vec3(1.9, .52, .05), smoothstep(.30, .66, cal)); c = mix(c, vec3(3.0, 1.75, .50), smoothstep(.72, 1., cal));
            a = k * vC.a; float co = mix(.20, .82, smoothstep(.05, .55, cal)) * smoothstep(0., .5, k); gl_FragColor = vec4(c * vC.b * mix(1.25, .95, uNotte), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor = vec4(gl_FragColor.rgb * a, a * co); return; }
          else { a = 0.; float d = 1. - length(vQ); if (d < 0.) discard; gl_FragColor = vec4(vC.rgb * vC.a * d * 9., 0.);
            #include <tonemapping_fragment>
            gl_FragColor.a = 0.; return; }
          float f = 1. - exp(-length(vMondo) * uFoschia); c = mix(c, aria(vMondo), f); gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` });
    const o = this.o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 30; scena.add(o);
  }
  /** Quante al massimo: la qualità Alta (420) ne può avere di più */
  get max() { return this._max; } set max(n) { this._max = n >= 420 ? MAX : n; }
  /** Come nuova(), ma senza costruire un oggetto per ogni sbuffo. tipo: 0 polvere e fumo, 4 sasso o goccia, 5 scintilla, 6 fuoco (per il fuoco col = [calore, luce, tiratura]) */
  metti(tipo, x, y, z, vx, vy, vz, vita, r0, r1, a, col, attr = 1, grav = 0, suolo = undefined) { OP.tipo = tipo; OP.vita = vita; OP.r0 = r0; OP.r1 = r1; OP.a = a; OP.col = col; OP.attr = attr; OP.grav = grav; OP.spin = tipo === 0 ? Math.random() - .5 : 0; OP.suolo = suolo; this.nuova(x, y, z, vx, vy, vz, OP); }
  nuova(x, y, z, vx, vy, vz, o) { // o: {tipo,vita,r0,r1,a,col,attr,grav,spin}
    if (this.vivi.length >= this.max) { if (o.tipo < 4 && Math.random() < .5) return; const v = this.vivi.shift(); v.vivo = false; this.lib.push(v); }
    const p = this.lib.pop(); if (!p) return; p.vivo = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.t = 0; p.rot = Math.random() * 6.28; p.tipo = o.tipo === 0 ? (Math.random() * 4) | 0 : o.tipo === 6 ? 6 + ((Math.random() * 4) | 0) : o.tipo; p.vita = o.vita; p.r0 = o.r0; p.r1 = o.r1; p.a = o.a; const c = p.c || (p.c = [0, 0, 0]); c[0] = o.col[0]; c[1] = o.col[1]; c[2] = o.col[2]; p.attr = o.attr; p.grav = o.grav || 0; p.spin = o.spin || 0; p.suolo = o.suolo; p.h = Math.random(); this.vivi.push(p);
  }
  aggiorna(dt, cam, vento) {
    const V = this.vivi, c = cam.position, d = cam.getWorldDirection(this._d || (this._d = new T.Vector3()));
    for (let i = V.length - 1; i >= 0; i--) { const p = V[i]; p.t += dt; if (p.t >= p.vita) { p.vivo = false; V.splice(i, 1); this.lib.push(p); continue; } const k = Math.exp(-p.attr * dt); if (p.tipo < 4 || p.tipo > 5.5) { p.vx = (p.vx - vento[0]) * k + vento[0]; p.vy *= k; p.vz = (p.vz - vento[1]) * k + vento[1]; } p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt; if (p.suolo !== undefined && p.y < p.suolo) { p.y = p.suolo; p.vy *= -.35; p.vx *= .6; p.vz *= .6; } p.d = (p.x - c.x) * d.x + (p.y - c.y) * d.y + (p.z - c.z) * d.z; }
    V.sort(this.ordine); let n = 0, pieni = 0; const P = this.aP.array, C = this.aC.array, R = this.aR.array, tg = Math.tan(cam.fov * .00873);
    // Tetto alla polvere: vicino alla telecamera ogni sbuffo copre tutto lo schermo e disegnarne cento mette in ginocchio il telefono e nasconde l'auto.
    // Si contano gli "schermi pieni"; oltre max/16 (almeno 12) se ne disegna una parte, sempre gli stessi sbuffi e un po' più densi.
    for (const p of V) if (p.tipo < 4 && p.d > -1) { const h = (p.r0 + (p.r1 - p.r0) * Math.sqrt(p.t / p.vita)) / (Math.max(p.d, .3) * tg); pieni += Math.min(1, h) * Math.min(1, h / cam.aspect); }
    const tieni = Math.min(1, Math.max(12, this.max / 16) / (pieni + .01)), denso = Math.min(2, 1 / tieni);
    for (const p of V) { if (p.d < -1) continue; const t = p.t / p.vita, i = n * 4, r = p.r0 + (p.r1 - p.r0) * Math.sqrt(t), a0 = p.tipo < 4 ? p.a * Math.min(1, t * 9) * (1 - t) * (1 - t * .35) : p.tipo > 5.5 ? p.a * Math.min(1, t * 14) * Math.min(1, (1 - t) * 5) : p.tipo > 4.5 ? 1 - t : p.a, a = p.tipo < 4 && tieni < 1 ? (1 - Math.pow(1 - Math.min(1, a0), denso)) * Math.min(1, Math.max(0, (tieni * 1.1 - p.h) * 10)) : a0; if (a < .002 && p.tipo < 4) continue; P[i] = p.x; P[i + 1] = p.y + (p.tipo < 4 ? r * .30 : 0); P[i + 2] = p.z; P[i + 3] = r; C[i] = p.c[0]; C[i + 1] = p.c[1]; C[i + 2] = p.c[2]; C[i + 3] = a; if (p.tipo < 4) { R[i] = p.rot; R[i + 1] = p.tipo; } else if (p.tipo > 5.5) { const q = p.c[2]; C[i] = t; C[i + 1] = p.c[0]; C[i + 2] = p.c[1]; R[i] = p.vx * q; R[i + 1] = p.tipo; R[i + 2] = (p.vy + 1.2) * q; R[i + 3] = p.vz * q; } else { const q = p.tipo > 4.5 ? .022 : .008; R[i] = p.vx * q; R[i + 1] = p.tipo; R[i + 2] = p.vy * q; R[i + 3] = p.vz * q; } n++; }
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

/** Macchie sul terreno: bruciato e sangue. Ognuna è un quadretto di 7 x 7 punti appoggiato alla terra, calcolato una volta sola. */
const MQ = 7, MN = 40;
export class Macchie {
  constructor(scena, t) {
    this.t = t; this.k = 0; const n = MN * MQ * MQ, I = []; this.P = new Float32Array(n * 3); this.Q = new Float32Array(n * 4); this.D = Array.from({ length: MN }, () => ({ x: 1e9, z: 0, r: 0, tipo: 0, t: 0, forza: 0 }));
    for (let m = 0; m < MN; m++) for (let j = 0; j < MQ - 1; j++) for (let i = 0; i < MQ - 1; i++) { const a = m * MQ * MQ + j * MQ + i; I.push(a, a + MQ, a + 1, a + 1, a + MQ, a + MQ + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', this.aP = new T.BufferAttribute(this.P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aQ', this.aQ = new T.BufferAttribute(this.Q, 4).setUsage(T.DynamicDrawUsage)); g.setIndex(I);
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, side: T.DoubleSide, uniforms: U,
      vertexShader: 'attribute vec4 aQ; varying vec4 vQ; varying float vD; void main(){ vQ = aQ; vec4 p = viewMatrix * vec4(position, 1.); vD = length(p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec4 vQ; varying float vD; // xy: posto -1..1, z: seme + 0 bruciato, + 10 sangue, w: forza
        float r1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float ru(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(r1(i), r1(i + vec2(1., 0.)), f.x), mix(r1(i + vec2(0., 1.)), r1(i + 1.), f.x), f.y); }
        void main(){ float s = fract(vQ.z) * 40., sangue = step(5., vQ.z), n = ru(vQ.xy * 3. + s), m = ru(vQ.xy * 9. + s), l = length(vQ.xy), a = atan(vQ.y, vQ.x), raggi = ru(vec2(a * 5., s)); float b = 1. - smoothstep(.25, .95, l + (n - .5) * .5 + (raggi - .5) * .35 * l); b *= .72 + .4 * m;
          float gocce = smoothstep(.70, .80, ru(vQ.xy * 7. + s * 1.7)) * (1. - smoothstep(.55, .95, l)), pozza = 1. - smoothstep(.26, .40, l + (n - .5) * .42 + (raggi - .5) * .75 * l); b = mix(b, max(gocce * .8, pozza), sangue); b = clamp(b, 0., 1.) * vQ.w * (1. - smoothstep(.9, 1., max(abs(vQ.x), abs(vQ.y)))) * exp(-vD * .004);
          gl_FragColor = vec4(mix(vec3(1.), mix(vec3(.13, .11, .10), vec3(.22, .29, .36), sangue), b), 1.); }` });
    const o = this.o = new T.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = 4; o.visible = false; this.nuovo = true; o.onAfterRender = () => { this.nuovo = false; }; scena.add(o);
  }
  /** tipo: 0 bruciato, 1 sangue. Una macchia bruciata quasi nello stesso posto non se ne aggiunge un'altra. */
  nuova(x, z, r, tipo = 0, forza = 1) {
    for (const d of this.D) if (d.tipo === tipo && Math.hypot(d.x - x, d.z - z) < d.r * .45 && r < d.r * 1.3) return; const k = this.k, d = this.D[k]; this.k = (k + 1) % MN; d.x = x; d.z = z; d.r = r; d.tipo = tipo; d.t = 0; d.forza = forza; const s = K() * .99 + tipo * 10, c = Math.cos(s * 9), e = Math.sin(s * 9);
    for (let j = 0; j < MQ; j++) for (let i = 0; i < MQ; i++) { const n = k * MQ * MQ + j * MQ + i, u = i / (MQ - 1) * 2 - 1, v = j / (MQ - 1) * 2 - 1, px = x + (u * c + v * e) * r, pz = z + (v * c - u * e) * r; this.P[n * 3] = px; this.P[n * 3 + 1] = this.t.altezza(px, pz) + .03; this.P[n * 3 + 2] = pz; this.Q[n * 4] = u; this.Q[n * 4 + 1] = v; this.Q[n * 4 + 2] = s; this.Q[n * 4 + 3] = forza; }
    for (const [a, q] of [[this.aP, 3], [this.aQ, 4]]) { if (!this.nuovo) a.addUpdateRange(k * MQ * MQ * q, MQ * MQ * q); a.needsUpdate = true; } this.o.visible = true;
  }
  svuota() { this.Q.fill(0); this.aP.clearUpdateRanges(); this.aQ.clearUpdateRanges(); this.nuovo = true; // finché non si è ridisegnato una volta si mandano tutte
    for (const d of this.D) d.x = 1e9; this.o.visible = false; }
}

const COL = { asfalto: [.42, .40, .38], terra: [.52, .37, .245], sabbia: [.68, .49, .315], roccia: [.47, .33, .25], sale: [.86, .82, .76], fumo: [.62, .60, .58] }, ORD = [COL.asfalto, COL.terra, COL.sabbia, COL.roccia, COL.sale], K = Math.random;
const NERO = [.030, .027, .025], CENERE = [.13, .12, .112], RENA = [.62, .44, .285], TERRA = [.30, .21, .135], SANGUE = [.046, .068, .088], SPRUZZO = [.085, .118, .142], VIVA = [1, .52, .16], SCAGLIA = [.15, .062, .030], VETRO = [.45, .52, .50], FUOCO = [0, 1, .1], SPARO = [1.25, 1.3, .02];
export class Effetti {
  constructor(tex, scena, t) { this.p = new Particelle(tex, scena); this.t = new Tracce(scena, t); this.im = new Impronte(scena, t); this.ma = new Macchie(scena, t); this.dt = .016; this.luci = []; this._l = Array.from({ length: 10 }, () => ({ k: null, x: 0, y: 0, z: 0, r: 0, f: 0, t: 9, d: 1, v: [0, 0, 0, 0, 0] })); this._u = [-1, -1, -1]; this._w = [0, 0, 0]; this._av = 0; this._af = 0; this.ter = t; this.q = 1; this.vento = [1.1, -.6]; this._s = [0, 0, 0, 0, 0]; this.mezzo({}); }
  /** Nuovo mezzo: si azzerano i conti delle sue ruote e si imparano i suoi scarichi. */
  mezzo(def) { this.acc = Array(RU).fill(0); this.accS = Array(RU).fill(0); this.giu = Array(RU).fill(true); this.fumi = (def.fumo || []).flatMap(f => f.due ? [f, { ...f, p: [-f.p[0], f.p[1], f.p[2]] }] : [f]).map(f => ({ ...f, a: 0 })); this.gp = 0; this.t.stacca(); }
  /** Un piede che tocca terra: sbuffo di polvere e, dove è morbido, l'impronta. lato: 1 sinistro, -1 destro */
  passo(x, y, z, rotta, lato, s, forza, terreno) { const pol = s[1] * .8 + s[2] + s[4] * .5; if (terreno) this.im.nuova(x, z, rotta, lato, s); if (pol > .15 && forza > .15) for (let n = Math.ceil(forza * 2.4 * this.q); n > 0; n--) this.p.nuova(x + (K() - .5) * .14, y + .05, z + (K() - .5) * .14, (K() - .5) * .7 - Math.sin(rotta) * forza * .5, .15 + K() * .4 * forza, (K() - .5) * .7 - Math.cos(rotta) * forza * .5, { tipo: 0, vita: .6 + K() * .7, r0: .05, r1: .22 + K() * .30 * forza, a: .30 * pol * forza, col: this.polveredi(s), attr: 2.4, spin: K() - .5, grav: -.03 }); }
  polveredi(s) { return [0, 1, 2].map(j => { let c = 0, t = 1e-6; for (let k = 0; k < 5; k++) { c += ORD[k][j] * s[k]; t += s[k]; } return c / t * (.9 + K() * .2); }); }
  /** Una luce che si spegne in dura secondi. chiave: chi la richiama a ogni quadro con lo stesso nome la tiene accesa, senza accenderne altre */
  luce(x, y, z, r, f, dura = .1, chiave = null) { let q = null, v = -1; for (const l of this._l) { if (chiave !== null && l.k === chiave && l.t < l.d) { q = l; break; } const u = l.t / l.d; if (u > v) { v = u; q = l; } } q.k = chiave; q.x = x; q.y = y; q.z = z; q.r = r; q.f = f; q.t = 0; q.d = dura; }
  /** Dopo posti.aggiorna e prima di disegnare: mette le luci più forti al posto dei fuochi più lontani fra i quattro che illuminano davvero (servono solo di notte) */
  illumina(cam) {
    const F = U.uFuochi.value, R = U.uFuochiR.value; for (let i = 0; i < 3; i++) { const j = this._u[i]; if (j >= 0 && F[j].w === this._w[i]) F[j].w = 0; this._u[i] = -1; } if (U.uNotte.value < .5 || !this.luci.length) return; const L = this.luci, c = cam.position;
    for (let n = 0; n < 3; n++) { let b = null, m = .05; for (const l of L) if (!l.usata) { const s = l[4] * l[3] / (8 + Math.hypot(l[0] - c.x, l[1] - c.y, l[2] - c.z)); if (s > m) { m = s; b = l; } } if (!b) break; b.usata = true;
      let j = 0, p = 1e9; for (let i = 0; i < 4; i++) { if (this._u.includes(i)) continue; const f = F[i], s = f.w <= 0 ? -1 : f.w * R.getComponent(i) / (100 + (f.x - c.x) ** 2 + (f.z - c.z) ** 2); if (s < p) { p = s; j = i; } } F[j].set(b[0], b[1], b[2], b[4]); R.setComponent(j, b[3] * b[3]); this._u[n] = j; this._w[n] = b[4]; } for (const l of L) l.usata = false;
  }
  /** Colonna e anello di sabbia: r = quanto è largo ciò che esce, su = quanto in alto la porta (0..2) */
  sabbia(p, r = 1, su = 1) {
    const P = this.p, q = .35 + .65 * this.q, y = this.ter.altezza(p[0], p[2]), R = Math.sqrt(r), v = 2.6 + su * 5.6 * R; let n = (12 + 7 * R) * q | 0;
    for (let i = 0; i < n; i++) { const a = K() * 6.28, d = K() * r * .55, u = i / n; P.metti(0, p[0] + Math.cos(a) * d, y + .1 + u * r * .5, p[2] + Math.sin(a) * d, Math.cos(a) * (.5 + K()) * R * (1 - u * .45), v * (.20 + .80 * u) * (.92 + K() * .16), Math.sin(a) * (.5 + K()) * R * (1 - u * .45), (1.35 - u * .55 + K() * .35) * Math.sqrt(R), r * (.30 - .10 * u), r * (.95 - .30 * u + K() * .35), .92 - .30 * u, RENA, 1.1, 7); }
    n = (8 + 5 * R) * q | 0; for (let i = 0; i < n; i++) { const a = (i + K()) / n * 6.283, f = (2.4 + K() * 1.8) * R; P.metti(0, p[0] + Math.cos(a) * r * .8, y + .1, p[2] + Math.sin(a) * r * .8, Math.cos(a) * f, .5 + K() * .8, Math.sin(a) * f, 1.3 + K() * 1.3, r * .22, r * (.8 + K() * .7), .55, RENA, 1.9, .05); }
    n = (13 + 9 * R) * q | 0; for (let i = 0; i < n; i++) { const a = K() * 6.28, f = (1 + K() * 2.6) * R; P.metti(4, p[0] + Math.cos(a) * r * .6, y + .15, p[2] + Math.sin(a) * r * .6, Math.cos(a) * f, v * (.45 + K() * .75), Math.sin(a) * f, 1.1 + K() * .6, (.024 + K() * .050) * R, .012, 1, K() < .6 ? RENA : TERRA, .3, 9.8, y); }
  }
  /** Sangue blu-grigio: poche gocce pesanti, un velo, e dove cade la macchia */
  schizzo(p, dir, quanto = .5) {
    const P = this.p, q = .4 + .6 * this.q, y = this.ter.altezza(p[0], p[2]), v = 2 + quanto * 3.4, n = (5 + quanto * 22) * q | 0; for (let i = 0; i < n; i++) { const f = v * (.3 + K()); P.metti(4, p[0], p[1], p[2], dir[0] * f + (K() - .5) * v * .9, dir[1] * f + .8 + K() * 2.4, dir[2] * f + (K() - .5) * v * .9, .9, .018 + K() * K() * .046 * (.6 + quanto), .012, 1, K() < .7 ? SANGUE : SPRUZZO, .25, 9.8, y); }
    for (let i = 2 + (quanto * 7 * q | 0); i > 0; i--) P.metti(0, p[0], p[1], p[2], dir[0] * v * .5 + (K() - .5), dir[1] * v * .4 + .5, dir[2] * v * .5 + (K() - .5), .35 + K() * .35, .08, .25 + quanto * .55 * (.5 + K()), .8, K() < .5 ? SANGUE : SPRUZZO, 3, 2.5);
    if (quanto > .2 && p[1] - y < 4) this.ma.nuova(p[0] + dir[0] * .8, p[2] + dir[2] * .8, .45 + quanto * 1.1, 1, .8);
  }
  /** Una bestia presa in pieno da un mezzo. vel: velocità del mezzo; r: quanto è grande (pulce .35, paguro 1.6); forza 0..1. Lo spruzzo parte in avanti e di lato, in alto, così si vede anche da dietro il mezzo che lo copre */
  urto(p, vel, r = 1, forza = 1) {
    const P = this.p, q = .4 + .6 * this.q, y = this.ter.altezza(p[0], p[2]), l = Math.hypot(vel[0], vel[2]) || 1, fx = vel[0] / l, fz = vel[2] / l, R = Math.sqrt(r), g = r < .6; this.ter.superficie(p[0], p[2], this._s); const c = this.polveredi(this._s);
    let n = (g ? 9 : 26) * q * (.5 + forza * .5) | 0; for (let i = 0; i < n; i++) { const s = (i & 1 ? 1 : -1) * (.3 + K()) * 3.4 * R, a = l * (.45 + K() * .75), o = K(); P.metti(4, p[0], p[1], p[2], fx * a + fz * s, 1.5 + o * 5.2 * R, fz * a - fx * s, 1.3, .012 + K() * K() * .026 * R, .010, 1, K() < .65 ? SANGUE : SPRUZZO, .35, 9.8, y); }
    n = (g ? 7 : 11) * q + .5 | 0; for (let i = 0; i < n; i++) { const s = (i & 1 ? 1 : -1) * K() * 2.6 * R, a = l * (.55 + K() * .35); P.metti(0, p[0], p[1] + .1, p[2], fx * a + fz * s, 1.2 + K() * 3 * R, fz * a - fx * s, .40 + K() * .45, r * .16 + .05, r * (.45 + K() * .45) + .30, .62, i % 3 ? SPRUZZO : SANGUE, 2.2, 2.5); }
    if (!g) { // polvere che scoppia di lato, ruggine e vetri che volano
      n = 14 * q | 0; for (let i = 0; i < n; i++) { const s = (i & 1 ? 1 : -1) * (1.5 + K() * 4.5) * R, a = l * (.30 + K() * .45); P.metti(0, p[0] + fz * s * .12, y + .15 + K() * .5, p[2] - fx * s * .12, fx * a + fz * s, .8 + K() * 2.6, fz * a - fx * s, .9 + K() * 1.1, r * .22, r * (.75 + K() * .7), .62, c, 2, .3); }
      n = 16 * q | 0; for (let i = 0; i < n; i++) { const a = l * (.5 + K() * .8); P.metti(4, p[0], p[1] + .3, p[2], fx * a + (K() - .5) * 8, 2.5 + K() * 5.5, fz * a + (K() - .5) * 8, 1.4, .012 + K() * .030, .012, 1, i % 4 ? SCAGLIA : VETRO, .3, 9.8, y); } this.scintille(p, [fx * l * .08, .8, fz * l * .08], 14 * forza); }
    this.ma.nuova(p[0] + fx * r, p[2] + fz * r, g ? .75 : 1.9, 1, .9);
  }
  /** Scoppio: lampo, palla di fuoco breve che si strappa, fumo nero che sale, terra e scintille. r = raggio del danno */
  botto(p, r = 5) {
    const P = this.p, q = .4 + .6 * this.q, y = this.ter.altezza(p[0], p[2]), s = r / 5.5, c = Math.max(p[1], y + r * .12); this.luce(p[0], c + 1.2, p[2], r * 7, 60, .75);
    FUOCO[2] = .05; FUOCO[0] = 1.6; FUOCO[1] = 1.6; P.metti(6, p[0], c + .3, p[2], 0, 1, 0, .16, r * .30, r * .85, 1, FUOCO, 1); let n = 17 * q | 0;
    for (let i = 0; i < n; i++) { const a = i * 2.4, u = K(), f = (3 + K() * 6.5) * s, o = Math.sqrt(1 - u * u * .8); FUOCO[0] = .75 + K() * .5; FUOCO[1] = 1.15; FUOCO[2] = .10; P.metti(6, p[0] + Math.cos(a) * o * r * .10, c + u * r * .1, p[2] + Math.sin(a) * o * r * .10, Math.cos(a) * o * f, (1.5 + u * 7) * s, Math.sin(a) * o * f, .42 + K() * .55, r * .13, r * (.32 + K() * .26), .95, FUOCO, 3.2, -4); }
    n = 20 * q | 0; for (let i = 0; i < n; i++) { const a = K() * 6.28, f = K() * 3 * s; P.metti(0, p[0] + Math.cos(a) * r * .15, c + K() * r * .25, p[2] + Math.sin(a) * r * .15, Math.cos(a) * f, (2.5 + K() * 5.5) * s, Math.sin(a) * f, 1.8 + K() * 2.6, r * .16, r * (.40 + K() * .36), 1, K() < .7 ? NERO : CENERE, 1.7, -.55); }
    n = 12 * q | 0; for (let i = 0; i < n; i++) { const a = (i + K()) / n * 6.283, f = (8 + K() * 5) * s; P.metti(0, p[0] + Math.cos(a) * r * .2, y + .15, p[2] + Math.sin(a) * r * .2, Math.cos(a) * f, .5, Math.sin(a) * f, 1 + K() * .9, r * .06, r * (.24 + K() * .18), .5, RENA, 3, .05); }
    n = 24 * q | 0; for (let i = 0; i < n; i++) { const a = K() * 6.28, f = (2 + K() * 8) * s; if (i % 3) P.metti(4, p[0], y + .2, p[2], Math.cos(a) * f, 4 + K() * 9 * s, Math.sin(a) * f, 1.4, .02 + K() * .06 * s, .02, 1, i % 2 ? TERRA : NERO, .25, 9.8, y); else P.metti(5, p[0], c, p[2], Math.cos(a) * f * 1.5, 2 + K() * 9 * s, Math.sin(a) * f * 1.5, .5 + K() * .7, .020, .008, 1, VIVA, .6, 7); }
    if (p[1] - y < r * .6) this.ma.nuova(p[0], p[2], r * .75, 0, .95);
  }
  /** Lingua del lanciafiamme, da chiamare a ogni quadro: cherosene spruzzato, il getto dritto si allarga, si arriccia in su e finisce in fumo nero */
  vampa(da, dir, lungo = 12, r = 1) {
    const P = this.p, dt = this.dt, k = this.q < .6 ? 1.35 : 1; this._av = Math.min(6, this._av + dt * (34 + 34 * this.q)); this._af = Math.min(4, this._af + dt * (5 + 7 * this.q));
    while (this._av >= 1) { this._av--; const u = K(), vita = (.42 + K() * .30) * (u < .3 ? .55 : 1), at = 2.6, v = lungo * at / (1 - Math.exp(-at * vita)) * (u < .3 ? .6 : .9 + K() * .14), w = v * .055, in0 = K() * .03; FUOCO[0] = u < .3 ? 1.15 : .72 + K() * .35; FUOCO[1] = u < .3 ? 1.25 : 1; FUOCO[2] = .085;
      P.metti(6, da[0] + dir[0] * v * in0, da[1] + dir[1] * v * in0, da[2] + dir[2] * v * in0, dir[0] * v + (K() - .5) * w * 2, dir[1] * v + (K() - .5) * w * 1.6, dir[2] * v + (K() - .5) * w * 2, vita, .05 + r * .05, r * (.50 + K() * .55) * k, .92, FUOCO, at, -5.5 * K()); }
    while (this._af >= 1) { this._af--; const u = .45 + K() * .5, l = lungo * u; P.metti(0, da[0] + dir[0] * l + (K() - .5) * r, da[1] + dir[1] * l + r * .4, da[2] + dir[2] * l + (K() - .5) * r, dir[0] * 3, 1.6 + K() * 1.8, dir[2] * 3, 1 + K() * 1.3, r * .30, r * (.8 + K() * .8), .50, NERO, 1.1, -.6); if (K() < .35) P.metti(5, da[0] + dir[0] * l, da[1] + dir[1] * l, da[2] + dir[2] * l, dir[0] * 7 + (K() - .5) * 5, K() * 4, dir[2] * 7 + (K() - .5) * 5, .4 + K() * .5, .012, .006, 1, VIVA, .8, 5); }
    const l = lungo * .5; this.luce(da[0] + dir[0] * l, da[1] + dir[1] * l + .8, da[2] + dir[2] * l, 14 + lungo * 1.6, (13 + 4 * K()) * Math.min(1.5, .5 + lungo / 12), .14, 'vampa');
  }
  /** Fuoco che arde per terra o addosso a una bestia, a ogni quadro. forza 0..1; lume: nome della sua luce, o null */
  fuoco(x, y, z, r, forza = 1, lume = null) {
    const P = this.p, dt = this.dt; let n = dt * (13 + 13 * r) * (.4 + .6 * this.q) * forza; n = (n | 0) + (K() < n % 1 ? 1 : 0); while (n--) { const a = K() * 6.28, d = Math.sqrt(K()) * r, b = 1 - d / r * .6; FUOCO[0] = .55 + b * .5; FUOCO[1] = 1; FUOCO[2] = .20; P.metti(6, x + Math.cos(a) * d, y + .12, z + Math.sin(a) * d, (K() - .5) * .8, .9 + b * 1.5, (K() - .5) * .8, .40 + K() * .5, .22 + r * .12, (.36 + r * .24) * (.6 + b * .6), .9, FUOCO, 1.2, -2.6); if (K() < .17) P.metti(0, x + Math.cos(a) * d * .5, y + .9 + r * .3, z + Math.sin(a) * d * .5, 0, 1.5 + K(), 0, 1.4 + K() * 1.4, .2 + r * .1, .6 + r * .5, .45 * forza, NERO, .9, -.5); if (K() < .07) P.metti(5, x, y + .5, z, (K() - .5) * 2, 2 + K() * 2, (K() - .5) * 2, .7, .010, .005, 1, VIVA, .8, -1); }
    if (lume !== null) this.luce(x, y + .9, z, 8 + r * 7, (5 + 2.5 * r) * forza * (.85 + .3 * K()), .16, lume);
  }
  /** n: verso in cui schizzano (o null) */
  scintille(p, n, quante = 8) { for (let i = quante * (.45 + .55 * this.q) + .5 | 0; i > 0; i--) { const f = 2 + K() * 5; this.p.metti(5, p[0], p[1], p[2], (n ? n[0] * f : 0) + (K() - .5) * 5, (n ? n[1] * f : 0) + K() * 3.5, (n ? n[2] * f : 0) + (K() - .5) * 5, .18 + K() * .38, .012, .006, 1, VIVA, .5, 9.8); } }
  /** Bocca di un'arma. fuoco: vampata di polvere da sparo e fumo; altrimenti solo uno sbuffo d'aria compressa e sale */
  bocca(p, dir, r = .3, fuoco = false) {
    const P = this.p; if (fuoco) { SPARO[2] = .035; for (let i = 0; i < 3; i++) { const f = 3 + i * 6; P.metti(6, p[0] + dir[0] * r * .3 * i, p[1] + dir[1] * r * .3 * i, p[2] + dir[2] * r * .3 * i, dir[0] * f, dir[1] * f - 1.2, dir[2] * f, .055 + K() * .025, r * .22, r * (.46 - i * .08), 1, SPARO, 2); } this.luce(p[0] + dir[0], p[1] + dir[1], p[2] + dir[2], 22, 16, .12); this.scintille(p, dir, 7); }
    for (let i = fuoco ? 7 : 2; i > 0; i--) { const f = (fuoco ? 1 + i * 1.5 : 2 + K() * 5) * (fuoco ? 1 : .7); P.metti(0, p[0], p[1], p[2], dir[0] * f + (K() - .5), dir[1] * f + .3, dir[2] * f + (K() - .5), .4 + K() * .7, r * .3, r * (1.6 + K() * 1.6), fuoco ? .50 : .26, COL.fumo, 3, -.2); }
  }
  /** Sbuffo dove un colpo entra nella terra */
  impatto(p, r = .3) { const y = this.ter.altezza(p[0], p[2]); this.ter.superficie(p[0], p[2], this._s); const c = this.polveredi(this._s); for (let i = 1 + (3 * this.q | 0); i > 0; i--) this.p.metti(0, p[0], y + .05, p[2], (K() - .5) * 1.4, .8 + K() * 2.2, (K() - .5) * 1.4, .5 + K() * .7, r * .25, r * (1 + K()), .5, c, 2.4, .8); for (let i = 3 * this.q | 0; i > 0; i--) this.p.metti(4, p[0], y + .05, p[2], (K() - .5) * 3, 1.5 + K() * 3, (K() - .5) * 3, .7, .010 + K() * .014, .01, 1, TERRA, .2, 9.8, y); }
  aggiorna(dt, v, cam, urti) {
    this.dt = dt; this.v = v; let nl = 0; for (const l of this._l) { if (l.t >= l.d) continue; const u = 1 - l.t / l.d; l.t += dt; const w = l.v; w[0] = l.x; w[1] = l.y; w[2] = l.z; w[3] = l.r; w[4] = l.f * (l.k === null ? u * u : 1); this.luci[nl++] = w; } this.luci.length = nl;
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
