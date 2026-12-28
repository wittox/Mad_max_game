// Disegna il terreno: griglia a più livelli di dettaglio spostata dalla scheda grafica, 4 superfici miscelate.
import * as T from 'three';
import { U, vesti } from './luce.js';
import { rum, fbm, liscia, caso } from './rumore.js';
import { LIV } from './fisica.js';

export const GLSL_STRATI = /* glsl */`
uniform highp sampler2DArray uCol; uniform highp sampler2DArray uNor;
void strato(float k, vec2 uv, vec2 dx, vec2 dy, out vec4 c, out vec3 n) { c = textureGrad(uCol, vec3(uv, k), dx, dy); vec4 q = textureGrad(uNor, vec3(uv, k), dx, dy); n = vec3(q.xy * 2. - 1., q.z); }
`;

/** La sabbia che si solleva sopra ciò che ci nuota sotto. Sei gobbe allungate: ognuna va da A a B, e a ogni capo ha posto, altezza e raggio (x, z, h, r); in fila seguono anche una scia che curva. Le scrive mostri/grafica.js; con uOndaN a zero non costano niente. */
export const ONDE = { uOndaN: { value: 0 }, uOndaA: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, uOndaB: { value: Array.from({ length: 6 }, () => new T.Vector4()) } };
const GLSL_ONDE = /* glsl */`
uniform int uOndaN; uniform vec4 uOndaA[6], uOndaB[6];
vec2 onda(vec2 p) { // x: di quanto si alza la sabbia, y: quanto è smossa
  vec2 o = vec2(0.); for (int i = 0; i < 6; i++) { if (i >= uOndaN) break; vec4 a = uOndaA[i], b = uOndaB[i]; vec2 v = b.xy - a.xy; float t = clamp(dot(p - a.xy, v) / max(dot(v, v), 1e-4), 0., 1.); vec2 q = p - a.xy - v * t; float R = mix(a.w, b.w, t), d = 1. - dot(q, q) / (R * R), h = mix(a.z, b.z, t); if (d > 0.) o = max(o, vec2(h * d * d, min(1., h * 2.6 / (.35 + R * .22)) * smoothstep(0., .30, d))); }
  if (o.x > 0.) o.x *= 1. + .20 * sin(p.x * .83 + 1.7 * sin(p.y * .47)) * sin(p.y * 1.07 + 1.3 * sin(p.x * .39)) + .10 * sin(p.x * 2.3 + p.y * 1.1); return o; // le irregolarità stanno ferme nel mondo: è l'onda che ci passa sotto
}
`;

