// Collega il motore fisico Jolt al terreno e all'auto.
export const LIV = { TERRENO: 0, ROCCIA: 1, OGGETTO: 2, AUTO: 3, PALO: 4, PERSONA: 5, OCCHIO: 6, INGOMBRO: 7 }; // INGOMBRO: ruote dei mezzi fermi, che ferma solo chi cammina e la sua telecamera. PERSONA: chi cammina tocca tutto; OCCHIO: la telecamera di chi cammina, che non bada ai pali. PALO: cose sottili (anche le ringhiere dei luoghi), le ruote non ci salgono e la telecamera non se ne accorge

export async function creaFisica(carica, terreno) {
  const J = await carica();
  const st = new J.JoltSettings();
  st.mMaxWorkerThreads = 0; st.mMaxBodies = 5120; st.mMaxBodyPairs = 4096; st.mMaxContactConstraints = 2048;
  const pf = new J.ObjectLayerPairFilterTable(8);
  pf.EnableCollision(LIV.TERRENO, LIV.OGGETTO); pf.EnableCollision(LIV.TERRENO, LIV.AUTO);
  pf.EnableCollision(LIV.ROCCIA, LIV.OGGETTO); pf.EnableCollision(LIV.ROCCIA, LIV.AUTO);
  pf.EnableCollision(LIV.PALO, LIV.OGGETTO); pf.EnableCollision(LIV.PALO, LIV.AUTO);
  pf.EnableCollision(LIV.OGGETTO, LIV.OGGETTO); pf.EnableCollision(LIV.OGGETTO, LIV.AUTO); pf.EnableCollision(LIV.AUTO, LIV.AUTO);
  for (const l of [LIV.TERRENO, LIV.ROCCIA, LIV.OGGETTO, LIV.AUTO, LIV.PALO]) pf.EnableCollision(l, LIV.PERSONA);
  for (const l of [LIV.TERRENO, LIV.ROCCIA, LIV.AUTO]) pf.EnableCollision(l, LIV.OCCHIO);
  for (const l of [LIV.PERSONA, LIV.OCCHIO]) pf.EnableCollision(LIV.INGOMBRO, l);
  const bpS = new J.BroadPhaseLayer(0), bpM = new J.BroadPhaseLayer(1);
  const bpi = new J.BroadPhaseLayerInterfaceTable(8, 2);
  bpi.MapObjectToBroadPhaseLayer(0, bpS); bpi.MapObjectToBroadPhaseLayer(1, bpS);
  bpi.MapObjectToBroadPhaseLayer(4, bpS); bpi.MapObjectToBroadPhaseLayer(2, bpM); bpi.MapObjectToBroadPhaseLayer(3, bpM); bpi.MapObjectToBroadPhaseLayer(5, bpM); bpi.MapObjectToBroadPhaseLayer(6, bpM); bpi.MapObjectToBroadPhaseLayer(7, bpS);
  st.mObjectLayerPairFilter = pf; st.mBroadPhaseLayerInterface = bpi;
  st.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bpi, 2, pf, 8);
  const jolt = new J.JoltInterface(st);
  return new Mondo(J, jolt, terreno);
}

