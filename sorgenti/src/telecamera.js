// Inseguimento con un leggero ritardo, visuale dall'abitacolo, e lo sguardo libero: col dito (o col mouse) si gira attorno al mezzo.
// Distanze e altezze arrivano dal mezzo (def.vista). vista.ingombro { x, y, z0, z1 }: facoltativo, vedi sagoma().
import * as T from 'three';
import { rum } from './rumore.js';
import { ingombro } from './piedi.js';
const L = (x, m) => Math.max(-m, Math.min(m, x)), lim = (x, a, b) => Math.max(a, Math.min(b, x)), avvolgi = a => Math.atan2(Math.sin(a), Math.cos(a));
/** La scatola da cui la visuale che gira resta fuori: misurata sulla forma che si vede (gru, camini e bandiere escono dai blocchi degli urti), oppure scritta a mano in def.vista.ingombro. Sulla moto c'è anche chi guida */
export function sagoma(def) {
  if (def.vista && def.vista.ingombro) return def.vista.ingombro; if (def._sagoma) return def._sagoma; const I = { ...ingombro(def.P) }, G = def._g; if (def.moto) { I.x = Math.max(I.x, .5); I.y = 1.85; }
  if (G) { for (const q of [G.corpo, G.vetri, G.manubrio]) if (q) for (let i = 0, p = q.p; i < p.length; i += 3) { const x = Math.abs(p[i]), y = p[i + 1], z = p[i + 2]; if (x > I.x) I.x = x; if (y > I.y) I.y = y; if (z < I.z0) I.z0 = z; if (z > I.z1) I.z1 = z; } def._sagoma = I; } return I;
}
export class Telecamera {
  constructor(cam, t, fisica) { this.c = cam; cam.userData.tel = this; this.cac = this.cacV = this.pu = 0; this.t = t; this.fis = fisica; this.dentro = false; this.rotta = null; this.p = new T.Vector3(); this.sc_ = 0; this.fov = 58; this.tm = 0; this.guar = new T.Vector3(); this.dist = 6.2; this.lib = 1; this.te = new T.Vector3(); this.va = [0, 0, 0]; this.q = new T.Quaternion(); this.e = new T.Euler(); this.g = { a: 0, b: 0, z: 1, w: 0, t: 9, giu: false, corre: 0, va: 0, vb: 0, pa: 0, pb: 0 }; this.posa = new T.Vector3(); this.libO = 1; this.mostra = 0; this.pie = 0; this.miraV = 0; this.mk = 0; this.bo = { x: 0, v: 0, y: 0, l: 0, t: 0, s: 1 }; this.mezzo({}); }
  mezzo(def) { this.s = { dist: 5.7, alt: 2.02, mira: 1.02, dentro: [.37, 1.125, -.33], inc: .075, ...def.vista }; this.dist = this.s.dist; this.ing = def.P ? sagoma(def) : { x: .95, z0: -2.45, z1: 2.4, y: 1.35 }; { const V = this.s, a = this.ing.z1 + 13; let h = 0; for (const p of def.P && def.P.gusci ? def.P.gusci.flat() : [[.8, 1.34, -.75]]) h = Math.max(h, (p[1] + .35) * (a + V.dist) / (a - p[2])); this.sale = lim(h - V.alt, .58 * Math.max(1, V.dist / 5.7), 5); } /* con una bestia davanti si sale quanto basta per vedere il suolo a tredici metri dal muso, sopra il tetto e il carico */ this.va = [0, 0, 0]; this.te.set(0, 0, 0); this.subito(); }

