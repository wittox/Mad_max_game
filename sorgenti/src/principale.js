import * as T from 'three';
import initJolt from 'jolt-physics/wasm-compat';
import { AUTO, PASSO } from './parametri.js';
import { Terreno, SOLE } from './terreno.js';
import { creaFisica } from './fisica.js';
import { Veicolo } from './veicolo.js';
import { U, creaCielo } from './luce.js';
import { SuoloGrafica, Arredo } from './suolo_grafica.js';
import { AutoGrafica } from './auto_grafica.js';
import { Effetti } from './effetti.js';
import { Telecamera } from './telecamera.js';
import { Comandi, leggiImp } from './comandi.js';
import { palco, misuraPalco } from './palco.js';
import { ScalaAuto } from './scala.js';
import { Suono, MUTO, tuttiISuoni } from './suono.js';
import I_sabbia_c from '../dati/sabbia_c.webp'; import I_sabbia_n from '../dati/sabbia_n.webp'; import I_terra_c from '../dati/terra_c.webp'; import I_terra_n from '../dati/terra_n.webp'; import I_asfalto_c from '../dati/asfalto_c.webp'; import I_asfalto_n from '../dati/asfalto_n.webp'; import I_roccia_c from '../dati/roccia_c.webp'; import I_roccia_n from '../dati/roccia_n.webp';
import I_lamiera from '../dati/lamiera.webp'; import I_sbuffi from '../dati/sbuffi.webp'; import I_cespugli from '../dati/cespugli.webp'; import I_cielo from '../dati/cielo.webp'; import AO from '../dati/ao.bin';

const $ = id => document.getElementById(id), respiro = () => new Promise(r => setTimeout(r, 0));
const barra = async f => { $('barra').style.transform = `scaleX(${f})`; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); };
const img = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
function pixel(i, w, h, sx = 0, sy = 0, sw = i.width, sh = i.height) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(i, sx, sy, sw, sh, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }
const QUAL = [ // Bassa, Media, Alta
  { px: 1.0, ombra: 1024, area: 34, arr: .5, part: 110, pq: .45, dett: .75, tex: 512, aa: false }, { px: 1.4, ombra: 1536, area: 44, arr: .8, part: 230, pq: .8, dett: 1, tex: 1024, aa: true }, { px: 2, ombra: 2048, area: 56, arr: 1.15, part: 420, pq: 1.1, dett: 1.4, tex: 1024, aa: true }];

