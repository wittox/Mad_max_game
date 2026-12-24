// Inseguimento con un leggero ritardo + visuale dall'abitacolo.
import * as T from 'three';
import { rum } from './rumore.js';
export class Telecamera {
  constructor(cam, t) { this.c = cam; this.t = t; this.dentro = false; this.rotta = null; this.p = new T.Vector3(); this.scossa = 0; this.fov = 58; this.tm = 0; this.guar = new T.Vector3(); this.dist = 6.2; this.lib = 1; this.te = new T.Vector3(); this.va = [0, 0, 0]; this.q = new T.Quaternion(); }
  aggiorna(dt, g, v, scossa) {
    const c = this.c; this.tm += dt; const R = v.R, vel = v.velocita, k = v.kmh; this.scossa = Math.min(1, Math.max(this.scossa * Math.exp(-dt * 5), scossa));
    const ax = (v.vel[0] - this.va[0]) / Math.max(dt, .001), ay = (v.vel[1] - this.va[1]) / Math.max(dt, .001), az = (v.vel[2] - this.va[2]) / Math.max(dt, .001); this.va = [...v.vel]; const l = Math.min(1, dt * 5), lon = ax * R[6] + ay * R[7] + az * R[8], lat = ax * R[0] + ay * R[1] + az * R[2]; const L = (x, m) => Math.max(-m, Math.min(m, x));
    this.te.x += (L(-lat * .0045, .05) - this.te.x) * l; this.te.z += (L(-lon * .0055, .07) - this.te.z) * l; this.te.y += (L(-ay * .002, .03) - this.te.y) * Math.min(1, dt * 9);
    const tr = this.scossa * this.scossa * .05 + Math.min(1, k / 170) ** 2 * .0035, n1 = rum(this.tm * 17, 3) * tr, n2 = rum(5, this.tm * 19) * tr;
    if (this.dentro) {
      c.near = .05; const f = 68 + Math.min(1, k / 170) * 8; this.fov += (f - this.fov) * Math.min(1, dt * 3); c.position.set(.37 + this.te.x, 1.125 + this.te.y + n2, -.33 + this.te.z).applyQuaternion(g.quaternion).add(g.position);
      c.quaternion.copy(g.quaternion).multiply(this.q.setFromEuler(new T.Euler(.075 + n1 * .6, Math.PI + v.sterzoReale * .18, this.te.x * .4)));
    } else {
      c.near = .22; let ro = Math.atan2(R[6], R[8]); const vh = Math.hypot(v.vel[0], v.vel[2]); if (vel > 4) { let d = Math.atan2(v.vel[0], v.vel[2]) - ro; d = Math.atan2(Math.sin(d), Math.cos(d)); ro += L(d, .7) * .55 * Math.min(1, (vh - 4) / 8); } if (this.rotta === null) this.rotta = ro;
      let d = ro - this.rotta; d = Math.atan2(Math.sin(d), Math.cos(d)); this.rotta += d * (1 - Math.exp(-dt * (vel > 1 ? 4.2 : 2.0)));
      const dist = 5.7 + Math.min(1, k / 160) * .7 - L(-this.te.z * 6, .5); this.dist += (dist - this.dist) * Math.min(1, dt * 4); const s = Math.sin(this.rotta), o = Math.cos(this.rotta), P = g.position;
      // se dietro c'è una parete o un masso la telecamera si avvicina, invece di salirci sopra o di finirci dentro
      const sal = Math.max(0, -R[7] / Math.max(.2, Math.hypot(R[6], R[8]))); let lib = 1;
      for (let f = .3; f <= 1.001; f += .1) { const D = this.dist * f, X = P.x - s * D, Z = P.z - o * D; if (this.t.altezza(X, Z) > P.y + sal * D + 1.7 || this.t.rocce.some(r => r.g > .8 && Math.hypot(r.x - X, r.z - Z) < r.g + .2 && r.y + r.g * r.schiaccia > P.y + .8)) { lib = Math.max(.34, f - .12); break; } }
      this.lib += (lib - this.lib) * (1 - Math.exp(-dt * (lib < this.lib ? 14 : 3))); const D = this.dist * this.lib;
      const x = P.x - s * D, z = P.z - o * D; let y = P.y + 2.02 - Math.min(1, k / 160) * .35; if (this.y === undefined) this.y = y; this.y += (y - this.y) * (1 - Math.exp(-dt * 9)); let min = -1e9; for (const f of [1, .75, .5]) min = Math.max(min, this.t.altezza(P.x - s * D * f, P.z - o * D * f) + .75); if (this.y < min) this.y += (min - this.y) * Math.min(1, dt * 14 + .1);
      c.position.set(x + n1 * o * 2, Math.max(this.y, this.t.altezza(x, z) + .4) + n2 * 2, z - n1 * s * 2); c.up.set(0, 1, 0); this.guar.set(P.x + s * 3.2, P.y + 1.02 + (P.y + 2.0 - this.y) * -.12, P.z + o * 3.2); c.lookAt(this.guar); c.rotateZ(n1 * .5);
      const f = 56 + Math.min(1, k / 170) ** 1.2 * 20; this.fov += (f - this.fov) * Math.min(1, dt * 2.5);
    }
    if (Math.abs(c.fov - this.fov) > .01 || this._n !== c.near) { c.fov = this.fov; this._n = c.near; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  subito() { this.rotta = null; this.y = undefined; this.lib = 1; }
}
