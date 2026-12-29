import * as T from 'three';
import initJolt from 'jolt-physics/wasm-compat';
import { PASSO } from './parametri.js';
import { Terreno, SOLE } from './terreno.js';
import { creaFisica, LIV } from './fisica.js';
import { Veicolo } from './veicolo.js';
import { U, creaCielo, LUCI } from './luce.js';
import { SuoloGrafica, Arredo } from './suolo_grafica.js';
import { MezzoGrafica } from './mezzo_grafica.js';
import { Posti, stampaOmbre } from './posti.js';
import { Effetti } from './effetti.js';
import { Telecamera } from './telecamera.js';
import { Comandi, leggiImp, salvaImp } from './comandi.js';
import { Piedi, ruoteSolide } from './piedi.js';
import { PilotaGrafica, postoDi } from './pilota_grafica.js';
import { MATERIALI } from './pilota/materiali.js';
import { palco, misuraPalco } from './palco.js';
import { ScalaAuto } from './scala.js';
import { Suono, MUTO } from './suono.js';
import { Garage } from './garage.js';
import { Squadra } from './squadra.js';
import { MEZZI, mezzo } from './mezzi/tutti.js';
import { OMBRE, RITRATTI, VOLTI } from './dati.js';
import I_sabbia_c from '../dati/sabbia_c.webp'; import I_sabbia_n from '../dati/sabbia_n.webp'; import I_terra_c from '../dati/terra_c.webp'; import I_terra_n from '../dati/terra_n.webp'; import I_asfalto_c from '../dati/asfalto_c.webp'; import I_asfalto_n from '../dati/asfalto_n.webp'; import I_roccia_c from '../dati/roccia_c.webp'; import I_roccia_n from '../dati/roccia_n.webp';
import I_lamiera from '../dati/lamiera.webp'; import I_sbuffi from '../dati/sbuffi.webp'; import I_cespugli from '../dati/cespugli.webp'; import I_cielo from '../dati/cielo.webp';
import { display } from './display.js';
import { ciSono } from './livelli/elenco.js'; import { Motore } from './livelli/motore.js'; import { Segni } from './livelli/grafica.js'; import { Schermo } from './livelli/schermo.js'; import { Caccia } from './caccia.js'; import { Film } from './film/regia.js'; import { T as trad, scrivi, lingua } from './lingua.js';

const $ = id => document.getElementById(id), respiro = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const img = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
function pixel(i, w, h, sx = 0, sy = 0, sw = i.width, sh = i.height) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(i, sx, sy, sw, sh, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }
const QUAL = [ // Bassa, Media, Alta
  { px: 1.0, ombra: 1024, area: 34, arr: .5, part: 110, pq: .45, dett: .5, tex: 512, aa: false }, { px: 1.4, ombra: 1536, area: 44, arr: .8, part: 230, pq: .8, dett: 1, tex: 1024, aa: true }, { px: 2, ombra: 2048, area: 56, arr: 1.15, part: 420, pq: 1.1, dett: 1.4, tex: 1024, aa: true }];

// La scheda grafica può sparire: il telefono se la riprende quando si passa a un'altra app, o se un lavoro dura troppo. Mentre si gioca si aspetta che torni.
// Mentre si carica non c'è ancora niente da salvare: si ricomincia da capo da soli. Due volte, la seconda in qualità Bassa; poi resta l'avviso, che si tocca per riprovare
let persa = false, tolta = false, daCapo = false, morto = false; const attesa = ms => new Promise(r => setTimeout(r, ms));
const volte = () => { try { return +sessionStorage.getItem('ruggine.dacapo') || 0; } catch { return 9; } }; // senza memoria non si può contare: allora si avvisa e basta
const avvisa = () => { const m = $('errore'); if (document.pointerLockElement) document.exitPointerLock(); /* a piedi il gioco tiene il mouse */ scrivi(m, 'La grafica si è fermata. Tocca qui per ripartire.'); m.onclick = () => location.reload(); m.style.cursor = 'pointer'; m.hidden = false; };
const rifai = () => {
  if (daCapo) return; const n = volte(); if (n > 1) return avvisa(); daCapo = true;
  const via = () => { if (document.hidden) return document.addEventListener('visibilitychange', via, { once: true }); try { sessionStorage.setItem('ruggine.dacapo', n + 1); } catch { morto = true; return avvisa(); } location.reload(); }; setTimeout(via, 1200);
};