async function avvia() {
  misuraPalco(); addEventListener('resize', misuraPalco); // anche la schermata di avvio deve stare in orizzontale
  const imp = leggiImp(), Q0 = QUAL[imp.qualita]; await barra(.04);
  const joltP = initJolt; const terreno = new Terreno(); await barra(.30);
  const fisica = await creaFisica(joltP, terreno); await barra(.42);

  const ren = new T.WebGLRenderer({ canvas: $('tela'), antialias: Q0.aa, powerPreference: 'high-performance' });
  ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = .90; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.info.autoReset = true;
  const scena = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .22, 7000); scena.fog = new T.Fog(0xffffff, 1, 2);
  // texture a strati: colore + altezza, normali
  const M = Q0.tex, col = new Uint8Array(M * M * 16), nor = new Uint8Array(M * M * 16), C = [I_sabbia_c, I_terra_c, I_asfalto_c, I_roccia_c], N = [I_sabbia_n, I_terra_n, I_asfalto_n, I_roccia_n];
  for (let k = 0; k < 4; k++) { const [a, b] = await Promise.all([img(C[k]), img(N[k])]), c = pixel(a, M, M), q = [0, 1, 2].map(j => pixel(b, M, M, j * 1024, 0, 1024, 1024)), o = k * M * M * 4; for (let i = 0; i < M * M; i++) { const d = i * 4, e = o + d; col[e] = c[d]; col[e + 1] = c[d + 1]; col[e + 2] = c[d + 2]; col[e + 3] = q[2][d]; nor[e] = q[0][d]; nor[e + 1] = q[1][d]; nor[e + 2] = q[2][d]; nor[e + 3] = 255; } await barra(.45 + k * .06); }
  const arr = (d, cs) => { const t = new T.DataArrayTexture(d, M, M, 4); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = [2, 4, 8][imp.qualita]; if (cs) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  const strati = { col: { value: arr(col, true) }, nor: { value: arr(nor, false) } };
  const tx = (i, rip) => { const t = new T.Texture(i); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; if (rip) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const [iL, iS, iC, iN] = await Promise.all([I_lamiera, I_sbuffi, I_cespugli, I_cielo].map(img));
  const lp = [0, 1, 2].map(j => pixel(iL, 1024, 1024, j * 1024, 0, 1024, 1024)), ld = new Uint8Array(1024 * 1024 * 4); for (let i = 0; i < ld.length; i += 4) { ld[i] = lp[0][i]; ld[i + 1] = lp[1][i]; ld[i + 2] = lp[2][i]; ld[i + 3] = 255; }
  const lam = new T.DataTexture(ld, 1024, 1024, T.RGBAFormat); lam.wrapS = lam.wrapT = T.RepeatWrapping; lam.magFilter = T.LinearFilter; lam.minFilter = T.LinearMipmapLinearFilter; lam.generateMipmaps = true; lam.anisotropy = 4; lam.needsUpdate = true;
  const tex = { lamiera: lam, sbuffi: tx(iS), cespugli: tx(iC), cielo: tx(iN, true) }; tex.cespugli.colorSpace = T.SRGBColorSpace; await barra(.72);

  // luce: sole basso con ombre + riflesso del cielo
  const sole = new T.DirectionalLight(new T.Color(1, .74, .47), 5.2); sole.castShadow = true; scena.add(sole, sole.target); const sD = new T.Vector3(...SOLE);
  const cielo = creaCielo(tex.cielo), riflesso = () => { const s2 = new T.Scene(), c2 = creaCielo(tex.cielo); c2.material.uniforms.uDisco = { value: 0 }; c2.material.toneMapped = false; s2.add(c2); const pm = new T.PMREMGenerator(ren); scena.environment = pm.fromScene(s2, .02, .1, 100, { size: 128 }).texture; pm.dispose(); };
  riflesso(); scena.environmentIntensity = 1.35; scena.add(cielo);
  // il telefono può togliere la scheda grafica alla pagina: quando la ridà il riflesso va rifatto, se non la ridà si avvisa
  let tPersa; $('tela').addEventListener('webglcontextlost', () => { clearTimeout(tPersa); tPersa = setTimeout(() => { $('errore').textContent = 'La grafica si è fermata. Ricarica la pagina per ripartire.'; $('errore').hidden = false; }, 4000); });
  $('tela').addEventListener('webglcontextrestored', () => { clearTimeout(tPersa); $('errore').hidden = true; riflesso(); });
  const suolo = new SuoloGrafica(terreno, strati, scena); await barra(.80);
  const arredo = new Arredo(terreno, strati, tex, scena, fisica); fisica.sis.OptimizeBroadPhase(); await barra(.86);
  const P0 = terreno.percorso[8], rotta0 = Math.atan2(P0.tx, P0.tz), auto = new Veicolo(fisica, AUTO, P0.x, P0.z, rotta0), ag = new AutoGrafica(AUTO, tex, new Uint8Array(AO), scena), eff = new Effetti(tex.sbuffi, scena, terreno), tel = new Telecamera(cam, terreno); await barra(.90);

  let suono = MUTO; try { suono = new Suono(imp.volume); } catch (e) { console.warn('senza audio:', e); } await respiro(); if (suono !== MUTO) suono.carica(tuttiISuoni()); await barra(.95);
  const sc = new ScalaAuto(); let Q = Q0, larg = 0, alt = 0; const ridim = () => { misuraPalco(); larg = palco.larg; alt = palco.alt; ren.setPixelRatio(Math.min(devicePixelRatio, Q.px) * sc.scala); ren.setSize(larg, alt, false); ren.getDrawingBufferSize(U.uInv.value); U.uInv.value.set(1 / U.uInv.value.x, 1 / U.uInv.value.y); cam.aspect = larg / alt; cam.updateProjectionMatrix(); };
  const qual = () => { Q = QUAL[imp.qualita]; sole.shadow.mapSize.set(Q.ombra, Q.ombra); if (sole.shadow.map) { sole.shadow.map.dispose(); sole.shadow.map = null; } const A = Q.area, c = sole.shadow.camera; c.left = c.bottom = -A; c.right = c.top = A; c.near = 1; c.far = 260; c.updateProjectionMatrix(); sole.shadow.bias = -.0004; sole.shadow.normalBias = .08; sole.shadow.radius = 2; suolo.dett = Q.dett; eff.p.max = Q.part; eff.q = Q.pq; sc.azzera(); ridim(); };
  qual(); addEventListener('resize', ridim); addEventListener('orientationchange', () => { for (const t of [120, 400, 900]) setTimeout(() => { if (innerWidth !== (palco.girato ? alt : larg) || innerHeight !== (palco.girato ? larg : alt)) dispatchEvent(new Event('resize')); }, t); }); // iOS a volte dà le misure nuove in ritardo
  const cmd = new Comandi(imp, i => { suono.volume(i.volume); auto.aiuto = i.aiuto; if (QUAL[i.qualita] !== Q) qual(); $('nota').hidden = QUAL[i.qualita].aa === Q0.aa && QUAL[i.qualita].tex === Q0.tex; }); auto.aiuto = imp.aiuto; let pausa = true, menu = false;
  // schermo intero: sul telefono da solo alla partenza, chiudendo le impostazioni e tornando da un'altra app; altrimenti dal suo bottone
  const puoIntero = document.fullscreenEnabled || document.webkitFullscreenEnabled, intero = () => document.fullscreenElement || document.webkitFullscreenElement; let rientro = false;
  const schermo = scelto => { rientro = false; if (!puoIntero || intero() || !(scelto || matchMedia('(pointer: coarse)').matches)) return; const e = document.documentElement; Promise.resolve((e.requestFullscreen || e.webkitRequestFullscreen).call(e)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); };
  const bIntero = () => { $('intero').hidden = !puoIntero || !!intero(); }; bIntero(); for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, bIntero); $('intero').onclick = () => { schermo(true); $('chiudi').click(); };
  const fps = []; let nq = 0, tq = 0; const fluido = () => { const e = $('fluido'), m = Math.round(fps.reduce((a, b) => a + b, 0) / fps.length); e.hidden = !fps.length; e.textContent = `Fluidità: ${m} fps` + (sc.scala < .99 ? `, nitidezza ${Math.round(sc.scala * 100)}%` : ''); }; // media degli ultimi 15 secondi di guida
  cmd.alPannello = a => { menu = a; if (a) fluido(); else schermo(); }; addEventListener('pointerup', e => { if (rientro && !pausa && !menu && !e.target.closest('button,#pannello')) schermo(); });
  $('occhio').onclick = e => { if (e.detail) $('occhio').blur(); tel.dentro = !tel.dentro; tel.subito(); }; // senza fuoco, lo spazio non cambia più visuale per sbaglio

  // stato precedente/attuale per disegnare tra un passo di fisica e l'altro
  const foto = () => ({ pos: [...auto.pos], quat: [...auto.quat], lung: auto.ruote.map(o => o.lung), angoli: auto.ruote.map(o => o.angolo), sterzi: auto.ruote.map(o => o.sterzo), sterzo: auto.sterzoReale }); let A = foto(), B = A;
  const qa = new T.Quaternion(), qb = new T.Quaternion(), L = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t); const misto = t => { qa.set(...A.quat); qb.set(...B.quat); qa.slerp(qb, t); return { pos: L(A.pos, B.pos, t), quat: qa.toArray(), lung: L(A.lung, B.lung, t), angoli: L(A.angoli, B.angoli, t), sterzi: L(A.sterzi, B.sterzi, t), sterzo: A.sterzo + (B.sterzo - A.sterzo) * t }; };
  let tVib = 0; const vibra = (ms, t) => { if (imp.vibra && navigator.vibrate && t > tVib) { try { navigator.vibrate(ms); } catch { /* non permesso */ } tVib = t + ms + 70; } };
  const passo = () => {
    const n = auto.nRiprese; auto.passo(PASSO, cmd); fisica.avanza(PASSO); A = B; auto.leggi(); B = foto(); if (auto.nRiprese === n) return;
    A = B; tel.subito(); $('velo').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }); // rimessa in strada: stacco netto con una breve dissolvenza
  };
  for (let i = 0; i < 90; i++) { auto.passo(PASSO, { sterzo: 0, gas: 0, freno: 1 }); fisica.avanza(PASSO); auto.marcia = 1; auto.tRetro = 0; } auto.leggi(); A = B = foto();

  const FERMA = { giri: 800, gasEff: 0, kmh: 0, scoppio: 0, ruote: [] }; let prima = 0, acc = 0, tick = 0, vMostr = -1; const lente = new T.Vector3(), ox = new T.Vector3(0, 1, 0).cross(sD).normalize(), oy = sD.clone().cross(ox);
  const quadro = ora => {
    requestAnimationFrame(quadro); const vero = Math.min(.25, (ora - prima) / 1000 || .016); prima = ora; let dt = Math.min(vero, .066); tick++; if (menu) dt = 0;
    if (tick > 20 && !menu && !window.__fermaScala && sc.passo(vero * 1000)) ridim(); // prima del disegno: cambiare misura cancella la tela
    if (!menu && !pausa) { nq++; tq += vero; if (tq >= 1) { fps.push(nq / tq); if (fps.length > 15) fps.shift(); nq = tq = 0; } }
    fisica.urti.length = 0; let ruv = 0;
    if (dt) { cmd.aggiorna(dt); acc += dt; let n = 0; while (acc >= PASSO && n < 10) { if (pausa) { cmd.gas = cmd.sterzo = 0; cmd.freno = 0; } passo(); acc -= PASSO; n++; for (const o of auto.ruote) if (o.aTerra) ruv = Math.max(ruv, Math.abs(o.velCompr)); } if (n === 10) acc = 0; }
    const st = misto(Math.min(1, acc / PASSO)); if (dt) ag.aggiorna(st, dt, auto);
    let col = 0; for (const u of fisica.urti) col = Math.max(col, u.vn * .13); let picco = 0, bloc = false; for (const o of auto.ruote) { picco = Math.max(picco, o.colpo); if (o.bloccata) bloc = true; }
    if (!dt) { /* impostazioni aperte: niente vibrazione */ } else if (col > .16) vibra(Math.min(90, 20 + col * 70), ora); else if (picco > .55) vibra(Math.min(34, 8 + picco * 12), ora); else if (bloc) vibra(14, ora);
    if (dt) { tel.aggiorna(dt, ag.g, auto, Math.min(1, col + Math.max(0, ruv - .35) * .24 * Math.min(1, auto.kmh / 40))); suono.aggiorna(dt, auto, fisica.urti, tel.dentro, pausa); eff.aggiorna(dt, auto, cam, fisica.urti); U.uTempo.value += dt; } else suono.aggiorna(vero, FERMA, [], tel.dentro, pausa); // con le impostazioni aperte resta solo il motore al minimo
    // la finestra delle ombre segue l'auto a scatti di un punto esatto della mappa d'ombra: così i bordi non tremano
    const a = Q.area, d = cam.getWorldDirection(lente), punto = 2 * a / Q.ombra, m = sole.target.position; m.set(ag.g.position.x + d.x * a * .55, ag.g.position.y, ag.g.position.z + d.z * a * .55);
    for (const v of [ox, oy]) { const u = m.dot(v); m.addScaledVector(v, Math.round(u / punto) * punto - u); } sole.position.copy(m).addScaledVector(sD, 130);
    suolo.aggiorna(cam); arredo.aggiorna(cam, Q.arr, tick); ren.render(scena, cam);
    const v = Math.round(auto.kmh); if (v !== vMostr) { vMostr = v; $('vel').textContent = v; }
  };
  ren.compile(scena, cam); await barra(1); requestAnimationFrame(quadro);
  if (!matchMedia('(pointer: coarse)').matches) $('tocca').innerHTML = 'Premi un tasto per partire<small>Si guida con le frecce della tastiera</small>';
  $('avvio').classList.add('pronto'); const parti = () => { if (!pausa) return; pausa = false; suono.attiva(); $('avvio').classList.add('via'); setTimeout(() => $('avvio').remove(), 700); document.body.classList.add('gioca'); schermo(); };
  $('avvio').addEventListener('click', parti); addEventListener('keydown', parti, { once: true }); for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => { if (!pausa) suono.attiva(); }); // iOS riaccende l'audio solo quando il dito si alza
  document.addEventListener('visibilitychange', () => { if (document.hidden) suono.c.suspend().catch(() => {}); else if (!pausa) { suono.attiva(); rientro = true; } });
  window.__gioco = { auto, fisica, terreno, cam, tel, ren, ag, cmd, eff, scena, suono, stato: () => ({ kmh: auto.kmh, pos: [...auto.pos], giri: auto.giri, marcia: auto.marcia, gas: cmd.gas, freno: cmd.freno, sterzo: cmd.sterzo, ms: sc.media, scala: sc.scala, tri: ren.info.render.triangles, draw: ren.info.render.calls, part: eff.p.vivi.length }) };
}
avvia().catch(e => { console.error(e); const m = $('errore'); m.hidden = false; m.textContent = /webgl/i.test(String(e)) ? 'Questo browser non riesce a mostrare la grafica 3D (WebGL 2). Prova con Chrome aggiornato.' : 'Il gioco non è partito: ' + (e && e.message || e); });
