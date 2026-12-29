// Le cose che capitano di rado: memoria rovinata, niente audio, schermo intero perso, scheda grafica tolta dal telefono (mentre si gioca, si carica o si guarda la storia), schermo che si deve spegnere da solo, suoni con le impostazioni aperte, auto rimessa in strada.
// node prove/casi_rari.mjs <cartella> [memoria] [intero] [grafica] [carica] [sempre] [storia] [filmato] [mouse] [veglia] [suono]
import { apri, parti } from './apri.mjs'; const [out, ...scelte] = process.argv.slice(2);

async function memoria() { // impostazioni salvate senza senso e browser senza audio né rettangoli arrotondati: si gioca lo stesso
  const g = await apri('memoria', 640, 360, { prima: () => { localStorage.setItem('ruggine.impostazioni', '{"qualita":7,"dim":"x","lato":-50,"alto":1e9,"opac":null,"volume":"forte","aiuto":"no","vibra":false}'); delete window.AudioContext; delete window.webkitAudioContext; delete CanvasRenderingContext2D.prototype.roundRect; } });
  const { p, ok, finche } = g, v = await p.evaluate(() => { const r = getComputedStyle(document.documentElement); return { q: document.querySelector('[data-q][aria-pressed=true]').dataset.q, dim: r.getPropertyValue('--dim'), lato: r.getPropertyValue('--lato'), alto: r.getPropertyValue('--alto'), opac: r.getPropertyValue('--opac'), vibra: document.getElementById('i_vibra').checked, aiuto: document.getElementById('i_aiuto').checked }; });
  ok('valori riportati nei limiti', v.q === '2' && v.dim === '1' && v.lato === '0px' && v.alto === '110px' && +v.opac > .5 && !v.vibra && v.aiuto, JSON.stringify(v)); await g.foto(out + '/senza_audio.png');
  await p.keyboard.press('Enter'); await p.keyboard.down('ArrowUp'); const s = await finche(s => s.kmh > 20); ok('senza audio si guida', s.kmh > 20, s.kmh.toFixed(0) + ' km/h'); await p.keyboard.up('ArrowUp'); return g.fine();
}

async function intero() {
  const g = await apri('schermo intero', 667, 375, { tocco: true }), { p, w, ok } = g, si = () => p.evaluate(() => !!document.fullscreenElement), esci = async () => { await p.evaluate(() => document.exitFullscreen()); await w(300); }; await g.disegna(false);
  await p.tap('#avvio'); await w(900); ok('sul telefono parte a schermo intero', await si()); await p.tap('#ingranaggio'); ok('il bottone non serve e non si vede', !(await p.isVisible('#intero'))); await p.tap('#chiudi');
  await esci(); ok('uscito', !(await si())); await p.touchscreen.tap(330, 180); await w(300); ok("toccare il paesaggio non lo riprende da solo", !(await si())); await p.tap('#ingranaggio'); await w(100); ok('ora il bottone c\'è', await p.isVisible('#intero')); await g.foto(out + '/bottone_intero.png'); await p.tap('#intero'); await w(400); ok('il bottone lo riprende e chiude le impostazioni', await si() && !(await p.isVisible('#pannello')));
  await esci(); await p.evaluate(() => { for (const h of [true, false]) { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); } }); await p.touchscreen.tap(330, 180); await w(400); ok("tornando da un'altra app lo riprende il primo tocco", await si());
  const k = await apri('schermo intero sul PC', 1024, 600), siK = () => k.p.evaluate(() => !!document.fullscreenElement); await k.disegna(false); await k.p.click('#avvio'); await k.w(400); ok('sul PC non parte da solo', !(await siK())); await k.p.click('#ingranaggio'); await k.foto(out + '/pannello_pc.png'); await k.p.click('#intero'); await k.w(400); ok('ma col bottone sì', await siK()); return await g.fine() + await k.fine();
}