async function avvia() {
  misuraPalco(); addEventListener('resize', misuraPalco); // anche la schermata di avvio deve stare in orizzontale
  const imp = leggiImp(); if (volte() === 2) { imp.scelta = imp.qualita; imp.qualita = 0; } /* solo per questa volta: nella memoria resta quella scelta (salvaImp) */ const Q0 = QUAL[imp.qualita], garage = new Garage(), def0 = mezzo(garage.ora);
  // barra: ogni pezzo dell'avvio ha il suo peso
  const PESI = { terreno: .40, foto: .14, forme: .16, suoni: .06, scena: .24 }, quota = {}, segna = (k, f) => { quota[k] = Math.max(quota[k] || 0, f); let s = 0; for (const q in quota) s += quota[q] * PESI[q]; $('barra').style.transform = `scaleX(${s})`; };
  // i conti lunghi partono subito, su altri processori: mappa, modelli, suoni
  const sq = new Squadra($('operaio').textContent), pT = sq.fai('terreno', null, p => segna('terreno', p * .97), 9), pL = sq.fai('luoghi'), pM = sq.fai('mezzo', def0.id), pV = sq.fai('voce', def0.id), pS = sq.fai('suoni'), pPil = sq.fai('pilota', garage.pilota), pSale = sq.fai('sale', Q0.tex);
  for (const p of [pT, pL, pM, pV, pS, pSale, pPil]) p.catch(() => {}); // l'errore si vede quando il risultato serve
  let fatti = 0; for (const p of [pL, pM, pV, pS]) p.then(() => segna('forme', ++fatti / 4), () => {}); await respiro();

  const ren = new T.WebGLRenderer({ canvas: $('tela'), antialias: Q0.aa, powerPreference: 'high-performance' });
  let tPersa, inizio = true; $('tela').addEventListener('webglcontextlost', () => { persa = true; if (inizio || (pausa && film.pronta && !film.attivo)) { tolta = true; return rifai(); } clearTimeout(tPersa); tPersa = setTimeout(avvisa, 4000); });
  ren.toneMapping = T.ACESFilmicToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.info.autoReset = true;
  const scena = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .22, 7000); scena.fog = new T.Fog(0xffffff, 1, 2);
  // texture a strati: colore + altezza, normali. Quattro foto e la crosta di sale
  const M = Q0.tex, F = M * M * 4, col = new Uint8Array(F * 5), nor = new Uint8Array(F * 5), C = [I_sabbia_c, I_terra_c, I_asfalto_c, I_roccia_c], N = [I_sabbia_n, I_terra_n, I_asfalto_n, I_roccia_n];
  for (let k = 0; k < 4; k++) { const [a, b] = await Promise.all([img(C[k]), img(N[k])]), c = pixel(a, M, M), q = [0, 1, 2].map(j => pixel(b, M, M, j * 1024, 0, 1024, 1024)), o = k * F; for (let d = 0; d < F; d += 4) { const e = o + d; col[e] = c[d]; col[e + 1] = c[d + 1]; col[e + 2] = c[d + 2]; col[e + 3] = q[2][d]; nor[e] = q[0][d]; nor[e + 1] = q[1][d]; nor[e + 2] = q[2][d]; nor[e + 3] = 255; } segna('foto', (k + 1) / 5); await respiro(); }
  const tx = (i, rip) => { const t = new T.Texture(i); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; if (rip) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const [iL, iS, iC, iN] = await Promise.all([I_lamiera, I_sbuffi, I_cespugli, I_cielo].map(img));
  const lp = [0, 1, 2].map(j => pixel(iL, 1024, 1024, j * 1024, 0, 1024, 1024)), ld = new Uint8Array(1024 * 1024 * 4); for (let i = 0; i < ld.length; i += 4) { ld[i] = lp[0][i]; ld[i + 1] = lp[1][i]; ld[i + 2] = lp[2][i]; ld[i + 3] = 255; }
  const lam = new T.DataTexture(ld, 1024, 1024, T.RGBAFormat); lam.wrapS = lam.wrapT = T.RepeatWrapping; lam.magFilter = T.LinearFilter; lam.minFilter = T.LinearMipmapLinearFilter; lam.generateMipmaps = true; lam.anisotropy = 4; lam.needsUpdate = true;
  const tex = { lamiera: lam, sbuffi: tx(iS), cespugli: tx(iC), cielo: tx(iN, true) }; tex.cespugli.colorSpace = T.SRGBColorSpace;
  const sale = await pSale; col.set(sale.col, F * 4); nor.set(sale.nor, F * 4); segna('foto', 1);
  const arr = (d, cs) => { const t = new T.DataArrayTexture(d, M, M, 5); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = [2, 4, 8][imp.qualita]; if (cs) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  const strati = { col: { value: arr(col, true) }, nor: { value: arr(nor, false) } };

  // luce: sole basso con ombre + riflesso del cielo
  const sole = new T.DirectionalLight(); sole.castShadow = true; scena.add(sole, sole.target); const sD = new T.Vector3(...SOLE);
  const rif = [null, null], cielo = creaCielo(tex.cielo), riflesso = () => { const n = U.uNotte.value ? 1 : 0; if (!rif[n]) { const s2 = new T.Scene(), c2 = creaCielo(tex.cielo); c2.material.uniforms.uDisco = { value: 0 }; c2.material.toneMapped = false; s2.add(c2); const pm = new T.PMREMGenerator(ren); rif[n] = pm.fromScene(s2, .02, .1, 100, { size: 128 }); pm.dispose(); c2.geometry.dispose(); c2.material.dispose(); } scena.environment = rif[n].texture; }; // uno di giorno e uno di notte: si calcolano una volta sola
  // giorno e notte: stessa direzione della luce (le ombre lunghe sono già disegnate), al posto del sole una luna piena
  let notte = -1; const ora = n => { if (n === notte) return; notte = U.uNotte.value = U.uTono.value = n; const L = LUCI[n]; sole.color.setRGB(...L.col); sole.intensity = L.forza; scena.environmentIntensity = L.cielo; ren.toneMappingExposure = L.esposizione; if (!n) U.uFaroK.value = 0; riflesso(); };
  let cambiata = 0; const passaOra = () => { if (mot.attivo) ora(mot.liv.notte ? 1 : 0); else if (imp.ora < 2) ora(imp.ora); else if (U.uTempo.value - cambiata > 300) alterna(); }, alterna = () => { cambiata = U.uTempo.value; ora(1 - notte); imp.poi = 1 - notte; salvaImp(imp); }; ora(imp.ora < 2 ? imp.ora : imp.poi); const dopo = 1 - notte; /* la prossima volta l'altra luce: si salva quando si comincia a giocare, un avvio interrotto non conta */ let oraScelta = imp.ora; scena.add(cielo); // "Cambia": subito quando la si sceglie, poi ogni cinque minuti appena lo schermo è scuro (si trova o si cambia mezzo, si scende da un livello), così la luce non salta mai sotto gli occhi
  // il telefono può togliere la scheda grafica alla pagina: quando la ridà il riflesso va rifatto, se non la ridà si avvisa
  $('tela').addEventListener('webglcontextrestored', () => { persa = false; clearTimeout(tPersa); if (!morto) $('errore').hidden = true; for (const k of [0, 1]) if (rif[k]) { rif[k].dispose(); rif[k] = null; } riflesso(); });

  const voci = { [def0.id]: pV }, voceDi = id => voci[id] || (voci[id] = sq.fai('voce', id)); // i campioni di ogni motore, calcolati una volta sola

  // il mondo
  const terreno = new Terreno(await pT); segna('terreno', 1); await respiro();
  const fisica = await creaFisica(initJolt, terreno); segna('scena', .2); await respiro();
  const suolo = new SuoloGrafica(terreno, strati, scena), arredo = new Arredo(terreno, strati, tex, scena, fisica); segna('scena', .4); await respiro();
  const posti = new Posti({ terreno, scena, fisica, tex, squadra: sq, G: await pL, ao: OMBRE, trovati: garage.trovati, prepara: id => { voceDi(id).catch(() => {}); } }); segna('scena', .55); await respiro();
  suolo.ombreOggetti(stampaOmbre(terreno, posti.cose)); terreno.liscio = terreno.d.liscio = terreno.d.ombra = null; /* 21 MB che servivano solo fin qui */ fisica.sis.OptimizeBroadPhase(); segna('scena', .7); await respiro();
  const eff = new Effetti(tex.sbuffi, scena, terreno), tel = new Telecamera(cam, terreno, fisica);
  let suono = MUTO; try { suono = new Suono(imp.volume); } catch (e) { console.warn('senza audio:', e); } lingua.suono = () => suono.attiva(); suono.carica(await pS); segna('suoni', 1);

  // chi guida, quando scende
  const piedi = new Piedi(fisica), vesti = (id, G) => new PilotaGrafica(G, tex, scena, OMBRE['pil_' + id] || null, undefined, MATERIALI[id]); let pil = vesti(garage.pilota, await pPil), aPiedi = false, esce = false, vicino = null, PA, PB, gomme = null; const viaGomme = () => { if (gomme) fisica.togli(gomme.b); gomme = null; }; // gomme: le ruote del mezzo lasciato lì, solide per chi cammina

  // il mezzo che si guida
  let def, auto, ag, A, B, caccia = null; const foto = () => ({ pos: [...auto.pos], quat: [...auto.quat], lung: auto.ruote.map(o => o.lung), angoli: auto.ruote.map(o => o.angolo), sterzi: auto.ruote.map(o => o.sterzo), sterzo: auto.sterzoReale });
  const voce = async id => { try { const S = await voceDi(id); if (def.id === id) suono.mezzo(id, S); } catch (e) { console.warn('motore senza voce:', id, e); } };
  // al volante: gli occhi del pilota stanno dove li mette la visuale interna del mezzo, le mani sul suo volante
  let posto; const siedi = () => { const q = postoDi(def); posto = q.S; ag.g.add(pil.g); pil.g.position.set(...q.r); pil.g.rotation.y = 0; pil.m.castShadow = !!def.moto; pil.seduto.value = def.moto ? 0 : 1; pil.svela.value = 1; pil.m.material.colorWrite = pil.m.material.depthWrite = true; pil.mosse.azzera && pil.mosse.azzera(); };
  const monta = (d, x, z, rotta, pronto, quota) => { // pronto: il modello già costruito, se era parcheggiato; quota: a che altezza stava (su un ponte, su un tetto)
    esce = false; viaGomme();
    if (auto) { scena.add(pil.g); if (caccia) caccia.smonta(); auto.elimina(); ag.elimina(); } def = d; auto = new Veicolo(fisica, d.P, x, z, rotta, quota); auto.aiuto = imp.aiuto; ag = pronto || new MezzoGrafica(d, tex, OMBRE[d.id] || null, scena); ag.g.visible = true;
    for (let i = 0; i < 90; i++) { auto.passo(PASSO, { sterzo: 0, gas: 0, freno: 1 }); fisica.avanza(PASSO); auto.marcia = 1; auto.tRetro = 0; } auto.leggi(); A = B = foto(); // si assesta sulle molle
    siedi(); tel.mezzo(d); eff.mezzo(d); voce(d.id); if (aPiedi) inAuto(); else if (caccia) caccia.arma();
  };
  // dal garage si riparte dalla strada più vicina, lontano da costruzioni e relitti: un camion non entra dove entra un'auto
  const libero = (x, z) => { let m = 1e9, r = terreno.percorso[8]; for (const q of terreno.punti) { const d = Math.hypot(q.x - x, q.z - z); if (d < m && !terreno.posti.some(p => Math.hypot(q.x - p.x, q.z - p.z) < p.raggio + 8) && !terreno.oggetti.some(o => Math.hypot(q.x - o.x, q.z - o.z) < 13)) { m = d; r = q; } } return r; };
  const riparti = (d, x, z, r) => { const q = libero(x, z), a = Math.atan2(q.tx, q.tz); monta(d, q.x, q.z, Math.cos(a - r) < 0 ? a + Math.PI : a); };
  def0._g = await pM; if (garage.posto) { const [x, z, r, y] = garage.posto; monta(def0, x, z, r, null, y); } else { const P0 = terreno.percorso[8]; monta(def0, P0.x, P0.z, Math.atan2(P0.tx, P0.tz)); } if (garage.dentro) { tel.dentro = true; tel.subito(); } segna('scena', .85); await respiro();

  const sc = new ScalaAuto(); let Q = Q0, larg = 0, alt = 0, ridisegna = true; const ridim = () => { misuraPalco(); larg = palco.larg; alt = palco.alt; ren.setPixelRatio(Math.min(devicePixelRatio, Q.px) * sc.scala); ren.setSize(larg, alt, false); ren.getDrawingBufferSize(U.uInv.value); U.uInv.value.set(1 / U.uInv.value.x, 1 / U.uInv.value.y); cam.aspect = larg / alt; cam.updateProjectionMatrix(); ridisegna = true; };
  let area = Q0.area; const ombre = () => { const A = area = aPiedi ? Math.min(20, Q.area * .5) : Q.area, c = sole.shadow.camera; c.left = c.bottom = -A; c.right = c.top = A; c.near = 1; c.far = 260; c.updateProjectionMatrix(); sole.shadow.normalBias = aPiedi ? .03 : .08; U.uOmbraDa.value = A * .8; }; // chi cammina è piccolo: ombre più fitte, su meno terreno
  const qual = () => { Q = QUAL[imp.qualita]; sole.shadow.mapSize.set(Q.ombra, Q.ombra); if (sole.shadow.map) { sole.shadow.map.dispose(); sole.shadow.map = null; } sole.shadow.bias = -.0004; sole.shadow.radius = 2; ombre(); suolo.dett = Q.dett; eff.p.max = Q.part; eff.q = Q.pq; sc.azzera(); ridim(); };
  qual(); addEventListener('resize', ridim); addEventListener('orientationchange', () => { for (const t of [120, 400, 900]) setTimeout(() => { if (innerWidth !== (palco.girato ? alt : larg) || innerHeight !== (palco.girato ? larg : alt)) dispatchEvent(new Event('resize')); }, t); }); // iOS a volte dà le misure nuove in ritardo
  const cmd = new Comandi(imp, i => { suono.volume(i.volume); auto.aiuto = i.aiuto; if (QUAL[i.qualita] !== Q) qual(); if (i.ora !== oraScelta) { oraScelta = i.ora; if (!mot.attivo && i.ora !== notte) buio(() => { if (oraScelta > 1) alterna(); else ora(oraScelta); }); } if (caccia) caccia.modo(caccia.m); $('nota').hidden = QUAL[i.qualita].aa === Q0.aa && QUAL[i.qualita].tex === Q0.tex; }); let pausa = true, menu = false;
  // schermo intero: sul telefono da solo alla partenza, chiudendo le impostazioni e tornando da un'altra app; altrimenti dal suo bottone
  const puoIntero = document.fullscreenEnabled || document.webkitFullscreenEnabled, intero = () => document.fullscreenElement || document.webkitFullscreenElement; let rientro = false;
  const schermo = scelto => { rientro = false; if (!puoIntero || intero() || !(scelto || matchMedia('(pointer: coarse)').matches)) return; const e = document.documentElement; Promise.resolve((e.requestFullscreen || e.webkitRequestFullscreen).call(e)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); };
  const bIntero = () => { $('intero').hidden = !puoIntero || !!intero(); }; bIntero(); for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, bIntero); $('intero').onclick = () => { schermo(true); $('chiudi').click(); };
  // lo schermo resta acceso finché si gioca; dopo due minuti che nessuno tocca niente può spegnersi
  let veglia = null, quieto = 0, tQuieto = 0; const sveglia = () => { if (veglia || !navigator.wakeLock) return; veglia = {}; navigator.wakeLock.request('screen').then(w => { veglia = w; w.addEventListener('release', () => { veglia = null; }); }).catch(() => {}); }; // se il telefono dice di no non si insiste
  const fps = []; let nq = 0, tq = 0, guardato = false, tiene = false; const fluido = () => { const e = $('fluido'), m = Math.round(fps.reduce((a, b) => a + b, 0) / fps.length); e.hidden = !fps.length; scrivi(e, sc.scala < .99 ? 'Fluidità: {n} fps, nitidezza {m}%' : 'Fluidità: {n} fps', { n: m, m: Math.round(sc.scala * 100) }); }; // media degli ultimi 15 secondi di guida
  cmd.alPannello = a => { menu = a; $('rivedi').hidden = !garage.storia || mot.attivo; if (a) fluido(); else schermo(); }; addEventListener('pointerup', e => { if (rientro && !pausa && !menu && !e.target.closest('button,#pannello,#garage')) schermo(); });
  $('occhio').onclick = e => { if (e.detail) $('occhio').blur(); tel.dentro = !tel.dentro; if (!aPiedi) tel.subito(); }; // senza fuoco, lo spazio non cambia più visuale per sbaglio

  // cambio di mezzo: si scurisce, si sale, si schiarisce. t: secondi, fai: cosa succede al buio
  const GIU = .28, SU = .6; let sfuma = null; const buio = fai => { if (!sfuma || sfuma.fatto) sfuma = { t: 0, fai }; else { const prima = sfuma.fai; sfuma.fai = () => { prima(); fai(); }; } }, scritta = (grande, piccola, ms = 3600, breve = false) => { const e = $('titolo'); e.classList.toggle('breve', breve); /* breve: piccola, in alto a sinistra, per non coprire uno scontro */ e.children[0].textContent = grande; e.children[0].lang = grande === 'Ruggine' ? 'it' : ''; /* in turco il maiuscolo metterebbe il punto sulla I */ e.children[1].textContent = piccola || ''; e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none', offset: .10 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); };
  const trovati = () => { const n = garage.trovati.size; return [n > 2 && n < MEZZI.length ? trad('Trovati {a} di {b}', { a: n, b: MEZZI.length }) : trad(n > 2 ? 'Li hai trovati tutti' : DITO ? 'Ora è tuo. Nel garage, in alto, cambi mezzo' : 'Ora è tuo. Con G apri il garage e cambi mezzo'), n > 2 ? 3600 : 5200]; }; // il primo trovato: si dice anche come riprendere quello di prima
  let fermi = 0; const trova = p => { p.preso = true; posti.sgombera(p); scelta++; esce = false; buio(() => { const g = posti.prendi(p); garage.usa(p.mezzo); monta(p.def, p.x, p.z, p.rot, g); scritta(trad(p.def.nome), ...trovati()); suono.uno('trovato', .8); tel.presenta(8); fermi = 2.4; if (imp.vibra && navigator.vibrate) try { navigator.vibrate([40, 60, 90]); } catch { /* non permesso */ } }); };
  // si aspetta con il garage aperto, e conta solo l'ultima scelta: chiudendo il garage, o trovando un mezzo, si annulla
  const lontano = () => aPiedi && Math.hypot(piedi.pos[0] - auto.pos[0], piedi.pos[2] - auto.pos[2]) > 18; // a piedi, il proprio mezzo si può chiamare come gli altri
  let scelta = 0; const scegli = async id => { const n = ++scelta, d = mezzo(id); if (id === def.id && !lontano()) return; voceDi(id).catch(() => {}); try { if (!d._g) d._g = await sq.fai('mezzo', id); } catch (e) { console.warn(e); } if (n !== scelta) return; garage.chiudi(); buio(() => {
      // se è quello trovato a piedi e lasciato lì vicino si sale proprio su quello; altrimenti la copia lontana sparisce
      const [x, z, r] = dove(), p = posti.lista.find(p => p.mezzo === id && p.libero), qui = p && p.graf && Math.hypot(p.x - x, p.z - z) < 60; garage.usa(id); if (qui) monta(d, p.x, p.z, p.rot, posti.prendi(p)); else { if (p) posti.togli(p); riparti(d, x, z, r); } scritta(trad(d.nome), '', 1900); tel.presenta(4.5); }); };
  // ---- a piedi: si scende accanto alla portiera, si cammina, si risale sul proprio mezzo o su uno appena trovato
  const fotoP = () => ({ p: [...piedi.pos], r: piedi.rotta }), NIENTE = { sterzo: 0, gas: 0, freno: 0 };
  const inAuto = () => { aPiedi = esce = false; vicino = null; viaGomme(); siedi(); U.uUomo.value.set(0, -9999, 0); auto.spento = false; suono.motore(true); cmd.modo(false); document.body.classList.remove('piedi', 'vicino'); tel.lib = tel.libO = 1; ombre(); if (caccia) caccia.arma(); };
  const scendi = () => {
    esce = false; viaGomme(); gomme = { b: fisica.creaFisso(ruoteSolide(def.P), ...auto.pos, auto.quat, .6, LIV.INGOMBRO), p: [...auto.pos], q: [...auto.quat] }; const q = piedi.scendi(def.P, def.vista, auto.pos, auto.R), l = (q.x - auto.pos[0]) * auto.R[0] + (q.z - auto.pos[2]) * auto.R[2] > 0 ? 1 : -1; aPiedi = true; auto.spento = true; suono.motore(false); suono.uno(def.moto ? 'tonfo' : 'portiera', .6); PA = PB = fotoP(); scena.add(pil.g); pil.m.castShadow = true; pil.seduto.value = 0; pil.testa(true); pil.mosse.azzera && pil.mosse.azzera();
    tel.smetti(); tel.passa(.9); tel.inPiedi(q.r - l * .75); cmd.modo(true); document.body.classList.add('piedi'); ombre(); if (caccia) caccia.arma(); // la visuale parte rivolta verso il mezzo: è la cosa più bella da guardare
    if (!garage.sceso && !mot.attivo) { garage.sceso = true; garage.salva(); scritta(trad('A piedi'), trad(DITO ? 'Leva per camminare, dito a destra per guardare' : 'WASD cammina, C piano, Maiusc corre, Spazio salta'), 5200); }
  };
  /** Di nuovo a piedi dove si era: [x, y, z, rotta] */
  const aPiediQui = ([x, y, z, r]) => { scendi(); piedi.metti(x, Math.max(y, terreno.altezza(x, z)) + .05, z, r); PA = PB = fotoP(); tel.pi.v = r; tel.subito(); };
  const sali = v => { suono.uno((v.p ? v.p.def : def).moto ? 'tonfo' : 'portiera', .6, 1.06); tel.passa(.8); if (v.p) { const g = posti.prendi(v.p); garage.usa(v.p.mezzo); tel.dentro = false; const da = tel.da; monta(v.p.def, v.p.x, v.p.z, v.p.rot, g); tel.da = da; scritta(trad(v.p.def.nome), '', 1900); } else { inAuto(); const da = tel.da; tel.subito(); tel.da = da; } };
  /** Il bottone Scendi / Sali, o il tasto E. In corsa prima si frena, poi si scende */
  const azione = () => { if (pausa || menu || sfuma || mot.attivo) return; if (aPiedi) { if (vicino) sali(vicino); } else esce = !esce; };
  const accanto = () => { if (mot.attivo) return null; // il mezzo su cui si può salire da qui
    if (piedi.distanza(def.P, auto.pos, auto.R) < 2) return { a: auto }; for (const p of posti.lista) if (p.libero && p.graf) { const c = Math.cos(p.rot), s = Math.sin(p.rot); if (piedi.distanza(p.def.P, [p.x, p.graf.g.position.y, p.z], [c, 0, -s, 0, 1, 0, s, 0, c]) < 2) return { p }; } return null; };
  const scopri = p => { p.libero = true; garage.trovati.add(p.mezzo); garage.arriva = null; scelta++; garage.salva(); garage.carte(); scritta(trad(p.def.nome), ...trovati()); suono.uno('trovato', .8); if (imp.vibra && navigator.vibrate) try { navigator.vibrate([40, 60, 90]); } catch { /* non permesso */ } };
  cmd.alAzione = azione; $('scendi').onclick = e => { if (e.detail) $('scendi').blur(); azione(); }; $('sali').onclick = e => { if (e.detail) $('sali').blur(); azione(); };
  const dove = () => aPiedi ? [piedi.pos[0], piedi.pos[2], piedi.rotta] : [auto.pos[0], auto.pos[2], Math.atan2(auto.R[6], auto.R[8])]; garage.dove = dove; garage.lontano = lontano; garage.auto = () => aPiedi ? [auto.pos[0], auto.pos[2]] : null; const cambiaPilota = async id => { try { const G = await sq.fai('pilota', id); if (garage.pilota !== id) return; const v = pil, dove = v.g.parent; pil = vesti(id, G); pil.mosse = v.mosse; pil.g.position.copy(v.g.position); pil.g.quaternion.copy(v.g.quaternion); dove.add(pil.g); pil.m.castShadow = aPiedi || !!def.moto; pil.seduto.value = aPiedi || def.moto ? 0 : 1; v.elimina(); if (caccia) caccia.arma(caccia.scelta); } catch (e) { console.warn('pilota:', e); } };
  garage.pannello({ immagini: RITRATTI, volti: VOLTI, alPilota: cambiaPilota, terreno, alScegli: scegli, alPannello: a => { menu = a; cmd.lascia(); if (!a) { scelta++; schermo(); } } });

  // ---- i livelli: chi li conduce è livelli/motore.js, qui ci sono solo le mani per farlo
  const segni = new Segni({ scena, tex, posti, terreno, arredo, eff, suono, ombre: OMBRE, falo: (await pL).oggetti.falo });
  const NOTE = { conto: ['bidone', .28, 1.5], ondata: ['tonfo', .5, 1.3], spento: ['tonfo', .4, .6], via: ['bidone', .6, 1.05], porta: ['portiera', .5, 1.5], saltata: ['tonfo', .5, .8], presa: ['portiera', .7, 1.25], passo: ['trovato', .4, 1.2], acceso: ['trovato', .6, 1], vinto: ['trovato', .9, 1], perso: ['tonfo', 1, .7], fuori: ['botto0', .7, .8], dado: ['bidone', .5, 1.35] };
  const mot = new Motore({ livelli: ciSono(terreno, mezzo), Schermo, segni, gioco: {
    t: terreno, fis: fisica, buio, parti: l => parti(l), comandi: (l, salvati) => l.mezzo ? garage.visto || Object.keys(salvati).length ? null : DITO ? 'Frecce per sterzare, pedale a destra per andare' : 'Guidi con le frecce o con WASD' : garage.sceso || salvati[l.id] ? null : DITO ? 'Leva per camminare, dito a destra per guardare' : 'WASD cammina, Maiusc corre, Spazio salta', io: () => ({ v: auto, piedi }), immagini: { ...RITRATTI, piedi: VOLTI[garage.pilota] }, pannello: a => { menu = a; cmd.lascia(); if (!a) schermo(); },
    prepara: ids => Promise.all([...new Set(ids.filter(Boolean))].map(async id => { voceDi(id).catch(() => {}); const d = mezzo(id); if (!d._g) d._g = await sq.fai('mezzo', id); })),
    /** Dove si era e con che cosa, per tornarci */
    ricorda: () => ({ def, posto: [auto.pos[0], auto.pos[2], Math.atan2(auto.R[6], auto.R[8]), auto.pos[1]], piede: aPiedi ? [...piedi.pos, piedi.rotta] : null }), torna: q => { caccia.livello(null); $('scendi').style.display = ''; monta(q.def, q.posto[0], q.posto[1], q.posto[2], null, q.posto[3]); if (q.piede) aPiediQui(q.piede); tel.subito(); },
    metti: (l, q) => { garage.chiudi(); $('scendi').style.display = 'none'; monta(mezzo(l.mezzo || l.vicino), q.x, q.z, q.rot); if (!l.mezzo) { scendi(); tel.pi.v = q.rot; } tel.subito(); caccia.livello(l); },
    crea: (id, x, z, rot) => new Veicolo(fisica, mezzo(id).P, x, z, rot), get mostri() { return caccia.mostri; }, get armi() { return caccia.armi; }, get vita() { return caccia.vita; },
    suona: n => { const q = NOTE[n]; if (q) suono.uno(q[0], q[1], q[2]); if (['presa', 'acceso', 'vinto', 'fuori'].includes(n) && imp.vibra && navigator.vibrate) try { navigator.vibrate(30); } catch { /* non permesso */ } } } });
  { const p = segni.prepara.bind(segni); segni.prepara = P => { for (const a of P.avv) a.def = mezzo(a.id); p(P); for (const a of P.avv) if (a.d.umore !== 'fermo') voceDi(a.id).then(S => segni.voce(a, S)).catch(() => {}); }; const apri = garage.apri.bind(garage); garage.apri = () => { if (!mot.attivo) apri(); }; }

  // ---- armi, bestie e vita: le regole stanno nei loro file, le mani in caccia.js
  caccia = new Caccia({ terreno, fisica, scena, tex, eff, suono, cmd, tel, cam, posti, garage, imp, sq, piedi, get auto() { return auto; }, get ag() { return ag; }, get def() { return def; }, get pil() { return pil; }, get aPiedi() { return aPiedi; }, get notte() { return notte; }, get livello() { return mot.p; }, get dett() { return Q.dett; }, dito: matchMedia('(pointer: coarse)').matches,
    buio, scritta, vibra: ms => vibra(ms, performance.now()), riparti: (f, q, piede) => { if (q) monta(def, ...q); else riparti(def, f[0], f[2], 0); if (piede) scendi(); tel.subito(); }, scalda: () => ren.compileAsync(scena, cam), occupato: () => !!sfuma || menu || pausa || !mot.libero || [...$('titolo').getAnimations(), ...$('annuncio').getAnimations()].length > 0 }); caccia.arma(); cmd.alArma = v => caccia.cambia(v);

  // stato precedente/attuale per disegnare tra un passo di fisica e l'altro
  const qa = new T.Quaternion(), qb = new T.Quaternion(), L = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t); const misto = t => { qa.set(...A.quat); qb.set(...B.quat); qa.slerp(qb, t); return { pos: L(A.pos, B.pos, t), quat: qa.toArray(), lung: L(A.lung, B.lung, t), angoli: L(A.angoli, B.angoli, t), sterzi: L(A.sterzi, B.sterzi, t), sterzo: A.sterzo + (B.sterzo - A.sterzo) * t }; };
  let botta = 0, tVib = 0; const vibra = (ms, t) => { if (imp.vibra && navigator.vibrate && t > tVib) { try { navigator.vibrate(ms); } catch { /* non permesso */ } tVib = t + ms + 70; } };
  const passo = () => {
    const n = auto.nRiprese; auto.passo(PASSO, aPiedi ? NIENTE : fermi > 0 || esce || !mot.libero ? ferma() : cmd); mot.prima(PASSO); if (aPiedi) { PA = PB; piedi.passo(PASSO, caccia.comandi(mot.libero ? cmd.cammina : IMMOBILE), tel.pi.v); PB = fotoP(); if (piedi.botta) botta = piedi.botta; if (gomme && Math.max(...auto.pos.map((x, i) => Math.abs(x - gomme.p[i])), ...auto.quat.map((x, i) => Math.abs(x - gomme.q[i]))) > .02) { gomme.p = [...auto.pos]; gomme.q = [...auto.quat]; fisica.sposta(gomme.b, gomme.p, gomme.q); } } fisica.avanza(PASSO); A = B; auto.leggi(); B = foto(); if (!pausa) caccia.passo(PASSO); if (mot.p) { mot.dopo(PASSO); segni.passo(); } if (auto.nRiprese === n) return;
    A = B; if (aPiedi) return; tel.subito(); if (!sfuma || sfuma.fatto) sfuma = { t: GIU, fatto: true }; // rimessa in strada: stacco netto con una breve dissolvenza
  };

  const IMMOBILE = { x: 0, y: 0, scatto: false, salta: false }, FERMI = { sterzo: 0, gas: 0, freno: 0 }, ferma = () => { const v = auto.velocita; FERMI.freno = v > .7 ? 1 : 0; FERMI.gas = v < -1.3 ? .8 : 0; return FERMI; }; // da fermi il freno tenuto metterebbe la retromarcia
  const DITO = matchMedia('(pointer: coarse)').matches;
  const FERMA = { giri: 800, gasEff: 0, kmh: 0, scoppio: 0, spinta: 0, Fz0: 1, ruote: [] }; let miei = [], prima = 0, acc = 0, tick = 0, vMostr = -1, tVel = -1e4; const velocita = display($('vel')), lente = new T.Vector3(), ox = new T.Vector3(0, 1, 0).cross(sD).normalize(), oy = sD.clone().cross(ox);
  /** Scale, rampe e tetti: quanto è alto il solido sotto un piede, sentito con un raggio. Le mosse chiedono molte volte gli stessi punti: in un fotogramma ognuno si cerca una volta sola */
  const sentiti = new Map(), sottoPiede = (P, s, c) => { sentiti.clear(); return (x, z) => { const k = Math.round(x * 64) * 4096 + Math.round(z * 64); let y = sentiti.get(k); if (y === undefined) { const g = fisica.raggioTutto(P[0] + x * c + z * s, P[1] + .6, P[2] - x * s + z * c, 0, -1.2, 0); sentiti.set(k, y = g < 0 ? 0 : Math.max(-.45, Math.min(.45, .6 - 1.2 * g))); } return y; }; };
  /** Un fotogramma a piedi: personaggio, passi, impronte, telecamera, e se c'è un mezzo su cui salire */
  const cammina = (dt, t) => {
    const P = PA.p.map((x, i) => x + (PB.p[i] - x) * t), dr = Math.atan2(Math.sin(PB.r - PA.r), Math.cos(PB.r - PA.r)), r = PA.r + dr * t, s = Math.sin(r), c = Math.cos(r), a = pil.muovi({ dt, v: piedi.avanti, lato: piedi.lato, arma: caccia.posa(r), ferito: caccia.colpo, steso: piedi.steso, da: piedi.da, aTerra: piedi.aTerra, vy: piedi.vy, giro: piedi.giro, botta, testa: [Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(tel.pi.v - r), Math.cos(tel.pi.v - r)) * (Math.cos(tel.pi.v - r) > -.3 ? .8 : 0))), Math.max(-.5, Math.min(.5, tel.pi.i * .7))], suolo: piedi.sulTerreno ? (x, z) => Math.max(-.45, Math.min(.45, terreno.suolo(P[0] + x * c + z * s, P[2] - x * s + z * c) - P[1])) : piedi.aTerra ? sottoPiede(P, s, c) : null });
    if (botta) { suono.uno('tonfo', botta * .8); suono.passo(piedi.sup, botta, piedi.lamiera); eff.passo(P[0], P[1], P[2], r, 1, piedi.sup, botta, false); botta = 0; }
    if (a.piede && piedi.aTerra) { const l = a.piede === 'S' ? 1 : -1, d = a.dove || [l * .1, .25], x = P[0] + d[0] * c + d[1] * s, z = P[2] - d[0] * s + d[1] * c, f = Math.min(1, Math.hypot(piedi.vx, piedi.vz) / 5.5); suono.passo(piedi.sup, f, piedi.lamiera); eff.passo(x, P[1], z, r, l, piedi.sup, f, piedi.sulTerreno); }
    pil.g.position.set(...P); pil.g.rotation.y = r; U.uUomo.value.set(...P); pil.m.material.colorWrite = pil.m.material.depthWrite = !tel.dentro; tel.aPiedi(dt, P, piedi, DITO); pil.svela.value = tel.dentro ? 1 : Math.max(0, Math.min(1, (tel.pi.vicino - .35) / .55)); // da dentro la testa il corpo non si vede, ma l'ombra resta
    if (notte > 0) { const z = cam.getWorldDirection(lente); U.uFaroZ.value.copy(z); U.uFaroX.value.set(z.z, 0, -z.x).normalize(); U.uFaroP.value.set(P[0] + s * .15, P[1] + 1.75, P[2] + c * .15); U.uFaroK.value = 6; } // di notte chi cammina accende il lampada ad acetilene che ha sulla fronte: illumina dove si guarda
    const v = accanto(); if (!mot.attivo && !!v !== !!vicino) document.body.classList.toggle('vicino', !!v); if (v && (!vicino || v.p !== vicino.p)) document.body.dataset.sali = (v.p ? v.p.def : def).moto ? 'moto' : 'auto'; vicino = v;
  };
  // ---- il filmato d'inizio (src/film): finché è acceso conduce lui, e il gioco sta fermo dov'è
  const film = new Film({ cmd, scena, cam, ren, tex, sq, terreno, posti, suolo, arredo, eff, suono, sole, tel, garage, ombre: OMBRE, vesti, schermo, get daCapo() { return daCapo; }, get persa() { return persa; }, get notte() { return notte; }, get Q() { return Q; }, get ag() { return ag; }, get pil() { return pil; }, get auto() { return auto; }, get def() { return def; }, get area() { return area; },
    ora: n => { if (n === notte) ora(1 - n); ora(n); }, fine: () => { ombre(); tel._n = null; tel.subito(); acc = 0; suono.motore(!aPiedi); ridisegna = true; }, ombreGioco: ombre });
  const quadro = ora => {
    requestAnimationFrame(quadro);
    // sui telefoni a 120 Hz si disegna un quadro sì e uno no: 60 bastano, e la batteria ringrazia. Con un pannello aperto non si muove niente: ne bastano dieci
    if (ora - prima < (menu && !sfuma && !ridisegna ? 90 : DITO ? 10 : 0)) return; ridisegna = false; const vero = Math.min(.25, (ora - prima) / 1000 || .016); prima = ora; if (film.attivo) { sveglia(); return film.quadro(vero); } /* due minuti senza toccare niente: lo schermo non si deve spegnere */ film.scalda(); if (!lingua.scelta) { ridisegna = true; return; } /* dietro la scelta della lingua non si vede niente: disegnare rallenterebbe solo il tocco */ let dt = Math.min(vero, .066); tick++; if (menu || persa) dt = 0;
    if (tick > 20 && !menu && !window.__fermaScala && sc.passo(vero * 1000)) ridim(); // prima del disegno: cambiare misura cancella la tela
    if (!menu && !pausa) { nq++; tq += vero; if (tq >= 1) { fps.push(nq / tq); if (fps.length > 15) fps.shift(); nq = tq = 0; } }
    // due minuti senza toccare niente e lo schermo si può spegnere, anche sul titolo o con un pannello aperto
    if ((tQuieto += vero) >= 1) { tQuieto = 0; const gioca = !menu && !pausa; quieto = gioca && (cmd.gas || cmd.freno || cmd.sterzo || cmd.tiene || cmd.spara || cmd.mira || auto.kmh > 3 || (aPiedi && (cmd.cammina.x || cmd.cammina.y || cmd.cammina.salta))) ? 0 : quieto + 1; if (quieto >= 120) { if (veglia && veglia.release) veglia.release().catch(() => {}); } else if (gioca) sveglia(); }
    if (sfuma) { sfuma.t += Math.min(vero, .05); if (sfuma.t >= GIU && !sfuma.fatto) { sfuma.fatto = true; sfuma.fai(); passaOra(); acc = 0; } const o = sfuma.t < GIU ? sfuma.t / GIU : 1 - (sfuma.t - GIU) / SU; $('velo').style.opacity = Math.max(0, o); if (o <= 0) sfuma = null; }
    fisica.urti.length = 0; let ruv = 0;
    if (dt) { cmd.aggiorna(dt); acc += dt; let n = 0; while (acc >= PASSO && n < 10) { if (pausa) { cmd.gas = cmd.sterzo = 0; cmd.freno = 0; } passo(); acc -= PASSO; n++; for (const o of auto.ruote) if (o.aTerra) ruv = Math.max(ruv, Math.abs(o.velCompr)); } if (n === 10) acc = 0; }
    const st = misto(Math.min(1, acc / PASSO)); if (mot.p) { const io = aPiedi ? piedi.pos : auto.pos, R = 1 + (tel.ing ? tel.ing.z1 : 3); fisica.urti = fisica.urti.filter(u => Math.hypot(u.x - io[0], u.z - io[2]) < 90); miei = fisica.urti.filter(u => Math.hypot(u.x - auto.pos[0], u.z - auto.pos[2]) < R); if (dt) segni.altri(dt, Math.min(1, acc / PASSO), io[0], io[2], pausa); } else miei = fisica.urti; if (dt) ag.aggiorna(st, dt, auto);
    let col = 0; for (const u of miei) col = Math.max(col, u.vn * .13); let picco = 0, bloc = false; for (const o of auto.ruote) { picco = Math.max(picco, o.colpo); if (o.bloccata) bloc = true; }
    if (!dt) { /* pannello aperto: niente vibrazione */ } else if (col > .16) vibra(Math.min(90, 20 + col * 70), ora); else if (picco > .55) vibra(Math.min(34, 8 + picco * 12), ora); else if (bloc) vibra(14, ora);
    if (dt) { const o = cmd.sguardo(); if (o.x || o.y || o.z !== 1) { if (aPiedi) tel.guardaPiedi(o.x, o.y, o.z); else tel.guarda(o.x, o.y, o.z); guardato = true; } tel.tieni(cmd.tiene); if (aPiedi && cmd.tiene) tel.pi.t = 0; if (esce && !auto.caduta && Math.hypot(...auto.vel) < 1.5 && !sfuma) scendi(); if (cmd.tiene !== tiene) document.body.classList.toggle('gira', tiene = cmd.tiene); if (fermi > 0) fermi -= dt; else if (cmd.gas > .05 || cmd.freno > .05 || cmd.sterzo) tel.smetti(); }
    if (dt) caccia.prima(dt, mot.libero && !pausa && !sfuma);
    if (dt && aPiedi) cammina(dt, Math.min(1, acc / PASSO));
    else if (dt) { posto.dt = dt; if (posto.volante) posto.volante.giro = st.sterzo * 5.2; const c = tel.dentro ? 0 : Math.max(-.5, Math.min(.5, st.sterzo * 1.1)); posto.testa[0] += (c - posto.testa[0]) * Math.min(1, dt * 4); pil.testa(!tel.dentro); if (def.moto) posto.moto = { sterzo: st.sterzo, piega: auto.rollio, v: auto.velocita, gas: auto.gas, freno: auto.freno, aria: auto.tVolo, vy: auto.vel[1], muso: auto.muso, caduta: auto.caduta, alza: auto.alza ? auto.alza.t : 0, suolo: (x, z) => terreno.suolo(ag.g.position.x + x, ag.g.position.z + z) - ag.g.position.y }; pil.muovi(posto); }
    if (dt) { if (!aPiedi) tel.aggiorna(dt, ag.g, auto, Math.min(1, col + Math.max(0, ruv - .35) * .24 * Math.min(1, auto.kmh / 40))); suono.aggiorna(dt, auto, fisica.urti, tel.dentro && !aPiedi, pausa); eff.aggiorna(dt, auto, cam, fisica.urti); caccia.quadro(dt, Math.min(1, acc / PASSO)); U.uTempo.value += dt; } else { FERMA.giri = auto.P.motore.minimo; suono.aggiorna(vero, FERMA, [], tel.dentro && !aPiedi, pausa); } // con un pannello aperto resta solo il motore al minimo
    // la finestra delle ombre segue l'auto a scatti di un punto esatto della mappa d'ombra: così i bordi non tremano
    sole.shadow.radius = tel.dentro && !aPiedi ? .7 : 2; // in cabina quasi tutto è in penombra: con i bordi morbidi si vedrebbe un retino di puntini
    const a = area, d = cam.getWorldDirection(lente), punto = 2 * a / Q.ombra, m = sole.target.position, qui = aPiedi ? pil.g.position : ag.g.position; m.set(qui.x + d.x * a * .55, qui.y, qui.z + d.z * a * .55);
    for (const v of [ox, oy]) { const u = m.dot(v); m.addScaledVector(v, Math.round(u / punto) * punto - u); } sole.position.copy(m).addScaledVector(sD, 130);
    const [qx, qz] = dove(), p = posti.aggiorna(dt, qx, qz, cam, Q.arr, tick); if (p && !p.preso && !pausa && !sfuma && !mot.attivo) { if (!aPiedi) trova(p); else if (p.graf) scopri(p); }
    if (mot.p) { const w = cam.getWorldDirection(lente); mot.quadro(dt, Math.min(1, acc / PASSO), Math.atan2(w.x, w.z)); } if (posti.fumi) posti.fumi.visible = !mot.p; suolo.aggiorna(cam); arredo.aggiorna(cam, Q.arr, tick); eff.illumina(cam); ren.render(scena, cam);
    const v = Math.round(auto.kmh); if (v !== vMostr && ora - tVel > 166) { vMostr = v; tVel = ora; velocita(v); } // sei volte al secondo: di più i rulli starebbero sempre a metà fra due cifre
  };
  if (garage.piede) aPiediQui(garage.piede); // chi aveva lasciato il gioco a piedi riparte a piedi, con il mezzo dove l'aveva lasciato
  // i programmi della scheda grafica che servirebbero più tardi si preparano adesso, disegnando un solo punto con tutto acceso: il manubrio della moto (l'unica forma che si deforma), l'ombra di chi cammina, le luci della notte. Altrimenti ognuno nasce mentre si guida, e sul telefono è uno scatto
  // nascono tutti insieme e si aspettano senza fermare la pagina: chi sta scegliendo la lingua non se ne accorge, e a un telefono lento nessuno toglie la scheda grafica. Se per venti secondi non ne arriva nemmeno uno si va avanti lo stesso
  ren.compile(scena, cam); for (let n = -1, t = 0; !daCapo;) { const P = ren.info.programs, k = P.filter(p => p.isReady()).length, adesso = performance.now(); if (k === P.length) break; if (k > n) { n = k; t = adesso; segna('scena', .85 + .08 * k / P.length); } else if (adesso - t > 20000) break; await attesa(40); }
  if (daCapo) return; segna('scena', .93); await respiro(); { const c = ag.corpo.geometry, g = new T.BufferGeometry(), N = posti.diNotte.map(o => o.visible), om = pil.m.castShadow, cu = pil.m.frustumCulled; for (const k in c.attributes) { const a = c.attributes[k]; g.setAttribute(k, new T.BufferAttribute(a.array.slice(0, 3 * a.itemSize), a.itemSize, a.normalized)); } g.morphAttributes.position = [g.attributes.position.clone()]; g.morphTargetsRelative = true; const o = new T.Mesh(g, ag.matC); o.castShadow = o.receiveShadow = pil.m.castShadow = true; o.frustumCulled = pil.m.frustumCulled = false; ag.g.add(o); for (const q of posti.diNotte) q.visible = true;
    ren.setScissorTest(true); ren.setScissor(0, 0, 1, 1); ren.render(scena, cam); ren.setScissorTest(false); ag.g.remove(o); g.dispose(); pil.m.castShadow = om; pil.m.frustumCulled = cu; posti.diNotte.forEach((q, i) => { q.visible = N[i]; }); }
  segna('scena', 1); await respiro(); requestAnimationFrame(quadro); sq.congeda();
  if (!DITO) scrivi($('sali').lastElementChild, 'Sali', null, ' (E)');
  // i consigli della prima volta: corti, uno alla volta. Se c'è già una scritta, un pannello o un livello si aspetta; se non servono più non si dicono
  const consiglia = (fra, serve, dici) => { const via = () => { if (!serve()) return; if (menu || sfuma || mot.attivo || caccia.scontro > 0 || $('titolo').getAnimations().length) setTimeout(via, 1200); else dici(); }; setTimeout(via, fra); };
  const parti = () => { if (!pausa) return; pausa = false; try { sessionStorage.removeItem('ruggine.dacapo'); } catch { /* non c'era */ } if (imp.ora > 1) { imp.poi = dopo; salvaImp(imp); } suono.attiva(); $('avvio').classList.add('via'); setTimeout(() => $('avvio').remove(), 700); document.body.classList.add('gioca'); schermo(); setTimeout(() => caccia.carica(), 500);
    const solo = () => garage.trovati.size === 1 && MEZZI.length > 1; consiglia(900, solo, () => scritta(trad('Segui il fumo rosso'), trad(DITO ? 'Frecce per sterzare, pedale a destra per andare' : 'Guidi con le frecce o con WASD'), 5200));
    consiglia(solo() ? 9000 : 1500, () => !guardato && !garage.visto && !aPiedi, () => { garage.visto = true; garage.salva(); scritta(trad('Guardati intorno'), trad(DITO ? 'Trascina il dito dove non ci sono comandi' : 'Trascina con il mouse'), 5200); });
    consiglia(garage.visto ? 6000 : 19000, () => !garage.sceso && !aPiedi, () => scritta(trad('Puoi scendere'), trad(DITO ? 'Tocca l\'omino in alto' : 'Premi E'), 5200)); };
  lingua.alCambio(() => { garage.carte(); if (!$('garage').hidden) garage.mappa(); mot.schermo.lingua(); cmd.ora.id = null; }); // il resto delle scritte si rifà da solo (vedi lingua.js)
  film.apertura(mot.schermo); { const b = $('rivedi'); b.onclick = async () => { if (b.disabled) return; b.disabled = true; scrivi(b, 'Un momento...'); await film.prepara(); b.disabled = false; scrivi(b, 'Rivedi la storia'); if ($('pannello').hidden || mot.attivo) return; $('chiudi').click(); film.parte(); }; } for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => { if (!pausa || film.attivo) suono.attiva(); }, true); // iOS riaccende l'audio solo quando il dito si alza
  const ricorda = () => { if (!pausa) garage.segna(mot.attivo && mot.tornoA ? mot.tornoA.posto : auto.buoni[auto.buoni.length - 1] || [auto.pos[0], auto.pos[2], Math.atan2(auto.R[6], auto.R[8]), auto.pos[1]], tel.mostra > 0 ? tel.eraDentro : tel.dentro, mot.attivo && mot.tornoA ? mot.tornoA.piede : aPiedi ? [...piedi.pos, piedi.rotta] : null); }; addEventListener('pagehide', ricorda); // la prossima volta si riparte da qui
  document.addEventListener('visibilitychange', () => { if (document.hidden) { ricorda(); if (mot.attivo && mot.stato !== 'finito' && $('pannello').hidden && !menu) $('ingranaggio').click(); /* al ritorno il livello aspetta */ suono.c.suspend().catch(() => {}); } else if (!pausa) { suono.attiva(); rientro = true; } });
  inizio = false; window.__gioco = { film, ora, caccia, livelli: mot, schermo: mot.schermo, segni, get aPiedi() { return aPiedi; }, get vicino() { return vicino; }, piedi, get pil() { return pil; }, azione, get auto() { return auto; }, get ag() { return ag; }, get def() { return def; }, fisica, terreno, cam, tel, ren, cmd, eff, scena, suono, posti, garage, scegli, monta: (id, x, z, r) => monta(mezzo(id), x, z, r), stato: () => ({ mezzo: def.id, kmh: auto.kmh, pos: [...auto.pos], giri: auto.giri, marcia: auto.marcia, gas: cmd.gas, freno: cmd.freno, sterzo: cmd.sterzo, ms: sc.media, scala: sc.scala, tri: ren.info.render.triangles, draw: ren.info.render.calls, part: eff.p.vivi.length }) };
}
avvia().catch(e => {
  morto = true; const c = $('tela').getContext('webgl2'); if (tolta || (c ? c.isContextLost() : [1, 2].includes(volte()))) { console.warn('avvio interrotto:', e); return rifai(); }
  console.error(e); const m = $('errore'); m.hidden = false; scrivi(m, /webgl/i.test(String(e)) ? 'Questo browser non riesce a mostrare la grafica 3D (WebGL 2). Prova con Chrome aggiornato.' : 'Il gioco non è partito: {e}', { e: e && e.message || e });
});
