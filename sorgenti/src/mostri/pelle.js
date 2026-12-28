// La pelle delle bestie: guscio, carne bagnata, pinne, occhi. Stessi attributi dei mezzi (geo() in mezzo_grafica.js): colore del vertice e aMat = [ruvidità, bagnato, grana, tipo].
// Origine di ogni pezzo nel suo snodo: gli anelli di crescita del guscio girano attorno all'origine. Colori in RGB lineare, della terra: vedi MONDO.md e la tavolozza qui sotto.
import * as T from 'three';
import { vesti, U } from '../luce.js';

export const PELLE = { GUSCIO: 2.25, MOLLE: 2.5, MEMBRANA: 2.75, OCCHIO: 3, CROSTA: 3.25, UOVO: 3.5 };
/** Colori di partenza: terra, ruggine, sale, ossido; dentro (giunture, bocca, branchie) un rosso cupo o un blu spento */
export const TINTE = { terra: [.20, .115, .060], ruggine: [.165, .062, .028], scuro: [.050, .036, .028], sale: [.46, .41, .33], ossido: [.115, .125, .110], sabbia: [.33, .20, .105], rosso: [.170, .022, .016], blu: [.040, .062, .085], pallido: [.36, .27, .19], nero: [.016, .013, .011] };
/** guscio duro. grana: quanto è fitto il disegno (1 per pezzi di un metro, 3-4 per una pulce) */
export const guscio = (M, col = TINTE.terra, grana = 1, ruv = .55) => M.mat(col, ruv, 0, grana, PELLE.GUSCIO);
/** carne: giunture, bocca, branchie. bagnato 0..1 */
export const molle = (M, col = TINTE.rosso, grana = 1, bagnato = .7) => M.mat(col, .5, bagnato, grana, PELLE.MOLLE);
/** pinne e veli: contro il sole si accendono */
export const membrana = (M, col = TINTE.rosso, grana = 1) => M.mat(col, .55, .3, grana, PELLE.MEMBRANA);
/** occhi: neri e lucidi; di notte brillano solo se li prende un faro o un fuoco, come quelli dei gatti */
export const occhio = (M, col = [.95, .58, .16]) => M.mat(col, .08, 1, 1, PELLE.OCCHIO);
/** incrostazioni: sale, cirripedi, sabbia impastata */
export const crosta = (M, col = TINTE.sale, grana = 1) => M.mat(col, .95, 0, grana, PELLE.CROSTA);

/** uova: bucce traslucide e bagnate, con dentro un'ombra arricciata che si muove piano (la disegna il materiale). Vanno su palle di raggio 1 centrate nell'origine, ingrandite dalla posa */
export const uovo = (M, col = TINTE.pallido, grana = 1) => M.mat(col, .22, 1, grana, PELLE.UOVO);

