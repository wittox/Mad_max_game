// Mette insieme l'auto che si vede: carrozzeria, vetri, ruote, volante, luci.
import * as T from 'three';
import { U, vesti } from './luce.js';
import { creaAuto, creaVetri, creaVolante, creaRuota } from './modello_auto.js';
import { caso } from './rumore.js';

function geo(g, ao) { const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(g.p, 3)); o.setAttribute('normal', new T.BufferAttribute(g.n, 3)); o.setAttribute('aCol', new T.BufferAttribute(g.c, 3)); o.setAttribute('aMat', new T.BufferAttribute(g.m, 4)); const n = g.p.length / 3; o.setAttribute('aAo', new T.BufferAttribute(ao || new Uint8Array(n).fill(200), 1, true)); o.setIndex(new T.BufferAttribute(g.i, 1)); return o; }

const V_AUTO = '#include <common>\nattribute vec3 aCol; attribute vec4 aMat; attribute float aAo; varying vec3 vC, vL, vNL; varying vec4 vM; varying float vAo;';
export function materialeLamiera(tex, ruota) {
  const u = { uLam: { value: tex.lamiera }, uPolvere: { value: .35 }, uFari: { value: 0 }, uStop: { value: 0 } };
  const m = vesti(new T.MeshStandardMaterial({ roughness: 1, metalness: 1, side: ruota ? T.FrontSide : T.DoubleSide }), sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', V_AUTO).replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aCol; vL = position; vNL = normal; vM = aMat; vAo = aAo;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vC, vL, vNL; varying vec4 vM; varying float vAo; uniform sampler2D uLam; uniform float uPolvere, uFari, uStop; float rRuv, rMet; vec3 luceP; vec2 grad;`)
      .replace('#include <map_fragment>', `
        vec3 an = abs(vNL); an = pow(an, vec3(4.)); an /= an.x + an.y + an.z; float lt = vL.x > 0. ? .37 : 0.;
        vec2 uA = vec2(vL.z, vL.y) * .62 + lt, uB = vec2(vL.x, vL.z) * .62 + .21, uC = vec2(vL.x, vL.y) * .62 + .57;
        vec3 k = texture2D(uLam, uA).rgb * an.x + texture2D(uLam, uB).rgb * an.y + texture2D(uLam, uC).rgb * an.z;
        vec3 k2 = texture2D(uLam, (an.y > .5 ? vL.xz : vec2(vL.z + vL.x, vL.y)) * 2.7 + .4).rgb;
        float tipo = floor(vM.w * 4. + .5), ao = vAo; vec3 col = vC; rRuv = vM.x; rMet = vM.y; luceP = vec3(0.);
        float basso = smoothstep(.62, .32, vL.y) * ${ruota ? '0.' : '1.'};
        if (tipo < .5) { // vernice: sbiadita in alto, graffiata, arrugginita in basso e nelle pieghe
          float r = k.r + (k2.r - .5) * .22 + basso * .16 + (1. - ao) * .10 + vM.z * .5 - .20;
          float su = smoothstep(.55, 1., vNL.y); col = mix(col, vec3(dot(col, vec3(.35))) + vec3(.035, .030, .024), su * .42 + .10 * k2.b); rRuv = mix(rRuv, .62, su * .7) + k2.b * .10;
          float pri = smoothstep(.62, .645, r), rug = smoothstep(.665, .72, r); col = mix(col, vec3(.17, .070, .042), pri);
          col = mix(col, vec3(.36, .34, .31), k.g * .75 * (1. - rug)); rMet = k.g * .6;
          vec3 cr = mix(vec3(.075, .028, .014), vec3(.33, .125, .042), smoothstep(.3, .8, k2.r + k.b * .25)); col = mix(col, cr, rug); rRuv = mix(rRuv, .93, rug); rMet *= 1. - rug;
          col = mix(col, col * vec3(.62, .42, .30), smoothstep(.55, .62, r) * (1. - rug) * .6);
        } else if (tipo < 1.5) { float rug = smoothstep(.72 - vM.z * .42, .86 - vM.z * .42, k2.r * .6 + k.r * .4); col = mix(col, mix(vec3(.080, .032, .017), vec3(.30, .125, .048), k2.b), rug); rRuv = mix(rRuv + k2.b * .15, .92, rug); rMet = mix(rMet, .1, rug); }
        else if (tipo < 2.5) { rRuv = clamp(rRuv + (k2.b - .5) * .15, .05, 1.); }
        else if (tipo < 3.5) { luceP = vec3(1., .86, .62) * uFari * 9.; }
        else { luceP = vec3(1., .025, .012) * uStop * 1.5; }
        // polvere: si posa sulle superfici in alto, in basso e nelle fessure
        float pv = uPolvere * (smoothstep(.2, 1., vNL.y) * .75 + basso * 1.05 + (1. - ao) * .55 + .22) * (.45 + k.b * 1.1) * (tipo > 2.5 ? .55 : 1.);
        pv = clamp(pv, 0., .93); col = mix(col, vec3(.45, .315, .20) * (.8 + k2.b * .3), pv); rRuv = mix(rRuv, .97, pv); rMet *= 1. - pv; luceP *= 1. - pv * .5;
        ${ruota ? '' : 'if (!gl_FrontFacing && tipo < 1.5) { col = vec3(.045, .036, .028) * (.6 + k.b * .6); rRuv = .97; rMet = 0.; }'}
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rRuv, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rMet;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += luceP;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAo * vAo * .35 + vAo * .85; reflectedLight.indirectSpecular *= smoothstep(.05, .75, vAo); reflectedLight.directDiffuse *= smoothstep(0., .25, vAo);');
  }, ruota ? 'ruota' : 'carrozzeria');
  m.u = u; return m;
}

export class AutoGrafica {
  constructor(P, tex, ao, scena) {
    this.P = P; const g = this.g = new T.Group(); scena.add(g);
    this.matC = materialeLamiera(tex, false); this.matR = materialeLamiera(tex, true); this.matR.u.uPolvere.value = .5;
    const c = this.corpo = new T.Mesh(geo(creaAuto(), ao), this.matC); c.castShadow = c.receiveShadow = true; g.add(c);
    // vetri sporchi
    const v = this.vetri = new T.Mesh(geo(creaVetri()), vesti(new T.MeshStandardMaterial({ roughness: .1, metalness: 0, transparent: true, side: T.DoubleSide, depthWrite: false }), sh => {
      Object.assign(sh.uniforms, this.matC.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', V_AUTO).replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aCol; vL = position; vNL = normal; vM = aMat; vAo = aAo;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform sampler2D uLam; uniform float uPolvere; float spo;').replace('#include <map_fragment>', `
        vec2 u = abs(vL.z) > .0 && abs(vL.x) < .74 && (vL.z > .1 || vL.z < -.75) ? vec2(vL.x, vL.y * 1.6) : vec2(vL.z, vL.y); vec3 k = texture2D(uLam, u * .9 + .13).rgb; float puli = 1.;
        if (vL.z > .02) { float a = min(abs(length(vec2(vL.x - .38, (vL.y - .93) * 1.55)) - .33), abs(length(vec2(vL.x + .22, (vL.y - .93) * 1.55)) - .33)); puli = mix(.28, 1., smoothstep(.20, .25, a)); }
        spo = clamp((.10 + uPolvere * .85) * (.25 + k.b * 1.15) * puli + smoothstep(1.02, .94, vL.y) * .25 * uPolvere, 0., .85); diffuseColor.rgb = mix(vec3(.012, .016, .016), vec3(.50, .37, .25), min(1., spo * 1.35)); diffuseColor.a = .26 + spo * .72;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.05, .7, spo);').replace('#include <opaque_fragment>', 'diffuseColor.a = clamp(diffuseColor.a + max(totalSpecular.r, totalSpecular.b) * .6, 0., 1.);\n#include <opaque_fragment>');
    }, 'vetri')); v.renderOrder = 20; g.add(v);
    // volante
    this.volante = new T.Mesh(geo(creaVolante()), this.matC); this.volante.position.set(.37, .895, .305); this.volante.rotation.set(.42, Math.PI, 0); const pv = this.pv = new T.Group(); pv.add(this.volante); g.add(pv);
    const col = new T.Mesh(new T.CylinderGeometry(.022, .026, .26, 8).rotateX(Math.PI / 2), vesti(new T.MeshStandardMaterial({ color: 0x0b0a09, roughness: .7 }), null, 'semplice')); col.position.set(.37, .845, .43); col.rotation.x = .42; g.add(col);
    this.strumenti();
    // ruote
    const gA = geo(creaRuota(false)), gP = geo(creaRuota(true)); this.ruote = [0, 1, 2, 3].map(i => { const p = new T.Group(), s = new T.Group(), m = new T.Mesh(i < 2 ? gA : gP, this.matR); m.castShadow = m.receiveShadow = true; if (i % 2) s.rotation.y = Math.PI; s.add(m); p.add(s); g.add(p); return { p, m, lato: i % 2 ? -1 : 1 }; });
    const sc = new T.Mesh(gA, this.matR); sc.position.set(.18, 1.085, -2.02); sc.rotation.z = Math.PI / 2; sc.castShadow = true; g.add(sc);
    this.molla = { x: 0, z: 0, vx: 0, vz: 0 }; this.polvere = .3;
  }
  strumenti() {
    const q = document.createElement('canvas'); q.width = 512; q.height = 256; const c = q.getContext('2d'); c.fillStyle = '#0a0908'; c.fillRect(0, 0, 512, 256);
    const quad = (cx, max, passo, un) => { c.save(); c.translate(cx, 128); c.fillStyle = '#12100d'; c.beginPath(); c.arc(0, 0, 118, 0, 7); c.fill(); c.strokeStyle = '#6d655a'; c.lineWidth = 7; c.stroke(); c.fillStyle = c.strokeStyle = '#d8c9a6'; c.font = 'bold 21px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let v = 0; v <= max; v += passo / 2) { const a = 2.4 + v / max * 4.48, gr = v % passo === 0; c.lineWidth = gr ? 4 : 2; c.beginPath(); c.moveTo(Math.cos(a) * 106, Math.sin(a) * 106); c.lineTo(Math.cos(a) * (gr ? 90 : 97), Math.sin(a) * (gr ? 90 : 97)); c.stroke(); if (gr && v % (passo * (max > 50 ? 2 : 1)) === 0) c.fillText(v, Math.cos(a) * 72, Math.sin(a) * 72); } c.font = '15px sans-serif'; c.fillStyle = '#9a8c6c'; c.fillText(un, 0, 46); c.restore(); }; quad(128, 220, 20, 'km/h'); quad(384, 7, 1, 'x1000');
    c.globalAlpha = .10; c.fillStyle = '#b08a5c'; for (let i = 0; i < 400; i++) c.fillRect(Math.random() * 512, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
    const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; const pan = new T.Group(); pan.position.set(.37, .868, .430); pan.rotation.set(-.12, Math.PI, 0);
    pan.add(new T.Mesh(new T.PlaneGeometry(.30, .15), new T.MeshBasicMaterial({ map: t, color: 0xb5a88f, fog: false }))); const ag = new T.MeshBasicMaterial({ color: 0xe2502a, fog: false }); this.aghi = [-.075, .075].map(x => { const p = new T.Group(); p.position.set(x, 0, .003); const a = new T.Mesh(new T.PlaneGeometry(.052, .0035).translate(.020, 0, 0), ag); p.add(a); pan.add(p); return p; }); this.g.add(pan); this.pan = pan;
  }
  aggiorna(st, dt, v) { // st: stato interpolato
    this.g.position.set(...st.pos); this.g.quaternion.set(...st.quat);
    const S = this.P.sospensione; this.ruote.forEach((r, i) => { const o = v.ruote[i], y = S.attacco - st.lung[i]; r.p.position.set(o.x, y, o.z); r.p.rotation.set(0, st.sterzi[i], 0); r.m.rotation.x = st.angoli[i] * r.lato; });
    this.volante.rotation.z = st.sterzo * 5.2 * 1;
    this.aghi[0].rotation.z = -(2.4 + Math.min(220, v.kmh) / 220 * 4.48); this.aghi[1].rotation.z = -(2.4 + Math.min(7000, v.giri) / 7000 * 4.48);
    // si impolvera correndo sullo sterrato
    let sp = 0; for (const o of v.ruote) if (o.aTerra) sp += (o.sup[1] * .7 + o.sup[2] + o.sup[3] * .3) / 4; this.polvere = Math.min(.92, this.polvere + sp * Math.min(1, v.kmh / 60) * dt * .006); this.matC.u.uPolvere.value = this.polvere; this.matR.u.uPolvere.value = Math.min(.95, this.polvere * .8 + .3);
    const f = v.marcia > 0 ? v.freno : 0; this.matC.u.uStop.value += ((f > .03 ? 1 : .015) - this.matC.u.uStop.value) * Math.min(1, dt * 18); this.matC.u.uFari.value = .015;
    U.uAutoPos.value.copy(this.g.position); U.uAutoX.value.set(1, 0, 0).applyQuaternion(this.g.quaternion); U.uAutoZ.value.set(0, 0, 1).applyQuaternion(this.g.quaternion);
  }
}
