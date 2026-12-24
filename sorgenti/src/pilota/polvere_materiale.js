// Il materiale del pilota: uno solo per tutto. Tela cerata, cuoio, lana, ferro, gomma, corno e lenti si distinguono dal tipo scritto in ogni vertice (vedi corpo.js).
// 5 letture di texture, niente cicli. Il rilievo (trama, grinze, cuciture) è un'altezza in metri che piega la normale.
import * as T from 'three';
import { vesti } from '../luce.js';

/** tex: { lamiera: texture ripetibile di macchie, R graffi larghi, G graffi sottili, B macchie morbide }. m.u.uPolvere: 0 pulito, 1 coperto di polvere */
export function materialePilota(tex) {
  const u = { uLam: { value: tex.lamiera }, uPolvere: { value: .35 } };
  const m = vesti(new T.MeshStandardMaterial({ roughness: 1, metalness: 1, side: T.DoubleSide }), sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCol; attribute vec4 aMat; attribute float aAo; varying vec3 vC, vNL; varying highp vec3 vL; varying highp vec4 vM; varying float vAo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aCol; vL = position; vNL = normal; vM = aMat; vAo = aAo;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vC, vNL; varying highp vec3 vL; varying highp vec4 vM; varying float vAo; uniform sampler2D uLam; uniform float uPolvere; float rRuv, rMet, pelo; highp float alto;
      float dado(highp float x) { return fract(sin(floor(x) * 12.9898) * 437.5453); }`)
      .replace('#include <map_fragment>', `
        float tipo = floor(vM.w * 4. + .5), A = vM.y, ao = vAo; highp float B = vM.z; bool panno = tipo < .5 || abs(tipo - 4.) < .5;
        // bordi strappati: ogni filo finisce a un'altezza diversa
        if (panno && A < 0.) { float fi = dado(B * 430.), ci = dado(B * 95.); if (tipo < .5 ? -A > .003 + .017 * fi * ci : (-A > .030 + .016 * fi || (-A > .006 && abs(fract(B * 95.) - .5) > .33))) discard; }
        // le due facce del mondo più vicine alla normale: così la trama non si stira mai, e le letture restano cinque
        vec3 an = abs(vNL); an *= an; highp vec3 Dx = dFdx(vL), Dy = dFdy(vL); highp vec2 qx = vL.zy + .77, qy = vL.xz + .13, qz = vL.xy + .31, q, r2; highp vec4 g1, g2; float a1, a2, a3 = min(an.x, min(an.y, an.z));
        vec4 gx = vec4(Dx.zy, Dy.zy), gy = vec4(Dx.xz, Dy.xz), gz = vec4(Dx.xy, Dy.xy); if (an.x >= an.y && an.x >= an.z) { q = qx; g1 = gx; a1 = an.x; if (an.y > an.z) { r2 = qy; g2 = gy; a2 = an.y; } else { r2 = qz; g2 = gz; a2 = an.z; } } else if (an.y >= an.z) { q = qy; g1 = gy; a1 = an.y; if (an.x > an.z) { r2 = qx; g2 = gx; a2 = an.x; } else { r2 = qz; g2 = gz; a2 = an.z; } } else { q = qz; g1 = gz; a1 = an.z; if (an.x > an.y) { r2 = qx; g2 = gx; a2 = an.x; } else { r2 = qy; g2 = gy; a2 = an.y; } }
        float w = (a2 - a3) / max(a1 + a2 - 2. * a3, .0001); w = smoothstep(.12, .88, w);
        vec3 k = mix(textureGrad(uLam, q * 1.45, g1.xy * 1.45 + vec2(.009, 0.), g1.zw * 1.45 + vec2(0., .009)).rgb, textureGrad(uLam, r2 * 1.45, g2.xy * 1.45 + vec2(.009, 0.), g2.zw * 1.45 + vec2(0., .009)).rgb, w), k2 = mix(textureGrad(uLam, q * 6.3, g1.xy * 6.3 + vec2(.008, 0.), g1.zw * 6.3 + vec2(0., .008)).rgb, textureGrad(uLam, r2 * 6.3, g2.xy * 6.3 + vec2(.008, 0.), g2.zw * 6.3 + vec2(0., .008)).rgb, w), k3 = textureGrad(uLam, q * 24., g1.xy * 24. + vec2(.006, 0.), g1.zw * 24. + vec2(0., .006)).rgb;
        highp float px = max(length(Dx), length(Dy)); // quanti metri copre un punto dello schermo: i particolari troppo fini si spengono
        float vic = 1. - smoothstep(.00028, .00065, px), med = 1. - smoothstep(.0016, .0045, px);
        vec3 col = vC; rRuv = vM.x; rMet = 0.; pelo = 0.; alto = 0.;
        if (tipo < .5) { // tela pesante, cerata
          float d = max(A, 0.), lis = smoothstep(.50, .78, k.r * .55 + k2.r * .45), unto = smoothstep(.56, .70, k.r * .7 + k2.r * .3), bordo = (1. - smoothstep(.001, .011, d + (k2.r - .5) * .010));
          col *= .70 + .62 * k2.r; col = mix(col, col * 1.75 + .012, lis * .55); col = mix(col, col * vec3(.40, .37, .34), unto * .62); rRuv = clamp(rRuv + (k2.r - .5) * .30 - unto * .22, .38, 1.);
          col = mix(col, col * 2.0 + .025, bordo * .62); // orli consumati
          float g = (1. - smoothstep(.0008, .0042, abs(d - .0004))); col *= 1. - .45 * g * med;
          float pu = step(.38, fract(B * 165.)), c1 = (1. - smoothstep(.0006, .0016, abs(d - .0085))) + (1. - smoothstep(.0006, .0016, abs(d - .0150))); col = mix(col, vec3(.22, .165, .10), c1 * mix(.62, pu, vic) * .50 * med);
          alto = (k.r - .5) * .0060 + (k2.r - .5) * .0011 + (k3.r - .5) * .00020 * med - g * .0010 + sin(B * 520.) * .00045 * (1. - smoothstep(.004, .026, d)) * med - c1 * .00035 * vic;
          alto += vic * .00011 * sin(q.x * 3500.) * sin(q.y * 3500.); col *= 1. + vic * .16 * sin(q.x * 3500.) * sin(q.y * 3500.); pelo = .10;
          if (!gl_FrontFacing) { col *= vec3(.52, .47, .44); rRuv = .95; }
        } else if (tipo < 1.5) { // ferro e ottone, come sui mezzi
          rMet = A; float rug = smoothstep(.72 - B * .42, .86 - B * .42, k2.r * .6 + k.r * .4); col = mix(col, mix(vec3(.080, .032, .017), vec3(.30, .125, .048), k3.r), rug); rRuv = mix(rRuv + k2.r * .15, .92, rug); rMet = mix(rMet, .1, rug); alto = rug * (k3.r - .5) * .0006 * med;
        } else if (tipo < 2.5) { // cuoio: lucido dove si consuma, screpolato, cucito lungo i bordi
          float bo = min(A, 1. - A), us = smoothstep(.46, .74, k2.r * .55 + k.r * .45), cre = smoothstep(.55, .72, k3.r * .6 + k2.g * .5); col *= .62 + .72 * k2.r; col = mix(col, col * 2.1 + vec3(.022, .012, .006), us * .50); col = mix(col, col * 2.3 + .02, (1. - smoothstep(.0, .10, bo)) * (.35 + .5 * k3.r));
          col *= 1. - .45 * cre * med; rRuv = clamp(rRuv + (k2.r - .5) * .34 - us * .10 + cre * .15, .33, .95);
          float cu = (1. - smoothstep(.016, .042, abs(bo - .13))), pu = step(.35, fract(B * 150.)); col = mix(col, vec3(.26, .19, .11), cu * mix(.65, pu, vic) * .55 * med); alto = (k3.r - .5) * .00022 * med + (k2.r - .5) * .0006 - cre * .0003 * med - cu * .0006 * vic + smoothstep(0., .12, bo) * .0006 * med;
        } else if (tipo < 3.5) { // lenti e vetri
          rMet = A; float gr = smoothstep(.62, .80, k2.g) * .5; rRuv = mix(rRuv, .5, gr * .6); col *= .8 + .4 * k2.r;
        } else if (tipo < 4.5) { // lana: trama larga, pelucchi, sbiadita a chiazze
          float d = max(A, 0.), pg = 0.; float fo = smoothstep(.12, .29, A); if (fo > 0.) { highp float fa = (A >= 1. ? (A - 1.) * 7. : B * 40.) + sin(vL.y * 31. + vL.x * 19.) * .30 + sin(vL.x * 43. - vL.z * 27. + vL.y * 11.) * .22; pg = .5 + .5 * sin(fa * 6.2832); pg = 1. - (1. - pg) * (1. - pg); alto = pg * .0042 * fo; } col *= (.66 + .68 * k2.r) * (1. - .42 * fo * (1. - pg)); // le pieghe della stoffa avvolta float sb = smoothstep(.42, .72, k.r * .5 + k.r * .5); col = mix(col, vec3(dot(col, vec3(.45, .4, .15))) * vec3(1.35, .90, .74) + col * .50, .18 + sb * .50); col = mix(col, col * vec3(.42, .36, .34), smoothstep(.60, .74, k.r * .6 + k2.r * .4) * .55);
          float tx = sin(q.x * 2300.) * sin(q.y * 2300.), t2 = sin((q.x + q.y) * 780.); col *= 1. + vic * .26 * tx + med * .07 * t2; alto += (k2.r - .5) * .0014 + (k3.r - .5) * .0008 * med + vic * .00020 * tx + med * .00016 * t2; rRuv = .96; pelo = .55; if (A < 0.) col *= 1.25;
          if (!gl_FrontFacing) col *= .72;
        } else if (tipo < 5.5) { // corno
          float cre = smoothstep(.50, .80, k2.g) * .5 + smoothstep(.60, .78, k.r) * .35; col *= .70 + .55 * k3.r; col = mix(col, vec3(.085, .052, .032), clamp(cre + (1. - ao) * .35, 0., .8)); rRuv = clamp(rRuv + (k2.r - .5) * .35, .18, 1.); alto = (k3.r - .5) * .0004 * med - cre * .0003;
        } else if (tipo < 6.5) { // gomma, ceramica delle candele
          col *= .75 + .55 * k2.r; rRuv = clamp(rRuv + (k2.r - .5) * .2, .1, 1.); col = mix(col, col * 2.4 + .01, smoothstep(.58, .75, k2.r) * .5); alto = (k3.r - .5) * .0006 * med;
        } else { float t2 = sin((vL.y * .8 + vL.z + vL.x * .6) * 640.); col *= (.70 + .6 * k2.r) * (1. + .32 * t2 * med); alto = t2 * .0008 * med; pelo = .3; } // corda
        // polvere: sulle spalle, in basso, nelle pieghe
        float basso = (1. - smoothstep(.02, .75, vL.y)); alto *= .85;
        float pv = uPolvere * (smoothstep(.25, 1., vNL.y) * .55 + basso * basso * 1.25 + (1. - ao) * .30 + .03) * (.20 + k.r * .85 + k2.r * .75) * (panno ? 1. : tipo > 2.5 && tipo < 3.5 ? .45 : .62);
        pv = clamp(pv + (panno ? basso * uPolvere * (1. - smoothstep(.42, .56, k2.r)) * .30 : 0.), 0., .90); col = mix(col, vec3(.43, .305, .195) * (.78 + k2.r * .34), pv); rRuv = mix(rRuv, .97, pv); rMet *= 1. - pv;
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rRuv, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rMet;')
      .replace('#include <normal_fragment_maps>', `
        { highp vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); highp float de = dot(sx, r1) * faceDirection; highp vec3 gr = sign(de) * (dFdx(alto) * r1 + dFdy(alto) * r2);
          highp float lg = length(gr), mx = abs(de) * .85; if (lg > mx) gr *= mx / max(lg, 1e-12); normal = normalize(abs(de) * normal - gr);
          float nv = 1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.); diffuseColor.rgb *= 1. + pelo * nv * nv * nv * 1.6; }`)
      .replace('#include <aomap_fragment>', 'float lu = .16 + .84 * vAo; reflectedLight.indirectDiffuse *= lu * lu * .35 + lu * .85; reflectedLight.indirectSpecular *= smoothstep(.05, .75, vAo); reflectedLight.directDiffuse *= smoothstep(0., .25, lu);'); // mai del tutto nero: l'ombra è calcolata da fermo, ma le falde si aprono
  }, 'pilota');
  m.u = u; return m;
}
