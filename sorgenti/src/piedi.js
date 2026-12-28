// Chi cammina: una capsula che si muove nel mondo fisico (il personaggio virtuale di Jolt). Sale i gradini, scivola lungo i muri, sta in piedi sulle pendenze.
import { LIV, specchia } from './fisica.js';
import { assiDi } from './parametri.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, avvolgi = a => Math.atan2(Math.sin(a), Math.cos(a));
export const PIEDI = { alto: 1.78, raggio: .28, cammina: 1.6, trotta: 4.2, corre: 5.2, scatta: 6.4, salto: 1.0, pesa: 16, pendenza: 50, gradino: .42, mira: 3.4, miraLato: 2.8, miraDietro: 2.3, giu: 1.2 }; // metri, m/s, gravità (più forte del vero: i salti non sembrano sulla luna), gradi

/** Mezze misure (larghezza, lunghezza) e altezza di un mezzo, dai suoi blocchi solidi */
export function ingombro(P) { if (P._ing) return P._ing; const q = (P.gusci || [[[.93, .3, 2.50], [.93, 1.3, -2.58]]]).flat(); return P._ing = { x: Math.max(...q.map(p => Math.abs(p[0])), ...assiDi(P).map(a => a.x + a.largo)), z0: Math.min(...q.map(p => p[2])), z1: Math.max(...q.map(p => p[2])), y: Math.max(...q.map(p => p[1])) }; }

/** Le ruote come blocchi solidi: gli urti dell'auto non le contano, ma chi cammina non ci deve passare attraverso. P.pieni: altri blocchi che valgono solo per chi cammina */
export function ruoteSolide(P) { return [...(P.pieni || []), ...assiDi(P).flatMap(a => [1, -1].map(s => { const o = []; for (let k = 0; k < 8; k++) { const q = (k + .5) / 8 * 6.28318; for (const l of [-1, 1]) o.push([s * a.x + l * a.largo, a.r * (1 + Math.cos(q)), a.z + a.r * Math.sin(q)]); } return o; }))]; }

