import { SUPERFICI, NS, GRAVITA, assiDi } from './parametri.js';

const GR = Math.PI / 180, RPM = 60 / (2 * Math.PI);
const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const SOTTO = 8;                         // sotto-passi per ruote e trasmissione

function interp(tab, x) {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) {
    const a = tab[i - 1], b = tab[i];
    return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
  }
  return tab[tab.length - 1][1];
}

// Curva di aderenza: sale fino a 1 (al picco) e poi cala piano verso "scivola".
function curva(r, scivola) {
  if (r <= 1) return r * (2 - r);
  const d = r - 1;
  return scivola + (1 - scivola) / (1 + 0.55 * d * d);
}

/** Auto fisica: corpo Jolt + sospensioni a raggio, gomme e trasmissione scritte a mano. */
export class Veicolo {
  constructor(mondo, P, x, z, rotta, quota) {
    this.mondo = mondo; this.P = P; this.J = mondo.J;
    this.corpo = mondo.creaCassa(P);
    const J = this.J;
    this._f = new J.Vec3(); this._p = new J.RVec3(0, 0, 0); this._q = new J.Quat(0, 0, 0, 1);
    const A = this.assi = assiDi(P);
    const mk = (asse, k, lato) => ({
      asse, k, ant: k === 0, x: lato * asse.x, z: asse.z, r: asse.r, largo: asse.largo,
      omega: 0, angolo: 0, sterzo: 0, u: 0, w: 0,         // u,w: deformazione della gomma (long, lat)
      lung: 0, veraPrec: 0, compr: 0, velCompr: 0, aTerra: false, carico: 0, colpo: 0,
      cx: 0, cy: 0, cz: 0, nx: 0, ny: 1, nz: 0,           // punto di contatto e normale
      coppia: 0, slip: 0, slipLong: 0, slipLat: 0, vScorr: 0, bloccata: false, sup: [1, 0, 0, 0, 0], sx: 0, vLong: 0, vLat: 0,
    });
    this.ruote = A.flatMap((a, k) => [mk(a, k, 1), mk(a, k, -1)]);
    // peso su ogni ruota a riposo: con tre assi si divide in proporzione alle molle, tenendo il mezzo in piano
    const M = P.massa * GRAVITA, zb = P.baricentro[2]; let k0 = 0, k1 = 0, k2 = 0; for (const a of A) { const d = a.z - zb; k0 += a.molla; k1 += a.molla * d; k2 += a.molla * d * d; }
    const D = k0 * k2 - k1 * k1; for (const a of A) a.peso = M / 2 * a.molla * (k2 - k1 * (a.z - zb)) / D;
    this.Fz0 = M / this.ruote.length; this.motrici = A.map((a, k) => [a, this.ruote[k * 2], this.ruote[k * 2 + 1]]).filter(([a]) => a.trazione > 0); this.rm = this.motrici[0][0].r;
    this.forteM = Math.max(...P.motore.coppia.map(c => c[1])) / 500; // quanto il motore è più grosso di quello di Ruggine: convertitore e minimo crescono con lui
    let fissi = A.filter(a => !a.sterza); if (!fissi.length) fissi = [A[A.length - 1]]; this.interasse = A[0].z - fissi.reduce((s, a) => s + a.z, 0) / fissi.length;
    this.aiuto = true; this.tVolo = 0; this.nRiprese = 0;        // quante volte è stata rimessa in strada
    this.pos = [0, 0, 0]; this.R = new Float64Array(9); this.quat = [0, 0, 0, 1];
    this.vel = [0, 0, 0]; this.ang = [0, 0, 0];
    this.reset(x, z, rotta, quota);
  }

  /** Il piano su cui sta, o tornerà a stare, questo mezzo: terreno o costruzione. Lo usano tutti: chi si rialza, chi viene ripreso, chi riparte */
  piano(x, y, z, rotta) { return this.mondo.piano(x, y, z, rotta, this.interasse / 2, this.ruote[0].x); }

  /** quota: più o meno a che altezza stava; senza, si parte dal terreno */
  reset(x, z, rotta, quota) {
    const { y: y0, n } = this.piano(x, quota ?? this.mondo.altezza(x, z), z, rotta), y = y0 + 0.12;
    const J = this.J, bi = this.mondo.bi;
    // allinea al terreno: quaternione rotta * inclinazione
    const s = Math.sin(rotta / 2), c = Math.cos(rotta / 2);
    const ax = n[2], az = -n[0], w = 1 + n[1], l = Math.hypot(ax, w, az);
    const tx = ax / l, tz = az / l, tw = w / l;
    this._q.Set(tx * c - tz * s, tw * s, tz * c + tx * s, tw * c);
    this._p.Set(x, y, z);
    bi.SetPositionAndRotation(this.corpo.GetID(), this._p, this._q, J.EActivation_Activate);
    this._f.Set(0, 0, 0);
    this.corpo.SetLinearVelocity(this._f); this.corpo.SetAngularVelocity(this._f);
    for (const r of this.ruote) { r.omega = r.u = r.w = 0; r.lung = r.veraPrec = r.asse.attacco - r.r; }
    this.giriRad = this.P.motore.minimo / RPM;
    this.marcia = 1; this.tCambio = 0; this.tAttesa = 0; this.tRetro = 0;
    this.ster = 0; this.gas = 0; this.freno = 0; this.sterzoReale = 0;
    this.burnout = false; this.tRovescia = 0; this.velocita = 0; this.scoppio = 0; this.spinta = 0; this.gasP = 0;
    this.gTrasl = [0, 0, 0]; this.carico = 0; this.gasTenuto = 0; this.accF = 0; this.vPrec = 0;
    this.ancora = [x, z]; this.tSu = this.tGiu = this.tSospesa = 0; this.giaQui = false; this.buoni = []; this.tBuono = 0;
    this.piega = this.imp = this.caduta = this.colpoSubito = 0; this.alza = this.velPrima = null; this.rollio = this.rollaccel = this.muso = 0; // solo per la moto: inclinazione voluta, impennata voluta (negativa: coda su), da quanto è per terra
    this.leggi();
  }

