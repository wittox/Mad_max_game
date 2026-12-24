// Il materiale del pilota: uno solo per lamiera, ferro, cuoio, tela, pelo, corno e lenti. La differenza la fa aMat (vedi Sarto in corpo.js).
// aMat = [ruvidità, metallo, ruggine, tipo]; per cuoio e tela i primi due sono [misura lungo il pezzo in metri, bordo: +1 cucito, -1 sfilacciato] e il terzo è l'usura.
import * as T from 'three';
import { vesti } from '../luce.js';

/** tex: { lamiera: texture ripetibile di macchie, R graffi larghi, G graffi sottili, B macchie }. Quattro letture in tutto. */
export function materialePilota(tex) {
  const u = { uLam: { value: tex.lamiera }, uPolvere: { value: .35 } };
  const m = vesti(new T.MeshStandardMaterial({ roughness: 1, metalness: 1, side: T.DoubleSide }), sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCol; attribute vec4 aMat; attribute float aAo; varying vec3 vC, vNL; varying highp vec3 vL; varying highp vec4 vM; varying float vAo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aCol; vL = position; vNL = normal; vM = aMat; vAo = mix(aAo, max(aAo, .45), uSeduto);'); // le ombre di contatto sono calcolate in piedi: da seduto le pieghe si aprono
      
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vC, vNL; varying highp vec3 vL; varying highp vec4 vM; varying float vAo; uniform sampler2D uLam; uniform float uPolvere; float rRuv, rMet, rPelo; highp float alt;
      float cala(float a, float b, float x) { return 1. - smoothstep(a, b, x); } float caso1(highp float n) { return fract(sin(n * 12.9898) * 4375.85); }`)
      .replace('#include <map_fragment>', `
        // due proiezioni oblique (di fianco e di fronte): così anche spalle e cima del casco hanno la trama giusta, con due letture invece di tre
        vec3 an = abs(vNL); float w = smoothstep(.36, .64, an.z / (an.x + an.z + .001));
        highp vec2 st = vM.w > 1.4 && vM.w < 1.6 ? vec2(2.4, .45) : vec2(1.), pA = vec2(vL.z, vL.y - .6 * vL.x * sign(vNL.x)) * st, pB = vec2(vL.x + .37, vL.y - .6 * vL.z * sign(vNL.z)) * st; // il pelo ha la trama stirata in giù
        vec3 k = mix(texture2D(uLam, pA * 1.7, .6).rgb, texture2D(uLam, pB * 1.7, .6).rgb, w), k2 = mix(texture2D(uLam, pA * 5.3 + .4, 1.2).rgb, texture2D(uLam, pB * 5.3 + .4, 1.2).rgb, w);
        highp float px = length(dFdx(vL)) + length(dFdy(vL)); float vicino = cala(.0012, .0045, px), fino = cala(.0007, .0018, px); // metri per punto dello schermo: i particolari fini spariscono da lontano, se no sfarfallano
        float tipo = floor(vM.w * 4. + .5), ao = vAo, basso = cala(.02, .50, vL.y); vec3 col = vC; rRuv = vM.x; rMet = vM.y; rPelo = 0.; alt = 0.;
        if (tipo < .5) { // vernice di carrozzeria: come sui mezzi
          float r = k.r + (k2.r - .5) * .26 + (1. - ao) * .12 + vM.z * .5 - .20; float pri = smoothstep(.62, .645, r), rug = smoothstep(.665, .72, r);
          col = mix(col, vec3(dot(col, vec3(.35))) + vec3(.035, .030, .024), .05 + .14 * k2.b); rRuv += k2.b * .10; col = mix(col, vec3(.17, .070, .042), pri); col = mix(col, vec3(.36, .34, .31), k.g * .75 * (1. - rug)); rMet = k.g * .6;
          col = mix(col, mix(vec3(.075, .028, .014), vec3(.33, .125, .042), smoothstep(.3, .8, k2.r + k.b * .25)), rug); rRuv = mix(rRuv, .93, rug); rMet *= 1. - rug; col = mix(col, col * vec3(.62, .42, .30), smoothstep(.55, .62, r) * (1. - rug) * .6); alt = (-pri * .0004 + rug * k2.b * .0006) * mix(.3, 1., fino);
        } else if (tipo < 1.5) { float rug = smoothstep(.72 - vM.z * .42, .86 - vM.z * .42, k2.r * .6 + k.r * .4); col = mix(col, mix(vec3(.080, .032, .017), vec3(.30, .125, .048), k2.b), rug); rRuv = mix(rRuv + k2.b * .15, .92, rug); rMet = mix(rMet, .1, rug); alt = rug * k2.r * .0007 * mix(.3, 1., fino);
        } else if (tipo < 2.5) { rRuv = clamp(rRuv + (k2.b - .5) * .15, .05, 1.); }
        else if (tipo < 4.5) { // cuoio (3) e tela (4)
          bool tela = tipo > 3.5; float s = vM.x, b = vM.y, us = vM.z, orlo = abs(b);
          if (b < 0.) { float fili = .5 * caso1(floor(s * 950.)) + .5 * caso1(floor(s * 210.) + 7.); if (orlo > (tela ? .62 : .84) + .40 * fili) discard; }
          if (tela) {
            highp vec2 q = (w > .5 ? pB : pA) * 2300.; float tr = sin(q.x) * sin(q.y), rig = smoothstep(.35, .75, k.b); col *= .62 + .62 * k2.b + .16 * tr * fino;
            col = mix(col, vec3(dot(col, vec3(.36))) * 1.25 + vec3(.02, .014, .008), us * smoothstep(.30, .75, k.b) * .75); // sbiadita dal sole
            float olio = smoothstep(.66, 1., k.r + us * .10 + (k2.b - .5) * .25); col = mix(col, vec3(.030, .023, .017), olio * .70); rRuv = mix(.97, .60, olio); highp float w1 = sin(vL.x * 23. + vL.z * 15. + 1.6 * sin(vL.y * 21.)); alt = tr * .00020 * fino + .0016 * sin(vL.y * 52. - vL.x * 21. + vL.z * 17. + 2.2 * w1); col += orlo * step(b, 0.) * col * .35 * k2.b;
          } else {
            float crepe = smoothstep(.48, .95, k2.r) * vicino, lis = clamp(us * .75 + k.b * .7 - .62 + orlo * .25 - (1. - ao) * .5, 0., 1.); col *= .62 + .62 * k2.b;
            col = mix(col, col * 1.7 + vec3(.030, .015, .006), lis * (.55 + .45 * k2.g)); col = mix(col, vec3(.26, .16, .085), k.g * us * .45 + k2.g * lis * .22); col *= 1. - crepe * .40; rRuv = mix(.56, .28, lis) + crepe * .25 + k2.b * .08;
            // grinze del cuoio: righe storte calcolate, che si perdono dove la macchia è chiara
            highp float w1 = sin(vL.x * 25. + vL.z * 19. + 1.7 * sin(vL.y * 27.)), w2 = sin(vL.y * 39. - vL.x * 11. + 1.9 * w1); float gr = 1. - abs(sin(vL.y * 58. + vL.x * 23. - vL.z * 17. + 1.0 * w1 + .7 * w2 + 2.5 * k.b)); gr *= gr * smoothstep(-.2, .9, w1 * w2 + .5 * k.r); col *= 1. - gr * .22; alt = -crepe * .0003 * fino - gr * .0016 + .0022 * w2 * w1;
          }
          if (b > .02) { // cucitura a filo grosso, un dito dentro al bordo; il taglio vivo resta chiaro
            float riga = smoothstep(.62, .67, b) * cala(.75, .80, b), punto = smoothstep(-.55, .0, sin(s * 900. + b * 9.)); col = mix(col, mix(col * .40, vec3(.230, .175, .110), punto), riga * mix(.12, .85, fino)); alt += riga * (punto * .0012 - .0007) * fino; col = mix(col, vec3(.20, .125, .070), smoothstep(.90, 1., b) * .45 * us); }
          rMet = 0.;
        } else if (tipo < 5.5) { // corno: anelli fitti alla base e più radi in punta, venature, crepe, sporco nei solchi. vM.y = posizione lungo il corno
          float an2 = abs(sin(vM.y * (40. + 22. * vM.y) + k2.b * .9)); an2 = 1. - an2; an2 *= an2 * cala(.55, 1., vM.y); col *= 1. - an2 * .72;
          float cre = smoothstep(.50, .80, k2.g) * .5 + smoothstep(.60, .78, k.r) * .35; col *= .70 + .55 * k2.b; col = mix(col, vec3(.085, .052, .032), clamp(cre + (1. - ao) * .45, 0., .8)); rRuv = clamp(rRuv + (k2.b - .5) * .4, .22, 1.); rMet = 0.; alt = -cre * .0004 - an2 * .0032;
        } else if (tipo < 6.5) { col *= .45 + 1.15 * k2.b + .25 * k2.g; rRuv = 1.; rMet = 0.; rPelo = .55; alt = k2.b * .0012; }
        else { rRuv = .06 + smoothstep(.45, .8, k2.b) * .10 + k.g * .2; col *= .7 + .4 * k.b; }
        // polvere: si posa in alto, si ammucchia nelle pieghe e sale dagli stivali
        float pv = uPolvere * (smoothstep(.25, 1., vNL.y) * .48 + basso * .80 + (1. - ao) * .50 + .16) * (.35 + k.b * 1.2) * (tipo > 1.5 && tipo < 2.5 ? .5 : tipo > 6.5 ? .35 : tipo > 4.5 ? .6 : tipo > 2.5 && tipo < 3.5 ? .75 : 1.); pv = clamp(pv, 0., .92); col = mix(col, vec3(.45, .315, .20) * (.8 + k2.b * .3), pv); rRuv = mix(rRuv, .97, pv); rMet *= 1. - pv; alt *= 1. - pv * .6;
        if (!gl_FrontFacing) { if (tipo < 1.5) { col = vec3(.050, .036, .026) * (.6 + k.b * .8); rRuv = .95; rMet = 0.; } else col *= .62; }
        diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', `
        { highp vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition); highp vec2 dA = vec2(dFdx(alt), dFdy(alt)) * mix(.35, 1., vicino); highp vec3 r1 = cross(sY, normal), r2 = cross(normal, sX); highp float det = dot(sX, r1) * faceDirection; highp vec3 gr = sign(det) * (dA.x * r1 + dA.y * r2); highp vec3 nn = abs(det) * normal - gr; normal = dot(nn, nn) > 1e-20 ? normalize(nn) : normal; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rRuv, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rMet;')
      .replace('#include <emissivemap_fragment>', 'if (rPelo > 0.) { float ct = 1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.); diffuseColor.rgb *= 1. + rPelo * 2.2 * ct * ct; }')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAo * vAo * .35 + vAo * .85; reflectedLight.indirectSpecular *= smoothstep(.05, .75, vAo); reflectedLight.directDiffuse *= smoothstep(0., .25, vAo);');
  }, 'pilotaB');
  m.u = u; return m;
}