export class Piedi {
  constructor(mondo) {
    this.m = mondo; const J = this.J = mondo.J, { alto: H, raggio: R } = PIEDI, forma = new J.RotatedTranslatedShapeSettings(new J.Vec3(0, H / 2, 0), new J.Quat(0, 0, 0, 1), new J.CapsuleShapeSettings(H / 2 - R, R)).Create().Get(); forma.AddRef();
    const s = new J.CharacterVirtualSettings(); s.mMass = 85; s.mMaxStrength = 260; s.mMaxSlopeAngle = PIEDI.pendenza * Math.PI / 180; s.mShape = forma; s.mBackFaceMode = J.EBackFaceMode_CollideWithBackFaces; s.mCharacterPadding = .02; s.mPenetrationRecoverySpeed = 1; s.mPredictiveContactDistance = .1; s.mSupportingVolume = new J.Plane(new J.Vec3(0, 1, 0), -R);
    this._p = new J.RVec3(0, 0, 0); this._v = new J.Vec3(0, 0, 0); this._g = new J.Vec3(0, -PIEDI.pesa, 0); this.c = new J.CharacterVirtual(s, this._p, new J.Quat(0, 0, 0, 1), mondo.sis);
    this.u = new J.ExtendedUpdateSettings(); this.u.mWalkStairsStepUp = new J.Vec3(0, PIEDI.gradino, 0); this._giu = new J.Vec3(0, -.45, 0); this._zero = new J.Vec3(0, 0, 0); this.bf = new J.BodyFilter(); this.sf = new J.ShapeFilter(); this.sup = [0, 1, 0, 0, 0]; this.pos = [0, 0, 0]; this.vel = [0, 0, 0]; this.ostacoli = []; this.azzera();
  }
  azzera() { this.vy = 0; this.vx = 0; this.vz = 0; this.rotta = 0; this.giro = 0; this.aTerra = true; this.tAria = 0; this.tSalto = 9; this.botta = 0; this.dy = 0; this.sulTerreno = true; this.lamiera = false; this.buono = null; this.tBuono = 0; this.tFermo = 0; this.qui = [0, 0]; this.saltato = false; this.prossimo = null; this.tDentro = 0; this.tUrto = 0; this.tGiu = 9; this.da = null; }
  metti(x, y, z, rotta) { this.azzera(); this._p.Set(x, y, z); this.c.SetPosition(this._p); this._v.Set(0, 0, 0); this.c.SetLinearVelocity(this._v); this.rotta = rotta; this.contatti(); this.leggi(); this.buono = [x, y, z]; this.qui = [x, z]; }
  contatti() { const m = this.m, J = this.J; this.c.RefreshContacts(m._bpT, m._olT, this.bf, this.sf, m.jolt.GetTempAllocator()); void J; }
  /** Quanto è incastrato in qualcosa, in metri (0 = libero) */
  dentro() { const L = this.c.GetActiveContacts(); let q = 0; for (let i = 0; i < L.size(); i++) q = Math.max(q, -L.at(i).mDistance); return q; }
  /** Finito dentro un blocco solido (una rampa piena, un masso): le facce dei pezzi vicini lo tengono fermo e non può uscirne da solo. Lo si posa nel punto libero più vicino, anche sopra */
  libera() {
    const [x, , z] = this.pos, t = this.m.t, M0 = (t.meta || 1e9) - 14, R = this.rotta; for (let r = 0; r < 9; r += .8) for (let k = 0; k < (r ? 10 : 1); k++) { const a = R + k * .628, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, h = t.altezza(X, Z), f = this.m.raggioTutto(X, h + 5, Z, 0, -6, 0); if (Math.abs(X) > M0 || Math.abs(Z) > M0) continue; const y = Math.max(h, f >= 0 ? h + 5 - 6 * f : h) + .03; if (y > h + 2.4) continue; this.metti(X, y, Z, R); if (this.dentro() < .05) return true; }
    this.metti(x, t.altezza(x, z) + .1, z, R); return false;
  }
  leggi() { const p = this.c.GetPosition(), x = p.GetX(), y = p.GetY(), z = p.GetZ(); this.pos = [x, y + this.dy, z]; this.vel = [this.vx, this.vy, this.vz]; if (this.sulTerreno) this.m.superficie(x, z, this.sup); else { this.sup.fill(0); this.sup[3] = 1; } }

  /** Un colpo che sposta (m/s nel mondo): si vola via e per un attimo si comanda poco. butta: finisce lungo disteso e si rialza in PIEDI.giu secondi (da solo se la spinta è forte) */
  spinta(vx, vy, vz, butta = Math.hypot(vx, vy, vz) > 6.5) {
    const h = Math.hypot(vx, vz), k = h > 14 ? 14 / h : 1; this.vx += vx * k; this.vz += vz * k; if (vy > .1) { this.vy = Math.max(this.vy, Math.min(9, vy)); this.saltato = true; } this.tUrto = .35; if (h > .2) { const c = Math.cos(this.rotta), s = Math.sin(this.rotta), x = -vx / h, z = -vz / h; this.da = [x * c - z * s, x * s + z * c]; } if (butta && this.tGiu > PIEDI.giu) this.tGiu = 0;
  }
  /** Quanto è a terra, per pil.muovi({ steso }): sale in un quarto di secondo, resta giù un attimo e torna a 0 in PIEDI.giu secondi. this.da = da che parte è arrivato il colpo */
  get steso() { const t = this.tGiu; return t < .3 ? t / .3 : t < .55 ? 1 : Math.max(0, 1 - (t - .55) / (PIEDI.giu - .55)); }
  /** Velocità di fianco rispetto a dove è girato (positiva a sinistra), per pil.muovi({ lato }) */
  get lato() { return this.vx * Math.cos(this.rotta) - this.vz * Math.sin(this.rotta); }

