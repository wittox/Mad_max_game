// Mette insieme il mezzo che si vede: carrozzeria, vetri, ruote, sospensioni che si muovono, volante, luci.
// Ogni mezzo è descritto da un file in mezzi/ (vedi mezzi/LEGGIMI.md per il formato).
import * as T from 'three';
import { U, vesti } from './luce.js';
import { creaVolante } from './modello_auto.js';
import { Modello, V } from './attrezzi.js';
import { assiDi } from './parametri.js';
import { scegliVersione, ombraLeggera } from './leggero.js';

export function geo(g, ao) { const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(g.p, 3)); o.setAttribute('normal', new T.BufferAttribute(g.n, 3)); o.setAttribute('aCol', new T.BufferAttribute(g.c, 3)); o.setAttribute('aMat', new T.BufferAttribute(g.m, 4)); const n = g.p.length / 3; if (ao && g.da) { const a = new Uint8Array(n); a.set(ao); for (let i = 0; i < g.da.length; i++) a[g.base + i] = ao[g.da[i]]; ao = a; } o.setAttribute('aAo', new T.BufferAttribute(ao || new Uint8Array(n).fill(200), 1, true)); o.setIndex(new T.BufferAttribute(g.i, 1)); if (g.versioni) { o.userData.versioni = g.versioni; o.userData.versOmbra = g.versOmbra; o.setDrawRange(0, g.pieno); } return o; }

