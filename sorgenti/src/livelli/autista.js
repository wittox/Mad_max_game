// Chi guida gli altri mezzi: tiene le mani su un Veicolo vero, con la stessa fisica di chi gioca. Qui stanno anche le linee da seguire e i conti delle ammaccature.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), avvolgi = a => Math.atan2(Math.sin(a), Math.cos(a)), NIENTE = { sterzo: 0, gas: 0, freno: 0 };

/** Un punto del mondo scritto nei dati -> { x, z, rot }. q: [x, z, rot] | { strada, metro, lato, verso: -1 all'indietro } | { posto, x, z, rot, lato } (nel riferimento del posto). lato: metri a sinistra. */
export function dove(t, q) {
  if (Array.isArray(q)) return { x: q[0], z: q[1], rot: q[2] || 0 };
  if (q.posto) { const p = t.posti.find(p => p.id === q.posto), c = Math.cos(p.rot), s = Math.sin(p.rot), x = (q.x || 0) + (q.lato || 0), z = q.z || 0; return { x: p.x + x * c + z * s, z: p.z - x * s + z * c, rot: avvolgi(p.rot + (q.rot || 0)) }; }
  const S = t.strade.find(s => s.nome === q.strada).pt, n = S.length, i = q.strada === 'anello' || q.strada === 'grande' ? ((Math.round(q.metro) % n) + n) % n : lim(Math.round(q.metro < 0 ? n + q.metro : q.metro), 0, n - 1), p = S[i], v = q.verso || 1, tx = p.tx * v, tz = p.tz * v, l = q.lato || 0;
  return { x: p.x + tz * l, z: p.z - tx * l, rot: avvolgi(Math.atan2(tx, tz) + (q.rot || 0)) };
}
/** Come dove, ma si sposta di quel poco che serve per non stare dentro un masso, un relitto o un palo */
export function sgombro(t, q, r = 2.2) {
  const p = dove(t, q), libero = (x, z) => !t.rocce.some(o => Math.hypot(o.x - x, o.z - z) < o.g + r) && !t.oggetti.some(o => Math.hypot(o.x - x, o.z - z) < r + 3.4) && !t.pali.some(o => Math.hypot(o.x - x, o.z - z) < r) && t.normale(x, z)[1] > .9;
  for (let k = 0; k < 90; k++) { const a = k * 2.4, d = Math.sqrt(k) * 1.5, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (libero(x, z)) return { ...p, x, z }; } return p;
}

/** La linea da seguire, un punto al metro: { x, z, tx, tz, w }. via: pezzi di strada { strada, da, a, lato } (da > a: all'indietro) e punti liberi, uniti in ordine */
export function linea(t, via) {
  const o = []; const metti = (x, z, w) => { const u = o[o.length - 1]; if (u) { const d = Math.hypot(x - u.x, z - u.z); for (let k = 1; k < d - .5; k++) o.push({ x: u.x + (x - u.x) * k / d, z: u.z + (z - u.z) * k / d }); if (d < .3) return; } o.push({ x, z, w }); };
  for (const q of via) {
    if (!q.strada) { const p = dove(t, q); metti(p.x, p.z); continue; }
    const S = t.strade.find(s => s.nome === q.strada), P = S.pt, n = P.length, chiusa = q.strada === 'anello' || q.strada === 'grande', giusto = m => m === undefined ? n - 1 : m < 0 ? n + m : m; let a = giusto(q.da || 0), b = giusto(q.a); if (chiusa && b < a && !q.indietro) b += n; if (!chiusa) { a = Math.min(a, n - 1); b = Math.min(b, n - 1); }
    const v = b < a ? -1 : 1; for (let i = a; v > 0 ? i <= b : i >= b; i += v) { const p = P[((i % n) + n) % n], l = (q.lato || 0) * v; metti(p.x + p.tz * l, p.z - p.tx * l, p.w); }
  }
  const n = o.length, X = o.map(p => p.x), Z = o.map(p => p.z), R = 5; for (let g = 0; g < 2; g++) { const A = X.slice(), B = Z.slice(); for (let i = 1; i < n - 1; i++) { const r = Math.min(R, i, n - 1 - i); let x = 0, z = 0; for (let k = -r; k <= r; k++) { x += A[i + k]; z += B[i + k]; } X[i] = x / (2 * r + 1); Z[i] = z / (2 * r + 1); } }
  const s = [0, 0, 0, 0, 0]; let w = null; for (let i = 0; i < n; i++) { const p = o[i], a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], h = Math.hypot(dx, dz) || 1; p.x = X[i]; p.z = Z[i]; p.tx = dx / h; p.tz = dz / h; if (i % 8 === 0) { t.superficie(p.x, p.z, s); w = [...s]; } p.w = w; }
  // i dossi: quanto forte ci si passa sopra senza volare via (m/s)
  const Y = o.map(p => t.altezza(p.x, p.z)); for (let i = 0; i < n; i++) { const a = Y[Math.max(0, i - 9)], b = Y[Math.min(n - 1, i + 9)], c = (2 * Y[i] - a - b) / 81; o[i].d = c > .004 ? Math.sqrt(17 / c) : 99; } return o;
}
/** Quanto manca alla fine della linea, partendo dal punto più vicino a (x, z) */
export const piuVicino = (L, x, z, da = 0, a = L.length) => { let m = 1e9, j = da; for (let i = Math.max(0, da); i < Math.min(L.length, a); i++) { const d = (L[i].x - x) ** 2 + (L[i].z - z) ** 2; if (d < m) { m = d; j = i; } } return j; };