  /** com: { x: destra (-1..1), y: avanti (-1..1), scatto, salta, mira: 0..1 (guarda dove guarda la telecamera e va più piano, anche di fianco e all'indietro) }; vista: dove guarda la telecamera (rotta nel mondo)
   *  this.ostacoli = [[x, z, r, y?], ...]: cose che si muovono (bestie) da non attraversare; con y si contano solo se sono alla stessa altezza */
  passo(dt, com, vista) {
    const m = this.m, J = this.J, c = this.c, t = m.t, a = Math.sin(vista), b = Math.cos(vista); let wx = a * com.y - b * com.x, wz = b * com.y + a * com.x; const giu = this.tGiu < PIEDI.giu; this.tGiu = Math.min(9, this.tGiu + dt); this.tUrto = Math.max(0, this.tUrto - dt); const mira = giu ? 0 : lim(com.mira || 0, 0, 1), l = Math.hypot(wx, wz), M = giu ? 0 : Math.min(1, l); if (l > 1e-4) { wx /= l; wz /= l; }
    // quanto forte si va: fino a poco più di mezza leva si cammina, poi si passa in fretta alla corsa (a metà strada fra le due nessuno sta comodo), tutta corre; sabbia e salita rallentano
    const s = this.sup, p0 = c.GetPosition(), X = p0.GetX(), Z = p0.GetZ(), n = this.sulTerreno ? m.normale(X, Z) : [0, 1, 0], sale = lim(-(n[0] * wx + n[2] * wz) * 1.25, -.25, .55);
    let vm = M < .06 ? 0 : M < .5 ? mix(.55, PIEDI.cammina, M / .5) : M < .62 ? PIEDI.cammina : M < .78 ? mix(PIEDI.cammina, PIEDI.trotta, (M - .62) / .16) : mix(PIEDI.trotta, com.scatto ? PIEDI.scatta : PIEDI.corre, (M - .78) / .22); if (mira > 0 && M > .06) { const y = com.y / l, x = com.x / l, t = 1 / Math.hypot(y / (y < 0 ? PIEDI.miraDietro : PIEDI.mira), x / PIEDI.miraLato); vm = mix(vm, Math.min(vm, t * Math.min(1, M * 1.15)), mira); } vm *= (1 - .20 * (this.sulTerreno ? s[2] : 0)) * (1 - Math.max(0, sale) * .75);
    const st = c.GetGroundState(), su = st === J.EGroundState_OnGround, gv = c.GetGroundVelocity(), gx = su ? gv.GetX() : 0, gz = su ? gv.GetZ() : 0, prima = this.aTerra;
    const acc = (this.tUrto > 0 ? 4 : su ? giu ? 8 : (vm > Math.hypot(this.vx, this.vz) ? 9 : 14) : 5) * dt, dx = wx * vm - this.vx, dz = wz * vm - this.vz, d = Math.hypot(dx, dz), k = d > acc ? acc / d : 1; this.vx += dx * k; this.vz += dz * k;
    // salto: vale anche un attimo dopo essere usciti da un bordo, o premuto un attimo prima di toccare terra
    this.tAria = su ? 0 : this.tAria + dt; this.tSalto = com.salta && !this.eraSalto && !giu ? 0 : this.tSalto + dt; this.eraSalto = !!com.salta; let salta = false;
    if (this.tSalto < .14 && this.tAria < .12 && !this.saltato && st !== J.EGroundState_OnSteepGround) { salta = true; this.saltato = true; this.vy = Math.sqrt(2 * PIEDI.pesa * PIEDI.salto); this.tSalto = 9; } else if (su && this.vy <= .1) { this.vy = gv.GetY(); this.saltato = false; } else this.vy = Math.max(-45, this.vy - PIEDI.pesa * dt);
    // le bestie: non ci si passa attraverso, e se ci vengono addosso spostano
    let px = 0, pz = 0; for (const o of this.ostacoli) { if (o[3] !== undefined && (o[3] - this.pos[1] > 2.4 || this.pos[1] - o[3] > o[2] + .6)) continue; let ox = X - o[0], oz = Z - o[1], q = Math.hypot(ox, oz); const R = o[2] + PIEDI.raggio; if (q > R + .25) continue; if (q < 1e-3) { ox = -Math.sin(this.rotta); oz = -Math.cos(this.rotta); q = 1; } ox /= q; oz /= q; const dentro = -(this.vx * ox + this.vz * oz), max = Math.max(0, (q - R) / dt); if (dentro > max) { this.vx += ox * (dentro - max); this.vz += oz * (dentro - max); } if (q < R) { const f = Math.min(6, (R - q) * 12); px += ox * f; pz += oz * f; } }
    const pl = Math.hypot(px, pz); if (pl > 6) { px *= 6 / pl; pz *= 6 / pl; }
    const v0 = this.vy; this._v.Set(this.vx + gx + px, this.vy - (su && !salta ? PIEDI.pesa * dt : 0), this.vz + gz + pz); c.SetLinearVelocity(st === J.EGroundState_OnSteepGround ? c.CancelVelocityTowardsSteepSlopes(this._v) : this._v);
    this.u.mStickToFloorStepDown = this.vy > .1 ? this._zero : this._giu; c.ExtendedUpdate(dt, this._g, this.u, m._bpT, m._olT, this.bf, this.sf, m.jolt.GetTempAllocator());
    const v = c.GetLinearVelocity(), p = c.GetPosition(); let x = p.GetX(), y = p.GetY(), z = p.GetZ(); const st2 = c.GetGroundState(), poggia = st2 === J.EGroundState_OnGround;
    // contro un muro la velocità vera è quella rimasta
    this.vx = v.GetX() - gx - px; this.vz = v.GetZ() - gz - pz; if (!poggia) this.vy = Math.min(this.vy, Math.max(v.GetY(), this.vy - 30 * dt)); else if (this.vy < 0) this.vy = 0;
    // il terreno che si vede ha più dettaglio di quello fisico: i piedi stanno su quello che si vede
    if (poggia) { const id = c.GetGroundBodyID(); const l = m.bi.GetObjectLayer(id); this.sulTerreno = l === LIV.TERRENO; this.lamiera = !this.sulTerreno && (l === LIV.AUTO || l === LIV.OGGETTO || m.bi.GetUserData(id) === 1); } const v1 = poggia && this.sulTerreno ? lim(t.suolo(x, z) - y, -.35, .35) : 0; this.dy += (v1 - this.dy) * Math.min(1, dt * 14);
    const M0 = (t.meta || 1e9) - 12; if (Math.abs(x) > M0 || Math.abs(z) > M0) { x = lim(x, -M0, M0); z = lim(z, -M0, M0); this._p.Set(x, y, z); c.SetPosition(this._p); }
    this.aTerra = poggia || this.tAria < .10; this.botta = !prima && this.aTerra && v0 < -3 ? lim(-v0 / 14, .15, 1) : 0;
    // mai sotto terra, mai bloccato: si torna nell'ultimo punto buono
    if (this.dentro() > .2) { if ((this.tDentro += dt) > .4) { this.pos = [x, y, z]; this.libera(); return; } } else this.tDentro = 0;
    if (!Number.isFinite(x + y + z) || y < t.altezza(x, z) - 1.6) { const q = this.buono || [0, t.altezza(0, 0) + .1, 0]; this.metti(q[0], Math.max(q[1], t.altezza(q[0], q[2])) + .05, q[2], this.rotta); return; }
    if (Math.hypot(x - this.qui[0], z - this.qui[1]) > .6) { this.qui = [x, z]; this.tFermo = 0; if (poggia && (this.tBuono += 1) > 2) { this.tBuono = 0; this.prossimo && (this.buono = this.prossimo); this.prossimo = [x, y, z]; } } else if (M > .5 && !poggia) this.tFermo += dt; if (this.tFermo > 3) { this.tFermo = 0; const q = this.buono; if (q) this.metti(q[0], q[1] + .05, q[2], this.rotta); return; }
    // ci si gira verso dove si va
    const vo = Math.hypot(this.vx, this.vz); let g = 0; if (mira > .3) g = lim(avvolgi(vista - this.rotta) * 16, -11, 11); else if (M > .06 && vo > .15) g = lim(avvolgi(Math.atan2(wx, wz) - this.rotta) * 11, -9, 9); this.giro += (g - this.giro) * Math.min(1, dt * 22); this.rotta = avvolgi(this.rotta + this.giro * dt);
    this.leggi();
  }
  /** Velocità in avanti rispetto a dove è girato */
  get avanti() { return this.vx * Math.sin(this.rotta) + this.vz * Math.cos(this.rotta); }