const V_AUTO = '#include <common>\nattribute vec3 aCol; attribute vec4 aMat; attribute float aAo; varying vec3 vC, vL, vNL; varying vec4 vM; varying float vAo;';
/** ruota: true per le ruote, 'luogo' per relitti e costruzioni (chiazze grandi e colature, sabbia ammucchiata in basso), altrimenti carrozzeria */
export function materialeLamiera(tex, ruota) {
  const luogo = ruota === 'luogo'; if (luogo) ruota = false;
  const u = { uLam: { value: tex.lamiera }, uPolvere: { value: .35 }, uFari: { value: 0 }, uStop: { value: 0 }, uCaldo: { value: 0 }, uBasso: { value: new T.Vector2(.62, .32) } };
  const m = vesti(new T.MeshStandardMaterial({ roughness: 1, metalness: 1, side: ruota ? T.FrontSide : T.DoubleSide }), sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', V_AUTO).replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aCol; vL = position; vNL = normal; vM = aMat; vAo = aAo;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vC, vL, vNL; varying vec4 vM; varying float vAo; uniform sampler2D uLam; uniform float uPolvere, uFari, uStop, uCaldo, uTempo; uniform vec2 uBasso; float rRuv, rMet; vec3 luceP; vec2 grad;
      float caos(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
      // quanto è viva la brace: q 0 = ferma, .3 = ogni tanto un tremito, 1 = quasi spenta, 2 = va e viene; f = fase, per non farle guizzare tutte insieme
      float guizzo(float q, float f) { if (q < .01) return 1.; if (q > 1.5) return .07 + .93 * pow(max(0., cos(uTempo * 5.2 - f * 6.2832)), 4.); f = floor(f * 512. + .5) / 512.; float t = uTempo + f * 61.7, a = caos(floor(t * 13.) + f * 7.), b = caos(floor(t * .7) + f * 31.); return mix(1., step(.45, a), step(1. - q * .55, b)) * (1. - q * .25 * caos(floor(t * 31.))); }`)
      .replace('#include <map_fragment>', `
        vec3 an = abs(vNL); an = pow(an, vec3(4.)); an /= max(an.x + an.y + an.z, 1e-5); float lt = vL.x > 0. ? .37 : 0.;
        vec2 uA = vec2(vL.z, vL.y) * .62 + lt, uB = vec2(vL.x, vL.z) * .62 + .21, uC = vec2(vL.x, vL.y) * .62 + .57;
        vec3 k = texture2D(uLam, uA).rgb * an.x + texture2D(uLam, uB).rgb * an.y + texture2D(uLam, uC).rgb * an.z;
        vec3 k2 = mix(texture2D(uLam, (an.y > .5 ? vL.xz : vec2(vL.z + vL.x, vL.y)) * 2.7 + .4).rgb, texture2D(uLam, (an.y > .5 ? vL.xz : vec2(vL.z - vL.x, vL.y)) * 2.7 + .4).rgb, smoothstep(.10, .30, vNL.x * vNL.z)); // due proiezioni: con una sola le lamiere a 45 gradi vengono a strisce
${luogo ? `        vec2 uG = an.y > .5 ? vL.xz : vec2(vL.z * 1.13 + vL.x * .97, vL.y * .55); vec3 kG = texture2D(uLam, uG * .083 + .31).rgb, kC = texture2D(uLam, vec2((vL.z + vL.x) * .9, vL.y * .045) + .7).rgb; k = clamp(k * .55 + kG * .45 + (kG - .5) * .35 + (an.y > .5 ? vec3(0.) : (kC - .5) * .30), 0., 1.);
        k2 = clamp(k2 * .45 + texture2D(uLam, mat2(.80, .60, -.60, .80) * uG * .61 + .13).rgb * .55 + (kG - .5) * .15, 0., 1.);
` : ''}        float tipo = floor(vM.w * 4. + .5), ao = vAo; vec3 col = vC; rRuv = vM.x; rMet = vM.y; luceP = vec3(0.);
        float basso = (1. - smoothstep(uBasso.y, uBasso.x, vL.y)) * ${ruota ? '0.' : '1.'};
        if (tipo < .5) { // vernice bruciata dal sole: sbiadita in alto, graffiata, arrugginita in basso e nelle pieghe
          col = mix(col, vec3(dot(col, vec3(.35, .50, .15))) * vec3(1.06, .98, .88), .28) * .92;
          float r = k.r + (k2.r - .5) * .22 + basso * .16 + (1. - ao) * .10 + vM.z * .5 - .20;
          float su = smoothstep(.55, 1., vNL.y); col = mix(col, vec3(dot(col, vec3(.35))) + vec3(.035, .030, .024), su * .42 + .10 * k2.b); rRuv = mix(rRuv, .62, su * .7) + k2.b * .10;
          float pri = smoothstep(.62, .645, r), rug = smoothstep(.665, .72, r); col = mix(col, vec3(.17, .070, .042), pri);
          col = mix(col, vec3(.36, .34, .31), k.g * .75 * (1. - rug)); rMet = k.g * .6;
          vec3 cr = mix(vec3(.075, .028, .014), vec3(.190, .080, .034), smoothstep(.3, .8, k2.r + k.b * .25)); col = mix(col, cr, rug); rRuv = mix(rRuv, .93, rug); rMet *= 1. - rug;
          col = mix(col, col * vec3(.62, .42, .30), smoothstep(.55, .62, r) * (1. - rug) * .6);
        } else if (tipo < 1.5) { float rug = smoothstep(.72 - vM.z * .42, .86 - vM.z * .42, k2.r * .6 + k.r * .4); col = mix(col, mix(vec3(.080, .032, .017), vec3(.180, .080, .036), k2.b), rug); rRuv = mix(rRuv + k2.b * .15, .92, rug); rMet = mix(rMet, .1, rug); }
        else if (tipo < 2.5) { rRuv = clamp(rRuv + (k2.b - .5) * .15, .05, 1.); }
        else if (tipo < 3.5) { luceP = vec3(1., .86, .62) * uFari * 9.; }
        else if (tipo < 4.5) { luceP = vec3(1., .025, .012) * uStop * 1.5; }
        else if (tipo < 5.5) { // osso e corno: venature, crepe scure, sporco nelle pieghe
          float cre = smoothstep(.50, .80, k2.g) * .5 + smoothstep(.60, .78, k.r) * .35; col *= .74 + .46 * k2.b; col = mix(col, vec3(.085, .052, .032), clamp(cre + (1. - ao) * .45, 0., .8)); rRuv = clamp(rRuv + (k2.b - .5) * .35, .18, 1.); rMet = 0.; }
        else if (tipo > 6.5) { float a = guizzo(vM.x, vM.z); luceP = vC * vM.y * 1.75 * a; col = vC * .30 + .05; rRuv = .22; rMet = 0.; } // brace e chiarore del fuoco
        else { // metallo cotto dal calore: brunito, e rovente quando si dà gas
          col = mix(col, mix(vec3(.10, .055, .045), vec3(.20, .16, .21), k2.b), .55); rRuv = mix(rRuv, .7, k.r * .6); luceP = mix(vec3(1., .10, .01), vec3(1., .26, .05), uCaldo) * uCaldo * uCaldo * (.12 + k2.b * k2.b * 1.1); }
        // polvere: si posa sulle superfici in alto, in basso e nelle fessure
        float pv = uPolvere * (smoothstep(.2, 1., vNL.y) * .75 + basso * 1.05 + (1. - ao) * .55 + .22) * (.45 + k.b * 1.1) * (tipo > 6.5 ? .28 : tipo > 2.5 ? .55 : 1.);
        pv = clamp(pv, 0., .93); col = mix(col, vec3(.45, .315, .20) * (.8 + k2.b * .3), pv); rRuv = mix(rRuv, .97, pv); rMet *= 1. - pv; luceP *= 1. - pv * .5;
        ${ruota ? '' : 'if (!gl_FrontFacing && tipo < 1.5) { col = vec3(.045, .036, .028) * (.6 + k.b * .6); rRuv = .97; rMet = 0.; }'}
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rRuv, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rMet;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += luceP;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAo * vAo * .35 + vAo * .85; reflectedLight.indirectSpecular *= smoothstep(.05, .75, vAo); reflectedLight.directDiffuse *= smoothstep(0., .25, vAo);');
  }, luogo ? 'luogo' : ruota ? 'ruota' : 'carrozzeria');
  m.u = u; return m;
}

const Y = new T.Vector3(0, 1, 0), tA = new T.Vector3(), tB = new T.Vector3(), tQ = new T.Quaternion(), tS = new T.Vector3(1, 1, 1), tM = new T.Matrix4();

