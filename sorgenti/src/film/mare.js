// Il mare che c'era: una griglia a raggiera attorno alla camera, onde vere (somma di onde di acqua profonda), cielo e sole riflessi, trasparenza dove il fondo è vicino, schiuma sulla riva.
import * as T from 'three';
import { U, ATMOSFERA } from '../luce.js';

/** [direzione (rad, come le rotte), lunghezza (m), altezza (m)] */
const GRANDI = [[-2.10, 46, .34], [-2.55, 29, .20], [-1.62, 19, .125], [-2.95, 12.5, .080], [-1.20, 8.3, .052], [-2.30, 5.6, .036]];
const FINI = [[-2.7, 3.7, .021], [-1.4, 2.6, .015], [-3.5, 1.9, .0105], [-2.05, 1.37, .0080], [-.7, .97, .0056], [-2.9, .66, .0040], [-1.75, .43, .0027], [-3.9, .29, .0019]];
const n = x => { const s = x.toFixed(5); return s.includes('.') ? s : s + '.'; }, onda = ([a, l, h]) => { const k = 6.283185 / l; return { x: Math.sin(a), z: Math.cos(a), k, w: Math.sqrt(9.81 * k), h }; };
const G = GRANDI.map(onda), F = FINI.map(onda);
/** Quota dell'acqua rispetto al livello, al largo */
export const quota = (x, z, t) => G.reduce((s, o) => s + o.h * Math.sin(o.k * (o.x * x + o.z * z) - o.w * t), 0);

const COMUNE = `uniform float uT, uLiv, uMeta; uniform highp sampler2D uH;
float fondo(vec2 p) { vec2 q = (p + uMeta + .5) / (uMeta * 2. + 1.); return any(greaterThan(abs(q - .5), vec2(.498))) ? 4. : (textureLod(uH, q + PX * vec2(.9, .4), 0.).r + textureLod(uH, q + PX * vec2(-.4, .9), 0.).r + textureLod(uH, q + PX * vec2(-.9, -.4), 0.).r + textureLod(uH, q + PX * vec2(.4, -.9), 0.).r) * .25; }`.replace(/PX/g, '(1. / vec2(textureSize(uH, 0)))');