/** Le ammaccature: un colpo è una velocità che cambia di scatto fra un passo e l'altro. resiste: la somma dei colpi (m/s) che il mezzo sopporta; botta: quanta salute si può perdere al massimo in un urto solo (mezzo secondo) */
export class Ammacchi {
  constructor(v, resiste = 30, soglia = 1, botta = 1) { this.botta = botta; this.tU = 0; this.persa = 0; this.v = v; this.resiste = resiste; this.soglia = soglia; this.salute = 1; this.azzera(); }
  azzera() { this.p = [...this.v.vel]; this.n = this.v.nRiprese; this.colpo = 0; this.buono = 3; this.somma = 0; }
  /** quanto: chi colpisce con il muso si fa meno male. -> quanto è stato forte il colpo di questo passo, in m/s (0 = niente) */
  passo(dt, quanto = 1) {
    if ((this.tU -= dt) <= 0) this.persa = 0;
    const v = this.v.vel, p = this.p, d = Math.hypot(v[0] - p[0], v[1] - p[1] + 9.81 * dt, v[2] - p[2]); p[0] = v[0]; p[1] = v[1]; p[2] = v[2]; this.colpo = 0; if (this.n !== this.v.nRiprese || this.buono > 0) { this.n = this.v.nRiprese; this.buono--; return 0; }
    if (d > this.soglia * .5) { this.colpo = d; if (d > this.soglia) { if (this.tU <= 0) this.tU = .5; const q = Math.min((d - this.soglia * .6) / this.resiste * quanto, this.botta - this.persa); this.persa += q; this.salute = Math.max(0, this.salute - q); this.somma += d; } } return this.colpo;
  }
}