/** Pezzi delle sospensioni, costruiti in piedi lungo +Y e lunghi 1: a ogni fotogramma si stirano fra l'attacco sul telaio e la ruota. */
function pezzoSosp(d, L) {
  const M = new Modello(), k = p => [p[0], p[1] / L, p[2]]; M.tr = { p: k, n: n => n };
  if (d.t === 'molla') { // molla a spirale, con i piattelli
    const g = d.giri || 7, f = d.filo || .012, R = d.r || .07, c = []; M.vernice(d.col || [.42, .055, .025], d.rug ?? .30, .38); const n = g * 14; for (let i = 0; i <= n; i++) { const t = i / n, a = t * g * 6.28318, s = Math.min(1, t * g, (1 - t) * g); c.push([Math.cos(a) * R, f * 1.2 + (L - f * 2.4) * (t * .94 + .03 * (s < 1 ? t > .5 ? 2 - s : s : 1)), Math.sin(a) * R]); } M.tubo(c, f, 7);
    M.ferro(.5); for (const [y, s] of [[0, 1], [L, -1]]) M.tornio([[.0003, 0], [R + f * 2.2, 0], [R + f * 2.2, f * .9], [R * .5, f * 1.1], [.0003, f * 1.1]], 16, [0, y, 0], [0, s, 0]);
  } else if (d.t === 'corpo') { // cilindro dell'ammortizzatore
    const R = d.r; M.vernice(d.col || [.50, .36, .06], .22, .35); M.tornio([[.0003, 0], [R * .8, 0], [R, R * .3], [R, L - R * .5], [R * .86, L - R * .1], [R * .45, L], [.0003, L]], 14, [0, 0, 0], [0, 1, 0]); M.cromo(.2); for (const y of [.16, .82]) M.tornio([[R, L * y - R * .22], [R * 1.12, L * y - R * .16], [R * 1.12, L * y + R * .16], [R, L * y + R * .22]], 14, [0, 0, 0], [0, 1, 0]); M.ferro(.5); M.tornio([[R * .3, -R * .55], [R * .62, -R * .5], [R * .62, R * .5], [R * .3, R * .55]], 12, [0, 0, 0], [1, 0, 0]);
  } else if (d.t === 'stelo') { M.mat([.70, .68, .64], .14, 1, .05, .25); M.tubo([[0, 0, 0], [0, L, 0]], d.r, 10); M.ferro(.5); M.tornio([[d.r * .8, -d.r * 1.3], [d.r * 1.9, -d.r * 1.2], [d.r * 1.9, d.r * 1.2], [d.r * .8, d.r * 1.3]], 12, [0, 0, 0], [1, 0, 0]);
  } else { // braccio: tubo o scatolato, con gli snodi alle estremità
    const R = d.r || .03; if (d.col) M.vernice(d.col, d.rug ?? .4); else M.ferro(d.rug ?? .6, [.17, .16, .15]);
    if (d.scatolato) { const a = d.scatolato, w = t => R * (a - (a - 1) * Math.abs(t * 2 - 1) ** 1.6), q = [[-1, -.62], [-.86, -.72], [.86, -.72], [1, -.62], [1, .62], [.86, .72], [-.86, .72], [-1, .62]]; M.griglia((i, j) => { const t = j / 10, [x, z] = q[i % 8]; return [x * w(t), L * (.03 + .94 * t), z * R]; }, 8, 10, { chiusa: true }); } else M.tubo([[0, L * .02, 0], [0, L * .98, 0]], R, 10);
    M.ferro(.45, [.11, .10, .095]); for (const y of [0, L]) M.tornio([[.0003, -R * 1.5], [R * 1.25, -R * 1.5], [R * 1.5, -R * 1.2], [R * 1.5, R * 1.2], [R * 1.25, R * 1.5], [.0003, R * 1.5]], 12, [0, y, 0], [1, 0, 0]);
  }
  M.tr = null; return M.fine();
}
function ponte(d, m) { // assale rigido fra le due ruote: x va da -m a +m
  const M = new Modello(), R = d.r || .06, D = d.diff ?? .17, ox = d.x || 0; M.ferro(d.rug ?? .65, [.15, .14, .13]); M.tubo([[-m, 0, 0], [-m * .55, 0, 0], [ox - D * 1.3, 0, 0], [ox - D * .7, 0, 0]], t => R * (1 + .35 * t * t), 12); M.tubo([[m, 0, 0], [m * .55, 0, 0], [ox + D * 1.3, 0, 0], [ox + D * .7, 0, 0]], t => R * (1 + .35 * t * t), 12);
  if (D > 0) { M.tornio([[.0003, -D * .95], [D * .55, -D * .82], [D * .95, -D * .35], [D, 0], [D * .95, D * .35], [D * .74, D * .55], [D * .72, D * .74], [.0003, D * .80]], 20, [ox, 0, 0], [0, 0, 1]); M.ferro(.4); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28318; M.bullone([ox + Math.cos(a) * D * .84, Math.sin(a) * D * .84, -D * .52], [0, 0, -1], D * .055); } }
  if (d.punte) { M.ferro(.5); M.due(() => M.punta([m * .5, -R, 0], [0, -1, 0], R * .6, R * 2.4)); } return M.fine();
}

