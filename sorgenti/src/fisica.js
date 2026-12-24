// Collega il motore fisico Jolt al terreno e all'auto.
export const LIV = { TERRENO: 0, ROCCIA: 1, OGGETTO: 2, AUTO: 3 };

export async function creaFisica(carica, terreno) {
  const J = await carica();
  const st = new J.JoltSettings();
  st.mMaxWorkerThreads = 0; st.mMaxBodies = 1024; st.mMaxBodyPairs = 4096; st.mMaxContactConstraints = 2048;
  const pf = new J.ObjectLayerPairFilterTable(4);
  pf.EnableCollision(LIV.TERRENO, LIV.OGGETTO); pf.EnableCollision(LIV.TERRENO, LIV.AUTO);
  pf.EnableCollision(LIV.ROCCIA, LIV.OGGETTO); pf.EnableCollision(LIV.ROCCIA, LIV.AUTO);
  pf.EnableCollision(LIV.OGGETTO, LIV.OGGETTO); pf.EnableCollision(LIV.OGGETTO, LIV.AUTO); pf.EnableCollision(LIV.AUTO, LIV.AUTO);
  const bpS = new J.BroadPhaseLayer(0), bpM = new J.BroadPhaseLayer(1);
  const bpi = new J.BroadPhaseLayerInterfaceTable(4, 2);
  bpi.MapObjectToBroadPhaseLayer(0, bpS); bpi.MapObjectToBroadPhaseLayer(1, bpS);
  bpi.MapObjectToBroadPhaseLayer(2, bpM); bpi.MapObjectToBroadPhaseLayer(3, bpM);
  st.mObjectLayerPairFilter = pf; st.mBroadPhaseLayerInterface = bpi;
  st.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bpi, 2, pf, 4);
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
    this._bf = new J.BodyFilter(); this._sf = new J.ShapeFilter();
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
  creaTerreno(t) {
    const J = this.J, N = t.N, s = new J.HeightFieldShapeSettings();
    s.mSampleCount = N; s.mBlockSize = 4; s.mBitsPerSample = 8;
    s.mOffset.Set(-t.meta, 0, -t.meta); s.mScale.Set(t.passo, 1, t.passo);
    s.mHeightSamples.resize(N * N);
    const ptr = J.getPointer(s.mHeightSamples.data());
    new Float32Array(J.HEAPF32.buffer, ptr, N * N).set(t.liscio);
    const ris = s.Create(); if (ris.HasError()) throw new Error(ris.GetError().c_str());
    this.corpo(ris.Get(), 0, 0, 0, [0, 0, 0, 1], J.EMotionType_Static, LIV.TERRENO, b => { b.mFriction = 0.55; b.mEnhancedInternalEdgeRemoval = true; });
    J.destroy(s);
  }
  guscio(punti, raggio = 0.03) {
    const J = this.J, h = new J.ConvexHullShapeSettings(), v = new J.Vec3();
    h.mMaxConvexRadius = raggio;
    for (const p of punti) { v.Set(p[0], p[1], p[2]); h.mPoints.push_back(v); }
    J.destroy(v); return h;
  }
  creaRoccia(punti, x, y, z, q) {
    const J = this.J, r = this.guscio(punti).Create(); if (r.HasError()) throw new Error(r.GetError().c_str());
    this.rocce++; return this.corpo(r.Get(), x, y, z, q, J.EMotionType_Static, LIV.ROCCIA, b => { b.mFriction = 0.7; });
  }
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
    for (const s of [-1, 1]) {
      basso.push([s * 0.70, 0.27, 1.75], [s * 0.70, 0.27, -1.75], [s * 0.86, 0.42, 2.34], [s * 0.86, 0.48, -2.42], [s * 0.93, 0.62, 1.6], [s * 0.93, 0.62, -1.6],
        [s * 0.84, 0.80, 2.36], [s * 0.84, 0.86, -2.42], [s * 0.86, 0.94, 0.8], [s * 0.86, 0.97, -1.7]);
      alto.push([s * 0.80, 0.92, 0.75], [s * 0.80, 0.92, -1.75], [s * 0.60, 1.335, 0.02], [s * 0.60, 1.335, -0.75]);
    }
    comp.AddShapeShapeSettings(z0, id, this.guscio(basso), 0); comp.AddShapeShapeSettings(z0, id, this.guscio(alto), 0);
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
  raggio(x, y, z, dx, dy, dz) {
    if (!this.rocce) return -1;
    this._o.Set(x, y, z); this._d.Set(dx, dy, dz); this._ray.mOrigin = this._o; this._ray.mDirection = this._d;
    this._rc.Reset(); this.q.CastRay(this._ray, this._rs, this._rc, this._bpf, this._olf, this._bf, this._sf);
    return this._rc.HadHit() ? this._rc.mHit.mFraction : -1;
  }
  ascolta() {
    const J = this.J, l = new J.ContactListenerJS();
    const nota = (a, b, m, nuovo) => {
      const A = J.wrapPointer(a, J.Body), B = J.wrapPointer(b, J.Body), M = J.wrapPointer(m, J.ContactManifold);
      const auto = A.GetObjectLayer() === LIV.AUTO ? A : B.GetObjectLayer() === LIV.AUTO ? B : null; if (!auto) return;
      const altro = auto === A ? B : A, p = M.GetWorldSpaceContactPointOn1(0), px = p.GetX(), py = p.GetY(), pz = p.GetZ();
      const n = M.mWorldSpaceNormal, nx = n.GetX(), ny = n.GetY(), nz = n.GetZ();
      const vel = o => { const c = o.GetCenterOfMassPosition(), rx = px - c.GetX(), ry = py - c.GetY(), rz = pz - c.GetZ(); const v = o.GetLinearVelocity(), vx = v.GetX(), vy = v.GetY(), vz = v.GetZ(); const w = o.GetAngularVelocity(), wx = w.GetX(), wy = w.GetY(), wz = w.GetZ(); return [vx + wy * rz - wz * ry, vy + wz * rx - wx * rz, vz + wx * ry - wy * rx]; };
      const va = vel(auto), vb = altro.IsStatic() ? [0, 0, 0] : vel(altro), r = [va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]];
      const vn = Math.abs(r[0] * nx + r[1] * ny + r[2] * nz), vt = Math.sqrt(Math.max(0, r[0] * r[0] + r[1] * r[1] + r[2] * r[2] - vn * vn));
      if (this.urti.length < 24) this.urti.push({ x: px, y: py, z: pz, vn, vt, nuovo, liv: altro.GetObjectLayer(), vx: va[0], vy: va[1], vz: va[2] });
    };
    l.OnContactValidate = () => J.ValidateResult_AcceptAllContactsForThisBodyPair;
    l.OnContactAdded = (a, b, m) => nota(a, b, m, true);
    l.OnContactPersisted = (a, b, m) => nota(a, b, m, false);
    l.OnContactRemoved = () => {};
    this.sis.SetContactListener(l); this._l = l;
  }
  avanza(dt) { this.jolt.Step(dt, 1); }
}

/** Piano infinito di una sola superficie: serve alle prove automatiche. */
export function pianoDiProva(sup) {
  return { altezza: () => 0, suolo: () => 0, normale: () => [0, 1, 0], superficie: (x, z, o) => { o[0] = o[1] = o[2] = o[3] = 0; o[sup] = 1; } };
}