  // ---- lo sguardo: a = giro attorno al mezzo, b = su e giù, z = vicino e lontano, w = quanto conta rispetto alla visuale normale
  /** Il dito si è mosso di dx, dy (in altezze di schermo); zoom: di quanto si sono allargate due dita */
  guarda(dx, dy, zoom = 1) { const g = this.g; if (this.mostra > 0) { this.mostra = 0; g.a = avvolgi(g.a); } g.t = 0; g.torna = false; g.a = avvolgi(g.a - dx * 3.3); g.b = lim(g.b + dy * 1.9, -1.2, 1.35); g.z = lim(g.z / zoom, .52, 1.9); }
  /** giu: c'è un dito che tiene la visuale */
  tieni(giu) { if (this.g.giu && !giu) this.g.t = 0; this.g.giu = giu; }
  /** Appena trovato un mezzo gli si gira attorno da soli per qualche secondo; appena si tocca un comando si smette */
  presenta(s = 7) { this.mostra = s; this.mostraT = s; this.eraDentro = this.dentro; this.dentro = false; const g = this.g; g.a = 2.5; g.b = -.06; g.z = 1; g.w = 1; g.t = 0; g.va = g.vb = 0; }
  smetti() { if (this.mostra <= 0) return; this.mostra = 0; this.g.a = avvolgi(this.g.a); this.g.torna = true; if (this.eraDentro) { this.dentro = true; this.subito(); } }
  sguardo(dt, v) {
    const g = this.g, corre = Math.hypot(v.vel[0], v.vel[2]) > 2.6; g.t += dt; g.corre = corre ? g.corre + dt : 0;
    if (this.mostra > 0) { this.mostra -= dt; const u = 1 - Math.max(0, this.mostra) / this.mostraT, k = u * u * (3 - 2 * u); g.a = 2.5 + 3.783 * k; g.b = -.06 + .16 * Math.sin(k * 3.14); if (this.mostra <= 0) { this.mostra = 1e-6; this.smetti(); } else if (corre) this.smetti(); }
    else if (g.giu) { const f = Math.min(1, dt * 18), h = Math.max(dt, .004); g.va += (lim(avvolgi(g.a - g.pa) / h, -7, 7) - g.va) * f; g.vb += (lim((g.b - g.pb) / h, -4, 4) - g.vb) * f; }
    else {
      // il dito lascia un po' di slancio; poi, se il mezzo si muove, si torna dietro. Da fermi la visuale resta dove l'hai messa
      const f = Math.exp(-dt * 5.5); g.a = avvolgi(g.a + g.va * dt); g.b = lim(g.b + g.vb * dt, -1.2, 1.35); g.va *= f; g.vb *= f;
      if (g.torna || (g.t > 1.1 && g.corre > .5)) { const k = 1 - Math.exp(-dt * (g.torna ? 3.4 : 2.6 * Math.min(1, (g.t - 1.1) * 1.4))); g.a -= g.a * k; g.b -= g.b * k; g.z += (1 - g.z) * k; }
    }
    g.pa = g.a; g.pb = g.b;
    const usa = g.giu || this.mostra > 0 || Math.abs(g.a) + Math.abs(g.b) + Math.abs(g.z - 1) > .015; g.w += ((usa ? 1 : 0) - g.w) * (1 - Math.exp(-dt * (usa ? 12 : 5))); if (!usa) g.torna = false; if (!usa && g.w < .002) { g.w = g.a = g.b = 0; g.z = 1; }
  }