  leggi() {
    const p = this.corpo.GetPosition(); this.pos[0] = p.GetX(); this.pos[1] = p.GetY(); this.pos[2] = p.GetZ();
    const q = this.corpo.GetRotation(); const x = q.GetX(), y = q.GetY(), z = q.GetZ(), w = q.GetW();
    this.quat[0] = x; this.quat[1] = y; this.quat[2] = z; this.quat[3] = w;
    const R = this.R; // colonne: sinistra (X), su (Y), avanti (Z)
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + z * w); R[2] = 2 * (x * z - y * w);
    R[3] = 2 * (x * y - z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + x * w);
    R[6] = 2 * (x * z + y * w); R[7] = 2 * (y * z - x * w); R[8] = 1 - 2 * (x * x + y * y);
    const v = this.corpo.GetLinearVelocity(); this.vel[0] = v.GetX(); this.vel[1] = v.GetY(); this.vel[2] = v.GetZ();
    const a = this.corpo.GetAngularVelocity(); this.ang[0] = a.GetX(); this.ang[1] = a.GetY(); this.ang[2] = a.GetZ();
  }

  forza(fx, fy, fz, px, py, pz) {
    this._f.Set(fx, fy, fz); this._p.Set(px, py, pz); this.corpo.AddForce(this._f, this._p);
  }

  /** Un passo fisso. com = { sterzo: -1 (sinistra)..1 (destra), gas: 0..1, freno: 0..1 } */
  passo(dt, com) {
    this.leggi(); const W = this.P.moto; if (W && this.cade(dt)) return;
    const { P, R, pos, vel, ang, mondo } = this;
    const vAv = vel[0] * R[6] + vel[1] * R[7] + vel[2] * R[8];
    this.velocita = vAv;
    const vAss = Math.hypot(vel[0], vel[1], vel[2]);

    // --- pedali: marcia avanti, retro, burnout -------------------------------------------
    let gas = lim(com.gas, 0, 1), freno = lim(com.freno, 0, 1);
    this.burnout = this.marcia > 0 && gas > 0.25 && freno > 0.25 && Math.abs(vAv) < 4;
    if (this.marcia > 0) {
      this.tRetro = freno > 0.15 && gas < 0.05 && vAss < 0.9 ? this.tRetro + dt : 0;
      if (this.tRetro > 0.38) { this.marcia = -1; this.tRetro = 0; this.tCambio = 0.2; }
    } else if (gas > 0.05 && vAv > -1.2) { this.marcia = 1; this.tCambio = 0.2; }
    // in retromarcia i pedali si scambiano; finché va ancora avanti il freno continua a frenare
    if (this.marcia < 0) { const g = gas, f = freno; gas = f * 0.8; freno = vAv > 0.15 ? Math.max(g, f) : g; if (W) gas *= lim((3.4 + vAv) / 1.2, 0, 1); } // la moto all'indietro si spinge con i piedi
    this.gas = gas; this.freno = freno;
    // senza pedali, quasi ferma: si ferma del tutto e resta lì, anche in salita
    const libero = gas < 0.02 && freno < 0.02, fermo = libero && (vAss < 1.5 || this.spento), quasi = libero && vAss < 4.5;

    // --- contatto delle ruote -------------------------------------------------------------
    let muMedia = 0, picMedia = 0, aTerra = 0;
    // la moto piegata poggia sul fianco della gomma: gz, gx sono la sinistra in piano, sr di quanto la testa della ruota pende da quella parte
    const gl = Math.hypot(R[6], R[8]) || 1, gx = R[8] / gl, gz = -R[6] / gl, sr = W ? R[3] * gx + R[5] * gz : 0, cp = W ? R[4] / Math.max(.3, Math.hypot(R[1], R[4])) : 1;
    for (const o of this.ruote) {
      const S = o.asse, r = o.r, lmin = S.attacco - r - S.su, lmax = S.attacco - r + S.giu;
      const ax = pos[0] + R[0] * o.x + R[3] * S.attacco + R[6] * o.z;
      const ay = pos[1] + R[1] * o.x + R[4] * S.attacco + R[7] * o.z;
      const az = pos[2] + R[2] * o.x + R[5] * S.attacco + R[8] * o.z;
      let lung = lmax, tocca = false;
      if (R[4] > 0.25) {
        // la ruota è un cilindro: si prova il profilo su 5 punti e vince il più alto
        let cima = -1e9, best = 0;
        const hx = ax - R[3] * o.lung - gx * sr * r, hz = az - R[5] * o.lung - gz * sr * r;
        for (let k = -2; k <= 2; k++) {
          const d = k * 0.36 * r, sx = hx + R[6] * d, sz = hz + R[8] * d;
          const h = mondo.suolo(sx, sz) + Math.sqrt(r * r - d * d) * cp - R[7] * d;
          if (h > cima) { cima = h; best = d; }
        }
        for (let k = -1; k <= 1; k++) {                 // rocce e oggetti fissi
          const d = k * 0.55 * r, L = lmax + r + 0.5;
          const ox = ax + R[3] * 0.5 + R[6] * d, oy = ay + R[4] * 0.5 + R[7] * d, oz = az + R[5] * 0.5 + R[8] * d;
          const f = mondo.raggio(ox, oy, oz, -R[3] * L, -R[4] * L, -R[5] * L);
          if (f >= 0) { const h = oy - R[4] * L * f + Math.sqrt(r * r - d * d) * 0.98 * cp - R[7] * d; if (h > cima) { cima = h; best = d; } }
        }
        const l = (ay - cima) / R[4];
        if (l < lmax) { tocca = true; lung = l; }
        const bx = hx + R[6] * best, bz = hz + R[8] * best, n = mondo.normale(bx, bz);
        o.nx = n[0]; o.ny = n[1]; o.nz = n[2];
        o.cx = hx; o.cz = hz; o.cy = ay - R[4] * lung - r * cp;
        mondo.superficie(bx, bz, o.sup);
      }
      o.lung = Math.max(lung, lmin - 0.10);
      o.velCompr = lim((o.veraPrec - lung) / dt, -4, 4); o.veraPrec = lung; // dalla distanza vera, anche quando la corsa è finita: se no, a fondo, lo smorzamento sparirebbe
      const era = o.aTerra; o.aTerra = tocca;
      o.compr = lmax - o.lung;
      o.colpo = Math.max(o.colpo, Math.max(0, o.velCompr - 0.9) * (era ? 0.7 : 1));
    }

    // --- forze delle sospensioni ----------------------------------------------------------
    // la molla è già caricata: a riposo regge il peso della sua ruota
    const interasse = this.interasse, zb = P.baricentro[2], nr = this.ruote.length, Fz0 = this.Fz0, scalaN = Fz0 / 4170;
    for (let i = 0; i < nr; i++) {
      const o = this.ruote[i], altra = this.ruote[i ^ 1], S = o.asse, lRip = S.attacco - o.r, lmin = lRip - S.su;
      if (!o.aTerra) { o.carico = 0; continue; }
      let F = S.peso + S.molla * (lRip - o.lung) + (o.velCompr > 0 ? S.compr : S.estens) * o.velCompr;
      F += S.barra * (altra.lung - o.lung);
      if (o.lung < lmin + 0.03) F += S.finecorsa * (lmin + 0.03 - o.lung) * (o.velCompr >= 0 ? 1 : Math.max(0.2, 1 + o.velCompr)); // il tampone di gomma si schiaccia con forza e torna piano: dopo un salto non rimbalza via
      o.carico = lim(F, 0, Fz0 * 10);
    }

    // --- sterzo ---------------------------------------------------------------------------
    for (const o of this.ruote) {
      const s = o.sup; let mu = 0, sc = 0, kp = 0, ap = 0, rot = 0, sca = 0;
      for (let k = 0; k < NS; k++) if (s[k] > 0) { const q = SUPERFICI[k], w = s[k]; mu += w * q.aderenza; sc += w * q.scivola; kp += w * q.slipPicco; ap += w * q.angoloPicco; rot += w * q.rotolamento; sca += w * q.scavo; }
      o.mu = mu; o.sc = sc; o.kp = kp; o.ap = Math.tan(ap * GR); o.rot = rot; o.scavo = sca;
      if (o.aTerra) aTerra++;
      if (o.ant) { muMedia += mu / 2; picMedia += o.ap / 2; }
    }
    const v = Math.max(Math.abs(vAv), 0.1), Z = P.sterzo, imb = W ? ang[1] : ang[0] * R[3] + ang[1] * R[4] + ang[2] * R[5];
    const lento = lim(v / 42, 0, 1);
    const rap = com.sterzo === 0 || com.sterzo * this.ster < 0 ? Z.ritorno : mix(Z.andata, Z.andataVeloce, lento);
    const d = com.sterzo - this.ster, passoS = rap * dt * (0.35 + 0.65 * Math.min(1, Math.abs(d) * 2.2));
    this.ster += lim(d, -passoS, passoS);
    const limite = Math.atan(interasse * muMedia * GRAVITA / (v * v)) + picMedia * mix(Z.margine, Z.margine * 0.72, lento);
    const amax = Math.min(Z.angoloMax * GR, limite);
    // velocità laterale all'asse anteriore: le ruote tendono da sole a seguire la traiettoria
    const vSx = vel[0] * R[0] + vel[1] * R[1] + vel[2] * R[2];
    const beta = Math.atan2(vSx, Math.max(vAv, 2));
    const auto = vAv > 3 ? Z.autoallineamento * lim((vAv - 3) / 6, 0, 1) * lim(beta + imb * 1.0 * (this.assi[0].z / Math.max(vAv, 4)), -0.6, 0.6) : 0;
    const quanto = W ? this.equilibrio(dt, v, vAv, muMedia, aTerra, imb, fermo) : this.ster, bersaglio = lim(-quanto * amax + auto, -Z.angoloMax * GR, Z.angoloMax * GR); // positivo = sinistra
    this.sterzoReale += lim(bersaglio - this.sterzoReale, -6 * dt, 6 * dt);

    // --- aiuto alla stabilità -------------------------------------------------------------
    let taglio = 1;
    if (this.aiuto && this.marcia > 0 && !this.burnout) {
      let sm = 0; for (const [, s, d] of this.motrici) sm = Math.max(sm, Math.abs(s.slipLong) / s.kp, Math.abs(d.slipLong) / d.kp);
      if (W && Math.abs(this.rollio) > .15) for (const o of this.ruote) if (!o.ant && o.mu > .62) sm = Math.max(sm, o.slip * .95); // in piega il gas si dosa da solo
      if (vAv > 0.5) taglio = 1 - P.aiuto.tagliaGas * lim((sm - 1.1) / (P.aiuto.slipMax - 1.1), 0, 1);
      if (W ? vAv > 4 && aTerra > 0 : vAv > 5 && aTerra >= nr - 1) {
        const rif = lim(vAv * Math.tan(this.sterzoReale) / (interasse + 0.0035 * vAv * vAv), -muMedia * GRAVITA / vAv, muMedia * GRAVITA / vAv);
        let e = imb - rif; const soglia = 0.12;
        e = Math.abs(e) < soglia ? 0 : e - Math.sign(e) * soglia;
        const tm = P.aiuto.massimo || 6500, T = -lim(e * P.aiuto.imbardata, -tm, tm) * (Math.abs(imb) > Math.abs(rif) || imb * rif < 0 ? 1 : 0.15);
        if (W) { const b = Math.abs(beta) > .30 ? beta - Math.sign(beta) * .30 : 0, d = aTerra < nr ? 1 : .35, U = lim(-e * P.aiuto.imbardata * (Math.abs(imb) > Math.abs(rif) || imb * rif < 0 ? 1 : d) + b * 900, -tm, tm); this._f.Set(0, U, 0); } else this._f.Set(R[3] * T, R[4] * T, R[5] * T); this.corpo.AddTorque(this._f); // moto: attorno alla verticale, e mai troppo di traverso
      }
    }
    // in volo il muso segue la traiettoria e il rollio si spegne piano: si ricade sulle ruote
    this.tVolo = aTerra ? 0 : this.tVolo + dt;
    if (W) this.inAria(dt, gas, freno, beta); else if (this.aiuto && this.tVolo > 0.1 && R[4] > 0.2) {
      const K = P.aiuto.volo ?? 1, muso = Math.asin(lim(R[7], -1, 1)) - lim(Math.atan2(vel[1], Math.max(Math.hypot(vel[0], vel[2]), 6)), -0.25, 0.25), rollio = Math.atan2(R[1], R[4]);
      const wx = ang[0] * R[0] + ang[1] * R[1] + ang[2] * R[2], wz = ang[0] * R[6] + ang[1] * R[7] + ang[2] * R[8], ax = K * (3 * muso - 2.2 * wx) * dt, az = K * (-3 * rollio - 2.2 * wz) * dt;
      this._f.Set(ang[0] + R[0] * ax + R[6] * az, ang[1] + R[1] * ax + R[7] * az, ang[2] + R[2] * ax + R[8] * az); this.corpo.SetAngularVelocity(this._f);
    }
    this.gasEff = gas * taglio;
    if (this.gasP > 0.8 && gas < 0.3 && this.marcia > 0 && this.giriRad * RPM > P.motore.limite * 0.62) this.scoppio = 1; this.gasP += lim(gas - this.gasP, -dt * 3, dt * 3); // ritorno di fiamma quando si alza il piede di colpo

    // --- direzioni di contatto ------------------------------------------------------------
    const cm = [pos[0] + R[3] * P.baricentro[1] + R[6] * zb, pos[1] + R[4] * P.baricentro[1] + R[7] * zb, pos[2] + R[5] * P.baricentro[1] + R[8] * zb];
    for (const o of this.ruote) {
      const a = o.asse.sterza ? o.asse.sterza * this.sterzoReale * (1 + 0.10 * this.sterzoReale * Math.sign(o.x)) : 0;
      o.sterzo = a;
      const ca = Math.cos(a), sa = Math.sin(a);
      let fx = R[6] * ca + R[0] * sa, fy = R[7] * ca + R[1] * sa, fz = R[8] * ca + R[2] * sa; if (W) { fx = R[6] * ca + gx * sa; fy = R[7] * ca; fz = R[8] * ca + gz * sa; }
      const dn = fx * o.nx + fy * o.ny + fz * o.nz; fx -= dn * o.nx; fy -= dn * o.ny; fz -= dn * o.nz;
      const l = Math.hypot(fx, fy, fz) || 1; o.fx = fx / l; o.fy = fy / l; o.fz = fz / l;
      // sinistra = su x avanti
      o.lx = o.ny * o.fz - o.nz * o.fy; o.ly = o.nz * o.fx - o.nx * o.fz; o.lz = o.nx * o.fy - o.ny * o.fx;
      const rx = o.cx - cm[0], ry = o.cy - cm[1], rz = o.cz - cm[2];
      let w0 = ang[0], w1 = ang[1], w2 = ang[2]; if (W) { const q = w0 * R[6] + w1 * R[7] + w2 * R[8]; w0 -= q * R[6]; w1 -= q * R[7]; w2 -= q * R[8]; } // mentre si piega le ruote le scappano di sotto: non è una sbandata
      const px = vel[0] + w1 * rz - w2 * ry, py = vel[1] + w2 * rx - w0 * rz, pz = vel[2] + w0 * ry - w1 * rx;
      o.vLong = px * o.fx + py * o.fy + pz * o.fz; o.vLat = px * o.lx + py * o.ly + pz * o.lz;
      o.somX = 0; o.somY = 0;
    }

    // --- trasmissione + gomme, a sotto-passi ----------------------------------------------
    this.cambia(dt, vAv);
    const h = dt / SOTTO, C = P.cambio, M = P.motore, conv = C.convertitore;
    const rappM = this.marcia > 0 ? C.rapporti[this.marcia - 1] : C.retro, tot = rappM * C.finale;
    const innesto = this.tCambio > 0 ? 0.12 : 1;
    const motrici = this.motrici, nm = motrici.length, fM = this.forteM, rm = this.rm;
    const sterzaFrena = W || this.aiuto && Math.abs(this.ster) > 0.08; // dritti le ruote si bloccano come su un'auto vecchia, sterzando no: se no la freccia non farebbe niente
    let coppiaMot = 0;
    // moto: la frenata si divide da sola secondo il peso sulle ruote, e in piega si addolcisce; così frenando in curva non parte per la tangente
    let frenata = 0, pesoR = 1; if (W) { pesoR = 0; for (const o of this.ruote) { frenata += o.asse.freno; pesoR += o.carico; } frenata *= freno * (1 - .62 * lim(Math.abs(this.rollio) / .75, 0, 1)); pesoR = Math.max(pesoR, Fz0); }
    for (let k = 0; k < SOTTO; k++) {
      const giri = this.giriRad * RPM;
      let cop = interp(M.coppia, giri) * this.gasEff * (this.tCambio > 0 ? 0.25 : 1);
      if (giri > M.limite) cop = 0;
      const minimoAiuto = giri < M.minimo ? (M.minimo - giri) * 1.2 * fM : 0;
      const attr = (M.attrito[0] + M.attrito[1] * giri) * (1 - 0.6 * this.gasEff);
      const Te = cop + minimoAiuto - attr;
      coppiaMot += Te / SOTTO;
      let wm = 0; for (const [a, s, d] of motrici) wm += (s.omega + d.omega) * 0.5 / nm * a.r / rm; // assi con ruote diverse: ognuno ha il suo rapporto
      const wt = wm * tot, sr = wt / Math.max(this.giriRad, 20);
      const f = sr < 0 ? 1 : sr < 1 ? 1 - Math.pow(sr, 7) : -Math.min(1, (sr - 1) * 5);
      const Tp = conv.capacita * this.giriRad * this.giriRad * f * innesto;
      const molt = sr < 0.88 ? mix(conv.moltiplica, 1, Math.max(0, sr) / 0.88) : 1;
      const Tl = sr > 0.86 && this.tCambio <= 0 ? lim(conv.blocco * fM * (this.giriRad - wt), -260 * fM, 420 * fM) * lim((sr - 0.86) / 0.06, 0, 1) : 0;
      this.giriRad = Math.max(40, this.giriRad + (Te - Tp - Tl) / M.inerzia * h);
      const Td = (Tp * molt + Tl) * tot * C.rendimento * 0.5, D = C.differenziale, bl = D.precarico + D.massimo * this.gasEff;
      // coppia a ogni ruota: quota dell'asse, blocco fra sinistra e destra, blocco fra gli assi
      for (const [a, s, d] of motrici) { const q = a.r / rm, Tb = lim((s.omega - d.omega) * D.rigidezza, -bl, bl), Tc = nm > 1 ? lim((wm - (s.omega + d.omega) * 0.5 * q) * (D.centrale ?? D.rigidezza), -bl, bl) : 0, Ta = this.burnout && s.ant ? 0 : Td * a.trazione * q; s.coppia = Ta - Tb + Tc; d.coppia = Ta + Tb + Tc; }

      for (const o of this.ruote) {
        let T = o.coppia, Fx = 0; const r = o.r;
        if (o.aTerra) {
          // gomma come una spazzola elastica: funziona anche da fermi, senza vibrare
          const vx = o.omega * r - o.vLong, vy = -o.vLat, va = Math.abs(o.vLong), L = P.ruota.rilassamento;
          o.u = (o.u + vx * h) / (1 + va * h / L); o.w = (o.w + vy * h) / (1 + va * h / L);
          let sl = o.u / L / o.kp, st = o.w / L / o.ap, rho = Math.hypot(sl, st);
          const tetto = Math.max(1.15, Math.hypot(vx / o.kp, vy / o.ap) / Math.max(va, 0.8));
          if (rho > tetto) { const q = tetto / rho; o.u *= q; o.w *= q; sl *= q; st *= q; rho = tetto; }
          const mu = o.mu * o.asse.aderenza * lim(1 - P.ruota.sensibilitaCarico * (o.carico / Fz0 - 1), 0.6, 1.15);
          const F = mu * o.carico * curva(rho, o.sc), inv = rho > 1e-6 ? 1 / rho : 0;
          Fx = F * sl * inv; let Fy = F * st * inv;
          const sm = lim(1 - va / 4, 0, 1);              // smorzamento a bassa velocità
          if (sm > 0 && rho < 1.1) { const q = 2600 * scalaN * sm, m = 900 * scalaN; Fx += lim(vx * q, -m, m); Fy += lim(vy * q, -m, m); }
          o.somX += Fx; o.somY += Fy;
          o.slip = rho; o.slipLong = o.u / L; o.slipLat = o.w / L; o.vScorr = Math.hypot(vx, vy);
        } else { o.u *= 0.9; o.w *= 0.9; o.slip = 0; o.slipLong = 0; o.slipLat = 0; o.vScorr = 0; }
        T -= Fx * r;
        o.omega += T / o.asse.inerzia * h;
        let fr = W ? (this.burnout && !o.ant ? 0 : frenata * o.carico / pesoR) : freno * (this.burnout && !o.ant ? 0 : o.asse.freno);
        if (fermo) fr = P.freni.stazionamento; else if (quasi) fr = P.freni.accompagna;
        else if (sterzaFrena && o.aTerra && (W && o.slip > 1 && o.slipLong * o.vLong < -.35 * o.kp * Math.abs(o.vLong) || o.slipLong * Math.sign(o.vLong) < -1.1 * o.kp) && Math.abs(o.vLong) > 2) fr *= 0.3; // freno e freccia insieme: la ruota torna a girare quel tanto che basta per curvare
        fr += 4;                                         // attrito dei cuscinetti
        const df = fr / o.asse.inerzia * h;
        o.omega = Math.abs(o.omega) <= df ? 0 : o.omega - Math.sign(o.omega) * df;
      }
    }
    this.coppiaMot = coppiaMot;
    this.carico = lim(this.gasEff * 0.85 + (this.tCambio > 0 ? -0.5 : 0.15), 0, 1);

    // --- applica le forze alla cassa ------------------------------------------------------
    let tr = 0; // moto: coppia di rollio fatta dalle gomme
    for (const o of this.ruote) {
      o.angolo += o.omega * dt;
      o.bloccata = o.aTerra && Math.abs(o.omega) < 0.5 && Math.abs(o.vLong) > 2.5 && freno > 0.1;
      if (!o.aTerra) continue;
      const Fx = o.somX / SOTTO, Fy = o.somY / SOTTO, N = o.carico;
      const vm = Math.hypot(o.vLong, o.vLat);
      // rotolamento + scavo: nella sabbia si affonda, e di traverso ancora di più
      const res = N * (o.rot + o.scavo * lim(Math.abs(o.slipLat) * 1.4 + Math.abs(o.slipLong) * 0.25, 0, 1.2)) * Math.tanh(vm / 0.5) / Math.max(vm, 0.01);
      const a = Fx - res * o.vLong, b = Fy - res * o.vLat;
      if (W) { // si spinge nel piano del baricentro: così il gas in piega non la gira, e il rollio lo decide tutto l'equilibrio
        const k = (cm[0] - o.cx) * gx + (cm[2] - o.cz) * gz, X = o.cx + gx * k, Z = o.cz + gz * k, A = o.nx * N + o.fx * a + o.lx * b, B = o.ny * N + o.fy * a + o.ly * b, C = o.nz * N + o.fz * a + o.lz * b, rx = X - cm[0], ry = o.cy - cm[1], rz = Z - cm[2];
        tr += (ry * C - rz * B) * R[6] + (rz * A - rx * C) * R[7] + (rx * B - ry * A) * R[8]; this.forza(A, B, C, X, o.cy, Z); continue;
      }
      this.forza(o.nx * N + o.fx * a + o.lx * b, o.ny * N + o.fy * a + o.ly * b, o.nz * N + o.fz * a + o.lz * b, o.cx, o.cy, o.cz);
    }
    if (W) {
      const T = this.rollaccel * P.inerzia[2] - tr; this._f.Set(R[6] * T, R[7] * T, R[8] * T); this.corpo.AddTorque(this._f);
      // piegandosi il baricentro scende e risale insieme alla moto: senza, a ogni piega le ruote si scaricherebbero e perderebbero presa
      if (aTerra > 2) { const wz = ang[0] * R[6] + ang[1] * R[7] + ang[2] * R[8], a = -P.baricentro[1] * (Math.sin(this.rollio) * this.rollaccel + Math.cos(this.rollio) * wz * wz); this._f.Set(0, P.massa * lim(a, -12, 12), 0); this.corpo.AddForce(this._f); }
    }
    const q = 0.5 * 1.15 * vAss, cx = P.aereo.cxA;
    this._f.Set(-q * cx * vel[0], -q * cx * vel[1] , -q * cx * vel[2]); this.corpo.AddForce(this._f);
    // turbina: spinge la cassa, non le ruote; ci mette un attimo ad arrivare e a spegnersi
    if (P.razzo) { const g = this.marcia > 0 && !this.burnout ? lim((gas - P.razzo.da) / (1 - P.razzo.da), 0, 1) : 0; this.spinta += lim(g - this.spinta, -dt / P.razzo.spegne, dt / P.razzo.accende); const F = this.spinta * P.razzo.forza; if (F > 1) { this._f.Set(R[6] * F, R[7] * F, R[8] * F); this.corpo.AddForce(this._f); } }
    if (P.aereo.schiaccia) { const F = -P.aereo.schiaccia * vAv * vAv; this._f.Set(R[3] * F, R[4] * F, R[5] * F); this.corpo.AddForce(this._f); }

    if (this.spento && W && Math.abs(this.piega - this.rollio) > .02 && aTerra > 1) { this._f.Set(0, vel[1], 0); this.corpo.SetLinearVelocity(this._f); } // si sta appoggiando sul cavalletto
    else if (this.spento && aTerra > 1) { const k = vAss < 2.5 && aTerra > 2 ? 0 : Math.exp(-dt * 4); this._f.Set(vel[0] * k, vel[1] * k, vel[2] * k); this.corpo.SetLinearVelocity(this._f); if (!k) this.corpo.SetAngularVelocity(this._f); } // lasciato lì: marcia inserita e sasso sotto la ruota, non scappa nemmeno sui pendii
    if (W && fermo && !this.spento && vAss < .6 && aTerra > 2) { const k = vAss < .3 ? 0 : Math.exp(-dt * 25); this._f.Set(vel[0] * k, vel[1], vel[2] * k); this.corpo.SetLinearVelocity(this._f); } // ferma: un piede a terra la tiene
    if (this.spento) return; // e resta com'è, anche rovesciato: ci pensa chi ci risale
    // ribaltata da troppo tempo: si rimette in piedi da sola (nessun tasto in più)
    this.tRovescia = R[4] < 0.35 && vAss < 2.5 ? this.tRovescia + dt : 0;
    if (this.tRovescia > 2.2) {
      const a = Math.atan2(R[6], R[8]); if (this.giaQui || this.piano(...pos, a).n[1] < 0.8) return this.riprendi(); // qui ricadrebbe
      const buoni = this.buoni; this.reset(pos[0], pos[2], a, pos[1]); this.giaQui = true; this.buoni = buoni;
    }
    this.libera(dt, com, aTerra, vAv, vAss);
  }

  // ---- la moto ---------------------------------------------------------------------------------
  /** Tiene in piedi la moto: decide quanto piegare e quanto alzare la ruota. Restituisce quanto sterzo dare (-1..1): da piano comanda il manubrio, veloce comanda la piega */
  equilibrio(dt, v, vAv, mu, aTerra, imb, fermo) {
    const { P, R, ang } = this, W = P.moto, G = GRAVITA, r = this.rollio = Math.atan2(R[1], R[4]), wz = ang[0] * R[6] + ang[1] * R[7] + ang[2] * R[8], avanti = Math.max(0, vAv);
    const aMax = Math.min(G * Math.tan(W.piega * GR), mu * G * .97) * (1 - .42 * this.freno * (vAv > 0 ? 1 : 0)), pm = Math.atan(Math.min(aMax, avanti * avanti * Math.tan(P.sterzo.angoloMax * GR) / this.interasse) / G);
    let voluta = 0; if (this.spento) voluta = -W.posa * GR; else if (!aTerra) voluta = this.ster * .22; else voluta = (this.ster * pm * .8 - lim(Math.atan(avanti * imb / G), -pm, pm) * .2) * lim((avanti - 1) / 3, 0, 1);
    const d = (voluta - this.piega) * Math.min(1, dt * 11), lesto = (this.spento ? .7 : 3.4) * dt; this.piega += lim(d, -lesto, lesto);
    this.rollaccel = lim(110 * (this.piega - r) - 19 * wz, -75, 75);
    // muso su e coda su, rispetto alla strada sotto la ruota che resta giù
    const A = this.ruote[0].aTerra || this.ruote[1].aTerra, D = this.ruote[2].aTerra || this.ruote[3].aTerra, o = D ? this.ruote[2] : this.ruote[0], hl = Math.hypot(R[6], R[8]) || 1, strada = Math.atan2(-(o.nx * R[6] + o.nz * R[8]) / hl, o.ny), su = Math.asin(lim(R[7], -1, 1)) - strada; this.muso = su;
    let vuole = 0; if (this.aiuto && !this.spento && D && this.marcia === 1 && this.gas > .9 && v > 1.2 && this.tCambio <= 0) vuole = W.impenna * GR * (1 - Math.min(1, Math.abs(this.ster) * 1.6)) * lim((v - 1.2) / 3, 0, 1);
    else if (this.aiuto && A && this.marcia > 0 && this.freno > .85 && vAv > 1.5 && vAv < 12 && mu > .72) vuole = -W.coda * GR * (1 - Math.min(1, Math.abs(this.ster) * 1.6)) * lim(vAv / 5, 0, 1);
    this.imp += lim(vuole - this.imp, -(vuole < 0 ? .5 : 1.4) * dt, (this.imp < 0 ? 1.4 : .55) * dt);
    if (aTerra && A !== D || this.imp > .01 || this.imp < -.01) {
      const wx = ang[0] * R[0] + ang[1] * R[1] + ang[2] * R[2], k = Math.min(1, dt * 38), vai = (su - this.imp) * 5.5; let w = wx; // wx positiva: muso giù
      if (D && this.imp > .01 && (vai < wx || !A) || A && this.imp < -.01 && vai > wx) w += (vai - wx) * k;
      if (D && !A) { if (su > W.mai * GR) w = Math.max(w, wx + (Math.max(1.2, (su - W.mai * GR) * 9) - wx) * Math.min(1, dt * 60)); else w = Math.min(w, Math.max(wx - 30 * dt, 1.7)); }
      if (A && !D && su < -W.mai * .6 * GR) w = Math.min(w, wx + (-1.2 - wx) * Math.min(1, dt * 60));
      if (w !== wx) this.gira(0, w - wx);
    }
    void fermo; const veloce = lim((avanti - 3.5) / 6, 0, 1) * .9; return mix(this.ster, lim(r / Math.max(pm, .12), -1.05, 1.05), aTerra ? veloce : 0);
  }
  /** Aggiunge velocità di rotazione attorno a un asse della moto (0 sinistra, 3 su, 6 avanti) */
  gira(k, w) { const { ang, R } = this; for (let i = 0; i < 3; i++) ang[i] += R[k + i] * w; this._f.Set(ang[0], ang[1], ang[2]); this.corpo.SetAngularVelocity(this._f); }
  /** In volo: il muso segue la traiettoria, il gas lo alza e il freno lo abbassa; la moto si raddrizza da sola verso dove sta andando */
  inAria(dt, gas, freno, beta) {
    if (this.tVolo < .06) return; const { R, vel, ang, P } = this, K = P.aiuto.volo, vh = Math.hypot(vel[0], vel[2]), muso = Math.asin(lim(R[7], -1, 1)) - lim(Math.atan2(vel[1], Math.max(vh, 6)), -.45, .35) - (gas > .3 ? .09 : 0) + (freno > .3 ? .24 : 0);
    const wx = ang[0] * R[0] + ang[1] * R[1] + ang[2] * R[2]; this.gira(0, K * (4.5 * muso - 3 * wx) * dt); if (vh > 4) this.gira(3, (lim(beta, -.8, .8) * 5 - 3.2 * ang[1]) * dt);
  }
  /** Va giù solo per un urto forte o se ricade molto storta; poi scivola e si rialza da sola. Vero se per questo passo ha già fatto tutto */
  cade(dt) {
    const { P, R, vel, ang, pos } = this, W = P.moto, J = this.J, p = this.velPrima, v = Math.hypot(...vel);
    if (this.alza) { // chi guida la tira su, sul posto
      const A = this.alza; A.t = Math.min(1, A.t + dt / .75); const k = A.t * A.t * (3 - 2 * A.t), s = A.q0.reduce((a, x, i) => a + x * A.q1[i], 0) < 0 ? -1 : 1, q = A.q0.map((x, i) => mix(x * s, A.q1[i], k)), l = Math.hypot(...q); this._q.Set(q[0] / l, q[1] / l, q[2] / l, q[3] / l); this._p.Set(...A.p0.map((x, i) => mix(x, A.p1[i], k)));
      this.mondo.bi.SetPositionAndRotation(this.corpo.GetID(), this._p, this._q, J.EActivation_Activate); this._f.Set(0, 0, 0); this.corpo.SetLinearVelocity(this._f); this.corpo.SetAngularVelocity(this._f);
      if (A.t >= 1) { this.alza = null; this.caduta = 0; this.velPrima = null; this.piega = this.imp = this.colpoSubito = 0; for (const o of this.ruote) { o.lung = o.veraPrec = o.asse.attacco - o.r; o.omega = o.u = o.w = 0; } } return true;
    }
    if (!this.caduta) {
      if (p) { const perso = Math.hypot(...p) - v, dv = Math.hypot(p[0] - vel[0], p[2] - vel[2]); this.colpoSubito = this.colpoSubito * Math.exp(-dt * 14) + (perso > .35 ? Math.min(dv, perso * 1.6) : 0); } this.velPrima = [...vel];
      const vh = Math.hypot(vel[0], vel[2]), r = Math.atan2(R[1], R[4]), dritta = vh < 7 ? 1 : (vel[0] * R[6] + vel[2] * R[8]) / vh, tocca = this.tVolo > .25 && pos[1] - this.mondo.suolo(pos[0], pos[2]) < .12;
      this.tAtterra = this.tVolo > .2 ? .35 : Math.max(0, (this.tAtterra || 0) - dt); // ricadendo dritti da un salto si prende una botta, ma non si cade
      const giu = this.colpoSubito > W.cade * (this.tAtterra > 0 && Math.abs(r) < .75 && this.mondo.urti.every(u => u.liv === 0) ? 2.2 : 1) ? 'urto' : R[4] < .25 ? 'rovesciata' : tocca && (Math.abs(r) > 1.05 || Math.abs(dritta) < .45) ? 'storta' : ''; if (!giu) return false;
      this.caduta = dt; this.motivo = giu; this.nCadute = (this.nCadute || 0) + 1; this.verso = Math.abs(r) > .08 ? Math.sign(r) : ang[1] > 0 ? 1 : -1; this.marcia = 1; this.tRetro = this.tCambio = 0;
    }
    // per terra: le ruote non tengono più, striscia sul fianco
    this.caduta += dt; const r = Math.atan2(R[1], R[4]), wz = ang[0] * R[6] + ang[1] * R[7] + ang[2] * R[8]; if (this.caduta < .8 && Math.abs(r) < 1.35) this.gira(6, (this.verso * 4.2 - wz) * Math.min(1, dt * 14));
    this.velocita = vel[0] * R[6] + vel[1] * R[7] + vel[2] * R[8]; this.gas = this.freno = this.gasEff = 0; this.ster *= Math.exp(-dt * 4); this.sterzoReale += (this.verso * -.35 - this.sterzoReale) * Math.min(1, dt * 5); this.tVolo = 0; this.rollio = r;
    this.giriRad += (this.P.motore.minimo / RPM - this.giriRad) * Math.min(1, dt * 3); for (const o of this.ruote) { o.aTerra = false; o.carico = o.slip = o.vScorr = o.slipLong = o.slipLat = o.velCompr = 0; o.bloccata = false; o.omega *= Math.exp(-dt * .8); o.angolo += o.omega * dt; o.lung += (o.asse.attacco - o.r + o.asse.giu - o.lung) * Math.min(1, dt * 8); o.sterzo = o.asse.sterza ? this.sterzoReale : 0; }
    const q = .5 * 1.15 * v * P.aereo.cxA; this._f.Set(-q * vel[0], -q * vel[1], -q * vel[2]); this.corpo.AddForce(this._f);
    if (this.caduta > W.giu && v < 2 || this.caduta > 3.4) {
      const m = this.mondo, c = this.corpo.GetCenterOfMassPosition(), x = c.GetX(), z = c.GetZ(), a = Math.hypot(R[6], R[8]) > .2 ? Math.atan2(R[6], R[8]) : Math.atan2(-R[3], -R[5]), { y, n } = this.piano(x, pos[1], z, a), meta = m.t.meta || 1e9; if (this.giaQui || n[1] < .8 || Math.max(Math.abs(x), Math.abs(z)) > meta - 8) { this.riprendi(); return true; } this.giaQui = true;
      const s = Math.sin(a / 2), k = Math.cos(a / 2), l = Math.hypot(n[2], 1 + n[1], n[0]), tx = n[2] / l, tz = -n[0] / l, tw = (1 + n[1]) / l;
      this.alza = { t: 0, p0: [...pos], q0: [...this.quat], p1: [x, y + .03, z], q1: [tx * k - tz * s, tw * s, tz * k + tx * s, tw * k] };
    }
    return true;
  }

  /** Incastrata o fuori dalla mappa: torna dove andava bene (nessun tasto in più). */
  libera(dt, com, aTerra, vAv, vAss) {
    const { pos, R } = this, bordo = Math.max(Math.abs(pos[0]), Math.abs(pos[2])), meta = this.mondo.t.meta || 1e9;
    if (Math.hypot(pos[0] - this.ancora[0], pos[2] - this.ancora[1]) > 3) { this.ancora = [pos[0], pos[2]]; this.tSu = this.tGiu = this.tSospesa = 0; this.giaQui = false; }
    else if (vAss < 1.5) { // si preme un pedale e non si va da nessuna parte (rovesciato è un'altra cosa: si raddrizza dov'è, ci pensa tRovescia)
      const su = com.gas > 0.3 && com.freno <= 0.3, giu = com.freno > 0.3 && com.gas <= 0.3; if (su) this.tSu += dt; if (giu) this.tGiu += dt;
      this.tSospesa = R[4] < .35 ? 0 : aTerra < 2 || ((su || giu) && this.motrici.every(([, s, d]) => !s.aTerra && !d.aTerra)) ? this.tSospesa + dt : 0;
    }
    this.tBuono = aTerra === this.ruote.length && R[4] > 0.93 && vAv > 4 && bordo < meta - 25 ? this.tBuono + dt : 0;
    if (this.tBuono > 0.7) { this.tBuono = 0; this.buoni.push([pos[0], pos[2], Math.atan2(R[6], R[8]), pos[1]]); if (this.buoni.length > 2) this.buoni.shift(); }
    // ruote in aria: subito. Provati avanti e indietro: 6 secondi in tutto. Sempre dalla stessa parte: più tardi, magari sta solo spingendo un muro
    if (this.tSospesa > 2.3 || (Math.min(this.tSu, this.tGiu) > 1.5 && this.tSu + this.tGiu > 6) || Math.max(this.tSu, this.tGiu) > 12 || bordo > meta - 4) this.riprendi();
  }

  /** All'ultimo punto buono; se da lì non è più ripartita, sul punto di strada più vicino. */
  riprendi() {
    let p = this.buoni[0]; const { pos } = this;
    if (!p) { let m = 1e9; p = [pos[0], pos[2], Math.atan2(this.R[6], this.R[8]), pos[1]]; for (const q of this.mondo.t.punti || this.mondo.t.percorso || []) { const d = Math.hypot(q.x - pos[0], q.z - pos[2]); if (d < m) { m = d; p = [q.x, q.z, Math.atan2(q.tx, q.tz)]; } } }
    this.nRiprese++; this.reset(...p);
  }

  cambia(dt, vAv) {
    const C = this.P.cambio, M = this.P.motore;
    this.tCambio = Math.max(0, this.tCambio - dt); this.tAttesa = Math.max(0, this.tAttesa - dt);
    // gas "ricordato": alzando il piede un attimo non cambia; accelerazione filtrata: serve a capire se la marcia dopo regge
    const t = this.gas, tenuto = this.gasTenuto = Math.max(t, this.gasTenuto - dt * 0.35);
    this.accF += ((vAv - this.vPrec) / dt - this.accF) * Math.min(1, dt * 4); this.vPrec = vAv;
    if (this.marcia < 1 || this.tCambio > 0 || this.burnout) return;
    let w = 0; for (const [a, s, d] of this.motrici) w += (s.omega + d.omega) * 0.5 / this.motrici.length * a.r / this.rm; const rap = C.rapporti;
    const g = g => w * rap[g - 1] * C.finale * RPM;
    const su = mix(C.salita[0], C.salita[1], tenuto * tenuto * 0.55 + tenuto * 0.45), giu = mix(C.scalata[0], C.scalata[1], t * t);
    const spinta = k => interp(M.coppia, g(k)) * rap[k - 1] * t * C.finale * C.rendimento / (this.rm * this.P.massa);
    const regge = () => t <= 0.2 || g(this.marcia) >= C.salita[1] || this.accF - spinta(this.marcia) + spinta(this.marcia + 1) > -0.05;
    if (this.marcia < rap.length && g(this.marcia) > su && this.tAttesa <= 0 && vAv > w * this.rm * 0.88 && regge()) {
      this.marcia++; this.tCambio = C.tempoCambiata; this.tAttesa = C.attesaMinima; if (t > 0.7) this.scoppio = 1;
    } else if (this.marcia > 1 && g(this.marcia) < giu && g(this.marcia - 1) < C.salita[1] * 0.93 && this.tAttesa <= 0) {
      this.marcia--; this.tCambio = C.tempoCambiata * 0.7; this.tAttesa = C.attesaMinima;
    }
  }

  /** Toglie il mezzo dal mondo (quando si sale su un altro). */
  elimina() { const id = this.corpo.GetID(), bi = this.mondo.bi; bi.RemoveBody(id); bi.DestroyBody(id); }

  get giri() { return this.giriRad * RPM; }
  get kmh() { return Math.abs(this.velocita) * 3.6; }
}