async function grafica() { // il telefono toglie la scheda grafica alla pagina e poi la ridà
  const g = await apri('grafica persa', 480, 270), { p, w, ok } = g; await p.keyboard.press('Enter'); await w(1200);
  const colori = async f => { await g.foto(f); await g.disegna(true); await w(300); return p.evaluate(() => new Promise(r => { const G = __gioco, c = document.createElement('canvas'); c.width = 48; c.height = 27; const x = c.getContext('2d'); G.ren.render(G.scena, G.cam); x.drawImage(G.ren.domElement, 0, 0, 48, 27); const d = x.getImageData(0, 0, 48, 27).data, o = []; for (let b = 0; b < 3; b++) { let s = 0; for (let i = b * 9 * 48 * 4; i < (b + 1) * 9 * 48 * 4; i++) if (i % 4 < 3) s += d[i]; o.push(s / (9 * 48 * 3)); } r(o); })); };
  const a = await colori(out + '/prima.png'); await p.evaluate(() => { window.__ctx = __gioco.ren.getContext().getExtension('WEBGL_lose_context'); __ctx.loseContext(); }); await w(1000); ok('per poco non dice niente', !(await p.isVisible('#errore'))); await w(3800); ok('se dura avvisa', await p.isVisible('#errore'), await p.textContent('#errore')); await p.evaluate(() => __ctx.restoreContext()); await w(2500); ok("quando torna l'avviso sparisce", !(await p.isVisible('#errore')));
  const b = await colori(out + '/dopo.png'); ok('i colori sono quelli di prima', a.every((x, i) => Math.abs(x - b[i]) < 4), a.map((x, i) => x.toFixed(0) + '/' + b[i].toFixed(0)).join(' ')); return g.fine();
}

// La scheda grafica sparisce mentre il gioco si carica. rompi(quante aperture della pagina, quando, che altro succede in quel momento)
const rompi = (volte, quando, poi = '') => `{ const n = 1 + (+localStorage.getItem('prova.aperture') || 0); localStorage.setItem('prova.aperture', n); if (n <= +(localStorage.getItem('prova.volte') ?? ${volte})) {
  const f = HTMLCanvasElement.prototype.getContext, barra = () => +((document.getElementById('barra') || { style: {} }).style.transform || '').slice(7, -1); let mia; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const c = f.call(this, t, ...a); if (c && t === 'webgl2' && this.id === 'tela' && !mia) { mia = c; const e = c.getExtension('WEBGL_lose_context'), q = setInterval(() => { if (!(${quando})) return; clearInterval(q); e.loseContext(); ${poi} }, 4); } return c; }; } }`;
const conto = p => p.evaluate(() => ({ aperture: +localStorage.getItem('prova.aperture'), dacapo: sessionStorage.getItem('ruggine.dacapo'), qualita: JSON.parse(localStorage.getItem('ruggine.impostazioni')).qualita }));

async function carica() { // si passa a un'altra app durante il caricamento e la grafica sparisce: al ritorno il gioco riparte da solo
  const nascondi = si => `Object.defineProperty(document, 'hidden', { value: ${si}, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));`;
  const g = await apri('grafica persa caricando', 480, 270, { qualita: 1, prima: rompi(1, 'barra() > .84', 'window.__persa = true; ' + nascondi(true)), attendi: '#avvio' }), { p, w, ok } = g; await p.waitForFunction(() => window.__persa, null, { timeout: 60000 }); await w(2600); const a = await conto(p); ok('finché è nascosto aspetta', a.aperture === 1, JSON.stringify(a));
  await p.evaluate(nascondi(false)).catch(() => {}); await p.waitForFunction(() => window.__gioco, null, { timeout: 60000 }); const b = await conto(p); ok('poi riparte da solo, con la stessa qualità', b.aperture === 2 && b.dacapo === '1' && b.qualita === 1 && !(await p.isVisible('#errore')), JSON.stringify(b));
  await p.keyboard.press('Enter'); await w(900); const d = await conto(p); ok('chi gioca azzera il conto', d.dacapo === null && await p.evaluate(() => document.body.classList.contains('gioca')), JSON.stringify(d)); return g.fine();
}