export class SuoloGrafica {
  constructor(t, strati, scena) {
    this.t = t; const N = t.N, d = t.d, dt = (a, n, f, ty, o = {}) => { const x = new T.DataTexture(a, n, n, f, ty); Object.assign(x, o); x.needsUpdate = true; return x; }, liscio = { magFilter: T.LinearFilter, minFilter: T.LinearFilter }, livelli = { magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true };
    const H = dt(d.alt, N, T.RedIntegerFormat, T.UnsignedShortType); U.uH.value = dt(d.media, N / 2, T.RedFormat, T.HalfFloatType, liscio); // altezze esatte per i vertici, altezze medie per la polvere
    const D = this.dati = dt(d.normali, N, T.RGBAFormat, T.UnsignedByteType, livelli); U.uDatiT.value = D; U.uMeta.value = (N * t.passo - 1) / 2; // normale xz, ombra del sole, cavità
    const S = dt(d.supG, N, T.RGBAFormat, T.UnsignedByteType, { ...livelli, anisotropy: 4 }); U.uZona.value = dt(d.zona, 512, T.RGBAFormat, T.UnsignedByteType, livelli); // superfici; tinta della zona e sale
    this.strati = strati;
    const mat = this.mat = vesti(new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }), sh => {
      Object.assign(sh.uniforms, { uHv: { value: H }, uSup: { value: S }, uCol: strati.col, uNor: strati.nor }, ONDE);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 aPezzo; uniform highp usampler2D uHv; varying vec3 vP; float altoIn(ivec2 q) { return float(texelFetch(uHv, q, 0).r); } ${GLSL_ONDE}`).replace('#include <begin_vertex>', `
        vec2 g = clamp(position.xz + aPezzo.xy, vec2(0.), vec2(${N - 1}.)); vec2 gc = clamp(floor(g + .5), vec2(1.), vec2(${N - 2}.)), gf = clamp(g - gc, -.5, .5); // la stessa curva di Terreno.campo(): la terra che si vede è quella che sentono le ruote
        vec3 ax = vec3(.5 * (.5 - gf.x) * (.5 - gf.x), .75 - gf.x * gf.x, .5 * (.5 + gf.x) * (.5 + gf.x)), az = vec3(.5 * (.5 - gf.y) * (.5 - gf.y), .75 - gf.y * gf.y, .5 * (.5 + gf.y) * (.5 + gf.y)); ivec2 gi = ivec2(gc); float h = 0.;
        for (int j = 0; j < 3; j++) h += az[j] * (ax.x * altoIn(gi + ivec2(-1, j - 1)) + ax.y * altoIn(gi + ivec2(0, j - 1)) + ax.z * altoIn(gi + ivec2(1, j - 1))); h = h * ${d.altPasso.toExponential(8)} + ${d.altMin.toFixed(5)};
        vec3 transformed = vec3(g.x * ${t.passo.toFixed(1)} - ${t.meta.toFixed(1)}, h - position.y, g.y * ${t.passo.toFixed(1)} - ${t.meta.toFixed(1)}); if (uOndaN > 0) transformed.y += onda(transformed.xz).x; vP = transformed;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP; uniform sampler2D uSup, uZona, uOmbreO; uniform float uOmbraDa; float ombraOgg; uniform vec3 uAutoPos, uAutoX, uAutoZ, uFermoPos, uFermoX, uFermoZ, uUomo; uniform vec4 uAutoM, uFermoM; ${GLSL_STRATI} ${GLSL_ONDE} vec3 nMondo; float cava;
        // distanza al quadrato dal centro della strada, con una curva morbida fra i punti della griglia (quattro letture): così la mezzeria e i solchi restano fili puliti anche con un punto ogni due metri
        float quadro(vec2 m) { vec2 q = m * ${N}. - .5, f = fract(q), b = q - f + .5, f2 = f * f, f3 = f2 * f, w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., g0 = (1. - f) * (1. - f) * (1. - f) / 6. + w1, g1 = 1. - g0, h0 = (b - 1. + w1 / g0) / ${N}., h1 = (b + 1. + w3 / g1) / ${N}.;
          return g0.y * (g0.x * textureLod(uSup, h0, 0.).g + g1.x * textureLod(uSup, vec2(h1.x, h0.y), 0.).g) + g1.y * (g0.x * textureLod(uSup, vec2(h0.x, h1.y), 0.).g + g1.x * textureLod(uSup, h1, 0.).g); }`)
        .replace('#include <map_fragment>', `
        vec2 mu = (vP.xz + ${(N * t.passo / 2).toFixed(1)}) / ${(N * t.passo).toFixed(1)}; vec4 geo = texture2D(uDatiT, mu); geo.xy = geo.xy * 2. - 1.; vec3 nG = normalize(vec3(geo.x, sqrt(max(.02, 1. - dot(geo.xy, geo.xy))), geo.y)); cava = geo.a * 1.1;
        vec4 su = texture2D(uSup, mu), zo = texture2D(uZona, mu); float dist = length(vViewPosition), g2 = su.g, vicS = 1. - smoothstep(90., 130., dist); if (su.g > .004 && su.r < .92 && vicS > 0.) g2 = mix(g2, quadro(mu), vicS);
        float dStr = sqrt(max(0., (1. - g2) * 64. - mix(.7, ${(t.passo ** 2 / 3).toFixed(3)}, vicS)));
        float lon = smoothstep(18., 75., dist); ombraOgg = dist > uOmbraDa ? mix(1., texture2D(uOmbreO, mu).r, smoothstep(uOmbraDa, uOmbraDa * 1.35, dist)) : 1.; // lontano: ombre dei relitti già disegnate
        vec2 p = vP.xz, dx = dFdx(p), dy = dFdy(p); vec3 px = dFdx(vP), py = dFdy(vP);
        float mac = textureLod(uCol, vec3(p / 173., 3.), 2.).a * .6 + textureLod(uCol, vec3(p.yx / 61. + .37, 1.), 3.).a * .4;
        // il bordo dell'asfalto: in su.r c'è quanto si è dentro (metri), qui il rumore fine lo sgretola
        float asfM = 0.; if (su.r > .02) { float e = su.r * 7.97 - 4., sf = min(.9, dist * .004); if (dist < 260.) e += (textureLod(uCol, vec3(p / 7.3, 1.), 2.).a - .5) * 2.1 + (textureLod(uCol, vec3(p.yx / 2.3 + .3, 3.), 1.).a - .5) * 1.1; asfM = smoothstep(-.12 - sf, .16 + sf, e); }
        vec4 w = vec4(su.b, max(0., 1. - su.b - su.a), 0., su.a) * (1. - asfM); w.z = asfM;
        float rip = (1. - smoothstep(.62, .80, nG.y)); w = mix(w, vec4(0., 0., 0., 1.), rip * step(asfM, .5));
        float sale = smoothstep(.30, .62, zo.a + (mac - .5) * .7); w *= 1. - sale;
        vec4 c; vec3 n; vec4 C[4]; vec3 M[4]; float hh[4]; float top = 0.;
        const vec4 TI = vec4(1. / 3.4, 1. / 3., 1. / 4., 1. / 7.);
        for (int k = 0; k < 4; k++) { hh[k] = 0.; C[k] = vec4(0.); M[k] = vec3(0.); if (w[k] > .012) {
          float ti = TI[k]; vec2 uv = p * ti;
          if (dist > 240.) { // da lontano i granelli non si vedono: basta il colore medio, e la scheda grafica respira
            c = textureLod(uCol, vec3(uv, float(k)), 7.); n = vec3(0.);
            if (k == 3) c.rgb *= .80 + .42 * smoothstep(.25, .75, fract(vP.y * .115 + mac * .7)); else c.rgb = mix(c.rgb, textureGrad(uCol, vec3(p.yx * ti * .137 + .3, float(k)), dx * ti * .137, dy * ti * .137).rgb, .62); }
          else if (k == 0) { mat2 r = mat2(.86, .51, -.51, .86); uv = r * uv; strato(0., uv, r * dx * ti, r * dy * ti, c, n); n.xy = n.xy * r; }
          else if (k == 3) { vec3 an = abs(nG); an = pow(an, vec3(5.)); an /= an.x + an.y + an.z; c = vec4(0.); n = vec3(0.); vec4 c1; vec3 n1; vec3 q = vP * ti;
            if (an.y > .02) { strato(3., q.xz, dx * ti, dy * ti, c1, n1); c += c1 * an.y; n += vec3(n1.xy, n1.z) * an.y; }
            if (an.x > .02) { strato(3., q.zy, px.zy * ti, py.zy * ti, c1, n1); c += c1 * an.x; n += vec3(0., n1.x, n1.z) * an.x * vec3(1.); }
            if (an.z > .02) { strato(3., q.xy, px.xy * ti, py.xy * ti, c1, n1); c += c1 * an.z; n += vec3(n1.x, 0., n1.z) * an.z; } 
            if (lon > 0.) { bool fx = an.x > an.z; vec2 uf = fx ? q.zy : q.xy; c.rgb = mix(c.rgb, textureGrad(uCol, vec3(uf.yx * .173 + .3, 3.), (fx ? px.yz : px.yx) * ti * .173, (fx ? py.yz : py.yx) * ti * .173).rgb, lon * .62); } // da lontano una seconda misura rompe la ripetizione
            c.rgb *= .80 + .42 * smoothstep(.25, .75, fract(vP.y * .115 + mac * .7)) ; }
          else strato(float(k), uv, dx * ti, dy * ti, c, n);
          if (lon > 0. && k != 3 && dist <= 240.) { vec4 f = textureGrad(uCol, vec3(p.yx * ti * .137 + .3, float(k)), dx * ti * .137, dy * ti * .137); c.rgb = mix(c.rgb, mix(c.rgb, f.rgb, .62), lon); n.xy *= 1. - lon * .55; }
          C[k] = c; M[k] = n; hh[k] = w[k] + c.a * .55 * min(1., w[k] * 6.); top = max(top, hh[k]); } }
        vec3 al = vec3(0.); vec2 det = vec2(0.); float tot = 0., asf = 0.;
        for (int k = 0; k < 4; k++) { float b = max(0., hh[k] - top + .22); tot += b; al += C[k].rgb * b; det += M[k].xy * b * (k == 3 ? 1.5 : k == 0 ? 1.15 : 1.); if (k == 2) asf = b; }
        al /= tot; det /= tot; asf /= tot; al *= mix(zo.rgb * 2., vec3(1.), asf * .8);
        al *= .80 + mac * .42; al = mix(al, al * vec3(1.10, .97, .84), smoothstep(.45, .7, mac) * .6);
        // piste sterrate: fondo battuto e chiaro, due solchi di ruote più impolverati, il mezzo più scuro, il ciglio smosso. Sulla sabbia i solchi sono più scuri; sulla roccia si vede la polvere portata dalle ruote
        float pista = (1. - smoothstep(2.9, 5.2, dStr + (mac - .5) * 3.)) * (1. - asf) * (1. - .3 * w.w), so = (dStr - 1.05) / .46, solco = exp(-so * so) * (.74 + .5 * smoothstep(.35, .6, mac)), mezzo = 1. - smoothstep(.25, .75, dStr), ciglio = smoothstep(3.4, 4.6, dStr) * (1. - smoothstep(5., 6.8, dStr)) * (1. - asf);
        vec3 terra = al * vec3(1.30, 1.27, 1.20) + .022; terra = mix(terra, al * vec3(1.78, 1.80, 1.76) + .062, clamp(solco, 0., 1.) * .85); terra *= 1. - mezzo * .20; terra = mix(terra, vec3(.46, .27, .16) * (.62 + .60 * clamp(solco, 0., 1.)) * (1. - mezzo * .20), w.w * .72); vec3 rena = al * .93; rena *= 1. - .30 * clamp(solco, 0., 1.);
        float ws = w.x / max(.001, w.x + w.y); al = mix(al, mix(terra, rena, ws), pista); al *= 1. - ciglio * .20 * (1. - ws * .6); det *= 1. - pista * (.35 + .4 * clamp(solco, 0., 1.));
        if (sale > .002) { // lago salato: crosta bianca a poligoni, con i bordi rialzati
          vec4 a1, a2; vec3 b1, b2; strato(4., p * .105, dx * .105, dy * .105, a1, b1); mat2 r = mat2(.80, .60, -.60, .80); strato(4., r * p * .031, r * dx * .031, r * dy * .031, a2, b2); float vic = 1. - smoothstep(14., 70., dist);
          vec3 cs = vec3(.74, .70, .645) * (.74 + .30 * a1.a * (.35 + .65 * vic) + .20 * a2.a) * (.90 + mac * .22); cs = mix(cs, vec3(.50, .39, .30), (1. - smoothstep(.40, .62, mac + a2.a * .22)) * .42); // chiazze umide e sporche
          cs *= mix(vec3(1.), vec3(.46, .41, .37), clamp(exp(-so * so) * .62 + mezzo * .85, 0., 1.) * (.75 + .5 * (a1.a - .5))); // le tracce sul sale: due solchi e una riga scura in mezzo
          al = mix(al, cs, sale); det = mix(det, b1.xy * (.35 + .65 * vic) + (b2.xy * r) * .8, sale); }
        al *= mix(mix(vec3(1.13, .93, .74), vec3(1.10, .86, .72), w.x), vec3(1.), sale); // terra e sabbia più arancio
        diffuseColor.rgb = al;
        nMondo = normalize(vec3(nG.x + det.x, nG.y, nG.z + det.y));
        { float alS = -exp(-so * so) * pista * .075 * (1. - sale), hx = dFdx(alS), hy = dFdy(alS), kS = 1. - smoothstep(25., 70., dist); vec3 r1 = cross(py, nG), r2 = cross(nG, px); float dt = dot(px, r1); // solchi: rilievo finto, la griglia è troppo larga per farli davvero
          if (abs(dt) > 1e-9) { vec3 gS = (hx * r1 + hy * r2) / dt; gS *= min(1., .9 / max(length(gS), 1e-4)); nMondo = normalize(nMondo - gS * kS); } }
        if (uOndaN > 0) { // la sabbia che si gonfia: fianchi che franano a zolle, più scuri perché il sotto è umido, e la loro ombra lunga
          vec2 o = onda(vP.xz); if (o.y > .002) { const vec2 E = vec2(.09, 0.); float lz = max(3.4, log2(dist * .16) + 3.4), vz = 1. - smoothstep(30., 110., dist);
            #define ZOLLE(q) (textureLod(uCol, vec3((q) / 3.1 + .2, 1.), lz).a * .55 + textureLod(uCol, vec3((q).yx / 6.7, 3.), lz).a * .75)
            float z0 = ZOLLE(p), zx = ZOLLE(p + E.xy), zy = ZOLLE(p + E.yx); vec2 gr = (vec2(onda(vP.xz + E.xy).x, onda(vP.xz + E.yx).x) - o.x + (vec2(zx, zy) - z0) * o.y * .19 * vz) / E.x; gr *= min(1., 1.6 / max(length(gr), 1e-4)); nMondo = normalize(nMondo / max(nMondo.y, .2) - vec3(gr.x, 0., gr.y));
            float cre = smoothstep(.62, .40, z0); al *= mix(1., (.66 + .30 * z0) * (1. - .50 * cre * vz), o.y * .85); diffuseColor.rgb = al; cava *= 1. - .45 * cre * o.y * vz; }
          vec2 sv = normalize(uSole.xz); float pen = uSole.y / length(uSole.xz), h0 = o.x; for (int k = 1; k < 4; k++) { float l = float(k * k) * 1.1 + .4, alto = onda(vP.xz + sv * l).x - h0 - l * pen; ombraOgg *= 1. - .85 * smoothstep(0., .22 + l * .05, alto); } }
        // ombra morbida sotto la scocca del mezzo che si guida e di quello parcheggiato più vicino
        vec3 dA = vP - uAutoPos; vec2 qa = abs(vec2(dot(dA, uAutoX), dot(dA, uAutoZ))) - uAutoM.xy; float oa = length(max(qa, 0.)) + min(max(qa.x, qa.y), 0.);
        cava *= mix(1., smoothstep(-.35, uAutoM.z, oa) * uAutoM.w + 1. - uAutoM.w, (1. - smoothstep(.15, 1.0, abs(dA.y))));
        dA = vP - uFermoPos; if (abs(dA.y) < 1.) { qa = abs(vec2(dot(dA, uFermoX), dot(dA, uFermoZ))) - uFermoM.xy; oa = length(max(qa, 0.)) + min(max(qa.x, qa.y), 0.); cava *= mix(1., smoothstep(-.35, uFermoM.z, oa) * uFermoM.w + 1. - uFermoM.w, (1. - smoothstep(.15, 1.0, abs(dA.y)))); }
        dA = vP - uUomo; cava *= 1. - .50 * (1. - smoothstep(.06, .42, length(dA.xz))) * (1. - smoothstep(.05, .9, abs(dA.y)));`)
        .replace('#include <lights_fragment_begin>', () => T.ShaderChunk.lights_fragment_begin.replace('ombraMondo()', 'ombraMondo() * ombraOgg'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.95, .80, asf), .66, sale);')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(nMondo, 0.)).xyz); vec3 nonPerturbedNormal = normal;')
        .replace('#include <normal_fragment_maps>', '')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= cava; reflectedLight.indirectSpecular *= cava;');
    }, 'suolo');
    const PS = t.passo; this.np = N / 64; this.livelli = [128, 64, 32, 16, 8].map((q, l) => this.griglia(q, 64 / q, mat, l, scena)); // vicino: un vertice al metro, sulla curva
    this.pezzi = []; for (let j = 0; j < this.np; j++) for (let i = 0; i < this.np; i++) { const k = (j * this.np + i) * 2, a = d.pezzi[k], b = d.pezzi[k + 1]; this.pezzi.push({ x: i * 64, z: j * 64, box: new T.Box3(new T.Vector3(i * 64 * PS - t.meta, a - 2, j * 64 * PS - t.meta), new T.Vector3((i * 64 + 64) * PS - t.meta, b + 1, (j * 64 + 64) * PS - t.meta)) }); }
    this._f = new T.Frustum(); this._m = new T.Matrix4(); this.dett = 1;
    scena.add(this.orizzonte());
  }
  griglia(q, pz, mat, l, scena) {
    const n = q + 3, P = new Float32Array(n * n * 3), I = []; // un giro in più: "gonna" che nasconde le fessure
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = Math.min(q, Math.max(0, i - 1)), b = Math.min(q, Math.max(0, j - 1)), g = i === 0 || j === 0 || i === n - 1 || j === n - 1; P.set([a * pz, g ? .6 + pz * this.t.passo * .7 : 0, b * pz], (j * n + i) * 3); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; if ((i + j) & 1) I.push(a, a + n, a + n + 1, a, a + n + 1, a + 1); else I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } // la diagonale dei quadretti cambia verso ogni volta: tutte uguali, su un crinale fanno i denti di una sega
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.setIndex(I);
    const a = new T.InstancedBufferAttribute(new Float32Array(this.np * this.np * 3), 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute('aPezzo', a); g.instanceCount = 0;
    const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 2; scena.add(m); return { g, a, n: 0 };
  }
  aggiorna(cam) {
    this._m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this._f.setFromProjectionMatrix(this._m); for (const l of this.livelli) l.n = 0; const D = this.dett;
    for (const p of this.pezzi) { if (!this._f.intersectsBox(p.box)) continue; const d = p.box.distanceToPoint(cam.position), l = this.livelli[d < (D < .6 ? 1.5 : 16 * D) || d < (D < .6 ? 8 : 45 * D) && this.onda(p.box) ? 0 : d < (D < .6 ? 40 : 130 * D) ? 1 : d < 320 * D ? 2 : d < 800 * D ? 3 : 4]; l.a.setXYZ(l.n++, p.x, p.z, 0); }
    for (const l of this.livelli) { l.g.instanceCount = l.n; l.a.clearUpdateRanges(); l.a.addUpdateRange(0, l.n * 3); l.a.needsUpdate = true; }
  }
  /** C'è una gobba di sabbia in questo pezzo? Allora serve la griglia fitta */
  onda(b) { for (let i = 0; i < ONDE.uOndaN.value; i++) { const a = ONDE.uOndaA.value[i]; if (a.z > .15 && a.x > b.min.x - 4 && a.x < b.max.x + 4 && a.y > b.min.z - 4 && a.y < b.max.z + 4) return true; } return false; }
  /** Ombre lunghe di relitti, costruzioni e massi (vedi stampaOmbre). */
  ombreOggetti(a) { const N = this.t.N, x = new T.DataTexture(a, N, N, T.RedFormat, T.UnsignedByteType); x.magFilter = T.LinearFilter; x.minFilter = T.LinearMipmapLinearFilter; x.generateMipmaps = true; x.needsUpdate = true; U.uOmbreO.value = x; }
  orizzonte() { // oltre il bordo la terra continua: parte dalle altezze della mappa e diventa montagne lontane
    const nA = 640, nR = 32, W = this.t.meta, P = [], I = [], C = [];
    for (let r = 0; r <= nR; r++) for (let a = 0; a <= nA; a++) {
      const t = (a % nA) / nA * 6.283185, c = Math.cos(t), s = Math.sin(t), q = W / Math.max(Math.abs(c), Math.abs(s)), u = r < 2 ? 0 : Math.pow((r - 1) / (nR - 1), 1.9), R = r === 0 ? q - 14 : q + (7600 - q) * u, x = c * R, z = s * R, d = R - q;
      const e = this.t.altezza(Math.max(-W + 1, Math.min(W - 1, x)), Math.max(-W + 1, Math.min(W - 1, z))), n = fbm(x / 900 + 5, z / 900, 4) * .5 + .5 + rum(x / 210, z / 210) * .022; let m = liscia(.505, .60, n) * 95 + liscia(.612, .685, n) * 85 + liscia(.70, .775, n) * 60; m *= 1 + rum(x / 95 + 3, z / 95) * .10; // tavolati a gradoni, con i fianchi scavati
      const y = r === 0 ? e - 9 : e * (1 - liscia(0, 420, d)) + (10 + fbm(x / 300, z / 300, 3) * 16) * liscia(0, 420, d) + m * liscia(120, 1100, d) + fbm(x / 70, z / 70, 3) * (3 + Math.min(1, m / 40) * 9) * liscia(0, 120, d); P.push(x, y, z); const k = Math.min(1, m / 60); C.push(.50 - k * .06, .33 - k * .09, .21 - k * .07);
    }
    for (let r = 0; r < nR; r++) for (let a = 0; a < nA; a++) { const i = r * (nA + 1) + a; I.push(i, i + 1, i + nA + 1, i + 1, i + nA + 2, i + nA + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let r = 0; r <= nR; r++) { const i = r * (nA + 1); N.setXYZ(i + nA, N.getX(i), N.getY(i), N.getZ(i)); }
    const mat = vesti(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }), null, 'orizz'), o = new T.Group(), nS = 10; // a spicchi: si disegnano solo quelli davanti agli occhi
    for (let k = 0; k < nS; k++) { const J = []; for (let r = 0; r < nR; r++) for (let q = r * nA + k * nA / nS; q < r * nA + (k + 1) * nA / nS; q++) for (let e = 0; e < 6; e++) J.push(I[q * 6 + e]); const s = new T.BufferGeometry(); for (const n in g.attributes) s.setAttribute(n, g.attributes[n]); s.setIndex(J); const b = new T.Box3(), v = new T.Vector3(); for (const i of J) b.expandByPoint(v.fromArray(P, i * 3)); s.boundingBox = b; s.boundingSphere = b.getBoundingSphere(new T.Sphere()); const m = new T.Mesh(s, mat); m.renderOrder = 3; o.add(m); } return o;
  }
}

/** Rocce, sassolini, cespugli, pali e bidoni. */
export class Arredo {
  constructor(t, strati, tex, scena, fisica) {
    this.t = t; this.gruppi = []; const r = caso(77), M4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), p = new T.Vector3();
    const mR = this.mR = vesti(new T.MeshStandardMaterial({ roughness: .92 }), sh => {
      Object.assign(sh.uniforms, { uCol: strati.col, uNor: strati.nor });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vNL, vNW; varying float vPiede;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vL = position * sc; vNL = normalize(normal / sc); vNW = normalize(mat3(instanceMatrix) * (normal / (sc * sc))); vPiede = position.y;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL, vNL, vNW; varying float vPiede; ${GLSL_STRATI} vec3 perN;`).replace('#include <map_fragment>', `
        vec3 an = pow(abs(vNL), vec3(4.)); an /= an.x + an.y + an.z; vec3 q = vL / 3.1; vec3 a = dFdx(q), b = dFdy(q); vec4 c1, c2, c3; vec3 n1, n2, n3;
        strato(3., q.zy, a.zy, b.zy, c1, n1); strato(3., q.xz, a.xz, b.xz, c2, n2); strato(3., q.xy, a.xy, b.xy, c3, n3);
        diffuseColor.rgb = (c1 * an.x + c2 * an.y + c3 * an.z).rgb * 1.08; perN = vec3(0., n1.y, n1.x) * an.x + vec3(n2.x, 0., n2.y) * an.y + vec3(n3.x, n3.y, 0.) * an.z;
        float pol = smoothstep(.55, .95, normalize(vNW).y + perN.y * .3) * .6 + (1. - smoothstep(-.35, .1, vPiede)) * .55; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .32, .19), clamp(pol, 0., .8));`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(perN * 1.5, 0.)).xyz);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= smoothstep(-.7, .5, vPiede) * .7 + .3;');
    }, 'rocce');
    // cinque sassi diversi: sfera spaccata da piani casuali, strati orizzontali più teneri scavati dal vento, rumore
    const forme = [], lontane = []; for (let k = 0; k < 5; k++) { const pi = []; for (let i = 0; i < 11; i++) { const u = r() * 6.28, z = r() * 1.7 - .7, h = Math.sqrt(Math.max(0, 1 - z * z)); pi.push([Math.cos(u) * h, z, Math.sin(u) * h, .50 + r() * .36]); } pi.push([.28 * Math.cos(k * 2.4), .93, .28 * Math.sin(k * 2.4), .86]);
      for (const [dove, fitto] of [[forme, 7], [lontane, 3]]) { const g = new T.IcosahedronGeometry(1, fitto), a = g.attributes.position;
        for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i), m = 1; for (const [A, B, C, d] of pi) { const c = x * A + y * B + z * C; if (c > d) m = Math.min(m, d / c); } m += rum(x * 2.1 + k * 9 + z, y * 2.1 - z * 1.7) * .13 + rum(x * 5.3 + z * 3, y * 5.1 + k + z * 2) * .05; { const s = y * m * 3.4 + k * .37 + rum(x * 1.4 + k, z * 1.4) * .5, q = s - Math.floor(s), h = Math.min(1, (1 - Math.abs(y)) * 2.2); m -= h * (.075 * Math.max(0, 1 - Math.abs(q - .5) / .2) + .035 * (Math.sin(Math.floor(s) * 7.3 + k) * .5 + .5)); } a.setXYZ(i, x * m, y * m, z * m); }
        const G = saldata(g); G.computeVertexNormals(); dove.push(G); } }
    this.solide = forme;
    const perTipo = [[], [], [], [], []]; for (const o of t.rocce) { e.set(o.incl, o.rot, o.incl * .6); q.setFromEuler(e); s.set(o.g, o.g * o.schiaccia, o.g * (.8 + o.schiaccia * .25)); p.set(o.x, o.y + o.g * o.schiaccia * .45, o.z); perTipo[o.tipo].push({ m: new T.Matrix4().compose(p, q, s), x: o.x, y: p.y, z: o.z, r: o.g });
      if (fisica) fisica.creaRoccia('masso' + o.tipo, () => { const a = forme[o.tipo].attributes.position, pt = []; for (let i = 0; i < a.count; i += 9) pt.push([a.getX(i) * .985, a.getY(i) * .985, a.getZ(i) * .985]); return pt; }, [s.x, s.y, s.z], p.x, p.y, p.z, [q.x, q.y, q.z, q.w]); }
    forme.forEach((g, k) => { this.gruppo(g, mR, perTipo[k], scena, 420, true, true, -1); this.gruppo(lontane[k], mR, perTipo[k], scena, 420, false, true, 1); }); // da lontano una forma più semplice
    // archi di roccia sopra la strada: un tubo storto a strati, con le zampe larghe sotto terra. Solidi a pezzi, uno per spicchio
    (t.archi || []).forEach((o, k) => { const nU = 26, nV = 14, P = [], I = [], F = u => { const a = (-.12 + u * 1.24) * Math.PI, su = Math.max(0, Math.sin(a)), ra = 3.0 + 3.6 * (1 - su) + rum(u * 4 + k * 7, 3) * 1.6; return { c: [Math.cos(a) * (o.largo / 2 + 4) + rum(u * 3, k * 5 + 1) * 3, Math.sin(a) * o.alto, rum(u * 2.4 + 9, k * 3) * 6], n: [Math.cos(a), Math.sin(a), 0], ra }; };
      for (let i = 0; i <= nU; i++) { const { c, n, ra } = F(i / nU); for (let j = 0; j < nV; j++) { const v = j / nV * 6.28318, x = Math.cos(v), z = Math.sin(v), y0 = c[1] + n[1] * x * ra, st = y0 * .34 + rum(c[0] * .1, k) * .8, q = 1 + rum(i * .55 + x * 1.3 + k * 9, z * 1.4 + i * .2) * .5 + (Math.abs(st - Math.floor(st) - .5) < .16 ? -.13 : .04); P.push(c[0] + n[0] * x * ra * q, c[1] + n[1] * x * ra * q, c[2] + z * ra * 1.15 * q); } }
      for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const a = i * nV + j, b = i * nV + (j + 1) % nV; I.push(a, a + nV, b, b, a + nV, b + nV); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); q.setFromAxisAngle(p.set(0, 1, 0), o.rot); p.set(o.x, o.y, o.z); this.gruppo(g, mR, [{ m: new T.Matrix4().compose(p, q, s.set(1, 1, 1)), x: o.x, y: o.y, z: o.z, r: 30 }], scena, 1500, true);
      if (fisica) for (let i = 0; i < nU; i += 2) fisica.creaRoccia(`arco${k}_${i}`, () => { const L = []; for (const e of [i, Math.min(nU, i + 2)]) for (let j = 0; j < nV; j += 2) L.push(P.slice((e * nV + j) * 3, (e * nV + j) * 3 + 3)); return L; }, [1, 1, 1], o.x, o.y, o.z, [q.x, q.y, q.z, q.w]); });
    // cespugli
    const mC = vesti(new T.MeshStandardMaterial({ map: tex.cespugli, alphaTest: .42, roughness: 1, side: T.DoubleSide }), sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTempo; varying float vAlt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlt = position.y; vec2 vv = instanceMatrix[3].xz; transformed.x += position.y * position.y * .07 * sin(uTempo * 2.3 + vv.x * .3 + vv.y * .2); transformed.z += position.y * position.y * .05 * sin(uTempo * 3.1 + vv.y);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlt;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 1.25; ').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(uSole * .75 + vec3(0., .6, 0.), 0.)).xyz); vec3 nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= .35 + .75 * vAlt; reflectedLight.indirectDiffuse *= .45 + .55 * vAlt;');
    }, 'cespugli');
    for (let k = 0; k < 3; k++) { const g = croce(k), L = t.cespugli.filter(c => c.tipo === k).map(c => { e.set(0, c.rot, 0); q.setFromEuler(e); s.set(c.g * 1.5, c.g * 1.15, c.g * 1.5); p.set(c.x, c.y, c.z); return { m: new T.Matrix4().compose(p, q, s), x: c.x, y: c.y, z: c.z, r: c.g }; }); this.gruppo(g, mC, L, scena, 260, true); this.gruppi[this.gruppi.length - 1].I.receiveShadow = false; }
    // sassolini attorno alla camera
    this.nS = 1300; this.sassi = new T.InstancedMesh(forme[0].clone(), mR, this.nS); this.sassi.geometry = piccola(caso(3)); this.sassi.frustumCulled = false; this.sassi.receiveShadow = true; scena.add(this.sassi); this.cx = 1e9; this.o4 = [0, 0, 0, 0];
    // pali della vecchia linea elettrica
    const mP = vesti(new T.MeshStandardMaterial({ color: 0x5a4636, roughness: .95 }), sh => { sh.uniforms.uCol = strati.col; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform highp sampler2DArray uCol;').replace('#include <map_fragment>', 'float v = texture(uCol, vec3(vL.y * .035, (vL.x + vL.z) * 1.7, 3.)).a; diffuseColor.rgb *= .45 + v * .95;'); }, 'pali');
    const gP = palo(), L = t.pali.map(o => { e.set(o.incl, o.rot, o.incl2); q.setFromEuler(e); p.set(o.x, t.altezza(o.x, o.z) - .3, o.z); if (fisica) fisica.creaRoccia('palo', () => [-.11, .11].flatMap(a => [-.11, .11].flatMap(b => [[a, 0, b], [a, 6, b]])), null, p.x, p.y, p.z, [q.x, q.y, q.z, q.w], LIV.PALO); return { m: new T.Matrix4().compose(p, q, s.set(1, 1, 1)), x: o.x, y: p.y + 3, z: o.z, r: 4 }; }); this.gruppo(gP, mP, L, scena, 700, true);
    // paletti lungo gli sterrati: ferri storti con uno straccio rosso, oppure segnalimite dell'autostrada ripiantati qui: di notte il catarifrangente brilla se lo prendono i fari. Si piegano quando ci passi sopra
    const mZ = vesti(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide }), sh => { sh.uniforms.uCol = strati.col; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTempo; uniform vec3 uAutoPos, uAutoX, uAutoZ; uniform vec4 uAutoM; attribute float aStoffa; varying vec4 vZan;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vZan = vec4(position, aStoffa);
      vec3 bZ = instanceMatrix[3].xyz; vec3 dZ = bZ - uAutoPos; float fZ = bZ.x * .7 + bZ.z * .9; transformed.x += aStoffa * (.05 * sin(uTempo * 7. + fZ - aStoffa * 3.) + .03 * sin(uTempo * 11.3 + fZ)); transformed.y += aStoffa * .03 * sin(uTempo * 5.1 + fZ);
      vec2 qZ = abs(vec2(dot(dZ, uAutoX), dot(dZ, uAutoZ))) - uAutoM.xy; float kZ = (1. - smoothstep(.15, 1.2, length(max(qZ, 0.)))) * step(abs(dZ.y), 3.); vec3 vZ = transpose(mat3(instanceMatrix)) * vec3(normalize(dZ.xz + vec2(1e-4)), 0.).xzy; transformed.xz += vZ.xz * position.y * kZ * .95; transformed.y *= 1. - .82 * kZ;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vZan; uniform highp sampler2DArray uCol;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .40, .04) * min(3., fascio(vMondo + cameraPosition) * .8) * step(.25, vColor.r) * step(.12, vColor.g) * step(vColor.g, .38);').replace('#include <color_fragment>', `#include <color_fragment>
      float zA = texture(uCol, vec3(vZan.y * .16 + .3, atan(vZan.z, vZan.x - .05) * .21 + vZan.x * .9, 3.)).a, zB = texture(uCol, vec3(vZan.xy * vec2(.9, .7) + vZan.z, 1.)).a, rosso = step(.25, vColor.r) * step(vColor.g, .1), osso = step(.4, vColor.g);
      if (vZan.w > .55 + zB * .75) discard; // orli strappati
      diffuseColor.rgb *= mix(.50 + zA * .95, .62 + zA * .62, osso); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .20, .13) * (.6 + zB), rosso * smoothstep(.30, .72, zB) * .62 + osso * (1. - smoothstep(.02, .62, vZan.y)) * .72);
      diffuseColor.rgb *= 1. - osso * (1. - smoothstep(.30, .50, zA)) * .45;`); }, 'paletti');
    for (let k = 0; k < 2; k++) this.gruppo(paletto(k), mZ, t.paletti.filter(o => o.tipo === k).map(o => { e.set(o.incl, o.rot, o.incl2); q.setFromEuler(e); p.set(o.x, o.y, o.z); return { m: new T.Matrix4().compose(p, q, s.set(o.g, o.g, o.g)), x: o.x, y: o.y, z: o.z, r: 1 }; }), scena, 260, true);
    // bidoni
    const mB = this.mB = vesti(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6, metalness: .25, vertexColors: true }), sh => { sh.uniforms.uLam = { value: tex.lamiera }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aId; varying vec3 vL; varying float vId;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position; vId = aId;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying float vId; uniform sampler2D uLam; float rg;').replace('#include <map_fragment>', `vec2 u = vec2(atan(vL.z, vL.x) * .29 + vId * .37, vL.y + vId * .21); vec3 k = texture2D(uLam, u * .8).rgb; rg = smoothstep(.40, .58, k.r + .10 * smoothstep(.3, .45, abs(vL.y))); vec3 ba = mod(vId, 3.) < 1. ? vec3(.40, .09, .04) : mod(vId, 3.) < 2. ? vec3(.10, .18, .22) : vec3(.42, .30, .10);
        diffuseColor.rgb = mix(ba * (.8 + k.b * .4), mix(vec3(.10, .040, .020), vec3(.36, .15, .06), k.b), rg); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .35, .22), .25 * k.b);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.45, .95, rg);'); }, 'bidoni');
    this.bid = new T.InstancedMesh(bidone(), mB, t.bidoni.length); this.bid.castShadow = this.bid.receiveShadow = true; this.bid.frustumCulled = false; scena.add(this.bid);
    this.bidId = new Float32Array(t.bidoni.length); this.bid.geometry.setAttribute('aId', new T.InstancedBufferAttribute(this.bidId, 1).setUsage(T.DynamicDrawUsage)); if (fisica) t.bidoni.forEach(([x, z], i) => { fisica.creaBidone(x, t.altezza(x, z) + .46, z, .29, .88, 24)._id = i; }); this.fisica = fisica;
  }
  gruppo(g, m, L, scena, raggio, ombra, cresce, parte = 0) { const I = new T.InstancedMesh(g, m, Math.max(1, L.length)); I.count = 0; I.castShadow = ombra; I.receiveShadow = true; I.frustumCulled = false; scena.add(I); const C = new Map(); for (const o of L) { const k = Math.floor(o.x / 160) * 1000 + Math.floor(o.z / 160); let c = C.get(k); if (!c) C.set(k, c = { x: (Math.floor(o.x / 160) + .5) * 160, z: (Math.floor(o.z / 160) + .5) * 160, L: [] }); c.L.push(o); } this.gruppi.push({ I, C: [...C.values()], raggio, cresce, parte }); } // cresce: più è grande, più si vede da lontano; parte: -1 solo da vicino, 1 solo da lontano
  aggiorna(cam, dett, tick) {
    if (tick % 6 === 0) { const d = cam.getWorldDirection(this._d || (this._d = new T.Vector3())), lato = Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * .00873) * cam.aspect) + .35)); for (const { I, C, raggio, cresce, parte } of this.gruppi) { let n = 0; const max = raggio * (cresce ? 2.2 : 1) * dett + 114; for (const c of C) if (Math.abs(c.x - cam.position.x) < max && Math.abs(c.z - cam.position.z) < max) for (const o of c.L) { // a caselle di 160 metri: si guardano solo quelle vicine
           const x = o.x - cam.position.x, z = o.z - cam.position.z, q = Math.hypot(x, z); if (q > (cresce ? raggio * Math.min(2.2, .55 + o.r * .4) : raggio) * dett || (q > 45 && x * d.x + z * d.z < q * lato) || (parte && (q > 48 + o.r * 22) !== parte > 0)) continue; I.setMatrixAt(n++, o.m); } I.count = n; I.visible = n > 0; I.instanceMatrix.clearUpdateRanges(); I.instanceMatrix.addUpdateRange(0, n * 16); I.instanceMatrix.needsUpdate = true; } }
    const px = cam.position.x, pz = cam.position.z;
    if (Math.hypot(px - this.cx, pz - this.cz) > 1.5 || this.cx > 1e8) { this.cx = px; this.cz = pz; const m = this._m || (this._m = new T.Matrix4()), lato = 36, c = 1.95, o = this.o4; let n = 0; const i0 = Math.floor(px / c), j0 = Math.floor(pz / c);
      for (let j = -18; j < 18; j++) for (let i = -18; i < 18; i++) { const a = i0 + i, b = j0 + j; let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); const f1 = ((h >>> 0) & 1023) / 1023, f2 = ((h >>> 10) & 1023) / 1023, f3 = ((h >>> 20) & 1023) / 1023; const x = (a + f1) * c, z = (b + f2) * c; this.t.superficie(x, z, o); if (f3 < .25 + o[0] * .72 + (o[2] + o[4]) * .7 || n >= this.nS) continue; const q = Math.hypot(x - px, z - pz); const g = (.022 + .075 * Math.pow(f3, 9)) * Math.min(1, Math.max(0, (34 - q) / 6)); if (g <= .002) continue; const y = this.t.altezza(x, z), an = f1 * 6.28, C = Math.cos(an) * g, S = Math.sin(an) * g; m.set(C, 0, S * 1.2, x, 0, g * .8, 0, y + g * .2, -S, 0, C * 1.2, z, 0, 0, 0, 1); this.sassi.setMatrixAt(n++, m); }
      this.sassi.count = n; this.sassi.instanceMatrix.needsUpdate = true; }
    if (this.fisica) { const m = this._m2 || (this._m2 = new T.Matrix4()), q = this._q || (this._q = new T.Quaternion()), p = this._p || (this._p = new T.Vector3()), s = this._s || (this._s = new T.Vector3(1, 1, 1)), R = (240 * dett) ** 2; let n = 0; for (const b of this.fisica.oggetti) { const a = b.GetPosition(), x = a.GetX(), z = a.GetZ(); if ((x - px) ** 2 + (z - pz) ** 2 > R) continue; p.set(x, a.GetY(), z); const r = b.GetRotation(); q.set(r.GetX(), r.GetY(), r.GetZ(), r.GetW()); this.bidId[n] = b._id; this.bid.setMatrixAt(n++, m.compose(p, q, s)); } this.bid.count = n; this.bid.visible = n > 0; this.bid.instanceMatrix.needsUpdate = this.bid.geometry.attributes.aId.needsUpdate = true; }
  }
}
function saldata(g) { // unisce i vertici doppi per avere normali morbide
  const a = g.attributes.position, m = new Map(), P = [], I = []; for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i)].map(x => Math.round(x * 5e3)).join(); let j = m.get(k); if (j === undefined) { j = P.length / 3; m.set(k, j); P.push(a.getX(i), a.getY(i), a.getZ(i)); } I.push(j); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setIndex(I); return o;
}
function piccola(r) { const g = new T.IcosahedronGeometry(1, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), m = 1.08 + rum(x * 1.9 + 3, y * 1.7 + z * 2.3) * .55; a.setXYZ(i, x * m, y * m, z * m); } const G = saldata(g); G.computeVertexNormals(); return G; }
function croce(k) { const P = [], N = [], UV = [], I = []; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI, c = Math.cos(a) * .5, s = Math.sin(a) * .5, b = P.length / 3, e = .004; P.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); for (let j = 0; j < 4; j++) N.push(0, 1, 0); UV.push(k / 3 + e, 0, (k + 1) / 3 - e, 0, (k + 1) / 3 - e, 1, k / 3 + e, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); return g; }
function fondi(L) { const P = [], N = [], C = [], I = []; for (const [g, c] of L) { const b = P.length / 3, p = g.attributes.position.array, n = g.attributes.normal.array; for (const x of p) P.push(x); for (const x of n) N.push(x); for (let i = 0; i < p.length / 3; i++) C.push(...(c || [1, 1, 1])); if (g.index) for (const i of g.index.array) I.push(i + b); else for (let i = 0; i < p.length / 3; i++) I.push(i + b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
/** 0: ferro storto con lo straccio rosso; 1: segnalimite dell'autostrada, bianco con la fascia nera e il catarifrangente. aStoffa: quanto si muove col vento */
function paletto(tipo) {
  const L = [], tubo = (f, r0, r1, lati, n, col) => { const g = new T.CylinderGeometry(1, 1, 1, lati, n, true), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getY(i) + .5, [x, y, z] = f(u), k = r0 + (r1 - r0) * u; a.setXYZ(i, x + a.getX(i) * k, y, z + a.getZ(i) * k); } g.computeVertexNormals(); L.push([g, col, 0]); };
  const telo = (P, col) => { const g = new T.BufferGeometry(), V = [], I = []; P.forEach(([x, y, z, h]) => V.push(x, y, z, x + .02, y - h, z)); for (let i = 0; i < P.length - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); L.push([g, col, 1]); };
  if (!tipo) { tubo(u => [.10 * Math.sin(u * 2.6), u * 1.95 - .3, .05 * u * u], .026, .018, 5, 5, [.17, .075, .04]); telo([[.05, 1.58, .05, .26], [.20, 1.57, .07, .24], [.36, 1.52, .05, .20], [.50, 1.49, .08, .12]], [.46, .035, .02]); tubo(u => [.045, 1.32 + u * .10, .04], .036, .034, 5, 1, [.40, .035, .02]); }
  else { const F = y => [.10 * y * y, y, .02 * y], B = [.60, .57, .50], N = [.030, .029, .028]; tubo(u => F(-.35 + u * 1.20), .072, .066, 6, 4, B); tubo(u => F(.85 + u * .24), .0675, .0665, 6, 1, N); tubo(u => F(1.09 + u * .10), .066, .064, 6, 1, B); tubo(u => F(1.19 + u * .035), .064, .004, 6, 1, B);
    for (const s of [1, -1]) { const g = new T.BoxGeometry(.012, .15, .050), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y, z] = F(.965); a.setXYZ(i, x + s * .064 + a.getX(i), y + a.getY(i), z + a.getZ(i)); } L.push([g, s > 0 ? [.85, .26, .03] : [.42, .16, .05], 0]); } }
  const g = fondi(L.map(([g, c]) => [g, c])), A = []; for (const [q, , m] of L) for (let i = 0; i < q.attributes.position.count; i++) A.push(m ? Math.floor(i / 2) / 3 : 0); g.setAttribute('aStoffa', new T.Float32BufferAttribute(A, 1)); return g;
}
function palo() { const t = new T.CylinderGeometry(.085, .125, 7.4, 9, 6).translate(0, 3.7, 0), b = new T.BoxGeometry(1.9, .11, .10).translate(0, 6.75, .11), c = new T.BoxGeometry(1.3, .10, .09).rotateZ(.05).translate(.05, 6.1, .11), L = [[t], [b], [c]]; for (const x of [-.85, -.45, .45, .85]) L.push([new T.CylinderGeometry(.035, .045, .13, 7).translate(x, 6.87, .11)]); L.push([new T.CylinderGeometry(.012, .012, .8, 4).rotateZ(.9).translate(.34, 6.45, .14)]); return fondi(L); }
function bidone() { const p = [[.0001, -.44], [.27, -.44], [.288, -.435], [.295, -.44], [.297, -.425], [.288, -.415], [.286, -.17], [.296, -.155], [.296, -.135], [.286, -.12], [.286, .12], [.296, .135], [.296, .155], [.286, .17], [.288, .415], [.297, .425], [.295, .44], [.285, .44], [.278, .42], [.0001, .42]]; return fondi([[new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 22)], [new T.CylinderGeometry(.03, .03, .03, 10).translate(.17, .435, 0)]]); }
