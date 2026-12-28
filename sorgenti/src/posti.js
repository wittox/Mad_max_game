// I posti da scoprire: costruzioni, mezzi parcheggiati, colonne di fumo che li segnalano, e i relitti lungo le strade.
import * as T from 'three';
import { U, ATMOSFERA, vesti } from './luce.js';
import { SOLE } from './terreno.js';
import { LIV, specchia } from './fisica.js';
import { ruoteSolide } from './piedi.js';
import { materialeLamiera, geo, creaFiamme, creaAloni, MezzoGrafica } from './mezzo_grafica.js';
import { LUOGHI, OGGETTI } from './luoghi/tutti.js';
import { mezzo } from './mezzi/tutti.js';
import { caso } from './rumore.js';
import { scegliVersione, ombraLeggera, nitido } from './leggero.js';

const giro = (rot, x, z) => { const c = Math.cos(rot), s = Math.sin(rot); return [x * c + z * s, z * c - x * s]; };
const SOTTILI = new Set(['totem', 'cartello', 'traliccio', 'lampione', 'lampione_rotto', 'semaforo', 'soccorso', 'cartellone', 'bibite', 'pompa', 'falo']), VEDI = { cartellone: 950, lampione: 620, lampione_rotto: 420, semaforo: 420, bibite: 420, officina: 600, falo: 600, utilitaria: 420, pattuglia: 420, campagna: 420, coupe: 420, guardrail: 380, barriera: 320, soccorso: 320, pompa: 320, traliccio: 950, serbatoio: 950, autobus: 700, container: 600, rampa: 550, relitto: 420, furgone: 450, totem: 380, cartello: 320, copertoni: 320 };

/** Ombre lunghe di costruzioni, relitti e massi, disegnate una volta per tutte sul terreno: servono dove non arriva l'ombra precisa attorno all'auto. */
export function stampaOmbre(t, cose) {
  const N = t.N, PS = t.passo, M = t.meta, o = new Uint8Array(N * N).fill(255), [sx, sy, sz] = SOLE, L = t.liscio, alt = (x, z) => { const i = Math.max(0, Math.min(N - 1, Math.round((x + M) / PS))), j = Math.max(0, Math.min(N - 1, Math.round((z + M) / PS))); return L[j * N + i]; };
  for (const { g, x, y, z, rot, scala = 1 } of cose) {
    const n = g.p.length / 3, X = new Float32Array(n), Z = new Float32Array(n), c = Math.cos(rot) * scala, s = Math.sin(rot) * scala; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) { const a = g.p[i * 3], b = g.p[i * 3 + 1] * scala, d = g.p[i * 3 + 2], wx = x + a * c + d * s, wz = z + d * c - a * s, wy = y + b; let u = wx, v = wz, k = 0; for (let q = 0; q < 3; q++) { k = Math.max(0, (wy - alt(u, v)) / sy); u = wx - sx * k; v = wz - sz * k; } X[i] = (u + M) / PS; Z[i] = (v + M) / PS; if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; if (Z[i] < z0) z0 = Z[i]; if (Z[i] > z1) z1 = Z[i]; }
    x0 = Math.max(1, Math.floor(x0) - 1); z0 = Math.max(1, Math.floor(z0) - 1); const w = Math.min(N - 2, Math.ceil(x1) + 1) - x0 + 1, h = Math.min(N - 2, Math.ceil(z1) + 1) - z0 + 1; if (w < 2 || h < 2) continue; const m = new Uint8Array(w * h * 4), W = w * 2, H = h * 2;
    for (let q = 0; q < (g.pieno ?? g.i.length); q += 3) { const a = g.i[q], b = g.i[q + 1], d = g.i[q + 2], ax = (X[a] - x0 + .5) * 2, az = (Z[a] - z0 + .5) * 2, bx = (X[b] - X[a]) * 2, bz = (Z[b] - Z[a]) * 2, dx = (X[d] - X[a]) * 2, dz = (Z[d] - Z[a]) * 2, k = Math.min(400, Math.ceil(Math.max(Math.hypot(bx, bz), Math.hypot(dx, dz), Math.hypot(bx - dx, bz - dz)) * 1.2)) || 1; for (let i = 0; i <= k; i++) for (let j = 0; i + j <= k; j++) { const u = (ax + (bx * i + dx * j) / k) | 0, v = (az + (bz * i + dz * j) / k) | 0; if (u >= 0 && v >= 0 && u < W && v < H) m[v * W + u] = 1; } }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = j * 2 * W + i * 2, k = m[p] + m[p + 1] + m[p + W] + m[p + W + 1]; if (k) { const id = (z0 + j) * N + x0 + i; o[id] = Math.min(o[id], 255 - k * 60); } }
  }
  const l = Math.hypot(sx, sz), ux = -sx / l, uz = -sz / l; // massi: un'ellisse allungata dalla parte opposta al sole
  for (const r of t.rocce) { if (r.g < .8) continue; const lu = r.g * r.schiaccia * 1.25 * l / sy, x0 = Math.floor((Math.min(r.x, r.x + ux * lu) - r.g + M) / PS) - 1, x1 = Math.ceil((Math.max(r.x, r.x + ux * lu) + r.g + M) / PS) + 1, z0 = Math.floor((Math.min(r.z, r.z + uz * lu) - r.g + M) / PS) - 1, z1 = Math.ceil((Math.max(r.z, r.z + uz * lu) + r.g + M) / PS) + 1; for (let j = Math.max(0, z0); j <= Math.min(N - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(N - 1, x1); i++) { const a = i * PS - M - r.x, b = j * PS - M - r.z, q = Math.max(0, Math.min(1, (a * ux + b * uz) / lu)), d = Math.hypot(a - ux * lu * q, b - uz * lu * q), k = Math.max(0, Math.min(1, (r.g * (1 - q * .45) - d) / PS + .5)); if (k > 0) { const id = j * N + i; o[id] = Math.min(o[id], 255 - k * 225); } } }
  return o;
}