/** umore: 'segue' la linea fino in fondo; 'giro' la ripete; 'insegue' il bersaglio; 'fermo'. ritmo: 1 = va forte quanto può. frecce: sterza tutto o niente, come chi gioca con i tasti */
export class Autista {
  constructor(v, { L = null, umore = 'segue', ritmo = .9, sbaglia = 1, frecce = false, bersaglio = null, seme = 1, corsia = 0, vmax = 75 } = {}) {
    Object.assign(this, { v, L, umore, ritmo, sbaglia, frecce, bersaglio, seme, corsia, vmax }); this.com = { ...NIENTE }; this.j = 0; this.k = 0; this.t = seme * 7.3; this.fermo = 0; this.nato = 0; this.scarto = 0; this.schiva = 0; this.tSchiva = 0; this.respiro = 0; this.vt = 0; this.w = null; this.arrivato = false; this.scia = []; if (L) this.j = piuVicino(L, v.pos[0], v.pos[2]);
  }
  /** Le briciole lasciate dal bersaglio: chi insegue da lontano passa dove è passato lui */
  briciole() { const b = this.bersaglio, s = this.scia, u = s[s.length - 1]; if (!u || Math.hypot(b.pos[0] - u.x, b.pos[2] - u.z) > 3) { s.push({ x: b.pos[0], z: b.pos[2] }); if (s.length > 160) s.shift(); } }
  passo(dt, altri = []) {
    const { v, com } = this, R = v.R; this.t += dt; this.nato += dt; if (this.bersaglio) this.briciole(); if (this.umore === 'fermo') { com.sterzo = com.gas = 0; com.freno = v.velocita > .7 ? 1 : 0; return com; }
    if (this.k++ % 4 === 0) this.pensa(dt * 4, altri); const w = this.w; if (!w) return com;
    const dx = w.x - v.pos[0], dz = w.z - v.pos[2]; let a = Math.atan2(dx * R[0] + dz * R[2], dx * R[6] + dz * R[8]); const vt = this.vt;
    // fermo contro qualcosa: un po' indietro, girando il muso, e poi riparte
    this.fermo = v.kmh < 3 && this.nato > 3 ? this.fermo + dt : v.kmh > 8 ? 0 : this.fermo; if (this.fermo > 4.6) this.fermo = 0; if (this.fermo > 2.2) { com.sterzo = a > 0 ? 1 : -1; com.gas = 0; com.freno = 1; return com; }
    // chi guida con i tasti lascia la freccia un po' prima che il muso sia dritto
    const r = Math.atan2(R[6], R[8]); this.gira = (this.gira || 0) * .9 + avvolgi(r - (this.r ?? r)) / dt * .1; this.r = r; if (this.frecce) a -= this.gira * (v.P.moto ? .4 : .15);
    com.sterzo = this.frecce ? (Math.abs(a) > (com.sterzo ? .025 : v.P.moto ? .05 : .07) && !(com.sterzo * a > 0) ? -Math.sign(a) : 0) : lim(-a * 3.6, -1, 1); com.gas = v.velocita < vt ? 1 : 0; com.freno = v.velocita > vt * 1.12 + .5 ? .6 : 0; if (this.respiro > 0) { this.respiro -= dt; com.gas *= .3; } return com;
  }
  pensa(dt, altri) {
    const { v } = this, x = v.pos[0], z = v.pos[2], vv = Math.max(4, v.velocita), R = v.R; let w, vt = this.vmax;
    if (this.umore === 'insegue') { const q = this.caccia(vv); w = q.w; vt = q.vt; if (!w) return; }
    else {
      const L = this.L, n = L.length, giro = this.umore === 'giro', id = i => giro ? (i + n * 2) % n : lim(i, 0, n - 1); let m = 1e9, jj = this.j; for (let k = -8; k < 45; k++) { const q = L[id(this.j + k)], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < m) { m = d; jj = id(this.j + k); } } if (m > 60 ** 2) jj = piuVicino(L, x, z); this.j = jj;
      if (!giro && jj >= n - 6) this.arrivato = true; let su = 99; for (let k = 2; k < 2 + vv * 1.6; k += 3) su = Math.min(su, Math.sqrt(L[id(jj + k)].d ** 2 + 8 * k)); const s = L[jj].w, mu = s[0] * .98 + s[1] * .7 + s[2] * .5 + s[3] * .8 + s[4] * .84; let v2 = 1e4; for (let k = 5; k < Math.max(75, vv * 3); k += 5) { const p = L[id(jj + k)], q = L[id(jj + k + 12)], c = Math.abs(p.tx * q.tz - p.tz * q.tx) / 12; v2 = Math.min(v2, mu * (7.06 / Math.max(c, .0012) + 8 * Math.max(0, k - 12))); } const fine = giro || this.oltre ? 99 : Math.sqrt(6 * Math.max(4, n - jj)); vt = Math.min(this.vmax, Math.sqrt(v2), fine, su) * this.ritmo;
      const p = L[id(jj + 5 + Math.round(vv * (v.P.moto ? .9 : .55)))], l = this.scarto + this.corsia + Math.sin(this.t * .31 + this.seme * 2) * .9 * this.sbaglia; w = { x: p.x + p.tz * l, z: p.z - p.tx * l };
      if (this.sbaglia) vt *= 1 - .07 * this.sbaglia * (.5 + .5 * Math.sin(this.t * .23 + this.seme * 5));
    }
    // massi e relitti sulla traiettoria: tre raggi verso dove si vuole andare, dieci volte al secondo. Gli altri mezzi più lenti si passano di lato
    if (!this.cieco && (this.tSchiva -= dt) <= 0) {
      this.tSchiva = .1; let dx = w.x - x, dz = w.z - z; const h = Math.hypot(dx, dz) || 1; dx /= h; dz /= h; const D = Math.min(h + 4, 6 + vv * 1.1), I = this.mezzaLarghezza ||= Math.max(...v.assi.map(a => a.x)) + .25, y = v.pos[1] + .75, tiro = l => { const f = v.mondo.raggio(x + dz * l, y, z - dx * l, dx * D, lim((v.mondo.altezza(w.x, w.z) + .75 - y) / h, -.4, .4) * D, dz * D); return f < 0 ? 1 : f; };
      const c = Math.min(tiro(0), tiro(I), tiro(-I)); let vuole = 0; if (c < 1) { const s = tiro(I + 2.4), d = tiro(-I - 2.4); vuole = (s > d ? 1 : -1) * (I + 2.2); if (Math.max(s, d) < .98) vuole *= 1.7; }
      else if (this.umore !== 'insegue') for (const o of altri) if (o !== v) { const ax = o.pos[0] - x, az = o.pos[2] - z, av = ax * dx + az * dz, la = ax * dz - az * dx; if (av > 0 && av < 9 + vv * .7 && Math.abs(la) < 2.7 && o.velocita < v.velocita + 1) vuole = la > 0 ? -3 : 3; }
      this.voluto = vuole; if (vuole) this.tiene = .9; else if ((this.tiene -= .1) > 0) this.voluto = this.schiva; this.schiva = this.voluto;
    }
    this.scarto += (this.schiva - this.scarto) * Math.min(1, dt * 4); if (this.umore === 'insegue' && this.scarto) { const dx = w.x - x, dz = w.z - z, h = Math.hypot(dx, dz) || 1; w = { x: w.x + dz / h * this.scarto, z: w.z - dx / h * this.scarto }; } void R; this.w = w; this.vt = vt;
  }
  /** Da lontano segue le briciole, da vicino si affianca, poi stringe e taglia la strada */
  caccia(vv) {
    const { v, bersaglio: b } = this, dx = b.pos[0] - v.pos[0], dz = b.pos[2] - v.pos[2], d = Math.hypot(dx, dz), S = this.scia; if (!S.length) return {};
    if (d > 34 && S.length > 6 && !this.dritto) { let m = 1e9, j = 0; for (let i = 0; i < S.length; i++) { const q = (S[i].x - v.pos[0]) ** 2 + (S[i].z - v.pos[2]) ** 2; if (q < m) { m = q; j = i; } } const p = S[Math.min(S.length - 1, j + 2 + Math.round(vv * .55 / 3))], q = S[Math.min(S.length - 1, j + 5 + Math.round(vv * .5))]; const a1 = Math.atan2(p.x - v.pos[0], p.z - v.pos[2]), a2 = Math.atan2(q.x - p.x, q.z - p.z), piega = p === q ? 0 : Math.abs(avvolgi(a2 - a1)); return { w: p, vt: Math.min(this.vmax, lim(34 - piega * 34, 9, 40)) * (.85 + .25 * this.ritmo) }; }
    const R = b.R, bv = Math.hypot(b.vel[0], b.vel[2]), av = -(dx * R[6] + dz * R[8]), la = -(dx * R[0] + dz * R[2]), lento = bv < 4, k = lento ? .3 : lim(d / Math.max(9, vv), .15, .9); let x = b.pos[0] + b.vel[0] * k, z = b.pos[2] + b.vel[2] * k;
    if (!lento && av < -2 && this.ritmo > .5) { const s = (la || this.seme % 2 - .5) > 0 ? 1 : -1, l = av < -9 ? 2.6 * s : 1.2 * s; x += R[0] * l + R[6] * 3; z += R[2] * l + R[8] * 3; } else if (!lento) { x += R[6] * 5; z += R[8] * 5; }
    const a = Math.abs(avvolgi(Math.atan2(x - v.pos[0], z - v.pos[2]) - Math.atan2(v.R[6], v.R[8])));
    // due che si girano attorno non si toccano mai: dopo due secondi si allarga, poi torna
    if (this.largo > 0) { this.largo--; return { w: { x: v.pos[0] + v.R[6] * 25, z: v.pos[2] + v.R[8] * 25 }, vt: 14 }; } this.tondo = d < 18 && a > .6 ? (this.tondo || 0) + 1 : 0; if (this.tondo > 66) { this.tondo = 0; this.largo = 32 + this.seme * 9; } return { w: { x, z }, vt: a > 1.2 || (a > .5 && d < 15) ? 7 : a > .6 ? 13 : Math.min(this.vmax, d < 16 && !lento ? bv + 5 + 4 * this.ritmo : 40) };
  }
}
