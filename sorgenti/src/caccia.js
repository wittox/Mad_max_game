// Armi, bestie e vita di chi gioca, collegate al resto del gioco. Le regole stanno in armi/motore.js, mostri/motore.js e vita.js: qui ci sono solo le mani.
import * as T from 'three';
import { Mostri } from './mostri/motore.js'; import { MostriGrafica } from './mostri/grafica.js';
import { Armi } from './armi/motore.js'; import { ArmiGrafica } from './armi/grafica.js'; import { ARMI, MONTATE, AMANO } from './armi/elenco.js';
import { Vita } from './vita.js'; import { Bersagli } from './livelli/bersagli.js'; import { palco } from './palco.js';
import { geo, materialeLamiera } from './mezzo_grafica.js'; import { Modello } from './attrezzi.js'; import { ingombro } from './piedi.js'; import { T as trad } from './lingua.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), avvolgi = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Un suono uguale non riparte prima di tanti secondi: uno sciame si sente come uno sciame, non come una mitraglia. E mai più di SUONI per quadro */
const PAUSA = { pulce_verso: .38, pulce_salto: .13, morso: .16, ferito_molle: .09, ferito_guscio: .09, schiacciata: .07, muore: .12, paguro_passo: .10, paguro_sveglio: .5, paguro_chela: .15, murena_verso: .6, madre_verso: 1.2, scarico: .25, botto: .06 }, SUONI = 5;
const PAURA = 12; // metri: quanto lontano da un fuoco si fermano le bestie
/** Le armi che si trovano in giro: in quale posto sta la cassa, sempre accanto a un fuoco */
const CASSE = [{ arma: 'chiodi_mano', luogo: 'cava' }, { arma: 'molotov', luogo: 'distributore' }, { arma: 'fiamme_mano', luogo: 'raffineria' }];
const SCOSSA = { balestrone: .10, chiodi: .035, maglio: .42, arpione: .22, bidoni: .26, doppietta: .30, balestra: .10, chiodi_mano: .03, molotov: 0 };
/** Che cosa si sente per ogni cosa che fanno le bestie: [suono, volume] secondo il tipo */
const VERSI = { sveglio: { paguro: ['paguro_sveglio', 1], murena: ['murena_verso', .8], madre: ['madre_verso', 1] }, verso: { paguro: ['paguro_sveglio', .4], pulce: ['pulce_verso', .5], murena: ['murena_verso', .9], madre: ['madre_verso', 1] }, attacca: { paguro: ['paguro_chela', .8], pulce: ['pulce_salto', .5], murena: ['murena_verso', .7], madre: ['madre_verso', .9] }, passo: { paguro: ['paguro_passo', .55] }, esce: { murena: ['murena_esce', 1], madre: ['murena_esce', 1], paguro: ['paguro_sveglio', .7] }, tuffo: { murena: ['murena_tuffo', .9], madre: ['murena_tuffo', 1] }, atterra: { pulce: ['pulce_salto', .25] }, muore: { pulce: ['muore', .5], paguro: ['muore', 1], murena: ['muore', 1], madre: ['madre_verso', 1], nido: ['schiacciata', .8] } };

/** L'asta con lo straccio rosso che segna le casse: tondino da cantiere, storto, e un pezzo di telo sfilacciato */
const segnale = () => { const M = new Modello(), P = t => [-.62 + .10 * t * t, 3.3 * t, -.30 - .05 * t], cima = P(.97); M.ferro(.85); M.tubo([P(0), P(.35), P(.7), P(1)], .016, 6); M.ferro(.6, [.16, .15, .14]); for (const t of [.80, .97]) { const p = P(t); M.tubo([[p[0], p[1] - .03, p[2]], [p[0], p[1] + .03, p[2]]], .026, 6); }
  M.stoffa([.50, .055, .03]); M.griglia((i, j) => { const u = i / 7, v = j / 4; return [cima[0] - .02 - u * .88, cima[1] - v * (.54 - u * .16) - u * u * .20 - (i === 7 ? .10 * Math.abs(Math.sin(j * 2.3)) : 0), cima[2] + Math.sin(u * 6.5 + v) * .075 * u + v * .03]; }, 7, 4); M.griglia((i, j) => { const u = 1 - i / 7, v = j / 4; return [cima[0] - .02 - u * .88, cima[1] - v * (.54 - u * .16) - u * u * .20 - (i === 0 ? .10 * Math.abs(Math.sin(j * 2.3)) : 0), cima[2] - .006 + Math.sin(u * 6.5 + v) * .075 * u + v * .03]; }, 7, 4); return M.fine(); };