  /** A piedi: 0 = dietro, 1 = sopra la spalla destra, vicina e stretta. Ci arriva da sola in un quarto di secondo */
  mira(k) { this.miraV = lim(+k || 0, 0, 1); }
  /** Uno scossone breve (sparo, colpo preso, botto): q 0..1, a piedi e al volante. su: quanto alza la visuale (negativo la abbassa) */
  scossa(q, su = 1) { const b = this.bo; q = lim(+q || 0, 0, 1); b.v += q * su * 1.6; b.l += (b.s = -b.s) * q * .55; b.t = Math.min(1, b.t + q * .8); }
  /** Un urto vero: scossone e la visuale che si allarga di colpo, per un quarto di secondo. q 0..1 */
  urto(q) { q = lim(+q || 0, 0, 1); this.scossa(q, -.8); this.pu = Math.max(this.pu, q); }
  /** Bestie davanti al mezzo, 0..1: la visuale da dietro sale un poco, così il tetto non le copre. Lo scrive mostri/grafica.js */
  caccia(k) { this.cacV = k; }
  /** Da chiamare con la telecamera già puntata: aggiunge lo scossone, che non sposta la mira */
  botto(dt) { const b = this.bo, h = Math.min(dt, .04); b.v += (-b.x * 420 - b.v * 26) * h; b.x += b.v * h; b.l += (-b.y * 420 - b.l * 24) * h; b.y += b.l * h; b.t *= Math.exp(-h * 9); if (Math.abs(b.x) + Math.abs(b.y) + b.t < 1e-4) { b.x = b.y = b.t = 0; return; } const n = b.t * b.t * .012; this.c.rotateX(lim(b.x, -.09, .09) + rum(this.tm * 31, 9) * n); this.c.rotateY(lim(b.y, -.06, .06) + rum(11, this.tm * 29) * n); }
  aggiorna(dt, g, v, scossa) {
    const c = this.c, V = this.s, gr = V.dist / 5.7, G = this.g; this.tm += dt; const R = v.R, vel = v.velocita, k = v.kmh; this.sc_ = Math.min(1, Math.max(this.sc_ * Math.exp(-dt * 5), scossa)); this.sguardo(dt, v);
    const ax = (v.vel[0] - this.va[0]) / Math.max(dt, .001), ay = (v.vel[1] - this.va[1]) / Math.max(dt, .001), az = (v.vel[2] - this.va[2]) / Math.max(dt, .001); this.va = [...v.vel]; const l = Math.min(1, dt * 5), lon = ax * R[6] + ay * R[7] + az * R[8], lat = ax * R[0] + ay * R[1] + az * R[2];
    this.te.x += (L(-lat * .0045, .05) - this.te.x) * l; this.te.z += (L(-lon * .0055, .07) - this.te.z) * l; this.te.y += (L(-ay * .002, .03) - this.te.y) * Math.min(1, dt * 9);
    const tr = this.sc_ * this.sc_ * .05 + Math.min(1, k / 170) ** 2 * .0035, n1 = rum(this.tm * 17, 3) * tr, n2 = rum(5, this.tm * 19) * tr;
    const giu = !!(v.P.moto && v.caduta); if (this.dentro && giu !== this.eraGiu && this.eraGiu !== undefined) { this.passa(.4); this.rotta = null; this.y = undefined; } this.eraGiu = giu; // caduta dalla moto: da dentro si passa a guardare da fuori finché non è di nuovo in piedi
    if (this.dentro && !giu) {
      // la testa si gira fino a guardare dietro la spalla
      c.near = .05; const f = (68 + Math.min(1, k / 170) * 8) * (1 + (G.z - 1) * .35 * G.w), d = V.dentro, a = lim(G.a, -2.3, 2.3) * G.w, b = lim(G.b, -.75, .75) * G.w, spalla = Math.min(1, Math.abs(a) / 2.3); this.fov += (f - this.fov) * Math.min(1, dt * (G.w > .1 ? 10 : 3));
      c.position.set(d[0] + this.te.x + Math.sin(a) * .10 * spalla, d[1] + this.te.y + n2, d[2] + this.te.z + .05 * spalla).applyQuaternion(g.quaternion).add(g.position);
      c.quaternion.copy(g.quaternion).multiply(this.q.setFromEuler(this.e.set(-V.inc + n1 * .6 - b, Math.PI + v.sterzoReale * .18 * (1 - G.w) + a, this.te.x * .4, 'YXZ')));
      if (v.P.moto) { this.pie += (v.rollio * (v.caduta ? .4 : 1) - this.pie) * (1 - Math.exp(-dt * 9)); c.quaternion.premultiply(this.q.setFromAxisAngle(this.posa.set(R[6], R[7], R[8]), this.pie * .45 - v.rollio)); } // la testa resta più dritta della moto: si inclina meno della metà
    } else {
      c.near = .22; let ro = Math.atan2(R[6], R[8]); const vh = Math.hypot(v.vel[0], v.vel[2]); if (vel > 4) { let d = Math.atan2(v.vel[0], v.vel[2]) - ro; d = avvolgi(d); ro += L(d, .7) * .55 * Math.min(1, (vh - 4) / 8); } if (this.rotta === null) this.rotta = ro;
      const d = avvolgi(ro - this.rotta); this.rotta += d * (1 - Math.exp(-dt * (vel > 1 ? 4.2 : 2.0)));
      const dist = (V.dist + Math.min(1, k / 160) * (v.P.moto ? .2 : .7) * gr) - L(-this.te.z * 6, .5) * gr; this.dist += (dist - this.dist) * Math.min(1, dt * 4); const s = Math.sin(this.rotta), o = Math.cos(this.rotta), P = g.position;
      // se dietro c'è una parete, un masso o un relitto la telecamera si avvicina, invece di salirci sopra o di finirci dentro
      const sal = Math.max(0, -R[7] / Math.max(.2, Math.hypot(R[6], R[8]))); let lib = 1;
      for (let f = .3; f <= 1.001; f += .1) { const D = this.dist * f; if (this.t.altezza(P.x - s * D, P.z - o * D) > P.y + sal * D + V.alt * .84) { lib = Math.max(.34, f - .12); break; } }
      if (this.fis) { const y0 = V.mira + (V.alt - V.mira) * .5, yc = (this.y === undefined ? P.y + V.alt : this.y) + .1, D = this.dist * 1.06, f = this.fis.raggio(P.x, P.y + y0, P.z, -s * D, yc - P.y - y0, -o * D); if (f >= 0) lib = Math.min(lib, Math.max(.34, f * 1.06 - .07)); }
      this.lib += (lib - this.lib) * (1 - Math.exp(-dt * (lib < this.lib ? 14 : 3))); const D = this.dist * this.lib;
      const x = P.x - s * D, z = P.z - o * D; this.cac += (this.cacV - this.cac) * (1 - Math.exp(-dt * 1.6)); const su = this.cac * this.sale; let y = P.y + V.alt + su - Math.min(1, k / 160) * .35 * gr; if (this.y === undefined) this.y = y; this.y += (y - this.y) * (1 - Math.exp(-dt * 9)); let min = -1e9; for (const f of [1, .75, .5]) min = Math.max(min, this.t.altezza(P.x - s * D * f, P.z - o * D * f) + .75); if (this.y < min) this.y += (min - this.y) * Math.min(1, dt * 14 + .1);
      const px = this.posa.set(x, Math.max(this.y, this.t.altezza(x, z) + .4), z); this.guar.set(P.x + s * 3.2 * gr, P.y + V.mira + (P.y + V.alt + su - this.y) * -.12 + su * .22, P.z + o * 3.2 * gr);
      if (G.w > 0) this.attorno(dt, P, px, R);
      c.position.set(px.x + n1 * o * 2 * gr, px.y + n2 * 2 * gr, px.z - n1 * s * 2 * gr); c.up.set(0, 1, 0); c.lookAt(this.guar); if (v.P.moto) this.pie += ((v.caduta ? 0 : v.rollio) - this.pie) * (1 - Math.exp(-dt * 4.5)); c.rotateZ(n1 * .5 - (v.P.moto ? this.pie * .25 * (1 - G.w) : 0)); // moto: l'orizzonte segue un quarto della piega, piano
      this.pu *= Math.exp(-dt * 7); const f = 56 + Math.min(1, k / 170) ** 1.2 * 20 + this.pu * 26; this.fov += (f - this.fov) * Math.min(1, dt * 2.5);
    }
    this.botto(dt); this.sfuma(dt); if (Math.abs(c.fov - this.fov) > .01 || this._n !== c.near) { c.fov = this.fov; this._n = c.near; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  /** Sposta la telecamera (px) e il punto guardato attorno al mezzo; non passa attraverso terreno, massi e costruzioni */
  attorno(dt, P, px, R) {
    const G = this.g, V = this.s, e0 = Math.atan2(V.alt - V.mira, V.dist), e = lim(e0 + G.b, -.16, 1.36), a = this.rotta + G.a, yc = P.y + V.mira * .92, ce = Math.cos(e), ux = -Math.sin(a) * ce, uy = Math.sin(e), uz = -Math.cos(a) * ce;
    // mai dentro il mezzo: da vicino ci si ferma a tre quarti di metro dalla sua sagoma, da qualunque parte si guardi
    const I = this.ing, k = q => ux * R[q] + uy * R[q + 1] + uz * R[q + 2], lx = Math.abs(k(0)), ly = k(3), lz = k(6), esce = Math.min(I.x / Math.max(lx, .001), ly > .001 ? Math.max(.1, I.y - V.mira * .92) / ly : 1e3, (lz > 0 ? I.z1 : -I.z0) / Math.max(Math.abs(lz), .001)), D0 = Math.max(V.dist * .88 * G.z, esce + .82 * Math.max(1, V.dist / 9));
    let lib = 1; for (let f = .35; f <= 1.001; f += .13) { const D = D0 * f; if (this.t.altezza(P.x + ux * D, P.z + uz * D) > yc + uy * D - .28) { lib = Math.max(.42, f - .13); break; } }
    if (this.fis) { const D = D0 * 1.06, f = this.fis.raggio(P.x, yc + .3, P.z, ux * D, uy * D, uz * D); if (f >= 0) lib = Math.min(lib, Math.max(.36, f * 1.06 - .07)); }
    this.libO += (lib - this.libO) * (1 - Math.exp(-dt * (lib < this.libO ? 16 : 3))); const D = D0 * this.libO, w = G.w, x = P.x + ux * D, z = P.z + uz * D, y = Math.max(yc + uy * D, this.t.altezza(x, z) + .32), gx = this.guar;
    px.x += (x - px.x) * w; px.y += (y - px.y) * w; px.z += (z - px.z) * w; gx.x += (P.x - gx.x) * w; gx.y += (yc - gx.y) * w; gx.z += (P.z - gx.z) * w;
  }
  // ---- a piedi: v = dove guarda (rotta nel mondo), i = su e giù, lontananza che si accorcia contro muri, terreno e mezzi
  inPiedi(rotta) { this.pi = { v: rotta, i: -.10, z: 1, lib: 1, t: 9, y: null, va: 0, vi: 0, giu: false }; }
  guardaPiedi(dx, dy, zoom = 1) { const p = this.pi, k = (this.dentro ? 2.3 : 2.9) * (1 - .42 * this.mk); p.t = 0; p.v = avvolgi(p.v - dx * k); p.i = lim(p.i - dy * k * .62, -1.25, this.dentro ? 1.25 : .75); p.z = lim(p.z / zoom, .55, 2); }
  /** P: posizione dei piedi; c: chi cammina (Piedi); segue: la visuale si allinea da sola a dove si va (con una mano sola non si può fare tutto) */
  aPiedi(dt, P, c, segue) {
    const C = this.c, p = this.pi, vo = Math.hypot(c.vx, c.vz); p.t += dt; this.mk += lim(this.miraV - this.mk, -dt * 3.8, dt * 3.8); const mk = this.mk * this.mk * (3 - 2 * this.mk); this.tm += dt; if (p.y === null || Math.abs(P[1] - p.y) > 2.5) p.y = P[1]; p.y += (P[1] - p.y) * (1 - Math.exp(-dt * (c.aTerra ? 13 : 22)));
    if (segue && mk < .1 && p.t > .5 && vo > .8) { const d = avvolgi(Math.atan2(c.vx, c.vz) - p.v); p.v = avvolgi(p.v + Math.sin(d) * Math.min(1, vo / 5) * 1.5 * dt * Math.min(1, (p.t - .5) * 2)); p.i += (-.10 - p.i) * dt * .35; }
    const ci = Math.cos(p.i), dx = Math.sin(p.v) * ci, dy = Math.sin(p.i), dz = Math.cos(p.v) * ci; C.up.set(0, 1, 0);
    if (this.dentro) { C.near = .06; const o = Math.sin(this.tm * (6 + vo * 1.3)) * Math.min(1, vo / 4) * .016; C.position.set(P[0] + Math.sin(c.rotta) * .06, p.y + 1.64 + o, P[2] + Math.cos(c.rotta) * .06); this.guar.set(C.position.x + dx, C.position.y + dy, C.position.z + dz); const f = 70 / Math.sqrt(p.z); this.fov += ((f > 85 ? 85 : f) * (1 - .26 * mk) - this.fov) * Math.min(1, dt * (mk > 0 ? 14 : 8)); }
    else {
      // sopra la spalla destra: così il personaggio non copre quello che si guarda
      C.near = .12; const h = p.y + 1.40 + .17 * mk, sp = .42 + .08 * mk, rx = -Math.cos(p.v), rz = Math.sin(p.v), s = this.fis ? this.fis.raggioTutto(P[0], h, P[2], rx * (sp + .2), 0, rz * (sp + .2), true) : -1, k = s < 0 ? sp : Math.max(0, (sp + .2) * s - .2), tx = P[0] + rx * k, tz = P[2] + rz * k, D = (3.2 * p.z + Math.min(1, vo / 6) * .4) * (1 - mk) + 1.45 * mk, f = this.fis ? this.fis.raggioTutto(tx, h, tz, -dx * (D + .3), -dy * (D + .3), -dz * (D + .3), true) : -1; let lib = f < 0 ? 1 : lim(((D + .3) * f - .3) / D, .10, 1);
      for (let q = .25; q <= 1.001; q += .15) if (this.t.altezza(tx - dx * D * q, tz - dz * D * q) > h - dy * D * q - .16) { lib = Math.min(lib, Math.max(.10, q - .15)); break; } p.lib += (lib - p.lib) * (1 - Math.exp(-dt * (lib < p.lib ? 22 : 4))); const L = Math.min(D * p.lib, f < 0 ? 1e9 : Math.max(.1, (D + .3) * f - .14)); p.vicino = L;
      C.position.set(tx - dx * L, h - dy * L, tz - dz * L); if (this.fis) for (const l of [1, -1]) { const x = -rx * l, z = -rz * l, c = C.position, q = this.fis.raggioTutto(c.x, c.y, c.z, x * .2, 0, z * .2, true); if (q > .02) { const d = .2 - q * .2; c.x -= x * d; c.z -= z * d; break; } } /* di striscio a un muro: ci si scosta quanto basta perché non lo tagli */ this.guar.set(tx + dx * 6, h + dy * 6, tz + dz * 6); this.fov += ((57 + Math.max(0, vo - 4) * 1.6) * (1 - mk) + 50 * mk - this.fov) * Math.min(1, dt * (mk > 0 ? 13 : 4));
    }
    C.lookAt(this.guar); this.botto(dt); this.sfuma(dt); C.fov = this.fov; this._n = C.near; C.updateProjectionMatrix(); C.updateMatrixWorld();
  }
  /** Da qui in poi la telecamera scivola dalla posizione di adesso a quella nuova */
  passa(s = .75) { this.da = { p: this.c.position.clone(), q: this.c.quaternion.clone(), f: this.c.fov, t: 0, s }; }
  sfuma(dt) { const d = this.da; if (!d) return; d.t += dt; const u = Math.min(1, d.t / d.s), k = u * u * (3 - 2 * u); this.c.position.lerpVectors(d.p, this.posa.copy(this.c.position), k); this.c.quaternion.slerpQuaternions(d.q, this.q.copy(this.c.quaternion), k); if (u >= 1) this.da = null; }
  subito() { this.pie = 0; if (this.mostra > 0 && this.eraDentro) this.dentro = true; this.da = null; this.rotta = null; this.y = undefined; this.lib = this.libO = 1; const g = this.g; g.a = g.b = g.w = g.va = g.vb = 0; g.z = 1; g.t = 9; g.torna = false; this.mostra = 0; }
}