class Mondo {
  constructor(J, jolt, terreno) {
    this.J = J; this.jolt = jolt; this.t = terreno;
    this.sis = jolt.GetPhysicsSystem(); this.bi = this.sis.GetBodyInterface(); this.q = this.sis.GetNarrowPhaseQuery();
    const g = new J.Vec3(0, -9.81, 0); this.sis.SetGravity(g);
    this._ray = new J.RRayCast(); this._rs = new J.RayCastSettings(); this._rc = new J.CastRayClosestHitCollisionCollector();
    this._o = new J.RVec3(0, 0, 0); this._d = new J.Vec3(0, 0, 0);
    this._bpf = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), LIV.AUTO);
    this._olf = new J.SpecifiedObjectLayerFilter(LIV.ROCCIA);
    this._bf = new J.BodyFilter(); this._sf = new J.ShapeFilter(); this._bpT = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), LIV.PERSONA); this._olT = new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), LIV.PERSONA); this._bpO = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), LIV.OCCHIO); this._olO = new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), LIV.OCCHIO);
    this.rocce = 0; this.urti = []; this.oggetti = [];
    if (terreno.dati) this.creaTerreno(terreno); else this.creaPiano();
    this.ascolta();
  }
  altezza(x, z) { return this.t.altezza(x, z); }
  suolo(x, z) { return this.t.suolo(x, z); }
  normale(x, z) { return this.t.normale(x, z); }
  superficie(x, z, o) { this.t.superficie(x, z, o); }

  corpo(forma, x, y, z, q, tipo, liv, f) {
    const J = this.J, p = new J.RVec3(x, y, z), r = new J.Quat(q[0], q[1], q[2], q[3]);
    const s = new J.BodyCreationSettings(forma, p, r, tipo, liv); if (f) f(s);
    const b = this.bi.CreateBody(s); this.bi.AddBody(b.GetID(), tipo === J.EMotionType_Static ? J.EActivation_DontActivate : J.EActivation_Activate);
    J.destroy(s); J.destroy(p); J.destroy(r); return b;
  }
  creaPiano() {
    const J = this.J, s = new J.BoxShape(new J.Vec3(3000, 1, 3000), 0.05);
    this.corpo(s, 0, -1, 0, [0, 0, 0, 1], J.EMotionType_Static, LIV.TERRENO, b => { b.mFriction = 0.6; });
  }
  /** Il terreno è diviso in piastrelle da 255 metri: crearne uno solo così grande costerebbe il doppio della memoria. */
  creaTerreno(t) {
    const J = this.J, N = t.N, n = 256, L = t.liscio;
    for (let b = 0; (b + 1) * (n - 1) < N; b++) for (let a = 0; (a + 1) * (n - 1) < N; a++) {
      const s = new J.HeightFieldShapeSettings(), i0 = a * (n - 1), j0 = b * (n - 1); s.mSampleCount = n; s.mBlockSize = 4; s.mBitsPerSample = 8;
      s.mOffset.Set(i0 * t.passo - t.meta, 0, j0 * t.passo - t.meta); s.mScale.Set(t.passo, 1, t.passo); s.mHeightSamples.resize(n * n);
      const H = new Float32Array(J.HEAPF32.buffer, J.getPointer(s.mHeightSamples.data()), n * n); for (let j = 0; j < n; j++) { const r = (j0 + j) * N + i0; H.set(L.subarray(r, r + n), j * n); }
      const ris = s.Create(); if (ris.HasError()) throw new Error(ris.GetError().c_str());
      this.corpo(ris.Get(), 0, 0, 0, [0, 0, 0, 1], J.EMotionType_Static, LIV.TERRENO, q => { q.mFriction = 0.55; q.mEnhancedInternalEdgeRemoval = true; });
      J.destroy(s);
    }
  }
  guscio(punti, raggio = 0.03) {
    const J = this.J, h = new J.ConvexHullShapeSettings(), v = new J.Vec3();
    h.mMaxConvexRadius = raggio;
    for (const p of punti) { v.Set(p[0], p[1], p[2]); h.mPoints.push_back(v); }
    J.destroy(v); return h;
  }
  /** Masso o palo. chiave: nome della forma, creata una volta sola e poi scalata (g: scala x, y, z). */
  creaRoccia(chiave, punti, g, x, y, z, q, liv = LIV.ROCCIA) {
    const J = this.J, F = this.forme || (this.forme = {}); let f = F[chiave]; if (!f) { const r = this.guscio(punti()).Create(); if (r.HasError()) throw new Error(r.GetError().c_str()); f = F[chiave] = r.Get(); f.AddRef(); }
    let s = f; if (g) { const v = new J.Vec3(g[0], g[1], g[2]); s = new J.ScaledShape(f, v); J.destroy(v); }
    this.rocce++; return this.corpo(s, x, y, z, q, J.EMotionType_Static, liv, b => { b.mFriction = 0.7; });
  }
  /** Ostacolo fisso fatto di blocchi convessi (relitti, rampe, mezzi parcheggiati). Le ruote ci salgono sopra. */
  creaFisso(gusci, x, y, z, q, attrito = 0.6, liv = LIV.ROCCIA) {
    const J = this.J, comp = new J.StaticCompoundShapeSettings(), z0 = new J.Vec3(0, 0, 0), id = new J.Quat(0, 0, 0, 1); for (const g of gusci) comp.AddShapeShapeSettings(z0, id, this.guscio(g), 0);
    const r = comp.Create(); if (r.HasError()) throw new Error(r.GetError().c_str());
    this.rocce++; return this.corpo(r.Get(), x, y, z, q, J.EMotionType_Static, liv, b => { b.mFriction = attrito; b.mUserData = 1; }); // 1: cosa costruita, sotto i piedi suona di lamiera
  }
  /** Sposta un corpo fisso (le ruote di un mezzo lasciato lì, se si assesta sulle molle o si raddrizza) */
  sposta(b, p, q) { const J = this.J, a = this._sp || (this._sp = new J.RVec3(0, 0, 0)), r = this._sr || (this._sr = new J.Quat(0, 0, 0, 1)); a.Set(p[0], p[1], p[2]); r.Set(q[0], q[1], q[2], q[3]); this.bi.SetPositionAndRotation(b.GetID(), a, r, J.EActivation_DontActivate); }
  togli(b) { const id = b.GetID(); this.bi.RemoveBody(id); this.bi.DestroyBody(id); }
  creaBidone(x, y, z, raggio, alto, massa) {
    const J = this.J, s = new J.CylinderShapeSettings(alto / 2, raggio, 0.02).Create().Get();
    const b = this.corpo(s, x, y, z, [0, 0, 0, 1], J.EMotionType_Dynamic, LIV.OGGETTO, c => {
      c.mFriction = 0.55; c.mRestitution = 0.2; c.mAngularDamping = 0.35; c.mLinearDamping = 0.1;
      c.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; c.mMassPropertiesOverride.mMass = massa;
    });
    this.oggetti.push(b); return b;
  }
  creaCassa(P) {
    const J = this.J, comp = new J.StaticCompoundShapeSettings(), z0 = new J.Vec3(0, 0, 0), id = new J.Quat(0, 0, 0, 1);
    const basso = [], alto = [];
    if (!P.gusci) for (const s of [-1, 1]) {
      basso.push([s * 0.70, 0.27, 1.75], [s * 0.70, 0.27, -1.75], [s * 0.86, 0.42, 2.50], [s * 0.86, 0.48, -2.56], [s * 0.93, 0.62, 1.6], [s * 0.93, 0.62, -1.6],
        [s * 0.84, 0.80, 2.50], [s * 0.84, 0.86, -2.58], [s * 0.86, 0.94, 0.8], [s * 0.86, 0.97, -1.7]);
      alto.push([s * 0.80, 0.92, 0.75], [s * 0.80, 0.92, -1.75], [s * 0.60, 1.335, 0.02], [s * 0.60, 1.335, -0.75]);
    }
    // gusci: blocchi convessi che fanno da carrozzeria negli urti; ogni punto con x > 0 vale anche a destra
    for (const g of P.gusci ? P.gusci.map(specchia) : [basso, alto]) comp.AddShapeShapeSettings(z0, id, this.guscio(g), 0);
    const pr = comp.Create(); if (pr.HasError()) throw new Error(pr.GetError().c_str());
    const c = pr.Get().GetCenterOfMass(), g = P.baricentro;
    const off = new J.Vec3(g[0] - c.GetX(), g[1] - c.GetY(), g[2] - c.GetZ());
    const forma = new J.OffsetCenterOfMassShapeSettings(off, comp).Create().Get();
    const b = this.corpo(forma, 0, 5, 0, [0, 0, 0, 1], J.EMotionType_Dynamic, LIV.AUTO, s => {
      s.mOverrideMassProperties = J.EOverrideMassProperties_MassAndInertiaProvided;
      const m = s.mMassPropertiesOverride; m.mMass = P.massa;
      const I = P.inerzia, sc = new J.Vec3(I[0], I[1], I[2]); m.mInertia = J.Mat44.prototype.sScaleVec3(sc);
      s.mFriction = 0.35; s.mRestitution = 0.08; s.mLinearDamping = 0; s.mAngularDamping = 0.06; s.mAllowSleeping = false;
      s.mMotionQuality = J.EMotionQuality_LinearCast; s.mMaxAngularVelocity = 12;
    });
    this.cassa = b; return b;
  }
  /** Come raggio, ma sente tutto: terreno, mezzi, pali, bidoni. occhio: tranne pali e bidoni */
  raggioTutto(x, y, z, dx, dy, dz, occhio = false) {
    this._o.Set(x, y, z); this._d.Set(dx, dy, dz); this._ray.mOrigin = this._o; this._ray.mDirection = this._d; this._rc.Reset(); this.q.CastRay(this._ray, this._rs, this._rc, occhio ? this._bpO : this._bpT, occhio ? this._olO : this._olT, this._bf, this._sf);
    return this._rc.HadHit() ? this._rc.mHit.mFraction : -1;
  }
  raggio(x, y, z, dx, dy, dz) {
    if (!this.rocce) return -1;
    this._o.Set(x, y, z); this._d.Set(dx, dy, dz); this._ray.mOrigin = this._o; this._ray.mDirection = this._d;
    this._rc.Reset(); this.q.CastRay(this._ray, this._rs, this._rc, this._bpf, this._olf, this._bf, this._sf);
    return this._rc.HadHit() ? this._rc.mHit.mFraction : -1;
  }
  /** Dove si posa un mezzo in (x, z) partendo dalla quota y: il terreno o la costruzione che ha sotto (impalcato, rampa, terrazza, tetto), mai quella che ha sopra la testa. Se y è dentro un blocco pieno se ne esce di sopra.
   *  lungo e largo: mezze misure dell'appoggio, per la pendenza. -> { y, n, solido } */
  piano(x, y, z, rotta = 0, lungo = 1, largo = .4) {
    const da = Math.max(y, this.altezza(x, z)), S = Math.sin(rotta), C = Math.cos(rotta), sotto = (X, Z) => { const h = this.altezza(X, Z); for (const su of [1.2, 3, 6, 12]) { const f = this.raggio(X, da + su, Z, 0, -su - 30, 0); if (f < 0) break; if (f > 1e-4) { const q = da + su - (su + 30) * f; if (q > h + .05) return [q, true]; break; } } return [h, false]; };
    const [c, solido] = sotto(x, z), P = [[S * lungo, C * lungo, lungo], [-S * lungo, -C * lungo, lungo], [C * largo, -S * largo, largo], [-C * largo, S * largo, largo]].map(([a, b, d]) => { const q = sotto(x + a, z + b); return [q[0] - c, Math.abs(q[0] - c) < d * .9 + .05, q[1]]; }); // oltre un gradino, un muro o il bordo non si guarda
    if (!solido && !P.some(p => p[1] && p[2])) return { y: this.altezza(x, z), n: this.normale(x, z), solido };
    const pende = (a, b, d) => a[1] && b[1] ? (a[0] - b[0]) / 2 / d : a[1] ? a[0] / d : b[1] ? -b[0] / d : 0, p = pende(P[0], P[1], lungo), l = pende(P[2], P[3], largo), n = [-p * S - l * C, 1, -p * C + l * S], k = Math.hypot(...n), alza = (a, b) => a[1] && b[1] ? (a[0] + b[0]) / 2 : 0;
    return { y: c + Math.max(0, alza(P[0], P[1]), alza(P[2], P[3])), n: n.map(v => v / k), solido };
  }
  ascolta() {
    const J = this.J, l = new J.ContactListenerJS();
    // Contro un bidone vince sempre il mezzo: per l'urto pesa di più. Un fusto vuoto non deve incastrarsi sotto il muso e rovesciare 800 kg
    const nota = (a, b, m, c, nuovo) => {
      const A = J.wrapPointer(a, J.Body), B = J.wrapPointer(b, J.Body), M = J.wrapPointer(m, J.ContactManifold);
      const auto = A.GetObjectLayer() === LIV.AUTO ? A : B.GetObjectLayer() === LIV.AUTO ? B : null; if (!auto) return;
      const altro = auto === A ? B : A; if (altro.GetObjectLayer() === LIV.OGGETTO) { const C = J.wrapPointer(c, J.ContactSettings); C.mCombinedFriction = Math.min(C.mCombinedFriction, .2); if (auto === A) { C.mInvMassScale1 = .12; C.mInvInertiaScale1 = .05; } else { C.mInvMassScale2 = .12; C.mInvInertiaScale2 = .05; } }
      const p = M.GetWorldSpaceContactPointOn1(0), px = p.GetX(), py = p.GetY(), pz = p.GetZ();
      const n = M.mWorldSpaceNormal, nx = n.GetX(), ny = n.GetY(), nz = n.GetZ();
      const vel = o => { const c = o.GetCenterOfMassPosition(), rx = px - c.GetX(), ry = py - c.GetY(), rz = pz - c.GetZ(); const v = o.GetLinearVelocity(), vx = v.GetX(), vy = v.GetY(), vz = v.GetZ(); const w = o.GetAngularVelocity(), wx = w.GetX(), wy = w.GetY(), wz = w.GetZ(); return [vx + wy * rz - wz * ry, vy + wz * rx - wx * rz, vz + wx * ry - wy * rx]; };
      const va = vel(auto), vb = altro.IsStatic() ? [0, 0, 0] : vel(altro), r = [va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]];
      const vn = Math.abs(r[0] * nx + r[1] * ny + r[2] * nz), vt = Math.sqrt(Math.max(0, r[0] * r[0] + r[1] * r[1] + r[2] * r[2] - vn * vn));
      if (this.urti.length < 24) this.urti.push({ x: px, y: py, z: pz, vn, vt, nuovo, liv: altro.GetObjectLayer(), vx: va[0], vy: va[1], vz: va[2] });
    };
    l.OnContactValidate = () => J.ValidateResult_AcceptAllContactsForThisBodyPair;
    l.OnContactAdded = (a, b, m, c) => nota(a, b, m, c, true);
    l.OnContactPersisted = (a, b, m, c) => nota(a, b, m, c, false);
    l.OnContactRemoved = () => {};
    this.sis.SetContactListener(l); this._l = l;
  }
  avanza(dt) { this.jolt.Step(dt, 1); }
}

/** Completa un guscio specchiando i punti con x > 0. */
export const specchia = g => g.flatMap(([x, y, z]) => x > 0 ? [[x, y, z], [-x, y, z]] : [[x, y, z]]);

/** Piano infinito di una sola superficie: serve alle prove automatiche. */
export function pianoDiProva(sup) {
  return { altezza: () => 0, suolo: () => 0, normale: () => [0, 1, 0], superficie: (x, z, o) => { o[0] = o[1] = o[2] = o[3] = o[4] = 0; o[sup] = 1; } };
}