export class Caccia {
  /** g: ciò che serve dal gioco, sempre aggiornato (vedi principale.js): terreno, fisica, scena, tex, eff, suono, cmd, tel, cam, posti, garage, imp, sq, piedi, auto, ag, def, pil, aPiedi, notte, livello, libero, buio(f), scritta(a, b, ms), vibra(ms), riparti(x, z) */
  constructor(g) {
    this.g = g; this.vita = new Vita(); this.vicini = []; this.tV = 0; this.mostri = new Mostri({ terreno: g.terreno, fisica: g.fisica, fuochi: () => this.vicini }); this.nemici = new Bersagli(() => { const p = g.livello; return p ? p.avv : []; }); this.armi = new Armi({ terreno: g.terreno, fisica: g.fisica, fonti: [this.mostri, this.nemici] });
    for (const n of ['arma', 'vita', 'mirino', 'tacca']) g.cmd[n] ||= () => {}; this.liv = null; this.pronta = false; this.k = 0; this.tM = 0; this.tSparo = 9; this.boccaL = [0, 1.9, 1]; this.dir = [0, 0, 1]; this.guarda = [0, 0, 1]; this.vista = 0; this.colpo = 0; this.finito = false; this.uccise = 0; this.lato = null; this.ost = []; this.casse = []; this.quando = {}; this.ora = 0; this.nS = 0; this.dette = {}; this.zitto = 0; this.scontro = 0; this.fuochi = []; this._o = []; this._arma = { id: '', nome: '', caldo: 0, bloccata: false, cambia: false }; this._mira = { x: 0, y: 0, r: 0, salute: 1, debole: false }; this._v = new T.Vector3(); this._m = new T.Matrix4(); this.spara = false; this.modo('mondo');
  }
  /** I modelli si costruiscono dopo l'avvio, su un altro processore: finché non ci sono, niente bestie */
  async carica() {
    if (this.caricata) return; this.caricata = true; const g = this.g; try { const [b, a, V] = await Promise.all([g.sq.fai('bestie'), g.sq.fai('armi'), g.sq.fai('suoniNuovi').catch(() => null)]), o = { scena: g.scena, tex: g.tex, eff: g.eff, suono: g.suono, terreno: g.terreno }; this.mg = new MostriGrafica({ ...o, forme: b }); this.ag = new ArmiGrafica({ ...o, forme: a }); this.forme = a; if (V && g.suono.aggiungi) g.suono.aggiungi(V); g.suono.officina = () => g.sq.fai('strumenti'); await this.metticasse(); this.arma(); await this.scalda(); this.pronta = true; this.modo(this.m); } catch (e) { console.warn('armi e bestie:', e); if (!this.pronta && (this.prove = (this.prove || 0) + 1) < 4) { this.caricata = false; setTimeout(() => this.carica(), 3000); } }
  }
  /** I programmi della scheda grafica di bestie e armi si preparano senza fermare il gioco: finché non sono pronti niente si disegna. Al primo mostro e al primo sparo non ne nasce più nessuno */
  async scalda() {
    const g = this.g, m = this.mg, dorme = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 100 && !m.parti; i++) await dorme(30); const Q = (m.scalda || []).filter(q => q.m); for (const q of Q) q.m.visible = false; if (g.scalda) await Promise.race([Promise.resolve(g.scalda()).catch(() => {}), dorme(6000)]); for (const q of Q) q.m.visible = true;
  }
  /** 'mondo': vivono dove hanno la tana; 'livello': solo quelle che mette il livello; 'spento' */
  modo(m) { this.m = m; this.mostri.modo = !this.pronta || (m === 'mondo' && !this.g.imp.mostri) ? 'spento' : m; if (this.mostri.modo === 'spento' && m !== 'livello') this.mostri.svuota(); } // un livello può aver già messo le sue mentre armi e bestie si caricano
  /** Comincia o finisce un livello: l === null si torna nel mondo */
  livello(l) { this.liv = l; this.mostri.svuota(); this.armi.svuota(); this.vita.piena(); this.finito = false; if (this.mg) { this.mg.svuota(); this.ag.svuota(); } this.modo(l ? 'livello' : 'mondo'); this.arma(l && l.arma); }
  // ---- quale arma si ha in mano, o montata sul mezzo
  get mano() { const g = this.g.garage, l = this.liv; return this.scelta || (l && l.arma) || (g.armi.has(g.arma) ? g.arma : AMANO[0]); }
  get tasca() { const l = this.liv, G = this.g.garage.armi; if (l) return l.armi || AMANO; if (!this._tasca || this._tasca.length !== G.size) this._tasca = AMANO.filter(a => G.has(a)); return this._tasca; }
  arma(quale) { const g = this.g; this.scelta = quale || null; const id = g.aPiedi ? this.mano : MONTATE[g.def.id]; this.armi.imbraccia(id, { aMano: g.aPiedi }); this.k = 0; if (!this.ag) return; if (g.aPiedi) { this.ag.smonta(); this.ag.monta(g.def, g.ag); this.ag.aMano(id, g.pil); } else { this.ag.aMano(null, g.pil); this.ag.smonta(); this.ag.monta(g.def, g.ag); } }
  smonta() { if (this.ag) this.ag.smonta(); }
  cambia(verso = 1) { const g = this.g, L = this.tasca; if (!g.aPiedi || L.length < 2) return; const i = L.indexOf(this.armi.id), id = L[(i + verso + L.length) % L.length]; if (!this.liv) { g.garage.arma = id; g.garage.salva(); } this.arma(id); g.suono.uno('portiera', .3, 1.7); }
  /** Le casse con le armi: accanto a un fuoco del loro posto acceso anche di giorno, all'aperto, dove le vede chi arriva. Su un'asta uno straccio rosso */
  async metticasse() {
    const g = this.g, f = this.forme && this.forme.cassa; if (!f) return; const G = geo(f, null), S = geo(segnale(), null), M = materialeLamiera(g.tex, false); M.u.uPolvere.value = .5;
    for (const c of CASSE) { if (g.garage.armi.has(c.arma)) continue; const p = g.terreno.posti.find(p => p.id === c.luogo), q = p && await this.angolo(p); if (!q) continue;
      const m = new T.Mesh(G, M), a = new T.Mesh(S, M); m.position.set(q.x, q.y, q.z); m.rotation.y = q.rot; m.castShadow = m.receiveShadow = a.castShadow = a.receiveShadow = true; m.add(a); g.scena.add(m); this.casse.push({ ...c, ...q, m }); }
  }
  /** Il punto migliore per una cassa: attorno ai fuochi del posto, niente sopra la testa, quanto più aperto possibile tutto intorno. Un fuoco alla volta, lasciando respirare il gioco */
  async angolo(p) {
    const g = this.g, T0 = g.terreno, F = g.fisica, vicini = g.posti.fuochi.filter(q => Math.hypot(q[0] - p.x, q[2] - p.z) < p.raggio + 12 && Math.abs(q[1] - T0.altezza(q[0], q[2])) < 2.2), giorno = vicini.filter(q => !q[4]); let m = null;
    for (const f of giorno.length ? giorno : vicini.length ? vicini : [[p.x, p.y, p.z]]) for (const R of [2.6, 3.6, 5]) { await new Promise(r => setTimeout(r, 0)); for (let k = 0; k < 14; k++) {
      const a = k * .4488, x = f[0] + Math.sin(a) * R, z = f[2] + Math.cos(a) * R, h = T0.altezza(x, z); if (T0.normale(x, z)[1] < .96) continue; let ok = true; for (let i = 0; i < 5 && ok; i++) { const u = i ? Math.sin(i * 1.571) * .7 : 0, w = i ? Math.cos(i * 1.571) * .7 : 0, s = F.raggioTutto(x + u, h + 14, z + w, 0, -14.5, 0); ok = s < 0 || Math.abs(14 - 14.5 * s) < .3; } if (!ok) continue;
      let aperto = 0, meglio = 0, rot = a; const V = []; for (let i = 0; i < 16; i++) { const b = i * .3927, s = F.raggioTutto(x, h + 1, z, Math.sin(b) * 26, 0, Math.cos(b) * 26); V.push(s < 0 ? 1 : s); aperto += V[i]; } for (let i = 0; i < 16; i++) { const v = V[(i + 15) % 16] + V[i] * 2 + V[(i + 1) % 16] + V[(i + 2) % 16] * .5 + V[(i + 14) % 16] * .5; if (v > meglio) { meglio = v; rot = i * .3927; } } if (Math.min(...V) * 26 < 1.1) continue;
      const voto = aperto - R * .25; if (!m || voto > m.voto) m = { x, y: h, z, rot, voto }; } }
    return m;
  }
  /** Dove sta il mezzo di chi riparte: vicino al fuoco f, in piano, senza niente addosso e con la strada libera davanti. -> [x, z, rotta] o null */
  accanto(f) {
    const g = this.g, T0 = g.terreno, F = g.fisica, I = ingombro(g.def.P), lx = I.x + .7, z0 = I.z0 - .7, z1 = I.z1 + .7; let m = null;
    for (const R of [6 + I.x, 9, 10.8]) for (let k = 0; k < 16; k++) { const a = k * .3927, x = f[0] + Math.sin(a) * R, z = f[2] + Math.cos(a) * R, h = T0.altezza(x, z); if (Math.abs(h - f[1]) > 3) continue; for (const rot of [a + 1.571, a - 1.571, a]) { const s = Math.sin(rot), c = Math.cos(rot); let ok = true;
      for (let i = -1; i <= 1 && ok; i++) for (let j = 0; j <= 4 && ok; j++) { const u = i * lx, w = z0 + (z1 - z0) * j / 4, X = x + u * c + w * s, Z = z - u * s + w * c, y = T0.altezza(X, Z), q = F.raggioTutto(X, y + 5.5, Z, 0, -5.8, 0); ok = Math.abs(y - h) < .9 && (q < 0 || Math.abs(5.5 - 5.8 * q) < .3); } if (!ok) continue;
      for (const y of [.7, 1.6]) for (const u of [-lx, 0, lx]) if (ok) { const q = F.raggioTutto(x + u * c + z0 * s, h + y, z - u * s + z0 * c, s * (z1 - z0), 0, c * (z1 - z0)); ok = q < 0; } if (!ok) continue;
      const q = F.raggioTutto(x + z1 * s, h + 1.1, z + z1 * c, s * 30, 0, c * 30), voto = (q < 0 ? 1 : q) - R * .02; if (!m || voto > m.voto) m = { x, z, rot, voto }; } }
    return m && [m.x, m.z, m.rot];
  }
  // ---- a ogni passo di fisica, dopo che tutto si è mosso
  passo(dt) {
    const g = this.g, P = g.aPiedi, v = g.auto, p = P ? g.piedi.pos : v.pos, vel = P ? g.piedi.vel : v.vel, io = this.io ||= {}; if (!this.pronta) return;
    io.pos = p; io.vel = vel; io.piedi = P; io.auto = v; io.notte = g.notte > 0; io.guarda = this.vista; if (this.mostri.modo !== 'spento') this.mostri.passo(dt, io); if (this.p !== g.livello) { this.p = g.livello; this.armi.altriOggetti = this.p ? this.p.bidoni.map(b => b.corpo) : []; }
    if (P) { const O = this.ost; O.length = 0; for (const b of this.mostri.attivi) if (b.tipo !== 'pulce' && b.stato !== 'muore' && Math.abs(b.x - p[0]) < 12 && Math.abs(b.z - p[2]) < 12) for (const s of b.sfere) if (s.y - p[1] < 2.2) { const n = O.length, o = this._o[n] ||= [0, 0, 0, 0]; o[0] = s.x; o[1] = s.z; o[2] = s.r * .85; o[3] = s.y; O.push(o); } g.piedi.ostacoli = O; }
    const A = this.armi, b = this.boccaL, R = v.R, c = this.bocca ||= [0, 0, 0]; if (P) { c[0] = p[0] + b[0]; c[1] = p[1] + b[1]; c[2] = p[2] + b[2]; } else for (let i = 0; i < 3; i++) c[i] = v.pos[i] + R[i] * b[0] + R[3 + i] * b[1] + R[6 + i] * b[2];
    if (A.id) { const o = this.op ||= {}; o.spara = this.spara && (!P || this.k > .75 && g.piedi.steso < .2); o.bocca = c; o.dir = P ? this.guarda : this.dir; o.guarda = this.guarda; o.vel = vel; o.notte = g.notte > 0; o.auto = P ? null : v; A.passo(dt, o); this.tSparo += dt; }
    this.vita.passo(dt, this.alCaldo);
  }
  /** Com'è girato chi cammina quando mira: si aggiunge ai suoi comandi */
  comandi(c) { c.mira = this.k > .02 ? this.k : 0; return c; }
  /** Come tiene l'arma: per l'animazione */
  posa(r) { const A = this.armi, p = this.g.piedi.pos, m = A.mira, y = p[1] + 1.45, d = Math.hypot(m[0] - p[0], m[2] - p[2]), a = this._a ||= {}; if (!A.id || !this.ag) return null; a.id = A.id; a.mira = this.k; a.su = d > .5 ? lim(Math.atan2(m[1] - y, d), -1, 1) : 0; a.giro = d > .5 ? lim(avvolgi(Math.atan2(m[0] - p[0], m[2] - p[2]) - r), -1.2, 1.2) : 0; a.sparo = A.def && !A.def.cadenza ? +!!A.spara : Math.max(0, 1 - this.tSparo / .28); return a; }

  // ---- a ogni quadro. puo: chi gioca può usare i comandi
  prima(dt, puo) { // prima della telecamera e dell'animazione
    const g = this.g, w = g.cam.getWorldDirection(this._v), R = g.auto.R; this.guarda[0] = w.x; this.guarda[1] = w.y; this.guarda[2] = w.z; this.vista = Math.atan2(w.x, w.z); for (let i = 0; i < 3; i++) this.dir[i] = R[6 + i]; this.spara = puo && this.pronta && !!g.cmd.spara && !this.finito;
    if (g.aPiedi) { const vuole = puo && this.pronta && (g.cmd.spara || g.cmd.mira > .1); this.tM = vuole ? .9 : Math.max(0, this.tM - dt); this.k = lim(this.k + (this.tM > 0 ? dt / .18 : -dt / .30), 0, 1); } else this.k = 0; g.tel.mira(this.k);
  }
  quadro(dt, k) {
    const g = this.g, S = g.suono, cam = g.cam, P = g.aPiedi, qui = P ? g.piedi.pos : g.auto.pos; this.tV -= dt; this.colpo = Math.max(0, this.colpo - dt * 2.2);
    if (this.tV <= 0) { this.tV = .5; const N = g.notte > 0; if (this.fuochi.length !== g.posti.fuochi.length) this.fuochi = g.posti.fuochi.map(f => [f[0], f[1], f[2], PAURA + Math.max(0, f[3] - .6) * 8]); this.vicini.length = 0; let c = 1e9; for (let i = 0; i < this.fuochi.length; i++) { const f = g.posti.fuochi[i]; if (f[4] && !N) continue; const d = Math.hypot(f[0] - qui[0], f[2] - qui[2]); if (d < 320) this.vicini.push(this.fuochi[i]); if (d < c && Math.abs(f[1] - qui[1]) < 7) c = d; } this.alCaldo = c < 14; }
    const o = S.orecchio ||= { p: [0, 0, 0], destra: [1, 0, 0] }, e = cam.matrixWorld.elements; o.p[0] = e[12]; o.p[1] = e[13]; o.p[2] = e[14]; o.destra[0] = e[0]; o.destra[1] = e[1]; o.destra[2] = e[2];
    if (!this.pronta) return; this.ora += dt; this.nS = 0; this.sentiArmi(); this.sentiBestie(qui); this.insegna(dt, qui); if (this.armi.fuochi.length || this.armi.getto > 1 || this.mostri.altriFuochi.length) this.mostri.altriFuochi = this.armi.accesi();
    this.mg.aggiorna(dt, this.mostri, cam, g.dett, k); this.ag.aggiorna(dt, this.armi, cam, g.dett, k); this.armi.eventi.length = this.mostri.eventi.length = this.nemici.eventi.length = 0;
    { const b = this.ag.bocca(), c = this.boccaL; if (P) { c[0] = b[0] - g.pil.g.position.x; c[1] = b[1] - g.pil.g.position.y; c[2] = b[2] - g.pil.g.position.z; } else { const m = this._m.copy(g.ag.g.matrixWorld).invert(), v = this._v.set(b[0], b[1], b[2]).applyMatrix4(m); c[0] = v.x; c[1] = v.y; c[2] = v.z; } }
    // i continui: fiamme, raggio, onda di sabbia, cuore
    const A = this.armi, l = this.liv, serve = l ? !!(l.bestie || l.spara || (l.avversari && l.avversari.length)) : g.imp.mostri; if (A.spara && A.def && !A.def.cadenza) S.tieni(A.id, 1); if (A.cavo) S.tieni('cavo', .7); let onda = 0; for (const b of this.mostri.attivi) if ((b.tipo === 'murena' || b.tipo === 'madre') && b.stato !== 'muore') { const v = Math.hypot(b.vx, b.vz), d = Math.hypot(b.x - o.p[0], b.z - o.p[2]); onda = Math.max(onda, lim(v / 9, 0, 1) * lim(1 - d / (b.tipo === 'madre' ? 160 : 75), 0, 1) ** 1.6); } if (onda > .02) S.tieni('onda', onda, .9 + onda * .2);
    const vita = P ? this.vita.piede : this.vita.mezzo; if (vita < .35) S.tieni('cuore', .5 * (1 - vita / .35) + .2, 1.1 - vita);
    // lo schermo
    const def = A.def, b = A.bersaglio; if (!serve) g.cmd.arma(null); else { const a = this._arma; a.id = A.id; a.nome = def ? trad(def.nome) : ''; a.caldo = A.caldo; a.bloccata = A.bloccata; a.cambia = P && this.tasca.length > 1; g.cmd.arma(a); } g.cmd.vita(vita, this.colpo, this.lato); if (b && (this.k > .3 || !P)) { const s = b.sfere[0] || b, r = s.r || .6, N = b.sfere.length; let y = N ? 0 : b.y; for (let i = 0; i < N; i++) y += b.sfere[i].y / N; const w = b.spina ? this._v.set(A.mira[0], A.mira[1], A.mira[2]) : this._v.set(b.x, y, b.z), d = w.distanceTo(cam.position); /* le bestie lunghe hanno il corpo sotto la sabbia: si segna il punto dove l'arma mira */ w.project(cam); if (w.z < 1) { const m = this._mira; m.x = (w.x * .5 + .5) * palco.larg; m.y = (.5 - w.y * .5) * palco.alt; m.r = lim(r * 1.5 / d / Math.tan(cam.fov * .008727) * palco.alt / 2, 13, palco.alt * .22); m.salute = b.salute; m.debole = A.debole; g.cmd.mirino(m); } else g.cmd.mirino(null); } else g.cmd.mirino(null);
    this.raccogli(qui);
  }
  /** Un colpo di suono, se non è appena partito uguale e se in questo quadro non ce ne sono già troppi */
  senti(nome, p, vol, rate) { const t = this.quando[nome]; if (this.nS >= SUONI || (t !== undefined && this.ora - t < (PAUSA[nome] || .03) && this.ora >= t)) return; this.quando[nome] = this.ora; this.nS++; this.g.suono.da(nome, p, vol, rate); }
  sentiArmi() {
    const g = this.g, qui = g.cam.position; for (const e of this.armi.eventi) {
      if (e.cosa === 'sparo') { this.tSparo = 0; if (ARMI[e.arma] && ARMI[e.arma].cadenza) this.senti(e.arma, e.da, 1, .97 + Math.random() * .06); if (SCOSSA[e.arma]) g.tel.scossa && g.tel.scossa(SCOSSA[e.arma]); if (e.arma !== 'chiodi' && e.arma !== 'chiodi_mano') g.vibra(14); const io = g.aPiedi ? 'sparatoP' : 'sparato'; if (!g.garage[io]) { g.garage[io] = true; g.garage.salva(); } }
      else if (e.cosa === 'botto') { this.senti(e.arma === 'molotov' ? 'vetro' : 'botto', e.a, 1); const d = Math.hypot(e.a[0] - qui.x, e.a[1] - qui.y, e.a[2] - qui.z); if (e.arma !== 'molotov') { g.tel.scossa && g.tel.scossa(lim(1.1 - d / 45, 0, .8)); if (d < 30) g.vibra(40); } }
      else if (e.cosa === 'vuoto') this.senti('scarico', e.da || this.bocca, .7);
    }
    for (const e of this.nemici.eventi) { this.senti('ferito_guscio', e.p, .5 + e.forza * .5, .8); if (g.eff.scintille) g.eff.scintille(e.p, 6 + e.forza * 14 | 0); }
  }
  sentiBestie(qui) {
    const g = this.g; for (const e of this.mostri.eventi) {
      const b = e.b || {}, q = (VERSI[e.cosa] || {})[b.tipo]; if (q) this.senti(q[0], e.p, q[1] * (.55 + .45 * (e.forza ?? 1)), .93 + Math.random() * .14 + (b.tipo === 'madre' && q[0] !== 'madre_verso' ? -.35 : 0));
      if (e.cosa === 'ferito') this.senti(b.tipo === 'paguro' ? 'ferito_guscio' : 'ferito_molle', e.p, .35 + .5 * (e.forza ?? .5));
      else if (e.cosa === 'muore') { if (e.come === 'urto') { if (!g.garage.investito) { g.garage.investito = true; g.garage.salva(); } this.senti('schiacciata', e.p, b.tipo === 'pulce' ? .9 : 1, b.tipo === 'pulce' ? 1.1 : .7); g.vibra(b.tipo === 'pulce' ? 18 : 60); } this.uccise++; g.garage.bestie = (g.garage.bestie || 0) + 1; g.cmd.tacca(this.uccise); this.daSalvare = true; }
      else if (e.cosa === 'colpisce' && e.chi) { this.senti(b.tipo === 'pulce' ? 'morso' : e.chi === 'mezzo' ? 'ferito_guscio' : 'morso', e.p, .9, b.tipo === 'pulce' ? 1.2 : .8); const f = lim((e.danno || .1) * 3, .15, 1); this.colpo = Math.max(this.colpo, f); this.lato = -avvolgi(Math.atan2(e.p[0] - qui[0], e.p[2] - qui[2]) - this.vista); g.vibra(20 + f * 70); if (e.come !== 'urto') g.tel.scossa(f * .7); /* chi investe ha già la scossa dell'urto */
        this.vita.colpo(e.chi, e.danno || 0); /* il peso del mezzo l'ha già contato il motore */ if (e.chi === 'piedi' && g.aPiedi && e.spinta) g.piedi.spinta(...e.spinta, (e.danno || 0) >= .2);
        if (!this.finito && (e.chi === 'piedi' ? this.vita.piede : this.vita.mezzo) <= 0) this.cade(e.chi); }
      if (e.cosa === 'attacca' || e.cosa === 'colpisce' || e.cosa === 'sveglio') this.scontro = 6;
    }
  }
  /** Chi non sa ancora sparare, o non sa che si possono investire, lo legge al primo incontro: una scritta corta, una alla volta, mai sopra un'altra, e solo finché non l'ha fatto */
  insegna(dt, qui) {
    this.scontro = Math.max(0, this.scontro - dt); this.zitto -= dt; if (this.zitto > 0) return; this.zitto = .25; const g = this.g, G = g.garage, P = g.aPiedi, l = this.liv, D = this.dette, spara = P ? !G.sparatoP && !D.p : !G.sparato && !D.m, investi = !P && !G.investito && !D.i && !(l && !l.bestie); if ((!spara && !investi) || this.finito || this.mostri.modo === 'spento' || g.occupato()) return;
    let v = 1e9, q = null; for (const b of this.mostri.attivi) { if (b.stato === 'finto' || b.stato === 'sotto' || b.stato === 'muore' || b.stato === 'aggrappata') continue; const x = b.x - qui[0], z = b.z - qui[2], d = Math.hypot(x, z); if (d < v && (d < 9 || x * this.guarda[0] + z * this.guarda[2] > d * .5)) { v = d; q = b; } } if (!q || v > (P ? 32 : 55)) return;
    if (spara) { D[P ? 'p' : 'm'] = true; g.scritta(trad('Spara'), trad(g.dito ? P ? 'Tieni premuto il mirino, sopra il salto' : 'Tocca il mirino, o sali col pollice oltre il gas' : P ? 'Clic sinistro. Il destro mira' : 'Barra spaziatrice'), 4600, true); this.zitto = 5.5; } else if (q.tipo !== 'madre') { D.i = true; g.scritta(trad('Investile'), trad('Più vai forte, più fai male'), 4000, true); this.zitto = 5; }
  }
  /** Vita finita: niente morte, si riparte dal fuoco più vicino con tutto a posto. In un livello si è perso */
  cade(chi) {
    const g = this.g; this.finito = true; if (g.livello) { g.livello.perde(trad(chi === 'piedi' ? 'Ti hanno preso' : 'Mezzo distrutto')); return; }
    const P = g.aPiedi, p = P ? g.piedi.pos : g.auto.pos; let m = 1e9, f = null; for (const q of g.posti.fuochi) { if (q[4] && !(g.notte > 0)) continue; const d = Math.hypot(q[0] - p[0], q[2] - p[2]); if (d < m && Math.abs(q[1] - g.terreno.altezza(q[0], q[2])) < 2.2) { m = d; f = q; } } let r = p; if (m > 300) { f = null; let v = 1e9; for (const q of g.terreno.punti) { const d = Math.hypot(q.x - p[0], q.z - p[2]), k = d < 80 ? 1e4 - d : d; if (k < v) { v = k; r = [q.x, 0, q.z]; } } } // un fuoco troppo lontano costringerebbe a rifare un chilometro: meglio la strada, a un centinaio di metri da dove si è caduti
    g.buio(() => { this.mostri.svuota(); this.armi.svuota(); this.vita.piena(); this.scontro = 0; this.mostri.calma = Math.max(this.mostri.calma || 0, 14); if (this.mg) { this.mg.svuota(); this.ag.svuota(); } const q = f && this.accanto(f); g.riparti(f || r, q, P); this.finito = false; this.tV = 0; g.scritta(trad(chi === 'piedi' ? 'Ti hanno trascinato via' : 'Il mezzo non andava più'), trad(f ? 'Riparti dal fuoco più vicino' : 'Riparti dalla strada più vicina'), 3400); });
  }
  raccogli(qui) {
    const g = this.g; if (g.livello || this.finito) return; for (const c of this.casse) if (!c.presa && Math.hypot(c.x - qui[0], c.z - qui[2]) < (g.aPiedi ? 2.4 : 6) && Math.abs(c.y - qui[1]) < 4) { c.presa = true; c.m.removeFromParent(); g.garage.armi.add(c.arma); g.garage.arma = c.arma; g.garage.salva(); g.suono.uno('trovato', .7); g.scritta(trad(ARMI[c.arma].nome), trad(g.aPiedi ? g.dito ? 'Cambi arma con la sua icona' : 'Cambi arma con Q o la rotella' : 'Scendi per usarla'), 4200); if (g.aPiedi) this.arma(c.arma); }
  }
}
