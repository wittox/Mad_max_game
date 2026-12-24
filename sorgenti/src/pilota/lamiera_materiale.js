// Il materiale di Lamiera: uno solo per lamiera, ferro, gomma, cuoio, tela, vetro, ottone e fiamma. La differenza la fa aMat (vedi Sarto in lamiera.js).
// aMat = [ruvidità, metallo, ruggine, tipo], con qualche eccezione:
// - cuoio e tela: [misura lungo il pezzo in metri, bordo: +1 cucito -1 sfilacciato, usura da 0 a 1]. Nel cuoio l'usura 1.x è bruciata dalle scintille, la 2.x ha anche i cannelloni di un sedile
// - vetro: con il terzo da 1 in su è il quadrante di un manometro, i primi due dicono dove si è sul disco e il terzo quanto segna la lancetta
// - ottone: il terzo numero è quanto è annerito
// - fiamma: il primo va da 0 al becco a 1 in punta. Di giorno è spenta, e non si disegna; di notte rischiara il casco e il petto
import * as T from 'three';
import { vesti } from '../luce.js';
import { BECCO, GUARDA } from './lamiera.js';

const vec = a => `vec3(${a.map(x => x.toFixed(4)).join(', ')})`;
/** tex: { lamiera: texture ripetibile di macchie, R graffi larghi, G graffi sottili, B macchie }. Quattro letture in tutto. */
export function materialePilota(tex) {
  const u = { uLam: { value: tex.lamiera }, uPolvere: { value: .35 } };
  const m = vesti(new T.MeshStandardMaterial({ roughness: 1, metalness: 1, side: T.DoubleSide }), sh => {
    Object.assign(sh.uniforms, u);
    // le ombre di contatto sono calcolate in piedi: da seduto le pieghe si aprono. La fiamma si accorcia fino a sparire quando è giorno, e di notte trema
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCol; attribute vec4 aMat; attribute float aAo; varying vec3 vC, vNL; varying highp vec3 vL; varying highp vec4 vM; varying float vAo; uniform float uTempo, uNotte;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vC = aCol; vL = position; vNL = normal; vM = aMat; vAo = mix(aAo, max(aAo, .45), uSeduto);
        if (aMat.w > 1.7) { float k = aMat.x, f = 1. + .13 * sin(uTempo * 31.) + .10 * sin(uTempo * 47. + 2.); transformed = ${vec(BECCO)} + (position - ${vec(BECCO)}) * step(.5, uNotte) * vec3(1., f, 1.); transformed.x += k * k * .0035 * sin(uTempo * 19.); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vC, vNL; varying highp vec3 vL; varying highp vec4 vM; varying float vAo; uniform sampler2D uLam; uniform float uPolvere, uTempo; float rRuv, rMet; vec3 luceP; highp float alt;
      float cala(float a, float b, float x) { return 1. - smoothstep(a, b, x); } float caso1(highp float n) { return fract(sin(n * 12.9898) * 4375.85); }
      // quanto la fiamma rischiara questo punto: sta dentro al riflettore, quindi illumina soprattutto quello che ha davanti. r = distanza a cui la luce è già la metà
      float lume(vec3 a, vec3 verso, float r) { highp vec3 v = a - vL; float q = dot(v, v), l = sqrt(q + 1e-7); return r * r / (q + r * r) * (.22 + .78 * max(dot(vNL, v) / l, 0.)) * mix(.10, 1., smoothstep(-.75, .10, dot(v, -verso) / l)); }`)
      .replace('#include <map_fragment>', `
        // due proiezioni oblique (di fianco e di fronte): così anche spalle e cima del casco hanno la trama giusta, con due letture invece di tre
        vec3 an = abs(vNL); float w = smoothstep(.36, .64, an.z / (an.x + an.z + .001));
        highp vec2 pA = vec2(vL.z, vNL.x < 0. ? vL.y + .6 * vL.x : vL.y - .6 * vL.x), pB = vec2(vL.x + .37, vNL.z < 0. ? vL.y + .6 * vL.z : vL.y - .6 * vL.z);
        vec3 k = mix(texture2D(uLam, pA * 1.7, .6).rgb, texture2D(uLam, pB * 1.7, .6).rgb, w), k2 = mix(texture2D(uLam, pA * 5.3 + .4, 1.2).rgb, texture2D(uLam, pB * 5.3 + .4, 1.2).rgb, w);
        // px = metri per punto dello schermo: i particolari fini spariscono da lontano, se no sfarfallano
        highp float px = length(dFdx(vL)) + length(dFdy(vL)); float vicino = cala(.0012, .0045, px), fino = cala(.0007, .0018, px);
        float tipo = floor(vM.w * 4. + .5), ao = vAo, basso = cala(.02, .50, vL.y); vec3 col = vC; rRuv = vM.x; rMet = vM.y; luceP = vec3(0.); alt = 0.;
        if (tipo < .5) { // 0 vernice di carrozzeria: come sui mezzi
          float r = k.r + (k2.r - .5) * .26 + (1. - ao) * .12 + vM.z * .5 - .20; float pri = smoothstep(.62, .645, r), rug = smoothstep(.665, .72, r);
          col = mix(col, vec3(dot(col, vec3(.35))) + vec3(.035, .030, .024), .05 + .14 * k2.b); rRuv += k2.b * .10; col = mix(col, vec3(.17, .070, .042), pri); col = mix(col, vec3(.36, .34, .31), k.g * .75 * (1. - rug)); rMet = k.g * .6;
          col = mix(col, mix(vec3(.060, .027, .016), vec3(.160, .070, .035), smoothstep(.3, .8, k2.r + k.b * .25)), rug); rRuv = mix(rRuv, .93, rug); rMet *= 1. - rug; col = mix(col, col * vec3(.62, .42, .30), smoothstep(.55, .62, r) * (1. - rug) * .6); alt = (-pri * .0004 + rug * k2.b * .0006) * mix(.3, 1., fino);
        } else if (tipo < 1.5) { // 1 ferro
          float rug = smoothstep(.72 - vM.z * .42, .86 - vM.z * .42, k2.r * .6 + k.r * .4); col = mix(col, mix(vec3(.062, .030, .018), vec3(.150, .070, .037), k2.b), rug); rRuv = mix(rRuv + k2.b * .15, .92, rug); rMet = mix(rMet, .1, rug); alt = rug * k2.r * .0007 * mix(.3, 1., fino);
        } else if (tipo < 2.5) { // 2 plastica e gomma: sbiadite dal sole, rigate, sporche nelle pieghe; quella chiara ingiallisce
          rMet = 0.; col *= .70 + .60 * k2.b; float g = dot(col, vec3(.36)); col = mix(col, vec3(g) * 1.15 + vec3(.022, .018, .012), smoothstep(.40, .85, k.b) * .42); col = mix(col, col * 1.7 + .035, clamp(k.g * .55 + k2.g * .35, 0., 1.) * smoothstep(.03, .12, g + .05));
          col = mix(col, vec3(.045, .032, .022), (smoothstep(.62, .92, k.r) + (1. - ao) * .45) * .5); col = mix(col, col * vec3(1.05, .90, .62), smoothstep(.42, .72, k.r) * .6 * step(.15, g)); rRuv = clamp(rRuv + (k2.b - .5) * .25 + k.g * .15, .05, 1.); alt = -k2.g * .0003 * fino;
        } else if (tipo < 4.5) { // 3 cuoio, 4 tela
          bool tela = tipo > 3.5, sedile = !tela && vM.z > .99, canne = sedile && vM.z > 1.99; float s = vM.x, b = vM.y, us = canne ? vM.z - 2. : sedile ? vM.z - 1. : vM.z, orlo = abs(b);
          if (b < 0.) { float fili = .5 * caso1(floor(s * 950.)) + .5 * caso1(floor(s * 210.) + 7.); if (orlo > (tela ? .62 : .84) + .40 * fili) discard; }
          if (tela) { // trama, sole, unto, pieghe
            highp vec2 q = (w > .5 ? pB : pA) * 2300.; float tr = sin(q.x) * sin(q.y); col *= .62 + .62 * k2.b + .16 * tr * fino;
            col = mix(col, vec3(dot(col, vec3(.36))) * 1.25 + vec3(.02, .014, .008), us * smoothstep(.30, .75, k.b) * .75);
            float olio = smoothstep(.66, 1., k.r + us * .10 + (k2.b - .5) * .25); col = mix(col, vec3(.030, .023, .017), olio * .70); rRuv = mix(.97, .60, olio); col += orlo * step(b, 0.) * col * .35 * k2.b;
            highp float w1 = sin(vL.x * 23. + vL.z * 15. + 1.6 * sin(vL.y * 21.)); alt = tr * .00020 * fino + .0016 * sin(vL.y * 52. - vL.x * 21. + vL.z * 17. + 2.2 * w1) + k.b * .0024 + k2.r * .0005 * vicino;
          } else {
            float crepe = smoothstep(.48, .95, k2.r) * vicino, lis = clamp(us * .75 + k.b * .7 - .62 + orlo * .25 - (1. - ao) * .5, 0., 1.); col *= .62 + .62 * k2.b;
            col = mix(col, col * 1.7 + vec3(.030, .015, .006), lis * (.55 + .45 * k2.g)); col = mix(col, vec3(.26, .16, .085), k.g * us * .45 + k2.g * lis * .22); col *= 1. - crepe * .40; rRuv = mix(.56, .28, lis) + crepe * .25 + k2.b * .08;
            // grinze del cuoio: righe storte calcolate, che si perdono dove la macchia è chiara
            highp float w1 = sin(vL.x * 25. + vL.z * 19. + 1.7 * sin(vL.y * 27.)), w2 = sin(vL.y * 39. - vL.x * 11. + 1.9 * w1); float gr = 1. - abs(sin(vL.y * 58. + vL.x * 23. - vL.z * 17. + 1.0 * w1 + .7 * w2 + 2.5 * k.b)); gr *= gr * smoothstep(-.2, .9, w1 * w2 + .5 * k.r); col *= 1. - gr * .22; alt = -crepe * .0003 * fino - gr * .0016 + .0022 * w2 * w1;
            // cannelloni larghi tre dita, cuciti uno accanto all'altro
            if (canne && orlo < .92) { float q = abs(fract(vL.x / .031 + .5) - .5) * 2., solco = smoothstep(.70, .97, q); alt = alt * .5 + .0042 * sqrt(max(0., 1. - q * q)); col *= 1. - solco * .42 * mix(.45, 1., vicino); }
            // le scintille: un punto bruciato ogni tanto, più fitti in basso, con il bordo secco. E il nero dove ci si pulisce le mani
            if (sedile) { highp vec2 qb = vec2(vL.x + vL.z * .3, vL.y) * 58., ib = floor(qb); float h = caso1(ib.x * 7.13 + ib.y * 31.7), rb = .07 + .17 * fract(h * 91.7), lb = length(fract(qb) - .5 - .45 * (vec2(fract(h * 13.1), fract(h * 47.3)) - .5)), c1 = step(.80 - .22 * cala(.75, 1.2, vL.y), fract(h * 57.1));
              float buco = c1 * cala(rb * .75, rb, lb), secco = c1 * cala(rb, rb * 1.9, lb) * (1. - buco); col = mix(col, vec3(.012, .009, .007), buco * .92 * mix(.35, 1., vicino)); col = mix(col, vec3(.20, .115, .060), secco * .45 * vicino); alt -= buco * .0010 * fino;
              float unto = smoothstep(.50, .80, k.r * .75 + k2.r * .25); col = mix(col, col * vec3(.34, .31, .30), unto * .75); rRuv = mix(rRuv, .42, unto * .6); }
          }
          // cucitura a filo grosso, un dito dentro al bordo; il taglio vivo resta chiaro
          if (b > .02) { float riga = smoothstep(.62, .67, b) * cala(.75, .80, b), punto = smoothstep(-.55, .0, sin(s * 900. + b * 9.)); col = mix(col, mix(col * .40, vec3(.230, .175, .110), punto), riga * mix(.12, .85, fino)); alt += riga * (punto * .0012 - .0007) * fino; col = mix(col, vec3(.20, .125, .070), smoothstep(.90, 1., b) * .45 * us); }
          rMet = 0.;
        } else if (tipo < 5.5) { // 5 vetro scuro della maschera, o quadrante di manometro
          rMet = 0.;
          if (vM.z < .9) { float crepa = cala(.0004, .0011, abs(vL.x - .030 + (vL.y - 1.672) * .9 + .004 * sin(vL.y * 260.))) * step(.0, vL.x); rRuv = .07 + smoothstep(.45, .8, k2.b) * .16 + k.g * .2; col *= .55 + .5 * k.b; col = mix(col, vec3(.24, .25, .20), crepa * .55 * vicino); }
          else { // carta ingiallita, tacche tutto intorno, l'ultimo tratto rosso, la lancetta. Da lontano le righe si allargano e sbiadiscono, invece di sfarfallare
            highp vec2 q = vM.xy; float r = length(q), e = max(.045, px * 26.), an2 = atan(-q.x, q.y), giro = 2.356 - (vM.z - 1.) / .98 * 4.712, tac = abs(fract(an2 / .4712 + .5) - .5); vec2 d = vec2(-sin(giro), cos(giro));
            float dentro = step(abs(an2), 2.42), riga = cala(.10, .16, tac) * step(.66, r) * step(r, .90) * dentro, lan = cala(e, e * 1.8, length(q - d * clamp(dot(q, d), -.22, .74)));
            col = vC * (.60 + .55 * k2.b); col = mix(col, vec3(.16, .11, .06), smoothstep(.45, .8, k.r) * .55); col = mix(col, vec3(.20, .035, .02), step(an2, -1.55) * dentro * step(.76, r) * step(r, .90) * .8); col = mix(col, vec3(.02, .017, .014), riga * mix(.35, .85, fino)); col = mix(col, vec3(.015, .012, .010), max(lan, cala(.10, .14, r)) * .92); rRuv = .16 + k2.b * .15; }
        } else if (tipo < 6.5) { // 6 ottone e rame: lucidi dove passa la mano, neri nelle pieghe, un po' di verde
          float nero = clamp(vM.z * .85 + (k2.r - .5) * .9 + (k.b - .5) * .5 + (1. - ao) * .5 - .12, 0., 1.), verde = smoothstep(.66, .84, k.r) * vM.z; col = mix(col, col * vec3(.20, .16, .13) + vec3(.010, .007, .005), nero * .85); col = mix(col, vec3(.075, .110, .080), verde * .55);
          rRuv = clamp(rRuv + nero * .34 + k2.b * .08, .08, 1.); rMet = mix(.95, .35, max(nero * .8, verde)); alt = -k2.g * .0002 * fino;
        } else { // 7 fiamma d'acetilene: azzurra al becco, poi bianca e gialla
          luceP = mix(vec3(.55, .55, .70), vec3(1., .70, .30), smoothstep(.05, .35, vM.x)) * mix(5.5, 2.2, vM.x) * uNotte; col = vec3(0.); rRuv = 1.; rMet = 0.; }
        // polvere: si posa in alto, si ammucchia nelle pieghe e sale dagli stivali. Sull'ottone e sul vetro poca: li pulisce lui
        float quanta = tipo > 6.5 ? 0. : tipo > 5.5 ? .45 : tipo > 4.5 ? .30 : tipo > 2.5 && tipo < 3.5 ? .75 : tipo > 1.5 && tipo < 2.5 ? .5 : 1.;
        float pv = clamp(uPolvere * (smoothstep(.25, 1., vNL.y) * .48 + basso * .80 + (1. - ao) * .50 + .16) * (.35 + k.b * 1.2) * quanta, 0., .92); col = mix(col, vec3(.45, .315, .20) * (.8 + k2.b * .3), pv); rRuv = mix(rRuv, .97, pv); rMet *= 1. - pv; alt *= 1. - pv * .6;
        if (!gl_FrontFacing) { if (tipo < 1.5) { col = vec3(.050, .036, .026) * (.6 + k.b * .8); rRuv = .95; rMet = 0.; } else col *= .62; }
        if (uNotte > .5 && tipo < 6.5) { float tr = .90 + .07 * sin(uTempo * 31.) + .05 * sin(uTempo * 47. + 2.); luceP += (col + rMet * .06) * vec3(1., .58, .24) * lume(${vec(BECCO)}, ${vec(GUARDA)}, .100) * 3.8 * tr; }
        diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', `
        { highp vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition); highp vec2 dA = vec2(dFdx(alt), dFdy(alt)) * mix(.35, 1., vicino); highp vec3 r1 = cross(sY, normal), r2 = cross(normal, sX); highp float det = dot(sX, r1) * faceDirection; highp vec3 gr = sign(det) * (dA.x * r1 + dA.y * r2); highp vec3 nn = abs(det) * normal - gr; normal = dot(nn, nn) > 1e-20 ? normalize(nn) : normal; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rRuv, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rMet;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += luceP;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAo * vAo * .35 + vAo * .85; reflectedLight.indirectSpecular *= smoothstep(.05, .75, vAo); reflectedLight.directDiffuse *= smoothstep(0., .25, vAo);');
  }, 'pilotaB');
  m.u = u; return m;
}