async function sempre() { // se sparisce ogni volta non si gira in tondo: due tentativi, poi un avviso da toccare
  const g = await apri('grafica sempre persa', 480, 270, { prima: `if (!localStorage.getItem('prova.aperture')) localStorage.setItem('ruggine.impostazioni', '{"qualita":2,"ora":2,"poi":0}');` + rompi(99, 'barra() > .3'), attendi: '#errore:not([hidden])' }), { p, w, ok } = g, a = await conto(p); ok('due tentativi e poi avvisa', a.aperture === 3, JSON.stringify(a) + ' ' + await p.textContent('#errore'));
  await p.screenshot({ path: out + '/avviso_grafica.png' }); await w(3000); ok('e sta fermo', (await conto(p)).aperture === 3 && await p.isVisible('#errore')); await p.evaluate(() => localStorage.setItem('prova.volte', 0)); await p.click('#errore'); await p.waitForFunction(() => window.__gioco, null, { timeout: 60000 }); ok('toccando l\'avviso riparte, in qualità Bassa ma senza cambiare la scelta salvata', (await conto(p)).aperture === 4 && !(await p.isVisible('#errore')) && await p.evaluate(() => document.querySelector('[data-q][aria-pressed=true]').dataset.q) === '0' && (await conto(p)).qualita === 2);
  await p.keyboard.press('Enter'); await w(900); const i = await g.imp(); ok('giocando resta salvata la qualità scelta, e la prossima volta sarà notte', i.qualita === 2 && i.poi === 1 && i.scelta === undefined, JSON.stringify(i)); return g.fine();
}

async function storia() { // sparisce mentre si prepara il filmato della prima volta, e torna subito: il gioco riparte e la storia si vede lo stesso
  const g = await apri('grafica persa prima della storia', 480, 270, { prima: "window.__filmato = true; window.__app = 'prova'; " + rompi(1, 'window.__gioco && __gioco.film.pronta', 'setTimeout(() => e.restoreContext(), 300);'), attendi: '#avvio' }), { p, ok } = g; await p.waitForFunction(() => window.__gioco && __gioco.film.attivo && __gioco.film.t > .5, null, { timeout: 100000 }).catch(() => {});
  const a = await conto(p); ok('la storia parte da sola', a.aperture === 2 && await p.evaluate(() => __gioco.film.attivo && !__gioco.film.rotto), JSON.stringify(a)); return g.fine();
}

async function filmato() { // sparisce durante la storia e non torna: l'avviso sta sopra il filmato e si può toccare
  const g = await apri('grafica persa durante la storia', 844, 390, { tocco: true, prima: "window.__filmato = true; window.__app = 'prova'; " + rompi(1, 'window.__gioco && __gioco.film.attivo && __gioco.film.t > 1'), attendi: '#avvio' }), { p, w, ok } = g; await p.waitForSelector('#errore:not([hidden])', { timeout: 100000 });
  const v = await p.evaluate(() => { const r = document.getElementById('errore').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { sopra: e && e.id, film: __gioco.film.attivo }; }); ok("l'avviso è sopra il filmato", v.sopra === 'errore' && v.film, JSON.stringify(v)); await p.tap('#errore'); await p.waitForFunction(() => +localStorage.getItem('prova.aperture') === 2, null, { timeout: 15000 }).catch(() => {}); await w(300); ok('e toccandolo si riparte', (await conto(p)).aperture === 2); return g.fine();
}

async function mouse() { // sul PC, a piedi, il gioco tiene il mouse: l'avviso si deve poter cliccare lo stesso
  const g = await apri('grafica persa a piedi', 800, 450), { p, w, ok } = g; await g.disegna(false); await p.keyboard.press('Enter'); await w(1200); await p.keyboard.press('KeyE'); await p.waitForFunction(() => __gioco.aPiedi, null, { timeout: 9000 }); await p.mouse.click(400, 200); await w(400); const preso = await p.evaluate(() => !!document.pointerLockElement);
  await p.evaluate(() => { window.__vecchia = true; __gioco.ren.getContext().getExtension('WEBGL_lose_context').loseContext(); }); await p.waitForSelector('#errore:not([hidden])', { timeout: 9000 }); await w(200); ok('il mouse torna libero', preso && !(await p.evaluate(() => !!document.pointerLockElement)), 'prima era preso: ' + preso); await p.click('#errore'); await p.waitForFunction(() => !window.__vecchia, null, { timeout: 9000 }).catch(() => {}); ok('il clic fa ripartire', !(await p.evaluate(() => window.__vecchia))); return g.fine();
}

