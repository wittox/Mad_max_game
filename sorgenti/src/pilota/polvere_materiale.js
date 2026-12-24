// Il materiale di Polvere: uno solo per tutto. Tela cerata, cuoio, lana, ferro, ottone, gomma, smalto, vetri, cinture e strumenti si distinguono dal tipo scritto in ogni vertice (vedi polvere.js).
// 5 letture di texture, niente cicli. Il rilievo (trama, grinze, cuciture) è un'altezza in metri che piega la normale. L'unica cosa che fa luce è la fiammella della lampada ad acetilene: solo di notte, e solo quando va a piedi.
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
      varying vec3 vC, vNL; varying highp vec3 vL; varying highp vec4 vM; varying float vAo; uniform sampler2D uLam; uniform float uPolvere, uTempo, uSeduto; float rRuv, rMet, pelo, lustro; highp float alto; vec3 accesa;
      const vec3 FUOCO = vec3(1., .52, .20);
      float dado(highp float x) { return fract(sin(floor(x) * 12.9898) * 437.5453); }
      float riga(float l, float s, float x) { return 1. - smoothstep(l, l + s, abs(x)); } // 1 sopra una linea larga l, sfumata di s
      float chiaro(vec3 c, float r) { vec3 d = c - vL; float q = dot(d, d); return exp(-q / (r * r)) * (.22 + .78 * max(0., dot(normalize(vNL), d) / sqrt(q + 1e-7))); } // quanta luce arriva qui dalla fiammella in c
      float lancetta(vec2 p, float g, float l, float w) { vec2 d = vec2(sin(g), cos(g)); float t = dot(p, d), s = abs(p.x * d.y - p.y * d.x); return step(-.16, t) * step(t, l) * (1. - smoothstep(w, w + .05, s + max(t, 0.) * w * .7)); }
      vec3 mappa(vec2 p) { // una carta topografica piegata in quattro, ingiallita: curve di livello, una pista segnata a matita, le pieghe consumate
        float h = sin(p.x * 7.1 + 1.3) * cos(p.y * 6.3 - .7) + .45 * sin(p.x * 13. - p.y * 11. + .6); vec3 c = mix(vec3(.300, .235, .135), vec3(.215, .195, .115), smoothstep(.1, .6, h));
        c = mix(c, vec3(.120, .070, .038), .60 * riga(.05, .09, fract(h * 2.8) - .5)); c *= 1. - .18 * max(riga(.004, .008, fract(p.x * 4. + .5) - .5), riga(.004, .008, fract(p.y * 3. + .5) - .5));
        c = mix(c, vec3(.150, .030, .020), .8 * riga(.010, .012, p.y - .32 - .30 * p.x - .09 * sin(p.x * 9.)) * step(.3, fract(p.x * 11.))); c = mix(c, vec3(.05, .03, .02), riga(.020, .012, length(p - vec2(.78, .60)) - .05));
        return c * (1. - .55 * max(riga(.004, .016, p.x - .5), riga(.004, .018, p.y - .5))); }`)
      .replace('#include <map_fragment>', `
        float tipo = floor(vM.w * 4. + .5), A = vM.y, ao = vAo; highp float B = vM.z; bool panno = tipo < .5 || abs(tipo - 4.) < .5; accesa = vec3(0.);
        // bordi strappati: ogni filo finisce a un'altezza diversa
        if (panno && A < 0.) { float fi = dado(B * 430.), ci = dado(B * 95.); if (tipo < .5 ? -A > .003 + .017 * fi * ci : (-A > .030 + .016 * fi || (-A > .006 && abs(fract(B * 95.) - .5) > .33))) discard; }
        // le due facce del mondo più vicine alla normale: così la trama non si stira mai, e le letture restano cinque
        vec3 an = abs(vNL); an *= an; highp vec3 Dx = dFdx(vL), Dy = dFdy(vL); highp vec2 qx = vL.zy + .77, qy = vL.xz + .13, qz = vL.xy + .31, q, r2; highp vec4 g1, g2; float a1, a2, a3 = min(an.x, min(an.y, an.z));
        vec4 gx = vec4(Dx.zy, Dy.zy), gy = vec4(Dx.xz, Dy.xz), gz = vec4(Dx.xy, Dy.xy); if (an.x >= an.y && an.x >= an.z) { q = qx; g1 = gx; a1 = an.x; if (an.y > an.z) { r2 = qy; g2 = gy; a2 = an.y; } else { r2 = qz; g2 = gz; a2 = an.z; } } else if (an.y >= an.z) { q = qy; g1 = gy; a1 = an.y; if (an.x > an.z) { r2 = qx; g2 = gx; a2 = an.x; } else { r2 = qz; g2 = gz; a2 = an.z; } } else { q = qz; g1 = gz; a1 = an.z; if (an.x > an.y) { r2 = qx; g2 = gx; a2 = an.x; } else { r2 = qy; g2 = gy; a2 = an.y; } }
        float w = (a2 - a3) / max(a1 + a2 - 2. * a3, .0001); w = smoothstep(.12, .88, w);
        vec3 k = mix(textureGrad(uLam, q * 1.45, g1.xy * 1.45 + vec2(.009, 0.), g1.zw * 1.45 + vec2(0., .009)).rgb, textureGrad(uLam, r2 * 1.45, g2.xy * 1.45 + vec2(.009, 0.), g2.zw * 1.45 + vec2(0., .009)).rgb, w), k2 = mix(textureGrad(uLam, q * 6.3, g1.xy * 6.3 + vec2(.008, 0.), g1.zw * 6.3 + vec2(0., .008)).rgb, textureGrad(uLam, r2 * 6.3, g2.xy * 6.3 + vec2(.008, 0.), g2.zw * 6.3 + vec2(0., .008)).rgb, w), k3 = textureGrad(uLam, q * 24., g1.xy * 24. + vec2(.006, 0.), g1.zw * 24. + vec2(0., .006)).rgb;
        highp float px = max(length(Dx), length(Dy)); // quanti metri copre un punto dello schermo: i particolari troppo fini si spengono
        float vic = 1. - smoothstep(.00028, .00065, px), med = 1. - smoothstep(.0016, .0045, px);
        vec3 col = vC; rRuv = vM.x; rMet = 0.; pelo = 0.; alto = 0.; lustro = 1.;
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
        } else if (tipo < 3.5) { // vetri affumicati, graffiati dalla sabbia
          rMet = A; float gr = smoothstep(.55, .78, k2.g * .7 + k3.g * .4) * .75; rRuv = mix(rRuv, .55, gr * .7); col *= .8 + .4 * k2.r; col = mix(col, vec3(.090, .072, .050), gr * .55); rMet *= 1. - gr;
        } else if (tipo < 4.5) { // lana: trama larga, pelucchi, sbiadita a chiazze dal sole
          float d = max(A, 0.), pg = 0.; float fo = smoothstep(.12, .29, A); if (fo > 0.) { highp float fa = (A >= 1. ? (A - 1.) * 7. : B * 40.) + sin(vL.y * 31. + vL.x * 19.) * .30 + sin(vL.x * 43. - vL.z * 27. + vL.y * 11.) * .22; pg = .5 + .5 * sin(fa * 6.2832); pg = 1. - (1. - pg) * (1. - pg); alto = pg * .0042 * fo; } col *= (.66 + .68 * k2.r) * (1. - .42 * fo * (1. - pg)); // le pieghe della stoffa avvolta
          float sb = smoothstep(.42, .72, k.r); col = mix(col, vec3(dot(col, vec3(.45, .4, .15))) * vec3(1.35, .90, .74) + col * .60, .06 + sb * .24);
          float tx = sin(q.x * 2300.) * sin(q.y * 2300.), t2 = sin((q.x + q.y) * 780.); col *= 1. + vic * .26 * tx + med * .035 * t2; alto += (k2.r - .5) * .0014 + (k3.r - .5) * .0008 * med + vic * .00020 * tx + med * .00008 * t2; rRuv = .96; pelo = .55; if (A < 0.) col *= 1.25;
          if (!gl_FrontFacing) col *= .72;
        } else if (tipo < 5.5) { // vernice su lamiera: si scheggia sugli spigoli (A), si graffia, si brucia al sole
          float us = k2.r * .58 + k3.r * .34 + k.r * .10 + A * .13; col *= .80 + .40 * k2.r;
          if (B > .5) { // il casco: vernice quasi andata. Sotto c'è il fondo rosso scuro, sotto ancora la lamiera, che dove è nuda ha già preso ruggine
            float cx = vL.x + .009 + .0045 * sin(vL.z * 19. + .8), me = .0200 + (k2.r - .5) * .0050 + .0010 * sin(vL.z * 97. + vL.y * 141.), st = 1. - smoothstep(me - .0008, me + .0008, abs(cx)); st *= 1. - .55 * smoothstep(.35, .95, dado((cx + vL.y * .035) * 640.)) * med;
            col = mix(col, col * vec3(.58, .50, .40), smoothstep(.35, .75, k.r)); col = mix(col, vec3(.022, .019, .016), st * .88); col = mix(col, col * vec3(.40, .33, .25), clamp(A * .75 + (1. - ao) * .6, 0., 1.) * smoothstep(.25, .65, k2.r + k2.b * .3));
            us += .10 * smoothstep(1.745, 1.815, vL.y) + (k.r - .5) * .34 + .05 * smoothstep(.02, .10, vL.z); float fondo = smoothstep(.500, .515, us), nudo = smoothstep(.540, .575, us), rug = smoothstep(.50, .62, k3.r * .55 + k.g * .30 + k2.b * .25);
            float cr = dot(vL, vec3(.5809, .4997, .6425)) - .8482 + (k2.r - .5) * .010 + (k3.r - .5) * .004, spa = step(0., vL.x) * step(vL.z, -.012) * step(vL.y, 1.768), crepa = riga(.0007, .0013, cr) * spa; nudo = max(nudo, riga(.0042, .0024, cr + (k3.r - .5) * .010) * spa);
            col = mix(col, vec3(.074, .034, .023) * (.7 + .6 * k3.r), fondo * .92); col = mix(col, mix(vec3(.215, .200, .178), vec3(.115, .050, .024), rug), nudo); col *= 1. - .35 * riga(.008, .010, us - .500) - crepa * .9;
            rMet = nudo * (1. - rug) * .80; rRuv = mix(mix(.62 + (k2.r - .5) * .2, .85, fondo), mix(.42, .92, rug), nudo); alto = (k3.r - .5) * .00016 * med - fondo * .00030 * med - nudo * .00025 * med - crepa * .0012;
          } else { float via = smoothstep(.605, .630, us), orlo = smoothstep(.580, .605, us) - via; col = mix(col, col * .55, orlo * .7); col = mix(col, mix(vec3(.095, .045, .024), vec3(.17, .155, .135), k3.r), via); rMet = via * .45; rRuv = clamp(mix(rRuv + (k2.r - .5) * .22, .70, via), .16, 1.); alto = (k3.r - .5) * .00012 * med - via * .00045 * med; }
          float gf = (k2.g * .45 + k3.g * .30 * med) * (1. - rMet); col = mix(col, col * 1.5 + .025, gf); if (!gl_FrontFacing) { col = vec3(.022, .019, .016); rRuv = .95; rMet = 0.; }
        } else if (tipo < 6.5) { // gomma, ceramica delle candele; con A = 2 è una fune ritorta, e B conta i giri
          col *= .75 + .55 * k2.r; rRuv = clamp(rRuv + (k2.r - .5) * .2, .1, 1.); col = mix(col, col * 2.4 + .01, smoothstep(.58, .75, k2.r) * .5); alto = (k3.r - .5) * .0006 * med;
          if (A > 1.5) { float gi = abs(sin(3.14159 * B * 2.)); col *= mix(.80, .22 + .98 * gi, med); col *= 1. + .25 * vic * sin(B * 90.); rRuv = .95; alto = gi * .0022 * med; pelo = .45; }
        } else if (tipo < 7.5) { // le cose disegnate: vM.x dice quale, vC in che punto siamo
          float quale = vM.x, acceso = uNotte * (1. - uSeduto), r = length(vC.rg), gr = smoothstep(.62, .80, k2.g * .8 + k3.g * .3); highp vec2 e = vC.rg;
          if (quale < .5) { // la fiammella: di giorno e al volante non c'è
            if (acceso < .5) discard; float t = uTempo * 9., w = (.50 + .06 * sin(t * 1.7)) * sqrt(max(e.y, 0.)) * (1. - e.y * e.y) * 1.9, x = abs(e.x + .16 * e.y * sin(t + 2. * e.y)) / max(w, .001); if (x > 1. || e.y > .97 + .03 * sin(t * 2.3)) discard;
            col = vec3(0.); lustro = 0.; accesa = mix(vec3(1., .80, .46) * 5.0, vec3(1., .40, .10) * 2.2, smoothstep(.25, 1., x + e.y * .35));
          } else if (quale < 1.5) { // la parabolina d'ottone: lucida al centro, annerita sopra la fiamma
            col = mix(vec3(.300, .215, .115), vec3(.040, .032, .025), smoothstep(.15, .85, r * .55 + e.y * .45 + (k2.r - .5) * .6)); rRuv = .24 + .26 * k2.r; rMet = .9; accesa = FUOCO * vec3(1., 1.12, 1.25) * acceso * (.16 + 1.15 * exp(-(e.x * e.x + (e.y - .25) * (e.y - .25)) * 5.5)) * (.94 + .06 * sin(uTempo * 21.));
          } else if (quale < 2.5) { // altimetro d'aereo: quadrante nero, tacche color crema, due lancette. Segna davvero la quota
            float a = atan(e.x, e.y) * 1.59155, g = riga(.020, .05, fract(a + .5) - .5) * step(.66, r) + .6 * riga(.05, .12, fract(a * 5. + .5) - .5) * step(.80, r); g *= step(r, .93); float q = cameraPosition.y;
            col = mix(vec3(.016, .015, .013), vec3(.30, .25, .165), g * mix(.5, 1., med)); col = mix(col, vec3(.42, .36, .25), max(lancetta(e, q * .062832, .80, .035), lancetta(e, q * .0062832 + .7, .50, .060))); rRuv = mix(.10, .45, gr); lustro = .8;
          } else if (quale < 3.5) { // bussola di barca: la rosa galleggia e si gira verso il nord (la +Z, in alto sulla mappa del garage)
            highp vec3 px3 = dFdx(vMondo), py3 = dFdy(vMondo); highp vec2 ux = dFdx(e), uy = dFdy(e); highp float de = ux.x * uy.y - ux.y * uy.x; vec2 no = vec2(px3.z * uy.y - py3.z * ux.y, py3.z * ux.x - px3.z * uy.x) * sign(de); float g = atan(no.x, no.y + 1e-9), a = atan(e.x, e.y) - g, s8 = abs(fract(a * 1.27324 + .5) - .5), s4 = abs(fract(a * .63662 + .5) - .5);
            col = vec3(.270, .225, .145) * (.8 + .4 * k2.r); col = mix(col, vec3(.030, .024, .018), max(step(r, .72 - s4 * 2.6), max(step(r, .46 - s8 * 1.9), riga(.03, .03, r - .84)))); col = mix(col, vec3(.170, .030, .018), lancetta(e, g, .80, .09)); rRuv = mix(.10, .45, gr); lustro = .8;
          } else { col = mix(vec3(.19, .15, .09), mappa(e), med) * (.72 + .5 * k2.r); col = mix(col, vec3(.26, .21, .14), gr * .35); rRuv = mix(.26, .62, k2.r); lustro = .6; }
        } else if (tipo < 8.5) { // le strisce di un giubbotto da cantiere: una volta brillavano, adesso sono tela grigia cucita sulla tela
          float m = abs(A), arg = 1. - smoothstep(.0170, .0185, m), cr = smoothstep(.42, .62, k2.r * .62 + k.r * .38), cu = riga(.0006, .0010, m - .0190) + riga(.0006, .0010, m - .0295); col *= .55 + .85 * k2.r; col = mix(col, vec3(dot(col, vec3(.4))) + col * .35, .45 + .35 * k.r);
          col = mix(col, mix(vec3(.150, .140, .118) * (.6 + .6 * k2.r), vec3(.070, .058, .043), cr), arg); col = mix(col, vec3(.22, .165, .10), cu * mix(.5, step(.4, fract(B * 170.)), vic) * .5 * med); rRuv = .92; alto = (k.r - .5) * .0045 + (k2.r - .5) * .0010 - cu * .0004 * vic; if (!gl_FrontFacing) col *= .4;
        } else { // cinture di sicurezza: tessute fitte, con le coste per il lungo
          float bo = min(A, 1. - A); col *= .72 + .56 * k2.r; col = mix(col, col * 2.2 + vec3(.020, .017, .013), smoothstep(.50, .80, k.r) * .45 + .35 * (1. - smoothstep(.0, .07, bo))); col *= 1. - .35 * riga(.018, .020, bo - .13) * med; float co = sin(A * 88.), di = sin(B * 2600. + A * 40.); col *= 1. + .10 * co * med + .14 * di * vic; rRuv = clamp(rRuv + (k2.r - .5) * .25, .4, 1.); alto = (co * .00016 + (k2.r - .5) * .0006) * med + di * .00006 * vic; pelo = .12; }
        // polvere: sulle spalle, in basso, nelle pieghe
        float basso = (1. - smoothstep(.02, .75, vL.y)); alto *= .85;
        float pv = uPolvere * (smoothstep(.25, 1., vNL.y) * .55 + basso * basso * 1.25 + (1. - ao) * .30 + .03) * (.20 + k.r * .85 + k2.r * .75) * (panno || tipo > 7.5 ? 1. : tipo > 2.5 && tipo < 3.5 ? .40 : tipo > 6.5 ? .30 : .62);
        pv = clamp(pv + (panno ? basso * uPolvere * (1. - smoothstep(.42, .56, k2.r)) * .30 : 0.), 0., .90); col = mix(col, vec3(.43, .305, .195) * (.78 + k2.r * .34), pv); rRuv = mix(rRuv, .97, pv); rMet *= 1. - pv; accesa *= 1. - pv * .5;
        // di notte la fiammella rischiara il casco, gli occhiali, la sciarpa e il petto
        if (uNotte > .5 && uSeduto < .5 && (tipo < 6.5 || tipo > 7.5)) { float g = chiaro(vec3(.0140, 1.790, .178), .085) * 1.5 + chiaro(vec3(.0140, 1.770, .260), .26) * .55; accesa += (col * 1.5 + .010) * FUOCO * g * (.94 + .06 * sin(uTempo * 21.)) * (.35 + .65 * ao); }
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rRuv, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rMet;')
      .replace('#include <normal_fragment_maps>', `
        { highp vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); highp float de = dot(sx, r1) * faceDirection; highp vec3 gr = sign(de) * (dFdx(alto) * r1 + dFdy(alto) * r2);
          highp float lg = length(gr), mx = abs(de) * .85; if (lg > mx) gr *= mx / max(lg, 1e-12); normal = normalize(abs(de) * normal - gr);
          float nv = 1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.); diffuseColor.rgb *= 1. + pelo * nv * nv * nv * 1.6; }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += accesa;')
      .replace('#include <aomap_fragment>', 'float lu = .16 + .84 * vAo; reflectedLight.indirectDiffuse *= lu * lu * .35 + lu * .85; reflectedLight.indirectSpecular *= smoothstep(.05, .75, vAo) * lustro; reflectedLight.directSpecular *= lustro; reflectedLight.directDiffuse *= smoothstep(0., .25, lu);'); // mai del tutto nero: l'ombra è calcolata da fermo, ma le falde si aprono
  }, 'pilota');
  m.u = u; return m;
}