/** Per disegni a copie (InstancedMesh): attributo aIst = [colpo 0..1, brucia 0..1, sabbia addosso 0..1, seme 0..1] */
export function materialePelle(tex) {
  const u = { uNotteP: U.uNotte, uLam: { value: tex.lamiera }, uPolvere: { value: .35 } };
  const m = vesti(new T.MeshStandardMaterial({ roughness: 1, metalness: 0, side: T.DoubleSide }), sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCol; attribute vec4 aMat, aIst; attribute float aAo; varying vec3 vC, vL, vNL; varying vec4 vM, vI; varying float vAo; uniform float uNotteP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aCol; vL = position + aIst.w * vec3(3.7, 1.9, 5.3); vNL = normal; vM = aMat; vAo = aAo; vI = aIst; vI.w = length(position);\nif (uNotteP > .5 && aMat.w > 2.9 && aMat.w < 3.1) {\n#ifdef USE_INSTANCING\nfloat lonO = distance(instanceMatrix[3].xyz, cameraPosition);\ntransformed += normal * min(.075, max(0., lonO - 5.) * .0030);\n#endif\n}\n#ifdef USE_INSTANCING\nif (aMat.w > 3.4) vI.w = fract(dot(instanceMatrix[3].xyz, vec3(1.7, 2.9, 2.3)) * .5 + aIst.w);\nvNL = normalize(mat3(instanceMatrix) * normal); vL = position + aIst.w * vec3(3.7, 1.9, 5.3);\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vC, vL, vNL; varying vec4 vM, vI; varying float vAo; uniform sampler2D uLam; uniform float uPolvere, uTempo; float rRuv, tipoP, rilievo; vec3 luceP;`)
      .replace('#include <map_fragment>', `
        tipoP = floor(vM.w * 4. + .5); float g = max(vM.z, .05), ao = vAo; vec3 nL = normalize(cross(dFdx(vL), dFdy(vL))), an = pow(abs(nL), vec3(4.)); an /= max(an.x + an.y + an.z, 1e-5);
        vec3 q = vL * .62 * g, k = texture2D(uLam, q.zy + .37, .9).rgb * an.x + texture2D(uLam, q.xz + .21, .9).rgb * an.y + texture2D(uLam, q.xy + .57, .9).rgb * an.z, w = q * 3.9; vec3 k2 = texture2D(uLam, w.zy + .11, .7).rgb * an.x + texture2D(uLam, w.xz + .4, .7).rgb * an.y + texture2D(uLam, w.xy + .73, .7).rgb * an.z;
        float orma = length(fwidth(q)) * 1024., pv1 = smoothstep(.35, 1.3, orma) * (1. - smoothstep(3., 10., orma)), pv2 = smoothstep(.35, 1.3, orma * 3.9) * (1. - smoothstep(3., 10., orma * 3.9)), ril = k.b * pv1 + (k2.b - .5) * .22 * pv2; vec3 col = vC; rRuv = vM.x; luceP = vec3(0.); rilievo = 0.; float su = smoothstep(.15, .95, vNL.y);
        if (tipoP < 9.5) { // guscio: anelli di crescita, chiazze, fori, spigoli consumati, sale nelle pieghe
          float an1 = vI.w * 34. * g + k.b * 2.4 + k.r * 1.4, anello = .5 + .5 * sin(an1), fori = smoothstep(.56, .82, k2.r), chi = smoothstep(.42, .62, k.r * .7 + k2.b * .3);
          col *= .66 + .60 * k2.b; col = mix(col, col * vec3(.42, .38, .36), chi * .75); col *= .86 + .22 * anello; col = mix(col, vec3(.030, .022, .017), fori * .55);
          float cons = smoothstep(.72, .98, ao) * smoothstep(.48, .66, k.g + k2.b * .35); col = mix(col, col * 1.9 + vec3(.05, .042, .032), cons * .55);
          float sale = (1. - ao) * smoothstep(.45, .75, k.b + k2.b * .3); col = mix(col, vec3(.44, .39, .31), sale * .55); col = mix(col, vec3(.018, .014, .012), smoothstep(.62, .16, ao) * .62);
          rRuv = clamp(rRuv + (k2.b - .5) * .45 + sale * .3 - cons * .12, .16, 1.); rilievo = (ril * .75 + (.5 + .5 * sin(vI.w * 34. * g + (k.b * 2.4 + k.r * 1.4) * pv1)) * .26) * .012 / g; }
        else if (tipoP < 10.5) { // carne: bagnata, con le vene
          float vena = smoothstep(.50, .72, k2.r); col = mix(col * (.70 + .55 * k.b), col * .28, vena * .6); col = mix(col, col * .25, smoothstep(.7, .1, ao)); rRuv = mix(.62, .16, vM.y * (.6 + .4 * k2.b)); luceP = col * .05; rilievo = ril * .007 / g; }
        else if (tipoP < 11.5) { float ner = smoothstep(.44, .70, k2.r * .6 + k.g * .5); col = mix(col * (.8 + .4 * k.b), col * .30, ner * .7); rRuv = .5; rilievo = k.g * pv1 * .003 / g; } // velo della pinna, con le nervature
        else if (tipoP < 12.5) { col = vec3(.012, .010, .009); rRuv = .06; } // occhio
        else if (tipoP > 13.5) { // uovo: si guarda dentro. N e V nello spazio della vista; l'ombra è una virgola di sei palline attorno al centro
          vec3 N = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), W = normalize(vViewPosition), D = -normalize(W + N * .35); float s = vI.w * 6.283, tt = uTempo * (.5 + .3 * vI.w) + s * 5., om = 0., gr = tt * .35 + sin(tt * .7) * .5; mat3 vm = mat3(viewMatrix); vec3 e0 = vec3(0.);
          for (int i = 0; i < 6; i++) { float f = float(i), an = gr + f * .66 + .16 * sin(tt * 1.7 + f); vec3 e = vm * vec3(cos(an) * .42, sin(tt * .4 + s) * .16 + (f - 2.5) * .07, sin(an) * .42) - N; e -= D * dot(e, D); if (i > 0) { vec3 u = e - e0; float R = .27 - f * .042, d = length(e0 + u * clamp(-dot(e0, u) / max(dot(u, u), 1e-4), 0., 1.)); om = max(om, 1. - smoothstep(R * .3, R * 1.9, d)); } e0 = e; }
          float bordo = 1. - max(dot(N, W), 0.), vena = smoothstep(.52, .70, k2.r); col = mix(col, col * vec3(1.9, 1.6, 1.3), bordo * bordo * bordo); col = mix(col, vec3(.075, .032, .024), om * .80 * (1. - bordo * .7)); col *= .82 + .30 * k.b; col = mix(col, col * .55, vena * .30); rRuv = .14 + .3 * k2.b; luceP = vec3(0.); rilievo = k.b * .002; }
        else { col *= .60 + .75 * k2.b; col = mix(col, col * .4, smoothstep(.55, .7, k2.r) * .6); rRuv = .96; rilievo = (ril + k.r * pv1) * .010 / g; }
        if (tipoP < 11.5 || tipoP > 12.5) { float pv = clamp((uPolvere * (su * .85 + (1. - ao) * .35 + .10) + vI.z * (.35 + .75 * su)) * (.45 + k.b * 1.1) * (tipoP > 9.5 && tipoP < 11.5 || tipoP > 13.5 ? .4 : 1.), 0., .95); col = mix(col, vec3(.45, .315, .20) * (.78 + k2.b * .34), pv); rRuv = mix(rRuv, .97, pv); }
        if (vI.y > .01) { float br = smoothstep(.80 - vI.y * .22, .98 - vI.y * .16, k2.r * .45 + k.b * .65 + .10 * sin(uTempo * 9. + vL.x * 7. + vL.z * 5.)); col = mix(col, vec3(.014, .011, .010), min(1., vI.y * 1.3) * (.55 + .45 * k.b)); luceP += vec3(1., .24, .035) * br * vI.y * 1.5; }
        col = mix(col, col * 1.5 + vec3(.10, .055, .035), vI.x * .55);
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rRuv, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1) * faceDirection, vic = 1. - smoothstep(6., 22., length(vViewPosition)); if (vic > 0.) normal = normalize(abs(dt) * normal - sign(dt) * (clamp(dFdx(rilievo), -.02, .02) * r1 + clamp(dFdy(rilievo), -.02, .02) * r2) * vic); }`)
      .replace('#include <emissivemap_fragment>', `{ vec3 LL = normalize((viewMatrix * vec4(uSole, 0.)).xyz), VV = normalize(vViewPosition); float contro = max(dot(-normal, LL), 0.); vec3 sol = mix(vec3(2.4, 1.6, .95), vec3(.10, .14, .22), uNotte);
        if (tipoP > 10.5 && tipoP < 11.5) luceP += vC * sol * (.55 * contro + .10); else if (tipoP > 9.5 && tipoP < 10.5) luceP += vC * sol * contro * .16; else if (tipoP > 13.5) { float in1 = clamp(dot(col, vec3(1.2)), 0., 1.); luceP += vC * in1 * (sol * (.05 + 1.0 * contro) + vec3(1.1, .75, .42) * min(fascio(vMondo + cameraPosition), 1.) * .22); }
        if (tipoP > 11.5 && tipoP < 12.5) { float f = pow(max(dot(normal, VV), 0.), 1.5), fu = 0.; for (int i = 0; i < 4; i++) { vec3 a = uFuochi[i].xyz - (vMondo + cameraPosition); float d2 = dot(a, a); if (uFuochi[i].w > 0. && d2 < uFuochiR[i]) fu = max(fu, (1. - d2 / uFuochiR[i]) * .8); } luceP += pow(vC, vec3(1.7)) * f * (min(fascio(vMondo + cameraPosition), 1.) * 3.6 + fu * uNotte * 2.); }
        totalEmissiveRadiance += luceP; }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAo * vAo * .35 + vAo * .85; reflectedLight.indirectSpecular *= smoothstep(.05, .75, vAo); reflectedLight.directDiffuse *= smoothstep(0., .25, vAo);');
  }, 'pelle');
  m.u = u; return m;
}
/** Il materiale dei relitti ('luogo') per la scocca del paguro disegnata a copie: ogni copia ha il suo disegno di ruggine, la sabbia addosso e il lampo del colpo */
export function perCopie(mat) {
  const f = mat.onBeforeCompile, k = mat.customProgramCacheKey; mat.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('attribute vec4 aMat;', 'attribute vec4 aMat, aIst; varying vec4 vI;').replace('vAo = aAo;', 'vAo = aAo; vI = aIst; vL += aIst.w * vec3(3.7, 0., 5.3);\n#ifdef USE_INSTANCING\nvNL = normalize(mat3(instanceMatrix) * normal);\n#endif'); s.fragmentShader = s.fragmentShader.replace('varying vec4 vM;', 'varying vec4 vM, vI;').replace('diffuseColor.rgb = col;', 'col = mix(col, vec3(.45, .315, .20) * (.8 + k2.b * .3), clamp(vI.z * (.25 + .8 * smoothstep(.2, .9, vNL.y)) * (.5 + k.b), 0., .92) * smoothstep(.05, .25, vM.x)); col = mix(col, col * 1.35 + vec3(.05, .035, .022), vI.x * .6); if (vI.y > .01) { col = mix(col, vec3(.014), vI.y * .7); luceP += vec3(1., .27, .045) * smoothstep(.7, .9, k2.r * .5 + k.b * .6) * vI.y * 1.8; } diffuseColor.rgb = col;'); }; mat.customProgramCacheKey = () => k() + '_copie'; return mat;
}