/** Il materiale dei luoghi, più l'ombra del terreno calcolata in altezza (la cima di una torre resta al sole anche se la base è in ombra) e, per gli oggetti ripetuti, un colore per copia. */
function materiale(tex, copie) {
  const m = materialeLamiera(tex, 'luogo'), prima = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    prima(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${copie ? 'attribute vec4 aIst;' : 'attribute float aBuio;'} varying float vSole;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n{ vec4 w = vec4(transformed, 1.); ${copie ? 'w = instanceMatrix * w; vC *= mix(vec3(1.), aIst.rgb, step(aMat.w, .1)); vL.xz += instanceMatrix[3].xz * .37; if (aMat.w > 1.6) vM.z = fract(aMat.z + dot(instanceMatrix[3].xz, vec2(.137, .291)));' : ''} vSole = smoothstep(-.75, .05, (modelMatrix * w).y - ${copie ? 'aIst.w' : 'aBuio'}); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSole;').replace('#include <lights_fragment_begin>', () => T.ShaderChunk.lights_fragment_begin.replace('ombraMondo()', 'vSole'));
  };
  m.customProgramCacheKey = () => copie ? 'oggetti' : 'posti'; return m;
}

const PER = 26; // sbuffi per colonna: salgono tanto più in fretta quanto più sono larghi, così si toccano sempre e non sembrano palline in fila
function creaFumi(posti, tex) { // fumo rosso da segnalazione: si vede da un chilometro e mezzo
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const O = [], K = []; posti.forEach((p, k) => { for (let i = 0; i < PER; i++) { O.push(p.fx, p.fy, p.fz, i / PER); K.push(k); } });
  g.setAttribute('aO', new T.InstancedBufferAttribute(new Float32Array(O), 4)); g.setAttribute('aK', new T.InstancedBufferAttribute(new Float32Array(K), 1)); g.instanceCount = K.length; const acc = Array.from({ length: 8 }, () => 0);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, uT: { value: tex }, uAcc: { value: acc } },
    vertexShader: `attribute vec4 aO; attribute float aK; uniform float uTempo, uAcc[8]; varying vec2 vU, vQ; varying float vA, vRot, vT; varying vec3 vMondo;
      void main(){ float t = fract(aO.w + uTempo * .021), k = aO.w * 97.; float r = 1.15 * exp(t * 2.65), h = (r - 1.15) * 6.9, lon = smoothstep(350., 1300., length((aO.xyz - cameraPosition).xz)); r *= 1. + lon * .9; vec3 p = aO.xyz + vec3(0., h, 0.) + vec3(1.1, 0., -.6) * pow(h / 105., 1.35) * 40. + vec3(sin(k), 0., cos(k * 1.7)) * r * .34;
        vec4 c = viewMatrix * vec4(p, 1.); float d = -c.z, a = k + uTempo * .05 * sin(k * 3.), s = sin(a), o = cos(a); vRot = a; vQ = position.xy; c.xy += mat2(o, s, -s, o) * position.xy * r; float ti = floor(mod(k, 4.));
        vU = (position.xy * .5 + .5) * .5 + vec2(mod(ti, 2.), floor(ti * .5)) * .5; vT = t; vA = uAcc[int(aK + .5)] * min(1., t * 9.) * pow(1. - t, .7) * smoothstep(6., 45., d); vMondo = transpose(mat3(viewMatrix)) * c.xyz; gl_Position = vA < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vU, vQ; varying float vA, vRot, vT; varying vec3 vMondo; uniform sampler2D uT; ${ATMOSFERA}
      void main(){ vec2 u = vec2(vU.x / 3., vU.y); float a = texture2D(uT, u + vec2(2. / 3., 0.)).r; a = smoothstep(.02, .8, a) * (1. - smoothstep(.25, 1., length(vQ))) * vA * .72; if (a < .004) discard;
        float R = texture2D(uT, u).r, A = texture2D(uT, u + vec2(1. / 3., 0.)).r; vec3 L = (viewMatrix * vec4(uSole, 0.)).xyz; float s = sin(-vRot), k = cos(-vRot); L.xy = mat2(k, s, -s, k) * L.xy; float l = (L.x > 0. ? R : 1. - R) * abs(L.x) + (L.y > 0. ? A : 1. - A) * abs(L.y); l /= abs(L.x) + abs(L.y) + .001;
        vec3 c = mix(vec3(.62, .035, .018), vec3(.42, .075, .055), vT) * (mix(vec3(2.4, 1.65, 1.1), vec3(.20, .25, .40), uNotte) * l + mix(vec3(.42, .38, .37), vec3(.05, .05, .07) + vec3(2.6, .5, .3) * exp(-vT * 5.), uNotte)); float dd = length(vMondo), f = 1. - exp(-dd * uFoschia * .20); c = mix(c, aria(vMondo), f); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 28; o.userData.acc = acc; return o;
}

export class Posti {
  /** G: { luoghi, oggetti } forme già calcolate; ao: ombre di contatto per nome; trovati: Set dei mezzi già presi */
  constructor({ terreno, scena, fisica, tex, squadra, G, ao, trovati, prepara }) {
    this.prepara = prepara; this.t = terreno; this.scena = scena; this.tex = tex; this.sq = squadra; this.fis = fisica; this.ao = ao; this.trovati = trovati; this.cose = []; const q = new T.Quaternion(), su = new T.Vector3(0, 1, 0);
    // le luci di posti e oggetti si disegnano tutte insieme, con una chiamata sola
    this.fuochi = []; const accesi = [], luci = [], vL = new T.Vector3(), porta = (L, m, copia) => { const W = p => vL.set(...p).applyMatrix4(m).toArray(), q = copia ? m.elements[12] * .137 + m.elements[14] * .291 : 0; // ogni copia trema per conto suo, e il suo alone con lei (stesso conto nel materiale)
      for (const l of L || []) luci.push({ ...l, a: W(l.a), b: W(l.b), n: l.n && vL.set(...l.n).transformDirection(m).toArray(), fase: (((l.fase || 0) + q) % 1 + 1) % 1 }); }, arde = (def, m) => { for (const q of def.fuochi || []) { const P = vL.set(...q.p).applyMatrix4(m).toArray(); this.fuochi.push([...P, q.r, q.notte ? 1 : 0]); accesi.push({ p: P, d: [0, 1, 0], r: q.r, l: q.l, quando: 'gas', notte: q.notte }); } };
    // luoghi
    const mL = materiale(tex, false); this.luoghi = []; this.lista = [];
    for (const p of terreno.posti) {
      const def = LUOGHI[p.id], f = def && G.luoghi[p.id], m = mezzo(p.mezzo); let gr = null;
      if (f) {
        const o = geo(f, this.ombraDi(p.id, f)), n = f.p.length / 3, B = new Float32Array(n), b = p.buio; for (let i = 0; i < n; i++) { const [dx, dz] = giro(p.rot, f.p[i * 3], f.p[i * 3 + 2]), u = Math.max(0, Math.min(b.n - 1, Math.round((p.x + dx - b.x) / b.passo))), v = Math.max(0, Math.min(b.n - 1, Math.round((p.z + dz - b.z) / b.passo))); B[i] = b.A[v * b.n + u]; } o.setAttribute('aBuio', new T.BufferAttribute(B, 1));
        gr = new T.Group(); gr.position.set(p.x, p.y, p.z); gr.rotation.y = p.rot; const w = new T.Mesh(o, mL); w.castShadow = w.receiveShadow = true; ombraLeggera(w); gr.add(w); gr.updateMatrixWorld(true); porta(f.luci, gr.matrixWorld, false); arde(def, gr.matrixWorld); scena.add(gr); this.cose.push({ g: f, x: p.x, y: p.y, z: p.z, rot: p.rot });
        if (fisica && def.gusci && def.gusci.length) { q.setFromAxisAngle(su, p.rot); fisica.creaFisso(def.gusci, p.x, p.y, p.z, [q.x, q.y, q.z, q.w]); if (def.sponde) fisica.creaFisso(def.sponde, p.x, p.y, p.z, [q.x, q.y, q.z, q.w], .3, LIV.PALO); } // le ringhiere: fermano chi cammina, non le ruote e non la telecamera
      }
      else { const g = new T.Mesh(new T.BoxGeometry(5, 14, 5), vesti(new T.MeshStandardMaterial({ color: 0x5a3a28, roughness: 1 }), null, 'segnaposto')); g.position.set(p.x + 12, p.y + 7, p.z); g.castShadow = true; scena.add(g); gr = g; } // segnaposto: solo finché il modello del posto non c'è
      this.luoghi.push({ g: gr, x: p.x, z: p.z, r: p.raggio, forma: f && gr.children[0].geometry });
      if (!m) continue; const L = m.P.gusci ? Math.max(...m.P.gusci.flat().map(v => Math.abs(v[2]))) : 2.4, s = (def && def.segnale) || [p.raggio * .42, 0, -p.raggio * .30], [fx, fz] = giro(p.rot, s[0], s[2]);
      this.lista.push({ ...p, def: m, raggioPresa: L + 4.2, fx: p.x + fx, fy: terreno.altezza(p.x + fx, p.z + fz) + s[1], fz: p.z + fz, gr });
    }
    if (this.lista.length) { this.fumi = creaFumi(this.lista, tex.sbuffi); scena.add(this.fumi); this.lista.forEach((p, k) => { this.fumi.userData.acc[k] = trovati.has(p.mezzo) ? 0 : 1; }); }
    // oggetti ripetuti
    const mO = materiale(tex, true), r = caso(515), e = new T.Euler(), pos = new T.Vector3(), sc = new T.Vector3(), TINTE = [[1, 1, 1], [1.2, .95, .85], [.8, .95, 1.05], [1.1, 1.05, .9], [.75, .72, .7], [.85, 1, .85]], CAMBIA = new Set(['container', 'copertoni', 'rampa', 'serbatoio']); this.gruppi = [];
    for (const nome in OGGETTI) {
      const def = OGGETTI[nome], f = G.oggetti[nome], L = terreno.oggetti.filter(o => o.tipo === nome); if (!f || !L.length) continue; const g = geo(f, this.ombraDi('ogg_' + nome, f)), I = new T.InstancedMesh(g, mO, L.length), D = new Float32Array(L.length * 4), aI = new T.InstancedBufferAttribute(D, 4); aI.setUsage(T.DynamicDrawUsage); g.setAttribute('aIst', aI); I.count = 0; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; scena.add(I); const vicini = { n: 0 }; ombraLeggera(I, () => vicini.n);
      const gB = geo(f, null), J = new T.InstancedMesh(gB, mO, L.length), aJ = new T.InstancedBufferAttribute(new Float32Array(L.length * 4), 4); for (const k in g.attributes) gB.setAttribute(k, g.attributes[k]); gB.setIndex(g.index); aJ.setUsage(T.DynamicDrawUsage); gB.setAttribute('aIst', aJ); J.count = 0; J.receiveShadow = true; J.frustumCulled = false; scena.add(J); // quelli lontani: stessi vertici, forma più semplice, niente ombra
      const V = L.map((o, i) => { const n = SOTTILI.has(nome) || nome === 'serbatoio' ? [0, 1, 0] : terreno.normale(o.x, o.z); const rot = o.rot; q.setFromUnitVectors(su, pos.set(n[0], n[1], n[2])).multiply(new T.Quaternion().setFromAxisAngle(su, rot)); const s = o.scala || 1, y = o.y; const m = new T.Matrix4().compose(pos.set(o.x, y, o.z), q, sc.set(s, s, s)); this.cose.push({ g: f, x: o.x, y, z: o.z, rot, scala: s }); if (fisica && def.gusci && def.gusci.length) fisica.creaFisso(def.gusci, o.x, y, o.z, [q.x, q.y, q.z, q.w], .6, SOTTILI.has(nome) ? LIV.PALO : LIV.ROCCIA); return { m, x: o.x, z: o.z, c: [...(CAMBIA.has(nome) ? TINTE[(r() * TINTE.length) | 0].map(v => v * (.85 + r() * .3)) : Array(3).fill(.82 + r() * .3)), o.buio ?? -1e3] }; });
      V.forEach(o => { porta(f.luci, o.m, true); arde(def, o.m); });
      this.gruppi.push({ I, aI, J, aJ, vicini, V, raggio: VEDI[nome] || 400 });
    }
    // chi ha notte: true arde solo al buio: il combustibile è un tesoro
    this.diNotte = []; for (const buio of [false, true]) { const A = luci.filter(l => !!l.notte === buio), F = accesi.filter(l => !!l.notte === buio), O = []; if (A.length) O.push(creaAloni(A)); if (F.length) { const fi = creaFiamme(F); fi.userData.uF.set(0, 1, 0); O.push(fi); } for (const o of O) { scena.add(o); if (buio) { o.visible = !!U.uNotte.value; this.diNotte.push(o); } } } void e;
  }
  ombraDi(nome, f) { const a = this.ao[nome]; if (a && a.length !== f.p.length / 3) { console.warn('ombre di contatto da rifare:', nome); return null; } return a || null; }
  /** Il mezzo parcheggiato si costruisce quando ci si avvicina: i conti li fa la squadra, qui resta solo il montaggio. */
  async parcheggia(p) {
    p.inCorso = true; if (this.prepara) this.prepara(p.mezzo); try { if (!p.def._g) p.def._g = await this.sq.fai('mezzo', p.def.id); if (this.trovati.has(p.mezzo) && !p.libero) return; const m = p.graf = new MezzoGrafica(p.def, this.tex, this.ao[p.def.id] || null, this.scena); m.g.position.set(p.x, this.t.altezza(p.x, p.z), p.z); m.g.rotation.set(0, p.rot, p.def.moto ? -p.def.P.moto.posa * Math.PI / 180 : 0, 'YXZ'); m.matC.u.uPolvere.value = .62; m.matR.u.uPolvere.value = .75; m.matC.u.uFari.value = 0; if (this.fis && p.def.P.gusci) { const s = Math.sin(p.rot / 2), k = Math.cos(p.rot / 2); const q = [m.g.position.x, m.g.position.y, m.g.position.z, [0, s, 0, k]]; p.corpo = this.fis.creaFisso(p.def.P.gusci.map(specchia), ...q); p.gomme = this.fis.creaFisso(ruoteSolide(p.def.P), ...q, .6, LIV.INGOMBRO); } /* chi arriva a piedi non ci passa attraverso */ } catch (e) { console.warn('mezzo non costruito:', p.mezzo, e); p.guasto = true; }
  }
  /** Ombra scura sotto la pancia del mezzo parcheggiato più vicino: senza, in ombra sembra appeso in aria */
  poggia(x, z) { let m = 1e9, q = null; for (const p of this.lista) if (p.graf) { const d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; q = p; } } if (q === this.appoggiato) return; this.appoggiato = q; if (!q) { U.uFermoPos.value.set(0, -9999, 0); return; } const c = Math.cos(q.rot), s = Math.sin(q.rot), o = q.def.ombra || [.62, 2]; U.uFermoPos.value.copy(q.graf.g.position); U.uFermoX.value.set(c, 0, -s); U.uFermoZ.value.set(s, 0, c); U.uFermoM.value.set(o[0], o[1], o[2] ?? .62, o[3] ?? .82); }
  /** I fuochi a meno di 4,5 m uno dall'altro fanno una luce sola. Chi aggiunge o toglie fuochi mette vicini = null */
  raduna() {
    const G = []; for (const [x, y, z, r] of [...this.fuochi].sort((a, b) => b[3] - a[3])) {
      const w = 3 + Math.min(r, .6) * 26 + Math.max(0, r - .6) * 9, q = G.find(q => Math.hypot(q.x - x, q.y - y, q.z - z) < 4.5); if (q) { const n = q.w + w; q.x += (x - q.x) * w / n; q.y += (y - q.y) * w / n; q.z += (z - q.z) * w / n; q.w = Math.min(q.max * 1.5, q.w + w * .5); continue; }
      const R = 33 + 52 * Math.max(0, Math.min(1, (r - .6) / .65)) + Math.max(0, r - 1.25) * 34; G.push({ x, y, z, w, max: w, R });
    }
    this.radunati = G; this.vicini = []; for (const s of this.accesi ||= Array.from({ length: 4 }, () => ({ f: null, k: 0 }))) if (s.f) s.f = G.find(q => Math.hypot(q.x - s.f.x, q.y - s.f.y, q.z - s.f.z) < 3) || null;
  }
  /** Di notte: i quattro fuochi che contano di più (forza diviso distanza) fanno luce attorno. Chi entra e chi esce sfuma in mezzo secondo, senza scatti */
  rischiara(x, z, dt, tick) {
    if (!this.vicini) this.raduna(); const A = this.accesi, subito = !this.eraNotte; this.eraNotte = true;
    if (tick % 10 === 0 || !this.vicini.length) { const L = []; for (const f of this.radunati) { const d = Math.hypot(f.x - x, f.z - z); if (d < 190 + f.R) L.push([f.w * f.R / Math.max(9, d) * (A.some(s => s.f === f) ? 1.25 : 1), f]); } this.vicini = L.sort((a, b) => b[0] - a[0]).slice(0, 4).map(l => l[1]); }
    const t = U.uTempo.value, R = U.uFuochiR.value; A.forEach((s, i) => {
      if (s.f && !this.vicini.includes(s.f) && (s.k = Math.max(0, s.k - dt * 2)) === 0) s.f = null; if (!s.f) { s.f = this.vicini.find(f => !A.some(q => q.f === f)) || null; s.k = subito ? 1 : 0; } else if (this.vicini.includes(s.f)) s.k = Math.min(1, s.k + dt * 2);
      const u = U.uFuochi.value[i], f = s.f; if (!f) { u.w = 0; return; } u.set(f.x, f.y + .5, f.z, f.w * s.k * (.86 + .09 * Math.sin(t * 11.3 + i * 2.1) + .07 * Math.sin(t * 23.7 + i))); R.setComponent(i, f.R * f.R);
    });
  }
  /** Quanto dettaglio serve: lo decide la grandezza sullo schermo. Vale per luoghi, oggetti e per tutti i mezzi montati */
  alleggerisci(cam, dett, tick) {
    const K = this.K = nitido(cam.fov, U.uInv.value.y > 0 ? 1 / U.uInv.value.y : innerHeight, dett); for (const m of MezzoGrafica.vivi) m.leggero(cam, K, dett < .6 && m.g.position.distanceToSquared(U.uAutoPos.value) > .01 ? 2.4 : 1);
    if (tick % 6 === 0) for (const l of this.luoghi) if (l.forma) scegliVersione(l.forma, Math.max(0, Math.hypot(l.x - cam.position.x, l.z - cam.position.z) - l.r) / K);
  }
  /** Qualcuno ci sale: il modello passa a chi guida, il blocco solido sparisce */
  prendi(p) { const g = p.graf; p.graf = null; p.libero = false; this.sgombera(p); return g; }
  sgombera(p) { for (const k of ['corpo', 'gomme']) if (p[k]) { this.fis.togli(p[k]); p[k] = null; } }
  /** Troppo lontano: si smonta per non tenere in memoria i pezzi, e si rimonta quando si torna */
  riponi(p) { this.sgombera(p); p.graf.elimina(); p.graf = null; p.inCorso = false; }
  togli(p) { this.sgombera(p); p.libero = false; if (p.graf) { p.graf.elimina(); p.graf = null; } const k = this.lista.indexOf(p); if (this.fumi) this.fumi.userData.acc[k] = Math.min(this.fumi.userData.acc[k], .999); }
  /** -> il posto del mezzo appena raggiunto, oppure null */
  aggiorna(dt, x, z, cam, dett, tick) {
    let preso = null;
    this.lista.forEach((p, k) => {
      const d = Math.hypot(p.x - x, p.z - z), t = this.trovati.has(p.mezzo); if (t) { const a = this.fumi.userData.acc; a[k] = Math.max(0, a[k] - dt * .25); if (!p.libero) { if (p.graf) this.togli(p); return; } if (p.graf) { if (d > 480) this.riponi(p); else p.graf.g.visible = d < 235 * dett; } else if (d < 430 && !p.inCorso) this.parcheggia(p); return; } // libero: trovato a piedi, resta lì finché non ci si sale
      if (d < 430 && !p.inCorso && !p.guasto) this.parcheggia(p); if (p.graf) p.graf.g.visible = d < 235 * dett; if (d < p.raggioPresa) preso = p; // più lontano di così sarebbe un puntino
    });
    if (tick % 15 === 0) for (const l of this.luoghi) l.g.visible = Math.hypot(l.x - cam.position.x, l.z - cam.position.z) < 1900; // oltre, la foschia lo nasconde
    this.poggia(x, z); const N = !!U.uNotte.value; for (const o of this.diNotte) o.visible = N; if (N) this.rischiara(x, z, dt, tick); else this.eraNotte = false; this.alleggerisci(cam, dett, tick);
    if (tick % 6 === 0) { const d = cam.getWorldDirection(this._d || (this._d = new T.Vector3())), lato = Math.cos(Math.min(1.5, Math.atan(Math.tan(cam.fov * .00873) * cam.aspect) + .35)); const fino = U.uOmbraDa.value * 2 + 14, D1 = Math.max(fino, this.K * .25); for (const { I, aI, J, aJ, vicini, V, raggio } of this.gruppi) { let n = 0, m = 0, v = 0, mI = 1e9, mJ = 1e9; for (const o of V) { const a = o.x - cam.position.x, b = o.z - cam.position.z, q = Math.hypot(a, b); if (q > raggio * dett || (q > 70 && a * d.x + b * d.z < q * lato)) continue; if (q > D1) { if (q < mJ) mJ = q; J.setMatrixAt(m, o.m); aJ.setXYZW(m++, ...o.c); continue; } if (q < mI) mI = q; if (q < fino) { if (v < n) { I.instanceMatrix.copyAt(n, I.instanceMatrix, v); aI.copyAt(n, aI, v); } I.setMatrixAt(v, o.m); aI.setXYZW(v++, ...o.c); n++; } else { I.setMatrixAt(n, o.m); aI.setXYZW(n++, ...o.c); } }
      vicini.n = v; for (const [M, A, k, d] of [[I, aI, n, mI], [J, aJ, m, mJ]]) { M.count = k; M.visible = k > 0; if (k) { M.instanceMatrix.needsUpdate = A.needsUpdate = true; scegliVersione(M.geometry, Math.max(0, d - 3) / this.K); } } } }
    return preso;
  }
}
