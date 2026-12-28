// Quello che un livello mette nel mondo: la colonna di fumo sul prossimo punto, le porte, le cose da prendere, i bracieri, i bidoni, e gli altri mezzi con la loro voce.
import * as T from 'three';
import { U, ATMOSFERA } from '../luce.js';
import { materialeLamiera, geo, creaFiamme, MezzoGrafica } from '../mezzo_grafica.js';
import { Modello } from '../attrezzi.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), K = Math.random;

const PER = 44;
/** Una colonna di fumo da segnalazione, verde: il rosso è già dei mezzi da trovare. Si sposta con o.position e cambia forza con o.userData.acc */
function creaFumo(tex) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aO', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: PER }, (_, i) => i / PER)), 1)); g.instanceCount = PER;
  const acc = { value: 0 }, dove = { value: new T.Vector3() }, m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...U, uT: { value: tex }, uAcc: acc, uDove: dove },
    vertexShader: `attribute float aO; uniform float uTempo, uAcc; uniform vec3 uDove; varying vec2 vU, vQ; varying float vA, vRot, vT; varying vec3 vMondo;
      void main(){ float t = fract(aO + uTempo * .045), k = aO * 97., lon = smoothstep(150., 900., length((uDove - cameraPosition).xz)); float r = (.95 + t * 3.7) * (1. + lon * 1.6), h = 46. * t * (.42 + .58 * t) * (1. + lon * .5); vec3 p = uDove + vec3(0., h, 0.) + vec3(1.1, 0., -.6) * t * t * 11. + vec3(sin(k), 0., cos(k * 1.7)) * r * .30;
        vec4 c = viewMatrix * vec4(p, 1.); float d = -c.z, a = k + uTempo * .07 * sin(k * 3.), s = sin(a), o = cos(a); vRot = a; vQ = position.xy; c.xy += mat2(o, s, -s, o) * position.xy * r; float ti = floor(mod(k, 4.));
        vU = (position.xy * .5 + .5) * .5 + vec2(mod(ti, 2.), floor(ti * .5)) * .5; vT = t; vA = uAcc * min(1., t * 14.) * pow(1. - t, .6) * smoothstep(3., 16., d); vMondo = transpose(mat3(viewMatrix)) * c.xyz; gl_Position = vA < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vU, vQ; varying float vA, vRot, vT; varying vec3 vMondo; uniform sampler2D uT; ${ATMOSFERA}
      void main(){ vec2 u = vec2(vU.x / 3., vU.y); float a = texture2D(uT, u + vec2(2. / 3., 0.)).r; a = smoothstep(.02, .75, a) * (1. - smoothstep(.25, 1., length(vQ))) * vA * .74; if (a < .004) discard;
        float R = texture2D(uT, u).r, A = texture2D(uT, u + vec2(1. / 3., 0.)).r; vec3 L = (viewMatrix * vec4(uSole, 0.)).xyz; float s = sin(-vRot), k = cos(-vRot); L.xy = mat2(k, s, -s, k) * L.xy; float l = (L.x > 0. ? R : 1. - R) * abs(L.x) + (L.y > 0. ? A : 1. - A) * abs(L.y); l /= abs(L.x) + abs(L.y) + .001;
        vec3 c = mix(vec3(.05, .36, .13), vec3(.12, .34, .20), vT) * (mix(vec3(2.1, 1.75, 1.35), vec3(.22, .28, .42), uNotte) * l + mix(vec3(.40, .42, .44), vec3(.06, .08, .09) + vec3(.35, 1.1, .45) * exp(-vT * 4.), uNotte)); float dd = length(vMondo), f = 1. - exp(-dd * uFoschia * .16); c = mix(c, aria(vMondo), f); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 28; o.userData = { acc, dove: dove.value }; return o;
}

/** Palo di ferro storto con un drappo che si vede da lontano. col: il colore dello straccio */
const palo = (s, col) => { const M = new Modello(); M.ferro(.9, [.17, .12, .09], .7).tubo([[0, -.6, 0], [.03 * s, 1.4, .02], [-.02 * s, 3.7, 0]], .045, 7); M.ferro(.6, [.26, .24, .21]).tubo([[0, 3.35, 0], [-.55 * s, 3.42, .02], [-1.25 * s, 3.34, 0]], .022, 5); M.stoffa(col, .95);
  M.griglia((i, j) => { const u = i / 8, v = j / 6, sf = v > .82 ? .10 * Math.sin(i * 2.7 + s) : 0; return [-(.06 + u * 1.12) * s, 3.36 - v * (1.35 + sf * 3 + .12 * Math.sin(u * 7)), .06 * Math.sin(u * 9 + v * 3) * (.3 + v)]; }, 8, 6); M.griglia((i, j) => { const u = 1 - i / 8, v = j / 6, sf = v > .82 ? .10 * Math.sin((8 - i) * 2.7 + s) : 0; return [-(.06 + u * 1.12) * s, 3.36 - v * (1.35 + sf * 3 + .12 * Math.sin(u * 7)), .06 * Math.sin(u * 9 + v * 3) * (.3 + v) - .012]; }, 8, 6); return M.fine(); };
/** Una tanica appoggiata su un bancale, con un'asta e uno straccio chiaro: deve saltare all'occhio fra i sassi */
const tanica = () => { const M = new Modello(); M.osso([.34, .25, .15], .9); for (const x of [-.34, 0, .34]) M.scatola([x, .10, 0], [.05, .06, .42], .01); for (let k = 0; k < 5; k++) M.scatola([0, .175, -.36 + k * .18], [.44, .014, .07], .006); M.tanica([-.13, .39, .02], null, [.42, .05, .02]); M.tanica([.16, .39, -.05], null, [.46, .30, .05]); M.ferro(.9, [.17, .12, .09], .7).tubo([[.40, 0, -.36], [.42, 1.2, -.36], [.38, 2.5, -.34]], .02, 6); M.stoffa([.62, .52, .34], .95); for (const z of [0, .01]) M.griglia((i, j) => { const u = z ? 1 - i / 6 : i / 6, v = j / 4; return [.38 - u * .85, 2.46 - v * .5 * (1 - u * .35) - u * .12, -.34 + .05 * Math.sin(u * 7 + v) + z]; }, 6, 4); return M.fine(); };

/** Il trespolo di un bersaglio: quattro gambe di ferro storte, una traversa e un pezzo di lamiera sopra, dove sta il bidone; uno straccio chiaro lo fa vedere da lontano */
const trespolo = h => { const M = new Modello(); M.ferro(.9, [.17, .12, .09], .7); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) M.tubo([[x * (.30 + h * .10), -.4, z * (.30 + h * .10)], [x * .27, h * .5, z * .29], [x * .22, h - .03, z * .22]], .032, 6); for (const s of [1, -1]) M.tubo([[-.27 * s, h * .36, .29 * s], [.26 * s, h * .62, .28 * s]], .018, 5); M.ferro(.6, [.26, .24, .21]); M.scatola([0, h - .02, 0], [.33, .022, .33], .008);
  M.stoffa([.70, .58, .36], .95); for (const l of [0, .012]) M.griglia((i, j) => { const u = l ? 1 - i / 6 : i / 6, v = j / 4; return [-.32 + u * .64, h - .02 - v * (.42 + .06 * Math.sin(u * 9)), .345 + l + .03 * Math.sin(u * 8 + v * 2) * v]; }, 6, 4); return M.fine(); };

/** Il motore di un altro mezzo, sentito da fuori: due campioni soli, piano e con la distanza */
class Voce {
  constructor(suono, S) { this.s = suono; const c = suono.c, t = c.currentTime + .05; if (!suono.anello || !S || !suono.fuori) { this.muta = true; return; } this.R = [1300, 3000]; this.A = ['gas1', 'gas3'].map(k => suono.anello(suono.buffer(S[k]), suono.fuori, 1, t, K() * .3)); }
  aggiorna(v, d, muto) { if (this.muta) return; const t = this.s.c.currentTime, g = muto ? 0 : .5 * Math.pow(Math.max(0, 1 - d / 170), 2.2) * (.45 + .55 * v.gasEff), x = lim((v.giri - 1400) / 2200, 0, 1); this.A.forEach((a, i) => { a.g.setTargetAtTime(g * (i ? x : 1 - x), t, .06); a.r.setTargetAtTime(lim(v.giri / this.R[i], .45, 2), t, .05); }); }
  via() { if (this.muta) return; for (const a of this.A) { a.g.setTargetAtTime(0, this.s.c.currentTime, .05); a.s.stop(this.s.c.currentTime + .4); } }
}
const TINTE = [[.55, .16, .07], [.10, .13, .15], [.46, .36, .16]];
/** Lo stesso mezzo di chi gioca, con un'altra mano di vernice */
function tinto(def, k) { const G = def._g, c = G.corpo.c.slice(), m = G.corpo.m, q = TINTE[k % 3]; for (let i = 0, j = 0; j < c.length; i += 4, j += 3) if (m[i + 3] < .1) { const l = Math.min(1.2, (c[j] * .5 + c[j + 1] * .4 + c[j + 2] * .2) / .22 + .25); for (let e = 0; e < 3; e++) c[j + e] = c[j + e] * .25 + q[e] * l * .75; } return { ...def, _g: { ...G, corpo: { ...G.corpo, c, luci: null } } }; }

export class Segni {
  /** falo: la forma del bidone bucato delle strade (G.oggetti.falo), per i bracieri */
  constructor({ scena, tex, posti, terreno, arredo, eff, suono, ombre, falo }) { Object.assign(this, { scena, tex, posti, t: terreno, arredo, eff, suono, ombre, falo }); this.nF = posti.fuochi.length; this.luci = ''; this.fumo = creaFumo(tex.sbuffi); this.fumo.visible = false; scena.add(this.fumo); this.g = null; this.mat = null; this.forme = {}; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.v3 = new T.Vector3(); this.uno = new T.Vector3(1, 1, 1); }
  forma(n, f) { return this.forme[n] ||= geo(f()); }
  /** Le tele e i ferri di un livello nuovo. Le forme restano, si rifanno solo le copie */
  prepara(P) {
    this.via(); const g = this.g = new T.Group(); this.scena.add(g); this.P = P; const mat = this.mat ||= materialeLamiera(this.tex, false); mat.u.uPolvere.value = .45; mat.u.uFari.value = .015; this.porte = []; this.cose = []; this.fuochi = []; this.vecchio = null;
    const mesh = (f, x, y, z, rot) => { const m = new T.Mesh(f, mat); m.position.set(x, y, z); m.rotation.y = rot; m.castShadow = m.receiveShadow = true; g.add(m); return m; }, fiamma = (r, l) => { const f = creaFiamme([{ p: [0, 0, 0], d: [0, 1, 0], r, l, quando: 'gas' }]); f.userData.uF.set(0, 1, 0); g.add(f); return f; };
    P.passi.forEach((s, k) => {
      if (s.porte) s.porte.forEach((p, i) => { const rot = Math.atan2(p.tx, p.tz), o = { p, k, i, parti: [] }; if (p.stile === 'stracci') for (const l of [1, -1]) { const x = p.x + p.tz * p.largo * l, z = p.z - p.tx * p.largo * l; const m = mesh(this.forma('palo' + l, () => palo(l, l > 0 ? [.62, .10, .03] : [.70, .52, .22])), x, this.t.altezza(x, z), z, rot); m.scale.setScalar(1.3); o.parti.push(m); } else if (p.bidoni) for (const b of p.bidoni) { const f = fiamma(.34, 1.7); f.userData.b = b; f.position.set(b.x, b.y + .40, b.z); o.parti.push(f); } this.porte.push(o); });
      if (s.cose) for (const c of s.cose) this.cose.push({ c, k, m: mesh(this.forma('tanica', tanica), c.x, c.y - .03, c.z, c.x * 7 % 6) }); for (const q of this.cose) q.m.scale.setScalar(1.7);
      if (s.trespoli) for (const o of s.trespoli) mesh(this.forma('trespolo' + o.alto, () => trespolo(o.alto)), o.x, o.y, o.z, o.rot + Math.PI);
      if (s.fuochi) for (const f of s.fuochi) { const c = this.falo && !f.getto ? mesh(this.forma('bracere', () => this.soloFusto(this.falo)), f.x, f.y - .04, f.z, f.x % 3) : null, q = fiamma(.34, 1.7); q.position.set(f.x, f.y + .95, f.z); this.fuochi.push({ f, k, c, q }); }
    });
    const B = P.bidoni; if (B.length) { const a = this.arredo.bid, q = a.geometry.clone(), n = B.length; q.setAttribute('aId', new T.InstancedBufferAttribute(new Float32Array(B.map((_, i) => i * 3 + (P.liv.barriere && i % 4 ? 2 : 0))), 1)); this.bid = new T.InstancedMesh(q, a.material, n); this.bid.castShadow = this.bid.receiveShadow = true; this.bid.frustumCulled = false; g.add(this.bid); this.tB = 0; }
    for (const [k, a] of P.avv.entries()) if (a.def) { a.graf = new MezzoGrafica(tinto(a.def, k), this.tex, this.ombre[a.id] || null, this.scena); a.graf.matC.u.uPolvere.value = .6; a.A = a.B = this.foto(a.v); a.acc = 0; }
  }
  /** Del falò di strada serve solo il fusto in mezzo: il resto (cartoni, sedie) qui non c'entra */
  soloFusto(f) { const I = []; for (let i = 0; i < f.i.length; i += 3) if ([0, 1, 2].every(k => { const j = f.i[i + k] * 3; return Math.hypot(f.p[j], f.p[j + 2]) < .42 && f.p[j + 1] < 1.12; })) I.push(f.i[i], f.i[i + 1], f.i[i + 2]); return { ...f, i: new Uint32Array(I) }; }
  voce(a, S) { if (this.P && this.P.avv.includes(a)) a.voce = new Voce(this.suono, S); }
  foto(v) { return { pos: [...v.pos], quat: [...v.quat], lung: v.ruote.map(o => o.lung), angoli: v.ruote.map(o => o.angolo), sterzi: v.ruote.map(o => o.sterzo), sterzo: v.sterzoReale }; }
  /** Dopo ogni passo di fisica: dove sono gli altri, per disegnarli fra un passo e l'altro */
  passo() { if (this.P) for (const a of this.P.avv) if (a.graf) { a.A = a.B; a.B = this.foto(a.v); if (Math.hypot(a.A.pos[0] - a.B.pos[0], a.A.pos[2] - a.B.pos[2]) > 3) a.A = a.B; } }
  /** Prima di quello di chi gioca: l'ultimo che si aggiorna è quello con i fari e l'ombra sotto */
  altri(dt, t, x, z, muto) {
    if (!this.P) return; const L = (a, b) => a.map((q, i) => q + (b[i] - q) * t); for (const a of this.P.avv) { if (!a.graf) continue; const d = Math.hypot(a.v.pos[0] - x, a.v.pos[2] - z), vede = a.graf.g.visible = d < 520; if (a.voce) a.voce.aggiorna(a.v, d, muto || a.fuori); if (!vede) continue;
      const { A, B } = a, q = this.q.set(...A.quat).slerp(this.q2 ? this.q2.set(...B.quat) : (this.q2 = new T.Quaternion(...B.quat)), t); a.graf.aggiorna({ pos: L(A.pos, B.pos), quat: q.toArray(), lung: L(A.lung, B.lung), angoli: L(A.angoli, B.angoli), sterzi: L(A.sterzi, B.sterzi), sterzo: A.sterzo }, dt, a.v); a.v.scoppio = 0;
      if (d > 190) continue; const v = a.v, R = v.R, e = this.eff, ultimi = v.ruote.slice(-2); let pol = 0; for (const o of ultimi) if (o.aTerra) pol += (o.sup[1] * .8 + o.sup[2] + o.sup[4] * .5 + o.sup[3] * .2) * .5; a.acc += pol * Math.min(26, Math.max(0, v.kmh - 12) * .30) * e.q * dt; while (a.acc > 1) { a.acc--; const o = ultimi[K() * 2 | 0]; e.p.nuova(o.cx, o.cy + .1, o.cz, v.vel[0] * .2 + (K() - .5) * 1.6, .5 + K(), v.vel[2] * .2 + (K() - .5) * 1.6, { tipo: 0, vita: 1.4 + K() * 1.4, r0: .3, r1: 2 + K() * 1.6, a: .34, col: e.polveredi(o.sup), attr: 1.5, spin: K() - .5, grav: -.05 }); }
      const male = a.fuori ? 1 : a.amm.salute < .5 && a.d.umore !== 'fermo' ? .5 - a.amm.salute : 0; if (male && K() < dt * 16 * male * e.q) { const z1 = a.def.P.gusci ? 1.4 : 1.7; e.p.nuova(v.pos[0] + R[6] * z1 + R[3], v.pos[1] + R[7] * z1 + R[4], v.pos[2] + R[8] * z1 + R[5], v.vel[0] * .7, 1.6 + K(), v.vel[2] * .7, { tipo: 0, vita: 2 + K() * 1.4, r0: .25, r1: 1.7 + K(), a: .5, col: [.06, .055, .05], attr: .8, spin: K() - .5, grav: -.9 }); }
    }
  }
  /** punto: [x, z] del prossimo segno, o null */
  aggiorna(dt, t, P, punto) {
    if (!this.g) return; const o = P.ora, f = this.fumo.userData, x = P.pos[0], z = P.pos[2]; let y = 0; const viva = o.viva ? o.viva() : o.fumo !== undefined ? !o.fumo : o.vicina && o.vicina(); if (punto) { const s = `${Math.round(punto[0])},${Math.round(punto[1])}`; y = o.fuochi ? o.quota() + 1.2 : this.t.altezza(...punto) + .2; if (!viva && s !== this.vecchio) { this.vecchio = s; f.dove.set(punto[0], y, punto[1]); f.acc.value = 0; } }
    const vuole = punto && !viva ? 1 : 0; f.acc.value += lim(vuole - f.acc.value, -dt * 3, dt * 1.6); this.fumo.visible = f.acc.value > .01;
    for (const q of this.porte) { const passo = q.k === P.k, si = passo && q.i >= o.quale && q.i < o.quale + 3 || q.k > P.k && q.i === 0; for (const m of q.parti) { if (m.userData.b) { const b = m.userData.b; m.visible = si && !b.via; if (m.visible && b.corpo) { const p = b.corpo.GetPosition(); if (Math.hypot(p.GetX() - b.x, p.GetZ() - b.z) > .5) b.via = true; } } else { m.visible = si || q.p.fatta && Math.hypot(m.position.x - x, m.position.z - z) < 60; const dx = m.position.x - x, dz = m.position.z - z, d = Math.hypot(dx, dz), p = P.v ? lim(1 - (d - 1.1) / .8, 0, 1) : 0; m.userData.p = Math.max(p, (m.userData.p || 0) - dt * 1.2); if (m.userData.p > .01 && d < 6) { const a = Math.atan2(dx, dz) - m.rotation.y; m.rotation.order = 'YXZ'; m.rotation.x = Math.cos(a) * m.userData.p * 1.2; m.rotation.z = -Math.sin(a) * m.userData.p * 1.2; } } } }
    for (const q of this.cose) q.m.visible = !q.c.presa && q.k <= P.k; for (const q of this.fuochi) q.q.visible = q.f.k > .15; for (const q of this.fuochi) q.q.userData.uF.y = q.f.acceso ? q.f.forza ?? 1 : q.f.k * .6;
    // la valvola aperta: dalla bocca esce l'acqua, un getto pieno e la schiuma dove cade
    for (const o of this.fuochi) { const { f, q } = o, G = f.getto; if (!G) continue; q.visible = false; if (!f.acceso) continue; const a = G.rot, s = Math.sin(a), c = Math.cos(a);
      if (!o.acqua) { const m = new T.MeshBasicMaterial({ color: U.uNotte.value ? 0x2b4147 : 0x93b0ae, transparent: true, opacity: .72, fog: false }); o.acqua = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.6, -1.6], [-.6, .8], [-.9, 2], [-1.9, 2.8], [-3.2, 3.2]].map(([y, z]) => new T.Vector3(0, y, z))), 14, .6, 10), m); o.acqua.position.set(G.x, G.y, G.z); o.acqua.rotation.y = a; this.g.add(o.acqua); }
      if (dt) for (let n = Math.min(4, 70 * dt * this.eff.q + K()) | 0; n > 0; n--) { const l = (K() - .5) * 2.2, d = 2.2 + K() * 1.8; this.eff.p.nuova(G.x + c * l + s * d, G.y - 3, G.z - s * l + c * d, c * l * .6, .8 + K(), -s * l * .6, { tipo: 0, vita: .7 + K() * .5, r0: .3, r1: 1.1, a: .8, col: [.9, 1.05, 1.05], attr: 1, spin: l, grav: 2 }); } }
    // di notte i nostri fuochi fanno luce attorno come quelli delle strade
    if (U.uNotte.value) { const F = []; for (const q of this.porte) for (const m of q.parti) if (m.visible && m.userData.b) F.push(m); for (const q of this.fuochi) if (q.f.acceso && !q.f.getto) F.push(q.q); const s = F.map(m => m.id).join(); if (s !== this.luci) { this.luci = s; this.spegni(); for (const m of F) this.posti.fuochi.push([...m.position.toArray(), .34]); } }
    if (this.bid) { const B = P.bidoni; let n = 0; for (const b of B) { const p = b.corpo.GetPosition(), r = b.corpo.GetRotation(); this.v3.set(p.GetX(), p.GetY(), p.GetZ()); this.q.set(r.GetX(), r.GetY(), r.GetZ(), r.GetW()); this.bid.setMatrixAt(n++, this.m.compose(this.v3, this.q, this.uno)); } this.bid.count = n; this.bid.instanceMatrix.needsUpdate = true; }
  }
  spegni() { this.posti.fuochi.length = this.nF; this.posti.vicini = null; }
  via() {
    if (!this.P) return; this.spegni(); this.luci = ''; for (const a of this.P.avv) { if (a.graf) a.graf.elimina(); if (a.voce) a.voce.via(); } this.scena.remove(this.g); this.g.traverse(o => { if (o.material && o.material !== this.mat && (!this.arredo || o.material !== this.arredo.bid.material)) { o.material.dispose(); o.geometry.dispose(); } }); if (this.bid) { this.bid.geometry.dispose(); this.bid.dispose(); this.bid = null; } this.g = null; this.P = null; this.fumo.visible = false; this.fumo.userData.acc.value = 0;
  }
}
