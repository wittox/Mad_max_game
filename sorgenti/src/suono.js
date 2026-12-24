// Tutti i suoni sono calcolati qui, da zero. Il motore usa 12 campioni (6 regimi x gas/rilascio) sfumati fra loro.
import { caso } from './rumore.js';
const FS = 32000, lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const REGIMI = [780, 1300, 2050, 3000, 4100, 5300];

/** V8 a croce: otto scoppi ogni due giri, irregolari su ciascuna bancata: da lì viene il borbottio. */
export function campioneMotore(giri, carico, seme) {
  const r = caso(seme), ciclo = 120 / giri, nc = Math.max(4, Math.round(1.15 / ciclo)), n = Math.round(ciclo * nc * FS), out = new Float32Array(n), acc = [0, 90, 180, 270, 360, 450, 540, 630], banca = [0, 1, 1, 0, 1, 0, 0, 1];
  const E = [new Float32Array(n), new Float32Array(n)], N = new Float32Array(n), cil = acc.map(() => 1 + (r() - .5) * .22);
  for (let c = 0; c < nc; c++) for (let k = 0; k < 8; k++) {
    const t0 = ((c + acc[k] / 720) * ciclo + (r() - .5) * .00035) * FS, a = cil[k] * (1 + (r() - .5) * (carico ? .16 : .55)) * (carico ? 1 : .42), at = (carico ? .0011 : .0020) * FS, de = (.0052 + .004 * (780 / giri)) * FS, L = Math.min(n, de * 7) | 0;
    for (let i = 0; i < L; i++) { const j = (Math.floor(t0) + i + n) % n, x = i / de, y = (1 - Math.exp(-i / at)) * Math.exp(-x) * (1 - x * .55); E[banca[k]][j] += y * a; N[j] += Math.exp(-i / (de * .8)) * a; }
  }
  // due tubi di scarico di lunghezza diversa (eco negativa), filtro marmitta, saturazione
  const D = [Math.round(FS * 2 * 2.35 / 480), Math.round(FS * 2 * 2.75 / 480)], B = D.map(d => new Float32Array(d)), P = [0, 0], lpF = 1 - Math.exp(-6.28 * (carico ? 1500 + giri * .55 : 700 + giri * .22) / FS); let l1 = 0, l2 = 0, hp = 0, pr = 0, nb = 0, nl = 0, b1 = 0, b2 = 0;
  const W = new Float32Array(n); for (let i = 0; i < n; i++) W[i] = r() * 2 - 1; // stesso rumore a ogni passata: cosi' il campione si richiude senza schiocco
  const fb = 6.28 * (105 + giri * .012) / FS, q = .985;
  for (let g = 0; g < 3; g++) for (let i = 0; i < n; i++) {
    let s = 0; for (let b = 0; b < 2; b++) { const o = B[b][P[b]], x = E[b][i] - o * .56; B[b][P[b]] = x * .7 + (B[b][(P[b] + 1) % D[b]]) * .3; P[b] = (P[b] + 1) % D[b]; s += x; }
    const w = W[i]; nb += (w - nb) * .42; nl += (nb - nl) * .05; s += (nb - nl) * N[i] * (carico ? .55 + giri / 9000 : .18) + (nb - nl) * (carico ? .06 : .035);
    b1 += fb * b2; b2 += fb * (s * .22 - b1 - b2 * (1 - q) * 14); s += b1 * .9;                // risonanza della cassa
    l1 += lpF * (s - l1); l2 += lpF * (l1 - l2); let y = l2 * .72 + l1 * .28; hp += .0045 * (y - hp); y -= hp; y = Math.tanh(y * (carico ? 1.5 : 1.0)); pr = y; if (g === 2) out[i] = y;
  }
  return norma(out, carico ? .85 : .62);
}
function norma(a, v) { let s = 0, p = 0; for (const x of a) { s += x * x; p = Math.max(p, Math.abs(x)); } const k = Math.min(v * .30 / Math.sqrt(s / a.length), .98 / p); for (let i = 0; i < a.length; i++) a[i] *= k; return a; }
function ciclico(a, m) { const n = a.length - m, o = a.slice(0, n); for (let i = 0; i < m; i++) { const t = i / m; o[i] = a[i] * Math.sqrt(t) + a[n + i] * Math.sqrt(1 - t); } return o; }
function filtra(a, tipo, f, q = .7) { const w = 6.28318 * f / FS, c = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2; if (tipo === 'b') { b0 = al; b1 = 0; b2 = -al; } else if (tipo === 'l') { b1 = 1 - c; b0 = b2 = b1 / 2; } else { b1 = -(1 + c); b0 = b2 = -b1 / 2; } const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al, o = new Float32Array(a.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < a.length; i++) { const x = a[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o; }
const bianco = (s, seme) => { const r = caso(seme), o = new Float32Array(s * FS | 0); for (let i = 0; i < o.length; i++) o[i] = r() * 2 - 1; return o; };
const somma = (...L) => { const o = new Float32Array(L[0][0].length); for (const [a, k] of L) for (let i = 0; i < o.length; i++) o[i] += a[i] * k; return o; };
function sassetti(s, quanti, fa, fb, seme) { const r = caso(seme), o = new Float32Array(s * FS | 0); for (let k = 0; k < quanti; k++) { const p = (r() * o.length) | 0, f = 6.28 * (fa + (fb - fa) * r()) / FS, d = (.0012 + r() * .005) * FS, a = Math.pow(r(), 2.5); for (let i = 0; i < d * 6; i++) o[(p + i) % o.length] += a * Math.sin(i * f) * Math.exp(-i / d); } return o; }
function modi(s, L, seme, rum) { const r = caso(seme), o = new Float32Array(s * FS | 0); for (const [f, a, d] of L) { const w = 6.28318 * f / FS, ph = r() * 6; for (let i = 0; i < o.length; i++) o[i] += a * Math.sin(i * w + ph) * Math.exp(-i / (d * FS)); } if (rum) { let l = 0; for (let i = 0; i < o.length; i++) { l += (r() * 2 - 1 - l) * rum[1]; o[i] += l * rum[0] * Math.exp(-i / (rum[2] * FS)); } } for (let i = 0; i < 40; i++) o[i] *= i / 40; return norma(o, 1.1); }

export function tuttiISuoni() { // nome -> Float32Array a 32 kHz
  const S = {}; REGIMI.forEach((g, i) => { S['gas' + i] = campioneMotore(g, 1, 10 + i); S['ril' + i] = campioneMotore(g, 0, 40 + i); });
  const m = 6400; const w = bianco(2.6, 1), w2 = bianco(2.6, 2);
  S.asfalto = norma(ciclico(somma([filtra(w, 'b', 190, .6), 1], [filtra(w2, 'b', 720, .7), .38], [filtra(w, 'b', 1500, .8), .10]), m), .8);
  S.terra = norma(ciclico(somma([filtra(w, 'b', 260, .5), .7], [filtra(w2, 'b', 1500, .5), .30], [filtra(sassetti(2.6, 900, 700, 3600, 5), 'l', 5200), .75]), m), .8);
  S.sabbia = norma(ciclico(somma([filtra(w, 'b', 420, .4), .55], [filtra(w2, 'b', 2600, .5), .45], [filtra(w, 'l', 130), .9]), m), .75);
  S.roccia = norma(ciclico(somma([filtra(w, 'b', 150, .7), 1], [filtra(sassetti(2.6, 420, 180, 1300, 6), 'l', 3000), .9], [filtra(w2, 'b', 900, .7), .25]), m), .8);
  { const n = 2.6 * FS | 0, o = new Float32Array(n), r = caso(8), F = [742, 871, 1130, 1486, 2240], ph = F.map(() => 0); let j = 0, j2 = 0; for (let i = 0; i < n; i++) { j += (r() * 2 - 1 - j) * .004; j2 += (r() * 2 - 1 - j2) * .0006; F.forEach((f, k) => { ph[k] += 6.28318 * f * (1 + j * .55 + j2 * 1.4) / FS; o[i] += Math.sin(ph[k] + .6 * Math.sin(ph[k] * .5)) * [1, .8, .5, .3, .12][k] * (1 + j2 * 6); }); } S.stridio = norma(ciclico(somma([o, .55], [filtra(w, 'b', 1300, .9), .8]), m), .7); }
  S.scivola = norma(ciclico(somma([filtra(w, 'b', 900, .4), .8], [filtra(w2, 'l', 300), .8], [filtra(sassetti(2.6, 1800, 900, 5200, 9), 'l', 7000), .55]), m), .8);
  S.vento = norma(ciclico(somma([filtra(w, 'b', 330, .5), 1], [filtra(w2, 'b', 980, 1.1), .35]), m), .7);
  S.brezza = norma(ciclico(filtra(filtra(w2, 'b', 420, .8), 'l', 900), m), .6);
  S.striscia = norma(ciclico(somma([filtra(w, 'b', 2100, 1.4), .8], [filtra(w2, 'b', 3700, 3), .5], [filtra(w, 'b', 640, 2), .8]), m), .8);
  S.ammo = modi(.35, [[62, 1, .055], [94, .6, .045], [148, .25, .03]], 3, [.9, .08, .03]); S.cigolio = modi(.22, [[512, .5, .05], [777, .4, .04], [1190, .2, .03]], 4, [.5, .3, .02]);
  S.botto0 = modi(.9, [[88, 1, .09], [163, .8, .10], [311, .55, .16], [487, .45, .19], [731, .32, .15], [1127, .22, .12], [1810, .12, .08]], 5, [2.6, .35, .035]); S.botto1 = modi(.8, [[104, 1, .08], [231, .7, .12], [402, .5, .14], [655, .36, .17], [980, .26, .13], [1530, .16, .09]], 6, [2.8, .45, .03]);
  S.bidone = modi(1.0, [[176, 1, .16], [293, .8, .22], [418, .55, .25], [702, .4, .20], [1015, .3, .15], [1490, .15, .1]], 7, [1.5, .4, .02]);
  for (let k = 0; k < 3; k++) S['sasso' + k] = modi(.12, [[640 + k * 410, 1, .010], [1420 + k * 530, .6, .012], [290 + k * 60, .5, .02]], 20 + k, [1.2, .6, .005]);
  S.sfiato = modi(.28, [[96, 1, .03], [71, .8, .05]], 30, [3.5, .5, .035]);
  return S;
}

/** Se il browser non dà l'audio si gioca lo stesso, in silenzio. */
export const MUTO = { c: { suspend: async () => {}, resume: async () => {} }, carica() {}, attiva() {}, volume() {}, aggiorna(dt, v) { for (const o of v.ruote) o.colpo = 0; } };

export class Suono {
  constructor(vol) { const A = window.AudioContext || window.webkitAudioContext; this.c = new A({ latencyHint: 'interactive' }); this.pronto = false; const c = this.c; this.master = c.createGain(); this.master.gain.value = 0; this.vol = vol; const k = c.createDynamicsCompressor(); k.threshold.value = -15; k.ratio.value = 4; k.attack.value = .004; k.release.value = .18; this.master.connect(k).connect(c.destination); this.fuori = c.createBiquadFilter(); this.fuori.type = 'lowpass'; this.fuori.frequency.value = 9000; this.fuori.connect(this.master); }
  carica(S) {
    const c = this.c; this.b = {}; for (const k in S) { const b = c.createBuffer(1, S[k].length, FS); b.copyToChannel(S[k], 0); this.b[k] = b; }
    const t0 = c.currentTime + .05, loop = (n, d = this.fuori, vel = 1, da = Math.random() * .3) => { const s = c.createBufferSource(); s.buffer = this.b[n]; s.loop = true; s.playbackRate.value = vel; const g = c.createGain(); g.gain.value = 0; s.connect(g).connect(d); s.start(t0, da); return { s, g: g.gain, r: s.playbackRate }; };
    // I campioni del motore partono insieme e girano sempre in fase, scoppio su scoppio: se no, sfumando, a bassi giri si cancellano fra loro.
    // vel[i] * giri = velocità di lettura; il rapporto toglie l'arrotondamento della lunghezza, che li farebbe sfasare in qualche minuto.
    this.vel = REGIMI.map((R, i) => { const L = this.b['gas' + i].length, ciclo = 120 / R * FS; return L / (Math.round(L / ciclo) * ciclo) / R; });
    this.mot = c.createGain(); this.mot.gain.value = .95; this.mot.connect(this.fuori); this.G = REGIMI.map((_, i) => ['gas', 'ril'].map(n => loop(n + i, this.mot, 900 * this.vel[i], 0))); this.L = {}; for (const n of ['asfalto', 'terra', 'sabbia', 'roccia', 'stridio', 'scivola', 'vento', 'brezza', 'striscia']) this.L[n] = loop(n); this.gr = 900; this.ca = 0; this.pronto = true; this.tA = 0; this.st = 0;
  }
  attiva() { if (this.c.state !== 'running') this.c.resume().catch(() => {}); }
  volume(v) { this.vol = v; }
  uno(n, vol, rate = 1, pan = 0) { if (!this.pronto || vol < .01 || this.c.state !== 'running') return; const c = this.c, s = c.createBufferSource(); s.buffer = this.b[n]; s.playbackRate.value = rate; const g = c.createGain(); g.gain.value = Math.min(1.4, vol); let o = s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = lim(pan, -1, 1); o = o.connect(p); } o.connect(this.fuori); s.start(); }
  aggiorna(dt, v, urti, dentro, muto) {
    if (!this.pronto) return; const t = this.c.currentTime, set = (p, x, k = .035) => p.setTargetAtTime(x, t, k); set(this.master.gain, muto ? 0 : this.vol, .08); set(this.fuori.frequency, dentro ? 2400 : 11000, .1);
    this.gr += (v.giri - this.gr) * Math.min(1, dt * 22); this.ca += (lim(v.gasEff * 1.15, 0, 1) - this.ca) * Math.min(1, dt * 12); const g = lim(this.gr, 500, 6200), R = REGIMI; let i = 0; while (i < R.length - 2 && g > R[i + 1]) i++; const x = lim(Math.log(g / R[i]) / Math.log(R[i + 1] / R[i]), 0, 1), forte = .50 + .42 * lim((g - 700) / 4500, 0, 1);
    this.G.forEach((G, k) => { const a = k === i ? Math.cos(x * 1.5708) : k === i + 1 ? Math.sin(x * 1.5708) : 0; set(G[0].g, a * Math.sqrt(this.ca) * forte); set(G[1].g, a * Math.sqrt(1 - this.ca * .92) * forte * .8); set(G[0].r, g * this.vel[k], .02); set(G[1].r, g * this.vel[k], .02); });
    const S = [0, 0, 0, 0]; let te = 0, str = 0, sci = 0, am = 0; for (const o of v.ruote) { if (o.aTerra) { te++; for (let k = 0; k < 4; k++) S[k] += o.sup[k] / 4; const s = lim((o.slip - .92) * .85, 0, 1) * lim(o.vScorr / 4, 0, 1) * lim(o.carico / 4500, 0, 1.4), d = o.sup[0] + o.sup[3] * .45; str += s * d; sci += lim(o.vScorr / 9, 0, 1) * (1 - d); } if (o.colpo > am) am = o.colpo; o.colpo = 0; }
    const k = v.kmh, vv = lim(k / 95, 0, 1), L = this.L; ['asfalto', 'terra', 'sabbia', 'roccia'].forEach((n, j) => { set(L[n].g, S[j] * Math.pow(vv, .8) * [.40, .50, .46, .55][j], .06); set(L[n].r, .62 + .55 * lim(k / 130, 0, 1.3), .08); });
    set(L.stridio.g, lim(str * .42, 0, .55), .045); set(L.stridio.r, .86 + .22 * lim(str, 0, 1.2) + .08 * lim(k / 120, 0, 1), .08); set(L.scivola.g, lim(sci * .34, 0, .6), .05); set(L.scivola.r, .8 + .4 * lim(sci / 3, 0, 1), .08); set(L.vento.g, Math.pow(k / 170, 1.8) * .55 * (dentro ? 1.3 : 1), .1); set(L.vento.r, .7 + k / 260, .1); set(L.brezza.g, .055 * (1 + .5 * Math.sin(t * .31) * Math.sin(t * .13)), .4);
    this.tA -= dt; if (am > .22 && this.tA <= 0) { this.uno('ammo', lim(am * .38, .05, .9), .85 + Math.random() * .3); if (am > .9 && Math.random() < .5) this.uno('cigolio', lim(am * .10, 0, .25), .8 + Math.random() * .5); this.tA = .085; }
    const gh = (S[1] + S[2] * .15 + S[3] * .4) * (vv + sci * .3) * dt * 26; if (Math.random() < gh) this.uno('sasso' + (Math.random() * 3 | 0), .04 + Math.random() ** 3 * .32, .7 + Math.random() * .9, Math.random() * 1.4 - .7);
    let st = 0; for (const u of urti) { if (u.nuovo && u.vn > .9) { const n = u.liv === 2 ? 'bidone' : Math.random() < .5 ? 'botto0' : 'botto1'; this.uno(n, lim(u.vn * .085, .05, 1.2), .82 + Math.random() * .35); } if (u.vt > 1.5) st = Math.max(st, lim(u.vt / 14, 0, 1)); } this.st += (st - this.st) * Math.min(1, dt * 14); set(L.striscia.g, this.st * .42, .03); set(L.striscia.r, .7 + this.st * .5, .05);
    if (v.scoppio > 0) this.uno('sfiato', .5, .9 + Math.random() * .3);
  }
}