/** Fiamme dagli scarichi e dalla turbina: piani incrociati che si accendono da soli. Ogni fiamma: { p, d, r, l, quando: 'cambio' | 'gas' | 'getto', due } */
export function creaFiamme(L) { // i fuochi grandi (torcia, bracieri, segnale della vetta) sullo schermo non scendono mai sotto una misura: di notte fanno da faro a chi è lontano
  const P = [], U_ = [], A = [], B = [], F = [], I = [], uF = { value: new T.Vector3() }; let k = 0;
  for (const f of L.flatMap(f => f.due ? [f, { ...f, p: [-f.p[0], f.p[1], f.p[2]], d: [-f.d[0], f.d[1], f.d[2]] }] : [f])) { const n = V.n(f.d), a = V.n(Math.abs(n[1]) > .9 ? V.x(n, [1, 0, 0]) : V.x(n, [0, 1, 0])), b = V.x(n, a), t = { cambio: 0, gas: 1, getto: 2 }[f.quando || 'cambio']; k++;
    for (let q = 0; q < 3; q++) { const w = q * 1.0472, s = V.add(V.per(a, Math.cos(w)), b, Math.sin(w)), i = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(...f.p); U_.push(x, y); A.push(...V.per(n, f.l)); B.push(...V.per(s, f.r * (t === 2 ? 1.5 : 2.6))); F.push(t, k * 3.7 + q); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); } }
  const g = new T.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); at('position', P, 3); at('uv', U_, 2); at('aA', A, 3); at('aB', B, 3); at('aF', F, 2); g.setIndex(I);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { uF, uTempo: U.uTempo },
    vertexShader: 'attribute vec3 aA, aB; attribute vec2 aF; uniform vec3 uF; uniform float uTempo; varying vec2 vU; varying vec3 vK; void main(){ float f = aF.x < .5 ? uF.x : aF.x < 1.5 ? uF.y : uF.z; f *= .82 + .18 * sin(uTempo * 61. + aF.y * 9.) * sin(uTempo * 37. + aF.y); vU = uv; vU.x *= 1.; vK = vec3(f, aF.y, aF.x); float l = length(aA), K = l > 2.5 ? clamp(length((modelViewMatrix * vec4(position, 1.)).xyz) * .035 / l, 1., 6.) : 1.; vec3 p = position + (aA * uv.y * (.25 + .75 * f) + aB * uv.x) * K; gl_Position = f < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: `varying vec2 vU; varying vec3 vK; uniform float uTempo; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float r2(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1.)), f.x), f.y); }
      void main(){ float y = vU.y, x = abs(vU.x), a; vec3 c;
        if (vK.z < 1.5) { float n = r2(vec2(vU.x * 1.8 + vK.y, y * 3.2 - uTempo * 11.)) * .6 + r2(vec2(vU.x * 4.5 + vK.y, y * 7. - uTempo * 19.)) * .4, w = mix(.34, .80, smoothstep(0., .45, y)) * (1. - smoothstep(.45, 1., y) * .75); a = (1. - smoothstep(w * .15, w, x + (n - .5) * .55 * y)) * (1. - smoothstep(.35, 1., y + (n - .5) * .7)) * vK.x; c = mix(vec3(1.5, .95, .42), vec3(1.3, .24, .03), smoothstep(.05, .75, y + x * .5)); c = mix(vec3(.35, .5, 1.3), c, smoothstep(0., .16, y)); }
        else { float w = mix(.60, .10, y), d = pow(abs(cos(y * 15.7)), 6.) * (1. - y), n = r2(vec2(vU.x * 3. + vK.y, y * 9. - uTempo * 30.)); a = (1. - smoothstep(w * .1, w, x)) * (1. - y) * smoothstep(0., .08, y) * vK.x * (.7 + .5 * n); c = mix(vec3(.45, .65, 1.6), vec3(1.6, .55, .12), smoothstep(.0, .55, y + x)) + vec3(1.6, 1.1, .7) * d * (1. - smoothstep(0., .35, x)); }
        gl_FragColor = vec4(c * a * 2.4, 0.);
        #include <tonemapping_fragment>
        gl_FragColor.a = 0.; }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 31; o.userData.uF = uF.value; return o;
}

