// Il motore delle armi: mira che si aggancia da sola, colpi in volo, raggi, fiamme, scoppi, fuochi a terra, calore. Niente three.js.
// Una fonte che ha il metodo arde (le bestie) fa bruciare da sé chi è incendiato: qui si pensa solo alle altre.
// fonti: ogni cosa che si può colpire (vedi BESTIE.md): { attivi: [{ x, y, z, vx, vy, vz, salute, stato, tipo, sfere }], raggio(p, dir, lungo), colpisci(b, danno, { p, dir, tipo, spinta, parte }) }.
// Va chiamato a ogni passo di fisica, dopo quello delle bestie. Chi disegna legge, oltre al contratto: verso (dove punta la canna, già con anticipo e parabola), spara (sta sparando adesso), arrivo e su (dove arriva il raggio o la fiamma e contro che cosa),
// getto (metri di lingua di fuoco), foga (0..1, quanto scalda lo specchio), cavo ({ a, stato: 'va' | 'tiene' | 'torna' } o null), debole (sta mirando a un punto debole), accesi() (i fuochi che fanno paura alle bestie, fiamme comprese).
// eventi: { cosa, arma, da, a, b, forza, su: 'sabbia' | 'roccia' | 'lamiera' | 'bestia', dir, parte, r }. fuochi: [x, y, z, r, t: secondi che restano, quanti all'inizio, danno al secondo, contro]
import { ARMI } from './elenco.js'; import { caso } from '../rumore.js';
const lim = (x, a, b) => x < a ? a : x > b ? b : x, gira = a => Math.atan2(Math.sin(a), Math.cos(a)), sano = p => !!p && isFinite(p[0] + p[1] + p[2]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const unito = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, lungo2 = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
/** Si può mirare: viva e fuori dalla sabbia. Un paguro finto sembra un relitto: la mira non lo tradisce */
const viva = b => b.salute > 0 && b.stato !== 'muore', scoperta = b => viva(b) && b.stato !== 'finto' && (b.stato !== 'sotto' || b.tipo === 'madre'); // della madre si vede la vela anche quando nuota
const RIPOSO = .35, FEDELE = .4, VISTA = .08;

export class Armi {
  constructor({ terreno, fisica, fonti }) {
    Object.assign(this, { t: terreno, fis: fisica, fonti: fonti || [] }); this.id = null; this.def = null; this.aMano = false; this.caldo = 0; this.bloccata = false; this.bersaglio = null; this.mira = [0, 0, 0]; this.verso = [0, 0, 1]; this.eventi = []; this.colpi = []; this.fuochi = [];
    this.altriOggetti = []; this.spara = false; this.arrivo = [0, 0, 0]; this.su = null; this.getto = 0; this.foga = 0; this.cavo = null; this.debole = false; this.T = 0;
    this.r = caso(5813); this.vivi = []; this.nv = 0; this.bid = []; this.nb = 0; this.tBid = 0; this.brucia = new Map(); this.tBrucia = 0; this.memoria = {}; this.zero();
  }
  zero() { this.battuta = null; this.sfera = null; this.inv = null; this.attesa = 0; this.dentro = 0; this.tVista = 0; this.perso = 0; this.iS = 0; this.prima = false; this.muto = false; this.voglia = 0; this.tDanno = 0; this.tEvento = 0; this.su0 = null; this.girata = false; this.getto = this.foga = 0; this.spara = false; this.su = null; this.sv = [0, 0, 0]; this.sp = null; this.ay = 0; this.vy = 0; this.bersaglio = null; this.fB = null; this.debole = false; }
  /** Cambiando arma quella lasciata continua a raffreddarsi: non si imbroglia scambiandole */
  imbraccia(id, { aMano = false } = {}) {
    if (id === this.id && aMano === this.aMano) return; if (this.def) this.memoria[this.id] = [this.caldo, this.bloccata, this.T];
    this.id = id || null; this.def = ARMI[id] || null; this.aMano = !!aMano; this.zero(); this.dentro = this.def && this.def.colpi || 0; if (this.cavo) this.cavo.stato = 'torna';
    const m = this.memoria[id]; this.caldo = 0; this.bloccata = false; if (m && this.def) { this.caldo = Math.max(0, m[0] - (this.T - m[2]) * this.def.raffredda); this.bloccata = m[1] && this.caldo > RIPOSO; }
    this.attesa = .12;
  }
  svuota() { this.colpi.length = this.fuochi.length = this.eventi.length = 0; this.brucia.clear(); this.cavo = null; this.memoria = {}; this.caldo = 0; this.bloccata = false; this.zero(); this.dentro = this.def && this.def.colpi || 0; this.nv = this.nb = 0; this.tBid = 0; }
  /** I fuochi che fanno paura: quelli a terra e la lingua di fiamma accesa */
  accesi() { const o = this.fuochi.map(f => [f[0], f[1], f[2], f[3]]); if (this.getto > 1) o.push([...this.arrivo, 1]); return o; }
  evento(cosa, e) { if (this.eventi.length > 95) this.eventi.shift(); e.cosa = cosa; e.arma ||= this.id; this.eventi.push(e); return e; }

  passo(dt, o) {
    if (!(dt > 0)) return; this.T += dt; const d = this.def, buona = d && sano(o.bocca) && sano(o.dir); this.vel = sano(o.vel) ? o.vel : [0, 0, 0]; this.auto = o.auto || null; if (sano(o.bocca)) this.bocca = o.bocca;
    this.raduna(); if ((this.tBid -= dt) <= 0) { this.tBid = .2; this.bidoni(); }
    if (buona) { this.punta(dt, o); if (this.battuta) { if ((this.battuta.t -= dt) <= 0) this.battuta = null; else this.martella([...o.bocca], unito(...o.dir), false); } this.grilletto(dt, o, !!o.spara); } else { this.bersaglio = null; this.spara = false; this.getto = 0; }
    this.vola(dt); this.ardi(dt); if (this.cavo) this.tira(dt);
  }

  // ---- le cose del mondo ---------------------------------------------------------------
  /** Una palla attorno a ogni bestia, una volta per passo: i colpi in volo guardano da vicino solo quelle che hanno accanto */
  raduna() {
    const V = this.vivi; let n = 0;
    for (const f of this.fonti) { const A = f && f.attivi; if (!A) continue; for (const b of A) {
      const S = b.sfere; if (!S || !S.length) continue; const e = V[n] || (V[n] = { f: null, b: null, x: 0, y: 0, z: 0, r: 0 }); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let i = 0; i < S.length; i++) { const s = S[i], r = s.r; if (s.x - r < x0) x0 = s.x - r; if (s.x + r > x1) x1 = s.x + r; if (s.y - r < y0) y0 = s.y - r; if (s.y + r > y1) y1 = s.y + r; if (s.z - r < z0) z0 = s.z - r; if (s.z + r > z1) z1 = s.z + r; }
      e.f = f; e.b = b; e.x = (x0 + x1) / 2; e.y = (y0 + y1) / 2; e.z = (z0 + z1) / 2; e.r = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2; if (e.r < 1e5) n++;
    } }
    this.nv = n; for (let i = n; i < V.length; i++) V[i].b = V[i].f = null;
  }
  /** I bidoni della strada (e quelli dei livelli, in altriOggetti) vicini a chi spara */
  bidoni() {
    const B = this.bid, p = this.bocca; let n = 0; if (p && this.fis.bi && (this.def || this.colpi.length)) for (const L of [this.fis.oggetti || [], this.altriOggetti]) for (const c of L) { const a = c.GetPosition(), x = a.GetX(), z = a.GetZ(); if (Math.abs(x - p[0]) > 110 || Math.abs(z - p[2]) > 110) continue; const e = B[n] || (B[n] = { c: null, x: 0, y: 0, z: 0 }); e.c = c; e.x = x; e.y = a.GetY(); e.z = z; n++; }
    this.nb = n; for (let i = n; i < B.length; i++) B[i].c = null;
  }
  /** Il primo bidone lungo un tratto -> { e, t } */
  bidone(p, d, L, grosso = 0) {
    let m = null, mt = L; const B = this.bid, R = (.42 + grosso) ** 2; for (let i = 0; i < this.nb; i++) {
      const e = B[i]; let x = e.x - p[0], y = e.y - p[1], z = e.z - p[2], t = lim(x * d[0] + y * d[1] + z * d[2], 0, L), a = x - d[0] * t, b = y - d[1] * t, c = z - d[2] * t; if (a * a + b * b + c * c > 16) continue;
      const q = e.c.GetPosition(); e.x = q.GetX(); e.y = q.GetY(); e.z = q.GetZ(); x = e.x - p[0]; y = e.y - p[1]; z = e.z - p[2]; t = lim(x * d[0] + y * d[1] + z * d[2], 0, L); a = x - d[0] * t; b = y - d[1] * t; c = z - d[2] * t; if (a * a + b * b + c * c < R && t < mt) { mt = t; m = e; }
    }
    return m ? { e: m, t: mt } : null;
  }
  lancia(c, dx, dy, dz, giro = 6) {
    const J = this.fis.J, a = this._a || (this._a = new J.Vec3()), w = this._w || (this._w = new J.Vec3()), v = c.GetLinearVelocity(), x = v.GetX() + dx, y = v.GetY() + dy, z = v.GetZ() + dz, k = Math.min(1, 13 / (Math.hypot(x, y, z) || 1));
    a.Set(x * k, y * k, z * k); w.Set(dz * giro / 8, (this.r() - .5) * giro, -dx * giro / 8); this.fis.bi.SetLinearAndAngularVelocity(c.GetID(), a, w);
  }
  /** Contro che cosa è finito l'ultimo raggio della fisica: roccia, o cosa costruita (relitti, luoghi, mezzi parcheggiati) */
  materia() { const f = this.fis; return f.bi && f._rc && f.bi.GetUserData(f._rc.mHit.mBodyID) === 1 ? 'lamiera' : 'roccia'; }
  /** Fin dove arriva un colpo dritto: { t, su, e: bidone } */
  muro(p, d, L, conBidoni = true) {
    let t = L, su = null, e = null, a = 0; const T = this.t; for (let q = Math.min(1.5, L); ; q = Math.min(L, q + 2)) { if (p[1] + d[1] * q < T.altezza(p[0] + d[0] * q, p[2] + d[2] * q)) { let b = q; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (p[1] + d[1] * m < T.altezza(p[0] + d[0] * m, p[2] + d[2] * m)) b = m; else a = m; } t = b; su = 'sabbia'; break; } a = q; if (q >= L) break; }
    const f = this.fis.raggio(p[0], p[1], p[2], d[0] * t, d[1] * t, d[2] * t); if (f >= 0) { t *= f; su = this.materia(); }
    if (conBidoni && this.nb) { const b = this.bidone(p, d, t); if (b) { t = b.t; su = 'lamiera'; e = b.e; } } return { t, su, e };
  }
  /** Si vede da p fino al punto (x, y, z)? */
  vede(p, x, y, z, r = 0) {
    const dx = x - p[0], dy = y - p[1], dz = z - p[2], l = Math.hypot(dx, dy, dz), n = lim(Math.ceil(l / 4), 1, 16), k = Math.max(0, 1 - r * .7 / (l || 1));
    for (let i = 1; i <= n; i++) { const q = i / n * k; if (p[1] + dy * q < this.t.altezza(p[0] + dx * q, p[2] + dz * q) - .02) return false; } return this.fis.raggio(p[0], p[1], p[2], dx * k, dy * k, dz * k) < 0;
  }
  /** Distanza di un punto dalla pelle di una bestia; la sfera più vicina resta in this._s */
  pelle(b, x, y, z) { let m = 1e9; for (const s of b.sfere) { const d = Math.hypot(s.x - x, s.y - y, s.z - z) - s.r; if (d < m) { m = d; this._s = s; } } return m; }
  /** La prima bestia lungo un tratto -> { b, f, t, p, parte } */
  bestia(p, d, L, grosso = 0, evita = null) {
    let m = null; const V = this.vivi, x = p[0] + d[0] * L / 2, y = p[1] + d[1] * L / 2, z = p[2] + d[2] * L / 2, h = L / 2 + grosso + .3; let ultima = null;
    for (let i = 0; i < this.nv; i++) {
      const e = V[i], R = e.r + h, dx = e.x - x, dy = e.y - y, dz = e.z - z; if (dx * dx + dy * dy + dz * dz > R * R) continue; const s = Math.max(-L / 2, Math.min(L / 2, dx * d[0] + dy * d[1] + dz * d[2])), q = e.r + grosso + .3; if ((dx - d[0] * s) ** 2 + (dy - d[1] * s) ** 2 + (dz - d[2] * s) ** 2 > q * q) continue;
      if (e.f !== ultima) { ultima = e.f; const c = e.f.raggio(p, d, L); if (c && c.b !== evita && c.b.salute > 0) { const t = c.p ? dist(c.p, p) : c.t; if (!m || t < m.t) m = { b: c.b, f: e.f, t, p: c.p || lungo2(p, d, t), parte: c.parte }; } }
      if (grosso && e.b !== evita && viva(e.b) && (!m || m.b !== e.b)) for (const s of e.b.sfere) { const a = s.x - p[0], b = s.y - p[1], c = s.z - p[2], t = lim(a * d[0] + b * d[1] + c * d[2], 0, L), r = s.r + grosso; if ((a - d[0] * t) ** 2 + (b - d[1] * t) ** 2 + (c - d[2] * t) ** 2 < r * r && (!m || t < m.t)) m = { b: e.b, f: e.f, t, p: lungo2(p, d, t), parte: s.parte }; }
    }
    return m;
  }
  ferisci(f, b, danno, def, p, dir, spinta = 0, parte, tipo = def.tipo) { const k = def.contro && !(parte === 'scocca' && (tipo === 'punta' || tipo === 'pallini')) ? def.contro[b.tipo] : 1; return f.colpisci(b, danno * (k === undefined ? 1 : k), { p, dir, tipo, spinta, parte }) || 0; }

  // ---- la mira --------------------------------------------------------------------------
  punta(dt, o) {
    const d = this.def, B = o.bocca, D = unito(...o.dir), G = sano(o.guarda) ? unito(...o.guarda) : D;
    // alla guida il cono parte dal davanti, o da dove guarda la telecamera se chi gioca l'ha girata; a piedi sempre da dove si guarda
    const scarto = Math.abs(gira(Math.atan2(G[0], G[2]) - Math.atan2(D[0], D[2]))); this.girata = !this.aMano && d.modo !== 'maglio' && scarto > (this.girata ? .5 : .65); const C = this.aMano || this.girata ? G : D;
    if (this.bersaglio && (!scoperta(this.bersaglio) || !this.fB.attivi.includes(this.bersaglio))) { this.bersaglio = null; this.tVista = 0; }
    if (o.spara && !this.prima) this.tVista = 0; if ((this.tVista -= dt) <= 0) { this.tVista = VISTA; this.cerca(B, C, d); }
    const b = this.bersaglio;
    if (b) {
      let s = this.sfera; if (!s || !b.sfere.includes(s)) s = this.sfera = b.sfere[this.iS] || b.sfere[0]; const q = this.sp; if (!s) { this.bersaglio = null; return; }
      if (q && q.b === b && q.i === s && Math.hypot(s.x - q.x, s.y - q.y, s.z - q.z) < 1.5) { const k = Math.min(1, dt * 14), v = this.sv; v[0] += ((s.x - q.x) / dt - v[0]) * k; v[1] += ((s.y - q.y) / dt - v[1]) * k; v[2] += ((s.z - q.z) / dt - v[2]) * k; this.ay += (((b.vy || 0) - this.vy) / dt - this.ay) * Math.min(1, dt * 40); }
      else { this.sv = [b.vx || 0, b.vy || 0, b.vz || 0]; this.ay = 0; } this.vy = b.vy || 0; this.sp ||= {}; this.sp.b = b; this.sp.i = s; this.sp.x = s.x; this.sp.y = s.y; this.sp.z = s.z;
      this.mira = [s.x, s.y, s.z]; let W = null;
      if (d.modo === 'maglio') W = D; else if (d.v && d.modo !== 'getto') { if (d.modo !== 'lancio' || (this.tArco = (this.tArco || 0) - dt) <= 0) { this.tArco = .06; W = this.anticipo(B, d); } } else W = unito(s.x - B[0], s.y - B[1], s.z - B[2]);
      if (W) this.volgi(W, dt);
    } else {
      this.sp = null; let W; if (this.aMano) W = G; else { // dal mezzo il colpo segue il terreno davanti, così un muso in su o in giù non lo spreca
        const l = Math.hypot(C[0], C[2]) || 1, x = C[0] / l, z = C[2] / l, su = this.girata ? 0 : lim(D[1], -.5, .5), a = (this.t.altezza(B[0] + x * 40, B[2] + z * 40) + 1.3 + (d.v ? (d.g || 0) / 2 * (40 / d.v) ** 2 : 0) - B[1]) / 40, i = lim(a, su - .1, su + .22); W = unito(x, i, z); }
      const bi = d.modo === 'maglio' ? null : this.invitante(B, W, d.lungo, dt), L = d.lungo * (d.modo === 'lancio' ? .62 : 1);
      if (bi) { this.mira = [bi.x, bi.y, bi.z]; W = d.v && d.modo !== 'getto' ? this.arco(this.mira, [0, 0, 0], 0, B, d) : unito(bi.x - B[0], bi.y - B[1], bi.z - B[2]); }
      else if (d.modo === 'lancio') { let q = lungo2(B, W, L); const m = this.muro(B, W, L, false); if (m.su) q = lungo2(B, W, m.t); else q[1] = Math.max(this.t.altezza(q[0], q[2]), q[1] - 4); this.mira = q; W = this.arco(q, [0, 0, 0], 0, B, d); } else this.mira = lungo2(B, W, L);
      this.volgi(d.modo === 'maglio' ? D : W, dt);
    }
  }
  /** Senza bestie, un bidone quasi sulla linea di tiro: sparare ai bidoni deve riuscire */
  invitante(B, W, L, dt) {
    if ((this.tInv = (this.tInv || 0) - dt) > 0) { const e = this.inv; return e && e.c && this.bid.indexOf(e) < this.nb ? e : null; } this.tInv = .1; let m = this.aMano ? .07 : .1; this.inv = null; const r = Math.atan2(W[0], W[2]);
    for (let i = 0; i < this.nb; i++) { const e = this.bid[i], x = e.x - B[0], y = e.y - B[1], z = e.z - B[2], l = Math.hypot(x, y, z); if (l > L || l < 1) continue; const a = Math.abs(gira(Math.atan2(x, z) - r)), v = Math.max(0, a - .3 / l) + l / L * .02; if (v < m && (l < 6 || Math.abs(y / l - W[1]) < .25) && this.vede(B, e.x, e.y, e.z, .4)) { m = v; this.inv = e; } } return this.inv;
  }
  /** La canna: i getti e i raggi girano con un filo di ritardo, gli altri sono già puntati */
  volgi(W, dt) { const c = this.def.modo === 'raggio' || this.def.modo === 'getto'; if (!c || !this.spara) { this.verso = W; return; } const k = Math.min(1, dt * 32), v = this.verso; this.verso = unito(v[0] + (W[0] - v[0]) * k, v[1] + (W[1] - v[1]) * k, v[2] + (W[2] - v[2]) * k); }
  cerca(B, C, d) {
    const mano = this.aMano, a0 = d.modo === 'maglio' ? .9 : mano ? .28 : .70, rotta = Math.atan2(C[0], C[2]), alza = mano ? Math.asin(lim(C[1], -1, 1)) : 0, L = d.lungo + (d.lungo < 15 ? 3 : 0), P = this._p || (this._p = []); P.length = 0;
    for (let i = 0; i < this.nv; i++) {
      const e = this.vivi[i], b = e.b; if (!scoperta(b) || b.stato === 'aggrappata' && !mano) continue; if (Math.hypot(e.x - B[0], e.y - B[1], e.z - B[2]) - e.r > L) continue;
      let m = 1e9, mi = -1; const S = b.sfere, lunga = S.length > 12 || !!b.spina; for (let j = 0; j < S.length; j++) {
        const s = S[j], x = s.x - B[0], y = s.y - B[1], z = s.z - B[2], l = Math.hypot(x, y, z) || .01; if (l - s.r > L) continue; const q = Math.abs(gira(Math.atan2(x, z) - rotta)), a = Math.max(0, q - Math.asin(Math.min(1, s.r / l))); if (a > a0) continue;
        const p = Math.abs(Math.asin(lim(y / l, -1, 1)) - alza); if (p > (mano ? .75 : .9) && l > 4) continue; if (lunga && this.t.altezza(s.x, s.z) > s.y + s.r * .5) continue;
        const v = (a + q * .5) / a0 + p * .35 + l / L * .45; if (v < m) { m = v; mi = j; }
      }
      if (mi >= 0) P.push({ e, b, f: e.f, i: mi, v: m - (b === this.bersaglio ? FEDELE : 0) - (b.stato === 'attacca' ? .1 : 0), lunga });
    }
    P.sort((a, b) => a.v - b.v);
    for (let k = 0; k < P.length && k < 6; k++) { const q = P[k], i = this.dove(q, B, d); if (i < 0) continue; this.bersaglio = q.b; this.fB = q.f; this.iS = i; this.sfera = q.b.sfere[i]; this.perso = 0; return; }
    this.perso += VISTA; if (this.perso > .32) { this.bersaglio = null; this.debole = false; } // un palo o una cunetta di mezzo non fanno perdere la mira
  }
  /** Quale parte mirare: la bocca o il muso quando si aprono, poi il corpo, poi quello che si vede. -> indice della sfera, -1 se è coperta */
  dove(q, B, d) {
    const S = q.b.sfere, prova = i => { const s = S[i]; return this.vede(B, s.x, s.y, s.z, s.r); }; this.debole = false;
    if ((q.b.apre || 0) > (this.bersaglio === q.b && this.deb0 ? .3 : .45)) for (const parte of ['bocca', 'muso']) { const i = S.findIndex(s => s.parte === parte); if (i < 0) continue; const s = S[i], l = Math.hypot(s.x - B[0], s.y - B[1], s.z - B[2]); if (l - s.r > d.lungo) continue; const D = [(s.x - B[0]) / l, (s.y - B[1]) / l, (s.z - B[2]) / l], c = q.f.raggio(B, D, l); if ((!c || c.b !== q.b || c.parte === parte) && prova(i)) { this.debole = this.deb0 = true; return i; } }
    this.deb0 = false; if (q.lunga) return prova(q.i) ? q.i : -1;
    let m = 1e9, mi = -1; for (let i = 0; i < S.length; i++) { const s = S[i], v = Math.hypot(s.x - q.e.x, s.y - q.e.y, s.z - q.e.z) - s.r + (s.parte === 'corpo' ? 0 : 6); if (v < m) { m = v; mi = i; } } return mi >= 0 && prova(mi) ? mi : prova(q.i) ? q.i : -1;
  }
  /** Direzione di tiro (rispetto a chi spara) perché il colpo incontri il bersaglio che si muove. In aria cade, a terra segue il suolo, le bestie lunghe si seguono pezzo per pezzo */
  anticipo(B, d) { const b = this.bersaglio, s = this.sp, lunga = b.sfere.length > 12 || b.spina, V = lunga ? this.sv : [b.vx || 0, b.vy || 0, b.vz || 0], aria = b.stato === 'aria' || s.y - this.t.altezza(s.x, s.z) > .5 && this.ay < -4; return this.arco([s.x, s.y, s.z], V, aria ? 1 : lunga ? 2 : 0, B, d); }
  /** P, V: dove sta e come va il bersaglio; come: 0 a terra, 1 in aria, 2 dritto. La canna si muove con il mezzo, e il colpo pure */
  arco(P, V, come, B, d) {
    const x = P[0] - B[0], y = P[1] - B[1], z = P[2] - B[2], vy = this.vel[1], v = d.v, h0 = this.t.altezza(P[0], P[2]), va = come > 0, mosso = Math.abs(V[0]) + Math.abs(V[2]) > .05, ay = come === 1 ? lim(this.ay, -25, 0) / 2 : 0, giu = P[1] - h0 - .3, cade = come === 1 && ay < -2 && giu > 0 ? (V[1] + Math.sqrt(V[1] * V[1] - 4 * ay * giu)) / -2 / ay : 1e9; let T = Math.hypot(x, y, z) / v, a = 0, b = 0, c = 0;
    const e = q => { const s = va ? Math.max(come === 1 ? Math.min(0, h0 + .2 - P[1]) : -1e9, V[1] * q + ay * q * q) : mosso ? this.t.altezza(P[0] + V[0] * q, P[2] + V[2] * q) - h0 : 0; const o = Math.min(q, cade); a = x + V[0] * o - this.vel[0] * q; b = y + s - vy * q + d.g / 2 * q * q; c = z + V[2] * o - this.vel[2] * q; return Math.hypot(a, b, c); };
    if (d.modo === 'lancio') { let m = 1e9, mT = T, p = 0, ok = false; for (let q = .06; q < 4; q += .06) { const f = e(q) - v * q; if (f <= 0) { let l = p, h = q; for (let k = 0; k < 7; k++) { const n = (l + h) / 2; if (e(n) - v * n > 0) l = n; else h = n; } T = (l + h) / 2; ok = true; break; } if (f / q < m) { m = f / q; mT = q; } p = q; } if (!ok) T = mT; }
    else for (let k = 0; k < 5; k++) T = Math.min(4, e(T) / v);
    e(T); return unito(a, b, c);
  }

  // ---- il grilletto ----------------------------------------------------------------------
  grilletto(dt, o, premi) {
    const d = this.def; if (premi && !this.prima) { this.muto = false; this.voglia = .18; } this.voglia -= dt; const vuole = premi || (this.voglia > 0 && !!d.cadenza); this.spara = false;
    if (this.bloccata) { if (premi && !this.muto) { this.muto = true; this.evento('vuoto', { da: [...o.bocca], a: this.mira, b: null, forza: 1 }); } this.voglia = 0; this.caldo = Math.max(0, this.caldo - d.raffredda * dt); if (this.caldo <= RIPOSO) { this.bloccata = false; this.muto = false; } }
    else if (!premi) this.caldo = Math.max(0, this.caldo - d.raffredda * dt); // finché si tiene premuto non si raffredda
    this.attesa -= dt;
    if (!d.cadenza) { if (premi && !this.bloccata && this.attesa <= 0) { this.spara = true; if (!this.acceso) this.evento('sparo', { da: [...o.bocca], a: this.mira, b: this.bersaglio, forza: 1, dir: this.verso }); this.scalda(d.scalda * dt); } this.acceso = this.spara; this.continuo(dt, o); }
    else {
      if (d.colpi && this.dentro < d.colpi && this.attesa < -d.ricarica) this.dentro = d.colpi;
      let n = 0; while (vuole && !this.bloccata && this.attesa <= 1e-9 && n++ < 8) { this.fuoco(o); this.voglia = 0; this.spara = true; let p = 1 / d.cadenza; if (d.colpi && --this.dentro <= 0) { this.dentro = d.colpi; p = d.ricarica; } this.attesa = (this.attesa < -dt - 1e-9 ? 0 : this.attesa) + p; } if (!vuole && this.attesa < -30) this.attesa = -30; if (premi && !this.bloccata) this.spara = true;
    }
    this.prima = premi;
  }
  scalda(k) { this.caldo += k; if (this.caldo >= 1 - 1e-9) { this.caldo = 1; this.bloccata = true; this.muto = false; } }
  /** Apre la direzione a caso dentro un cono */
  apri(D, largo) { if (!largo) return D; const a = this.r() * 6.2832, k = Math.sqrt(this.r()) * largo, c = Math.cos(a) * k, s = Math.sin(a) * k, l = Math.hypot(D[0], D[2]) || 1, x = D[2] / l, z = -D[0] / l; return unito(D[0] + x * c - D[0] * D[1] / l * s, D[1] + l * s, D[2] + z * c - D[2] * D[1] / l * s); }
  fuoco(o) {
    const d = this.def, B = [...o.bocca]; if (d.modo === 'lancio' && this.bersaglio && this.sp) this.verso = this.anticipo(B, d); const W = this.verso, e = this.evento('sparo', { da: B, a: [...this.mira], b: this.bersaglio, forza: 1, dir: W }); this.scalda(d.scalda);
    if (d.modo === 'maglio') { this.battuta = { t: .22, presi: new Set(), arma: this.id, d }; e.dir = unito(...o.dir); return this.martella(B, e.dir, true); } if (d.modo === 'pallini') return this.pallini(B, W, d);
    const D = this.apri(W, (d.largo || 0) * (o.fermo ? .7 : 1)), v = this.vel, c = { arma: this.id, def: d, p: B, v: [v[0] + D[0] * d.v, v[1] + D[1] * d.v, v[2] + D[2] * d.v], t: 0, visto: 0, muro: -1, su: null, passa: d.passa || 0, evita: null, da: [...B] };
    if (this.colpi.length >= 80) this.colpi.shift(); this.colpi.push(c); if (d.cavo) this.cavo = { stato: 'va', a: c.p, c, t: 0, b: null, f: null, dt: 0 };
  }
  pallini(B, W, d) {
    const H = new Map(); let fuori = 0; for (let i = 0; i < d.pallini; i++) { const D = this.apri(W, d.largo), m = this.muro(B, D, d.lungo), c = this.bestia(B, D, m.t); if (c) { const k = c.b.id + '_' + c.parte, h = H.get(k); if (h) h.n++; else H.set(k, { ...c, n: 1, D }); } else if (m.su) { if (m.e) this.lancia(m.e.c, D[0] * d.urta, .5, D[2] * d.urta); if (fuori++ < 4) this.evento('colpo', { da: B, a: lungo2(B, D, m.t), b: null, su: m.su, forza: .3, dir: D }); } }
    for (const h of H.values()) { if (h.b.salute > 0) this.ferisci(h.f, h.b, d.danno * h.n, d, h.p, h.D, d.spinta * h.n / d.pallini, h.parte); this.evento('colpo', { da: B, a: h.p, b: h.b, su: 'bestia', parte: h.parte, forza: h.n / d.pallini, dir: h.D }); }
  }
  /** Il maglio: tutto quello che c'è nel mezzo cono davanti al muso, e quello che ci entra finché la testa è fuori (.22 s). Ogni cosa una volta sola */
  martella(B, D, primo) {
    const { presi, arma, d } = this.battuta, c = lungo2(B, D, d.lungo * .5);
    for (let i = 0; i < this.nv; i++) {
      const e = this.vivi[i], b = e.b; if (!viva(b) || presi.has(b) || Math.hypot(e.x - c[0], e.y - c[1], e.z - c[2]) - e.r > d.lungo) continue; let m = 1e9, S = null;
      for (const s of b.sfere) { const x = s.x - B[0], y = s.y - B[1], z = s.z - B[2], av = x * D[0] + z * D[2], l = Math.hypot(x, z), q = Math.hypot(x, y * .7, z) - s.r; if (av + s.r < 0 || q > d.lungo || l > .5 && av < l * .45 - s.r) continue; if (q < m) { m = q; S = s; } }
      if (!S) continue; const x = S.x - B[0], y = S.y - B[1], z = S.z - B[2], V = unito(x, Math.max(0, y) * .4 + .25 * Math.hypot(x, z), z), dir = unito(V[0] + D[0], V[1], V[2] + D[2]), p = lungo2(B, unito(x, y, z), Math.max(0, m)); presi.add(b); this.ferisci(e.f, b, d.danno, d, p, dir, d.spinta, S.parte); this.evento('colpo', { arma, da: B, a: p, b, su: 'bestia', parte: S.parte, forza: 1, dir });
    }
    for (let i = 0; i < this.nb; i++) { const e = this.bid[i], x = e.x - B[0], y = e.y - B[1], z = e.z - B[2], l = Math.hypot(x, y, z); if (l > d.lungo + .5 || presi.has(e.c) || x * D[0] + z * D[2] < l * .35) continue; presi.add(e.c); this.lancia(e.c, D[0] * d.urta, 4, D[2] * d.urta); this.evento('colpo', { arma, da: B, a: [e.x, e.y, e.z], b: null, su: 'lamiera', forza: .8, dir: D }); }
    if (primo && !presi.size) { const m = this.muro(B, D, d.lungo * .7, false); if (m.su) this.evento('colpo', { arma, da: B, a: lungo2(B, D, m.t), b: null, su: m.su, forza: .8, dir: D }); }
  }
  /** Raggio dello specchio e lingua di fuoco */
  continuo(dt, o) {
    const d = this.def, B = o.bocca, W = this.verso; this.tDanno -= dt; this.tEvento -= dt;
    if (d.modo === 'raggio') {
      if (!this.spara) { this.foga = Math.max(0, this.foga - dt * 3); this.su = null; return; } const m = this.muro(B, W, d.lungo), c = this.bestia(B, W, m.t);
      this.arrivo = c ? [...c.p] : lungo2(B, W, m.t); this.su = c ? 'bestia' : m.su; if (c && c.b === this.su0) this.foga = Math.min(1, this.foga + dt / .5); else { this.foga *= c ? .5 : Math.max(0, 1 - dt * 6); if (c) this.su0 = c.b; }
      if (c) { this.cotto = (this.cotto || 0) + d.danno * this.foga * (o.notte ? .5 : 1) * dt; if (this.tDanno <= 0) { this.tDanno = .1; this.ferisci(c.f, c.b, this.cotto, d, c.p, W, 0, c.parte); this.cotto = 0; } }
      if (this.su && this.tEvento <= 0) { this.tEvento = .15; this.evento('colpo', { da: [...B], a: this.arrivo, b: c ? c.b : null, su: this.su, parte: c && c.parte, forza: .2 + this.foga * .5, dir: W }); } return;
    }
    if (!this.spara) { this.getto = Math.max(0, this.getto - dt * d.lungo * 5); this.tDanno = Math.min(this.tDanno, 0); if (!this.getto) this.su = null; return; }
    const m = this.muro(B, W, d.lungo); this.getto = Math.min(m.t, this.getto + d.v * dt); const L = this.getto; this.arrivo = lungo2(B, W, L); this.su = L >= m.t - .01 ? m.su : null; if (this.tDanno > 0) return; const ogni = .1; this.tDanno = Math.max(0, this.tDanno + ogni); if (this.tDanno === 0) this.tDanno = ogni; let primo = true;
    for (let i = 0; i < this.nv; i++) {
      const e = this.vivi[i], b = e.b; if (!viva(b) || Math.hypot(e.x - B[0], e.y - B[1], e.z - B[2]) - e.r > L) continue; let S = null, ms = 1e9;
      for (const s of b.sfere) { const x = s.x - B[0], y = s.y - B[1], z = s.z - B[2], a = x * W[0] + y * W[1] + z * W[2]; if (a < -s.r || a - s.r > L || a >= ms) continue; if (Math.hypot(x - W[0] * a, y - W[1] * a, z - W[2] * a) < s.r + .3 + Math.max(0, a) * .14) { ms = a; S = s; } } if (!S) continue;
      const k = lim(1.35 - Math.max(0, ms - S.r) / d.lungo * .7, .65, 1), p = [S.x - W[0] * S.r, S.y - W[1] * S.r, S.z - W[2] * S.r]; this.ferisci(e.f, b, d.danno * ogni * k, d, p, W, 0, S.parte); if (d.incendia && !e.f.arde) this.brucia.set(b, { f: e.f, t: d.incendia[1], d }); if (primo && this.tEvento <= 0) { this.tEvento = .15; primo = false; this.evento('colpo', { da: [...B], a: p, b, su: 'bestia', parte: S.parte, forza: .4, dir: W }); }
    }
    if (primo && this.su && this.tEvento <= 0) { this.tEvento = .2; this.evento('colpo', { da: [...B], a: this.arrivo, b: null, su: this.su, forza: .25, dir: W }); } if (m.e && L >= m.t - .01) this.lancia(m.e.c, W[0] * .6, .1, W[2] * .6, 2);
  }

  // ---- quello che vola e quello che brucia ------------------------------------------------
  vola(dt) {
    const C = this.colpi; if (!C.length) return; let n = 0; const D = [0, 0, 0];
    for (let i = 0; i < C.length; i++) { const c = C[i]; if (this.avanza(c, dt, D)) C[n++] = c; else if (this.cavo && this.cavo.c === c && this.cavo.stato === 'va') { this.cavo.stato = 'torna'; this.cavo.t = 0; this.cavo.a = [...c.p]; } } C.length = n;
  }
  /** Un passo di un colpo: false quando ha finito */
  avanza(c, dt, D) {
    const d = c.def, p = c.p, v = c.v; c.t += dt; if (c.t > 6) return false; const g = c.t * d.v > d.lungo * 1.1 && d.modo === 'colpo' ? 16 : d.g; // oltre la gittata cade
    const x = v[0] * dt, y = v[1] * dt - g * dt * dt / 2, z = v[2] * dt, L = Math.hypot(x, y, z); v[1] -= g * dt; if (!(L > 1e-6)) return c.t < 6; D[0] = x / L; D[1] = y / L; D[2] = z / L;
    // rocce e luoghi: si guarda una volta sola per il prossimo decimo di secondo (la curva in un decimo è un centimetro o due)
    if (c.visto < dt) { const q = Math.max(.08 + this.r() * .04, dt * 1.01), f = this.fis.raggio(p[0], p[1], p[2], v[0] * q, (v[1] + g * dt) * q - g * q * q / 2, v[2] * q); c.visto = q; c.muro = f >= 0 ? f * q : -1; if (f >= 0) c.su = this.materia(); }
    let t = L, su = null, e = null, X = p[0] + x, Y = p[1] + y, Z = p[2] + z; const T = this.t;
    if (Y < T.altezza(X, Z)) { let a = 0, b = L; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (p[1] + D[1] * m < T.altezza(p[0] + D[0] * m, p[2] + D[2] * m)) b = m; else a = m; } t = b; su = 'sabbia'; }
    if (c.muro >= 0 && c.muro <= dt) { const m = c.muro / dt * L; if (m < t) { t = m; su = c.su; } } if (c.muro >= 0) c.muro -= dt; c.visto -= dt;
    if (this.nb) { const b = this.bidone(p, D, t, d.grosso); if (b) { t = b.t; su = 'lamiera'; e = b.e; } }
    const h = this.nv ? this.bestia(p, D, t, d.grosso, c.evita) : null; if (h) { t = h.t; su = 'bestia'; }
    if (!su) { p[0] = X; p[1] = Y; p[2] = Z; return isFinite(X + Y + Z) && Math.abs(X) < 1e4 && Math.abs(Z) < 1e4; }
    p[0] += D[0] * t; p[1] += D[1] * t; p[2] += D[2] * t; const a = [...p], W = [...D];
    if (d.modo === 'lancio') { this.scoppio(a, d, c.arma, W, h && h.b); return false; }
    if (h) {
      this.ferisci(h.f, h.b, d.danno, d, a, W, d.spinta || 0, h.parte); this.evento('colpo', { arma: c.arma, da: c.da, a, b: h.b, su, parte: h.parte, forza: lim(d.danno / 40, .2, 1), dir: W });
      if (d.cavo && this.cavo && this.cavo.c === c) { this.pelle(h.b, ...a); Object.assign(this.cavo, { stato: 'tiene', t: d.cavo, b: h.b, f: h.f, i: h.b.sfere.indexOf(this._s), dt: .15, a, d }); }
      if (c.passa > 0 && h.b.tipo === 'pulce') { c.passa--; c.evita = h.b; const q = .5; p[0] += D[0] * q; p[1] += D[1] * q; p[2] += D[2] * q; c.visto = 0; return true; } return false; // un tondino infila più pulci in fila
    }
    if (e) this.lancia(e.c, W[0] * d.urta, Math.max(.3, W[1] * d.urta) + d.urta * .25, W[2] * d.urta); this.evento('colpo', { arma: c.arma, da: c.da, a, b: null, su, forza: lim(d.danno / 40, .2, 1), dir: W }); if (this.cavo && this.cavo.c === c) Object.assign(this.cavo, { stato: 'tiene', t: .25, a, b: null }); return false;
  }
  scoppio(p, d, arma, dir, diretto = null) {
    const R = d.raggio, V = this.vivi, E = this.evento('botto', { arma, da: p, a: p, b: diretto, forza: d.tipo === 'botto' ? 1 : .45, r: R, dir, preso: 0 });
    for (let i = 0; i < this.nv; i++) {
      const e = V[i], b = e.b; if (!viva(b) || Math.hypot(e.x - p[0], e.y - p[1], e.z - p[2]) - e.r > R) continue; const q = b === diretto ? 0 : Math.max(0, this.pelle(b, ...p)); if (q > R) continue; if (b === diretto) this.pelle(b, ...p); E.preso++; const s = this._s, k = q < R * .4 ? 1 : 1 - .6 * (q - R * .4) / (R * .6), x = e.x - p[0], z = e.z - p[2], l = Math.hypot(x, z) || 1;
      this.ferisci(e.f, b, d.danno * k, d, [s.x, s.y, s.z], unito(x / l, .55, z / l), (d.spinta || 0) * k, s.parte);
    }
    if (d.tipo === 'botto') { // i bidoni della strada saltano; il mezzo di chi gioca al massimo sobbalza
      for (let i = 0; i < this.nb; i++) { const e = this.bid[i], a = e.c.GetPosition(), x = a.GetX() - p[0], y = a.GetY() - p[1], z = a.GetZ() - p[2], l = Math.hypot(x, y, z); if (l > R * 1.5) continue; const k = 1 - .6 * l / (R * 1.5), h = Math.hypot(x, z) || 1; this.lancia(e.c, x / h * 6 * k, 8.5 * k, z / h * 6 * k, 14); }
      const A = this.auto; if (A && A.corpo && this.fis.J) { const x = A.pos[0] - p[0], z = A.pos[2] - p[2], l = Math.hypot(x, A.pos[1] - p[1], z), k = 1 - l / (R * 1.7), v = A.corpo.GetLinearVelocity(), vx = v.GetX(), vy = v.GetY(), vz = v.GetZ(); if (k > 0 && vy < .8) { const w = this._a || (this._a = new this.fis.J.Vec3()), h = Math.max(1, l); w.Set(vx + x / h * .5 * k, Math.max(vy, Math.min(1.1, vy + 1.3 * k)), vz + z / h * .5 * k); A.corpo.SetLinearVelocity(w); } }
    }
    if (d.arde) { const f = this.fis.raggio(p[0], p[1] + .3, p[2], 0, -4, 0), y = Math.max(this.t.altezza(p[0], p[2]), f > 0 ? p[1] + .3 - 4 * f : -1e9); if (p[1] - y > 3.5) return; const q = this.fuochi.find(f => Math.hypot(f[0] - p[0], f[2] - p[2]) < d.piazza * .6 && Math.abs(f[1] - y) < 2); if (q) { q[4] = Math.max(q[4], d.arde); q[5] = Math.max(q[5], q[4]); q[3] = Math.max(q[3], d.piazza); if (d.brace > q[6]) { q[6] = d.brace; q[7] = d; } } else { if (this.fuochi.length >= 12) this.fuochi.shift(); this.fuochi.push([p[0], y, p[2], d.piazza, d.arde, d.arde, d.brace, d]); } }
  }
  /** Fuochi a terra e bestie incendiate: un morso ogni quarto di secondo. Due fuochi vicini non si sommano */
  ardi(dt) {
    const F = this.fuochi; let n = 0; for (const f of F) if ((f[4] -= dt) > 0) F[n++] = f; F.length = n; if (!n && !this.brucia.size) { this.tBrucia = 0; return; } if ((this.tBrucia += dt) < .25) return; const q = this.tBrucia; this.tBrucia = 0;
    if (n) for (let i = 0; i < this.nv; i++) { const e = this.vivi[i], b = e.b; if (!viva(b)) continue; let m = null, S = null; for (const f of F) { if (m && f[6] <= m[6] || Math.hypot(e.x - f[0], e.z - f[2]) > e.r + f[3]) continue; for (const s of b.sfere) if (Math.hypot(s.x - f[0], s.z - f[2]) < f[3] + s.r && s.y - s.r < f[1] + 1.3 && s.y + s.r > f[1] - .5) { m = f; S = s; break; } } if (m) this.ferisci(e.f, b, m[6] * q, m[7], [S.x, S.y - S.r, S.z], [0, 1, 0], 0, S.parte, 'fuoco'); }
    for (const [b, f] of this.brucia) { if ((f.t -= q) <= -.01 || !viva(b) || !f.f.attivi.includes(b)) { this.brucia.delete(b); continue; } this.ferisci(f.f, b, f.d.incendia[0] * q, f.d, [b.x, b.y + .5, b.z], [0, 1, 0], 0, 'corpo', 'fuoco'); }
  }
  /** Il cavo dell'arpione: tiene, tira la bestia verso il mezzo, si riavvolge */
  tira(dt) {
    const c = this.cavo, B = this.bocca; if (!B) { this.cavo = null; return; } if (c.stato === 'va') { c.a = c.c.p; return; } c.t -= dt;
    if (c.stato === 'tiene') {
      if (c.b) { const s = c.b.sfere[c.i] || c.b.sfere[0]; if (!s || !viva(c.b) || !c.f.attivi.includes(c.b)) c.t = 0; else { c.a = [s.x, s.y, s.z]; const l = dist(c.a, B); if (l > c.d.lungo * 1.3) c.t = 0; else if ((c.dt -= dt) <= 0 && l > 5) { c.dt = .15; c.f.colpisci(c.b, 0, { p: c.a, dir: unito(c.a[0] - B[0], 0, c.a[2] - B[2]), tipo: 'punta', spinta: -1.9, cavo: true }); } } }
      if (c.t <= 0) { c.stato = 'torna'; c.a = [...c.a]; c.b = null; } return;
    }
    const l = dist(c.a, B), k = Math.min(1, dt * Math.max(60, l * 6) / (l || 1)); if (l < 1.2 || k >= 1) { this.cavo = null; return; } for (let i = 0; i < 3; i++) c.a[i] += (B[i] - c.a[i]) * k; if (c.b) c.b = null;
  }
}