  /** Distanza dal fianco di un mezzo fermo in pos con assi R (colonne) */
  distanza(P, pos, R) { const I = ingombro(P), d = [this.pos[0] - pos[0], this.pos[1] + .9 - pos[1], this.pos[2] - pos[2]], q = k => d[0] * R[k * 3] + d[1] * R[k * 3 + 1] + d[2] * R[k * 3 + 2], x = Math.max(0, Math.abs(q(0)) - I.x), z = q(2), zz = Math.max(0, z - I.z1, I.z0 - z), y = q(1); return y > I.y + 2.2 || y < -2.5 ? 1e9 : Math.hypot(x, zz); }
  /** Scende da un mezzo: prova accanto alla portiera, poi dall'altra parte, dietro e davanti; vuole un posto libero e quasi piano */
  scendi(P, vista, pos, R) {
    const I = ingombro(P), zd = vista && vista.dentro ? vista.dentro[2] : 0, lato = vista && vista.dentro && vista.dentro[0] < -.05 ? -1 : 1, w = I.x + .55, t = this.m.t; let meglio = null;
    for (const f of [0, .7, 1.6]) for (const [a, b] of [[lato * w, zd], [-lato * w, zd], [lato * w, zd - 1.3], [-lato * w, zd - 1.3], [lato * w, zd + 1.3], [-lato * w, zd + 1.3], [0, I.z0 - .6], [0, I.z1 + .6]]) {
      const fx = a + Math.sign(a) * f, fz = b + (a ? 0 : Math.sign(b) * f), h = Math.hypot(R[6], R[8]) || 1, cx = R[6] / h, cz = R[8] / h, x = pos[0] + cz * fx + cx * fz, z = pos[2] - cx * fx + cz * fz, y0 = Math.max(pos[1], t.altezza(x, z)) + 2.2, giu = this.m.raggioTutto(x, y0, z, 0, -7, 0); let y = giu >= 0 ? y0 - 7 * giu : t.altezza(x, z); y = Math.max(y, t.altezza(x, z)) + .03;
      if (Math.abs(x) > (t.meta || 1e9) - 14 || Math.abs(z) > (t.meta || 1e9) - 14) continue; this.metti(x, y, z, Math.atan2(cx, cz)); const d = this.dentro(), costo = d * 40 + Math.max(0, Math.abs(y - pos[1]) - .6) * 3 + (1 - this.m.normale(x, z)[1]) * 6 + f; if (!meglio || costo < meglio.costo - .01) meglio = { costo, x, y, z, r: Math.atan2(cx, cz) }; if (costo < .5) break; }
    const q = meglio || { x: pos[0], y: pos[1] + I.y + .1, z: pos[2], r: 0 }; this.metti(q.x, q.y, q.z, q.r); return q;
  }
}
export { specchia };