/** Aloni attorno a fuochi e braci: strisce morbide che guardano sempre la telecamera e si sommano alla scena. L: [{ a, b, r, col, forza, guizzo, fase, n }], vedi Modello.alone; n = faccia su cui sta la luce: vista da dietro l'alone si spegne. Quelli più larghi di quattro metri (torcia, vetta) sono fari: si vedono anche da lontano */
export function creaAloni(L) {
  const g = new T.InstancedBufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(a), s)); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  at('aA', L.flatMap(f => [...f.a, f.r]), 4); at('aB', L.flatMap(f => [...f.b, f.fase || 0]), 4); at('aC', L.flatMap(f => [...V.per(f.col, f.forza ?? 1), f.guizzo || 0]), 4); at('aN', L.flatMap(f => f.n || [0, 0, 0]), 3); g.instanceCount = L.length;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { uTempo: U.uTempo, uNotte: U.uNotte },
    vertexShader: `attribute vec4 aA, aB, aC; attribute vec3 aN; uniform float uTempo, uNotte; varying vec3 vQ, vC; float caos(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
      float guizzo(float q, float f) { if (q < .01) return 1.; if (q > 1.5) return .07 + .93 * pow(max(0., cos(uTempo * 5.2 - f * 6.2832)), 4.); f = floor(f * 512. + .5) / 512.; float t = uTempo + f * 61.7, a = caos(floor(t * 13.) + f * 7.), b = caos(floor(t * .7) + f * 31.); return mix(1., step(.45, a), step(1. - q * .55, b)) * (1. - q * .25 * caos(floor(t * 31.))); }
      void main(){ vec3 a = (modelViewMatrix * vec4(aA.xyz, 1.)).xyz, b = (modelViewMatrix * vec4(aB.xyz, 1.)).xyz; vec2 d = b.xy - a.xy; float l = length(d), r = aA.w, faro = step(4., r); r *= mix(1., clamp(length(a) * .03 / r, 1., 5.), faro); d = l > 1e-4 ? d / l : vec2(1., 0.); float k = step(0., position.x); vec3 p = mix(a, b, k); p.xy += d * position.x * r + vec2(-d.y, d.x) * position.y * r; p *= 1. - min(r * .6, .16) / max(length(p), .3);
        vQ = vec3((k * l + position.x * r) / r, position.y, l / r); float z = -p.z; vC = aC.rgb * guizzo(aC.w, aB.w) * smoothstep(.2, 1., z) * exp(-mix(z, min(z, 260.), faro) * mix(.010, .0035, uNotte)) * (1. + uNotte * .7) * (dot(aN, aN) < .1 ? 1. : smoothstep(-.18, .22, dot(normalize(mat3(modelViewMatrix) * aN), normalize(-p)))); gl_Position = projectionMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec3 vQ, vC; void main(){ float r = length(vec2(max(0., max(-vQ.x, vQ.x - vQ.z)), vQ.y)); if (r > 1.) discard; float a = (1. - r) * (1. - r); gl_FragColor = vec4(vC * (a * .30 + a * a * a * .50), 0.);
      #include <tonemapping_fragment>
      gl_FragColor.a = 0.; }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 29; return o;
}

export class MezzoGrafica {
  static vivi = new Set(); // tutti i mezzi montati: di chi gioca, parcheggiati, avversari
  /** def: descrizione del mezzo; tex: { lamiera }; ao: ombre di contatto della carrozzeria (Uint8Array) o null */
  constructor(def, tex, ao, scena) {
    this.def = def; this.P = def.P; const g = this.g = new T.Group(), assi = this.assi = assiDi(def.P); scena.add(g); this.scena = scena;
    this.matC = materialeLamiera(tex, false); this.matR = materialeLamiera(tex, true); this.matR.u.uPolvere.value = .5; this.matR.u.uCaldo = this.matC.u.uCaldo; if (def.basso) for (const m of [this.matC, this.matR]) m.u.uBasso.value.set(...def.basso);
    const G = def._g || (def._g = { corpo: def.corpo(), vetri: def.vetri && def.vetri(), ruote: def.ruote.map(f => f()), mozzi: (def.mozzi || []).map(f => f && f()) }); if (def.manubrio && !G.manubrio) G.manubrio = def.manubrio.corpo(); if (def.cavalletto && !G.cavalletto) G.cavalletto = def.cavalletto.corpo();
    if (ao && ao.length !== (G.corpo.base ?? G.corpo.p.length / 3)) { console.warn('ombre di contatto da rifare:', def.id); ao = null; }
    const mesh = (q, m, a) => { const o = new T.Mesh(q.isBufferGeometry ? q : geo(q, a), m); o.castShadow = o.receiveShadow = true; return ombraLeggera(o); };
    this.corpo = mesh(G.corpo, this.matC, ao); g.add(this.corpo); if (G.vetri) g.add(this.vetri = this.creaVetri(G.vetri));
    if (def.manubrio) { // moto: forcella, manubrio e faro girano attorno all'asse di sterzo. La parte bassa (sotto l'asse, vicino alla ruota) scorre con la sospensione: è uno spostamento già scritto nella forma, quella alta resta ferma nelle mani
      const { perno: p0, inc } = def.manubrio, q = geo(G.manubrio), p = G.manubrio.p, n = p.length / 3, su = [0, Math.cos(inc), -Math.sin(inc)], D = new Float32Array(p.length); for (let i = 0; i < n; i++) { const s = -((p[i * 3 + 1] - p0[1]) * su[1] + (p[i * 3 + 2] - p0[2]) * su[2]), w = Math.max(0, Math.min(1, (s - .16) / .14)), k = w * w * (3 - 2 * w) * .1; D[i * 3 + 1] = su[1] * k; D[i * 3 + 2] = su[2] * k; }
      q.morphAttributes.position = [new T.BufferAttribute(D, 3)]; q.morphTargetsRelative = true; const o = mesh(q, this.matC); o.updateMorphTargets(); o.position.set(-p0[0], -p0[1], -p0[2]); this.manubrio = new T.Group(); this.manubrio.position.set(...p0); this.manubrio.add(o); g.add(this.manubrio); this.forcella = o; this.asseSterzo = new T.Vector3(...su); this.perno = new T.Vector3(...p0);
    }
    if (def.cavalletto) { const o = mesh(G.cavalletto, this.matC), c = def.cavalletto; this.cavalletto = new T.Group(); this.cavalletto.position.set(...c.perno); o.position.set(-c.perno[0], -c.perno[1], -c.perno[2]); this.cavalletto.add(o); g.add(this.cavalletto); }
    // volante e strumenti, per la visuale dall'abitacolo
    if (def.volante) { const q = def.volante, i = q.inc ?? .42, s = q.s || 1, v = this.volante = new T.Mesh(geo(creaVolante()), this.matC); v.position.set(...q.p); v.rotation.set(i, Math.PI, 0); v.scale.setScalar(s); g.add(v); if (q.piantone !== 0) { const l = (q.piantone || .26) * s, c = new T.Mesh(new T.CylinderGeometry(.022 * s, .026 * s, l, 8).rotateX(Math.PI / 2), vesti(new T.MeshStandardMaterial({ color: 0x0b0a09, roughness: .7 }), null, 'semplice')); c.position.set(q.p[0], q.p[1] - Math.sin(i) * l * .47, q.p[2] + Math.cos(i) * l * .53); c.rotation.x = i; g.add(c); } }
    if (def.strumenti) this.strumenti(def.strumenti);
    // ruote: una forma per asse; il lato esterno è +X, a destra si girano
    const gR = G.ruote.map(q => geo(q)), gMz = G.mozzi.map(q => q && geo(q)), ombre = m => { m.castShadow = m.receiveShadow = true; return ombraLeggera(m); };
    this.ruote = assi.flatMap((a, k) => [1, -1].map(lato => { if (def.moto && lato < 0) return { finta: true, lato, a }; const p = new T.Group(), s = new T.Group(), m = ombre(new T.Mesh(gR[Math.min(k, gR.length - 1)], this.matR)); if (lato < 0) s.rotation.y = Math.PI; s.add(m); if (gMz[k]) s.add(ombre(new T.Mesh(gMz[k], this.matR))); p.add(s); g.add(p); return { p, m, lato, a }; }));
    for (const q of def.scorte || []) { const m = ombre(new T.Mesh(gR[q.asse || 0], this.matR)); m.position.set(...q.p); m.rotation.set(...(q.rot || [0, 0, 0])); m.scale.setScalar(q.s || 1); g.add(m); }
    // sospensioni: due esemplari (sinistra e destra) per ogni pezzo descritto
    this.pezzi = []; for (const d of def.sosp || []) {
      const a = assi[d.asse || 0]; if (d.t === 'ponte') { const m = ombre(new T.Mesh(geo(ponte(d, a.x - (d.dentro ?? .10))), this.matC)); g.add(m); this.pezzi.push({ d, m, a, k: d.asse || 0 }); continue; }
      const L = V.l(V.sub([a.x + d.giu[0], a.r + d.giu[1], a.z + d.giu[2]], d.su)), corsa = a.su + a.giu, mk = (q, lungo) => { const m = ombre(new T.InstancedMesh(geo(pezzoSosp(q, lungo)), this.matC, 2)); m.frustumCulled = false; g.add(m); return m; };
      if (d.t === 'ammo' || d.t === 'coil') { const R = d.r || .035, lc = Math.min(L * .62, L - corsa * .35), ls = Math.min(L * .72, L - a.su * .9); this.pezzi.push({ d, a, k: d.asse || 0, m: mk({ t: 'corpo', r: R, col: d.col }, lc), fisso: lc }, { d, a, k: d.asse || 0, m: mk({ t: 'stelo', r: R * .42 }, ls), fisso: ls, dalBasso: true }); if (d.t === 'coil') this.pezzi.push({ d, a, k: d.asse || 0, m: mk({ t: 'molla', r: d.molla || R * 1.9, giri: d.giri, filo: d.filo, col: d.colMolla }, L * .8), daA: d.da ?? .16, fino: d.a ?? .94 }); }
      else this.pezzi.push({ d, a, k: d.asse || 0, m: mk(d, L) });
    }
    if (G.corpo.luci && G.corpo.luci.length) g.add(creaAloni(G.corpo.luci));
    if (def.fiamme) g.add(this.fiamme = creaFiamme(def.fiamme)); this.fc = 0; this.fg = 0;
    this.polvere = .3; this.caldo = 0; this.posaFerma();
    this.versioni = []; g.traverse(o => { if (o.geometry && o.geometry.userData.versioni && !this.versioni.includes(o.geometry)) this.versioni.push(o.geometry); }); MezzoGrafica.vivi.add(this);
  }
  /** Da lontano basta una forma più semplice, e le sospensioni non si vedono. K: vedi nitido(); severo: più di uno conta l'errore per i mezzi degli altri in qualità Bassa */
  leggero(cam, K, severo = 1) { const d = Math.max(0, this.g.position.distanceTo(cam.position) - 1.8); for (const q of this.versioni) scegliVersione(q, d * severo / K); const v = d * severo < K * .10 ? severo === 1 && d < K * .05 ? 2 : 1 : 0; if (v !== this.sospVive) { this.sospVive = v; for (const z of this.pezzi) { z.m.visible = v > 0; z.m.castShadow = v > 1; } } }
  creaVetri(q) { // vetri sporchi, con l'arco pulito dei tergicristalli se il mezzo li ha
    const t = this.def.tergi || { x: [0, 0], y: 0, r: 0, z: 1e3 }, u = { uTergi: { value: new T.Vector4(t.x[0], t.x[1], t.y, t.r) }, uTergiZ: { value: t.z }, uCint: { value: this.def.cintura ?? 1.02 } };
    const v = new T.Mesh(geo(q), vesti(new T.MeshStandardMaterial({ roughness: .1, metalness: 0, transparent: true, side: T.DoubleSide, depthWrite: false }), sh => {
      Object.assign(sh.uniforms, this.matC.u, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', V_AUTO).replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aCol; vL = position; vNL = normal; vM = aMat; vAo = aAo;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vNL; uniform sampler2D uLam; uniform float uPolvere, uTergiZ, uCint; uniform vec4 uTergi; float spo;').replace('#include <map_fragment>', `
        vec2 u = abs(vNL.x) < .6 ? vec2(vL.x, vL.y * 1.6) : vec2(vL.z, vL.y); vec3 k = texture2D(uLam, u * .9 + .13).rgb; float puli = 1.;
        if (vL.z > uTergiZ && uTergi.w > 0.) { float a = min(abs(length(vec2(vL.x - uTergi.x, (vL.y - uTergi.z) * 1.55)) - uTergi.w), abs(length(vec2(vL.x - uTergi.y, (vL.y - uTergi.z) * 1.55)) - uTergi.w)); puli = mix(.28, 1., smoothstep(.20, .25, a)); }
        spo = clamp((.10 + uPolvere * .85) * (.25 + k.b * 1.15) * puli + (1. - smoothstep(uCint - .08, uCint, vL.y)) * .25 * uPolvere, 0., .85); diffuseColor.rgb = mix(vec3(.012, .016, .016), vec3(.50, .37, .25), min(1., spo * 1.35)); diffuseColor.a = .26 + spo * .72;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.05, .7, spo);').replace('#include <opaque_fragment>', 'diffuseColor.a = clamp(diffuseColor.a + max(totalSpecular.r, totalSpecular.b) * .6, 0., 1.);\n#include <opaque_fragment>');
    }, 'vetri')); v.renderOrder = 20; return v;
  }
  strumenti(o) {
    const vm = o.max || 220, gm = o.giri || 7, q = document.createElement('canvas'); q.width = 512; q.height = 256; const c = q.getContext('2d'); c.fillStyle = '#0a0908'; c.fillRect(0, 0, 512, 256);
    const quad = (cx, max, passo, un) => { c.save(); c.translate(cx, 128); c.fillStyle = '#12100d'; c.beginPath(); c.arc(0, 0, 118, 0, 7); c.fill(); c.strokeStyle = '#6d655a'; c.lineWidth = 7; c.stroke(); c.fillStyle = c.strokeStyle = '#d8c9a6'; c.font = 'bold 21px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let v = 0; v <= max + 1e-6; v += passo / 2) { const a = 2.4 + v / max * 4.48, gr = Math.abs(v / passo - Math.round(v / passo)) < 1e-6; c.lineWidth = gr ? 4 : 2; c.beginPath(); c.moveTo(Math.cos(a) * 106, Math.sin(a) * 106); c.lineTo(Math.cos(a) * (gr ? 90 : 97), Math.sin(a) * (gr ? 90 : 97)); c.stroke(); if (gr && Math.round(v / passo) % (max > 50 ? 2 : 1) === 0) c.fillText(+v.toFixed(1), Math.cos(a) * 72, Math.sin(a) * 72); } c.font = '15px sans-serif'; c.fillStyle = '#9a8c6c'; c.fillText(un, 0, 46); c.restore(); }; quad(128, vm, 20, 'km/h'); quad(384, gm, gm > 4 ? 1 : .5, 'x1000');
    c.globalAlpha = .10; c.fillStyle = '#b08a5c'; for (let i = 0; i < 400; i++) c.fillRect(Math.random() * 512, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
    const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; const pan = new T.Group(); pan.position.set(...o.p); pan.rotation.set(o.inc ?? -.12, Math.PI, 0); pan.scale.setScalar(o.s || 1);
    pan.add(new T.Mesh(new T.PlaneGeometry(.30, .15), new T.MeshBasicMaterial({ map: t, color: 0xb5a88f, fog: false }))); const ag = new T.MeshBasicMaterial({ color: 0xe2502a, fog: false }); this.aghi = [-.075, .075].map(x => { const p = new T.Group(); p.position.set(x, 0, .003); const a = new T.Mesh(new T.PlaneGeometry(.052, .0035).translate(.020, 0, 0), ag); p.add(a); pan.add(p); return p; }); this.g.add(pan); this.pan = pan; this.vm = vm; this.gm = gm * 1000;
  }
  /** Mette ruote e sospensioni al loro posto. lung: lunghezza di ogni sospensione, angoli: rotazione, sterzi: sterzata */
  posa(lung, angoli, sterzi) {
    const H = this.ruote.map((r, i) => { const y = r.a.attacco - lung[i]; if (r.finta) return y; if (this.manubrio) { this.posaMoto(r, i, y, angoli[i], sterzi[i]); return y; } r.p.position.set(r.lato * r.a.x, y, r.a.z); r.p.rotation.set(0, sterzi[i], 0); r.m.rotation.x = angoli[i] * r.lato; return y; });
    for (const z of this.pezzi) {
      const { d, a, m, k } = z; if (d.t === 'ponte') { const yl = H[k * 2], yr = H[k * 2 + 1]; m.position.set(0, (yl + yr) / 2 + (d.y || 0), a.z + (d.z || 0)); m.rotation.set(0, 0, Math.atan2(yl - yr, 2 * a.x)); continue; }
      for (let l = 0; l < 2; l++) {
        const s = l ? -1 : 1, y = H[k * 2 + l]; tA.set(d.su[0] * s, d.su[1], d.su[2]); tB.set((a.x + d.giu[0]) * s, y + d.giu[1], a.z + d.giu[2]); if (d.suRuota) tA.set((a.x + d.su[0]) * s, y + d.su[1], a.z + d.su[2]);
        let L = tB.distanceTo(tA); if (z.fino) { const u = tA.clone(); tA.lerp(tB, z.daA); tB.lerpVectors(u, tB, z.fino); L = tB.distanceTo(tA); } const da = z.dalBasso ? tB : tA; tM.identity(); tS.copy(z.dalBasso ? tA : tB).sub(da).normalize(); tQ.setFromUnitVectors(Y, tS); tS.set(1, z.fisso || L, 1); m.setMatrixAt(l, tM.compose(da, tQ, tS));
      }
      m.instanceMatrix.needsUpdate = true;
    }
  }
  /** Moto: una ruota per asse. Quella davanti segue la forcella inclinata e lo sterzo; dietro sale e scende con il forcellone */
  posaMoto(r, i, y, angolo, sterzo) {
    r.m.rotation.x = angolo; const { p, a } = r; if (!a.sterza) { p.position.set(0, y, a.z); p.rotation.set(0, 0, 0); return; }
    const su = (y - a.r) / this.asseSterzo.y; tQ.setFromAxisAngle(this.asseSterzo, sterzo); this.manubrio.quaternion.copy(tQ); this.forcella.morphTargetInfluences[0] = su / .1;
    tA.set(0, a.r, a.z).addScaledVector(this.asseSterzo, su).sub(this.perno).applyQuaternion(tQ).add(this.perno); p.position.copy(tA); p.quaternion.copy(tQ);
  }
  posaFerma(su = 0) { const n = this.ruote.length, u = Array.isArray(su) ? su : Array(n).fill(su); this.posa(this.ruote.map((r, i) => r.a.attacco - r.a.r - (u[i] || 0)), Array(n).fill(0), Array(n).fill(0)); }
  aggiorna(st, dt, v) { // st: stato interpolato
    this.g.position.set(...st.pos); this.g.quaternion.set(...st.quat); this.posa(st.lung, st.angoli, st.sterzi);
    if (this.cavalletto) { const c = v.spento && !v.caduta ? 0 : this.def.cavalletto.chiuso ?? 1.5; this.cavalletto.rotation.x += (c - this.cavalletto.rotation.x) * Math.min(1, dt * 9); }
    if (this.volante) this.volante.rotation.z = st.sterzo * 5.2;
    if (this.aghi) { this.aghi[0].rotation.z = -(2.4 + Math.min(this.vm, v.kmh) / this.vm * 4.48); this.aghi[1].rotation.z = -(2.4 + Math.min(this.gm, v.giri) / this.gm * 4.48); }
    // si impolvera correndo sullo sterrato
    let sp = 0; for (const o of v.ruote) if (o.aTerra) sp += (o.sup[1] * .7 + o.sup[2] + o.sup[3] * .3) / v.ruote.length; this.polvere = Math.min(.92, this.polvere + sp * Math.min(1, v.kmh / 60) * dt * .006); this.matC.u.uPolvere.value = this.polvere; this.matR.u.uPolvere.value = Math.min(.95, this.polvere * .8 + .3);
    const f = v.marcia > 0 ? v.freno : 0; const N = U.uNotte.value; this.matC.u.uStop.value += ((v.spento ? 0 : f > .03 ? 1 : .015 + N * .16) - this.matC.u.uStop.value) * Math.min(1, dt * 18); const acceso = N && !v.spento ? 1 : 0; this.matC.u.uFari.value = acceso ? .8 : .015; if (N) this.accendi(acceso);
    const c = Math.max(v.spinta || 0, v.gasEff * Math.min(1, v.giri / this.P.motore.limite) * .8); this.caldo += (c - this.caldo) * Math.min(1, dt * (c > this.caldo ? .9 : .35)); this.matC.u.uCaldo.value = this.caldo;
    if (this.fiamme) { this.fc = v.scoppio > 0 ? 1 : Math.max(0, this.fc - dt * 5.5); const g = Math.max(0, Math.min(1, (v.gasEff - .72) / .25)) * Math.min(1, v.giri / this.P.motore.limite * 1.15); this.fg += (g - this.fg) * Math.min(1, dt * 9); this.fiamme.userData.uF.set(this.fc, Math.min(1, Math.max(this.fg, this.fc)), v.spinta || 0); }
    U.uAutoPos.value.copy(this.g.position); U.uAutoX.value.set(1, 0, 0).applyQuaternion(this.g.quaternion); U.uAutoZ.value.set(0, 0, 1).applyQuaternion(this.g.quaternion); const m = this.def.ombra || [.62, 2.0]; U.uAutoM.value.set(m[0], m[1], m[2] ?? .62, m[3] ?? .82);
  }
  /** Di notte: i fari sulla strada, dal punto in cui il mezzo ha davvero le lampade */
  accendi(k) {
    if (!this.lampade) { const { m, p } = this.def._g.manubrio || this.def._g.corpo, s = [0, 0]; let n = 0; for (let i = 0, j = 0; j < p.length; i += 4, j += 3) if (Math.abs(m[i + 3] - .75) < .1 && p[j + 2] > 0) { s[0] += p[j + 1]; s[1] += p[j + 2]; n++; } const g = (this.def.P.gusci || []).flat(); this.lampade = n > 12 ? new T.Vector3(0, s[0] / n, s[1] / n) : new T.Vector3(0, .9, Math.max(1.8, ...g.map(q => q[2]))); }
    if (this.manubrio) { // il faro sta sul manubrio e guarda dove guarda lui; impennata e coda alta contano a metà, se no la strada si spegne
      const f = tB.set(0, 0, 1).applyQuaternion(this.manubrio.quaternion).applyQuaternion(this.g.quaternion); f.y *= .5; f.normalize(); U.uFaroZ.value.copy(f); U.uFaroX.value.set(f.z, 0, -f.x).normalize(); U.uFaroP.value.copy(this.lampade).sub(this.perno).applyQuaternion(this.manubrio.quaternion).add(this.perno).applyQuaternion(this.g.quaternion).add(this.g.position); U.uFaroK.value = 15 * k; return;
    }
    U.uFaroP.value.copy(this.lampade).applyQuaternion(this.g.quaternion).add(this.g.position); U.uFaroX.value.set(1, 0, 0).applyQuaternion(this.g.quaternion); U.uFaroZ.value.set(0, 0, 1).applyQuaternion(this.g.quaternion); U.uFaroK.value = 15 * k;
  }
  /** La memoria si libera un po' dopo: così il mezzo nuovo riusa i programmi grafici del vecchio, invece di farli ricompilare tutti sul nero */
  elimina() { MezzoGrafica.vivi.delete(this); this.scena.remove(this.g); setTimeout(() => this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }), 2500); }
}