export class Mare {
  constructor(scena, tex, bassa) {
    const nA = bassa ? 96 : 150, nR = bassa ? 150 : 230, P = new Float32Array((nA + 1) * (nR + 1) * 3), I = new Uint32Array(nA * nR * 6); let k = 0, j = 0;
    for (let r = 0; r <= nR; r++) for (let a = 0; a <= nA; a++) { P[k++] = a / nA * 2 - 1; P[k++] = r / nR; P[k++] = 0; }
    for (let r = 0; r < nR; r++) for (let a = 0; a < nA; a++) { const i = r * (nA + 1) + a, u = i + nA + 1; I[j++] = i; I[j++] = i + 1; I[j++] = u; I[j++] = i + 1; I[j++] = u + 1; I[j++] = u; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1));
    const u = this.u = { ...U, uT: { value: 0 }, uLiv: { value: 0 }, uGira: { value: 0 }, uApre: { value: 1 }, uPasso: { value: Math.log(9000 / .35) / nR }, uCam: { value: new T.Vector3() }, uNuv: { value: tex.cielo }, uRif: { value: null }, uRifM: { value: new T.Matrix4() }, uRifK: { value: 0 }, uScafo: { value: new T.Matrix4() }, uScafoK: { value: 0 }, uForza: { value: 1 }, uSoleC: { value: new T.Vector3(5.2, 3.6, 2.1) } };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: true, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: u,
      vertexShader: `${COMUNE} uniform float uGira, uApre, uPasso, uForza; uniform vec3 uCam; varying vec3 vW; varying vec2 vP; varying float vAlto;
        void main(){ float r = .35 * exp(position.y * ${nR}. * uPasso), a = uGira + position.x * uApre, passo = r * max(uPasso, uApre * ${n(2 / nA)}); vec2 p = uCam.xz + vec2(sin(a), cos(a)) * r; vP = p;
          float d = uLiv - fondo(p), basso = mix(.10, 1., smoothstep(-.5, 6., d)) * uForza, y = 0.; vec2 s = vec2(0.);
          ${G.map(o => `{ float f = smoothstep(${n(6.283 / o.k * .5)}, ${n(6.283 / o.k * .22)}, passo) * basso, q = ${n(o.k)} * dot(vec2(${n(o.x)}, ${n(o.z)}), p) - ${n(o.w)} * uT; y += ${n(o.h)} * f * sin(q); s += vec2(${n(o.x)}, ${n(o.z)}) * ${n(o.h * .85)} * f * cos(q); }`).join('\n')}
          y += .16 * sin(uT * .75 + p.x * .045 - p.y * .03) * (1. - smoothstep(.5, 5., d)); vAlto = y; vW = vec3(p.x + s.x, uLiv + y, p.y + s.y); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
      fragmentShader: `varying vec3 vW; varying vec2 vP; varying float vAlto; ${COMUNE} uniform sampler2D uNuv, uRif; uniform mat4 uRifM, uScafo; uniform float uRifK, uScafoK, uForza, uTempo; uniform vec3 uSoleC; ${ATMOSFERA.replace('uniform float uMeta;', '')}
        float scafo(vec2 p) { vec3 q = (uScafo * vec4(p.x, uLiv, p.y, 1.)).xyz; float u = clamp(q.x / 30.4, -1., 1.), w = 5.2 * (1. - pow(abs(u), u > 0. ? 2.6 : 7.)) + .15; return max(abs(q.z) - w, abs(q.x) - 30.6); }
        float ru(vec2 p) { return texture2D(uNuv, p).r; }
        void main(){
          vec3 V = vW - cameraPosition; float D = length(V); V /= D; vec2 p = vP; float px = D * .0016 / max(.06, abs(V.y)), basso = uForza, d = vW.y - fondo(vW.xz); basso *= mix(.16, 1., smoothstep(-.3, 6., d));
          float raff = ru(p * .0031 + uT * .0016) * .75 + ru(p * .017 - uT * .004) * .5; vec2 s = vec2(0.); float perso = 0.;
          ${G.map(o => `{ float f = basso * (1. - smoothstep(${n(6.283 / o.k * .16)}, ${n(6.283 / o.k * .5)}, px)), q = ${n(o.k)} * dot(vec2(${n(o.x)}, ${n(o.z)}), p) - ${n(o.w)} * uT; s += vec2(${n(o.x)}, ${n(o.z)}) * ${n(o.h * o.k)} * f * cos(q); perso += ${n((o.h * o.k) ** 2 * .5)} * (1. - f * f); }`).join('\n')}
          vec2 w = p + (vec2(ru(p * .011), ru(p.yx * .013 + .4)) - .5) * 5.; float mosso = mix(.45, 1.5, smoothstep(.35, .85, raff)) * mix(.5, 1., basso);
          ${F.map(o => `{ float f = mosso * (1. - smoothstep(${n(6.283 / o.k * .16)}, ${n(6.283 / o.k * .5)}, px)), q = ${n(o.k)} * dot(vec2(${n(o.x)}, ${n(o.z)}), w) - ${n(o.w)} * uT; s += vec2(${n(o.x)}, ${n(o.z)}) * ${n(o.h * o.k)} * f * cos(q); perso += ${n((o.h * o.k) ** 2 * .5)} * mosso * mosso * (1. - clamp(f * f, 0., 1.)); }`).join('\n')}
          s += (vec2(ru(p * .23 + uT * .019), ru(p.yx * .27 - uT * .017)) - vec2(ru(p * .23 + uT * .019 + vec2(.006, 0.)), ru(p.yx * .27 - uT * .017 + vec2(.006, 0.)))) * .34 * mosso; vec3 N = normalize(vec3(-s.x, 1., -s.y)); float si = clamp(dot(-V, N), 0., 1.), radente = 1. - max(si, .02 + sqrt(perso) * .55), F = .021 + .979 * pow(radente, 5.);
          vec3 R = reflect(V, N); R.y = abs(R.y) + sqrt(perso) * .55 * (1. - abs(V.y)); R = normalize(R); vec3 ri = cielo(R);
          if (uNotte < .5) { vec2 q = R.xz / (R.y + .10); float a = ru(q * .055 + uTempo * .0004), b = ru(q.yx * .17 + 3.), nu = smoothstep(.46, .95, a * .75 + b * .28) * smoothstep(.015, .16, R.y); ri = mix(ri, mix(vec3(.58, .50, .46), vec3(1.15, .86, .60), .35 + .65 * pow(max(dot(R, uSole), 0.), 3.)), nu * .5); }
          float dS = uScafoK > 0. ? scafo(vW.xz) : 99.;
          if (uRifK > 0.) { vec4 q = uRifM * vec4(vW.x + N.x * min(D * .10, 3.2), uLiv, vW.z + N.z * min(D * .10, 3.2), 1.); vec4 k = texture2D(uRif, q.xy / q.w); ri = mix(ri, k.rgb / max(k.a, .01), min(1., k.a) * uRifK); }
          float sp = perso * .62 + .00022 + .0005 * smoothstep(20., 400., D); vec3 H = normalize(uSole - V); vec2 tr2 = vec2(ru(p * .61 + uT * .031), ru(p.yx * .67 - uT * .027)) - vec2(ru(p * .61 + uT * .031 + vec2(.004, 0.)), ru(p.yx * .67 - uT * .027 + vec2(.004, 0.))); vec3 Ns = normalize(N + vec3(tr2.x, 0., tr2.y) * 1.1); float ch = max(dot(Ns, H), .001), t2 = (1. - ch * ch) / (ch * ch), spec = exp(-t2 / (2. * sp)) / (6.283 * sp * ch * ch * ch * ch) / (4. * max(.09, si + .05)) * smoothstep(-.02, .05, uSole.y); float Fh = .021 + .979 * pow(1. - max(dot(uSole, H), 0.), 5.);
          float brilla = ru(p * .53 + vec2(uT * .11, -uT * .07)) * ru(p.yx * .29 - uT * .05); vec3 luce = uSoleC * min(spec * Fh * mix(1., smoothstep(.16, .46, brilla) * 2.2, .8), 20.);
          float corsa = max(d, 0.) / max(.16, abs(V.y) * .75 + .25); if (uScafoK > 0. && dS < 6.) { float c = 9.; vec3 v = refract(V, N, .75); for (int i = 1; i < 7; i++) { float h = float(i) * .55; if (scafo(vW.xz + v.xz * h) < 0.) { c = h; break; } } corsa = min(corsa, c < 9. ? max(c, .05) : corsa); }
          vec3 tr = exp(-corsa * vec3(.62, .27, .24) * .85); float T0 = dot(tr, vec3(.34, .40, .26)); vec3 so = normalize(vec3(uSole.x, .05, uSole.z)); float dentro = pow(max(dot(V, so), 0.), 3.) * smoothstep(-.2, .75, vAlto) * (1. - F);
          vec3 fondoC = mix(vec3(.062, .150, .132), vec3(.012, .050, .062), 1. - exp(-max(d, 0.) * .22)), corpo = mix(fondoC * (.55 + .6 * uSole.y) + vec3(.13, .21, .13) * dentro * .8, vec3(.004, .010, .018) + vec3(.01, .02, .03) * dentro, uNotte);
          float sch = ru(vW.xz * .115 + uT * .013) * .6 + ru(vW.zx * .31 - uT * .021) * .55, riva = max(0., d + .16 * sin(uT * .75 + vW.x * .045 - vW.z * .03)), f1 = (1. - smoothstep(.0, .42, riva)), f2 = smoothstep(.74, .98, sin(riva * 3.4 - uT * .9 + sch * 3.) * .5 + .5) * (1. - smoothstep(.4, 2.6, riva)); float schiuma = clamp(f1 * smoothstep(.34, .66, sch) * 1.0 + f2 * smoothstep(.52, .78, sch) * .55, 0., 1.);
          schiuma = max(schiuma, uScafoK * (1. - smoothstep(-.1, .55, dS + (sch - .5) * .9)) * smoothstep(.40, .70, sch + .12 * sin(uT * 1.4 + vW.x)) * .75); schiuma = max(schiuma, smoothstep(.55, .85, vAlto + (sch - .55) * .6) * .22 * smoothstep(.55, .75, sch) * basso);
          float al = 1. - T0 * (1. - F); al = mix(al, 1., schiuma); al *= smoothstep(-.02, .05, d); if (al < .004) discard;
          vec3 c = (corpo * (1. - T0) * (1. - F) + ri * F + luce) / max(al, .02); c = mix(c, mix(vec3(.62, .56, .49) + uSoleC * .10 * max(uSole.y, 0.), vec3(.05, .07, .10), uNotte), schiuma);
          float ff = 1. - exp(-D * uFoschia * exp(-max(cameraPosition.y + V.y * D * .5, 0.) * .012) - pow(D * .00036, 2.)); c = mix(c, aria(V), ff);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * al, al); }` });
    this.m = new T.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; scena.add(this.m); this.bassa = bassa;
    if (!bassa) { this.rt = new T.WebGLRenderTarget(768, 384, { type: T.HalfFloatType }); this.c2 = new T.PerspectiveCamera(); this.c2.layers.set(3); u.uRif.value = this.rt.texture; }
  }
  /** Mette la griglia attorno alla camera. t: tempo dell'acqua, liv: quota media */
  aggiorna(cam, t, liv, forza = 1) { const u = this.u, d = cam.getWorldDirection(this._d || (this._d = new T.Vector3())), meta = Math.atan(Math.tan(cam.fov * .008727) * cam.aspect), giu = Math.max(0, -d.y); u.uT.value = t; u.uLiv.value = liv; u.uForza.value = forza; u.uCam.value.copy(cam.position); u.uGira.value = Math.atan2(d.x, d.z); u.uApre.value = Math.min(3.1416, meta + .22 + giu * giu * 5); }
  /** La nave allo specchio: una piccola copia capovolta che l'acqua poi increspa */
  specchio(ren, scena, cam, sole) {
    const u = this.u; if (!this.rt || cam.position.y < u.uLiv.value + .05) { u.uRifK.value = 0; return false; } u.uRifK.value = 1;
    const L = u.uLiv.value, c = this.c2, d = cam.getWorldDirection(new T.Vector3()), su = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); c.position.set(cam.position.x, 2 * L - cam.position.y, cam.position.z); c.up.set(su.x, -su.y, su.z); c.lookAt(c.position.x + d.x, c.position.y - d.y, c.position.z + d.z); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    u.uRifM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new T.Plane(new T.Vector3(0, 1, 0), -(L - .05)).applyMatrix4(c.matrixWorldInverse), P = c.projectionMatrix, e = P.elements, k = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), q = new T.Vector4((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; c.projectionMatrixInverse.copy(P).invert();
    sole.layers.enable(3); const a = ren.shadowMap.autoUpdate, col = ren.getClearColor(new T.Color()), al = ren.getClearAlpha(); ren.shadowMap.autoUpdate = false; ren.setClearColor(0, 0); ren.setRenderTarget(this.rt); ren.clear(); ren.render(scena, c); ren.setRenderTarget(null); ren.setClearColor(col, al); ren.shadowMap.autoUpdate = a; return true;
  }
  elimina() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); if (this.rt) this.rt.dispose(); }
}

/** La nave quando c'era il mare: la stessa forma del posto, divisa fra scafo (che galleggia dritto) e molo (che resta dov'è) */
export class NaveViva {
  constructor(posti, ruota) {
    const l = this.l = posti.luoghi.find(q => q.forma && Math.hypot(q.x - 650, q.z - 700) < 5), o = l.g.children[0], g = l.forma, P = g.attributes.position.array, V = g.userData.versioni, v = V && V[0], T0 = g.index.array, I = v ? T0.subarray(v.da, v.da + v.n) : T0, R = ruota(.2094, -.05, .038), M = new T.Matrix4().makeBasis(new T.Vector3(...R([1, 0, 0])), new T.Vector3(...R([0, 1, 0])), new T.Vector3(...R([0, 0, 1]))).setPosition(0, -3.04, -2.1), inv = this.inv = M.clone().invert(), e = inv.elements;
    const capo = new Int32Array(P.length / 3).map((_, i) => i), tr = i => { while (capo[i] !== i) i = capo[i] = capo[capo[i]]; return i; }; for (let k = 0; k < I.length; k += 3) { const a = tr(I[k]); capo[tr(I[k + 1])] = a; capo[tr(I[k + 2])] = a; }
    const n = new Uint32Array(P.length / 3), d = new Uint32Array(P.length / 3); for (let i = 0; i < n.length; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], u = e[0] * x + e[4] * y + e[8] * z + e[12], h = e[1] * x + e[5] * y + e[9] * z + e[13], w = e[2] * x + e[6] * y + e[10] * z + e[14], c = tr(i); n[c]++; if (Math.abs(w) < 5.6 && h > -.6 && Math.abs(u) < 33) d[c]++; }
    const A = [], B = []; for (let k = 0; k < I.length; k += 3) { const c = tr(I[k]); (d[c] > n[c] * .8 ? A : B).push(I[k], I[k + 1], I[k + 2]); }
    const copia = L => { const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new T.BufferAttribute(new Uint32Array(L), 1)); q.boundingSphere = new T.Sphere(new T.Vector3(), 80); const m = new T.Mesh(q, o.material); m.castShadow = L === A; m.receiveShadow = true; return m; };
    this.o = o; this.g = new T.Group(); this.scafo = copia(A); this.scafo.layers.enable(3); this.molo = copia(B); this.g.add(this.scafo); this.M = M; l.g.updateMatrixWorld(true); this.base = l.g.matrixWorld.clone(); this.fine = this.base.clone().multiply(M); this.g.matrixAutoUpdate = false; this.scafo.matrixAutoUpdate = false; this.g.visible = false; l.g.parent.add(this.g); const p = new T.Group(); this.molo.matrixAutoUpdate = false; this.molo.matrix.copy(this.base); p.add(this.molo); this.p = p; p.visible = false; l.g.parent.add(p); this.triangoli = [A.length / 3, B.length / 3]; this.pescaggio = 4.4;
  }
  mostra(si) { if (this.viva === si) return; this.viva = si; this.g.visible = this.p.visible = si; this.o.visible = !si; }
  /** k: 0 galleggia libera, 1 in secca com'è nel gioco; liv: quota dell'acqua; giro: rotta in più mentre galleggia */
  posa(k, liv, t, giro = 0, sposta = [0, 0]) {
    const p1 = new T.Vector3(), q1 = new T.Quaternion(), s = new T.Vector3(), p0 = new T.Vector3(), q0 = new T.Quaternion(); this.fine.decompose(p1, q1, s); const ro = -2.5 - .05 + giro, onda = (1 - k), x = p1.x + sposta[0], z = p1.z + sposta[1];
    p0.set(x, liv - this.pescaggio + onda * .55 * quota(x, z, t), z); q0.setFromEuler(new T.Euler(onda * .016 * Math.sin(t * .83), ro + .006 * Math.sin(t * .31), onda * .011 * Math.sin(t * .61 + 1), 'YXZ')); const y = Math.max(p0.y, p1.y), e = k * k * (3 - 2 * k); p0.y = y; p0.lerp(new T.Vector3(p1.x, y, p1.z), e); if (k >= 1) p0.y = p1.y; q0.slerp(q1, e); const H = new T.Matrix4().compose(p0, q0, s.set(1, 1, 1)); this.H = H; this.g.matrix.copy(H).multiply(this.inv); this.g.matrixWorldNeedsUpdate = true; this.g.updateMatrixWorld(true); return H;
  }
  elimina() { this.mostra(false); this.g.removeFromParent(); this.p.removeFromParent(); this.scafo.geometry.dispose(); this.molo.geometry.dispose(); }
}