async function veglia() { // due minuti senza toccare niente e lo schermo si può spegnere: sul titolo, guidando, e con le impostazioni aperte. L'orologio dei fotogrammi va dodici volte più in fretta
  const g = await apri('schermo acceso', 480, 270, { prima: () => { let su = false; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { su = true; const e = new EventTarget(); e.release = async () => { su = false; e.dispatchEvent(new Event('release')); }; return e; } } }); window.__acceso = () => su; const r = requestAnimationFrame.bind(window); let u = null, t = 0; window.__s = () => t / 1000; window.requestAnimationFrame = f => r(q => { if (u === null) u = q; if (q !== u) { t += Math.min(240, (q - u) * 12); u = q; } f(t); }); } });
  const { p, w, ok } = g, passa = async (s, ms = 40000) => { const da = await p.evaluate(() => __s()), t = Date.now(); while (await p.evaluate(() => __s()) < da + s && Date.now() - t < ms) await w(150); }, acceso = () => p.evaluate(() => __acceso()); await g.disegna(false);
  ok('sul titolo non serve', !(await acceso())); await p.keyboard.press('Enter'); await w(700); await p.keyboard.down('ArrowUp'); await passa(6); await p.keyboard.up('ArrowUp'); ok('guidando resta acceso', await acceso()); await p.click('#ingranaggio'); await passa(140); ok('con le impostazioni aperte, dopo due minuti si può spegnere', !(await acceso()));
  await p.click('#chiudi'); await p.keyboard.down('ArrowUp'); await passa(4); await p.keyboard.up('ArrowUp'); ok('appena si riparte torna acceso', await acceso()); return g.fine();
}

async function suono() {
  const g = await apri('suono', 480, 270), { p, w, ok, finche } = g, K = p.keyboard; await g.disegna(false); await K.press('Enter'); await w(300);
  await p.evaluate(() => { const s = __gioco.suono, a = s.c.createAnalyser(); a.fftSize = 32768; s.master.connect(a); window.__liv = () => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((x, y) => x + y * y, 0) / d.length); }; }); const liv = () => p.evaluate(() => __liv());
  await K.down('ArrowUp'); await finche(s => s.kmh > 45); const corsa = await liv(); ok('in corsa si sente', corsa > .02, corsa.toFixed(3)); await p.click('#ingranaggio'); await K.up('ArrowUp'); await w(2200); const min = await liv(); ok('con le impostazioni aperte scende al minimo', min > .005 && min < corsa * .75, min.toFixed(3));
  await p.fill('#i_volume', '0'); await w(1600); const zero = await liv(); ok('il cursore del volume si sente subito', zero < min * .05, zero.toFixed(4)); await p.fill('#i_volume', '1'); await w(1600); const forte = await liv(); ok('e rialza', forte > min, forte.toFixed(3)); await p.click('#chiudi');
  const v = await p.evaluate(() => { const s = __gioco.suono; return s.G.flat().map((x, i) => x.r.value / s.vel[i >> 1]); }); ok('i campioni del motore girano insieme', Math.max(...v) - Math.min(...v) < .5, Math.min(...v).toFixed(1) + ' - ' + Math.max(...v).toFixed(1) + ' giri');
  // auto rimessa in strada: la telecamera non attraversa la mappa
  const r = await p.evaluate(() => new Promise(fine => { const G = __gioco, a = G.auto, M = G.terreno.meta; a.reset(M - 2, 40, 0); const n = a.nRiprese, t0 = performance.now(), f = () => { if (a.nRiprese > n) { const q = [...a.pos]; setTimeout(() => { const c = G.cam.position; fine({ ok: true, d: Math.hypot(c.x - a.pos[0], c.z - a.pos[2]), velo: +getComputedStyle(document.getElementById('velo')).opacity, q }); }, 60); } else if (performance.now() - t0 > 6000) fine({ ok: false }); else requestAnimationFrame(f); }; f(); }));
  ok("fuori dalla mappa: rimessa in strada, telecamera subito dietro l'auto", r.ok && r.d < 9, JSON.stringify(r, (k, x) => typeof x === 'number' ? +x.toFixed(2) : x)); return g.fine();
}

await parti({ memoria, intero, grafica, carica, sempre, storia, filmato, mouse, veglia, suono }, scelte);
